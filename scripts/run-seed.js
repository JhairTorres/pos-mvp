#!/usr/bin/env node
// =====================================================
// POS MVP - Script para poblar la base de datos
// Uso: node scripts/run-seed.js
// =====================================================

require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

async function runSeed() {
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL no está configurado. Copia .env.example a .env y configura la URL.');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  console.log('🔗 Conectando a Neon PostgreSQL...');

  try {
    // 1. Crear schema
    console.log('📋 Creando tablas y schema...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schemaSql);
    console.log('   ✅ Schema creado correctamente');

    // 2. Verificar si ya hay datos
    const existing = await pool.query('SELECT COUNT(*) as n FROM clientes');
    if (parseInt(existing.rows[0].n) > 0) {
      console.log('⚠️  Ya existen datos en la base de datos.');
      const args = process.argv.slice(2);
      if (!args.includes('--force')) {
        console.log('   Usa: node scripts/run-seed.js --force  para sobreescribir');
        await pool.end();
        return;
      }
      console.log('   🔄 Limpiando datos existentes (--force)...');
      await pool.query('TRUNCATE detalle_ventas, ventas, productos, clientes RESTART IDENTITY CASCADE');
    }

    // 3. Insertar datos seed
    console.log('🌱 Insertando datos de ejemplo...');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
    await pool.query(seedSql);
    console.log('   ✅ Datos insertados correctamente');

    // 4. Verificar
    const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM clientes) as clientes,
        (SELECT COUNT(*) FROM productos) as productos,
        (SELECT COUNT(*) FROM ventas)   as ventas,
        (SELECT COUNT(*) FROM detalle_ventas) as detalles
    `);
    const s = stats.rows[0];
    console.log('\n📊 Resumen de datos insertados:');
    console.log(`   👥 Clientes:          ${s.clientes}`);
    console.log(`   📦 Productos:         ${s.productos}`);
    console.log(`   💰 Ventas:            ${s.ventas}`);
    console.log(`   📝 Detalles de venta: ${s.detalles}`);
    console.log('\n✅ Seed completado. ¡La base de datos está lista para usar!');

  } catch (e) {
    console.error('\n❌ Error durante el seed:', e.message);
    console.error(e.detail || '');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runSeed();
