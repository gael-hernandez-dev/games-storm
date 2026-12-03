import {productoModelo } from '../models/productos.model.js';

export const obtenerProductos = async (req, res) => {
  try {
    const productos = await productoModelo.obtenerTodos();
    res.json(productos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener productos' });
  }
};

export const obtenerProductoPorId = async (req, res) => {
  try {
    const producto = await productoModelo.obtenerPorId(req.params.id);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json(producto);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener el producto' });
  }
};

export const crearProducto = async (req, res) => {
  try {
    const id_producto = await productoModelo.crear(req.body);
    res.status(201).json({ id_producto, mensaje: 'Producto creado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al crear el producto' });
  }
};

export const actualizarProducto = async (req, res) => {
  try {
    const actualizado = await productoModelo.actualizar(req.params.id, req.body);
    if (!actualizado) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al actualizar el producto' });
  }
};

export const eliminarProducto = async (req, res) => {
  try {
    const eliminado = await productoModelo.eliminar(req.params.id);
    if (!eliminado) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto desactivado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al eliminar el producto' });
  }
};