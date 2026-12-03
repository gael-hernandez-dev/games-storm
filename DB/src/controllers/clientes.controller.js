import { clienteModelo } from '../models/clientes.model.js';

export const obtenerClientes = async (req, res) => {
  try {
    const clientes = await clienteModelo.obtenerTodos();
    res.json(clientes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener clientes' });
  }
};

export const obtenerClientePorId = async (req, res) => {
  try {
    const cliente = await clienteModelo.obtenerPorId(req.params.id);
    if (!cliente) return res.status(404).json({ mensaje: 'Cliente no encontrado' });
    res.json(cliente);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener cliente' });
  }
};

export const obtenerMiPerfil = async (req, res) => {
  try {
    const cliente = await clienteModelo.obtenerPorId(req.auth.id);
    if (!cliente) return res.status(404).json({ mensaje: 'Cliente no encontrado' });
    res.json(cliente);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener el perfil' });
  }
};

export const actualizarMiPerfil = async (req, res) => {
  try {
    const actualizado = await clienteModelo.actualizar(req.auth.id, req.body);
    if (!actualizado) return res.status(404).json({ mensaje: 'Cliente no encontrado' });
    res.json({ mensaje: 'Perfil actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al actualizar perfil' });
  }
};