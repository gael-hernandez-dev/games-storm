import { db } from './src/config/conexion_db.js';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import productosRoutes from './src/routes/productos.routes.js';
import authRoutes from './src/routes/auth.routes.js';
import catalogosRoutes from './src/routes/catalogos.routes.js';
import usuariosRoutes from './src/routes/usuarios.routes.js';
import clientesRoutes from './src/routes/clientes.routes.js'

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Rutas
app.use('/api/productos', productosRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/catalogos', catalogosRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/clientes', clientesRoutes);

app.listen(PORT, async () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  try {
    await db.query('SELECT 1');
    console.log('Base de datos conectada');
  } catch (error) {
    console.error('Error al conectar la base de datos:', error.message);
  }
});
