// ============================================================
// routes/sekolah-spasial.js — API Endpoint dengan PostGIS
// Endpoint baru yang menggunakan query spasial PostGIS
// Tambahkan ke server.js:
//   const spasialRoutes = require('./routes/sekolah-spasial');
//   app.use('/api/spasial', spasialRoutes);
// ============================================================

const express = require("express");
const router = express.Router();
const pool = require("../db");

// ── GET /api/spasial/terdekat ─────────────────────────────────
// Cari sekolah terdekat dari koordinat user
// Query params: ?lat=3.5279&lng=98.6741&radius=2000
//
// ANTI SQL INJECTION: menggunakan $1, $2, $3 (parameterized query)
// TIDAK pernah: `WHERE ... = '${req.query.lat}'` ← BAHAYA!
router.get("/terdekat", async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radius = parseFloat(req.query.radius) || 2000; // default 2km

    // Validasi input wajib
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({
        success: false,
        message: "Parameter lat dan lng wajib diisi dan harus berupa angka",
      });
    }

    // Validasi range koordinat (Kota Medan area)
    if (lat < 3.0 || lat > 4.0 || lng < 98.0 || lng > 99.0) {
      return res.status(400).json({
        success: false,
        message: "Koordinat di luar area Kota Medan",
      });
    }

    // Query PostGIS — parameterized ($1=lng, $2=lat, $3=radius meter)
    // ST_DWithin   : filter sekolah dalam radius (pakai spatial index!)
    // ST_Distance  : hitung jarak aktual dalam meter (::geography)
    // ST_MakePoint : buat titik dari koordinat (X=lng, Y=lat)
    const query = `
      SELECT
        sp.id,
        sp.npsn,
        sp.nama_sek,
        sp.bentuk,
        sp.status,
        sp.jenjang,
        sp.alamat,
        sp.latitude,
        sp.longitude,
        k.nama_kelurahan,
        k.kecamatan,
        ROUND(
          ST_Distance(
            sp.geom::geography,
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
          )::numeric, 2
        ) AS jarak_meter
      FROM satuan_pendidikan sp
      JOIN kelurahan k ON sp.id_kelurahan = k.id
      WHERE
        sp.geom IS NOT NULL
        AND ST_DWithin(
          sp.geom::geography,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
      ORDER BY jarak_meter
    `;

    // $1 = lng, $2 = lat, $3 = radius
    const result = await pool.query(query, [lng, lat, radius]);

    res.json({
      success: true,
      titik_acuan: { lat, lng },
      radius_meter: radius,
      total: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("❌ Error GET /api/spasial/terdekat:", error.message);
    res.status(500).json({
      success: false,
      message: "Gagal menjalankan query spasial",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/geojson ──────────────────────────────────
// Kembalikan semua sekolah dalam format GeoJSON FeatureCollection
// Langsung bisa dipakai oleh Leaflet: L.geoJSON(data).addTo(map)
router.get("/geojson", async (req, res) => {
  try {
    const query = `
      SELECT json_build_object(
        'type',     'FeatureCollection',
        'features', COALESCE(json_agg(feat), '[]'::json)
      ) AS geojson
      FROM (
        SELECT json_build_object(
          'type',       'Feature',
          'geometry',   ST_AsGeoJSON(sp.geom)::json,
          'properties', json_build_object(
            'id',             sp.id,
            'npsn',           sp.npsn,
            'nama_sek',       sp.nama_sek,
            'bentuk',         sp.bentuk,
            'status',         sp.status,
            'jenjang',        sp.jenjang,
            'jalur',          sp.jalur,
            'pembina',        sp.pembina,
            'alamat',         sp.alamat,
            'ket',            sp.ket,
            'nama_kelurahan', k.nama_kelurahan,
            'kecamatan',      k.kecamatan
          )
        ) AS feat
        FROM satuan_pendidikan sp
        JOIN kelurahan k ON sp.id_kelurahan = k.id
        WHERE sp.geom IS NOT NULL
      ) sub
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      data: result.rows[0].geojson,
    });
  } catch (error) {
    console.error("❌ Error GET /api/spasial/geojson:", error.message);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data GeoJSON",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/jarak?dari=:id1&ke=:id2 ─────────────────
// Hitung jarak antara dua sekolah berdasarkan ID
router.get("/jarak", async (req, res) => {
  try {
    const idDari = parseInt(req.query.dari);
    const idKe = parseInt(req.query.ke);

    if (isNaN(idDari) || isNaN(idKe)) {
      return res.status(400).json({
        success: false,
        message: "Parameter dari dan ke wajib diisi (ID sekolah)",
      });
    }

    const query = `
      SELECT
        a.nama_sek                      AS sekolah_asal,
        b.nama_sek                      AS sekolah_tujuan,
        ROUND(ST_Distance(
          a.geom::geography,
          b.geom::geography
        )::numeric, 2)                  AS jarak_meter,
        ROUND(ST_Distance(
          a.geom::geography,
          b.geom::geography
        )::numeric / 1000, 3)           AS jarak_km
      FROM satuan_pendidikan a,
           satuan_pendidikan b
      WHERE a.id = $1
        AND b.id = $2
        AND a.geom IS NOT NULL
        AND b.geom IS NOT NULL
    `;

    const result = await pool.query(query, [idDari, idKe]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message:
          "Salah satu atau kedua sekolah tidak ditemukan / tidak punya data geom",
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("❌ Error GET /api/spasial/jarak:", error.message);
    res.status(500).json({
      success: false,
      message: "Gagal menghitung jarak",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/buffer ──────────────────────────────────
// Analisis buffer/radius - cari sekolah dalam radius tertentu (sama dengan terdekat)
// Tambahan: tampilkan summary statistik
router.get("/buffer", async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radius = parseFloat(req.query.radius) || 1000; // default 1km

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({
        success: false,
        message: "Parameter lat dan lng wajib diisi",
      });
    }

    if (lat < 3.0 || lat > 4.0 || lng < 98.0 || lng > 99.0) {
      return res.status(400).json({
        success: false,
        message: "Koordinat di luar area Kota Medan",
      });
    }

    const query = `
      SELECT
        sp.id,
        sp.npsn,
        sp.nama_sek,
        sp.bentuk,
        sp.status,
        sp.jenjang,
        sp.alamat,
        sp.latitude,
        sp.longitude,
        k.nama_kelurahan,
        ROUND(
          ST_Distance(
            sp.geom::geography,
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
          )::numeric, 2
        ) AS jarak_meter
      FROM satuan_pendidikan sp
      JOIN kelurahan k ON sp.id_kelurahan = k.id
      WHERE
        sp.geom IS NOT NULL
        AND ST_DWithin(
          sp.geom::geography,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
      ORDER BY jarak_meter
    `;

    const result = await pool.query(query, [lng, lat, radius]);

    // Hitung statistik per bentuk sekolah
    const statBentuk = {};
    result.rows.forEach((row) => {
      const bentuk = row.bentuk || "Lainnya";
      statBentuk[bentuk] = (statBentuk[bentuk] || 0) + 1;
    });

    res.json({
      success: true,
      titik_acuan: { lat, lng },
      radius_meter: radius,
      total: result.rows.length,
      statistik_bentuk: statBentuk,
      data: result.rows,
    });
  } catch (error) {
    console.error("❌ Error GET /api/spasial/buffer:", error.message);
    res.status(500).json({
      success: false,
      message: "Gagal menjalankan analisis buffer",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/jarak-matrix ────────────────────────────
// Hitung distance matrix antara semua sekolah (n x n matrix)
// WARNING: Untuk n > 50 sekolah, query ini bisa lambat!
// Parameter: ?limit=10 (jumlah sekolah untuk matrix)
router.get("/jarak-matrix", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    // Query: ambil top N sekolah, hitung jarak ke setiap sekolah lain
    const query = `
      WITH top_sekolah AS (
        SELECT id, nama_sek, geom
        FROM satuan_pendidikan
        WHERE geom IS NOT NULL
        LIMIT $1
      )
      SELECT
        a.id AS dari_id,
        a.nama_sek AS dari_nama,
        b.id AS ke_id,
        b.nama_sek AS ke_nama,
        ROUND(
          ST_Distance(a.geom::geography, b.geom::geography)::numeric, 2
        ) AS jarak_meter
      FROM top_sekolah a
      JOIN satuan_pendidikan b ON b.geom IS NOT NULL
      ORDER BY a.id, jarak_meter
    `;

    const result = await pool.query(query, [limit]);

    // Format menjadi matrix object untuk kemudahan di frontend
    const matrix = {};
    result.rows.forEach((row) => {
      if (!matrix[row.dari_id]) {
        matrix[row.dari_id] = {
          nama: row.dari_nama,
          targets: [],
        };
      }
      if (row.dari_id !== row.ke_id) {
        matrix[row.dari_id].targets.push({
          id: row.ke_id,
          nama: row.ke_nama,
          jarak_meter: row.jarak_meter,
        });
      }
    });

    res.json({
      success: true,
      total_sekolah: Object.keys(matrix).length,
      data: matrix,
    });
  } catch (error) {
    console.error("❌ Error GET /api/spasial/jarak-matrix:", error.message);
    res.status(500).json({
      success: false,
      message: "Gagal membuat distance matrix",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/statistik-kelurahan ──────────────────────
// Analisis spasial per kelurahan (polygon analysis)
// Hitung jumlah sekolah dan statistik per kelurahan
router.get("/statistik-kelurahan", async (req, res) => {
  try {
    const query = `
      SELECT
        k.id,
        k.nama_kelurahan,
        k.kecamatan,
        COUNT(sp.id) AS jumlah_sekolah,
        COUNT(CASE WHEN sp.status = 'NEGERI' THEN 1 END) AS negeri,
        COUNT(CASE WHEN sp.status = 'SWASTA' THEN 1 END) AS swasta,
        json_agg(json_build_object(
          'id', sp.id,
          'nama_sek', sp.nama_sek,
          'bentuk', sp.bentuk,
          'latitude', sp.latitude,
          'longitude', sp.longitude
        )) FILTER (WHERE sp.id IS NOT NULL) AS sekolah_list
      FROM kelurahan k
      LEFT JOIN satuan_pendidikan sp ON k.id = sp.id_kelurahan
      GROUP BY k.id, k.nama_kelurahan, k.kecamatan
      ORDER BY jumlah_sekolah DESC
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      total_kelurahan: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error(
      "❌ Error GET /api/spasial/statistik-kelurahan:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Gagal mengambil statistik kelurahan",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/heatmap-data ────────────────────────────
// Kembalikan data untuk heatmap (latitude, longitude, intensity)
// Intensity = jumlah sekolah dalam radius tertentu (clustering)
router.get("/heatmap-data", async (req, res) => {
  try {
    // Gunakan grid 0.01 derajat (~1km) untuk clustering data sekolah
    const query = `
      SELECT
        ROUND(latitude::numeric, 2) AS lat_grid,
        ROUND(longitude::numeric, 2) AS lng_grid,
        AVG(latitude) AS latitude,
        AVG(longitude) AS longitude,
        COUNT(*) AS intensity,
        json_agg(json_build_object(
          'id', id,
          'nama_sek', nama_sek,
          'bentuk', bentuk
        )) AS sekolah
      FROM satuan_pendidikan
      WHERE latitude IS NOT NULL AND longitude IS NOT NULL
      GROUP BY lat_grid, lng_grid
      ORDER BY intensity DESC
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      total_clusters: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("❌ Error GET /api/spasial/heatmap-data:", error.message);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data heatmap",
      error: error.message,
    });
  }
});

// ── GET /api/spasial/kelurahan-geojson ───────────────────────
// Kembalikan polygon kelurahan sebagai GeoJSON (untuk visualisasi area)
// Note: Ini memerlukan kolom geometry di tabel kelurahan
// Jika belum ada, akan mengembalikan mock data
router.get("/kelurahan-geojson", async (req, res) => {
  try {
    // Cek apakah ada kolom geometry di kelurahan
    const checkGeomQuery = `
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'kelurahan' AND column_name IN ('geom', 'geometry')
    `;
    const hasGeom = await pool.query(checkGeomQuery);

    let features = [];

    if (hasGeom.rows.length > 0) {
      // Jika ada geometry, gunakan yang asli
      const query = `
        SELECT json_build_object(
          'type', 'FeatureCollection',
          'features', COALESCE(json_agg(feat), '[]'::json)
        ) AS geojson
        FROM (
          SELECT json_build_object(
            'type', 'Feature',
            'geometry', ST_AsGeoJSON(geom)::json,
            'properties', json_build_object(
              'id', id,
              'nama_kelurahan', nama_kelurahan,
              'kecamatan', kecamatan
            )
          ) AS feat
          FROM kelurahan
          WHERE geom IS NOT NULL
        ) sub
      `;
      const result = await pool.query(query);
      features = result.rows[0].geojson;
    } else {
      // Fallback: buat centroid dari sekolah di kelurahan tersebut sebagai point feature
      const query = `
        SELECT json_build_object(
          'type', 'FeatureCollection',
          'features', COALESCE(json_agg(feat), '[]'::json)
        ) AS geojson
        FROM (
          SELECT json_build_object(
            'type', 'Feature',
            'geometry', json_build_object(
              'type', 'Point',
              'coordinates', json_build_array(
                ROUND(AVG(sp.longitude)::numeric, 4),
                ROUND(AVG(sp.latitude)::numeric, 4)
              )
            ),
            'properties', json_build_object(
              'id', k.id,
              'nama_kelurahan', k.nama_kelurahan,
              'kecamatan', k.kecamatan,
              'jumlah_sekolah', COUNT(sp.id)
            )
          ) AS feat
          FROM kelurahan k
          LEFT JOIN satuan_pendidikan sp ON k.id = sp.id_kelurahan
          GROUP BY k.id, k.nama_kelurahan, k.kecamatan
        ) sub
      `;
      const result = await pool.query(query);
      features = result.rows[0].geojson;
    }

    res.json({
      success: true,
      data: features,
    });
  } catch (error) {
    console.error(
      "❌ Error GET /api/spasial/kelurahan-geojson:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Gagal mengambil GeoJSON kelurahan",
      error: error.message,
    });
  }
});

module.exports = router;
