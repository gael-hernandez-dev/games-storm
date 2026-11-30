import { cargarDatosCatalogo, registrarCompra } from "./database.js";

// Constantes de presentación compartidas por tarjetas, carrito y resumen.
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

/** Escapa texto antes de insertarlo dentro de una plantilla HTML. */
function escaparHtml(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

/** Devuelve el ícono de respaldo para una categoría conocida. */
function obtenerIcono(categoria) {
    return ICONOS_CATEGORIA[categoria] || "🎮";
}

/** Acepta solo rutas relativas simples para las imágenes de productos. */
function obtenerRutaImagen(ruta) {
    if (typeof ruta !== "string" || !/^[a-zA-Z0-9_./-]+$/.test(ruta)) {
        return "";
    }

    return ruta.split("/").includes("..") ? "" : ruta;
}

/**
 * Mantiene las cantidades del carrito y aplica los límites de existencias.
 */
class CarritoCompras {
    /** Inicia el carrito vacío; cada entrada guarda un ID y su cantidad. */
    constructor() {
        this.articulos = [];
    }

    /** Suma las unidades de todas las líneas del carrito. */
    get cantidadTotal() {
        return this.articulos.reduce((total, articulo) => total + articulo.cantidad, 0);
    }

    /** Calcula el subtotal usando precios de productos cargados desde la BD. */
    obtenerSubtotal(productos) {
        return this.articulos.reduce((total, articulo) => {
            const producto = productos.find(
                (elemento) => elemento.identificador === articulo.identificador
            );
            return producto ? total + producto.precio * articulo.cantidad : total;
        }, 0);
    }

    /** Agrega una unidad, sin superar el stock disponible del producto. */
    agregar(identificador, productos) {
        // Busca en el catálogo el producto completo asociado al ID recibido.
        // find prueba cada elemento y devuelve el primero cuyo ID coincide;
        // devuelve undefined si ese producto ya no está en el catálogo.
        const producto = productos.find((elemento) => elemento.identificador === identificador);

        // Busca si ya existe una línea para ese ID y así incrementar su cantidad.
        // Si find no encuentra una línea, el artículo se agregará como nuevo.
        const articulo = this.articulos.find((elemento) => elemento.identificador === identificador);

        if (!producto || producto.stock < 1 || (articulo && articulo.cantidad >= producto.stock)) {
            return false;
        }

        if (articulo) {
            articulo.cantidad += 1;
        } else {
            this.articulos.push({ identificador, cantidad: 1 });
        }
        return true;
    }

    /** Aplica un cambio de unidades y elimina la línea cuando llega a cero. */
    cambiarCantidad(identificador, cambio, productos) {
        // El artículo contiene la cantidad actual guardada en el carrito.
        const articulo = this.articulos.find((elemento) => elemento.identificador === identificador);

        // El producto contiene el stock máximo permitido para esa cantidad.
        const producto = productos.find((elemento) => elemento.identificador === identificador);

        if (!articulo || !producto || !Number.isInteger(cambio) || cambio === 0) {
            return false;
        }

        if (cambio > 0 && articulo.cantidad + cambio > producto.stock) {
            return false;
        }

        articulo.cantidad += cambio;
        this.articulos = this.articulos.filter((elemento) => elemento.cantidad > 0);
        return true;
    }

    /** Elimina del carrito todas las líneas con el ID indicado. */
    quitar(identificador) {
        this.articulos = this.articulos.filter((articulo) => articulo.identificador !== identificador);
    }

    /** Vacía el carrito después de completar una compra. */
    vaciar() {
        this.articulos = [];
    }
}

/**
 * Coordina la carga de la BD, los eventos y la presentación del catálogo.
 */
class CatalogoApp {
    /** Prepara el estado de la interfaz y guarda las referencias al DOM. */
    constructor() {
        this.productos = [];
        this.categorias = [];
        this.metodosPago = [];
        this.carrito = new CarritoCompras();
        this.categoriaSeleccionada = "Todos";
        this.busqueda = "";
        this.orden = "destacados";
        this.panelAbierto = null;
        this.elementos = this.obtenerElementos();
    }

    /** Reúne en un solo objeto los nodos HTML que usa la aplicación. */
    obtenerElementos() {
        const formularioPago = document.getElementById("formulario-pago");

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
            botonPago: document.getElementById("boton-pago"),
            modalPago: document.getElementById("modal-pago"),
            formularioPago,
            selectorMetodoPago: document.getElementById("metodo-pago"),
            mensajePago: document.getElementById("mensaje-pago"),
            botonEnviarPago: formularioPago.querySelector('button[type="submit"]'),
            subtotalPago: document.getElementById("subtotal-pago"),
            totalPago: document.getElementById("total-pago"),
            botonTotalPago: document.getElementById("boton-total-pago"),
            cantidadResumen: document.getElementById("cantidad-resumen"),
            lineasResumen: document.getElementById("lineas-resumen")
        };
    }

    async iniciar() {
        this.registrarEventos();
        this.dibujarCarrito();
        await this.cargarCatalogo();
    }

    /** Conecta eventos una sola vez; usa delegación en listas dinámicas. */
    registrarEventos() {
        const elementos = this.elementos;

        elementos.campoBusqueda.addEventListener("input", (evento) => {
            this.busqueda = evento.currentTarget.value;
            this.dibujarCatalogo();
        });
        elementos.selectorOrden.addEventListener("change", (evento) => {
            this.orden = evento.currentTarget.value;
            this.dibujarCatalogo();
        });
        elementos.listaCategorias.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-categoria]");
            if (boton) {
                this.seleccionarCategoria(boton.dataset.categoria);
            }
        });
        elementos.cuadricula.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-agregar]");
            if (boton && this.carrito.agregar(boton.dataset.agregar, this.productos)) {
                this.dibujarCarrito();
            }
        });
        elementos.articulosCarrito.addEventListener("click", (evento) => {
            const botonQuitar = evento.target.closest("[data-quitar]");
            const botonCantidad = evento.target.closest("[data-cantidad]");

            if (botonQuitar) {
                this.carrito.quitar(botonQuitar.dataset.quitar);
                this.dibujarCarrito();
            } else if (botonCantidad) {
                const cambio = Number(botonCantidad.dataset.cambio);
                if (this.carrito.cambiarCantidad(
                    botonCantidad.dataset.cantidad,
                    cambio,
                    this.productos
                )) {
                    this.dibujarCarrito();
                }
            }
        });

        elementos.botonAbrirFiltros.addEventListener("click", () => this.abrirPanel("filtros"));
        elementos.botonAbrirCarrito.addEventListener("click", () => this.abrirPanel("carrito"));
        document.getElementById("cerrar-filtros").addEventListener("click", () => this.cerrarPanel());
        document.getElementById("cerrar-carrito").addEventListener("click", () => this.cerrarPanel());
        elementos.fondoPanel.addEventListener("click", () => this.cerrarPanel());
        document.addEventListener("keydown", (evento) => this.manejarTecla(evento));

        elementos.botonPago.addEventListener("click", () => this.abrirPago());
        elementos.formularioPago.addEventListener("submit", (evento) => this.enviarCompra(evento));
        elementos.modalPago.addEventListener("cancel", () => this.limpiarFormularioPago());
        document.getElementById("cerrar-pago").addEventListener("click", () => this.cerrarPago());
        document.getElementById("cancelar-pago").addEventListener("click", () => this.cerrarPago());
    }

    /** Carga datos de la API y actualiza la interfaz; muestra errores al usuario. */
    async cargarCatalogo() {
        const { mensajeConexion } = this.elementos;

        try {
            const datos = await cargarDatosCatalogo();
            // Adapta el ID de la BD al identificador usado por el carrito
            // y asigna una clase visual según la posición de cada producto.
            this.productos = datos.productos.map((producto, indice) => ({
                ...producto,
                identificador: String(producto.id_producto),
                color: COLORES_PRODUCTO[indice % COLORES_PRODUCTO.length]
            }));
            this.categorias = datos.categorias;
            this.metodosPago = datos.metodosPago;
            this.dibujarCategorias();
            this.dibujarMetodosPago();
            mensajeConexion.hidden = true;
            this.dibujarCatalogo();
            this.dibujarCarrito();
            return true;
        } catch (error) {
            mensajeConexion.textContent =
                `No se pudieron cargar los datos de la BD. ${error.message}`;
            mensajeConexion.hidden = false;
            return false;
        }
    }

    /** Filtra por texto/categoría, ordena y vuelve a pintar las tarjetas. */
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

    /** Genera una tarjeta usando los campos reales de productos en MySQL. */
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

    /** Crea los botones de filtro a partir de las categorías de la BD. */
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

    /** Carga las opciones de pago en el selector del formulario. */
    dibujarMetodosPago() {
        const selector = this.elementos.selectorMetodoPago;
        selector.replaceChildren(new Option("Selecciona un método de pago", ""));

        this.metodosPago.forEach((metodo) => {
            selector.add(new Option(metodo.metodo_pago, metodo.id_metodo_pago));
        });
    }

    /** Guarda el filtro elegido y vuelve a dibujar el botón y los resultados. */
    seleccionarCategoria(categoria) {
        this.categoriaSeleccionada = categoria;
        this.dibujarCategorias();
        this.dibujarCatalogo();
    }

    /** Actualiza contador, total, estado vacío y líneas visibles del carrito. */
    dibujarCarrito() {
        const elementos = this.elementos;
        const cantidad = this.carrito.cantidadTotal;
        const subtotal = this.carrito.obtenerSubtotal(this.productos);

        elementos.contadorCarrito.textContent = cantidad;
        elementos.cantidadCarrito.textContent = `(${cantidad})`;
        elementos.totalCarrito.textContent = FORMATEADOR_MONEDA.format(subtotal);
        elementos.avisoCarritoVacio.hidden = cantidad !== 0;
        elementos.articulosCarrito.hidden = cantidad === 0;
        elementos.botonPago.disabled = cantidad === 0;
        elementos.articulosCarrito.innerHTML = this.carrito.articulos.map((articulo) => {
            const producto = this.productos.find(
                (elemento) => elemento.identificador === articulo.identificador
            );
            return producto ? this.crearArticuloCarrito(producto, articulo) : "";
        }).join("");
    }

    /** Construye la fila del carrito para un producto y su cantidad. */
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

    /** Calcula y presenta las líneas y totales antes de enviar el pedido. */
    dibujarResumenPago() {
        const elementos = this.elementos;
        const cantidad = this.carrito.cantidadTotal;
        const subtotal = this.carrito.obtenerSubtotal(this.productos);

        elementos.cantidadResumen.textContent =
            `${cantidad} ${cantidad === 1 ? "artículo" : "artículos"}`;
        elementos.lineasResumen.innerHTML = this.carrito.articulos.map((articulo) => {
            const producto = this.productos.find(
                (elemento) => elemento.identificador === articulo.identificador
            );
            if (!producto) {
                return "";
            }

            return `
                <div class="linea-resumen">
                    <span class="icono-resumen ${producto.color}" aria-hidden="true">${obtenerIcono(producto.categoria)}</span>
                    <div>
                        <h4>${escaparHtml(producto.nombre)}</h4>
                        <p>Cantidad: ${articulo.cantidad}</p>
                    </div>
                    <strong>${FORMATEADOR_MONEDA.format(producto.precio * articulo.cantidad)}</strong>
                </div>`;
        }).join("");
        elementos.subtotalPago.textContent = FORMATEADOR_MONEDA.format(subtotal);
        elementos.totalPago.textContent = FORMATEADOR_MONEDA.format(subtotal);
        elementos.botonTotalPago.textContent = FORMATEADOR_MONEDA.format(subtotal);
    }

    /** Abre el formulario solo cuando hay productos y métodos de pago cargados. */
    abrirPago() {
        if (this.carrito.cantidadTotal === 0 || this.metodosPago.length === 0) {
            return;
        }

        this.dibujarResumenPago();
        this.elementos.modalPago.showModal();
        document.getElementById("correo-cliente").focus();
    }

    /**
     * Convierte el formulario y el carrito al formato de la API.
     * La API valida existencias y guarda el ticket y el pago como pendientes.
     */
    async enviarCompra(evento) {
        evento.preventDefault();
        const elementos = this.elementos;
        const formulario = new FormData(elementos.formularioPago);
        const compra = {
            correo: formulario.get("correo"),
            metodo_pago_id: Number(formulario.get("metodo_pago_id")),
            direccion: {
                codigo_postal: formulario.get("codigo_postal"),
                estado: formulario.get("estado"),
                ciudad: formulario.get("ciudad"),
                colonia: formulario.get("colonia"),
                calle: formulario.get("calle"),
                numero_exterior: formulario.get("numero_exterior"),
                numero_interior: formulario.get("numero_interior"),
                referencias: formulario.get("referencias")
            },
            productos: this.carrito.articulos.map((articulo) => ({
                producto_id: Number(articulo.identificador),
                cantidad: articulo.cantidad
            }))
        };

        // Evita envíos duplicados mientras la API procesa la transacción.
        elementos.botonEnviarPago.disabled = true;
        elementos.mensajePago.hidden = true;

        try {
            const resultado = await registrarCompra(compra);
            // Limpia la interfaz solo después de confirmar el registro del pedido.
            this.carrito.vaciar();
            this.dibujarCarrito();
            this.limpiarFormularioPago();
            elementos.modalPago.close();
            if (this.panelAbierto) {
                this.cerrarPanel();
            }
            await this.cargarCatalogo();
            window.alert(
                `Pedido #${resultado.id_ticket} registrado como ${resultado.estado}. ` +
                `Total: ${FORMATEADOR_MONEDA.format(resultado.total)}.`
            );
        } catch (error) {
            elementos.mensajePago.textContent = error.message;
            elementos.mensajePago.hidden = false;
        } finally {
            elementos.botonEnviarPago.disabled = false;
        }
    }

    /** Borra datos del formulario y cualquier error previo. */
    limpiarFormularioPago() {
        this.elementos.formularioPago.reset();
        this.elementos.mensajePago.textContent = "";
        this.elementos.mensajePago.hidden = true;
    }

    /** Cierra el diálogo de pago después de limpiar sus datos. */
    cerrarPago() {
        this.limpiarFormularioPago();
        this.elementos.modalPago.close();
    }

    /** Abre el panel solicitado, oculta el otro y transfiere el foco. */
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
        botonCerrar.focus();
        requestAnimationFrame(() => this.elementos.fondoPanel.classList.add("visible"));
        document.body.classList.add("panel-abierto");
    }

    /** Cierra ambos paneles, restaura atributos accesibles y opcionalmente el foco. */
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

    /** Atiende Escape y el atajo Ctrl/Ctrl+K para buscar. */
    manejarTecla(evento) {
        if (evento.key === "Escape" && this.elementos.modalPago.open) {
            this.limpiarFormularioPago();
            return;
        }

        if (evento.key === "Escape" && this.panelAbierto) {
            this.cerrarPanel();
        }

        if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
            evento.preventDefault();
            this.elementos.campoBusqueda.focus();
        }
    }
}

// Crea y arranca la única instancia que coordina esta página.
new CatalogoApp().iniciar();
