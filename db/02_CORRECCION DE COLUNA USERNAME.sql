-- 1. Eliminar usuario de prueba previo
DELETE FROM users WHERE email = 'admin@ecohome.com';

-- 2. Insertar el usuario Admin en la tabla users
INSERT INTO users (id, name, email, password_hash) 
VALUES (
  uuid_generate_v4(), 
  'Admin EcoHome', 
  'admin@ecohome.com', 
  'password123!'
);

-- 3. Insertar los mensajes incluyendo el valor obligatorio en la columna 'username'
INSERT INTO messages (user_id, username, text, created_at) 
VALUES 
(
  (SELECT id FROM users WHERE email = 'admin@ecohome.com' LIMIT 1),
  'Admin EcoHome',
  'Hola, bienvenidos al soporte de EcoHome Store', 
  NOW() - INTERVAL '10 minutes'
),
(
  (SELECT id FROM users WHERE email = 'admin@ecohome.com' LIMIT 1),
  'Admin EcoHome',
  '¿En qué podemos ayudarte el día de hoy?', 
  NOW() - INTERVAL '5 minutes'
);