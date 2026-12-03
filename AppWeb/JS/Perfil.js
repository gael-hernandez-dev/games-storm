import { apiFetch, cerrarSesion, obtenerToken } from './api.js';

const avisoInvitado = document.getElementById('aviso-invitado');
const datosPerfil = document.getElementById('datos-perfil');
const nombrePerfil = document.getElementById('perfil-nombre');
const correoPerfil = document.getElementById('perfil-correo');
const fechaPerfil = document.getElementById('perfil-fecha');
const errorPerfil = document.getElementById('perfil-error');
const botonCerrarSesion = document.getElementById('btn-cerrar-sesion');
const listaDirecciones = document.getElementById('lista-direcciones');
const linkLoginDirecciones = document.getElementById('link-login-direcciones');
const tablaPedidos = document.getElementById('tabla-pedidos');
const listaPedidos = document.getElementById('lista-pedidos');

botonCerrarSesion.addEventListener('click', cerrarSesion);

function mostrarError(mensaje) {
  errorPerfil.textContent = mensaje;
  errorPerfil.hidden = false;
}

function formatearFecha(fecha) {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) {
    return 'No disponible';
  }

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(valor);
}

// Renderiza direcciones como texto plano para evitar interpretar datos de la BD como HTML.
function mostrarDirecciones(direcciones) {
  listaDirecciones.replaceChildren();
  if (direcciones.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'estado-vacio';
    vacio.textContent = 'No tienes direcciones guardadas.';
    listaDirecciones.append(vacio);
    return;
  }

  for (const direccion of direcciones) {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'direccion-guardada';

    const encabezado = document.createElement('h3');
    encabezado.textContent = `${direccion.calle} ${direccion.numero_exterior}`;
    tarjeta.append(encabezado);

    const ubicacion = document.createElement('p');
    const interior = direccion.numero_interior
      ? `, interior ${direccion.numero_interior}`
      : '';
    ubicacion.textContent =
      `${direccion.colonia}, ${direccion.ciudad}, ${direccion.estado}, C.P. ${direccion.codigo_postal}${interior}`;
    tarjeta.append(ubicacion);

    if (direccion.referencias) {
      const referencias = document.createElement('p');
      referencias.textContent = `Referencias: ${direccion.referencias}`;
      tarjeta.append(referencias);
    }

    listaDirecciones.append(tarjeta);
  }
}

function mostrarPedidos(pedidos) {
  listaPedidos.replaceChildren();
  if (pedidos.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 4;
    celda.textContent = 'Aún no tienes compras registradas.';
    fila.append(celda);
    listaPedidos.append(fila);
    return;
  }

  const moneda = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  });

  for (const pedido of pedidos) {
    const fila = document.createElement('tr');
    const valores = [
      `#${pedido.id_venta}`,
      formatearFecha(pedido.fecha_venta),
      pedido.estado,
      moneda.format(Number(pedido.total)),
    ];

    for (const valor of valores) {
      const celda = document.createElement('td');
      celda.textContent = valor;
      fila.append(celda);
    }

    listaPedidos.append(fila);
  }
}

async function cargarPerfil() {
  if (!obtenerToken()) {
    return;
  }

  avisoInvitado.hidden = true;
  botonCerrarSesion.hidden = false;
  linkLoginDirecciones.hidden = true;
  nombrePerfil.textContent = 'Cargando...';
  correoPerfil.textContent = 'Cargando...';
  fechaPerfil.textContent = 'Cargando...';

  // Cada sección falla por separado para conservar el resto del perfil disponible.
  const resultados = await Promise.allSettled([
    apiFetch('/clientes/perfil'),
    apiFetch('/direcciones'),
    apiFetch('/ventas/mis-compras'),
  ]);
  const errorAutenticacion = resultados.find(
    (resultado) =>
      resultado.status === 'rejected'
      && (resultado.reason.status === 401 || resultado.reason.status === 403)
  );
  if (errorAutenticacion) {
    cerrarSesion();
    return;
  }

  const mensajesError = [];
  const [perfil, direcciones, pedidos] = resultados;
  tablaPedidos.classList.remove('bloqueado');

  if (perfil.status === 'fulfilled') {
    const cliente = perfil.value;
    nombrePerfil.textContent = `${cliente.nombre} ${cliente.apellidos}`.trim();
    correoPerfil.textContent = cliente.correo;
    fechaPerfil.textContent = formatearFecha(cliente.fecha_registro);
    datosPerfil.classList.remove('bloqueado');
  } else {
    nombrePerfil.textContent = 'No disponible';
    correoPerfil.textContent = 'No disponible';
    fechaPerfil.textContent = 'No disponible';
    mensajesError.push(`perfil: ${perfil.reason.message}`);
  }

  if (direcciones.status === 'fulfilled') {
    mostrarDirecciones(direcciones.value);
  } else {
    listaDirecciones.replaceChildren();
    const errorDirecciones = document.createElement('p');
    errorDirecciones.className = 'estado-vacio';
    errorDirecciones.textContent = 'No se pudieron cargar tus direcciones.';
    listaDirecciones.append(errorDirecciones);
    mensajesError.push(`direcciones: ${direcciones.reason.message}`);
  }

  if (pedidos.status === 'fulfilled') {
    mostrarPedidos(pedidos.value);
  } else {
    mostrarPedidos([]);
    listaPedidos.firstElementChild.firstElementChild.textContent =
      'No se pudo cargar tu historial de compras.';
    mensajesError.push(`compras: ${pedidos.reason.message}`);
  }

  if (mensajesError.length > 0) {
    mostrarError(`No se pudo cargar toda la información: ${mensajesError.join('; ')}`);
  } else {
    errorPerfil.hidden = true;
  }
}

cargarPerfil();
