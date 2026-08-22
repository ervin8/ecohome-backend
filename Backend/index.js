const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

// Middlewares globales
app.use(express.json());
app.use(cors()); // Permitir peticiones desde el frontend en React y móvil en Flutter

// Creación del servidor HTTP y Socket.IO
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Permite conexiones desde cualquier cliente
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'secreto_super_seguro_ecohome_2026';

// ==========================================
// 1. RUTAS DE AUTENTICACIÓN (/auth)
// ==========================================

// Endpoint: Registro de Usuario (Signup)
app.post('/auth/signup', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Todos los campos son obligatorios' });
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await db.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
      [name, email, passwordHash, role || 'client']
    );

    res.status(201).json({ success: true, user: newUser.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: 'Error al registrar usuario (email duplicado)' });
  }
});

// Endpoint: Inicio de Sesión (Login)
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
    }

    const user = userResult.rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
    }

    // Incluimos name e id en el payload del JWT
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name }, 
      JWT_SECRET, 
      { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
    );

    res.status(200).json({ success: true, token, role: user.role, name: user.name, id: user.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

// ==========================================
// 2. MIDDLEWARES DE SEGURIDAD HTTP
// ==========================================

// Validar Token JWT en endpoints HTTP
const authJWT = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) {
    return res.status(401).json({ success: false, message: 'Acceso denegado. No se proporcionó token.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Token inválido o expirado' });
  }
};

// Validar Rol Admin
const authorizeRoleAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Acceso denegado. Requiere permisos de Admin.' });
  }
  next();
};

// ==========================================
// 3. RUTAS DE USUARIO Y ESTADÍSTICAS (/users)
// ==========================================

// GET /users/me/stats -> Obtener contador de productos creados por el usuario
app.get('/users/me/stats', authJWT, async (req, res) => {
  try {
    const userId = req.user.id;

    const countQuery = `
      SELECT COUNT(*)::int AS total_products 
      FROM products 
      WHERE created_by = $1;
    `;
    
    const result = await db.query(countQuery, [userId]);
    const totalProducts = result.rows[0].total_products;

    res.status(200).json({
      success: true,
      userId: userId,
      name: req.user.name,
      total_products: totalProducts
    });
  } catch (error) {
    console.error('Error al obtener estadísticas del usuario:', error);
    res.status(500).json({ success: false, message: 'Error al obtener métricas del usuario' });
  }
});

// ==========================================
// 4. RUTAS CRUD DE PRODUCTOS (/products)
// ==========================================

// GET /products -> Obtener productos incluyendo información del usuario creador
app.get('/products', async (req, res) => {
  try {
    const queryText = `
      SELECT 
        p.id, 
        p.name, 
        p.price, 
        p.is_available, 
        p.created_by,
        p.created_at,
        p.updated_at,
        COALESCE(u.name, 'Anónimo') AS creator_username
      FROM products p
      LEFT JOIN users u ON p.created_by = u.id
      ORDER BY p.created_at DESC;
    `;
    const result = await db.query(queryText);
    res.status(200).json({ success: true, count: result.rows.length, data: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error al obtener productos' });
  }
});

// GET /products/:id -> Obtener un producto con los datos de su creador
app.get('/products/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const queryText = `
      SELECT 
        p.id, 
        p.name, 
        p.price, 
        p.is_available, 
        p.created_by,
        p.created_at,
        p.updated_at,
        COALESCE(u.name, 'Anónimo') AS creator_username
      FROM products p
      LEFT JOIN users u ON p.created_by = u.id
      WHERE p.id = $1;
    `;
    const result = await db.query(queryText, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Producto no encontrado' });
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Formato de ID inválido' });
  }
});

// POST /products (Protegida Admin) -> Guarda el usuario creador extraído del JWT
app.post('/products', authJWT, authorizeRoleAdmin, async (req, res) => {
  const { name, price, is_available } = req.body;
  const createdBy = req.user.id; // Extraído directamente del token JWT

  if (!name || price === undefined || Number(price) <= 0) {
    return res.status(400).json({ 
      success: false, 
      message: 'El nombre es obligatorio y el precio debe ser un número mayor a 0' 
    });
  }

  try {
    const newProduct = await db.query(
      'INSERT INTO products (name, price, is_available, created_by) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, price, is_available ?? true, createdBy]
    );

    res.status(201).json({ success: true, message: 'Producto creado exitosamente', data: newProduct.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error al guardar producto' });
  }
});

// PUT /products/:id (Protegida Admin)
app.put('/products/:id', authJWT, authorizeRoleAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, price, is_available } = req.body;

  if (!name || price === undefined || Number(price) <= 0) {
    return res.status(400).json({ 
      success: false, 
      message: 'Nombre válido y precio mayor a 0 son obligatorios' 
    });
  }

  try {
    const updatedProduct = await db.query(
      'UPDATE products SET name = $1, price = $2, is_available = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4 RETURNING *',
      [name, price, is_available, id]
    );

    if (updatedProduct.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Producto a actualizar no existe' });
    }

    res.status(200).json({ success: true, message: 'Producto actualizado exitosamente', data: updatedProduct.rows[0] });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Error o ID inválido al actualizar' });
  }
});

// DELETE /products/:id (Protegida Admin)
app.delete('/products/:id', authJWT, authorizeRoleAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    const deletedProduct = await db.query('DELETE FROM products WHERE id = $1 RETURNING *', [id]);

    if (deletedProduct.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Producto a eliminar no encontrado' });
    }

    res.status(200).json({ success: true, message: 'Producto eliminado correctamente' });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Error o ID inválido al eliminar' });
  }
});

// ==========================================
// 5. WEBSOCKETS CON SOCKET.IO Y JWT
// ==========================================

// Middleware de autenticación para WebSockets (Handshake)
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error('Autenticación fallida: Token no proporcionado'));
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    socket.user = verified; // Guardamos { id, role, name }
    next();
  } catch (error) {
    return next(new Error('Autenticación fallida: Token inválido o expirado'));
  }
});

// Gestión de conexiones Socket.IO
io.on('connection', async (socket) => {
  const username = socket.user.name || socket.user.email || 'Usuario';
  console.log(`🟢 Usuario conectado al chat: ${username} (Socket ID: ${socket.id})`);

  // 1. Enviar los últimos 10 mensajes al conectarse
  try {
    const historyQuery = `
      SELECT id, user_id, username, text, created_at 
      FROM messages 
      ORDER BY created_at DESC 
      LIMIT 10
    `;
    const result = await db.query(historyQuery);
    const last10Messages = result.rows.reverse(); // Orden cronológico
    socket.emit('initial-messages', last10Messages);
  } catch (error) {
    console.error('Error al cargar historial de mensajes:', error);
  }

  // 2. Escuchar nuevos mensajes enviados desde el frontend
  socket.on('new-message', async (data) => {
    try {
      const text = data.text;
      const userId = socket.user.id;

      // Persistencia en la tabla messages
      const insertQuery = `
        INSERT INTO messages (user_id, username, text) 
        VALUES ($1, $2, $3) 
        RETURNING id, user_id, username, text, created_at
      `;
      const savedResult = await db.query(insertQuery, [userId, username, text]);
      const savedMessage = savedResult.rows[0];

      // Broadcast a todos los usuarios conectados
      io.emit('new-message', savedMessage);
    } catch (error) {
      console.error('Error al guardar o transmitir el mensaje:', error);
    }
  });

  // 3. Desconexión del usuario
  socket.on('disconnect', () => {
    console.log(`🔴 Usuario desconectado: ${username}`);
  });
});

// ==========================================
// 6. INICIALIZACIÓN DEL SERVIDOR
// ==========================================
server.listen(PORT, () => {
  console.log(`🔥 Servidor corriendo en http://localhost:${PORT}`);
});