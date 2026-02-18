// =====================================================
// POS MVP - Backend API (Node.js / Express)
// Compatible con Vercel (serverless functions)
// Conexión a Neon PostgreSQL
// =====================================================

const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// ── CONEXIÓN A NEON POSTGRESQL ──────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Helper para queries
async function query(sql, params = []) {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result;
  } finally {
    client.release();
  }
}

// ── MIDDLEWARE CORS ─────────────────────────────────
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// ── HEALTH CHECK ────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', timestamp: new Date() });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

// ══════════════════════════════════════════════════
// ESTADÍSTICAS / DASHBOARD
// ══════════════════════════════════════════════════

// GET /api/stats - Estadísticas generales para el dashboard
app.get('/api/stats', async (req, res) => {
  try {
    const hoy = new Date().toISOString().split('T')[0];
    const mesActual = hoy.substring(0, 7);

    const [ventasHoy, ventasMes, clientes, productos, bajoStock] = await Promise.all([
      query(`SELECT COALESCE(SUM(total),0) as total, COUNT(*) as num FROM ventas WHERE DATE(fecha)=$1 AND estado='completada'`, [hoy]),
      query(`SELECT COALESCE(SUM(total),0) as total, COUNT(*) as num FROM ventas WHERE TO_CHAR(fecha,'YYYY-MM')=$1 AND estado='completada'`, [mesActual]),
      query(`SELECT COUNT(*) as total FROM clientes WHERE activo=true`),
      query(`SELECT COUNT(*) as total FROM productos WHERE activo=true`),
      query(`SELECT COUNT(*) as total FROM productos WHERE stock<=stock_minimo AND activo=true`)
    ]);

    res.json({
      ventasHoy: parseFloat(ventasHoy.rows[0].total),
      numVentasHoy: parseInt(ventasHoy.rows[0].num),
      ventasMes: parseFloat(ventasMes.rows[0].total),
      numVentasMes: parseInt(ventasMes.rows[0].num),
      totalClientes: parseInt(clientes.rows[0].total),
      totalProductos: parseInt(productos.rows[0].total),
      productosBajoStock: parseInt(bajoStock.rows[0].total)
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/stats/ventas-diarias - Ventas de los últimos 7 días para gráfico
app.get('/api/stats/ventas-diarias', async (req, res) => {
  try {
    const result = await query(`
      SELECT TO_CHAR(fecha,'DD/MM') as fecha, COALESCE(SUM(total),0) as total
      FROM ventas
      WHERE fecha >= NOW() - INTERVAL '7 days' AND estado='completada'
      GROUP BY DATE(fecha), TO_CHAR(fecha,'DD/MM')
      ORDER BY DATE(fecha)
    `);
    res.json(result.rows.map(r => ({ fecha: r.fecha, total: parseFloat(r.total) })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/stats/top-productos - Top 5 productos más vendidos
app.get('/api/stats/top-productos', async (req, res) => {
  try {
    const result = await query(`
      SELECT p.nombre, SUM(dv.cantidad) as cantidad
      FROM detalle_ventas dv
      JOIN productos p ON p.id = dv.producto_id
      JOIN ventas v ON v.id = dv.venta_id
      WHERE v.estado='completada' AND v.fecha >= NOW() - INTERVAL '30 days'
      GROUP BY p.nombre
      ORDER BY cantidad DESC
      LIMIT 5
    `);
    res.json(result.rows.map(r => ({ nombre: r.nombre, cantidad: parseInt(r.cantidad) })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ══════════════════════════════════════════════════
// PRODUCTOS / INVENTARIO
// ══════════════════════════════════════════════════

// GET /api/productos - Listar todos los productos activos
app.get('/api/productos', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, codigo, nombre, categoria, precio_venta, stock, stock_minimo
       FROM productos WHERE activo=true ORDER BY nombre`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/productos/:id - Obtener un producto
app.get('/api/productos/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM productos WHERE id=$1 AND activo=true', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/productos - Crear producto
app.post('/api/productos', async (req, res) => {
  const { codigo, nombre, categoria, precio_venta, stock, stock_minimo } = req.body;
  if (!nombre || !precio_venta) return res.status(400).json({ error: 'nombre y precio_venta son requeridos' });
  try {
    const result = await query(
      `INSERT INTO productos (codigo, nombre, categoria, precio_venta, stock, stock_minimo)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [codigo, nombre, categoria, precio_venta, stock || 0, stock_minimo || 5]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/productos/:id - Actualizar producto
app.put('/api/productos/:id', async (req, res) => {
  const { codigo, nombre, categoria, precio_venta, stock, stock_minimo } = req.body;
  try {
    const result = await query(
      `UPDATE productos SET codigo=$1, nombre=$2, categoria=$3, precio_venta=$4,
       stock=$5, stock_minimo=$6, updated_at=NOW()
       WHERE id=$7 RETURNING *`,
      [codigo, nombre, categoria, precio_venta, stock, stock_minimo, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/productos/:id - Desactivar producto (soft delete)
app.delete('/api/productos/:id', async (req, res) => {
  try {
    await query('UPDATE productos SET activo=false WHERE id=$1', [req.params.id]);
    res.json({ message: 'Producto desactivado' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ══════════════════════════════════════════════════
// CLIENTES
// ══════════════════════════════════════════════════

// GET /api/clientes - Listar clientes (con stats opcionales)
app.get('/api/clientes', async (req, res) => {
  try {
    const withStats = req.query.withStats === 'true';
    let sql;
    if (withStats) {
      sql = `
        SELECT c.*, 
          COUNT(v.id) as total_compras,
          COALESCE(SUM(v.total), 0) as total_gastado
        FROM clientes c
        LEFT JOIN ventas v ON v.cliente_id = c.id AND v.estado='completada'
        WHERE c.activo=true
        GROUP BY c.id ORDER BY c.nombre
      `;
    } else {
      sql = `SELECT id, nombre, email, telefono FROM clientes WHERE activo=true ORDER BY nombre`;
    }
    const result = await query(sql);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/clientes - Crear cliente
app.post('/api/clientes', async (req, res) => {
  const { nombre, email, telefono, direccion } = req.body;
  if (!nombre) return res.status(400).json({ error: 'nombre es requerido' });
  try {
    const result = await query(
      `INSERT INTO clientes (nombre, email, telefono, direccion) VALUES ($1,$2,$3,$4) RETURNING *`,
      [nombre, email || null, telefono || null, direccion || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/clientes/:id - Actualizar cliente
app.put('/api/clientes/:id', async (req, res) => {
  const { nombre, email, telefono, direccion } = req.body;
  try {
    const result = await query(
      `UPDATE clientes SET nombre=$1, email=$2, telefono=$3, direccion=$4, updated_at=NOW()
       WHERE id=$5 RETURNING *`,
      [nombre, email || null, telefono || null, direccion || null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ══════════════════════════════════════════════════
// VENTAS
// ══════════════════════════════════════════════════

// GET /api/ventas - Listar ventas recientes
app.get('/api/ventas', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const result = await query(`
      SELECT v.*, c.nombre as cliente_nombre
      FROM ventas v
      LEFT JOIN clientes c ON c.id = v.cliente_id
      ORDER BY v.fecha DESC LIMIT $1
    `, [limit]);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/ventas - Procesar nueva venta
// LÓGICA DE NEGOCIO (equivalente a SaleService.java):
//   1. Validar stock disponible para cada ítem
//   2. Calcular subtotal, IVA (19%) y total
//   3. Insertar venta en transacción atómica
//   4. Insertar detalles de venta
//   5. Actualizar stock de productos
//   6. Confirmar transacción
app.post('/api/ventas', async (req, res) => {
  const { cliente_id, metodo_pago, items } = req.body;

  if (!items || !items.length) return res.status(400).json({ error: 'items es requerido' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Verificar stock para cada ítem
    for (const item of items) {
      const stockRes = await client.query(
        'SELECT stock, nombre FROM productos WHERE id=$1 AND activo=true',
        [item.producto_id]
      );
      if (!stockRes.rows.length) throw new Error(`Producto ${item.producto_id} no encontrado`);
      if (stockRes.rows[0].stock < item.cantidad) {
        throw new Error(`Stock insuficiente para: ${stockRes.rows[0].nombre}`);
      }
    }

    // 2. Calcular totales (lógica financiera)
    const subtotal = items.reduce((s, i) => s + (parseFloat(i.precio_unitario) * i.cantidad), 0);
    const IVA_RATE = 0.19;
    const iva = Math.round(subtotal * IVA_RATE * 100) / 100;
    const total = Math.round((subtotal + iva) * 100) / 100;

    // 3. Insertar venta
    const ventaRes = await client.query(
      `INSERT INTO ventas (cliente_id, subtotal, iva, total, metodo_pago, estado)
       VALUES ($1,$2,$3,$4,$5,'completada') RETURNING *`,
      [cliente_id || null, subtotal, iva, total, metodo_pago || 'efectivo']
    );
    const ventaId = ventaRes.rows[0].id;

    // 4. Insertar detalles y actualizar stock
    const detalles = [];
    for (const item of items) {
      const sub = parseFloat(item.precio_unitario) * item.cantidad;
      await client.query(
        `INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES ($1,$2,$3,$4,$5)`,
        [ventaId, item.producto_id, item.cantidad, item.precio_unitario, sub]
      );
      // 5. Descontar stock
      await client.query(
        'UPDATE productos SET stock = stock - $1 WHERE id = $2',
        [item.cantidad, item.producto_id]
      );
      // Obtener nombre del producto para la factura
      const prodRes = await client.query('SELECT nombre FROM productos WHERE id=$1', [item.producto_id]);
      detalles.push({ nombre: prodRes.rows[0].nombre, cantidad: item.cantidad, precio_unitario: item.precio_unitario, subtotal: sub });
    }

    // 6. Confirmar transacción
    await client.query('COMMIT');

    // Obtener nombre del cliente si aplica
    let clienteNombre = null;
    if (cliente_id) {
      const cRes = await client.query('SELECT nombre FROM clientes WHERE id=$1', [cliente_id]);
      if (cRes.rows.length) clienteNombre = cRes.rows[0].nombre;
    }

    res.status(201).json({
      id: ventaId,
      fecha: ventaRes.rows[0].fecha,
      cliente: clienteNombre,
      metodo_pago,
      subtotal,
      iva,
      total,
      items: detalles
    });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// ══════════════════════════════════════════════════
// REPORTES
// ══════════════════════════════════════════════════

// GET /api/reportes?tipo=diario|mensual&fecha=YYYY-MM-DD
app.get('/api/reportes', async (req, res) => {
  const { tipo, fecha } = req.query;
  if (!fecha) return res.status(400).json({ error: 'fecha es requerida' });

  try {
    let dateFilter;
    if (tipo === 'mensual') {
      const mes = fecha.substring(0, 7);
      dateFilter = `TO_CHAR(v.fecha,'YYYY-MM') = '${mes}'`;
    } else {
      dateFilter = `DATE(v.fecha) = '${fecha}'`;
    }

    const [resumen, topProductos] = await Promise.all([
      query(`
        SELECT 
          COALESCE(SUM(total),0) as total_ventas,
          COALESCE(SUM(iva),0) as total_iva,
          COALESCE(SUM(subtotal),0) as subtotal,
          COUNT(*) as num_transacciones,
          COALESCE(AVG(total),0) as ticket_promedio
        FROM ventas v
        WHERE ${dateFilter} AND estado='completada'
      `),
      query(`
        SELECT p.nombre, SUM(dv.cantidad) as cantidad, SUM(dv.subtotal) as total
        FROM detalle_ventas dv
        JOIN productos p ON p.id = dv.producto_id
        JOIN ventas v ON v.id = dv.venta_id
        WHERE ${dateFilter} AND v.estado='completada'
        GROUP BY p.nombre
        ORDER BY cantidad DESC
        LIMIT 10
      `)
    ]);

    const r = resumen.rows[0];
    res.json({
      tipo,
      fecha,
      totalVentas: parseFloat(r.total_ventas),
      totalIva: parseFloat(r.total_iva),
      subtotal: parseFloat(r.subtotal),
      numTransacciones: parseInt(r.num_transacciones),
      ticketPromedio: parseFloat(r.ticket_promedio),
      topProductos: topProductos.rows.map(p => ({
        nombre: p.nombre,
        cantidad: parseInt(p.cantidad),
        total: parseFloat(p.total)
      }))
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── SPA FALLBACK ────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ── START SERVER (desarrollo local) ─────────────────
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 POS MVP corriendo en http://localhost:${PORT}`);
    console.log(`   DB: ${process.env.DATABASE_URL ? 'Neon PostgreSQL conectado' : '⚠️  DATABASE_URL no configurado'}`);
  });
}

module.exports = app; // Para Vercel serverless
