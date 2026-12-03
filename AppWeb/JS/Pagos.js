        const ESTADOS = {
            exitoso: {
                tituloDoc: "Pago aprobado | GamesStorm",
                icono: "✓",
                claseIcono: "icono-exito",
                etiqueta: "MERCADO PAGO · APROBADO",
                titulo: "¡Gracias por tu compra!",
                descripcion: "Tu pago fue procesado correctamente. Ya puedes consultar el resumen y estado de tu pedido desde tu perfil.",
                estadoTexto: "Aprobado",
                btnPrincipal: { texto: "Ver mis pedidos →", href: "Perfil.html" },
                btnSecundario: { texto: "Volver al catálogo", href: "Catalogo.html" }
            },
            pendiente: {
                tituloDoc: "Pago pendiente | GamesStorm",
                icono: "⧗",
                claseIcono: "icono-pendiente",
                etiqueta: "MERCADO PAGO · EN PROCESO",
                titulo: "Tu pago está pendiente",
                descripcion: "Estamos esperando la confirmación de Mercado Pago. En cuanto se acredite, tu pedido se actualizará automáticamente en tu perfil.",
                estadoTexto: "Pendiente",
                btnPrincipal: { texto: "Revisar mis pedidos →", href: "Perfil.html" },
                btnSecundario: { texto: "Volver al catálogo", href: "Catalogo.html" }
            },
            fallido: {
                tituloDoc: "Pago no completado | GamesStorm",
                icono: "✕",
                claseIcono: "icono-fallido",
                etiqueta: "MERCADO PAGO · NO COMPLETADO",
                titulo: "No se pudo procesar el pago",
                descripcion: "El cobro fue rechazado o cancelado. No se realizó ningún cargo; puedes volver al catálogo e intentarlo con otro medio de pago.",
                estadoTexto: "Rechazado / Cancelado",
                btnPrincipal: { texto: "Intentar de nuevo →", href: "Catalogo.html" },
                btnSecundario: { texto: "Ir a mi perfil", href: "Perfil.html" }
            }
        };

        const params = new URLSearchParams(window.location.search);
        const resultadoParam = (params.get("resultado") || "").toLowerCase();
        const statusMp = (params.get("status") || params.get("collection_status") || "").toLowerCase();

        // Determina el estado usando ?resultado= o el status nativo de Mercado Pago
        let clave = "pendiente";
        if (resultadoParam in ESTADOS) {
            clave = resultadoParam;
        } else if (statusMp === "approved") {
            clave = "exitoso";
        } else if (statusMp === "rejected" || statusMp === "cancelled") {
            clave = "fallido";
        }

        const config = ESTADOS[clave];
        document.title = config.tituloDoc;

        const iconoEl = document.getElementById("icono-pago");
        iconoEl.textContent = config.icono;
        iconoEl.className = `icono-pago ${config.claseIcono}`;

        document.getElementById("etiqueta-pago").textContent = config.etiqueta;
        document.getElementById("titulo-pago").textContent = config.titulo;
        document.getElementById("descripcion-pago").textContent = config.descripcion;
        document.getElementById("dato-estado").textContent = config.estadoTexto;

        const pedido = params.get("external_reference");
        const pagoId = params.get("payment_id") || params.get("collection_id");

        if (pedido) document.getElementById("dato-pedido").textContent = `#${pedido}`;
        if (pagoId) {
            document.getElementById("dato-pago").textContent = pagoId;
        } else {
            document.getElementById("fila-referencia").hidden = true;
        }

        const btnPrincipal = document.getElementById("btn-principal");
        btnPrincipal.textContent = config.btnPrincipal.texto;
        btnPrincipal.href = config.btnPrincipal.href;

        const btnSecundario = document.getElementById("btn-secundario");
        btnSecundario.textContent = config.btnSecundario.texto;
        btnSecundario.href = config.btnSecundario.href;