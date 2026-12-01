import { db } from '../config/conexion_db.js';
import { ModeloBase } from './base.model.js';

class PagoModelo extends ModeloBase {
  constructor() {
    super('pago', 'id_pago');
  }

  async crear({
    venta_id,
    metodo_pago_id,
    monto,
    referencia_externa = null,
    estado_pago = 'Pendiente',
  }) {
    const result = await db.query(
      `INSERT INTO pago (venta_id, metodo_pago_id, monto, referencia_externa, estado_pago)
       VALUES (?, ?, ?, ?, ?)`,
      [venta_id, metodo_pago_id, monto, referencia_externa, estado_pago]
    );
    return result.insertId;
  }

  async actualizarPorVenta(venta_id, { referencia_externa, estado_pago }) {
    const result = await db.query(
      `UPDATE pago
       SET referencia_externa = ?, estado_pago = ?
       WHERE venta_id = ?`,
      [referencia_externa, estado_pago, venta_id]
    );
    return result.affectedRows > 0;
  }

  async actualizarEstadoVenta(venta_id, estado) {
    await db.query('UPDATE venta SET estado = ? WHERE id_venta = ?', [
      estado,
      venta_id,
    ]);
  }
}

export const pagoModelo = new PagoModelo();