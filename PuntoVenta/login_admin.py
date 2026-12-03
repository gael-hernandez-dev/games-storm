import sys
import os
from PyQt6 import uic
from PyQt6.QtWidgets import QApplication, QMainWindow, QMessageBox
from db_config import DB
import Admin

class LoginAdmin(QMainWindow):
    def __init__(self):
        super().__init__()
        ruta_ui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "login_admin.ui")
        uic.loadUi(ruta_ui, self)
        
        self.btnLogin.clicked.connect(self.intentar_login)
        self.txtPassword.returnPressed.connect(self.intentar_login)

    def intentar_login(self):
        correo = self.txtUsuario.text().strip()
        contra = self.txtPassword.text().strip()

        if not correo or not contra:
            QMessageBox.warning(self, "Error", "Por favor ingresa todos los campos.")
            return

        try:
            # Validar en la tabla usuarios que el rol sea administrador
            sql = """
                SELECT u.*, r.rol 
                FROM usuarios u
                JOIN roles r ON u.rol_id = r.id_rol
                WHERE u.correo = %s AND u.contra_hash = %s
            """
            # Nota: En un sistema real se debería usar hashing (bcrypt). 
            # Aquí asumimos que contra_hash es el password plano por ahora o ya está hasheado.
            # Dilan pidió "validando en la tabla usuarios que el rol corresponda a administrador"
            usuario = DB.query(sql, (correo, contra), fetch_one=True)

            if usuario:
                if usuario['rol'].lower() == 'administrador':
                    self.abrir_admin()
                else:
                    QMessageBox.critical(self, "Acceso denegado", "No tienes permisos de administrador.")
            else:
                QMessageBox.critical(self, "Error", "Credenciales incorrectas.")

        except Exception as e:
            QMessageBox.critical(self, "Error de conexión", f"No se pudo conectar a la base de datos:\n{str(e)}")

    def abrir_admin(self):
        self.admin_window = Admin.AdminGamesStorm()
        self.admin_window.show()
        self.close()

if __name__ == "__main__":
    app = QApplication(sys.argv)
    ventana = LoginAdmin()
    ventana.show()
    sys.exit(app.exec())
