"""Cliente HTTP compartido por las pantallas Python del Punto de Venta."""

import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class ApiError(Exception):
    """Error legible al comunicarse con el backend o al recibir una respuesta HTTP."""


class ApiClient:
    """Envía solicitudes JSON al backend Express de GamesStorm."""

    def __init__(self, base_url=None, timeout=10):
        self.base_url = (
            base_url or os.environ.get("GAMESTORM_API_URL", "http://localhost:3000/api")
        ).rstrip("/")
        self.timeout = timeout
        self._token = None

    def set_token(self, token):
        """Guarda el JWT recibido al iniciar sesión."""
        self._token = token or None

    def request(self, method, path, payload=None):
        """Realiza una solicitud JSON y convierte errores HTTP/red en ApiError."""
        headers = {"Accept": "application/json"}
        body = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            body = json.dumps(payload).encode("utf-8")
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"

        request = Request(
            f"{self.base_url}/{path.lstrip('/')}",
            data=body,
            headers=headers,
            method=method.upper(),
        )

        try:
            with urlopen(request, timeout=self.timeout) as response:
                raw_response = response.read()
        except HTTPError as error:
            try:
                raw_response = error.read()
            finally:
                error.close()
            message = self._extract_error_message(raw_response)
            raise ApiError(f"{message} (HTTP {error.code})") from error
        except URLError as error:
            raise ApiError(
                f"No se pudo conectar con el backend en {self.base_url}: {error.reason}"
            ) from error

        if not raw_response:
            return None

        try:
            return json.loads(raw_response.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            raise ApiError("El backend devolvió una respuesta JSON inválida.") from error

    def get(self, path):
        """Consulta un recurso del backend."""
        return self.request("GET", path)

    def post(self, path, payload):
        """Crea un recurso o ejecuta una acción en el backend."""
        return self.request("POST", path, payload)

    def put(self, path, payload):
        """Actualiza un recurso del backend."""
        return self.request("PUT", path, payload)

    def delete(self, path):
        """Elimina o desactiva un recurso del backend."""
        return self.request("DELETE", path)

    @staticmethod
    def _extract_error_message(raw_response):
        """Extrae el mensaje de error del formato JSON usado por Express."""
        try:
            data = json.loads(raw_response.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return "El backend rechazó la solicitud."
        if isinstance(data, dict):
            return str(data.get("mensaje") or "El backend rechazó la solicitud.")
        return "El backend rechazó la solicitud."
