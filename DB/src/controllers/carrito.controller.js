import { carritoModelo } from '../models/carrito.model.js';

export const obtenerCarrito = async (req, res) => {
  try {
    const carrito = await carritoModelo.obtenerDetalle(req.auth.id);
    res.json(carrito);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener el carrito' });
  }
};

export const agregarAlCarrito = async (req, res) => {
  try {
    const { producto_id, cantidad = 1 } = req.body;
    if (!producto_id || cantidad <= 0) {
      return res.status(400).json({ mensaje: 'Producto y cantidad válida son obligatorios' });
    }
    const carrito = await carritoModelo.agregarProducto(req.auth.id, producto_id, cantidad);
    res.status(201).json(carrito);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al agregar producto al carrito' });
  }
};

export const actualizarItemCarrito = async (req, res) => {
  try {
    const { cantidad } = req.body;
    const actualizado = await carritoModelo.actualizarCantidad(
      req.auth.id,
      req.params.productoId,
      Number(cantidad)
    );
    if (!actualizado) {
      return res.status(404).json({ mensaje: 'Producto no encontrado en el carrito' });
    }
    const carrito = await carritoModelo.obtenerDetalle(req.auth.id);
    res.json(carrito);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al actualizar el carrito' });
  }
};

export const eliminarItemCarrito = async (req, res) => {
  try {
    const eliminado = await carritoModelo.eliminarProducto(req.auth.id, req.params.productoId);
    if (!eliminado) {
      return res.status(404).json({ mensaje: 'Producto no encontrado en el carrito' });
    }
    res.json({ mensaje: 'Producto eliminado del carrito' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al eliminar producto del carrito' });
  }
};

export const vaciarCarrito = async (req, res) => {
  try {
    await carritoModelo.vaciar(req.auth.id);
    res.json({ mensaje: 'Carrito vaciado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al vaciar el carrito' });
  }
};