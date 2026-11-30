DROP DATABASE IF EXISTS `games_storm`;
CREATE DATABASE `games_storm` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `games_storm`;

-- TABLAS CATÁLOGO Y USUARIOS

CREATE TABLE `roles` (
	`id_rol` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`rol` VARCHAR(30) NOT NULL UNIQUE,
	PRIMARY KEY(`id_rol`)
);

CREATE TABLE `usuarios` (
	`id_usuario` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`nombre` VARCHAR(50) NOT NULL,
	`apellidos` VARCHAR(60) NOT NULL,
	`correo` VARCHAR(50) NOT NULL UNIQUE,
	`contra_hash` VARCHAR(255) NOT NULL,
	`rol_id` INTEGER UNSIGNED NOT NULL,
	PRIMARY KEY(`id_usuario`)
);

CREATE TABLE `clientes` (
	`id_cliente` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`nombre` VARCHAR(50) NOT NULL,
	`apellidos` VARCHAR(60) NOT NULL,
	`correo` VARCHAR(50) NOT NULL UNIQUE,
	`contra_hash` VARCHAR(255) NOT NULL,
	`fecha_registro` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY(`id_cliente`)
);

CREATE TABLE `direcciones` (
	`id_direccion` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`cliente_id` INTEGER UNSIGNED NOT NULL,
	`codigo_postal` VARCHAR(10) NOT NULL,
	`estado` VARCHAR(40) NOT NULL,
	`ciudad` VARCHAR(40) NOT NULL,
	`colonia` VARCHAR(40) NOT NULL,
	`calle` VARCHAR(40) NOT NULL,
	`numero_exterior` VARCHAR(10) NOT NULL,
	`numero_interior` VARCHAR(10),
	`referencias` VARCHAR(255),
	PRIMARY KEY(`id_direccion`)
);

-- INVENTARIO Y CARRITO NORMALIZADO

CREATE TABLE `categorias` (
	`id_categoria` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`categoria` VARCHAR(50) NOT NULL UNIQUE,
	PRIMARY KEY(`id_categoria`)
);

CREATE TABLE `productos` (
	`id_producto` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`img_url` VARCHAR(255),
	`nombre` VARCHAR(100) NOT NULL,
	`descripcion` VARCHAR(255),
	`precio` DECIMAL(10,2) NOT NULL CHECK (`precio` >= 0),
	`stock` INTEGER NOT NULL CHECK (`stock` >= 0),
	`categoria_id` INTEGER UNSIGNED NOT NULL,
	`estado` BOOLEAN NOT NULL DEFAULT TRUE,
	PRIMARY KEY(`id_producto`)
);

CREATE TABLE `carrito` (
	`id_carrito` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`cliente_id` INTEGER UNSIGNED NOT NULL UNIQUE,
	`fecha_creacion` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`fecha_actualizacion` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	PRIMARY KEY(`id_carrito`)
);

CREATE TABLE `detalle_carrito` (
	`id_detalle_carrito` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`carrito_id` INTEGER UNSIGNED NOT NULL,
	`producto_id` INTEGER UNSIGNED NOT NULL,
	`cantidad` INTEGER NOT NULL CHECK (`cantidad` > 0),
	PRIMARY KEY(`id_detalle_carrito`),
	UNIQUE KEY `uq_detalle_carrito_producto` (`carrito_id`, `producto_id`)
);

-- VENTAS, CAJA Y PAGOS

CREATE TABLE `caja` (
	`id_caja` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`numero_caja` INTEGER NOT NULL UNIQUE,
	PRIMARY KEY(`id_caja`)
);

CREATE TABLE `venta` (
	`id_venta` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`caja_id` INTEGER UNSIGNED,
	`usuario_id` INTEGER UNSIGNED,
	`cliente_id` INTEGER UNSIGNED,
	`direccion_id` INTEGER UNSIGNED,
	`fecha_venta` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`estado` ENUM('Completado', 'Pendiente', 'Enviado', 'Entregado', 'Cancelado') NOT NULL,
	`tipo_venta` ENUM('PDV', 'WEB') NOT NULL,
	`total` DECIMAL(10,2) NOT NULL CHECK (`total` >= 0),
	PRIMARY KEY(`id_venta`)
);

CREATE TABLE `detalle_venta` (
	`id_detalle_venta` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`venta_id` INTEGER UNSIGNED NOT NULL,
	`producto_id` INTEGER UNSIGNED NOT NULL,
	`cantidad` INTEGER NOT NULL CHECK (`cantidad` > 0),
	`precio_unitario` DECIMAL(10,2) NOT NULL CHECK (`precio_unitario` >= 0),
	PRIMARY KEY(`id_detalle_venta`)
);

CREATE TABLE `metodos_pago` (
	`id_metodo_pago` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`metodo_pago` VARCHAR(40) NOT NULL UNIQUE,
	PRIMARY KEY(`id_metodo_pago`)
);

CREATE TABLE `pago` (
	`id_pago` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
	`venta_id` INTEGER UNSIGNED NOT NULL,
	`metodo_pago_id` INTEGER UNSIGNED NOT NULL,
	`monto` DECIMAL(10,2) NOT NULL CHECK (`monto` > 0),
	`referencia_externa` VARCHAR(255) UNIQUE,
	`estado_pago` ENUM('Pendiente', 'Rechazado', 'Aprobado', 'Reembolsado') NOT NULL,
	`fecha_pago` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY(`id_pago`)
);


-- LLAVES FORÁNEAS E INTEGRIDAD REFERENCIAL

ALTER TABLE `productos`
ADD CONSTRAINT `fk_productos_categoria`
FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id_categoria`)
ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE `usuarios`
ADD CONSTRAINT `fk_usuarios_rol`
FOREIGN KEY (`rol_id`) REFERENCES `roles`(`id_rol`)
ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE `direcciones`
ADD CONSTRAINT `fk_direcciones_cliente`
FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id_cliente`)
ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE `carrito`
ADD CONSTRAINT `fk_carrito_cliente`
FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id_cliente`)
ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE `detalle_carrito`
ADD CONSTRAINT `fk_detalle_carrito_carrito`
FOREIGN KEY (`carrito_id`) REFERENCES `carrito`(`id_carrito`)
ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE `detalle_carrito`
ADD CONSTRAINT `fk_detalle_carrito_producto`
FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id_producto`)
ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE `venta`
ADD CONSTRAINT `fk_venta_usuario`
FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id_usuario`)
ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE `venta`
ADD CONSTRAINT `fk_venta_caja`
FOREIGN KEY (`caja_id`) REFERENCES `caja`(`id_caja`)
ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE `venta`
ADD CONSTRAINT `fk_venta_cliente`
FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id_cliente`)
ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE `venta`
ADD CONSTRAINT `fk_venta_direccion`
FOREIGN KEY (`direccion_id`) REFERENCES `direcciones`(`id_direccion`)
ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE `detalle_venta`
ADD CONSTRAINT `fk_detalle_venta_venta`
FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id_venta`)
ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE `detalle_venta`
ADD CONSTRAINT `fk_detalle_venta_producto`
FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id_producto`)
ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE `pago`
ADD CONSTRAINT `fk_pago_venta`
FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id_venta`)
ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE `pago`
ADD CONSTRAINT `fk_pago_metodo`
FOREIGN KEY (`metodo_pago_id`) REFERENCES `metodos_pago`(`id_metodo_pago`)
ON UPDATE CASCADE ON DELETE RESTRICT;