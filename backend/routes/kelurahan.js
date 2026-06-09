// ============================================================
// routes/kelurahan.js - Route API untuk data Kelurahan
// Endpoints:
//   GET /api/kelurahan  → semua kelurahan + jumlah sekolah real
// ============================================================

const express = require('express');
const router  = express.Router();
const pool    = require('../db');

// ── GET /api/kelurahan ────────────────────────────────────────
// Ambil semua kelurahan dengan jumlah sekolah dihitung via COUNT JOIN
// (lebih akurat daripada kolom jumlah_sekolah yang statis)
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT
        k.id,
        k.nama_kelurahan,
        k.kecamatan,
        k.kabupaten,
        COUNT(sp.id)::INTEGER AS jumlah_sekolah
      FROM kelurahan k
      LEFT JOIN satuan_pendidikan sp ON k.id = sp.id_kelurahan
      GROUP BY k.id, k.nama_kelurahan, k.kecamatan, k.kabupaten
      ORDER BY jumlah_sekolah DESC, k.nama_kelurahan
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });

  } catch (error) {
    console.error('❌ Error GET /api/kelurahan:', error.message);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kelurahan',
      error: error.message
    });
  }
});

module.exports = router;
