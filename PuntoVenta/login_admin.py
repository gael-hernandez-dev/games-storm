import sys
import os
from PyQt6 import uic
from PyQt6.QtWidgets import QApplication, QMainWindow, QMessageBox
from api_client import ApiClient, ApiError
import Admin

class LoginAdmin(QMainWindow):
    """Valida administradores con el endpoint de autenticación de Express."""

    def __init__(self):
        super().__init__()
        ruta_ui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "login_admin.ui")
        uic.loadUi(ruta_ui, self)
        self.api = ApiClient()
        self.btnLogin.clicked.connect(self.intentar_login)
        self.txtPassword.returnPressed.connect(self.intentar_login)

    def intentar_login(self):
        """Inicia sesión y solo abre el panel para roles administrativos."""
        correo = self.txtUsuario.text().strip()
        contra = self.txtPassword.text()

        if not correo or not contra.strip():
            QMessageBox.warning(self, "Error", "Por favor ingresa todos los campos.")
            return

        try:
            respuesta = self.api.post(
                "auth/usuarios/login",
                {"correo": correo.lower(), "password": contra},
            )
        except ApiError as error:
            QMessageBox.critical(self, "Error de inicio de sesión", str(error))
            return

        usuario = respuesta.get("usuario", {})
        rol = usuario.get("rol", "").casefold()
        if rol not in ("admin", "administrador"):
            QMessageBox.critical(
                self, "Acceso denegado", "No tienes permisos de administrador."
            )
            return

        self.api.set_token(respuesta["token"])
        self.abrir_admin(usuario)

    def abrir_admin(self, usuario):
        """Abre el panel conservando el JWT para las operaciones autenticadas."""
        self.admin_window = Admin.AdminGamesStorm(self.api, usuario)
        self.admin_window.show()
        self.close()

if __name__ == "__main__":
    app = QApplication(sys.argv)
    ventana = LoginAdmin()
    ventana.show()
    sys.exit(app.exec())
