-- =============================================================================
-- SCRIPT DE MIGRACIÓN CORREGIDO 
-- Proyecto: EcoHome Store
-- =============================================================================

-- 1. Si la columna created_by se alcanzó a crear como integer, la eliminamos primero para redefinirla
ALTER TABLE products DROP COLUMN IF EXISTS created_by;

-- 2. Agregar la columna created_by como tipo UUID con su relación de llave foránea
ALTER TABLE products 
ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;

-- 3. Consulta de verificación para comprobar la estructura y la relación
SELECT 
    p.id AS product_id, 
    p.name AS product_name, 
    p.price, 
    p.created_by, 
    u.name AS creator_username
FROM products p
LEFT JOIN users u ON p.created_by = u.id;