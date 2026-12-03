import { Router } from 'express';
import {
  obtenerClientes,
  obtenerClientePorId,
  obtenerMiPerfil,
  actualizarMiPerfil,
} from '../controllers/clientes.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// El cliente autenticado solo consulta y edita su propio perfil (id del JWT).
router.get('/perfil', verificarToken, requerirTipo('CLIENTE'), obtenerMiPerfil);
router.put('/perfil', verificarToken, requerirTipo('CLIENTE'), actualizarMiPerfil);

// El personal puede consultar la lista y detalle de clientes
router.get('/', verificarToken, requerirTipo('USUARIO'), obtenerClientes);
router.get('/:id', verificarToken, requerirTipo('USUARIO'), obtenerClientePorId);

export default router;