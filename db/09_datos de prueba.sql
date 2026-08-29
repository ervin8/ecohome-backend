-- Insertar Usuarios (Admin y Cliente)
INSERT INTO users (name, email, password_hash, role) 
VALUES 
  ('Admin EcoHome', 'admin@ecohome.com', 'password123!', 'admin'),
  ('Cliente Prueba', 'user@ecohome.com', 'password123!', 'client')
ON CONFLICT (email) DO NOTHING;

-- Insertar Productos de Prueba
INSERT INTO products (name, price, created_by)
VALUES 
  ('Panel Solar Eco 100W', 150.00, (SELECT id FROM users WHERE email = 'admin@ecohome.com')),
  ('Lámpara Led Recargable', 25.50, (SELECT id FROM users WHERE email = 'admin@ecohome.com'))
ON CONFLICT DO NOTHING;