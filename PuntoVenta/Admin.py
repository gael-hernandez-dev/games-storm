import sys
import csv
import os
from PyQt6 import uic
from PyQt6.QtWidgets import (
    QApplication, QMainWindow, QDialog, QFormLayout, QLineEdit,
    QComboBox, QSpinBox, QDialogButtonBox, QMessageBox,
    QTableWidgetItem, QAbstractItemView, QHeaderView, QFileDialog
)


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
QLineEdit, QComboBox, QSpinBox {
    background-color: #ffffff;
    border: 1px solid #C6B4EE;
    border-radius: 5px;
    padding: 6px 10px;
    color: #2A1A5E;
    font-size: 13px;
}
QLineEdit:focus, QComboBox:focus, QSpinBox:focus {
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
        self.txt_sku = QLineEdit()
        self.txt_nombre = QLineEdit()
        self.cmb_categoria = QComboBox()
        self.cmb_categoria.addItems([
            "PlayStation 5", "Accesorios PS5", "Nintendo Switch",
            "Xbox", "Tarjetas Digitales"
        ])
        self.spn_stock = QSpinBox()
        self.spn_stock.setRange(0, 9999)
        self.spn_precio = QSpinBox()
        self.spn_precio.setRange(1, 99999)
        self.spn_precio.setPrefix("$")

        if datos:
            self.txt_sku.setText(datos["sku"])
            self.txt_nombre.setText(datos["nombre"])
            idx = self.cmb_categoria.findText(datos["categoria"])
            if idx >= 0:
                self.cmb_categoria.setCurrentIndex(idx)
            self.spn_stock.setValue(datos["stock"])
            self.spn_precio.setValue(datos["precio"])

        layout.addRow("SKU:", self.txt_sku)
        layout.addRow("Producto:", self.txt_nombre)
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
        if not self.txt_sku.text().strip() or not self.txt_nombre.text().strip():
            QMessageBox.warning(self, "Campos vacíos", "El SKU y el nombre del producto son obligatorios.")
            return
        self.accept()

    def obtener_datos(self):
        stock = self.spn_stock.value()
        estado = "Sin stock" if stock == 0 else ("Stock bajo" if stock <= 4 else "Disponible")
        return {
            "sku": self.txt_sku.text().strip().upper(),
            "nombre": self.txt_nombre.text().strip(),
            "categoria": self.cmb_categoria.currentText(),
            "stock": stock,
            "precio": self.spn_precio.value(),
            "estado": estado,
        }


class VendedorDialog(QDialog):
    def __init__(self, parent=None, datos=None):
        super().__init__(parent)
        self.setWindowTitle("Editar vendedor" if datos else "Nuevo vendedor")
        self.setMinimumWidth(360)
        self.setStyleSheet(DIALOG_STYLE)

        layout = QFormLayout(self)
        self.txt_id = QLineEdit()
        self.txt_nombre = QLineEdit()
        self.cmb_caja = QComboBox()
        self.cmb_caja.addItems(["Caja #01", "Caja #02", "Caja #03", "Sin asignar"])
        self.cmb_turno = QComboBox()
        self.cmb_turno.addItems(["Matutino", "Vespertino", "Fines de semana"])
        self.cmb_estado = QComboBox()
        self.cmb_estado.addItems(["Activo", "Descanso", "Inactivo"])

        if datos:
            self.txt_id.setText(datos["id"])
            self.txt_nombre.setText(datos["nombre"])
            for combo, clave in [
                (self.cmb_caja, "caja"),
                (self.cmb_turno, "turno"),
                (self.cmb_estado, "estado"),
            ]:
                idx = combo.findText(datos[clave])
                if idx >= 0:
                    combo.setCurrentIndex(idx)

        layout.addRow("ID:", self.txt_id)
        layout.addRow("Nombre completo:", self.txt_nombre)
        layout.addRow("Caja asignada:", self.cmb_caja)
        layout.addRow("Turno:", self.cmb_turno)
        layout.addRow("Estado:", self.cmb_estado)

        botones = QDialogButtonBox(
            QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel
        )
        botones.accepted.connect(self.validar_y_aceptar)
        botones.rejected.connect(self.reject)
        layout.addRow(botones)

    def validar_y_aceptar(self):
        if not self.txt_id.text().strip() or not self.txt_nombre.text().strip():
            QMessageBox.warning(self, "Campos vacíos", "El ID y el nombre son obligatorios.")
            return
        self.accept()

    def obtener_datos(self):
        return {
            "id": self.txt_id.text().strip().upper(),
            "nombre": self.txt_nombre.text().strip(),
            "caja": self.cmb_caja.currentText(),
            "turno": self.cmb_turno.currentText(),
            "estado": self.cmb_estado.currentText(),
        }


class AdminGamesStorm(QMainWindow):
    def __init__(self):
        super().__init__()
        ruta_ui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "admin_gamesstorm.ui")
        uic.loadUi(ruta_ui, self)

        self.configurar_tablas()
        self.conectar_eventos()
        self.actualizar_kpis()

    def configurar_tablas(self):
        for tabla in (self.tblInventario, self.tblVendedores, self.tblVentas):
            tabla.setEditTriggers(QAbstractItemView.EditTrigger.NoEditTriggers)
            tabla.setSelectionMode(QAbstractItemView.SelectionMode.SingleSelection)
            header = tabla.horizontalHeader()
            header.setSectionResizeMode(QHeaderView.ResizeMode.Stretch)

    def conectar_eventos(self):
        # Barra superior
        self.btnCerrarSesion.clicked.connect(self.cerrar_sesion)

        # Tab 1: Inventario
        self.txtBuscarProducto.textChanged.connect(self.filtrar_inventario)
        self.cmbFiltroCategoria.currentTextChanged.connect(self.filtrar_inventario)
        self.btnNuevoProducto.clicked.connect(self.agregar_producto)
        self.btnEditarProducto.clicked.connect(self.editar_producto)
        self.btnEliminarProducto.clicked.connect(self.eliminar_producto)

        # Tab 2: Vendedores
        self.txtBuscarVendedor.textChanged.connect(self.filtrar_vendedores)
        self.btnNuevoVendedor.clicked.connect(self.agregar_vendedor)
        self.btnEditarVendedor.clicked.connect(self.editar_vendedor)
        self.btnDesactivarVendedor.clicked.connect(self.cambiar_estado_vendedor)

        # Tab 3: Ventas
        self.btnCorteCaja.clicked.connect(self.mostrar_corte_caja)
        self.btnExportarReporte.clicked.connect(self.exportar_reporte_csv)

    # ---------- UTILIDADES ----------
    def parsear_monto(self, texto):
        limpio = texto.replace("$", "").replace(",", "").replace("MXN", "").strip()
        try:
            return int(float(limpio))
        except ValueError:
            return 0

    def actualizar_kpis(self):
        # KPI 1: Ventas
        total_ventas = 0
        tickets = self.tblVentas.rowCount()
        for fila in range(tickets):
            item = self.tblVentas.item(fila, 5)
            if item:
                total_ventas += self.parsear_monto(item.text())
        self.lblKpi1Val.setText(f"${total_ventas:,} MXN")
        self.lblKpi1Sub.setText(f"{tickets} tickets registrados")

        # KPI 2 y 3: Inventario y stock bajo
        total_unidades = 0
        stock_bajo = 0
        skus = self.tblInventario.rowCount()
        for fila in range(skus):
            item_stock = self.tblInventario.item(fila, 3)
            if item_stock:
                unidades = int(item_stock.text())
                total_unidades += unidades
                if unidades <= 4:
                    stock_bajo += 1
        self.lblKpi2Val.setText(f"{total_unidades} unidades")
        self.lblKpi2Sub.setText(f"{skus} SKUs activos en catálogo")
        self.lblKpi3Val.setText(f"{stock_bajo} productos")

        # KPI 4: Vendedores
        activos = 0
        total_vendedores = self.tblVendedores.rowCount()
        for fila in range(total_vendedores):
            item_estado = self.tblVendedores.item(fila, 5)
            if item_estado and item_estado.text().strip().lower() == "activo":
                activos += 1
        self.lblKpi4Val.setText(f"{activos} en turno")
        self.lblKpi4Sub.setText(f"{total_vendedores} registrados en sucursal")

    # ---------- INVENTARIO ----------
    def filtrar_inventario(self):
        texto = self.txtBuscarProducto.text().strip().lower()
        categoria = self.cmbFiltroCategoria.currentText()

        for fila in range(self.tblInventario.rowCount()):
            sku = self.tblInventario.item(fila, 0).text().lower()
            prod = self.tblInventario.item(fila, 1).text().lower()
            cat = self.tblInventario.item(fila, 2).text()

            coincide_texto = texto in sku or texto in prod or texto in cat.lower()
            coincide_cat = (categoria == "Todas las categorías") or (categoria.lower() in cat.lower())
            self.tblInventario.setRowHidden(fila, not (coincide_texto and coincide_cat))

    def agregar_producto(self):
        dialog = ProductoDialog(self)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            fila = self.tblInventario.rowCount()
            self.tblInventario.insertRow(fila)
            valores = [d["sku"], d["nombre"], d["categoria"], str(d["stock"]), f"${d['precio']:,}", d["estado"]]
            for col, val in enumerate(valores):
                self.tblInventario.setItem(fila, col, QTableWidgetItem(val))
            self.actualizar_kpis()

    def editar_producto(self):
        fila = self.tblInventario.currentRow()
        if fila < 0:
            QMessageBox.information(self, "Seleccionar producto", "Selecciona un producto de la tabla para editarlo.")
            return

        datos_actuales = {
            "sku": self.tblInventario.item(fila, 0).text(),
            "nombre": self.tblInventario.item(fila, 1).text(),
            "categoria": self.tblInventario.item(fila, 2).text(),
            "stock": int(self.tblInventario.item(fila, 3).text()),
            "precio": self.parsear_monto(self.tblInventario.item(fila, 4).text()),
        }
        dialog = ProductoDialog(self, datos_actuales)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            valores = [d["sku"], d["nombre"], d["categoria"], str(d["stock"]), f"${d['precio']:,}", d["estado"]]
            for col, val in enumerate(valores):
                self.tblInventario.setItem(fila, col, QTableWidgetItem(val))
            self.actualizar_kpis()

    def eliminar_producto(self):
        fila = self.tblInventario.currentRow()
        if fila < 0:
            QMessageBox.information(self, "Seleccionar producto", "Selecciona un producto de la tabla para eliminarlo.")
            return

        nombre = self.tblInventario.item(fila, 1).text()
        resp = QMessageBox.question(
            self, "Confirmar eliminación", f"¿Eliminar '{nombre}' del almacén?",
            QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No
        )
        if resp == QMessageBox.StandardButton.Yes:
            self.tblInventario.removeRow(fila)
            self.actualizar_kpis()

    # ---------- VENDEDORES ----------
    def filtrar_vendedores(self):
        texto = self.txtBuscarVendedor.text().strip().lower()
        for fila in range(self.tblVendedores.rowCount()):
            vid = self.tblVendedores.item(fila, 0).text().lower()
            nombre = self.tblVendedores.item(fila, 1).text().lower()
            self.tblVendedores.setRowHidden(fila, not (texto in vid or texto in nombre))

    def agregar_vendedor(self):
        dialog = VendedorDialog(self)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            fila = self.tblVendedores.rowCount()
            self.tblVendedores.insertRow(fila)
            valores = [d["id"], d["nombre"], d["caja"], d["turno"], "$0 MXN", d["estado"]]
            for col, val in enumerate(valores):
                self.tblVendedores.setItem(fila, col, QTableWidgetItem(val))
            self.actualizar_kpis()

    def editar_vendedor(self):
        fila = self.tblVendedores.currentRow()
        if fila < 0:
            QMessageBox.information(self, "Seleccionar vendedor", "Selecciona un vendedor de la tabla para editarlo.")
            return

        datos_actuales = {
            "id": self.tblVendedores.item(fila, 0).text(),
            "nombre": self.tblVendedores.item(fila, 1).text(),
            "caja": self.tblVendedores.item(fila, 2).text(),
            "turno": self.tblVendedores.item(fila, 3).text(),
            "estado": self.tblVendedores.item(fila, 5).text(),
        }
        ventas_actuales = self.tblVendedores.item(fila, 4).text()

        dialog = VendedorDialog(self, datos_actuales)
        if dialog.exec() == QDialog.DialogCode.Accepted:
            d = dialog.obtener_datos()
            valores = [d["id"], d["nombre"], d["caja"], d["turno"], ventas_actuales, d["estado"]]
            for col, val in enumerate(valores):
                self.tblVendedores.setItem(fila, col, QTableWidgetItem(val))
            self.actualizar_kpis()

    def cambiar_estado_vendedor(self):
        fila = self.tblVendedores.currentRow()
        if fila < 0:
            QMessageBox.information(self, "Seleccionar vendedor", "Selecciona un vendedor para cambiar su estado.")
            return

        estado_actual = self.tblVendedores.item(fila, 5).text()
        nuevo_estado = "Inactivo" if estado_actual == "Activo" else "Activo"
        self.tblVendedores.setItem(fila, 5, QTableWidgetItem(nuevo_estado))
        self.actualizar_kpis()

    # ---------- VENTAS ----------
    def mostrar_corte_caja(self):
        efectivo = 0
        tarjeta = 0
        for fila in range(self.tblVentas.rowCount()):
            metodo = self.tblVentas.item(fila, 4).text().strip().lower()
            monto = self.parsear_monto(self.tblVentas.item(fila, 5).text())
            if metodo == "efectivo":
                efectivo += monto
            else:
                tarjeta += monto

        total = efectivo + tarjeta
        QMessageBox.information(
            self,
            "Corte de caja — GamesStorm",
            f"Periodo: {self.cmbPeriodo.currentText()}\n\n"
            f"• Efectivo: ${efectivo:,} MXN\n"
            f"• Tarjeta:  ${tarjeta:,} MXN\n"
            f"──────────────────────────\n"
            f"Total en caja: ${total:,} MXN"
        )

    def exportar_reporte_csv(self):
        ruta, _ = QFileDialog.getSaveFileName(
            self, "Guardar reporte de ventas", "reporte_ventas_gamesstorm.csv", "Archivos CSV (*.csv)"
        )
        if not ruta:
            return

        with open(ruta, mode="w", newline="", encoding="utf-8") as archivo:
            writer = csv.writer(archivo)
            encabezados = [
                self.tblVentas.horizontalHeaderItem(c).text()
                for c in range(self.tblVentas.columnCount())
            ]
            writer.writerow(encabezados)
            for fila in range(self.tblVentas.rowCount()):
                datos_fila = [
                    self.tblVentas.item(fila, c).text() if self.tblVentas.item(fila, c) else ""
                    for c in range(self.tblVentas.columnCount())
                ]
                writer.writerow(datos_fila)

        QMessageBox.information(self, "Reporte exportado", f"El archivo se guardó en:\n{ruta}")

    def cerrar_sesion(self):
        resp = QMessageBox.question(
            self, "Cerrar sesión", "¿Deseas cerrar el Panel de Administración?",
            QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No
        )
        if resp == QMessageBox.StandardButton.Yes:
            self.close()


if __name__ == "__main__":
    app = QApplication(sys.argv)
    ventana = AdminGamesStorm()
    ventana.show()
    sys.exit(app.exec())