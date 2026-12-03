import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { usuarioModelo } from '../models/usuarios.model.js';
import { clienteModelo } from '../models/clientes.model.js';

const generarToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
};

// CLIENTES (Tienda Web)

export const registrarCliente = async (req, res) => {
  try {
    const { nombre, apellidos, correo, password } = req.body;

    const existe = await clienteModelo.obtenerPorCorreo(correo);
    if (existe) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    const contra_hash = await bcrypt.hash(password, 10);
    const id_cliente = await clienteModelo.crear({
      nombre,
      apellidos,
      correo,
      contra_hash,
    });

    const token = generarToken({ id: id_cliente, correo, tipo: 'CLIENTE' });

    res.status(201).json({
      mensaje: 'Cliente registrado correctamente',
      token,
      cliente: { id_cliente, nombre, apellidos, correo },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al registrar cliente' });
  }
};

export const loginCliente = async (req, res) => {
  try {
    const { correo, password } = req.body;

    const cliente = await clienteModelo.obtenerPorCorreo(correo);
    if (!cliente) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas' });
    }

    const passwordValida = await bcrypt.compare(password, cliente.contra_hash);
    if (!passwordValida) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas' });
    }

    const token = generarToken({
      id: cliente.id_cliente,
      correo: cliente.correo,
      tipo: 'CLIENTE',
    });

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      token,
      cliente: {
        id_cliente: cliente.id_cliente,
        nombre: cliente.nombre,
        apellidos: cliente.apellidos,
        correo: cliente.correo,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al iniciar sesión' });
  }
};

// USUARIOS (Personal / PDV)

export const registrarUsuario = async (req, res) => {
  try {
    const { nombre, apellidos, correo, password, rol_id } = req.body;

    const existe = await usuarioModelo.obtenerPorCorreo(correo);
    if (existe) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    const contra_hash = await bcrypt.hash(password, 10);
    const id_usuario = await usuarioModelo.crear({
      nombre,
      apellidos,
      correo,
      contra_hash,
      rol_id,
    });

    res.status(201).json({
      mensaje: 'Usuario creado correctamente',
      usuario: { id_usuario, nombre, apellidos, correo, rol_id },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al registrar usuario' });
  }
};

export const loginUsuario = async (req, res) => {
  try {
    const { correo, password } = req.body;

    const usuario = await usuarioModelo.obtenerPorCorreo(correo);
    if (!usuario) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas' });
    }

    const passwordValida = await bcrypt.compare(password, usuario.contra_hash);
    if (!passwordValida) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas' });
    }

    const token = generarToken({
      id: usuario.id_usuario,
      correo: usuario.correo,
      tipo: 'USUARIO',
      rol: usuario.rol,
    });

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellidos: usuario.apellidos,
        correo: usuario.correo,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error al iniciar sesión' });
  }
};

export const obtenerPerfil = (req, res) => {
  res.json({ sesion: req.auth });
};