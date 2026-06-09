// ============================================================
// routes/statistik.js - Route API untuk Statistik Pendidikan
// Endpoints:
//   GET /api/statistik → ringkasan statistik semua sekolah
// ============================================================

const express = require('express');
const router  = express.Router();
const pool    = require('../db');

// ── GET /api/statistik ────────────────────────────────────────
// Mengembalikan objek statistik lengkap:
//   total, negeri, swasta, formal, non_formal,
//   per_bentuk, per_kelurahan
router.get('/', async (req, res) => {
  try {
    // Query 1: Hitung total, negeri, swasta, formal, non formal
    const qRingkasan = `
      SELECT
        COUNT(*)                                          AS total,
        COUNT(*) FILTER (WHERE status = 'NEGERI')         AS negeri,
        COUNT(*) FILTER (WHERE status = 'SWASTA')         AS swasta,
        COUNT(*) FILTER (WHERE jalur  = 'FORMAL')         AS formal,
        COUNT(*) FILTER (WHERE jalur  = 'NON FORMAL')     AS non_formal
      FROM satuan_pendidikan
    `;

    // Query 2: Jumlah sekolah per bentuk
    const qPerBentuk = `
      SELECT
        bentuk,
        COUNT(*)::INTEGER AS jumlah
      FROM satuan_pendidikan
      WHERE bentuk IS NOT NULL
      GROUP BY bentuk
      ORDER BY jumlah DESC, bentuk
    `;

    // Query 3: Jumlah sekolah per kelurahan (COUNT nyata via JOIN)
    const qPerKelurahan = `
      SELECT
        k.nama_kelurahan,
        COUNT(sp.id)::INTEGER AS jumlah
      FROM kelurahan k
      LEFT JOIN satuan_pendidikan sp ON k.id = sp.id_kelurahan
      GROUP BY k.nama_kelurahan
      ORDER BY jumlah DESC, k.nama_kelurahan
    `;

    // Jalankan semua query secara paralel untuk efisiensi
    const [ringkasan, perBentuk, perKelurahan] = await Promise.all([
      pool.query(qRingkasan),
      pool.query(qPerBentuk),
      pool.query(qPerKelurahan)
    ]);

    const r = ringkasan.rows[0];

    res.json({
      success: true,
      data: {
        total:       parseInt(r.total),
        negeri:      parseInt(r.negeri),
        swasta:      parseInt(r.swasta),
        formal:      parseInt(r.formal),
        non_formal:  parseInt(r.non_formal),
        per_bentuk:     perBentuk.rows,
        per_kelurahan:  perKelurahan.rows
      }
    });

  } catch (error) {
    console.error('❌ Error GET /api/statistik:', error.message);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data statistik',
      error: error.message
    });
  }
});

module.exports = router;
