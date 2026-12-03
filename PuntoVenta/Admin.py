import sys
import csv
import os
from datetime import date, datetime
from decimal import Decimal
from PyQt6 import uic
from PyQt6.QtWidgets import (
    QApplication, QMainWindow, QDialog, QFormLayout, QLineEdit,
    QComboBox, QSpinBox, QDoubleSpinBox, QDialogButtonBox, QMessageBox,
    QTableWidgetItem, QAbstractItemView, QHeaderView, QFileDialog
)
from api_client import ApiClient, ApiError

DIALOG_STYLE = """
QDialog {
    background-color: #ffffff;
    font-family: "Segoe UI", "Roboto", sans-serif;
}
QLabel {
    color: #2A1A5E;
    font-weight: 600;
    font-size: 13px;
}
QLineEdit, QComboBox, QSpinBox, QDoubleSpinBox {
    background-color: #ffffff;
    border: 1px solid #C6B4EE;
    border-radius: 5px;
    padding: 6px 10px;
    color: #2A1A5E;
    font-size: 13px;
}
QLineEdit:focus, QComboBox:focus, QSpinBox:focus, QDoubleSpinBox:focus {
    border: 2px solid #7B5FD1;
}
QPushButton {
    background-color: #4E2FB0;
    color: #ffffff;
    border: none;
    border-radius: 5px;
    padding: 7px 16px;
    font-weight: bold;
}
QPushButton:hover {
    background-color: #7B5FD1;
}
"""

class ProductoDialog(QDialog):
    """Formulario de producto que carga categorías desde el backend."""

    def __init__(self, api, parent=None, datos=None):
        super().__init__(parent)
        self.setWindowTitle("Editar producto" if datos else "Nuevo producto")
        self.setMinimumWidth(360)
        self.setStyleSheet(DIALOG_STYLE)
        self.api = api
        self.img_url = datos.get("img_url") if datos else None

        layout = QFormLayout(self)
        self.txt_nombre = QLineEdit()
        self.txt_descripcion = QLineEdit()
        self.cmb_categoria = QComboBox()

        categorias = self.api.get("catalogos/categorias")
        for cat in categorias:
            self.cmb_categoria.addItem(cat["categoria"], cat["id_categoria"])

        self.spn_stock = QSpinBox()
        self.spn_stock.setRange(0, 9999)
        self.spn_precio = QDoubleSpinBox()
        self.spn_precio.setRange(0, 99999.99)
        self.spn_precio.setPrefix("$")

        if datos:
            self.txt_nombre.setText(datos.get("nombre", ""))
            self.txt_descripcion.setText(datos.get("descripcion") or "")
            idx = self.cmb_categoria.findData(datos.get("categoria_id"))
            if idx >= 0:
                self.cmb_categoria.setCurrentIndex(idx)
            self.spn_stock.setValue(int(datos.get("stock", 0)))
            self.spn_precio.setValue(float(datos.get("precio", 0)))

        layout.addRow("Nombre:", self.txt_nombre)
        layout.addRow("Descripción:", self.txt_descripcion)
        layout.addRow("Categoría:", self.cmb_categoria)
        layout.addRow("Stock:", self.spn_stock)
        layout.addRow("Precio (MXN):", self.spn_precio)

        botones = QDialogButtonBox(
            QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel
        )
        botones.accepted.connect(self.validar_y_aceptar)
        botones.rejected.connect(self.reject)
        layout.addRow(botones)

    def validar_y_aceptar(self):
        """Impide guardar productos sin nombre o categoría."""
        if not self.txt_nombre.text().strip():
            QMessageBox.warning(self, "Campos vacíos", "El nombre del producto es obligatorio.")
            return
        if self.cmb_categoria.currentData() is None:
            QMessageBox.warning(self, "Categoría requerida", "Selecciona una categoría.")
            return
        self.accept()

    def obtener_datos(self):
        """Devuelve los campos con los nombres esperados por la API."""
        return {
            "img_url": self.img_url,
            "nombre": self.txt_nombre.text().strip(),
            "descripcion": self.txt_descripcion.text().strip(),
            "categoria_id": self.cmb_categoria.currentData(),
            "stock": self.spn_stock.value(),
            "precio": self.spn_precio.value(),
        }

class VendedorDialog(QDialog):
    """Formulario para crear o editar personal usando los roles de la BD."""

    def __init__(self, api, parent=None, datos=None):
        super().__init__(parent)
        self.setWindowTitle("Editar usuario" if datos else "Nuevo usuario")
        self.setMinimumWidth(360)
        self.setStyleSheet(DIALOG_STYLE)
        self.nuevo = datos is None
        self.api = api

        layout = QFormLayout(self)
        self.txt_nombre = QLineEdit()
        self.txt_apellidos = QLineEdit()
        self.txt_correo = QLineEdit()
        self.txt_password = QLineEdit()
        self.txt_password.setEchoMode(QLineEdit.EchoMode.Password)
        self.txt_password.setPlaceholderText(
            "Contraseña inicial" if self.nuevo else "No se modifica al editar"
        )
        self.txt_password.setEnabled(self.nuevo)

        self.cmb_rol = QComboBox()
        roles = self.api.get("catalogos/roles")
        for r in roles:
            self.cmb_rol.addItem(r["rol"], r["id_rol"])

        if datos:
            self.txt_nombre.setText(datos.get("nombre", ""))
            self.txt_apellidos.setText(datos.get("apellidos", ""))
            self.txt_correo.setText(datos.get("correo", ""))
            idx = self.cmb_rol.findData(datos.get("rol_id"))
            if idx >= 0:
                self.cmb_rol.setCurrentIndex(idx)

        layout.addRow("Nombre:", self.txt_nombre)
        layout.addRow("Apellidos:", self.txt_apellidos)
        layout.addRow("Correo:", self.txt_correo)
        layout.addRow("Password:", self.txt_password)
        layout.addRow("Rol:", self.cmb_rol)

        botones = QDialogButtonBox(
            QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel
        )
        botones.accepted.connect(self.validar_y_aceptar)
        botones.rejected.connect(self.reject)
        layout.addRow(botones)

    def validar_y_aceptar(self):
        """Valida los datos básicos antes de enviarlos al servidor."""
        if (
            not self.txt_nombre.text().strip()
            or not self.txt_apellidos.text().strip()
            or not self.txt_correo.text().strip()
        ):
            QMessageBox.warning(
                self, "Campos vacíos", "Nombre, apellidos y correo son obligatorios."
            )
            return
        if self.nuevo and not self.txt_password.text():
            QMessageBox.warning(
                self, "Contraseña requerida", "Ingresa una contraseña inicial."
            )
            return
        if self.cmb_rol.currentData() is None:
            QMessageBox.warning(self, "Rol requerido", "Selecciona un rol.")
            return
        self.accept()

    def obtener_datos(self):
        """Construye el cuerpo de alta/edición usado por el backend."""
        datos = {
            "nombre": self.txt_nombre.text().strip(),
            "apellidos": self.txt_apellidos.text().strip(),
            "correo": self.txt_correo.text().strip(),
            "rol_id": self.cmb_rol.currentData(),
        }
        if self.nuevo:
            datos["password"] = self.txt_password.text()
        return datos

class AdminGamesStorm(QMainWindow):
    """Panel administrativo conectado al backend REST de GamesStorm."""

    def __init__(self, api=None, usuario=None):
        super().__init__()
        ruta_ui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "admin_gamesstorm.ui")
        uic.loadUi(ruta_ui, self)

        self.api = api or ApiClient()
        self.usuario = usuario or {}
        self.productos = []
        self.usuarios = []
        self.ventas = []
        if self.usuario:
            self.lblAdminInfo.setText(
                f"{self.usuario.get('nombre', '')} {self.usuario.get('apellidos', '')}"
            )

        self.configurar_tablas()
        self.conectar_eventos()
        self.cargar_datos_bd()

    def configurar_tablas(self):
        """Aplica selección y redimensionado uniforme a las tablas."""
        for tabla in (self.tblInventario, self.tblVendedores, self.tblVentas):
            tabla.setEditTriggers(QAbstractItemView.EditTrigger.NoEditTriggers)
            tabla.setSelectionMode(QAbstractItemView.SelectionMode.SingleSelection)
            header = tabla.horizontalHeader()
            header.setSectionResizeMode(QHeaderView.ResizeMode.Stretch)

    def conectar_eventos(self):
        """Conecta controles de las pestañas con sus acciones."""
        self.btnCerrarSesion.clicked.connect(self.close)
        
        # Inventario
        self.txtBuscarProducto.textChanged.connect(self.filtrar_inventario)
        self.btnNuevoProducto.clicked.connect(self.agregar_producto)
        self.btnEditarProducto.clicked.connect(self.editar_producto)
        self.btnEliminarProducto.clicked.connect(self.eliminar_producto)

        # Usuarios (Vendedores)
        self.btnNuevoVendedor.clicked.connect(self.agregar_usuario)
        self.btnEditarVendedor.clicked.connect(self.editar_usuario)
        self.btnDesactivarVendedor.clicked.connect(self.eliminar_usuario)
        self.btnDesactivarVendedor.setText("Eliminar usuario")

        # Ventas
        self.btnCorteCaja.clicked.connect(self.mostrar_corte_caja)
        self.btnExportarReporte.clicked.connect(self.exportar_reporte_csv)

    def cargar_datos_bd(self):
        """Carga inventario, usuarios y ventas desde la API."""
        try:
            self.cargar_inventario()
            self.cargar_ventas()
            self.cargar_usuarios()
            self.actualizar_kpis()
        except ApiError as error:
            self.mostrar_error_api("cargar la información del panel", error)

    def mostrar_error_api(self, accion, error):
        """Muestra errores de red o del servidor sin ocultarlos."""
        QMessageBox.critical(self, "Error de conexión", f"No se pudo {accion}:\n{error}")

    def actualizar_kpis(self):
        """Calcula los indicadores del panel con los registros recibidos."""
        hoy = date.today()
        ventas_unicas = {
            venta["id_venta"]: venta for venta in self.ventas
        }.values()
        ventas_hoy = [
            venta
            for venta in ventas_unicas
            if str(venta.get("fecha_venta", ""))[:10] == hoy.isoformat()
        ]
        monto = sum(
            (Decimal(str(venta.get("total") or 0)) for venta in ventas_hoy),
            Decimal("0"),
        )
        stock_total = sum(int(producto.get("stock") or 0) for producto in self.productos)
        bajo_stock = sum(
            int(producto.get("stock") or 0) <= 4 for producto in self.productos
        )
        self.lblKpi1Val.setText(f"${monto:,.2f} MXN")
        self.lblKpi1Sub.setText(f"{len(ventas_hoy)} tickets hoy")
        self.lblKpi2Val.setText(f"{stock_total} unidades")
        self.lblKpi2Sub.setText(f"{len(self.productos)} SKUs activos")
        self.lblKpi3Val.setText(f"{bajo_stock} productos")
        self.lblKpi4Val.setText(f"{len(self.usuarios)} registrados")

    def cargar_inventario(self):
        """Actualiza el catálogo y renderiza los productos activos."""
        productos = self.api.get("productos")
        self.productos = productos
        self.tblInventario.setRowCount(len(productos))
        for r, producto in enumerate(productos):
            self.tblInventario.setItem(r, 0, QTableWidgetItem(str(producto["id_producto"])))
            self.tblInventario.setItem(r, 1, QTableWidgetItem(producto["nombre"]))
            self.tblInventario.setItem(r, 2, QTableWidgetItem(producto["categoria"]))
            self.tblInventario.setItem(r, 3, QTableWidgetItem(str(producto["stock"])))
            self.tblInventario.setItem(
                r, 4, QTableWidgetItem(f"${Decimal(str(producto['precio'])):,.2f}")
            )
            stock = int(producto["stock"])
            estado = "Disponible" if stock > 4 else ("Bajo stock" if stock > 0 else "Agotado")
            self.tblInventario.setItem(r, 5, QTableWidgetItem(estado))

    def filtrar_inventario(self):
        """Filtra localmente el inventario ya cargado, sin pedir datos por tecla."""
        texto = self.txtBuscarProducto.text().strip().casefold()
        for r in range(self.tblInventario.rowCount()):
            nombre = self.tblInventario.item(r, 1).text().casefold()
            self.tblInventario.setRowHidden(r, texto not in nombre)

    def agregar_producto(self):
        """Abre el formulario y crea el producto mediante la API."""
        try:
            dialog = ProductoDialog(self.api, self)
            if dialog.exec() == QDialog.DialogCode.Accepted:
                self.api.post("productos", dialog.obtener_datos())
                self.cargar_datos_bd()
        except ApiError as error:
            self.mostrar_error_api("crear el producto", error)

    def editar_producto(self):
        """Obtiene el producto seleccionado y guarda sus cambios en la API."""
        row = self.tblInventario.currentRow()
        if row < 0:
            return
        id_producto = self.tblInventario.item(row, 0).text()
        try:
            datos = self.api.get(f"productos/{id_producto}")
            dialog = ProductoDialog(self.api, self, datos)
            if dialog.exec() == QDialog.DialogCode.Accepted:
                self.api.put(f"productos/{id_producto}", dialog.obtener_datos())
                self.cargar_datos_bd()
        except ApiError as error:
            self.mostrar_error_api("editar el producto", error)

    def eliminar_producto(self):
        """Solicita al backend desactivar el producto seleccionado."""
        row = self.tblInventario.currentRow()
        if row < 0:
            return
        id_producto = self.tblInventario.item(row, 0).text()
        if QMessageBox.question(self, "Desactivar", "¿Seguro que deseas desactivar el producto?") != QMessageBox.StandardButton.Yes:
            return
        try:
            self.api.delete(f"productos/{id_producto}")
            self.cargar_datos_bd()
        except ApiError as error:
            self.mostrar_error_api("desactivar el producto", error)

    def cargar_usuarios(self):
        """Obtiene y muestra los usuarios que devuelve el backend."""
        usuarios = self.api.get("usuarios")
        self.usuarios = usuarios
        self.tblVendedores.setRowCount(len(usuarios))
        for r, usuario in enumerate(usuarios):
            ventas_hoy = {
                venta["id_venta"]
                for venta in self.ventas
                if venta.get("usuario_id") == usuario["id_usuario"]
                and venta.get("tipo_venta") == "PDV"
                and venta.get("estado") == "Completado"
                and str(venta.get("fecha_venta", ""))[:10] == date.today().isoformat()
            }
            self.tblVendedores.setItem(r, 0, QTableWidgetItem(str(usuario["id_usuario"])))
            self.tblVendedores.setItem(
                r, 1, QTableWidgetItem(f"{usuario['nombre']} {usuario['apellidos']}")
            )
            self.tblVendedores.setItem(r, 2, QTableWidgetItem(usuario["correo"]))
            self.tblVendedores.setItem(r, 3, QTableWidgetItem(usuario["rol"]))
            self.tblVendedores.setItem(r, 4, QTableWidgetItem(str(len(ventas_hoy))))
            self.tblVendedores.setItem(r, 5, QTableWidgetItem("No modelado"))

    def agregar_usuario(self):
        """Crea personal con una contraseña cifrada por el backend."""
        try:
            dialog = VendedorDialog(self.api, self)
            if dialog.exec() == QDialog.DialogCode.Accepted:
                self.api.post("usuarios", dialog.obtener_datos())
                self.cargar_datos_bd()
        except ApiError as error:
            self.mostrar_error_api("crear el usuario", error)

    def editar_usuario(self):
        """Actualiza nombre, correo y rol del usuario seleccionado."""
        row = self.tblVendedores.currentRow()
        if row < 0:
            return
        id_usuario = self.tblVendedores.item(row, 0).text()
        try:
            datos = self.api.get(f"usuarios/{id_usuario}")
            dialog = VendedorDialog(self.api, self, datos)
            if dialog.exec() == QDialog.DialogCode.Accepted:
                self.api.put(f"usuarios/{id_usuario}", dialog.obtener_datos())
                self.cargar_datos_bd()
        except ApiError as error:
            self.mostrar_error_api("editar el usuario", error)

    def eliminar_usuario(self):
        """Elimina el usuario si no está referenciado por ventas históricas."""
        row = self.tblVendedores.currentRow()
        if row < 0:
            return
        id_usuario = self.tblVendedores.item(row, 0).text()
        if QMessageBox.question(
            self,
            "Eliminar usuario",
            "La eliminación es permanente y no funcionará si tiene ventas asociadas. ¿Continuar?",
        ) != QMessageBox.StandardButton.Yes:
            return
        try:
            self.api.delete(f"usuarios/{id_usuario}")
            self.cargar_datos_bd()
        except ApiError as error:
            self.mostrar_error_api("eliminar el usuario", error)

    def cargar_ventas(self):
        """Carga el historial enriquecido de ventas desde la API."""
        ventas = self.api.get("ventas")
        self.ventas = ventas
        ventas_agrupadas = {}
        for venta in ventas:
            id_venta = venta["id_venta"]
            agrupada = ventas_agrupadas.setdefault(
                id_venta, {**venta, "metodos_pago": []}
            )
            metodo = venta.get("metodo_pago")
            if metodo and metodo not in agrupada["metodos_pago"]:
                agrupada["metodos_pago"].append(metodo)

        self.tblVentas.setRowCount(len(ventas_agrupadas))
        for r, venta in enumerate(ventas_agrupadas.values()):
            vendedor = venta.get("vendedor") or "Web/Cliente"
            metodo_pago = ", ".join(venta["metodos_pago"]) or "N/A"
            self.tblVentas.setItem(r, 0, QTableWidgetItem(f"V-{venta['id_venta']:04d}"))
            fecha = datetime.fromisoformat(
                str(venta["fecha_venta"]).replace("Z", "+00:00")).strftime("%d-%m-%Y %H:%M")
            self.tblVentas.setItem(r, 1, QTableWidgetItem(fecha))
            self.tblVentas.setItem(r, 2, QTableWidgetItem(vendedor))
            self.tblVentas.setItem(r, 3, QTableWidgetItem(venta["tipo_venta"]))
            self.tblVentas.setItem(r, 4, QTableWidgetItem(metodo_pago))
            self.tblVentas.setItem(
                r, 5, QTableWidgetItem(f"${Decimal(str(venta['total'])):,.2f}")
            )

    def mostrar_corte_caja(self):
        """Resume los pagos del día agrupados por método."""
        totales = {}
        for venta in self.ventas:
            if str(venta.get("fecha_venta", ""))[:10] != date.today().isoformat():
                continue
            if venta.get("tipo_venta") != "PDV" or venta.get("estado_pago") != "Aprobado":
                continue
            metodo = venta.get("metodo_pago")
            monto = venta.get("monto")
            if metodo and monto is not None:
                totales[metodo] = totales.get(metodo, Decimal("0")) + Decimal(str(monto))

        lineas = ["Corte de caja hoy:", ""]
        for metodo, monto in sorted(totales.items()):
            lineas.append(f"{metodo}: ${monto:,.2f}")
        total_general = sum(totales.values(), Decimal("0"))
        lineas.extend(["", f"Total: ${total_general:,.2f}"])
        QMessageBox.information(self, "Corte de Caja", "\n".join(lineas))

    def exportar_reporte_csv(self):
        """Guarda el contenido de la tabla de ventas en un CSV."""
        ruta, _ = QFileDialog.getSaveFileName(self, "Guardar Reporte", "", "CSV Files (*.csv)")
        if ruta:
            with open(ruta, 'w', newline='', encoding='utf-8-sig') as f:
                writer = csv.writer(f)
                writer.writerow(["ID Venta", "Fecha", "Vendedor", "Tipo", "Método", "Total"])
                for r in range(self.tblVentas.rowCount()):
                    writer.writerow([self.tblVentas.item(r, c).text() for c in range(6)])
            QMessageBox.information(self, "Éxito", "Reporte exportado.")

if __name__ == "__main__":
    app = QApplication(sys.argv)
    from login_admin import LoginAdmin

    ventana = LoginAdmin()
    ventana.show()
    sys.exit(app.exec())
