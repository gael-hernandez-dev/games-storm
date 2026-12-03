import { Router } from 'express';
import {
  obtenerProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} from '../controllers/productos.controller.js';
import {
  verificarToken,
  requerirTipo,
  requerirRol,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Rutas públicas
router.get('/', obtenerProductos);
router.get('/:id', obtenerProductoPorId);

// Rutas protegidas
const soloAdministradores = [
  verificarToken,
  requerirTipo('USUARIO'),
  requerirRol('Admin', 'Administrador'),
];

router.post('/', ...soloAdministradores, crearProducto);
router.put('/:id', ...soloAdministradores, actualizarProducto);
router.delete('/:id', ...soloAdministradores, eliminarProducto);

export default router;