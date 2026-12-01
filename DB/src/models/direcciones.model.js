import { db } from '../config/conexion_db.js';
import { ModeloBase } from './base.model.js';

class DireccionModelo extends ModeloBase {
  constructor() {
    super('direcciones', 'id_direccion');
  }

  async obtenerPorCliente(cliente_id) {
    return await db.query(
      'SELECT * FROM direcciones WHERE cliente_id = ? ORDER BY id_direccion DESC',
      [cliente_id]
    );
  }

  async crear(cliente_id, datos) {
    const {
      codigo_postal,
      estado,
      ciudad,
      colonia,
      calle,
      numero_exterior,
      numero_interior = null,
      referencias = null,
    } = datos;

    const result = await db.query(
      `INSERT INTO direcciones
       (cliente_id, codigo_postal, estado, ciudad, colonia, calle, numero_exterior, numero_interior, referencias)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cliente_id,
        codigo_postal,
        estado,
        ciudad,
        colonia,
        calle,
        numero_exterior,
        numero_interior,
        referencias,
      ]
    );
    return result.insertId;
  }

  async actualizarDeCliente(id_direccion, cliente_id, datos) {
    const {
      codigo_postal,
      estado,
      ciudad,
      colonia,
      calle,
      numero_exterior,
      numero_interior = null,
      referencias = null,
    } = datos;

    const result = await db.query(
      `UPDATE direcciones
       SET codigo_postal = ?, estado = ?, ciudad = ?, colonia = ?,
           calle = ?, numero_exterior = ?, numero_interior = ?, referencias = ?
       WHERE id_direccion = ? AND cliente_id = ?`,
      [
        codigo_postal,
        estado,
        ciudad,
        colonia,
        calle,
        numero_exterior,
        numero_interior,
        referencias,
        id_direccion,
        cliente_id,
      ]
    );
    return result.affectedRows > 0;
  }

  async eliminarDeCliente(id_direccion, cliente_id) {
    const result = await db.query(
      'DELETE FROM direcciones WHERE id_direccion = ? AND cliente_id = ?',
      [id_direccion, cliente_id]
    );
    return result.affectedRows > 0;
  }
}

export const direccionModelo = new DireccionModelo();