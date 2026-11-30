import { Router } from 'express';
import {
  crearVentaPDV,
  crearVentaWeb,
  obtenerVentas,
  obtenerMisCompras,
  obtenerVentaPorId,
} from '../controllers/ventas.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// Tienda Web (Clientes)
router.post('/web', verificarToken, requerirTipo('CLIENTE'), crearVentaWeb);
router.get('/mis-compras', verificarToken, requerirTipo('CLIENTE'), obtenerMisCompras);

// Punto de Venta (Personal)
router.post('/pdv', verificarToken, requerirTipo('USUARIO'), crearVentaPDV);
router.get('/', verificarToken, requerirTipo('USUARIO'), obtenerVentas);
router.get('/:id', verificarToken, obtenerVentaPorId);

export default router;