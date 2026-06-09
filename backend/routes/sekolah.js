// ============================================================
// routes/sekolah.js - Route API untuk data Satuan Pendidikan
// Endpoints:
//   GET /api/sekolah            → semua sekolah (dengan filter opsional)
//   GET /api/sekolah/:id        → detail 1 sekolah by id
// ============================================================

const express = require('express');
const router  = express.Router();
const pool    = require('../db');

// ── GET /api/sekolah ──────────────────────────────────────────
// Ambil semua sekolah JOIN kelurahan, bisa difilter via query params:
//   ?bentuk=SD
//   ?status=NEGERI
//   ?kelurahan=GEDUNG+JOHOR
router.get('/', async (req, res) => {
  try {
    const { bentuk, status, kelurahan } = req.query;

    // Query dasar dengan JOIN ke tabel kelurahan
    let query = `
      SELECT
        sp.id,
        sp.npsn,
        sp.nama_sek,
        sp.bentuk,
        sp.jenis,
        sp.status,
        sp.jenjang,
        sp.jalur,
        sp.pembina,
        sp.alamat,
        sp.latitude,
        sp.longitude,
        sp.ket,
        sp.id_kelurahan,
        k.nama_kelurahan,
        k.kecamatan,
        k.kabupaten
      FROM satuan_pendidikan sp
      JOIN kelurahan k ON sp.id_kelurahan = k.id
    `;

    // Array untuk kondisi WHERE dinamis
    const conditions = [];
    const values     = [];
    let   paramIndex = 1;

    // Filter berdasarkan bentuk (misal: SD, SMP, SMA)
    if (bentuk && bentuk !== 'Semua') {
      conditions.push(`sp.bentuk = $${paramIndex++}`);
      values.push(bentuk.toUpperCase());
    }

    // Filter berdasarkan status (NEGERI / SWASTA)
    if (status && status !== 'Semua') {
      conditions.push(`sp.status = $${paramIndex++}`);
      values.push(status.toUpperCase());
    }

    // Filter berdasarkan nama kelurahan (case-insensitive)
    if (kelurahan && kelurahan !== 'Semua') {
      conditions.push(`UPPER(k.nama_kelurahan) = $${paramIndex++}`);
      values.push(kelurahan.toUpperCase());
    }

    // Tambahkan WHERE jika ada filter
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY sp.id';

    const result = await pool.query(query, values);

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });

  } catch (error) {
    console.error('❌ Error GET /api/sekolah:', error.message);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data sekolah',
      error: error.message
    });
  }
});

// ── GET /api/sekolah/:id ──────────────────────────────────────
// Ambil detail 1 sekolah berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validasi id harus angka
    if (isNaN(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID tidak valid, harus berupa angka'
      });
    }

    const query = `
      SELECT
        sp.*,
        k.nama_kelurahan,
        k.kecamatan,
        k.kabupaten
      FROM satuan_pendidikan sp
      JOIN kelurahan k ON sp.id_kelurahan = k.id
      WHERE sp.id = $1
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Sekolah dengan ID ${id} tidak ditemukan`
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    console.error(`❌ Error GET /api/sekolah/${req.params.id}:`, error.message);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail sekolah',
      error: error.message
    });
  }
});

module.exports = router;
