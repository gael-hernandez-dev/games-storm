import { Router } from 'express';
import {
  obtenerCarrito,
  agregarAlCarrito,
  actualizarItemCarrito,
  eliminarItemCarrito,
  vaciarCarrito,
} from '../controllers/carrito.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// Solo clientes autenticados manejan su propio carrito
router.use(verificarToken, requerirTipo('CLIENTE'));

router.get('/', obtenerCarrito);
router.post('/items', agregarAlCarrito);
router.put('/items/:productoId', actualizarItemCarrito);
router.delete('/items/:productoId', eliminarItemCarrito);
router.delete('/', vaciarCarrito);

export default router;