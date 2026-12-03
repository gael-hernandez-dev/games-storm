import { Router } from 'express';
import {
  obtenerProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} from '../controllers/productos.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// Rutas públicas
router.get('/', obtenerProductos);
router.get('/:id', obtenerProductoPorId);

// Rutas protegidas
router.post('/', verificarToken, requerirTipo('USUARIO'), crearProducto);
router.put('/:id', verificarToken, requerirTipo('USUARIO'), actualizarProducto);
router.delete('/:id', verificarToken, requerirTipo('USUARIO'), eliminarProducto);

export default router;