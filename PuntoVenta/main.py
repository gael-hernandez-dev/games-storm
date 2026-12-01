import os
import sys
from datetime import datetime
from PyQt6 import uic
from PyQt6.QtCore import Qt
from PyQt6.QtWidgets import (
    QApplication,
    QHeaderView,
    QMainWindow,
    QMessageBox,
    QPushButton,
    QTableWidgetItem,
)


class PuntoVentaWindow(QMainWindow):
    def __init__(self):
        super().__init__()

        ruta_ui = os.path.join(os.path.dirname(__file__), "punto_venta.ui")
        uic.loadUi(ruta_ui, self)

        self.caja_id = 1
        self.numero_caja = 1
        self.usuario_id = 1
        self.metodos_pago = {"efectivo": 1, "tarjeta": 2}
        self.contador_ventas = 1

        self.productos = [
            {"id_producto": 1, "nombre": "Spider-Man 2 (PS5)", "categoria": "PS5", "stock": 6, "precio": 1399.0, "estado": 1},
            {"id_producto": 2, "nombre": "Zelda: Tears of the Kingdom", "categoria": "Nintendo Switch", "stock": 4, "precio": 1299.0, "estado": 1},
            {"id_producto": 3, "nombre": "Control DualSense Blanco", "categoria": "Accesorios", "stock": 9, "precio": 1499.0, "estado": 1},
            {"id_producto": 4, "nombre": "Mario Kart 8 Deluxe", "categoria": "Nintendo Switch", "stock": 2, "precio": 1199.0, "estado": 1},
            {"id_producto": 5, "nombre": "Halo Infinite (Xbox)", "categoria": "Xbox", "stock": 5, "precio": 999.0, "estado": 1},
            {"id_producto": 6, "nombre": "Tarjeta PlayStation $500", "categoria": "Tarjetas", "stock": 25, "precio": 500.0, "estado": 1},
        ]

        self.carrito = {}

        self.lblSucursal.setText(f"Sucursal Centro · Caja #{self.numero_caja:02d}")
        self.configurar_tablas()
        self.conectar_eventos()
        self.cargar_productos()

    def configurar_tablas(self):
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
        self.txtBuscar.textChanged.connect(self.cargar_productos)
        self.btnBuscar.clicked.connect(self.cargar_productos)
        self.btnGenerarTicket.clicked.connect(self.generar_ticket)
        self.btnCancelar.clicked.connect(self.cancelar_venta)

    def cargar_productos(self):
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

            self.tblProductos.setItem(fila, 4, QTableWidgetItem(f"${prod['precio']:,.2f}"))

            btn_agregar = QPushButton("+ Agregar")
            btn_agregar.setEnabled(prod["stock"] > 0)
            btn_agregar.clicked.connect(
                lambda checked, pid=prod["id_producto"]: self.agregar_al_carrito(pid)
            )
            self.tblProductos.setCellWidget(fila, 5, btn_agregar)

    def buscar_producto_por_id(self, id_producto):
        for prod in self.productos:
            if prod["id_producto"] == id_producto:
                return prod
        return None

    def agregar_al_carrito(self, id_producto):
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

        self.cargar_productos()
        self.actualizar_carrito()

    def quitar_del_carrito(self, id_producto):
        if id_producto not in self.carrito:
            return

        prod = self.buscar_producto_por_id(id_producto)
        if prod:
            prod["stock"] += 1

        self.carrito[id_producto]["cantidad"] -= 1
        if self.carrito[id_producto]["cantidad"] <= 0:
            del self.carrito[id_producto]

        self.cargar_productos()
        self.actualizar_carrito()

    def actualizar_carrito(self):
        self.tblCarrito.setRowCount(len(self.carrito))
        total = 0.0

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
        if not self.carrito:
            QMessageBox.information(
                self, "Venta vacía", "Agrega al menos un producto antes de generar el ticket."
            )
            return

        if self.rbEfectivo.isChecked():
            metodo_texto = "Efectivo"
            metodo_pago_id = self.metodos_pago["efectivo"]
        else:
            metodo_texto = "Tarjeta"
            metodo_pago_id = self.metodos_pago["tarjeta"]

        total = sum(
            item["precio_unitario"] * item["cantidad"] for item in self.carrito.values()
        )
        fecha_actual = datetime.now()
        venta_id = self.contador_ventas

        venta_data = {
            "id_venta": venta_id,
            "caja_id": self.caja_id,
            "usuario_id": self.usuario_id,
            "cliente_id": None,
            "direccion_id": None,
            "fecha_venta": fecha_actual,
            "estado": "Completada",
            "tipo_venta": "Fisica",
            "total": total,
        }

        detalles_data = [
            {
                "venta_id": venta_id,
                "producto_id": id_producto,
                "cantidad": item["cantidad"],
                "precio_unitario": item["precio_unitario"],
            }
            for id_producto, item in self.carrito.items()
        ]

        pago_data = {
            "venta_id": venta_id,
            "metodo_pago_id": metodo_pago_id,
            "monto": total,
            "referencia_externa": None,
            "estado_pago": "Pagado",
            "fecha_pago": fecha_actual,
        }

        lineas = [
            "======== GAMESSTORM ========",
            f"Sucursal Centro · Caja #{self.numero_caja:02d}",
            f"Venta #{venta_data['id_venta']}",
            f"Fecha: {venta_data['fecha_venta'].strftime('%d/%m/%Y %H:%M')}",
            f"Pago: {metodo_texto} (ID {pago_data['metodo_pago_id']})",
            "----------------------------",
        ]

        for detalle in detalles_data:
            prod = self.buscar_producto_por_id(detalle["producto_id"])
            nombre = prod["nombre"] if prod else f"Producto #{detalle['producto_id']}"
            subtotal = detalle["precio_unitario"] * detalle["cantidad"]
            lineas.append(
                f"{detalle['cantidad']}x {nombre} (#{detalle['producto_id']}) - ${subtotal:,.2f}"
            )

        lineas.extend(
            [
                "----------------------------",
                f"TOTAL: ${venta_data['total']:,.2f} MXN",
                "¡Gracias por tu compra!",
            ]
        )

        QMessageBox.information(self, f"Ticket Venta #{venta_id}", "\n".join(lineas))

        self.contador_ventas += 1
        self.carrito.clear()
        self.actualizar_carrito()

    def cancelar_venta(self):
        if not self.carrito:
            return

        for id_producto, item in self.carrito.items():
            prod = self.buscar_producto_por_id(id_producto)
            if prod:
                prod["stock"] += item["cantidad"]

        self.carrito.clear()
        self.cargar_productos()
        self.actualizar_carrito()


if __name__ == "__main__":
    app = QApplication(sys.argv)
    ventana = PuntoVentaWindow()
    ventana.show()
    sys.exit(app.exec())
