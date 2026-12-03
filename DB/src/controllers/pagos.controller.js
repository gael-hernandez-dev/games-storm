import { MercadoPagoConfig, Preference, Payment } from "mercadopago";
import { carritoModelo } from "../models/carrito.model.js";
import { ventaModelo } from "../models/ventas.model.js";
import { pagoModelo } from "../models/pagos.model.js";

const obtenerClienteMP = () => {
  if (!process.env.MP_ACCESS_TOKEN) {
    throw new Error("Falta configurar MP_ACCESS_TOKEN en el archivo .env");
  }
  return new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN,
  });
};

// 1. Cobro manual/mixto en PDV (opcional, el cobro normal ya va en POST /api/ventas/pdv)
export const registrarPagoPDV = async (req, res) => {
  try {
    const {
      venta_id,
      metodo_pago_id,
      monto,
      referencia_externa = null,
    } = req.body;

    if (!venta_id || !metodo_pago_id || !monto || monto <= 0) {
      return res
        .status(400)
        .json({
          mensaje: "venta_id, metodo_pago_id y monto valido son obligatorios",
        });
    }

    const id_pago = await pagoModelo.crear({
      venta_id,
      metodo_pago_id,
      monto,
      referencia_externa,
      estado_pago: "Aprobado",
    });

    res.status(201).json({ mensaje: "Pago registrado correctamente", id_pago });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al registrar el pago en PDV" });
  }
};

// 2. Checkout Web: crea venta Pendiente + pago Pendiente + preferencia de Mercado Pago
export const crearPreferenciaMP = async (req, res) => {
  try {
    const { direccion_id = null, metodo_pago_id = 3 } = req.body || {};
    const carrito = await carritoModelo.obtenerDetalle(req.auth.id);

    if (carrito.items.length === 0) {
      return res.status(400).json({ mensaje: "Tu carrito esta vacio" });
    }

    const mpClient = obtenerClienteMP();

    // Crear venta Pendiente, descontar stock y vaciar carrito
    const itemsVenta = carrito.items.map((i) => ({
      producto_id: i.producto_id,
      cantidad: i.cantidad,
    }));

    const venta = await ventaModelo.registrarVenta({
      caja_id: null,
      usuario_id: null,
      cliente_id: req.auth.id,
      direccion_id,
      estado: "Pendiente",
      tipo_venta: "WEB",
      items: itemsVenta,
      vaciarCarritoCliente: true,
    });

    // Registrar pago inicial como Pendiente
    await pagoModelo.crear({
      venta_id: venta.id_venta,
      metodo_pago_id,
      monto: venta.total,
      estado_pago: "Pendiente",
    });

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5500";
    const body = {
      items: carrito.items.map((item) => ({
        id: String(item.producto_id),
        title: item.nombre,
        quantity: Number(item.cantidad),
        unit_price: Number(item.precio),
        currency_id: "MXN",
      })),
      external_reference: String(venta.id_venta),
      back_urls: {
        success: `${frontendUrl}/ResultadoPago.html?resultado=exitoso`,
        failure: `${frontendUrl}/ResultadoPago.html?resultado=fallido`,
        pending: `${frontendUrl}/ResultadoPago.html?resultado=pendiente`,
      },
    };

    // Mercado Pago solo permite auto_return con URLs https
    if (frontendUrl.startsWith("https://")) {
      body.auto_return = "approved";
    }

    if (process.env.WEBHOOK_URL) {
      body.notification_url = process.env.WEBHOOK_URL;
    }

    const preference = new Preference(mpClient);
    const mpResponse = await preference.create({ body });

    res.status(201).json({
      mensaje: "Preferencia de pago generada",
      id_venta: venta.id_venta,
      total: venta.total,
      preference_id: mpResponse.id,
      init_point: mpResponse.init_point,
      sandbox_init_point: mpResponse.sandbox_init_point,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({
        mensaje: error.message || "Error al crear preferencia de Mercado Pago",
      });
  }
};

// 3. Webhook de Mercado Pago: confirma el pago y actualiza pago + venta
export const webhookMercadoPago = async (req, res) => {
  try {
    const tipo = req.body?.type || req.query?.topic;
    const paymentId = req.body?.data?.id || req.query?.id;

    if (tipo === "payment" && paymentId) {
      const mpClient = obtenerClienteMP();
      const paymentApi = new Payment(mpClient);
      const pagoMP = await paymentApi.get({ id: paymentId });

      const ventaId = Number(pagoMP.external_reference);
      if (ventaId) {
        const mapaEstados = {
          approved: "Aprobado",
          rejected: "Rechazado",
          cancelled: "Rechazado",
          refunded: "Reembolsado",
        };

        const estadoPago = mapaEstados[pagoMP.status] || "Pendiente";

        await pagoModelo.actualizarPorVenta(ventaId, {
          referencia_externa: String(pagoMP.id),
          estado_pago: estadoPago,
        });

        if (estadoPago === "Aprobado") {
          await pagoModelo.actualizarEstadoVenta(ventaId, "Completado");
        } else if (estadoPago === "Rechazado") {
          await pagoModelo.actualizarEstadoVenta(ventaId, "Cancelado");
        }
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error("Error en webhook MP:", error);
    res.sendStatus(500);
  }
};
