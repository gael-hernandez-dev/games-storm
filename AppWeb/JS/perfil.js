import { apiFetch, obtenerToken, obtenerCliente, cerrarSesion } from "./api.js";

const token = obtenerToken();

// Referencias del DOM
const tituloPrincipal = document.getElementById("titulo-principal-perfil");
const iconoBanner = document.getElementById("icono-banner");
const etiquetaBanner = document.getElementById("etiqueta-banner");
const tituloBanner = document.getElementById("titulo-invitado");
const textoBanner = document.getElementById("texto-banner");
const accionesBanner = document.getElementById("acciones-banner");
const modalCancelar = document.getElementById("modal-cancelar");
const modalCancelarTexto = document.getElementById("modal-cancelar-texto");
const modalCancelarError = document.getElementById("modal-cancelar-error");
const btnModalCerrar = document.getElementById("btn-modal-cerrar");
const btnModalConfirmar = document.getElementById("btn-modal-confirmar");

let pedidoIdPorCancelar = null;

const listaDatos = document.getElementById("lista-datos");
const datoNombre = document.getElementById("dato-nombre");
const datoCorreo = document.getElementById("dato-correo");
const datoFecha = document.getElementById("dato-fecha");
const notaDatos = document.getElementById("nota-datos");

const alertaDirecciones = document.getElementById("alerta-direcciones");
const contenedorDirecciones = document.getElementById("contenedor-direcciones");
const enlaceDireccionesInvitado = document.getElementById(
  "enlace-direcciones-invitado",
);
const btnToggleDireccion = document.getElementById("btn-toggle-direccion");
const formDireccion = document.getElementById("form-direccion");
const btnCancelarDir = document.getElementById("btn-cancelar-dir");
const btnGuardarDir = document.getElementById("btn-guardar-dir");

const contenedorTablaPedidos = document.getElementById(
  "contenedor-tabla-pedidos",
);
const tbodyPedidos = document.getElementById("tbody-pedidos");

//Ventana modal

function abrirModalCancelar(id) {
  pedidoIdPorCancelar = id;
  modalCancelarTexto.textContent = `¿Seguro que deseas cancelar el pedido #${id}? Esta acción no se puede deshacer.`;
  modalCancelarError.hidden = true;
  btnModalConfirmar.disabled = false;
  btnModalConfirmar.textContent = "Sí, cancelar pedido";
  modalCancelar.hidden = false;
}

function cerrarModalCancelar() {
  pedidoIdPorCancelar = null;
  modalCancelar.hidden = true;
}

btnModalCerrar?.addEventListener("click", cerrarModalCancelar);
modalCancelar?.addEventListener("click", (e) => {
  if (e.target === modalCancelar) cerrarModalCancelar();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modalCancelar && !modalCancelar.hidden) {
    cerrarModalCancelar();
  }
});

btnModalConfirmar?.addEventListener("click", async () => {
  if (!pedidoIdPorCancelar) return;

  modalCancelarError.hidden = true;
  btnModalConfirmar.disabled = true;
  btnModalConfirmar.textContent = "Cancelando...";

  try {
    await apiFetch(`/ventas/${pedidoIdPorCancelar}/cancelar`, {
      method: "PUT",
    });
    cerrarModalCancelar();
    await cargarPedidos();
  } catch (error) {
    modalCancelarError.textContent = error.message;
    modalCancelarError.hidden = false;
    btnModalConfirmar.disabled = false;
    btnModalConfirmar.textContent = "Sí, cancelar pedido";
  }
});

function formatearFecha(fechaIso) {
  if (!fechaIso) return "No disponible";
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return fechaIso;
  return fecha.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatearMoneda(monto) {
  const valor = Number(monto) || 0;
  return valor.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });
}

function mostrarAlertaDir(mensaje, tipo = "error") {
  alertaDirecciones.textContent = mensaje;
  alertaDirecciones.className = `alerta-perfil alerta-perfil-${tipo}`;
  alertaDirecciones.hidden = false;
}

function ocultarAlertaDir() {
  alertaDirecciones.hidden = true;
}

function obtenerClaseEstado(estado = "") {
  const normalizado = estado.toLowerCase();
  if (
    normalizado.includes("complet") ||
    normalizado.includes("aprob") ||
    normalizado.includes("pagad")
  ) {
    return "estado-completado";
  }
  if (normalizado.includes("cancel") || normalizado.includes("rechaz")) {
    return "estado-cancelado";
  }
  return "estado-pendiente";
}

function renderizarDatosCliente(cliente) {
  const nombreCompleto =
    [cliente?.nombre, cliente?.apellidos].filter(Boolean).join(" ").trim() ||
    "Cliente";
  const primerNombre = cliente?.nombre || "Jugador";
  const inicial = primerNombre.charAt(0).toUpperCase();

  tituloPrincipal.textContent = `Hola, ${primerNombre}`;
  iconoBanner.textContent = inicial;
  etiquetaBanner.textContent = "SESIÓN ACTIVA";
  tituloBanner.textContent = nombreCompleto;
  textoBanner.textContent =
    "Tu cuenta está conectada. Aquí puedes revisar tus direcciones de envío y el historial de tus compras.";

  accionesBanner.innerHTML = `
    <a class="boton-perfil boton-perfil-principal" href="Catalogo.html">
      Ir al catálogo <span aria-hidden="true">→</span>
    </a>
    <button type="button" class="boton-perfil boton-perfil-secundario" id="btn-cerrar-sesion">
      Cerrar sesión
    </button>
  `;

  document.getElementById("btn-cerrar-sesion").addEventListener("click", () => {
    cerrarSesion();
  });

  listaDatos.classList.remove("bloqueado");
  datoNombre.textContent = nombreCompleto;
  datoCorreo.textContent = cliente?.correo || "Sin correo registrado";
  datoFecha.textContent = formatearFecha(cliente?.fecha_registro);
  notaDatos.textContent =
    "Tus datos están protegidos y vinculados a tu sesión de GamesStorm.";
}

async function cargarDirecciones() {
  try {
    const res = await apiFetch("/direcciones");
    const direcciones = Array.isArray(res)
      ? res
      : res.direcciones || res.data || [];

    if (direcciones.length === 0) {
      contenedorDirecciones.innerHTML = `
        <div class="estado-vacio">
          <p class="icono-estado-vacio" aria-hidden="true">⌂</p>
          <p>Aún no tienes direcciones guardadas.</p>
        </div>
      `;
      return;
    }

    contenedorDirecciones.innerHTML = `
      <div class="lista-direcciones">
        ${direcciones
          .map((dir) => {
            const id = dir.id_direccion ?? dir.id;
            const linea1 = [dir.calle, dir.numero_exterior, dir.numero_interior]
              .filter(Boolean)
              .join(" ");
            const linea2 = [
              dir.colonia,
              dir.ciudad,
              dir.estado,
              dir.codigo_postal ? `C.P. ${dir.codigo_postal}` : "",
            ]
              .filter(Boolean)
              .join(", ");
            const refs = dir.referencias
              ? `<p>Ref: ${dir.referencias}</p>`
              : "";

            return `
            <article class="item-direccion">
              <div class="item-direccion-info">
                <strong>${linea1 || "Dirección registrada"}</strong>
                <p>${linea2}</p>
                ${refs}
              </div>
              <button type="button" class="btn-eliminar-dir" data-id="${id}">Eliminar</button>
            </article>
          `;
          })
          .join("")}
      </div>
    `;

    contenedorDirecciones
      .querySelectorAll(".btn-eliminar-dir")
      .forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.id;
          btn.disabled = true;
          btn.textContent = "Eliminando...";
          ocultarAlertaDir();

          try {
            await apiFetch(`/direcciones/${id}`, { method: "DELETE" });
            mostrarAlertaDir("Dirección eliminada.", "exito");
            await cargarDirecciones();
          } catch (error) {
            mostrarAlertaDir(error.message);
            btn.disabled = false;
            btn.textContent = "Eliminar";
          }
        });
      });
  } catch (error) {
    contenedorDirecciones.innerHTML = `
      <div class="estado-vacio">
        <p>No se pudieron cargar tus direcciones: ${error.message}</p>
      </div>
    `;
  }
}

async function cargarPedidos() {
  contenedorTablaPedidos.classList.remove("bloqueado");
  contenedorTablaPedidos.classList.add("desbloqueado");

  try {
    const res = await apiFetch("/ventas/mis-compras");
    const pedidos = Array.isArray(res)
      ? res
      : res.compras || res.ventas || res.data || [];

    if (pedidos.length === 0) {
      tbodyPedidos.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center;">Todavía no has realizado ningún pedido.</td>
        </tr>
      `;
      return;
    }

    tbodyPedidos.innerHTML = pedidos
      .map((venta) => {
        const folio = venta.id_venta ?? venta.id ?? "-";
        const fecha = formatearFecha(
          venta.fecha_venta || venta.fecha || venta.created_at,
        );
        const estado = venta.estado || "Pendiente";
        const total = formatearMoneda(venta.total);
        const claseBadge = obtenerClaseEstado(estado);
        const esPendiente = estado.toLowerCase().includes("pendient");

        return `
        <tr>
          <td>#${folio}</td>
          <td>${fecha}</td>
          <td><span class="estado-badge ${claseBadge}">${estado}</span></td>
          <td>${total}</td>
          <td>
            ${
              esPendiente
                ? `<button type="button" class="btn-eliminar-dir btn-cancelar-pedido" data-id="${folio}">Cancelar</button>`
                : '<span style="opacity: 0.5;">—</span>'
            }
          </td>
        </tr>
      `;
      })
      .join("");

    tbodyPedidos.querySelectorAll(".btn-cancelar-pedido").forEach((btn) => {
      btn.addEventListener("click", () => abrirModalCancelar(btn.dataset.id));
    });
  } catch (error) {
    tbodyPedidos.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center;">No se pudieron consultar tus pedidos (${error.message}).</td>
      </tr>
    `;
  }
}

async function inicializarPerfil() {
  if (!token) return; // Se queda en vista de invitado

  // Mostrar datos guardados en localStorage inmediatamente
  const clienteLocal = obtenerCliente();
  renderizarDatosCliente(clienteLocal);

  // Activar sección de direcciones
  enlaceDireccionesInvitado.hidden = true;
  btnToggleDireccion.hidden = false;

  btnToggleDireccion.addEventListener("click", () => {
    ocultarAlertaDir();
    formDireccion.hidden = !formDireccion.hidden;
  });

  btnCancelarDir.addEventListener("click", () => {
    formDireccion.reset();
    formDireccion.hidden = true;
    ocultarAlertaDir();
  });

  formDireccion.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarAlertaDir();

    const payload = {
      calle: document.getElementById("dir-calle").value.trim(),
      colonia: document.getElementById("dir-colonia").value.trim(),
      codigo_postal: document.getElementById("dir-cp").value.trim(),
      ciudad: document.getElementById("dir-ciudad").value.trim(),
      estado: document.getElementById("dir-estado").value.trim(),
      referencias:
        document.getElementById("dir-referencias").value.trim() || null,
    };

    btnGuardarDir.disabled = true;
    btnGuardarDir.textContent = "Guardando...";

    try {
      await apiFetch("/direcciones", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      formDireccion.reset();
      formDireccion.hidden = true;
      mostrarAlertaDir("Dirección guardada correctamente.", "exito");
      await cargarDirecciones();
    } catch (error) {
      mostrarAlertaDir(error.message);
    } finally {
      btnGuardarDir.disabled = false;
      btnGuardarDir.textContent = "Guardar dirección";
    }
  });

  await Promise.all([cargarDirecciones(), cargarPedidos()]);
}

inicializarPerfil();
