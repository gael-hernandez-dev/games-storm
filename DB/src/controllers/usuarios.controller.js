import bcrypt from 'bcryptjs';
import { usuarioModelo } from '../models/usuarios.model.js';

export const crearUsuario = async (req, res) => {
  try {
    const { nombre, apellidos, correo, password, rol_id } = req.body;
    if (
      typeof nombre !== 'string' ||
      !nombre.trim() ||
      typeof apellidos !== 'string' ||
      !apellidos.trim() ||
      typeof correo !== 'string' ||
      !correo.trim() ||
      typeof password !== 'string' ||
      !password ||
      !Number.isInteger(Number(rol_id)) ||
      Number(rol_id) < 1
    ) {
      return res.status(400).json({ mensaje: 'Completa los datos obligatorios del usuario' });
    }

    const correoNormalizado = correo.trim().toLowerCase();
    const existe = await usuarioModelo.obtenerPorCorreo(correoNormalizado);
    if (existe) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    const contra_hash = await bcrypt.hash(password, 10);
    const id_usuario = await usuarioModelo.crear({
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      correo: correoNormalizado,
      contra_hash,
      rol_id: Number(rol_id),
    });

    res.status(201).json({
      mensaje: 'Usuario creado correctamente',
      usuario: {
        id_usuario,
        nombre: nombre.trim(),
        apellidos: apellidos.trim(),
        correo: correoNormalizado,
        rol_id: Number(rol_id),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al crear el usuario' });
  }
};

export const obtenerUsuarios = async (req, res) => {
  try {
    const usuarios = await usuarioModelo.obtenerTodos();
    res.json(usuarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener usuarios' });
  }
};

export const obtenerUsuarioPorId = async (req, res) => {
  try {
    const usuario = await usuarioModelo.obtenerPorId(req.params.id);
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    res.json(usuario);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al obtener usuario' });
  }
};

export const actualizarUsuario = async (req, res) => {
  try {
    const actualizado = await usuarioModelo.actualizar(req.params.id, req.body);
    if (!actualizado) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    res.json({ mensaje: 'Usuario actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al actualizar usuario' });
  }
};

export const eliminarUsuario = async (req, res) => {
  try {
    const eliminado = await usuarioModelo.eliminar(req.params.id);
    if (!eliminado) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    res.json({ mensaje: 'Usuario eliminado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al eliminar usuario' });
  }
};