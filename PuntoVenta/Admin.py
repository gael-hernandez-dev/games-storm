import sys
import csv
import os
from PyQt6 import uic
from PyQt6.QtWidgets import (
    QApplication, QMainWindow, QDialog, QFormLayout, QLineEdit,
    QComboBox, QSpinBox, QDoubleSpinBox, QDialogButtonBox, QMessageBox,
    QTableWidgetItem, QAbstractItemView, QHeaderView, QFileDialog
)
from db_config import DB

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
    def __init__(self, parent=None, datos=None):
        super().__init__(parent)
        self.setWindowTitle("Editar producto" if datos else "Nuevo producto")
        self.setMinimumWidth(360)
        self.setStyleSheet(DIALOG_STYLE)

        layout = QFormLayout(self)
        self.txt_nombre = QLineEdit()
        self.txt_descripcion = QLineEdit()
        self.cmb_categoria = QComboBox()
        
        # Cargar categorías reales
        categorias = DB.query("SELECT id_categoria, categoria FROM categorias")
        for cat in categorias:
            self.cmb_categoria.addItem(cat['categoria'], cat['id_categoria'])

        self.spn_stock = QSpinBox()
        self.spn_stock.setRange(0, 9999)
        self.spn_precio = QDoubleSpinBox()
        self.spn_precio.setRange(0, 99999.99)
        self.spn_precio.setPrefix("$")

        if datos:
            self.txt_nombre.setText(datos.get("nombre", ""))
            self.txt_descripcion.setText(datos.get("descripcion", ""))
            idx = self.cmb_categoria.findText(datos.get("categoria", ""))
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
        if not self.txt_nombre.text().strip():
            QMessageBox.warning(self, "Campos vacíos", "El nombre del producto es obligatorio.")
            return
        self.accept()

    def obtener_datos(self):
        return {
            "nombre": self.txt_nombre.text().strip(),
            "descripcion": self.txt_descripcion.text().strip(),
            "categoria_id": self.cmb_categoria.currentData(),
            "stock": self.spn_stock.value(),
            "precio": self.spn_precio.value(),
        }

class VendedorDialog(QDialog):
    def __init__(self, parent=None, datos=None):
        super().__init__(parent)
        self.setWindowTitle("Editar usuario" if datos else "Nuevo usuario")
        self.setMinimumWidth(360)
        self.setStyleSheet(DIALOG_STYLE)

        layout = QFormLayout(self)
        self.txt_nombre = QLineEdit()
        self.txt_apellidos = QLineEdit()
        self.txt_correo = QLineEdit()
        self.txt_password = QLineEdit()
        self.txt_password.setPlaceholderText("Password")
        
        self.cmb_rol = QComboBox()
        roles = DB.query("SELECT id_rol, rol FROM roles")
        for r in roles:
            self.cmb_rol.addItem(r['rol'], r['id_rol'])

        if datos:
            self.txt_nombre.setText(datos.get("nombre", ""))
            self.txt_apellidos.setText(datos.get("apellidos", ""))
            self.txt_correo.setText(datos.get("correo", ""))
            idx = self.cmb_rol.findText(datos.get("rol", ""))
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
        if not self.txt_nombre.text().strip() or not self.txt_correo.text().strip():
            QMessageBox.warning(self, "Campos vacíos", "Nombre y correo son obligatorios.")
            return
        self.accept()

    def obtener_datos(self):
        return {
            "nombre": self.txt_nombre.text().strip(),
            "apellidos": self.txt_apellidos.text().strip(),
            "correo": self.txt_correo.text().strip(),
            "contra_hash": self.txt_password.text().strip(),
            "rol_id": self.cmb_rol.currentData()
        }

class AdminGamesStorm(QMainWindow):
    def __init__(self):
        super().__init__()
        ruta_ui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "admin_gamesstorm.ui")
        uic.loadUi(ruta_ui, self)

        self.configurar_tablas()
        self.conectar_eventos()
        self.cargar_datos_bd()

    def configurar_tablas(self):
        for tabla in (self.tblInventario, self.tblVendedores, self.tblVentas):
            tabla.setEditTriggers(QAbstractItemView.EditTrigger.NoEditTriggers)
            tabla.setSelectionMode(QAbstractItemView.SelectionMode.SingleSelection)
            header = tabla.horizontalHeader()
            header.setSectionResizeMode(QHeaderView.ResizeMode.Stretch)

    def conectar_eventos(self):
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

        # Ventas
        self.btnCorteCaja.clicked.connect(self.mostrar_corte_caja)
        self.btnExportarReporte.clicked.connect(self.exportar_reporte_csv)

    def cargar_datos_bd(self):
        self.cargar_inventario()
        self.cargar_usuarios()
        self.cargar_ventas()
        self.actualizar_kpis()

    def actualizar_kpis(self):
        try:
            # KPI 1: Ventas del día
            ventas_hoy = DB.query("SELECT SUM(total) as total FROM venta WHERE DATE(fecha_venta) = CURDATE()", fetch_one=True)
            tickets_hoy = DB.query("SELECT COUNT(*) as count FROM venta WHERE DATE(fecha_venta) = CURDATE()", fetch_one=True)
            monto = ventas_hoy['total'] if ventas_hoy['total'] else 0
            self.lblKpi1Val.setText(f"${monto:,.2f} MXN")
            self.lblKpi1Sub.setText(f"{tickets_hoy['count']} tickets hoy")

            # KPI 2: Stock total
            stock = DB.query("SELECT SUM(stock) as total, COUNT(*) as skus FROM productos", fetch_one=True)
            self.lblKpi2Val.setText(f"{stock['total'] if stock['total'] else 0} unidades")
            self.lblKpi2Sub.setText(f"{stock['skus']} SKUs activos")

            # KPI 3: Stock bajo
            bajo = DB.query("SELECT COUNT(*) as count FROM productos WHERE stock <= 4", fetch_one=True)
            self.lblKpi3Val.setText(f"{bajo['count']} productos")

            # KPI 4: Usuarios
            users = DB.query("SELECT COUNT(*) as count FROM usuarios", fetch_one=True)
            self.lblKpi4Val.setText(f"{users['count']} registrados")
        except Exception as e:
            print(f"Error actualizando KPIs: {e}")

    def cargar_inventario(self):
        sql = """
            SELECT p.id_producto, p.nombre, c.categoria, p.stock, p.precio, p.estado
            FROM productos p
            JOIN categorias c ON p.categoria_id = c.id_categoria
        """
        productos = DB.query(sql)
        self.tblInventario.setRowCount(len(productos))
        for r, p in enumerate(productos):
            self.tblInventario.setItem(r, 0, QTableWidgetItem(str(p['id_producto'])))
            self.tblInventario.setItem(r, 1, QTableWidgetItem(p['nombre']))
            self.tblInventario.setItem(r, 2, QTableWidgetItem(p['categoria']))
            self.tblInventario.setItem(r, 3, QTableWidgetItem(str(p['stock'])))
            self.tblInventario.setItem(r, 4, QTableWidgetItem(f"${p['precio']:,.2f}"))
            estado = "Disponible" if p['stock'] > 4 else ("Bajo stock" if p['stock'] > 0 else "Agotado")
            self.tblInventario.setItem(r, 5, QTableWidgetItem(estado))

    def filtrar_inventario(self):
        texto = self.txtBuscarProducto.text().lower()
        for r in range(self.tblInventario.rowCount()):
            nombre = self.tblInventario.item(r, 1).text().lower()
            self.tblInventario.setRowHidden(r, texto not in nombre)

    def agregar_producto(self):
        dialog = ProductoDialog(self)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            sql = "INSERT INTO productos (nombre, categoria_id, stock, precio) VALUES (%s, %s, %s, %s)"
            DB.execute(sql, (d['nombre'], d['categoria_id'], d['stock'], d['precio']))
            self.cargar_datos_bd()

    def editar_producto(self):
        row = self.tblInventario.currentRow()
        if row < 0: return
        id_prod = self.tblInventario.item(row, 0).text()
        
        sql = "SELECT p.*, c.categoria FROM productos p JOIN categorias c ON p.categoria_id = c.id_categoria WHERE id_producto = %s"
        datos = DB.query(sql, (id_prod,), fetch_one=True)
        
        dialog = ProductoDialog(self, datos)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            sql = "UPDATE productos SET nombre=%s, categoria_id=%s, stock=%s, precio=%s WHERE id_producto=%s"
            DB.execute(sql, (d['nombre'], d['categoria_id'], d['stock'], d['precio'], id_prod))
            self.cargar_datos_bd()

    def eliminar_producto(self):
        row = self.tblInventario.currentRow()
        if row < 0: return
        id_prod = self.tblInventario.item(row, 0).text()
        if QMessageBox.question(self, "Eliminar", "¿Seguro?") == QMessageBox.StandardButton.Yes:
            DB.execute("DELETE FROM productos WHERE id_producto = %s", (id_prod,))
            self.cargar_datos_bd()

    def cargar_usuarios(self):
        sql = "SELECT u.id_usuario, u.nombre, u.apellidos, u.correo, r.rol FROM usuarios u JOIN roles r ON u.rol_id = r.id_rol"
        usuarios = DB.query(sql)
        self.tblVendedores.setRowCount(len(usuarios))
        for r, u in enumerate(usuarios):
            self.tblVendedores.setItem(r, 0, QTableWidgetItem(str(u['id_usuario'])))
            self.tblVendedores.setItem(r, 1, QTableWidgetItem(f"{u['nombre']} {u['apellidos']}"))
            self.tblVendedores.setItem(r, 2, QTableWidgetItem(u['correo']))
            self.tblVendedores.setItem(r, 3, QTableWidgetItem(u['rol']))
            self.tblVendedores.setItem(r, 5, QTableWidgetItem("Activo"))

    def agregar_usuario(self):
        dialog = VendedorDialog(self)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            sql = "INSERT INTO usuarios (nombre, apellidos, correo, contra_hash, rol_id) VALUES (%s, %s, %s, %s, %s)"
            DB.execute(sql, (d['nombre'], d['apellidos'], d['correo'], d['contra_hash'], d['rol_id']))
            self.cargar_datos_bd()

    def editar_usuario(self):
        row = self.tblVendedores.currentRow()
        if row < 0: return
        id_user = self.tblVendedores.item(row, 0).text()
        datos = DB.query("SELECT u.*, r.rol FROM usuarios u JOIN roles r ON u.rol_id = r.id_rol WHERE id_usuario = %s", (id_user,), fetch_one=True)
        dialog = VendedorDialog(self, datos)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            sql = "UPDATE usuarios SET nombre=%s, apellidos=%s, correo=%s, rol_id=%s WHERE id_usuario=%s"
            DB.execute(sql, (d['nombre'], d['apellidos'], d['correo'], d['rol_id'], id_user))
            self.cargar_datos_bd()

    def eliminar_usuario(self):
        row = self.tblVendedores.currentRow()
        if row < 0: return
        id_user = self.tblVendedores.item(row, 0).text()
        if QMessageBox.question(self, "Eliminar", "¿Seguro?") == QMessageBox.StandardButton.Yes:
            DB.execute("DELETE FROM usuarios WHERE id_usuario = %s", (id_user,))
            self.cargar_datos_bd()

    def cargar_ventas(self):
        sql = """
            SELECT v.id_venta, v.fecha_venta, u.nombre as vendedor, v.tipo_venta, v.total, m.metodo_pago
            FROM venta v
            LEFT JOIN usuarios u ON v.usuario_id = u.id_usuario
            LEFT JOIN pago p ON v.id_venta = p.venta_id
            LEFT JOIN metodos_pago m ON p.metodo_pago_id = m.id_metodo_pago
            ORDER BY v.fecha_venta DESC
        """
        ventas = DB.query(sql)
        self.tblVentas.setRowCount(len(ventas))
        for r, v in enumerate(ventas):
            self.tblVentas.setItem(r, 0, QTableWidgetItem(f"V-{v['id_venta']:04d}"))
            self.tblVentas.setItem(r, 1, QTableWidgetItem(str(v['fecha_venta'])))
            self.tblVentas.setItem(r, 2, QTableWidgetItem(v['vendedor'] if v['vendedor'] else "Web/Cliente"))
            self.tblVentas.setItem(r, 3, QTableWidgetItem(v['tipo_venta']))
            self.tblVentas.setItem(r, 4, QTableWidgetItem(v['metodo_pago'] if v['metodo_pago'] else "N/A"))
            self.tblVentas.setItem(r, 5, QTableWidgetItem(f"${v['total']:,.2f}"))

    def mostrar_corte_caja(self):
        try:
            sql = """
                SELECT m.metodo_pago, SUM(p.monto) as total
                FROM pago p
                JOIN metodos_pago m ON p.metodo_pago_id = m.id_metodo_pago
                JOIN venta v ON p.venta_id = v.id_venta
                WHERE DATE(v.fecha_venta) = CURDATE()
                GROUP BY m.metodo_pago
            """
            cortes = DB.query(sql)
            res = "Corte de caja hoy:\n\n"
            total_gral = 0
            for c in cortes:
                res += f"• {c['metodo_pago']}: ${c['total']:,.2f}\n"
                total_gral += c['total']
            res += f"\nTotal: ${total_gral:,.2f}"
            QMessageBox.information(self, "Corte de Caja", res)
        except Exception as e:
            QMessageBox.critical(self, "Error", str(e))

    def exportar_reporte_csv(self):
        ruta, _ = QFileDialog.getSaveFileName(self, "Guardar Reporte", "", "CSV Files (*.csv)")
        if ruta:
            with open(ruta, 'w', newline='') as f:
                writer = csv.writer(f)
                writer.writerow(["ID Venta", "Fecha", "Vendedor", "Tipo", "Método", "Total"])
                for r in range(self.tblVentas.rowCount()):
                    writer.writerow([self.tblVentas.item(r, c).text() for c in range(6)])
            QMessageBox.information(self, "Éxito", "Reporte exportado.")

if __name__ == "__main__":
    app = QApplication(sys.argv)
    ventana = AdminGamesStorm()
    ventana.show()
    sys.exit(app.exec())
