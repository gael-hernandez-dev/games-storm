DROP DATABASE IF EXISTS `games_storm`;
CREATE DATABASE `games_storm` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `games_storm`;

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

-- Table structure for table `caja`
DROP TABLE IF EXISTS `caja`;
CREATE TABLE `caja` (
  `id_caja` int unsigned NOT NULL AUTO_INCREMENT,
  `numero_caja` int NOT NULL,
  PRIMARY KEY (`id_caja`),
  UNIQUE KEY `numero_caja` (`numero_caja`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `caja` WRITE;
INSERT INTO `caja` VALUES (1,1);
UNLOCK TABLES;

-- Table structure for table `carrito`
DROP TABLE IF EXISTS `carrito`;
CREATE TABLE `carrito` (
  `id_carrito` int unsigned NOT NULL AUTO_INCREMENT,
  `cliente_id` int unsigned NOT NULL,
  `fecha_creacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_actualizacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_carrito`),
  UNIQUE KEY `cliente_id` (`cliente_id`),
  CONSTRAINT `fk_carrito_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id_cliente`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `carrito` WRITE;
INSERT INTO `carrito` VALUES (1,1,'2026-11-30 16:50:43','2026-11-30 16:50:43');
UNLOCK TABLES;

-- Table structure for table `categorias`
DROP TABLE IF EXISTS `categorias`;
CREATE TABLE `categorias` (
  `id_categoria` int unsigned NOT NULL AUTO_INCREMENT,
  `categoria` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_categoria`),
  UNIQUE KEY `categoria` (`categoria`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `categorias` WRITE;
INSERT INTO `categorias` VALUES (5,'Computadoras'),(3,'Consolas'),(4,'Periféricos'),(2,'Tarjetas de Regalo'),(1,'Videojuegos');
UNLOCK TABLES;

-- Table structure for table `clientes`
DROP TABLE IF EXISTS `clientes`;
CREATE TABLE `clientes` (
  `id_cliente` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellidos` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `correo` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contra_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_registro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_cliente`),
  UNIQUE KEY `correo` (`correo`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `clientes` WRITE;
INSERT INTO `clientes` VALUES
(1,'Dilan','Hernandez','cliente@test.com','$2b$10$urfb/a1mWypnr9Zic4rAgOSLVIIGXiWoR5AucHD.n6DSJaEneTNoC','2026-11-30 13:43:32'),
(2,'cliente2','Test','prueba.web@gamesstorm.com','$2b$10$UQm7zTAYI1WpRw2Cafck4uPo16.VgCCIvaJb0OxQIByni.dh0ttG6','2026-12-02 12:55:42');
UNLOCK TABLES;

-- Table structure for table `detalle_carrito`
DROP TABLE IF EXISTS `detalle_carrito`;
CREATE TABLE `detalle_carrito` (
  `id_detalle_carrito` int unsigned NOT NULL AUTO_INCREMENT,
  `carrito_id` int unsigned NOT NULL,
  `producto_id` int unsigned NOT NULL,
  `cantidad` int NOT NULL,
  PRIMARY KEY (`id_detalle_carrito`),
  UNIQUE KEY `uq_detalle_carrito_producto` (`carrito_id`,`producto_id`),
  KEY `fk_detalle_carrito_producto` (`producto_id`),
  CONSTRAINT `fk_detalle_carrito_carrito` FOREIGN KEY (`carrito_id`) REFERENCES `carrito` (`id_carrito`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_detalle_carrito_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id_producto`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `detalle_carrito_chk_1` CHECK ((`cantidad` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for table `detalle_venta`
DROP TABLE IF EXISTS `detalle_venta`;
CREATE TABLE `detalle_venta` (
  `id_detalle_venta` int unsigned NOT NULL AUTO_INCREMENT,
  `venta_id` int unsigned NOT NULL,
  `producto_id` int unsigned NOT NULL,
  `cantidad` int NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_detalle_venta`),
  KEY `fk_detalle_venta_venta` (`venta_id`),
  KEY `fk_detalle_venta_producto` (`producto_id`),
  CONSTRAINT `fk_detalle_venta_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id_producto`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_detalle_venta_venta` FOREIGN KEY (`venta_id`) REFERENCES `venta` (`id_venta`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `detalle_venta_chk_1` CHECK ((`cantidad` > 0)),
  CONSTRAINT `detalle_venta_chk_2` CHECK ((`precio_unitario` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `detalle_venta` WRITE;
INSERT INTO `detalle_venta` VALUES
(5,5,4,1,1299.00),
(6,5,8,1,10999.00),
(7,6,2,1,1399.00),
(8,6,4,1,1299.00),
(9,6,5,1,500.00);
UNLOCK TABLES;

-- Table structure for table `direcciones`
DROP TABLE IF EXISTS `direcciones`;
CREATE TABLE `direcciones` (
  `id_direccion` int unsigned NOT NULL AUTO_INCREMENT,
  `cliente_id` int unsigned NOT NULL,
  `codigo_postal` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ciudad` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `colonia` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `calle` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `numero_exterior` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `numero_interior` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `referencias` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_direccion`),
  KEY `fk_direcciones_cliente` (`cliente_id`),
  CONSTRAINT `fk_direcciones_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id_cliente`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for table `metodos_pago`
DROP TABLE IF EXISTS `metodos_pago`;
CREATE TABLE `metodos_pago` (
  `id_metodo_pago` int unsigned NOT NULL AUTO_INCREMENT,
  `metodo_pago` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_metodo_pago`),
  UNIQUE KEY `metodo_pago` (`metodo_pago`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `metodos_pago` WRITE;
INSERT INTO `metodos_pago` VALUES (1,'Efectivo'),(3,'Mercado Pago'),(2,'Tarjeta');
UNLOCK TABLES;

-- Table structure for table `pago`
DROP TABLE IF EXISTS `pago`;
CREATE TABLE `pago` (
  `id_pago` int unsigned NOT NULL AUTO_INCREMENT,
  `venta_id` int unsigned NOT NULL,
  `metodo_pago_id` int unsigned NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `referencia_externa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `estado_pago` enum('Pendiente','Rechazado','Aprobado','Reembolsado') COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_pago` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_pago`),
  UNIQUE KEY `referencia_externa` (`referencia_externa`),
  KEY `fk_pago_venta` (`venta_id`),
  KEY `fk_pago_metodo` (`metodo_pago_id`),
  CONSTRAINT `fk_pago_metodo` FOREIGN KEY (`metodo_pago_id`) REFERENCES `metodos_pago` (`id_metodo_pago`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_venta` FOREIGN KEY (`venta_id`) REFERENCES `venta` (`id_venta`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `pago_chk_1` CHECK ((`monto` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `pago` WRITE;
INSERT INTO `pago` VALUES
(1,3,1,1399.00,NULL,'Aprobado','2026-11-30 17:34:06'),
(2,4,3,1399.00,NULL,'Pendiente','2026-12-03 10:54:19'),
(3,5,3,12298.00,NULL,'Pendiente','2026-12-03 14:44:39'),
(4,6,3,3198.00,NULL,'Pendiente','2026-12-03 15:29:58');
UNLOCK TABLES;

-- Table structure for table `productos`
DROP TABLE IF EXISTS `productos`;
CREATE TABLE `productos` (
  `id_producto` int unsigned NOT NULL AUTO_INCREMENT,
  `img_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `stock` int NOT NULL,
  `categoria_id` int unsigned NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_producto`),
  KEY `fk_productos_categoria` (`categoria_id`),
  CONSTRAINT `fk_productos_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id_categoria`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `productos_chk_1` CHECK ((`precio` >= 0)),
  CONSTRAINT `productos_chk_2` CHECK ((`stock` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `productos` WRITE;
INSERT INTO `productos` VALUES
(2,'https://assets.nintendo.com/image/fetch/q_auto/f_auto/https://atum-img-lp1.cdn.nintendo.net/i/c/e617a86710584c31bb49cdc704f3d872_1024','The Legend of Zelda: Tears of the Kingdom','Aventura de mundo abierto para Nintendo Switch con exploración aérea y subterránea.',1399.00,15,1,1),
(3,'https://image.api.playstation.com/vulcan/ap/rnd/202402/0817/114b1df9577098209a8bb8e45f4a009e201e9a2fa5113a06.png','Elden Ring: Shadow of the Erdtree Edition','RPG de acción de FromSoftware incluye el juego base y la expansión completa.',1499.00,10,1,1),
(4,'https://image.api.playstation.com/vulcan/ap/rnd/202306/1219/1c7b75d8ed9271516546560d219ad0b22ee0a263b4537bd8.png','Spider-Man 2 PS5','Acción y mundo abierto en Nueva York con Peter Parker y Miles Morales.',1299.00,12,1,1),
(5,'https://s.pacn.ws/1/p/165/steam-gift-card-mxn-500-for-mxn-currency-only-758981.2.jpg?v=s7amva','Tarjeta de Regalo Steam $500 MXN','Código digital canjeable en tienda Steam México para juegos y DLC.',500.00,50,2,1),
(6,'https://resources.sears.com.mx/medios-plazavip/mkt/64adcc9602cdd_pines_playstore-12jpg.jpg?scale=500&qlty=75','Tarjeta PlayStation Store $25 USD','Saldo digital para suscripciones PS Plus y compras en PS Store.',549.00,40,2,1),
(7,'https://cms-assets.xboxservices.com/assets/9b/45/9b4542b3-5163-4d00-8e41-6d3a5bcf3073.jpg?n=Ultimate-Poster-720x1080.jpg&q=90&o=f&w=80&h=128','Xbox Game Pass Ultimate 1 Mes','Acceso a cientos de juegos en consola, PC y nube.',299.00,35,2,1),
(8,'https://dicom.mx/wp-content/uploads/2025/07/711719595151-1.jpg','PlayStation 5 Slim Edición Estándar','Consola de nueva generación con lector de discos y SSD de 1 TB.',10999.00,5,3,1),
(9,'https://m.media-amazon.com/images/I/71ltsViEA8L.jpg','Audífonos Gamer HyperX Cloud II','Sonido envolvente 7.1, micrófono desmontable con cancelación de ruido.',1599.00,18,4,1),
(10,'https://pedidos.com/myfotos/xLarge/(X)PF-LOG-PROXSLHT.webp','Mouse Gamer Logitech G Pro X Superlight','Sensor HERO 25K inalámbrico ultraligero de 63 gramos para esports.',2199.00,14,4,1),
(11,'https://m.media-amazon.com/images/I/81pEuqNbRcL.jpg','PC Gamer Armada Ryzen 5 + RTX 4060','Gabinete cristal templado, 16 GB DDR5, SSD 1 TB y fuente 650W 80+ Bronze.',18499.00,3,5,1),
(12,'https://i5-mx.walmartimages.com/asr/183ccffc-0251-490f-95af-6170e030b22d.abe11715af810ddbbd4303c22a7b8a59.jpeg?odnHeight=612&odnWidth=612&odnBg=FFFFFF','Xbox Series X 1TB','Consola de nueva generación con 12 teraflops de potencia, SSD de 1 TB, resolución 4K hasta 120 FPS y lector de discos.',11999.00,6,3,1),
(13,'https://cdn5.coppel.com/pm/2497883-3.jpg?iresize=width:400,height:320','Nintendo Switch 2','Consola híbrida de nueva generación con pantalla de 7.9 pulgadas, nuevos controles Joy-Con magnéticos y retrocompatibilidad.',11999.00,8,3,1);
UNLOCK TABLES;

-- Table structure for table `roles`
DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id_rol` int unsigned NOT NULL AUTO_INCREMENT,
  `rol` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_rol`),
  UNIQUE KEY `rol` (`rol`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `roles` WRITE;
INSERT INTO `roles` VALUES (1,'Administrador'),(2,'Empleado');
UNLOCK TABLES;

-- Table structure for table `usuarios`
DROP TABLE IF EXISTS `usuarios`;
CREATE TABLE `usuarios` (
  `id_usuario` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellidos` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `correo` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contra_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rol_id` int unsigned NOT NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `correo` (`correo`),
  KEY `fk_usuarios_rol` (`rol_id`),
  CONSTRAINT `fk_usuarios_rol` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id_rol`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `usuarios` WRITE;
INSERT INTO `usuarios` VALUES (1,'Admin','Test','adminTest@gamesstorm.com','$2b$10$aTShz/vL20DU7PLMSBUM8eZUoa9OJ01lYDRYrN2W2FLcIAuIKCQZm',1);
UNLOCK TABLES;

-- Table structure for table `venta`
DROP TABLE IF EXISTS `venta`;
CREATE TABLE `venta` (
  `id_venta` int unsigned NOT NULL AUTO_INCREMENT,
  `caja_id` int unsigned DEFAULT NULL,
  `usuario_id` int unsigned DEFAULT NULL,
  `cliente_id` int unsigned DEFAULT NULL,
  `direccion_id` int unsigned DEFAULT NULL,
  `fecha_venta` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `estado` enum('Completado','Pendiente','Enviado','Entregado','Cancelado') COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo_venta` enum('PDV','WEB') COLLATE utf8mb4_unicode_ci NOT NULL,
  `total` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_venta`),
  KEY `fk_venta_usuario` (`usuario_id`),
  KEY `fk_venta_caja` (`caja_id`),
  KEY `fk_venta_cliente` (`cliente_id`),
  KEY `fk_venta_direccion` (`direccion_id`),
  CONSTRAINT `fk_venta_caja` FOREIGN KEY (`caja_id`) REFERENCES `caja` (`id_caja`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_venta_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id_cliente`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_venta_direccion` FOREIGN KEY (`direccion_id`) REFERENCES `direcciones` (`id_direccion`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_venta_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `venta_chk_1` CHECK ((`total` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

LOCK TABLES `venta` WRITE;
INSERT INTO `venta` VALUES
(1,NULL,NULL,1,NULL,'2026-11-30 17:04:01','Completado','WEB',4197.00),
(2,1,1,NULL,NULL,'2026-11-30 17:12:40','Completado','PDV',2798.00),
(3,1,1,NULL,NULL,'2026-11-30 17:34:06','Completado','PDV',1399.00),
(4,NULL,NULL,1,NULL,'2026-12-03 10:54:19','Cancelado','WEB',1399.00),
(5,NULL,NULL,1,NULL,'2026-12-03 14:44:39','Cancelado','WEB',12298.00),
(6,NULL,NULL,1,NULL,'2026-12-03 15:29:58','Cancelado','WEB',3198.00);
UNLOCK TABLES;

/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;
/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;