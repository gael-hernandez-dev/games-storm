import { db } from "../config/conexion_db.js";
import { ModeloBase } from "./base.model.js";

class ProductoModelo extends ModeloBase {
  constructor() {
    super("productos", "id_producto");
  }

  async obtenerTodos() {
    return await db.query(`
            SELECT p.*, c.categoria 
            FROM productos p 
            INNER JOIN categorias c ON p.categoria_id = c.id_categoria
            WHERE p.estado = TRUE
        `);
  }

  async crear({ img_url, nombre, descripcion, precio, stock, categoria_id }) {
    const result = await db.query(
      `INSERT INTO productos (img_url, nombre, descripcion, precio, stock, categoria_id)
            VALUES (?, ?, ?, ?, ?, ?)`,
      [
        img_url || null,
        nombre,
        descripcion || null,
        precio,
        stock,
        categoria_id,
      ],
    );

    return result.insertId;
  }

  async actualizar(id, { img_url, nombre, descripcion, precio, stock, categoria_id }) {
    const result = await db.query(
      `UPDATE productos
       SET img_url = ?, nombre = ?, descripcion = ?, precio = ?, stock = ?, categoria_id = ?
       WHERE id_producto = ?`,
      [
        img_url || null,
        nombre,
        descripcion || null,
        precio,
        stock,
        categoria_id,
        id,
      ],
    );
    return result.affectedRows > 0;
  }

  async eliminar(id) {
    const result = await db.query(
      "UPDATE productos SET estado = FALSE WHERE id_producto = ?",
      [id],
    );
    return result.affectedRows > 0;
  }
}

export const productoModelo = new ProductoModelo();