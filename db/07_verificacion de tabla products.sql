-- Verificar o crear la tabla de productos con la clave foránea UUID
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  created_by UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Consultar los productos insertados y verificar la relación con los usuarios
SELECT p.id, p.name, p.price, u.name AS creador, u.email
FROM products p
LEFT JOIN users u ON p.created_by = u.id;