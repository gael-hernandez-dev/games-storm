import { Router } from 'express';
import {
  crearUsuario,
  obtenerUsuarios,
  obtenerUsuarioPorId,
  actualizarUsuario,
  eliminarUsuario,
} from '../controllers/usuarios.controller.js';
import {
  verificarToken,
  requerirTipo,
  requerirRol,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas de gestión de personal requieren ser USUARIO autenticado
router.use(
  verificarToken,
  requerirTipo('USUARIO'),
  requerirRol('Admin', 'Administrador'),
);

router.post('/', crearUsuario);
router.get('/', obtenerUsuarios);
router.get('/:id', obtenerUsuarioPorId);
router.put('/:id', actualizarUsuario);
router.delete('/:id', eliminarUsuario);

export default router;