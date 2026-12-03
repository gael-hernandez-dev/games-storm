import { direccionModelo } from '../models/direcciones.model.js';

export const obtenerMisDirecciones = async (req, res) => {
  try {
    const direcciones = await direccionModelo.obtenerPorCliente(req.auth.id);
    res.json(direcciones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener direcciones' });
  }
};

export const crearDireccion = async (req, res) => {
  try {
    const { codigo_postal, estado, ciudad, colonia, calle, numero_exterior } = req.body;
    if (!codigo_postal || !estado || !ciudad || !colonia || !calle || !numero_exterior) {
      return res.status(400).json({ mensaje: 'Faltan campos obligatorios de la direccion' });
    }

    const id_direccion = await direccionModelo.crear(req.auth.id, req.body);
    res.status(201).json({ mensaje: 'Direccion guardada', id_direccion });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al guardar la direccion' });
  }
};

export const actualizarDireccion = async (req, res) => {
  try {
    const { codigo_postal, estado, ciudad, colonia, calle, numero_exterior } = req.body;
    if (!codigo_postal || !estado || !ciudad || !colonia || !calle || !numero_exterior) {
      return res.status(400).json({ mensaje: 'Faltan campos obligatorios de la direccion' });
    }

    const actualizada = await direccionModelo.actualizarDeCliente(
      req.params.id,
      req.auth.id,
      req.body
    );
    if (!actualizada) {
      return res.status(404).json({ mensaje: 'Direccion no encontrada' });
    }
    res.json({ mensaje: 'Direccion actualizada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al actualizar la direccion' });
  }
};

export const eliminarDireccion = async (req, res) => {
  try {
    const eliminada = await direccionModelo.eliminarDeCliente(req.params.id, req.auth.id);
    if (!eliminada) {
      return res.status(404).json({ mensaje: 'Direccion no encontrada' });
    }
    res.json({ mensaje: 'Direccion eliminada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al eliminar la direccion' });
  }
};