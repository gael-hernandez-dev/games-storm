"""API HTTP local y servidor estático para la interfaz de GamesStorm."""

import json
import logging
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

import db


WEB_ROOT = Path(__file__).resolve().parent
LOGGER = logging.getLogger("gamesstorm")


class GamesStormHandler(SimpleHTTPRequestHandler):
    """Publica los archivos de AppWeb y expone las rutas JSON del catálogo."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_ROOT), **kwargs)

    def _json(self, status, contenido):
        """Responde con JSON UTF-8 y evita almacenar en caché datos del catálogo."""
        cuerpo = json.dumps(contenido, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(cuerpo)

    def _error_db(self, error):
        """Registra el detalle en el servidor y devuelve un error entendible al cliente."""
        LOGGER.error("%s", error)
        self._json(503, {"error": str(error)})

    def do_GET(self):
        """Resuelve las consultas de lectura o sirve un archivo de la interfaz."""
        ruta = urlsplit(self.path).path
        consultas = {
            "/api/products": db.obtener_productos,
            "/api/categories": db.obtener_categorias,
            "/api/payment-methods": db.obtener_metodos_pago,
        }
        consulta = consultas.get(ruta)
        if consulta is None:
            if ruta.startswith("/api/"):
                self._json(404, {"error": "La ruta solicitada no existe."})
                return
            super().do_GET()
            return

        try:
            self._json(200, consulta())
        except db.DatabaseError as error:
            self._error_db(error)
        except Exception:
            LOGGER.exception("Error al consultar la base de datos.")
            self._json(500, {"error": "Ocurrió un error al consultar la base de datos."})

    def do_POST(self):
        """Valida y registra la solicitud de compra enviada desde el navegador."""
        if urlsplit(self.path).path != "/api/checkout":
            self._json(404, {"error": "La ruta solicitada no existe."})
            return

        try:
            longitud = int(self.headers.get("Content-Length", "0"))
            if longitud <= 0 or longitud > 1_000_000:
                self._json(400, {"error": "El tamaño de la solicitud no es válido."})
                return
            datos = json.loads(self.rfile.read(longitud))
            resultado = db.registrar_compra(datos)
            self._json(201, resultado)
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._json(400, {"error": "La solicitud debe contener JSON válido."})
        except ValueError as error:
            self._json(400, {"error": str(error)})
        except db.DatabaseError as error:
            self._error_db(error)
        except Exception:
            LOGGER.exception("Error inesperado al registrar una compra.")
            self._json(500, {"error": "Ocurrió un error interno al registrar la compra."})


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    servidor = ThreadingHTTPServer(("127.0.0.1", 8000), GamesStormHandler)
    print("GamesStorm local: http://127.0.0.1:8000/pages/Catalogo.html")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor local detenido.")
    finally:
        servidor.server_close()
