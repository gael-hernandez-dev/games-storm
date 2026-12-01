import { Router } from 'express';
import {
  obtenerCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
  obtenerRoles,
  crearRol,
  obtenerMetodosPago,
  obtenerCajas,
} from '../controllers/catalogos.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// Categorías (lectura pública para filtros en tienda web)
router.get('/categorias', obtenerCategorias);
router.post('/categorias', verificarToken, requerirTipo('USUARIO'), crearCategoria);
router.put('/categorias/:id', verificarToken, requerirTipo('USUARIO'), actualizarCategoria);
router.delete('/categorias/:id', verificarToken, requerirTipo('USUARIO'), eliminarCategoria);

// Roles (solo personal)
router.get('/roles', verificarToken, requerirTipo('USUARIO'), obtenerRoles);
router.post('/roles', verificarToken, requerirTipo('USUARIO'), crearRol);

// Métodos de pago (público o autenticado)
router.get('/metodos-pago', obtenerMetodosPago);

// Cajas (solo personal PDV)
router.get('/cajas', verificarToken, requerirTipo('USUARIO'), obtenerCajas);

export default router;