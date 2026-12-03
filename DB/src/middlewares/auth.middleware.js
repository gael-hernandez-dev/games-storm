import jwt from 'jsonwebtoken';

export const verificarToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ mensaje: 'Acceso denegado: token no proporcionado' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.auth = decoded; // { id, correo, tipo, rol }
    next();
  } catch (error) {
    return res.status(401).json({ mensaje: 'Token inválido o expirado' });
  }
};

export const requerirTipo = (...tiposPermitidos) => {
  return (req, res, next) => {
    if (!req.auth || !tiposPermitidos.includes(req.auth.tipo)) {
      return res.status(403).json({ mensaje: 'No tienes permisos para esta acción' });
    }
    next();
  };
};

export const requerirRol = (...rolesPermitidos) => {
  const rolesNormalizados = rolesPermitidos.map((rol) => rol.toLocaleLowerCase());
  return (req, res, next) => {
    const rol = req.auth?.rol?.toLocaleLowerCase();
    if (!rol || !rolesNormalizados.includes(rol)) {
      return res.status(403).json({ mensaje: 'Se requiere un rol administrador' });
    }
    next();
  };
};