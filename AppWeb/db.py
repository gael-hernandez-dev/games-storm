"""Configuración MySQL y consultas usadas por la API local de GamesStorm."""

from decimal import Decimal
from pathlib import Path

# Configuración local de conexión usada por el servidor de la aplicación.
DB_CONFIG = {
    "host": "localhost",
    "port": 3306,
    "database": "bdgamestorm",
    "user": "root",
    "password": "Demy13guapo-sql",
}

# Las imágenes se sirven solo si pertenecen a la carpeta de la aplicación.
WEB_ROOT = Path(__file__).resolve().parent


class DatabaseError(RuntimeError):
    pass


def _connect():
    """Abre MySQL y produce un error de configuración explícito si falla."""
    required = ("host", "database", "user", "password")
    missing = [key for key in required if not DB_CONFIG[key]]
    if missing:
        raise DatabaseError(
            "Configura host, database, user y password en AppWeb/db.py."
        )

    try:
        import mysql.connector
    except ModuleNotFoundError as error:
        raise DatabaseError(
            "Falta el conector de MySQL. Instálalo con: "
            "python -m pip install -r requirements.txt"
        ) from error

    try:
        return mysql.connector.connect(**DB_CONFIG, connection_timeout=5)
    except mysql.connector.Error as error:
        raise DatabaseError(
            "No se pudo conectar con MySQL. Revisa AppWeb/db.py y que "
            "el servidor de base de datos esté activo."
        ) from error


def _imagen_disponible(ruta):
    """Evita devolver rutas de imagen inexistentes o fuera de AppWeb."""
    if not isinstance(ruta, str) or not ruta.strip():
        return None

    ruta_relativa = Path(ruta)
    if ruta_relativa.is_absolute() or ".." in ruta_relativa.parts:
        return None

    archivo = (WEB_ROOT / ruta_relativa).resolve()
    if not archivo.is_relative_to(WEB_ROOT) or not archivo.is_file():
        return None
    return ruta_relativa.as_posix()


def obtener_productos():
    """Obtiene los productos activos junto con el nombre de su categoría."""
    conexion = _connect()
    try:
        with conexion.cursor(dictionary=True) as cursor:
            cursor.execute(
                """
                SELECT p.id_producto, p.img_url, p.nombre, p.descripcion,
                       p.precio, p.stock, p.categoria_id, c.categoria
                FROM productos AS p
                JOIN categorias AS c ON c.id_categoria = p.categoria_id
                WHERE p.estado = TRUE
                ORDER BY p.id_producto
                """
            )
            productos = cursor.fetchall()
            for producto in productos:
                producto["precio"] = float(producto["precio"])
                producto["img_url"] = _imagen_disponible(producto["img_url"])
            return productos
    finally:
        conexion.close()


def obtener_categorias():
    """Obtiene las categorías que se usarán en los filtros del catálogo."""
    conexion = _connect()
    try:
        with conexion.cursor(dictionary=True) as cursor:
            cursor.execute(
                "SELECT id_categoria, categoria FROM categorias ORDER BY id_categoria"
            )
            return cursor.fetchall()
    finally:
        conexion.close()


def obtener_metodos_pago():
    """Obtiene las opciones registradas en el catálogo de métodos de pago."""
    conexion = _connect()
    try:
        with conexion.cursor(dictionary=True) as cursor:
            cursor.execute(
                "SELECT id_metodo_pago, metodo_pago FROM metodos_pago "
                "ORDER BY id_metodo_pago"
            )
            return cursor.fetchall()
    finally:
        conexion.close()


def _entero_positivo(valor, campo):
    if isinstance(valor, bool) or not isinstance(valor, int) or valor <= 0:
        raise ValueError(f"El campo {campo} debe ser un entero positivo.")
    return valor


def _texto_requerido(datos, campo, longitud):
    valor = datos.get(campo)
    if not isinstance(valor, str) or not valor.strip():
        raise ValueError(f"El campo {campo} es obligatorio.")
    valor = valor.strip()
    if len(valor) > longitud:
        raise ValueError(f"El campo {campo} no puede superar {longitud} caracteres.")
    return valor


def _texto_opcional(datos, campo, longitud):
    valor = datos.get(campo, "")
    if not isinstance(valor, str):
        raise ValueError(f"El campo {campo} debe ser texto.")
    valor = valor.strip()
    if len(valor) > longitud:
        raise ValueError(f"El campo {campo} no puede superar {longitud} caracteres.")
    return valor or None


def registrar_compra(datos):
    """Valida y guarda dirección, ticket, detalle y pago de forma atómica."""
    if not isinstance(datos, dict):
        raise ValueError("El contenido de la compra no es válido.")

    correo = _texto_requerido(datos, "correo", 50).lower()
    if "@" not in correo:
        raise ValueError("Ingresa un correo electrónico válido.")

    direccion = datos.get("direccion")
    if not isinstance(direccion, dict):
        raise ValueError("Faltan los datos de envío.")

    direccion_db = {
        "codigo_postal": _texto_requerido(direccion, "codigo_postal", 10),
        "estado": _texto_requerido(direccion, "estado", 40),
        "ciudad": _texto_requerido(direccion, "ciudad", 40),
        "colonia": _texto_requerido(direccion, "colonia", 40),
        "calle": _texto_requerido(direccion, "calle", 40),
        "numero_exterior": _texto_requerido(direccion, "numero_exterior", 10),
        "numero_interior": _texto_opcional(direccion, "numero_interior", 10),
        "referencias": _texto_opcional(direccion, "referencias", 255),
    }

    metodo_pago_id = _entero_positivo(datos.get("metodo_pago_id"), "metodo_pago_id")
    lineas = datos.get("productos")
    if not isinstance(lineas, list) or not lineas:
        raise ValueError("El carrito está vacío.")

    cantidades = {}
    for linea in lineas:
        if not isinstance(linea, dict):
            raise ValueError("Una línea del carrito no es válida.")
        producto_id = _entero_positivo(linea.get("producto_id"), "producto_id")
        cantidad = _entero_positivo(linea.get("cantidad"), "cantidad")
        if producto_id in cantidades:
            raise ValueError("El carrito contiene productos duplicados.")
        cantidades[producto_id] = cantidad

    conexion = _connect()
    try:
        conexion.start_transaction()
        with conexion.cursor(dictionary=True) as cursor:
            cursor.execute(
                "SELECT id_usuario FROM usuarios WHERE correo = %s",
                (correo,),
            )
            usuario = cursor.fetchone()
            if usuario is None:
                raise ValueError(
                    "Ese correo no corresponde a un usuario de la BD. "
                    "Usa uno de los usuarios cargados en RegistrosBase.sql."
                )

            cursor.execute(
                "SELECT id_metodo_pago FROM metodos_pago WHERE id_metodo_pago = %s",
                (metodo_pago_id,),
            )
            if cursor.fetchone() is None:
                raise ValueError("El método de pago seleccionado ya no existe.")

            placeholders = ", ".join(["%s"] * len(cantidades))
            cursor.execute(
                f"""
                SELECT id_producto, nombre, precio, stock
                FROM productos
                WHERE estado = TRUE AND id_producto IN ({placeholders})
                ORDER BY id_producto
                FOR UPDATE
                """,
                tuple(cantidades),
            )
            productos = {producto["id_producto"]: producto for producto in cursor.fetchall()}
            if productos.keys() != cantidades.keys():
                raise ValueError("Uno o más productos ya no están disponibles.")

            total = Decimal("0.00")
            for producto_id, cantidad in cantidades.items():
                producto = productos[producto_id]
                if producto["stock"] < cantidad:
                    raise ValueError(
                        f"Stock insuficiente para {producto['nombre']}."
                    )
                total += Decimal(producto["precio"]) * cantidad

            cursor.execute(
                """
                INSERT INTO direcciones
                    (usuario_id, codigo_postal, estado, ciudad, colonia, calle,
                     numero_exterior, numero_interior, referencias)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    usuario["id_usuario"],
                    direccion_db["codigo_postal"],
                    direccion_db["estado"],
                    direccion_db["ciudad"],
                    direccion_db["colonia"],
                    direccion_db["calle"],
                    direccion_db["numero_exterior"],
                    direccion_db["numero_interior"],
                    direccion_db["referencias"],
                ),
            )
            direccion_id = cursor.lastrowid

            cursor.execute(
                """
                INSERT INTO ticket
                    (usuario_id, direccion_id, estado, tipo_venta, total)
                VALUES (%s, %s, 'Pendiente', 'WEB', %s)
                """,
                (usuario["id_usuario"], direccion_id, total),
            )
            ticket_id = cursor.lastrowid

            for producto_id, cantidad in cantidades.items():
                producto = productos[producto_id]
                cursor.execute(
                    """
                    INSERT INTO detalle_ticket
                        (ticket_id, producto_id, cantidad, precio_unitario)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (ticket_id, producto_id, cantidad, producto["precio"]),
                )
                cursor.execute(
                    "UPDATE productos SET stock = stock - %s WHERE id_producto = %s",
                    (cantidad, producto_id),
                )

            cursor.execute(
                """
                INSERT INTO pago
                    (ticket_id, metodo_pago_id, monto, estado_pago)
                VALUES (%s, %s, %s, 'Pendiente')
                """,
                (ticket_id, metodo_pago_id, total),
            )

        conexion.commit()
        return {
            "id_ticket": ticket_id,
            "estado": "Pendiente",
            "total": float(total),
        }
    except Exception:
        conexion.rollback()
        raise
    finally:
        conexion.close()
