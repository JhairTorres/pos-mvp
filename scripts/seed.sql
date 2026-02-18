-- =====================================================
-- POS MVP - Datos de Ejemplo (Seed)
-- Ejecutar DESPUÉS de schema.sql
-- =====================================================

-- ── CLIENTES ────────────────────────────────────────

INSERT INTO clientes (nombre, email, telefono, direccion) VALUES
    ('María García López',     'maria.garcia@email.com',    '300-123-4567', 'Calle 45 #12-34, Bogotá'),
    ('Carlos Rodríguez Peña',  'carlos.rodriguez@email.com','315-987-6543', 'Carrera 7 #89-12, Medellín'),
    ('Ana Martínez Torres',    'ana.martinez@email.com',    '320-456-7890', 'Av. Bolívar #55-67, Cali'),
    ('Luis Hernández Silva',   'luis.hernandez@email.com',  '310-234-5678', 'Calle 100 #15-20, Bogotá'),
    ('Sofía Castro Reyes',     'sofia.castro@email.com',    '318-765-4321', 'Carrera 25 #40-10, Barranquilla'),
    ('Miguel Vargas Mora',     'miguel.vargas@email.com',   '316-111-2222', 'Calle 72 #8-45, Bogotá'),
    ('Laura Jiménez Ruiz',     'laura.jimenez@email.com',   '312-333-4444', 'Av. 80 #33-21, Medellín'),
    ('Pedro Ramírez Gómez',    'pedro.ramirez@email.com',   '317-555-6666', 'Calle 15 #22-30, Cali'),
    ('Isabel Moreno Díaz',     'isabel.moreno@email.com',   '311-777-8888', 'Carrera 50 #11-05, Bogotá'),
    ('Andrés López Soto',      'andres.lopez@email.com',    '319-999-0000', 'Calle 30 #60-70, Bucaramanga')
ON CONFLICT DO NOTHING;

-- ── PRODUCTOS ────────────────────────────────────────

INSERT INTO productos (codigo, nombre, categoria, precio_venta, precio_costo, stock, stock_minimo) VALUES
    -- Electrónicos
    ('ELEC-001', 'Audífonos Bluetooth TWS',           'Electrónicos', 89900,  45000, 25, 5),
    ('ELEC-002', 'Cable USB-C 2m',                   'Electrónicos', 15900,   6000, 80, 10),
    ('ELEC-003', 'Cargador Rápido 20W',              'Electrónicos', 45900,  22000, 30, 5),
    ('ELEC-004', 'Power Bank 10000mAh',              'Electrónicos', 79900,  38000, 18, 5),
    ('ELEC-005', 'Soporte para Celular Auto',        'Electrónicos', 22900,   9000, 40, 8),
    -- Papelería
    ('PAP-001',  'Cuaderno universitario 100 hojas', 'Papelería',     8900,   3500, 120, 20),
    ('PAP-002',  'Set marcadores x12',               'Papelería',    14900,   6000,  60, 10),
    ('PAP-003',  'Lapiceros x10 azul',               'Papelería',     6900,   2800,  95, 15),
    ('PAP-004',  'Agenda ejecutiva 2025',            'Papelería',    35900,  14000,  22,  5),
    ('PAP-005',  'Resma papel carta 500 hojas',      'Papelería',    19900,   9000,  45, 10),
    -- Hogar
    ('HOG-001',  'Termo acero inoxidable 500ml',     'Hogar',        42900,  18000,  35,  8),
    ('HOG-002',  'Set 4 tazas café',                 'Hogar',        28900,  12000,  20,  5),
    ('HOG-003',  'Vela aromática lavanda',           'Hogar',        18900,   7000,  50, 10),
    ('HOG-004',  'Dispensador jabón automático',     'Hogar',        65900,  28000,  15,  5),
    ('HOG-005',  'Cojín decorativo 45x45',           'Hogar',        39900,  16000,  28,  6),
    -- Alimentos
    ('ALI-001',  'Café molido premium 250g',         'Alimentos',    24900,  10000,  60, 12),
    ('ALI-002',  'Té verde x20 sobres',              'Alimentos',    12900,   5000,  75, 15),
    ('ALI-003',  'Snack nueces mixtas 150g',         'Alimentos',    18900,   8000,  45, 10),
    ('ALI-004',  'Chocolate oscuro 70% 100g',        'Alimentos',     9900,   4000,  90, 15),
    ('ALI-005',  'Granola avena y frutas 500g',      'Alimentos',    22900,   9500,  40, 10)
ON CONFLICT (codigo) DO NOTHING;

-- ── VENTAS DE EJEMPLO (últimos 14 días) ─────────────

-- Venta 1 (hace 13 días - cliente 1)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (1, 168907.56, 32092.44, 201000.00, 'tarjeta', 'completada', NOW() - INTERVAL '13 days');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 89900, 179800 FROM productos WHERE codigo='ELEC-001';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 15900, 15900 FROM productos WHERE codigo='ELEC-002';

-- Venta 2 (hace 10 días - cliente 2)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (2, 47899.16, 9100.84, 57000.00, 'efectivo', 'completada', NOW() - INTERVAL '10 days');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 3, 8900, 26700 FROM productos WHERE codigo='PAP-001';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 6900, 13800 FROM productos WHERE codigo='PAP-003';

-- Venta 3 (hace 7 días - cliente 3)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (3, 100756.30, 19143.70, 119900.00, 'transferencia', 'completada', NOW() - INTERVAL '7 days');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 79900, 79900 FROM productos WHERE codigo='ELEC-004';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 42900, 42900 FROM productos WHERE codigo='HOG-001';

-- Venta 4 (hace 5 días - cliente 4)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (4, 67983.19, 12916.81, 80900.00, 'tarjeta', 'completada', NOW() - INTERVAL '5 days');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 18900, 37800 FROM productos WHERE codigo='ALI-003';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 35900, 35900 FROM productos WHERE codigo='PAP-004';

-- Venta 5 (hace 3 días - cliente 5)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (5, 134369.75, 25540.25, 159910.00, 'efectivo', 'completada', NOW() - INTERVAL '3 days');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 65900, 65900 FROM productos WHERE codigo='HOG-004';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 28900, 57800 FROM productos WHERE codigo='HOG-002';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 24900, 24900 FROM productos WHERE codigo='ALI-001';

-- Venta 6 (hace 2 días - cliente 6)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (6, 55546.22, 10553.78, 66100.00, 'tarjeta', 'completada', NOW() - INTERVAL '2 days');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 3, 9900, 29700 FROM productos WHERE codigo='ALI-004';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 12900, 25800 FROM productos WHERE codigo='ALI-002';

-- Venta 7 (ayer - cliente 7)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (7, 117647.06, 22352.94, 140000.00, 'efectivo', 'completada', NOW() - INTERVAL '1 day');

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 79900, 79900 FROM productos WHERE codigo='ELEC-004';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 22900, 45800 FROM productos WHERE codigo='ELEC-005';

-- Venta 8 (hoy - cliente 8)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (8, 84033.61, 15966.39, 100000.00, 'tarjeta', 'completada', NOW());

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 45900, 45900 FROM productos WHERE codigo='ELEC-003';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 1, 39900, 39900 FROM productos WHERE codigo='HOG-005';

-- Venta 9 (hoy - cliente ocasional)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (NULL, 42016.81, 7983.19, 50000.00, 'efectivo', 'completada', NOW());

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 8900, 17800 FROM productos WHERE codigo='PAP-001';
INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 3, 6900, 20700 FROM productos WHERE codigo='PAP-003';

-- Venta 10 (hoy - cliente 9)
INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado, fecha) VALUES
    (9, 158823.53, 30176.47, 189000.00, 'transferencia', 'completada', NOW());

INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
SELECT currval('ventas_id_seq'), id, 2, 89900, 179800 FROM productos WHERE codigo='ELEC-001';

-- ── ACTUALIZAR STOCK POST-SEED ────────────────────────
-- (Descontar el stock de los productos vendidos en el seed)
UPDATE productos SET stock = stock - 2 WHERE codigo = 'ELEC-001';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'ELEC-002';
UPDATE productos SET stock = stock - 3 WHERE codigo = 'PAP-001';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'PAP-003';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'ELEC-004';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'HOG-001';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'ALI-003';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'PAP-004';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'HOG-004';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'HOG-002';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'ALI-001';
UPDATE productos SET stock = stock - 3 WHERE codigo = 'ALI-004';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'ALI-002';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'ELEC-005';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'ELEC-003';
UPDATE productos SET stock = stock - 1 WHERE codigo = 'HOG-005';
UPDATE productos SET stock = stock - 2 WHERE codigo = 'ELEC-001';
