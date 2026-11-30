import { db } from "../config/conexion_db.js";
import { ModeloBase } from "./base.model.js";

class UsuarioModelo extends ModeloBase {
  constructor() {
    super("usuarios", "id_usuario");
  }

  async obtenerTodos() {
    return await db.query(`
      SELECT u.id_usuario, u.nombre, u.apellidos, u.correo, u.rol_id, r.rol
      FROM usuarios u
      INNER JOIN roles r ON u.rol_id = r.id_rol
    `);
  }

  async obtenerPorId(id) {
    const rows = await db.query(
      `SELECT u.id_usuario, u.nombre, u.apellidos, u.correo, u.rol_id, r.rol
       FROM usuarios u
       INNER JOIN roles r ON u.rol_id = r.id_rol
       WHERE u.id_usuario = ?`,
      [id],
    );
    return rows[0] || null;
  }

  async obtenerPorCorreo(correo) {
    const rows = await db.query(
      `SELECT u.*, r.rol
       FROM usuarios u
       INNER JOIN roles r ON u.rol_id = r.id_rol
       WHERE u.correo = ?`,
      [correo],
    );
    return rows[0] || null;
  }

  async crear({ nombre, apellidos, correo, contra_hash, rol_id }) {
    const result = await db.query(
      `INSERT INTO usuarios (nombre, apellidos, correo, contra_hash, rol_id)
       VALUES (?, ?, ?, ?, ?)`,
      [nombre, apellidos, correo, contra_hash, rol_id],
    );
    return result.insertId;
  }

  async actualizar(id, { nombre, apellidos, correo, rol_id }) {
    const result = await db.query(
      `UPDATE usuarios
     SET nombre = ?, apellidos = ?, correo = ?, rol_id = ?
     WHERE id_usuario = ?`,
      [nombre, apellidos, correo, rol_id, id],
    );
    return result.affectedRows > 0;
  }
}

export const usuarioModelo = new UsuarioModelo();
