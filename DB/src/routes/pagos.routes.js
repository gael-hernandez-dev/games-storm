import { Router } from 'express';
import {
  registrarPagoPDV,
  crearPreferenciaMP,
  webhookMercadoPago,
} from '../controllers/pagos.controller.js';
import { verificarToken, requerirTipo } from '../middlewares/auth.middleware.js';

const router = Router();

// PDV (Personal)
router.post('/pdv', verificarToken, requerirTipo('USUARIO'), registrarPagoPDV);

// Mercado Pago (Tienda Web)
router.post('/mercadopago/preferencia', verificarToken, requerirTipo('CLIENTE'), crearPreferenciaMP);

// Webhook publico (lo llama directamente Mercado Pago)
router.post('/mercadopago/webhook', webhookMercadoPago);

export default router;