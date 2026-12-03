import { Router } from 'express';
import {
  obtenerUsuarios,
  obtenerUsuarioPorId,
  actualizarUsuario,
  eliminarUsuario,
} from '../controllers/usuarios.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas de gestión de personal requieren ser USUARIO autenticado
router.use(verificarToken, requerirTipo('USUARIO'));

router.get('/', obtenerUsuarios);
router.get('/:id', obtenerUsuarioPorId);
router.put('/:id', actualizarUsuario);
router.delete('/:id', eliminarUsuario);

export default router;