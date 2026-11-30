// Cliente HTTP del navegador: centraliza las rutas y errores de la API local.
async function solicitar(ruta, opciones) {
    const respuesta = await fetch(`/api/${ruta}`, opciones);
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.error || "No se pudo completar la solicitud.");
    }

    return resultado;
}

// Carga en paralelo las tablas que alimentan el catálogo y el formulario de pago.
export async function cargarDatosCatalogo() {
    const [productos, categorias, metodosPago] = await Promise.all([
        solicitar("products"),
        solicitar("categories"),
        solicitar("payment-methods")
    ]);

    return { productos, categorias, metodosPago };
}

// Envía una compra para que el servidor la valide y registre en una transacción.
export function registrarCompra(compra) {
    return solicitar("checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(compra)
    });
}
