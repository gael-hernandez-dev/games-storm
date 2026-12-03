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
import {
  verificarToken,
  requerirTipo,
  requerirRol,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Categorías (lectura pública para filtros en tienda web)
router.get('/categorias', obtenerCategorias);
const soloAdministradores = [
  verificarToken,
  requerirTipo('USUARIO'),
  requerirRol('Admin', 'Administrador'),
];

router.post('/categorias', ...soloAdministradores, crearCategoria);
router.put('/categorias/:id', ...soloAdministradores, actualizarCategoria);
router.delete('/categorias/:id', ...soloAdministradores, eliminarCategoria);

// Roles (solo personal)
router.get('/roles', verificarToken, requerirTipo('USUARIO'), obtenerRoles);
router.post('/roles', ...soloAdministradores, crearRol);

// Métodos de pago (público o autenticado)
router.get('/metodos-pago', obtenerMetodosPago);

// Cajas (solo personal PDV)
router.get('/cajas', obtenerCajas);

export default router;