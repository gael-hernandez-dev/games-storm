import { db } from "../config/conexion_db.js";
import { ModeloBase } from "./base.model.js";

class VentaModelo extends ModeloBase {
  constructor() {
    super("venta", "id_venta");
  }

  async obtenerTodos() {
    return await db.query(`
      SELECT v.*, u.nombre AS vendedor, mp.metodo_pago, p.monto, p.estado_pago
      FROM venta v
      LEFT JOIN usuarios u ON v.usuario_id = u.id_usuario
      LEFT JOIN pago p ON v.id_venta = p.venta_id
      LEFT JOIN metodos_pago mp ON p.metodo_pago_id = mp.id_metodo_pago
      ORDER BY v.fecha_venta DESC
    `);
  }

  async obtenerPorCliente(cliente_id) {
    return await db.query(
      "SELECT * FROM venta WHERE cliente_id = ? ORDER BY id_venta DESC",
      [cliente_id],
    );
  }

  async obtenerConDetalle(id_venta) {
    const venta = await this.obtenerPorId(id_venta);
    if (!venta) return null;

    const detalles = await db.query(
      `SELECT dv.id_detalle_venta, dv.venta_id, dv.producto_id, dv.cantidad, dv.precio_unitario,
            (dv.cantidad * dv.precio_unitario) AS subtotal,
            p.nombre AS producto
     FROM detalle_venta dv
     INNER JOIN productos p ON dv.producto_id = p.id_producto
     WHERE dv.venta_id = ?`,
      [id_venta],
    );

    const pagos = await db.query(
      `SELECT pg.id_pago, pg.monto, pg.estado_pago, pg.referencia_externa, pg.fecha_pago,
            mp.id_metodo_pago, mp.metodo_pago
     FROM pago pg
     INNER JOIN metodos_pago mp ON pg.metodo_pago_id = mp.id_metodo_pago
     WHERE pg.venta_id = ?`,
      [id_venta],
    );

    return { ...venta, detalles, pagos };
  }

  async registrarVenta({
    caja_id = null,
    usuario_id = null,
    cliente_id = null,
    direccion_id = null,
    estado = "Completado",
    tipo_venta,
    items,
    vaciarCarritoCliente = false,
    metodo_pago_id = null,
    referencia_externa = null,
    monto_recibido = null,
  }) {
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      if (!items || items.length === 0) {
        throw new Error("La venta debe incluir al menos un producto");
      }

      let total = 0;
      const detallesPreparados = [];

      // Validar stock y calcular precios reales desde la BD
      for (const item of items) {
        const [prodRows] = await conn.query(
          "SELECT id_producto, nombre, precio, stock FROM productos WHERE id_producto = ? AND estado = TRUE FOR UPDATE",
          [item.producto_id],
        );

        if (prodRows.length === 0) {
          throw new Error(
            `Producto ${item.producto_id} no encontrado o inactivo`,
          );
        }

        const producto = prodRows[0];
        if (producto.stock < item.cantidad) {
          throw new Error(
            `Stock insuficiente para "${producto.nombre}" (disponible: ${producto.stock})`,
          );
        }

        const subtotal = Number(producto.precio) * Number(item.cantidad);
        total += subtotal;

        detallesPreparados.push({
          producto_id: producto.id_producto,
          cantidad: item.cantidad,
          precio_unitario: producto.precio,
          subtotal,
        });
      }

      if (total <= 0) {
        throw new Error("El total de la venta debe ser mayor a cero");
      }

      if (monto_recibido !== null) {
        const recibido = Number(monto_recibido);
        if (
          !Number.isFinite(recibido) ||
          Math.round(recibido * 100) < Math.round(total * 100)
        ) {
          throw new Error("El monto recibido es menor al total de la venta");
        }
      }

      // Insertar cabecera de venta con tus columnas exactas
      const [ventaResult] = await conn.query(
        `INSERT INTO venta (caja_id, usuario_id, cliente_id, direccion_id, estado, tipo_venta, total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          caja_id,
          usuario_id,
          cliente_id,
          direccion_id,
          estado,
          tipo_venta,
          total,
        ],
      );
      const id_venta = ventaResult.insertId;

      // Insertar detalles (sin subtotal) y descontar stock
      for (const det of detallesPreparados) {
        await conn.query(
          `INSERT INTO detalle_venta (venta_id, producto_id, cantidad, precio_unitario)
           VALUES (?, ?, ?, ?)`,
          [id_venta, det.producto_id, det.cantidad, det.precio_unitario],
        );

        await conn.query(
          "UPDATE productos SET stock = stock - ? WHERE id_producto = ?",
          [det.cantidad, det.producto_id],
        );
      }

      if (metodo_pago_id) {
        await conn.query(
          `INSERT INTO pago (venta_id, metodo_pago_id, monto, referencia_externa, estado_pago)
           VALUES (?, ?, ?, ?, 'Aprobado')`,
          [id_venta, metodo_pago_id, total, referencia_externa],
        );
      }

      // Si fue compra desde la web, vaciar el carrito del cliente
      if (vaciarCarritoCliente && cliente_id) {
        await conn.query(
          `DELETE dc FROM detalle_carrito dc
           INNER JOIN carrito c ON dc.carrito_id = c.id_carrito
           WHERE c.cliente_id = ?`,
          [cliente_id],
        );
      }

      await conn.commit();
      return {
        id_venta,
        tipo_venta,
        estado,
        total: Number(total.toFixed(2)),
        detalles: detallesPreparados,
      };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async cancelarPedidoCliente(idVenta, clienteId) {
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      const [ventas] = await conn.query(
        "SELECT id_venta, estado FROM venta WHERE id_venta = ? AND cliente_id = ? FOR UPDATE",
        [idVenta, clienteId],
      );

      if (ventas.length === 0) {
        await conn.rollback();
        return { ok: false, status: 404, mensaje: "Pedido no encontrado." };
      }

      if (ventas[0].estado.toLowerCase() !== "pendiente") {
        await conn.rollback();
        return {
          ok: false,
          status: 400,
          mensaje: "Solo puedes cancelar pedidos pendientes.",
        };
      }

      // Devuelve el stock de los productos de esa venta
      const [detalles] = await conn.query(
        "SELECT producto_id, cantidad FROM detalle_venta WHERE venta_id = ?",
        [idVenta],
      );

      for (const det of detalles) {
        await conn.query(
          "UPDATE productos SET stock = stock + ? WHERE id_producto = ?",
          [det.cantidad, det.producto_id],
        );
      }

      await conn.query(
        "UPDATE venta SET estado = 'Cancelado' WHERE id_venta = ?",
        [idVenta],
      );

      await conn.commit();
      return {
        ok: true,
        status: 200,
        mensaje: "Pedido cancelado correctamente.",
      };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
}

export const ventaModelo = new VentaModelo();
