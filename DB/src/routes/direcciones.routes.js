import { Router } from 'express';
import {
  obtenerMisDirecciones,
  crearDireccion,
  actualizarDireccion,
  eliminarDireccion,
} from '../controllers/direcciones.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// Solo clientes autenticados administran sus propias direcciones
router.use(verificarToken, requerirTipo('CLIENTE'));

router.get('/', obtenerMisDirecciones);
router.post('/', crearDireccion);
router.put('/:id', actualizarDireccion);
router.delete('/:id', eliminarDireccion);

export default router;