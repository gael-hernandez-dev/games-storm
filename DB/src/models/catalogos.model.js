import { db } from '../config/conexion_db.js';
import { ModeloBase } from './base.model.js';

class CategoriaModelo extends ModeloBase {
  constructor() {
    super('categorias', 'id_categoria');
  }

  async crear(categoria) {
    const result = await db.query(
      'INSERT INTO categorias (categoria) VALUES (?)',
      [categoria]
    );
    return result.insertId;
  }

  async actualizar(id, categoria) {
    const result = await db.query(
      'UPDATE categorias SET categoria = ? WHERE id_categoria = ?',
      [categoria, id]
    );
    return result.affectedRows > 0;
  }
}

class RolModelo extends ModeloBase {
  constructor() {
    super('roles', 'id_rol');
  }

  async crear(rol) {
    const result = await db.query('INSERT INTO roles (rol) VALUES (?)', [rol]);
    return result.insertId;
  }
}

class MetodoPagoModelo extends ModeloBase {
  constructor() {
    super('metodos_pago', 'id_metodo_pago');
  }
}

class CajaModelo extends ModeloBase {
  constructor() {
    super('caja', 'id_caja');
  }
}

export const categoriaModel = new CategoriaModelo();
export const rolModel = new RolModelo();
export const metodoPagoModel = new MetodoPagoModelo();
export const cajaModel = new CajaModelo();