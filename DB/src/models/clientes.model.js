import { db } from "../config/conexion_db.js";
import { ModeloBase } from "./base.model.js";

class ClienteModelo extends ModeloBase {
  constructor() {
    super("clientes", "id_cliente");
  }

  // Polimorfismo: oculta contra_hash
  async obtenerTodos() {
    return await db.query(
      "SELECT id_cliente, nombre, apellidos, correo, fecha_registro FROM clientes",
    );
  }

  async obtenerPorId(id) {
    const rows = await db.query(
      "SELECT id_cliente, nombre, apellidos, correo, fecha_registro FROM clientes WHERE id_cliente = ?",
      [id],
    );
    return rows[0] || null;
  }

  // Solo para login (sí incluye contra_hash)
  async obtenerPorCorreo(correo) {
    const rows = await db.query("SELECT * FROM clientes WHERE correo = ?", [
      correo,
    ]);
    return rows[0] || null;
  }

  async crear({ nombre, apellidos, correo, contra_hash }) {
    const result = await db.query(
      `INSERT INTO clientes (nombre, apellidos, correo, contra_hash)
       VALUES (?, ?, ?, ?)`,
      [nombre, apellidos, correo, contra_hash],
    );
    return result.insertId;
  }

  async actualizar(id, { nombre, apellidos, correo }) {
    const result = await db.query(
      `UPDATE clientes
     SET nombre = ?, apellidos = ?, correo = ?
     WHERE id_cliente = ?`,
      [nombre, apellidos, correo, id],
    );
    return result.affectedRows > 0;
  }
}

export const clienteModelo = new ClienteModelo();
