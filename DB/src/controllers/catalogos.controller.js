import {
  categoriaModel,
  rolModel,
  metodoPagoModel,
  cajaModel,
} from "../models/catalogos.model.js";

// --- Categorías ---
export const obtenerCategorias = async (req, res) => {
  try {
    const categorias = await categoriaModel.obtenerTodos();
    res.json(categorias);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener categorías" });
  }
};

export const crearCategoria = async (req, res) => {
  try {
    const { categoria } = req.body;
    const id_categoria = await categoriaModel.crear(categoria);
    res.status(201).json({ id_categoria, categoria });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al crear categoría" });
  }
};

export const actualizarCategoria = async (req, res) => {
  try {
    const actualizado = await categoriaModel.actualizar(
      req.params.id,
      req.body.categoria,
    );
    if (!actualizado) {
      return res.status(404).json({ mensaje: "Categoría no encontrada" });
    }
    res.json({ mensaje: "Categoría actualizada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al actualizar categoría" });
  }
};

export const eliminarCategoria = async (req, res) => {
  try {
    const eliminado = await categoriaModel.eliminar(req.params.id);
    if (!eliminado) {
      return res.status(404).json({ mensaje: "Categoría no encontrada" });
    }
    res.json({ mensaje: "Categoría eliminada correctamente" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({
        mensaje: "No se puede eliminar (puede tener productos asociados)",
      });
  }
};

// --- Roles ---
export const obtenerRoles = async (req, res) => {
  try {
    const roles = await rolModel.obtenerTodos();
    res.json(roles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener roles" });
  }
};

export const crearRol = async (req, res) => {
  try {
    const { rol } = req.body;
    const id_rol = await rolModel.crear(rol);
    res.status(201).json({ id_rol, rol });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al crear rol" });
  }
};

// --- Métodos de pago ---
export const obtenerMetodosPago = async (req, res) => {
  try {
    const metodos = await metodoPagoModel.obtenerTodos();
    res.json(metodos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener métodos de pago" });
  }
};

// --- Cajas ---
export const obtenerCajas = async (req, res) => {
  try {
    const cajas = await cajaModel.obtenerTodos();
    res.json(cajas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener cajas" });
  }
};
