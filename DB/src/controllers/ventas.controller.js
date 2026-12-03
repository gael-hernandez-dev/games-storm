import { ventaModelo } from "../models/ventas.model.js";
import { carritoModelo } from "../models/carrito.model.js";

// Venta directa en mostrador (PDV - ejecutada por un USUARIO)
export const crearVentaPDV = async (req, res) => {
  try {
    const {
      caja_id,
      metodo_pago_id,
      referencia_externa = null,
      cliente_id = null,
      monto_recibido = null,
      items,
    } = req.body;

    if (!caja_id || !metodo_pago_id) {
      return res
        .status(400)
        .json({ mensaje: "caja_id y metodo_pago_id son obligatorios en PDV" });
    }

    const venta = await ventaModelo.registrarVenta({
      caja_id,
      usuario_id: req.auth.id,
      cliente_id,
      direccion_id: null,
      estado: "Completado",
      tipo_venta: "PDV",
      items,
      vaciarCarritoCliente: false,
      metodo_pago_id,
      referencia_externa,
      monto_recibido,
    });

    res
      .status(201)
      .json({ mensaje: "Venta y pago registrados correctamente", ...venta });
  } catch (error) {
    console.error(error);
    res
      .status(400)
      .json({ mensaje: error.message || "Error al registrar la venta" });
  }
};

// Compra online desde el carrito activo (AppWeb - ejecutada por un CLIENTE)
export const crearVentaWeb = async (req, res) => {
  try {
    const { direccion_id = null } = req.body || {};
    const carrito = await carritoModelo.obtenerDetalle(req.auth.id);

    if (carrito.items.length === 0) {
      return res.status(400).json({ mensaje: "Tu carrito está vacío" });
    }

    const items = carrito.items.map((i) => ({
      producto_id: i.producto_id,
      cantidad: i.cantidad,
    }));

    const venta = await ventaModelo.registrarVenta({
      caja_id: null,
      usuario_id: null,
      cliente_id: req.auth.id,
      direccion_id,
      estado: "Completado",
      tipo_venta: "WEB",
      items,
      vaciarCarritoCliente: true,
    });

    res
      .status(201)
      .json({ mensaje: "Compra realizada correctamente", ...venta });
  } catch (error) {
    console.error(error);
    res
      .status(400)
      .json({ mensaje: error.message || "Error al procesar la compra" });
  }
};

export const obtenerVentas = async (req, res) => {
  try {
    const ventas = await ventaModelo.obtenerTodos();
    res.json(ventas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener ventas" });
  }
};

export const obtenerMisCompras = async (req, res) => {
  try {
    const compras = await ventaModelo.obtenerPorCliente(req.auth.id);
    res.json(compras);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener historial de compras" });
  }
};

export const obtenerVentaPorId = async (req, res) => {
  try {
    const venta = await ventaModelo.obtenerConDetalle(req.params.id);
    if (!venta) return res.status(404).json({ mensaje: "Venta no encontrada" });
    res.json(venta);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener detalle de venta" });
  }
};

export const cancelarMiPedido = async (req, res) => {
  try {
    const resultado = await ventaModelo.cancelarPedidoCliente(req.params.id, req.auth.id);
    return res.status(resultado.status).json({ mensaje: resultado.mensaje });
  } catch (error) {
    console.error("Error al cancelar pedido:", error);
    return res.status(500).json({ mensaje: "Error interno al cancelar el pedido." });
  }
};
