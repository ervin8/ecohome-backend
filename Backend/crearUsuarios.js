// backend/crearUsuarios.js
const db = require('./db');
const bcrypt = require('bcryptjs');

async function crearUsuarios() {
  try {
    console.log('⏳ Generando hash de contraseña con bcryptjs...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123456', salt);

    console.log('🧹 Limpiando registros antiguos...');
    await db.query(`
      DELETE FROM users 
      WHERE email IN ('admin@ecohome.com', 'cliente@ecohome.com')
    `);

    console.log('👤 Insertando Administrador...');
    await db.query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
    `, ['Administrador EcoHome', 'admin@ecohome.com', passwordHash, 'admin']);

    console.log('👤 Insertando Cliente...');
    await db.query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
    `, ['Cliente Prueba', 'cliente@ecohome.com', passwordHash, 'client']);

    console.log('🎉 ¡USUARIOS CREADOS CON ÉXITO Y HASHES 100% COMPATIBLES!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al crear usuarios:', error);
    process.exit(1);
  }
}

crearUsuarios();