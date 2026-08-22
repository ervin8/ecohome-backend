require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ecohome',
  password: String(process.env.DB_PASSWORD || ''), // Se asegura de pasar siempre un string
  port: process.env.DB_PORT || 5432,
});

pool.on('connect', () => {
  console.log('✅ Base de datos PostgreSQL conectada correctamente');
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};