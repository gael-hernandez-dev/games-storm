import { Router } from 'express';
import {
  obtenerClientes,
  obtenerClientePorId,
  actualizarMiPerfil,
} from '../controllers/clientes.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// El cliente autenticado edita su propio perfil (toma el id directo del JWT)
router.put('/perfil', verificarToken, requerirTipo('CLIENTE'), actualizarMiPerfil);

// El personal puede consultar la lista y detalle de clientes
router.get('/', verificarToken, requerirTipo('USUARIO'), obtenerClientes);
router.get('/:id', verificarToken, requerirTipo('USUARIO'), obtenerClientePorId);

export default router;