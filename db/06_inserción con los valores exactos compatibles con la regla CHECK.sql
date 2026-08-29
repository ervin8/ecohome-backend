INSERT INTO users (name, email, password_hash, role) 
VALUES 
  ('Admin EcoHome', 'admin@ecohome.com', 'password123!', 'admin'),
  ('Cliente Prueba', 'user@ecohome.com', 'password123!', 'client')
ON CONFLICT (email) DO UPDATE 
SET role = EXCLUDED.role, password_hash = EXCLUDED.password_hash;