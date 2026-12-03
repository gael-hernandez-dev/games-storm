import { apiFetch, obtenerToken, obtenerCliente } from "./api.js";

const FORMATEADOR_MONEDA = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN"
});
const COLORES_PRODUCTO = [
    "fondo-lila",
    "fondo-claro",
    "fondo-medio",
    "fondo-oscuro",
    "fondo-rosa"
];
const ICONOS_CATEGORIA = {
    "Videojuegos": "🎮",
    "Tarjetas de Regalo": "🎁",
    "Consolas": "🕹️",
    "Periféricos": "🎧",
    "Computadoras": "💻"
};

function escaparHtml(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function obtenerIcono(categoria) {
    return ICONOS_CATEGORIA[categoria] || "🎮";
}

function obtenerRutaImagen(ruta) {
    if (typeof ruta !== "string") return "";
    const limpia = ruta.trim();
    if (!limpia) return "";

    // Permite URLs externas (https:// o http://)
    if (/^https?:\/\/.+/i.test(limpia)) {
        return limpia;
    }

    // Permite rutas locales como "img/zelda-totk.jpg" y las resuelve desde AppWeb/pages/
    if (/^[a-zA-Z0-9_./-]+$/.test(limpia) && !limpia.split("/").includes("..")) {
        return `../${limpia.replace(/^\/+/, "")}`;
    }

    return "";
}

class CatalogoApp {
    constructor() {
        this.productos = [];
        this.categorias = [];
        this.articulosCarrito = [];
        this.direcciones = [];
        this.categoriaSeleccionada = "Todos";
        this.busqueda = "";
        this.orden = "destacados";
        this.panelAbierto = null;
        this.elementos = this.obtenerElementos();
    }

    obtenerElementos() {
        return {
            cuadricula: document.getElementById("cuadricula-productos"),
            campoBusqueda: document.getElementById("campo-busqueda"),
            selectorOrden: document.getElementById("selector-orden"),
            cantidadResultados: document.getElementById("cantidad-resultados"),
            mensajeVacio: document.getElementById("mensaje-vacio"),
            mensajeConexion: document.getElementById("mensaje-conexion"),
            listaCategorias: document.querySelector(".lista-categorias"),
            botonAbrirFiltros: document.getElementById("abrir-filtros"),
            panelFiltros: document.getElementById("panel-filtros"),
            botonAbrirCarrito: document.getElementById("abrir-carrito"),
            panelCarrito: document.getElementById("panel-carrito"),
            fondoPanel: document.getElementById("fondo-panel"),
            articulosCarrito: document.getElementById("articulos-carrito"),
            avisoCarritoVacio: document.getElementById("carrito-vacio"),
            contadorCarrito: document.getElementById("contador-carrito"),
            cantidadCarrito: document.getElementById("cantidad-carrito"),
            totalCarrito: document.getElementById("total-carrito"),
            alertaCarrito: document.getElementById("alerta-carrito"),
            bloqueDireccion: document.getElementById("bloque-direccion-carrito"),
            selectorDireccion: document.getElementById("selector-direccion-carrito"),
            btnPagarMp: document.getElementById("btn-pagar-mp"),
            avisoCompra: document.getElementById("aviso-compra"),
            enlacePerfil: document.querySelector(".enlace-perfil")
        };
    }

    async iniciar() {
        this.actualizarEncabezadoSesion();
        this.registrarEventos();
        await this.cargarCatalogo();
        await this.sincronizarSesionYCarrito();
    }

    actualizarEncabezadoSesion() {
        const token = obtenerToken();
        const cliente = obtenerCliente();
        if (token && cliente?.nombre && this.elementos.enlacePerfil) {
            this.elementos.enlacePerfil.textContent = `Hola, ${cliente.nombre}`;
        }
    }

    mostrarAlertaCarrito(mensaje) {
        const { alertaCarrito } = this.elementos;
        if (!alertaCarrito) return;
        alertaCarrito.textContent = mensaje;
        alertaCarrito.hidden = false;
    }

    ocultarAlertaCarrito() {
        const { alertaCarrito } = this.elementos;
        if (alertaCarrito) alertaCarrito.hidden = true;
    }

    registrarEventos() {
        const elementos = this.elementos;

        // Paneles laterales primero para asegurar que siempre abran y cierren
        elementos.botonAbrirFiltros?.addEventListener("click", () => this.abrirPanel("filtros"));
        elementos.botonAbrirCarrito?.addEventListener("click", () => this.abrirPanel("carrito"));
        document.getElementById("cerrar-filtros")?.addEventListener("click", () => this.cerrarPanel());
        document.getElementById("cerrar-carrito")?.addEventListener("click", () => this.cerrarPanel());
        elementos.fondoPanel?.addEventListener("click", () => this.cerrarPanel());
        document.addEventListener("keydown", (evento) => this.manejarTecla(evento));

        elementos.campoBusqueda?.addEventListener("input", (evento) => {
            this.busqueda = evento.currentTarget.value;
            this.dibujarCatalogo();
        });
        elementos.selectorOrden?.addEventListener("change", (evento) => {
            this.orden = evento.currentTarget.value;
            this.dibujarCatalogo();
        });
        elementos.listaCategorias?.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-categoria]");
            if (boton) {
                this.seleccionarCategoria(boton.dataset.categoria);
            }
        });
        elementos.cuadricula?.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-agregar]");
            if (boton) {
                this.agregarAlCarrito(boton.dataset.agregar, boton);
            }
        });
        elementos.articulosCarrito?.addEventListener("click", (evento) => {
            const botonQuitar = evento.target.closest("[data-quitar]");
            const botonCantidad = evento.target.closest("[data-cantidad]");

            if (botonQuitar) {
                this.eliminarDelCarrito(botonQuitar.dataset.quitar);
            } else if (botonCantidad) {
                const cambio = Number(botonCantidad.dataset.cambio);
                this.cambiarCantidadCarrito(botonCantidad.dataset.cantidad, cambio);
            }
        });

        elementos.btnPagarMp?.addEventListener("click", () => this.procesarPagoMercadoPago());
    }

    async cargarCatalogo() {
        const { mensajeConexion } = this.elementos;

        try {
            const res = await apiFetch("/productos");
            const listaProductos = Array.isArray(res)
                ? res
                : (res.productos || res.data || []);

            this.productos = listaProductos.map((producto, indice) => ({
                ...producto,
                identificador: String(producto.id_producto ?? producto.id),
                categoria: producto.categoria || producto.nombre_categoria || "General",
                precio: Number(producto.precio ?? 0),
                stock: Number(producto.stock ?? 0),
                color: COLORES_PRODUCTO[indice % COLORES_PRODUCTO.length]
            }));

            const nombresUnicos = [...new Set(this.productos.map((p) => p.categoria))];
            this.categorias = nombresUnicos.map((categoria) => ({ categoria }));

            this.dibujarCategorias();
            if (mensajeConexion) mensajeConexion.hidden = true;
            this.dibujarCatalogo();
            return true;
        } catch (error) {
            if (mensajeConexion) {
                mensajeConexion.textContent =
                    `No se pudieron cargar los datos de la API. ${error.message}`;
                mensajeConexion.hidden = false;
            }
            return false;
        }
    }

    async sincronizarSesionYCarrito() {
        if (!obtenerToken()) {
            this.articulosCarrito = [];
            this.dibujarCarrito();
            return;
        }

        await Promise.all([this.cargarCarritoDesdeApi(), this.cargarDirecciones()]);
    }

    async cargarCarritoDesdeApi() {
        this.ocultarAlertaCarrito();
        try {
            const res = await apiFetch("/carrito");
            const lista = Array.isArray(res)
                ? res
                : (res.items || res.productos || res.detalles || res.carrito || []);

            this.articulosCarrito = lista.map((item) => ({
                identificador: String(item.producto_id ?? item.id_producto),
                idDetalle: item.id_detalle_carrito ?? item.id_detalle ?? item.id ?? null,
                nombre: item.nombre || "",
                precio: Number(item.precio ?? item.precio_unitario ?? 0),
                cantidad: Number(item.cantidad ?? 1),
                stock: Number(item.stock ?? 99)
            }));
            this.dibujarCarrito();
        } catch (error) {
            this.mostrarAlertaCarrito(`No se pudo cargar tu carrito: ${error.message}`);
            this.dibujarCarrito();
        }
    }

    async cargarDirecciones() {
        const { selectorDireccion } = this.elementos;
        if (!selectorDireccion) return;

        try {
            const res = await apiFetch("/direcciones");
            this.direcciones = Array.isArray(res) ? res : (res.direcciones || res.data || []);

            selectorDireccion.innerHTML = `<option value="">Recoger en tienda / Sin dirección</option>`;

            this.direcciones.forEach((dir) => {
                const id = dir.id_direccion ?? dir.id;
                const texto = [dir.calle, dir.colonia, dir.ciudad].filter(Boolean).join(", ");
                const option = document.createElement("option");
                option.value = id;
                option.textContent = texto || `Dirección #${id}`;
                selectorDireccion.appendChild(option);
            });
        } catch {
            // Se conserva la opción por defecto si no se cargan direcciones.
        }
    }

    async agregarAlCarrito(identificador, boton) {
        if (!obtenerToken()) {
            this.abrirPanel("carrito");
            this.mostrarAlertaCarrito("Inicia sesión para agregar productos a tu carrito.");
            return;
        }

        this.ocultarAlertaCarrito();
        if (boton) boton.disabled = true;

        try {
            await apiFetch("/carrito/items", {
                method: "POST",
                body: JSON.stringify({
                    producto_id: Number(identificador),
                    cantidad: 1
                })
            });
            await this.cargarCarritoDesdeApi();
            this.abrirPanel("carrito");
        } catch (error) {
            this.abrirPanel("carrito");
            this.mostrarAlertaCarrito(error.message);
        } finally {
            if (boton) boton.disabled = false;
        }
    }

    async cambiarCantidadCarrito(identificador, cambio) {
        const articulo = this.articulosCarrito.find((item) => item.identificador === identificador);
        if (!articulo) return;

        const nuevaCantidad = articulo.cantidad + cambio;
        if (nuevaCantidad <= 0) {
            await this.eliminarDelCarrito(identificador);
            return;
        }

        this.ocultarAlertaCarrito();
        try {
            await apiFetch(`/carrito/items/${identificador}`, {
                method: "PUT",
                body: JSON.stringify({ cantidad: nuevaCantidad })
            });
            await this.cargarCarritoDesdeApi();
        } catch (error) {
            this.mostrarAlertaCarrito(error.message);
        }
    }

    async eliminarDelCarrito(identificador) {
        this.ocultarAlertaCarrito();
        try {
            await apiFetch(`/carrito/items/${identificador}`, {
                method: "DELETE"
            });
            await this.cargarCarritoDesdeApi();
        } catch (error) {
            this.mostrarAlertaCarrito(error.message);
        }
    }

    async procesarPagoMercadoPago() {
        if (!obtenerToken()) {
            window.location.href = "Auth.html";
            return;
        }

        if (this.articulosCarrito.length === 0) return;

        const { btnPagarMp, selectorDireccion } = this.elementos;
        const direccionVal = selectorDireccion?.value;
        const direccion_id = direccionVal ? Number(direccionVal) : null;

        this.ocultarAlertaCarrito();
        if (btnPagarMp) {
            btnPagarMp.disabled = true;
            btnPagarMp.textContent = "Generando pago...";
        }

        try {
            const res = await apiFetch("/pagos/mercadopago/preferencia", {
                method: "POST",
                body: JSON.stringify({
                    direccion_id,
                    metodo_pago_id: 3
                })
            });

            const urlPago = res.sandbox_init_point || res.init_point;
            if (!urlPago) {
                throw new Error("No se recibió el enlace de pago de Mercado Pago.");
            }

            window.location.href = urlPago;
        } catch (error) {
            this.mostrarAlertaCarrito(error.message);
            if (btnPagarMp) {
                btnPagarMp.disabled = false;
                btnPagarMp.textContent = "Pagar con Mercado Pago →";
            }
        }
    }

    dibujarCatalogo() {
        const busqueda = this.busqueda.trim().toLocaleLowerCase("es-MX");
        let visibles = this.productos.filter((producto) => {
            const coincideCategoria =
                this.categoriaSeleccionada === "Todos"
                || producto.categoria === this.categoriaSeleccionada;
            const textoProducto =
                `${producto.nombre} ${producto.categoria} ${producto.descripcion || ""}`;
            const coincideBusqueda = textoProducto.toLocaleLowerCase("es-MX").includes(busqueda);
            return coincideCategoria && coincideBusqueda;
        });

        if (this.orden === "precio-menor") {
            visibles = [...visibles].sort((a, b) => a.precio - b.precio);
        } else if (this.orden === "precio-mayor") {
            visibles = [...visibles].sort((a, b) => b.precio - a.precio);
        } else if (this.orden === "nombre") {
            visibles = [...visibles].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
        }

        this.elementos.cuadricula.innerHTML = visibles.map((producto) =>
            this.crearTarjetaProducto(producto)
        ).join("");
        this.elementos.cantidadResultados.textContent = `${visibles.length} productos`;
        this.elementos.mensajeVacio.hidden = visibles.length !== 0;
    }

    crearTarjetaProducto(producto) {
        const imagen = obtenerRutaImagen(producto.img_url);
        const disponible = producto.stock > 0;

        return `
            <article class="tarjeta-producto">
                <div class="imagen-producto">
                    ${imagen
        ? `<img class="foto-producto" src="${escaparHtml(imagen)}" alt=""
                               onerror="this.hidden=true">`
        : ""}
                    <span class="icono-producto" aria-hidden="true">${obtenerIcono(producto.categoria)}</span>
                </div>
                <div class="detalles-producto">
                    <p class="categoria-producto">${escaparHtml(producto.categoria)}</p>
                    <h2 class="nombre-producto">${escaparHtml(producto.nombre)}</h2>
                    <p class="descripcion-producto">${escaparHtml(producto.descripcion || "")}</p>
                    <div class="compra-producto">
                        <span class="precio-producto">${FORMATEADOR_MONEDA.format(producto.precio)}</span>
                        <button class="boton-agregar" type="button" data-agregar="${producto.identificador}"
                                aria-label="Agregar ${escaparHtml(producto.nombre)} al carrito"
                                ${disponible ? "" : "disabled"}>+</button>
                    </div>
                    <p class="stock-producto">${disponible ? `Existencias: ${producto.stock}` : "Agotado"}</p>
                </div>
            </article>`;
    }

    dibujarCategorias() {
        this.elementos.listaCategorias.innerHTML = `
            <button class="boton-categoria ${this.categoriaSeleccionada === "Todos" ? "seleccionado" : ""}"
                    type="button" data-categoria="Todos"
                    aria-pressed="${this.categoriaSeleccionada === "Todos"}">Todos los productos</button>
            ${this.categorias.map(({ categoria }) => `
                <button class="boton-categoria ${this.categoriaSeleccionada === categoria ? "seleccionado" : ""}"
                        type="button" data-categoria="${escaparHtml(categoria)}"
                        aria-pressed="${this.categoriaSeleccionada === categoria}">
                    ${escaparHtml(categoria)}
                </button>`).join("")}`;
    }

    seleccionarCategoria(categoria) {
        this.categoriaSeleccionada = categoria;
        this.dibujarCategorias();
        this.dibujarCatalogo();
    }

    dibujarCarrito() {
        const elementos = this.elementos;
        const haySesion = Boolean(obtenerToken());
        const cantidad = this.articulosCarrito.reduce((acc, item) => acc + item.cantidad, 0);
        const subtotal = this.articulosCarrito.reduce((acc, item) => {
            const producto = this.productos.find((p) => p.identificador === item.identificador);
            const precio = producto ? Number(producto.precio) : item.precio;
            return acc + precio * item.cantidad;
        }, 0);

        elementos.contadorCarrito.textContent = cantidad;
        elementos.cantidadCarrito.textContent = `(${cantidad})`;
        elementos.totalCarrito.textContent = FORMATEADOR_MONEDA.format(subtotal);
        elementos.avisoCarritoVacio.hidden = cantidad !== 0;
        elementos.articulosCarrito.hidden = cantidad === 0;

        elementos.articulosCarrito.innerHTML = this.articulosCarrito.map((articulo) => {
            const producto = this.productos.find((p) => p.identificador === articulo.identificador) || {
                identificador: articulo.identificador,
                nombre: articulo.nombre || `Producto #${articulo.identificador}`,
                precio: articulo.precio,
                stock: articulo.stock,
                categoria: "Videojuegos",
                color: COLORES_PRODUCTO[0]
            };
            return this.crearArticuloCarrito(producto, articulo);
        }).join("");

        if (!elementos.btnPagarMp) return;

        if (!haySesion) {
            if (elementos.bloqueDireccion) elementos.bloqueDireccion.hidden = true;
            elementos.btnPagarMp.disabled = false;
            elementos.btnPagarMp.textContent = "Iniciar sesión para comprar →";
            if (elementos.avisoCompra) {
                elementos.avisoCompra.textContent = "Accede con tu cuenta para guardar tu carrito y pagar.";
            }
        } else if (cantidad === 0) {
            if (elementos.bloqueDireccion) elementos.bloqueDireccion.hidden = true;
            elementos.btnPagarMp.disabled = true;
            elementos.btnPagarMp.textContent = "Pagar con Mercado Pago →";
            if (elementos.avisoCompra) {
                elementos.avisoCompra.textContent = "Agrega al menos un producto para continuar al pago.";
            }
        } else {
            if (elementos.bloqueDireccion) elementos.bloqueDireccion.hidden = false;
            elementos.btnPagarMp.disabled = false;
            elementos.btnPagarMp.textContent = "Pagar con Mercado Pago →";
            if (elementos.avisoCompra) {
                elementos.avisoCompra.textContent = "Serás redirigido de forma segura al checkout de Mercado Pago.";
            }
        }
    }

    crearArticuloCarrito(producto, articulo) {
        return `
            <article class="articulo-carrito">
                <div class="imagen-articulo ${producto.color}" aria-hidden="true">${obtenerIcono(producto.categoria)}</div>
                <div class="detalles-articulo">
                    <h3>${escaparHtml(producto.nombre)}</h3>
                    <p>${FORMATEADOR_MONEDA.format(producto.precio)}</p>
                    <div class="controles-cantidad" aria-label="Cantidad de ${escaparHtml(producto.nombre)}">
                        <button type="button" data-cantidad="${producto.identificador}" data-cambio="-1"
                                aria-label="Quitar una unidad de ${escaparHtml(producto.nombre)}">−</button>
                        <span>${articulo.cantidad}</span>
                        <button type="button" data-cantidad="${producto.identificador}" data-cambio="1"
                                aria-label="Agregar una unidad de ${escaparHtml(producto.nombre)}"
                                ${articulo.cantidad >= producto.stock ? "disabled" : ""}>+</button>
                    </div>
                </div>
                <button class="boton-quitar" type="button" data-quitar="${producto.identificador}"
                        aria-label="Eliminar ${escaparHtml(producto.nombre)} del carrito">×</button>
            </article>`;
    }

    abrirPanel(tipo) {
        this.cerrarPanel(false);
        this.panelAbierto = tipo;
        this.elementos.fondoPanel.hidden = false;

        const filtros = tipo === "filtros";
        const panel = filtros ? this.elementos.panelFiltros : this.elementos.panelCarrito;
        const boton = filtros
            ? this.elementos.botonAbrirFiltros
            : this.elementos.botonAbrirCarrito;
        const botonCerrar = document.getElementById(
            filtros ? "cerrar-filtros" : "cerrar-carrito"
        );

        panel.classList.add("abierto");
        panel.inert = false;
        panel.setAttribute("aria-hidden", "false");
        boton.setAttribute("aria-expanded", "true");
        botonCerrar?.focus();
        requestAnimationFrame(() => this.elementos.fondoPanel.classList.add("visible"));
        document.body.classList.add("panel-abierto");
    }

    cerrarPanel(devolverFoco = true) {
        const panelAnterior = this.panelAbierto;
        const elementos = this.elementos;

        elementos.panelFiltros.classList.remove("abierto");
        elementos.panelCarrito.classList.remove("abierto");
        elementos.panelFiltros.inert = true;
        elementos.panelCarrito.inert = true;
        elementos.panelFiltros.setAttribute("aria-hidden", "true");
        elementos.panelCarrito.setAttribute("aria-hidden", "true");
        elementos.botonAbrirFiltros.setAttribute("aria-expanded", "false");
        elementos.botonAbrirCarrito.setAttribute("aria-expanded", "false");
        elementos.fondoPanel.classList.remove("visible");
        document.body.classList.remove("panel-abierto");
        this.panelAbierto = null;

        window.setTimeout(() => {
            if (this.panelAbierto === null) {
                elementos.fondoPanel.hidden = true;
            }
        }, 220);

        if (devolverFoco && panelAnterior) {
            const boton = panelAnterior === "filtros"
                ? elementos.botonAbrirFiltros
                : elementos.botonAbrirCarrito;
            boton.focus();
        }
    }

    manejarTecla(evento) {
        if (evento.key === "Escape" && this.panelAbierto) {
            this.cerrarPanel();
        }

        if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
            evento.preventDefault();
            this.elementos.campoBusqueda?.focus();
        }
    }
}

new CatalogoApp().iniciar();