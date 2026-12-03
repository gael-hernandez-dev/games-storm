import { Router } from 'express';
import {
  registrarCliente,
  loginCliente,
  registrarUsuario,
  loginUsuario,
  obtenerPerfil,
} from '../controllers/auth.controller.js';
import {
  verificarToken,
  requerirTipo,
  requerirRol,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Clientes (Web)
router.post('/clientes/registro', registrarCliente);
router.post('/clientes/login', loginCliente);

// Usuarios (Personal PDV)
router.post(
  '/usuarios/registro',
  verificarToken,
  requerirTipo('USUARIO'),
  requerirRol('Admin', 'Administrador'),
  registrarUsuario,
);
router.post('/usuarios/login', loginUsuario);

// Verificar sesión activa (requiere header Authorization: Bearer <token>)
router.get('/perfil', verificarToken, obtenerPerfil);

export default router;