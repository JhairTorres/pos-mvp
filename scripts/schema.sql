-- =====================================================
-- POS MVP - Schema PostgreSQL para Neon
-- Ejecutar en: Neon Dashboard > SQL Editor
-- =====================================================

-- ── TABLAS PRINCIPALES ──────────────────────────────

-- Clientes
CREATE TABLE IF NOT EXISTS clientes (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL,
    email       VARCHAR(120) UNIQUE,
    telefono    VARCHAR(20),
    direccion   VARCHAR(200),
    activo      BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Productos / Inventario
CREATE TABLE IF NOT EXISTS productos (
    id           SERIAL PRIMARY KEY,
    codigo       VARCHAR(50) UNIQUE,
    nombre       VARCHAR(150) NOT NULL,
    categoria    VARCHAR(80),
    precio_venta NUMERIC(12,2) NOT NULL,
    precio_costo NUMERIC(12,2) DEFAULT 0,
    stock        INTEGER NOT NULL DEFAULT 0,
    stock_minimo INTEGER NOT NULL DEFAULT 5,
    activo       BOOLEAN NOT NULL DEFAULT true,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ventas (encabezado)
CREATE TABLE IF NOT EXISTS ventas (
    id           SERIAL PRIMARY KEY,
    cliente_id   INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
    subtotal     NUMERIC(12,2) NOT NULL,
    iva          NUMERIC(12,2) NOT NULL DEFAULT 0,
    total        NUMERIC(12,2) NOT NULL,
    metodo_pago  VARCHAR(30) NOT NULL DEFAULT 'efectivo',
    estado       VARCHAR(20) NOT NULL DEFAULT 'completada',
    notas        TEXT,
    fecha        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Detalle de ventas (ítems)
CREATE TABLE IF NOT EXISTS detalle_ventas (
    id               SERIAL PRIMARY KEY,
    venta_id         INTEGER NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
    producto_id      INTEGER NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
    cantidad         INTEGER NOT NULL,
    precio_unitario  NUMERIC(12,2) NOT NULL,
    subtotal         NUMERIC(12,2) NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── ÍNDICES ─────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_ventas_fecha        ON ventas(fecha);
CREATE INDEX IF NOT EXISTS idx_ventas_cliente      ON ventas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_ventas_estado       ON ventas(estado);
CREATE INDEX IF NOT EXISTS idx_detalle_venta_id    ON detalle_ventas(venta_id);
CREATE INDEX IF NOT EXISTS idx_detalle_producto_id ON detalle_ventas(producto_id);
CREATE INDEX IF NOT EXISTS idx_productos_activo    ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria);
CREATE INDEX IF NOT EXISTS idx_clientes_activo     ON clientes(activo);

-- ── FUNCIÓN PARA ACTUALIZAR updated_at ──────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_clientes_updated_at
    BEFORE UPDATE ON clientes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER trg_productos_updated_at
    BEFORE UPDATE ON productos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
