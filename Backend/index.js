const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const app = express();
const server = http.createServer(app);

// Configuración del puerto y clave secreta
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'secreto_ecohome_jwt_2026';

// Configuración de la base de datos PostgreSQL
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ecohome_db',
  password: process.env.DB_PASSWORD || 'postgres',
  port: process.env.DB_PORT || 5432,
});

// Middlewares globales
app.use(cors());
app.use(express.json());

// Configuración de Socket.IO con soporte CORS
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Almacenamiento temporal de mensajes en memoria (o consultar desde DB si existe la tabla)
let chatMessages = [];

// Middleware de Autenticación de Token JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de acceso no proporcionado' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Token inválido o expirado' });
    }
    req.user = user;
    next();
  });
};

// =================================================================
// RUTAS DE AUTENTICACIÓN
// =================================================================

// 1. Inicio de Sesión (Login)
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Credenciales inválidas' });
    }

    const user = userResult.rows[0];

    // Verificación de la contraseña (soporta bcrypt o texto plano para pruebas iniciales)
    let validPassword = false;
    if (user.password_hash.startsWith('$2b$') || user.password_hash.startsWith('$2a$')) {
      validPassword = await bcrypt.compare(password, user.password_hash);
    } else {
      validPassword = (password === user.password_hash);
    }

    if (!validPassword) {
      return res.status(400).json({ success: false, message: 'Credenciales inválidas' });
    }

    // Generar Token JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      success: true,
      token,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor al autenticar' });
  }
});

// =================================================================
// RUTAS DE PRODUCTOS Y ESTADÍSTICAS
// =================================================================

// 2. Obtener Lista de Productos con el Creador (JOIN)
app.get('/products', async (req, res) => {
  try {
    const query = `
      SELECT p.id, p.name, p.price, u.name AS creator_username 
      FROM products p 
      LEFT JOIN users u ON p.created_by = u.id 
      ORDER BY p.id DESC
    `;
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error al obtener productos:', err);
    res.status(500).json({ success: false, message: 'Error al consultar productos' });
  }
});

// 3. Crear Producto Vinculado al Usuario Autenticado (created_by)
app.post('/products', authenticateToken, async (req, res) => {
  const { name, price } = req.body;
  const userId = req.user.id; // UUID extraído del JWT por authenticateToken

  try {
    // Inserción en la columna 'created_by'
    const query = `
      INSERT INTO products (name, price, created_by) 
      VALUES ($1, $2, $3) 
      RETURNING id, name, price, created_by
    `;
    const result = await pool.query(query, [name, price, userId]);

    res.status(201).json({ 
      success: true, 
      data: result.rows[0] 
    });
  } catch (err) {
    console.error('Error al guardar producto en PostgreSQL:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error al registrar el producto en la base de datos' 
    });
  }
});

// 4. Obtener Métricas del Usuario
app.get('/users/me/stats', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const query = 'SELECT COUNT(*) FROM products WHERE created_by = $1';
    const result = await pool.query(query, [userId]);
    const totalProducts = parseInt(result.rows[0].count, 10);

    res.json({ success: true, total_products: totalProducts });
  } catch (err) {
    console.error('Error al obtener estadísticas:', err);
    res.status(500).json({ success: false, message: 'Error al calcular estadísticas del usuario' });
  }
});

// =================================================================
// WEBSOCKETS (CHAT EN TIEMPO REAL CON SOCKET.IO)
// =================================================================

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Autenticación de socket fallida'));

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return next(new Error('Token inválido'));
    socket.user = decoded;
    next();
  });
});

io.on('connection', (socket) => {
  console.log(`Usuario conectado al chat: ${socket.user.name} (${socket.id})`);

  // Enviar historial inicial de mensajes
  socket.emit('initial-messages', chatMessages);

  // Escuchar nuevos mensajes
  socket.on('new-message', (data) => {
    const msgObj = {
      id: Date.now(),
      username: socket.user.name,
      text: data.text,
      timestamp: new Date()
    };
    chatMessages.push(msgObj);
    io.emit('new-message', msgObj);
  });

  socket.on('disconnect', () => {
    console.log(`Usuario desconectado: ${socket.id}`);
  });
});

// Arrancar el Servidor
server.listen(PORT, () => {
  console.log(` Servidor corriendo en http://localhost:${PORT}`);
});