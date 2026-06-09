// ============================================================
// db.js - Koneksi Database PostgreSQL
// Menggunakan connection pool dari package 'pg' (node-postgres)
// ============================================================

const { Pool } = require('pg');
require('dotenv').config();

// Konfigurasi pool koneksi dari environment variables
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'sig_pendidikan_medan_johor',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Test koneksi saat pertama kali modul dimuat
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Gagal terhubung ke database:', err.message);
  } else {
    console.log('✅ Berhasil terhubung ke database PostgreSQL');
    release(); // Kembalikan koneksi ke pool
  }
});

module.exports = pool;
