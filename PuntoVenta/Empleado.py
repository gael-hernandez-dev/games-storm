import os
import sys
from datetime import datetime
from decimal import Decimal, InvalidOperation
from PyQt6 import uic
from PyQt6.QtCore import Qt
from PyQt6.QtWidgets import (
    QApplication,
    QDialog,
    QHeaderView,
    QMainWindow,
    QMessageBox,
    QInputDialog,
    QPushButton,
    QTableWidgetItem,
)
from api_client import ApiClient, ApiError


class LoginDialog(QDialog):
    """Autentica al personal y carga las cajas que puede seleccionar."""

    def __init__(self):
        super().__init__()

        ruta_ui = os.path.join(os.path.dirname(__file__), "login.ui")
        uic.loadUi(ruta_ui, self)

        self.api = ApiClient()
        self.usuario_actual = None
        self.caja_actual = None
        self.cmbCaja.clear()
        cajas = self.api.get("catalogos/cajas")
        self.cargar_cajas(cajas)
        self.btnIniciar.clicked.connect(self.validar_login)
        self.txtPassword.returnPressed.connect(self.validar_login)

    def validar_login(self):
        """Inicia sesión contra Express y conserva el JWT para el resto del flujo."""
        if self.usuario_actual:
            self.caja_actual = self.cmbCaja.currentData()
            if not self.caja_actual:
                self.lblError.setText("Selecciona una caja disponible.")
                return
            self.accept()
            return

        correo = self.txtCorreo.text().strip().lower()
        password = self.txtPassword.text()

        if not correo or not password.strip():
            self.lblError.setText("Ingresa tu correo y contraseña.")
            return

        try:
            respuesta = self.api.post(
                "auth/usuarios/login", {"correo": correo, "password": password}
            )
            usuario = respuesta["usuario"]
            token = respuesta["token"]
            if usuario["rol"].casefold() not in ("empleado", "admin", "administrador"):
                self.lblError.setText(
                    "Este rol no tiene permiso para usar el Punto de Venta."
                )
                return

            self.api.set_token(token)
            
        except (ApiError, KeyError, TypeError) as error:
            self.api.set_token(None)
            self.lblError.setText(str(error))
            return

        self.usuario_actual = usuario

        self.btnIniciar.setText("Continuar")
        self.lblError.setText("Selecciona la caja y pulsa Continuar.")

    def cargar_cajas(self, cajas):
        """ Carga las cajas disponibles"""
        self.cmbCaja.clear()
        
        if not cajas:
            self.lblError.setText("No hay cajas registradas disponibles.")
            return
                
        for caja in cajas:
            self.cmbCaja.addItem(f"Caja #{int(caja['numero_caja']):02d}", caja)
        
        self.cmbCaja.setCurrentIndex(0)
        
        if len(cajas) == 1:
            self.caja_actual = cajas[0]
            self.accept()
            return

class TicketDialog(QDialog):
    """Confirma el pago y registra la venta transaccionalmente mediante la API."""

    def __init__(
        self, usuario, caja, carrito, metodo_texto, metodo_pago_id, total, api, parent=None
    ):
        super().__init__(parent)

        ruta_ui = os.path.join(os.path.dirname(__file__), "ticket.ui")
        uic.loadUi(ruta_ui, self)

        self.usuario = usuario
        self.caja = caja
        self.carrito = carrito
        self.metodo_texto = metodo_texto
        self.metodo_pago_id = metodo_pago_id
        self.total = Decimal(str(total))
        self.api = api
        self.fecha_actual = datetime.now()

        self.venta_data = None

        self.configurar_vista()
        self.btnCerrar.clicked.connect(self.reject)
        self.btnConfirmar.clicked.connect(self.confirmar_venta)
        self.txtPagoExtra.textChanged.connect(self.actualizar_cambio)

    def configurar_vista(self):
        """Prepara el resumen local; el ID definitivo llega tras registrar la venta."""
        self.actualizar_resumen()

        if self.metodo_texto == "Efectivo":
            self.lblPagoExtra.setText("Monto recibido ($ MXN)")
            self.txtPagoExtra.setPlaceholderText(f"Mínimo ${self.total:,.2f}")
            self.txtPagoExtra.setText(f"{self.total:.2f}")
            self.actualizar_cambio()
        else:
            self.lblPagoExtra.setText("Referencia externa (voucher / autorización)")
            self.txtPagoExtra.setPlaceholderText("Ej. AUTH-849201")
            self.lblCambio.setText("")

    def actualizar_resumen(self):
        """Renderiza el recibo con los precios confirmados por el servidor."""
        lineas = [
            "======== GAMESSTORM ========",
            f"Caja #{self.caja['numero_caja']:02d}",
            f"Atendió: {self.usuario['nombre']} {self.usuario['apellidos']} ({self.usuario['rol']})",
            f"Fecha: {self.fecha_actual.strftime('%d/%m/%Y %H:%M')}",
            f"Método de pago: {self.metodo_texto}",
            "----------------------------",
        ]

        for id_producto, item in self.carrito.items():
            subtotal = item["precio_unitario"] * item["cantidad"]
            lineas.append(
                f"{item['cantidad']}x {item['nombre']} (#{id_producto}) - ${subtotal:,.2f}"
            )

        lineas.extend(
            [
                "----------------------------",
                f"TOTAL: ${self.total:,.2f} MXN",
            ]
        )

        self.txtResumen.setPlainText("\n".join(lineas))

    def actualizar_cambio(self):
        """Calcula el cambio sin usar aritmética binaria de punto flotante."""
        if self.metodo_texto != "Efectivo":
            return

        texto = self.txtPagoExtra.text().strip()
        try:
            recibido = Decimal(texto)
            if not recibido.is_finite():
                raise InvalidOperation
            if recibido >= self.total:
                cambio = recibido - self.total
                self.lblCambio.setText(f"Cambio: ${cambio:,.2f} MXN")
            else:
                self.lblCambio.setText("El monto recibido es menor al total.")
        except (InvalidOperation, ValueError):
            self.lblCambio.setText("Ingresa un monto válido.")

    def confirmar_venta(self):
        """Valida los datos y solicita al backend registrar venta, detalle y pago."""
        cliente_texto = self.txtClienteId.text().strip()
        cliente_id = None
        if cliente_texto:
            if not cliente_texto.isdigit():
                QMessageBox.warning(self, "Dato inválido", "El ID del cliente debe ser numérico.")
                return
            cliente_id = int(cliente_texto)

        if self.total <= 0:
            QMessageBox.warning(
                self, "Total inválido", "El total de una venta con pago debe ser mayor a cero."
            )
            return

        referencia_externa = None
        monto_recibido = None
        if self.metodo_texto == "Efectivo":
            try:
                monto_recibido = Decimal(self.txtPagoExtra.text().strip())
                if not monto_recibido.is_finite():
                    raise InvalidOperation
            except (InvalidOperation, ValueError):
                QMessageBox.warning(self, "Monto inválido", "Ingresa un monto recibido válido.")
                return
            if monto_recibido < self.total:
                QMessageBox.warning(
                    self, "Monto insuficiente", "El monto recibido es menor al total a cobrar."
                )
                return
        else:
            referencia_externa = self.txtPagoExtra.text().strip()
            if not referencia_externa:
                QMessageBox.warning(
                    self,
                    "Referencia requerida",
                    "Ingresa la referencia externa del pago con tarjeta.",
                )
                return

        solicitud = {
            "caja_id": self.caja["id_caja"],
            "metodo_pago_id": self.metodo_pago_id,
            "cliente_id": cliente_id,
            "referencia_externa": referencia_externa,
            "items": [
                {"producto_id": id_producto, "cantidad": item["cantidad"]}
                for id_producto, item in self.carrito.items()
            ],
        }
        if monto_recibido is not None:
            solicitud["monto_recibido"] = str(monto_recibido)

        try:
            self.venta_data = self.api.post("ventas/pdv", solicitud)
        except ApiError as error:
            QMessageBox.critical(
                self, "Venta no registrada", f"El servidor no pudo registrar la venta:\n{error}"
            )
            return

        self.total = Decimal(str(self.venta_data["total"]))
        for detalle in self.venta_data.get("detalles", []):
            producto_id = int(detalle["producto_id"])
            if producto_id in self.carrito:
                self.carrito[producto_id]["precio_unitario"] = Decimal(
                    str(detalle["precio_unitario"])
                )
        self.actualizar_resumen()
        self.txtResumen.appendPlainText(f"\nVenta registrada: #{self.venta_data['id_venta']}")
        if monto_recibido is not None:
            cambio = monto_recibido - self.total
            self.lblCambio.setText(f"Cambio: ${cambio:,.2f} MXN")
        QMessageBox.information(
            self,
            "Venta registrada",
            f"Venta #{self.venta_data['id_venta']} registrada correctamente.",
        )

        self.accept()


class PuntoVentaWindow(QMainWindow):
    """Gestiona el carrito local y delega stock, precios y ventas al backend."""

    def __init__(self, usuario, caja, api):
        super().__init__()

        ruta_ui = os.path.join(os.path.dirname(__file__), "EmpleadoInterfaz.ui")
        uic.loadUi(ruta_ui, self)

        self.usuario = usuario
        self.caja = caja
        self.api = api
        self.caja_id = caja["id_caja"]
        self.numero_caja = caja["numero_caja"]
        self.usuario_id = usuario["id_usuario"]

        self.metodos_pago = self.cargar_metodos_pago()
        self.productos = []
        self.carrito = {}

        self.lblSucursal.setText(
            f"Caja #{self.numero_caja:02d} · {self.usuario['nombre']} ({self.usuario['rol']})"
        )
        self.configurar_tablas()
        self.conectar_eventos()
        self.cargar_productos()

    def cargar_metodos_pago(self):
        """Carga IDs reales y métodos no efectivo desde el catálogo del backend."""
        metodos = self.api.get("catalogos/metodos-pago")
        efectivo = None
        otros = {}
        for metodo in metodos:
            nombre = metodo["metodo_pago"].strip()
            if nombre.casefold() == "efectivo":
                efectivo = metodo["id_metodo_pago"]
            else:
                otros[nombre] = metodo["id_metodo_pago"]

        if efectivo is None:
            raise ApiError("Falta configurar el método de pago Efectivo en la base de datos.")
        self.rbTarjeta.setText("Otros métodos")
        self.rbTarjeta.setEnabled(bool(otros))
        return {"efectivo": efectivo, "otros": otros}

    def configurar_tablas(self):
        """Define columnas y tamaños para las tablas de producto y carrito."""
        self.tblProductos.setColumnCount(6)
        self.tblProductos.setHorizontalHeaderLabels(
            ["ID", "Producto", "Categoría", "Stock", "Precio", "Acción"]
        )
        self.tblProductos.verticalHeader().setVisible(False)
        self.tblProductos.setEditTriggers(self.tblProductos.EditTrigger.NoEditTriggers)
        header_prod = self.tblProductos.horizontalHeader()
        header_prod.setSectionResizeMode(0, QHeaderView.ResizeMode.ResizeToContents)
        header_prod.setSectionResizeMode(1, QHeaderView.ResizeMode.Stretch)
        header_prod.setSectionResizeMode(2, QHeaderView.ResizeMode.ResizeToContents)
        header_prod.setSectionResizeMode(3, QHeaderView.ResizeMode.ResizeToContents)
        header_prod.setSectionResizeMode(4, QHeaderView.ResizeMode.ResizeToContents)
        header_prod.setSectionResizeMode(5, QHeaderView.ResizeMode.ResizeToContents)

        self.tblCarrito.setColumnCount(4)
        self.tblCarrito.setHorizontalHeaderLabels(["Producto", "Cant.", "Subtotal", ""])
        self.tblCarrito.verticalHeader().setVisible(False)
        self.tblCarrito.setEditTriggers(self.tblCarrito.EditTrigger.NoEditTriggers)
        header_cart = self.tblCarrito.horizontalHeader()
        header_cart.setSectionResizeMode(0, QHeaderView.ResizeMode.Stretch)
        header_cart.setSectionResizeMode(1, QHeaderView.ResizeMode.ResizeToContents)
        header_cart.setSectionResizeMode(2, QHeaderView.ResizeMode.ResizeToContents)
        header_cart.setSectionResizeMode(3, QHeaderView.ResizeMode.ResizeToContents)

    def conectar_eventos(self):
        """Conecta búsqueda, cobro y cancelación con sus manejadores."""
        self.txtBuscar.textChanged.connect(self.filtrar_productos)
        self.btnBuscar.clicked.connect(self.filtrar_productos)
        self.btnGenerarTicket.clicked.connect(self.generar_ticket)
        self.btnCancelar.clicked.connect(self.cancelar_venta)

    def cargar_productos(self):
        """Actualiza el catálogo desde la API y conserva solo datos de presentación."""
        productos = self.api.get("productos")
        self.productos = [
            {
                "id_producto": int(producto["id_producto"]),
                "nombre": producto["nombre"],
                "categoria": producto["categoria"],
                "stock": int(producto["stock"]),
                "precio": Decimal(str(producto["precio"])),
                "estado": bool(producto["estado"]),
            }
            for producto in productos
        ]
        self.filtrar_productos()

    def filtrar_productos(self):
        """Filtra en memoria para no consultar al servidor en cada tecla."""
        filtro = self.txtBuscar.text().strip().lower()
        filtrados = [
            p
            for p in self.productos
            if p["estado"] == 1
            and (
                filtro in str(p["id_producto"]).lower()
                or filtro in p["nombre"].lower()
                or filtro in p["categoria"].lower()
            )
        ]

        self.tblProductos.setRowCount(len(filtrados))
        for fila, prod in enumerate(filtrados):
            self.tblProductos.setRowHeight(fila, 42)

            item_id = QTableWidgetItem(str(prod["id_producto"]))
            item_id.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
            self.tblProductos.setItem(fila, 0, item_id)

            self.tblProductos.setItem(fila, 1, QTableWidgetItem(prod["nombre"]))
            self.tblProductos.setItem(fila, 2, QTableWidgetItem(prod["categoria"]))

            item_stock = QTableWidgetItem(str(prod["stock"]))
            item_stock.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
            self.tblProductos.setItem(fila, 3, item_stock)

            self.tblProductos.setItem(
                fila, 4, QTableWidgetItem(f"${prod['precio']:,.2f}")
            )

            btn_agregar = QPushButton("+ Agregar")
            btn_agregar.setEnabled(prod["stock"] > 0)
            btn_agregar.clicked.connect(
                lambda checked, pid=prod["id_producto"]: self.agregar_al_carrito(pid)
            )
            self.tblProductos.setCellWidget(fila, 5, btn_agregar)

    def buscar_producto_por_id(self, id_producto):
        """Busca el objeto local para actualizar las existencias visibles."""
        for prod in self.productos:
            if prod["id_producto"] == id_producto:
                return prod
        return None

    def agregar_al_carrito(self, id_producto):
        """Reserva existencias localmente; el backend vuelve a validarlas al cobrar."""
        prod = self.buscar_producto_por_id(id_producto)
        if not prod or prod["stock"] <= 0:
            QMessageBox.warning(self, "Sin stock", "Este producto ya no tiene existencias disponibles.")
            return

        prod["stock"] -= 1
        if id_producto in self.carrito:
            self.carrito[id_producto]["cantidad"] += 1
        else:
            self.carrito[id_producto] = {
                "nombre": prod["nombre"],
                "precio_unitario": prod["precio"],
                "cantidad": 1,
            }

        self.filtrar_productos()
        self.actualizar_carrito()

    def quitar_del_carrito(self, id_producto):
        """Devuelve al catálogo local una unidad quitada del carrito."""
        if id_producto not in self.carrito:
            return

        prod = self.buscar_producto_por_id(id_producto)
        if prod:
            prod["stock"] += 1

        self.carrito[id_producto]["cantidad"] -= 1
        if self.carrito[id_producto]["cantidad"] <= 0:
            del self.carrito[id_producto]

        self.filtrar_productos()
        self.actualizar_carrito()

    def actualizar_carrito(self):
        """Renderiza cantidades y subtotales usando Decimal para valores monetarios."""
        self.tblCarrito.setRowCount(len(self.carrito))
        total = Decimal("0")

        for fila, (id_producto, item) in enumerate(self.carrito.items()):
            self.tblCarrito.setRowHeight(fila, 38)
            subtotal = item["precio_unitario"] * item["cantidad"]
            total += subtotal

            self.tblCarrito.setItem(fila, 0, QTableWidgetItem(item["nombre"]))
            item_cant = QTableWidgetItem(str(item["cantidad"]))
            item_cant.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
            self.tblCarrito.setItem(fila, 1, item_cant)
            self.tblCarrito.setItem(fila, 2, QTableWidgetItem(f"${subtotal:,.2f}"))

            btn_quitar = QPushButton("×")
            btn_quitar.setMaximumWidth(32)
            btn_quitar.clicked.connect(
                lambda checked, pid=id_producto: self.quitar_del_carrito(pid)
            )
            self.tblCarrito.setCellWidget(fila, 3, btn_quitar)

        self.lblTotal.setText(f"${total:,.2f} MXN")

    def generar_ticket(self):
        """Abre la confirmación; al aceptar, la venta ya está registrada en SQL."""
        if not self.carrito:
            QMessageBox.information(
                self, "Venta vacía", "Agrega al menos un producto antes de generar el ticket."
            )
            return

        if self.rbEfectivo.isChecked():
            metodo_texto = "Efectivo"
            metodo_pago_id = self.metodos_pago["efectivo"]
        else:
            metodos_disponibles = list(self.metodos_pago["otros"])
            metodo_texto, aceptado = QInputDialog.getItem(
                self,
                "Método de pago",
                "Selecciona un método:",
                metodos_disponibles,
                0,
                False,
            )
            if not aceptado:
                return
            metodo_pago_id = self.metodos_pago["otros"][metodo_texto]

        total = sum(
            item["precio_unitario"] * item["cantidad"] for item in self.carrito.values()
        )

        dialogo_ticket = TicketDialog(
            self.usuario,
            self.caja,
            self.carrito,
            metodo_texto,
            metodo_pago_id,
            total,
            self.api,
            self,
        )

        if dialogo_ticket.exec() == QDialog.DialogCode.Accepted:
            self.carrito.clear()
            self.actualizar_carrito()
            try:
                self.cargar_productos()
            except ApiError as error:
                QMessageBox.warning(
                    self,
                    "Venta registrada",
                    f"La venta se guardó, pero no se pudo actualizar el inventario:\n{error}",
                )

    def cancelar_venta(self):
        """Cancela solo el carrito local; todavía no se había descontado stock en SQL."""
        if not self.carrito:
            return

        for id_producto, item in self.carrito.items():
            prod = self.buscar_producto_por_id(id_producto)
            if prod:
                prod["stock"] += item["cantidad"]

        self.carrito.clear()
        self.filtrar_productos()
        self.actualizar_carrito()

if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.styleHints().setColorScheme(Qt.ColorScheme.Light)
    login = LoginDialog()
    if login.exec() == QDialog.DialogCode.Accepted:
        try:
            ventana = PuntoVentaWindow(
                login.usuario_actual, login.caja_actual, login.api
            )
        except ApiError as error:
            QMessageBox.critical(None, "Error de conexión", str(error))
            sys.exit(1)
        ventana.show()
        sys.exit(app.exec())
    sys.exit(0)
