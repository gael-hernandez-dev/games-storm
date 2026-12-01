import { db } from "../config/conexion_db.js";

export class ModeloBase {
  constructor(tabla, columnaId) {
    this.tabla = tabla;
    this.columnaId = columnaId;
  }

  async obtenerTodos() {
    return await db.query(`SELECT * FROM ${this.tabla}`);
  }

  async obtenerPorId(id) {
    const rows = await db.query(
      `SELECT * FROM ${this.tabla} WHERE ${this.columnaId} = ?`,
      [id],
    );

    return rows[0] || null;
  }

  async eliminar(id) {
    const result = await db.query(
      `DELETE FROM ${this.tabla} WHERE ${this.columnaId} = ?`,
      [id],
    );

    return result.affectedRows > 0;
  }
}
