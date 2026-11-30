import { db } from '../config/conexion_db.js';
import { ModeloBase } from './base.model.js';

class CarritoModelo extends ModeloBase {
  constructor() {
    super('carrito', 'id_carrito');
  }

  async obtenerOCrearPorCliente(cliente_id) {
    const rows = await db.query(
      'SELECT * FROM carrito WHERE cliente_id = ? LIMIT 1',
      [cliente_id]
    );

    if (rows.length > 0) return rows[0];

    const result = await db.query(
      'INSERT INTO carrito (cliente_id) VALUES (?)',
      [cliente_id]
    );
    return { id_carrito: result.insertId, cliente_id };
  }

  async obtenerDetalle(cliente_id) {
    const carrito = await this.obtenerOCrearPorCliente(cliente_id);

    const items = await db.query(
      `SELECT dc.id_detalle_carrito, dc.producto_id, dc.cantidad,
              p.nombre, p.img_url, p.precio, p.stock,
              (dc.cantidad * p.precio) AS subtotal
       FROM detalle_carrito dc
       INNER JOIN productos p ON dc.producto_id = p.id_producto
       WHERE dc.carrito_id = ? AND p.estado = TRUE`,
      [carrito.id_carrito]
    );

    const total = items.reduce((acc, item) => acc + Number(item.subtotal), 0);

    return {
      id_carrito: carrito.id_carrito,
      items,
      total: Number(total.toFixed(2)),
    };
  }

  async agregarProducto(cliente_id, producto_id, cantidad = 1) {
    const carrito = await this.obtenerOCrearPorCliente(cliente_id);

    const existente = await db.query(
      `SELECT id_detalle_carrito, cantidad
       FROM detalle_carrito
       WHERE carrito_id = ? AND producto_id = ?`,
      [carrito.id_carrito, producto_id]
    );

    if (existente.length > 0) {
      const nuevaCantidad = existente[0].cantidad + Number(cantidad);
      await db.query(
        'UPDATE detalle_carrito SET cantidad = ? WHERE id_detalle_carrito = ?',
        [nuevaCantidad, existente[0].id_detalle_carrito]
      );
    } else {
      await db.query(
        'INSERT INTO detalle_carrito (carrito_id, producto_id, cantidad) VALUES (?, ?, ?)',
        [carrito.id_carrito, producto_id, cantidad]
      );
    }

    return await this.obtenerDetalle(cliente_id);
  }

  async actualizarCantidad(cliente_id, producto_id, cantidad) {
    const carrito = await this.obtenerOCrearPorCliente(cliente_id);

    if (cantidad <= 0) {
      return await this.eliminarProducto(cliente_id, producto_id);
    }

    const result = await db.query(
      `UPDATE detalle_carrito
       SET cantidad = ?
       WHERE carrito_id = ? AND producto_id = ?`,
      [cantidad, carrito.id_carrito, producto_id]
    );

    return result.affectedRows > 0;
  }

  async eliminarProducto(cliente_id, producto_id) {
    const carrito = await this.obtenerOCrearPorCliente(cliente_id);
    const result = await db.query(
      'DELETE FROM detalle_carrito WHERE carrito_id = ? AND producto_id = ?',
      [carrito.id_carrito, producto_id]
    );
    return result.affectedRows > 0;
  }

  async vaciar(cliente_id) {
    const carrito = await this.obtenerOCrearPorCliente(cliente_id);
    await db.query('DELETE FROM detalle_carrito WHERE carrito_id = ?', [
      carrito.id_carrito,
    ]);
  }
}

export const carritoModelo = new CarritoModelo();