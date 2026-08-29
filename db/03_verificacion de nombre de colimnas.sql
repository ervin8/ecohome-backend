INSERT INTO users (name, email, password_hash) 
VALUES 
  ('Administrador', 'admin@ecohome.com', '$2b$10$YourHashedPasswordHere'),
  ('Cliente Prueba', 'user@ecohome.com', '$2b$10$YourHashedPasswordHere')
ON CONFLICT (email) DO NOTHING;