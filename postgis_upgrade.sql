-- ============================================================
-- POSTGIS UPGRADE — SIG Satuan Pendidikan Medan Johor
-- File ini TAMBAHAN dari database.sql yang sudah ada
-- Jalankan SETELAH database.sql berhasil diimport
-- Politeknik Negeri Medan | Prodi D-IV TRPL
-- Dosen: Donny Sanjaya, M.Kom
-- ============================================================
-- TIPE VEKTOR DIPILIH: POINT
-- Alasan: Data sekolah adalah lokasi titik (point), bukan
-- jalur/area. Setiap sekolah punya 1 titik koordinat (lat,lng).
-- ============================================================

-- ============================================================
-- LANGKAH 1: Aktifkan ekstensi PostGIS
-- (Jalankan sebagai superuser, cukup sekali per database)
-- ============================================================
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- Verifikasi PostGIS aktif
SELECT PostGIS_Version();

-- ============================================================
-- LANGKAH 2: Tambahkan kolom geometry ke tabel satuan_pendidikan
-- Tipe: POINT, SRID: 4326 (WGS84 — standar GPS/web mapping)
-- ============================================================
ALTER TABLE satuan_pendidikan
  ADD COLUMN IF NOT EXISTS geom GEOMETRY(POINT, 4326);

-- ============================================================
-- LANGKAH 3: Isi kolom geom dari latitude & longitude yang sudah ada
-- ST_MakePoint(longitude, latitude) — PERHATIAN: X=lng, Y=lat
-- ============================================================
UPDATE satuan_pendidikan
SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326);

-- Verifikasi: pastikan semua baris terisi
SELECT id, nama_sek,
       ST_AsText(geom)   AS wkt,
       ST_SRID(geom)     AS srid
FROM satuan_pendidikan
ORDER BY id;

-- ============================================================
-- LANGKAH 4: Buat Spatial Index GIST
-- GIST = Generalized Search Tree, khusus untuk data spasial
-- Mempercepat query ST_Distance, ST_DWithin, ST_Within, dll
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_satuan_pendidikan_geom
  ON satuan_pendidikan USING GIST (geom);

-- Verifikasi index terbuat
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'satuan_pendidikan'
  AND indexname = 'idx_satuan_pendidikan_geom';

-- ============================================================
-- ============================================================
-- BAGIAN A — QUERY DML SPASIAL (INSERT / UPDATE)
-- Komponen 3 dari rubrik penilaian (bobot 15%)
-- ============================================================
-- ============================================================

-- ── A1. INSERT titik baru menggunakan ST_MakePoint ─────────
-- Cara 1: langsung dari koordinat
INSERT INTO satuan_pendidikan
  (npsn, nama_sek, bentuk, status, jenjang, jalur,
   pembina, alamat, id_kelurahan, latitude, longitude,
   geom, ket)
VALUES
  ('99999999', 'CONTOH SD BARU (DEMO)', 'SD', 'NEGERI',
   'PENDIDIKAN DASAR', 'FORMAL', 'KEMDIKBUDRISTEK',
   'JL. DEMO NO. 1', 1,
   3.5310, 98.6600,
   ST_SetSRID(ST_MakePoint(98.6600, 3.5310), 4326),
   'Data demo untuk uji PostGIS');

-- Cara 2: menggunakan ST_GeomFromText (format WKT)
-- INSERT INTO satuan_pendidikan (npsn, nama_sek, ..., geom)
-- VALUES ('88888888', 'DEMO WKT', ...,
--   ST_GeomFromText('POINT(98.6650 3.5280)', 4326));

-- ── A2. UPDATE koordinat sekolah + perbarui geom ───────────
UPDATE satuan_pendidikan
SET latitude  = 3.5314,
    longitude = 98.6602,
    geom = ST_SetSRID(ST_MakePoint(98.6602, 3.5314), 4326)
WHERE npsn = '99999999';

-- ── A3. DELETE data demo (bersih-bersih setelah uji) ───────
-- (Jangan jalankan dulu saat demo, agar data terlihat)
-- DELETE FROM satuan_pendidikan WHERE npsn = '99999999';

-- ============================================================
-- ============================================================
-- BAGIAN B — QUERY ANALISIS SPASIAL (FOKUS UTAMA)
-- Komponen 4 dari rubrik penilaian (bobot 30%)
-- 4 query wajib untuk tipe POINT:
--   B1. Insert titik dari koordinat     → sudah di A1
--   B2. Cari titik terdekat (nearest neighbor)
--   B3. Cari titik dalam radius tertentu
--   B4. Hitung jarak antar dua titik
-- ============================================================
-- ============================================================

-- ── B1. Tampilkan semua titik sebagai GeoJSON ───────────────
-- (Berguna untuk dikirim ke frontend Leaflet)
SELECT
  json_build_object(
    'type',     'FeatureCollection',
    'features', json_agg(
      json_build_object(
        'type',       'Feature',
        'geometry',   ST_AsGeoJSON(geom)::json,
        'properties', json_build_object(
          'id',             id,
          'nama_sek',       nama_sek,
          'bentuk',         bentuk,
          'status',         status,
          'nama_kelurahan', nama_kelurahan
        )
      )
    )
  ) AS geojson
FROM (
  SELECT sp.*, k.nama_kelurahan
  FROM satuan_pendidikan sp
  JOIN kelurahan k ON sp.id_kelurahan = k.id
  WHERE sp.geom IS NOT NULL
) sub;

-- ── B2. Cari Sekolah Terdekat dari Titik Referensi ─────────
-- (Nearest Neighbor — operator <-> adalah KNN distance)
-- Contoh: cari 3 sekolah terdekat dari titik koordinat user
-- Titik referensi: pusat Kec. Medan Johor (3.5279, 98.6741)

SELECT
  sp.id,
  sp.nama_sek,
  sp.bentuk,
  sp.status,
  k.nama_kelurahan,
  -- Hitung jarak dalam meter menggunakan tipe geography
  ROUND(
    ST_Distance(
      sp.geom::geography,
      ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography
    )::numeric, 2
  ) AS jarak_meter
FROM satuan_pendidikan sp
JOIN kelurahan k ON sp.id_kelurahan = k.id
WHERE sp.geom IS NOT NULL
-- Operator <-> untuk KNN (K-Nearest Neighbor), memanfaatkan GIST index
ORDER BY sp.geom <-> ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)
LIMIT 3;

-- ── B3. Cari Sekolah dalam Radius Tertentu ─────────────────
-- ST_DWithin: lebih efisien dari ST_Distance < X
-- Radius 1500 meter (1.5 km) dari titik referensi
-- Gunakan ::geography agar hasilnya dalam meter (bukan derajat)

SELECT
  sp.id,
  sp.nama_sek,
  sp.bentuk,
  sp.status,
  k.nama_kelurahan,
  sp.alamat,
  ROUND(
    ST_Distance(
      sp.geom::geography,
      ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography
    )::numeric, 2
  ) AS jarak_meter
FROM satuan_pendidikan sp
JOIN kelurahan k ON sp.id_kelurahan = k.id
WHERE
  sp.geom IS NOT NULL
  AND ST_DWithin(
    sp.geom::geography,
    ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography,
    1500  -- radius dalam meter
  )
ORDER BY jarak_meter;

-- ── B4. Hitung Jarak Antar Dua Sekolah Tertentu ────────────
-- Contoh: jarak antara SD Negeri 067776 (id=7) dan SMP Alif Inayah (id=2)

SELECT
  a.nama_sek                         AS sekolah_asal,
  b.nama_sek                         AS sekolah_tujuan,
  ROUND(
    ST_Distance(a.geom::geography, b.geom::geography)::numeric, 2
  )                                   AS jarak_meter,
  ROUND(
    ST_Distance(a.geom::geography, b.geom::geography)::numeric / 1000, 3
  )                                   AS jarak_km
FROM satuan_pendidikan a,
     satuan_pendidikan b
WHERE a.id = 7   -- UPT SD Negeri 067776
  AND b.id = 2;  -- SMP Swasta Alif Inayah

-- ── B5. Matriks Jarak Semua Sekolah (BONUS) ────────────────
-- Hitung jarak antar semua pasangan sekolah
SELECT
  a.nama_sek                AS dari,
  b.nama_sek                AS ke,
  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 0) AS meter
FROM satuan_pendidikan a
JOIN satuan_pendidikan b ON a.id < b.id  -- hindari duplikat (A-B = B-A)
WHERE a.geom IS NOT NULL AND b.geom IS NOT NULL
ORDER BY meter;

-- ── B6. Bounding Box & Centroid Seluruh Sekolah ────────────
-- ST_Extent: envelope/bounding box semua titik
-- ST_Centroid: titik pusat geometri gabungan

SELECT
  ST_AsText(ST_Extent(geom))    AS bounding_box,
  ST_AsText(
    ST_Centroid(ST_Collect(geom))
  )                             AS centroid_semua_sekolah,
  ST_X(ST_Centroid(ST_Collect(geom))) AS pusat_longitude,
  ST_Y(ST_Centroid(ST_Collect(geom))) AS pusat_latitude
FROM satuan_pendidikan
WHERE geom IS NOT NULL;

-- ── B7. Clustering Sekolah berdasarkan Jarak ───────────────
-- ST_ClusterDBSCAN: kelompokkan sekolah yang berdekatan (< 500m)
SELECT
  id,
  nama_sek,
  bentuk,
  ST_ClusterDBSCAN(geom, eps := 0.005, minpoints := 1)
    OVER () AS cluster_id
FROM satuan_pendidikan
WHERE geom IS NOT NULL
ORDER BY cluster_id, nama_sek;

-- ============================================================
-- ============================================================
-- BAGIAN C — OPTIMASI QUERY
-- Komponen 5 dari rubrik penilaian (bobot 10%)
-- ============================================================
-- ============================================================

-- ── C1. EXPLAIN ANALYZE: Bandingkan DENGAN vs TANPA index ──
-- Pertama, lihat query plan dengan index aktif (default):
EXPLAIN ANALYZE
SELECT sp.id, sp.nama_sek,
  ST_Distance(
    sp.geom::geography,
    ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography
  ) AS jarak_meter
FROM satuan_pendidikan sp
WHERE ST_DWithin(
  sp.geom::geography,
  ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography,
  2000
);

-- ── C2. Buat VIEW untuk Query Sekolah Sering Dipakai ───────
-- View = query tersimpan yang bisa dipanggil seperti tabel
CREATE OR REPLACE VIEW v_sekolah_peta AS
SELECT
  sp.id,
  sp.npsn,
  sp.nama_sek,
  sp.bentuk,
  sp.status,
  sp.jenjang,
  sp.jalur,
  sp.pembina,
  sp.alamat,
  sp.latitude,
  sp.longitude,
  sp.ket,
  sp.geom,
  ST_AsGeoJSON(sp.geom)::json   AS geojson,
  ST_X(sp.geom)                 AS lng,
  ST_Y(sp.geom)                 AS lat,
  k.nama_kelurahan,
  k.kecamatan,
  k.kabupaten
FROM satuan_pendidikan sp
JOIN kelurahan k ON sp.id_kelurahan = k.id
WHERE sp.geom IS NOT NULL;

-- Gunakan view (lebih bersih daripada query panjang):
SELECT id, nama_sek, bentuk, status, nama_kelurahan, lng, lat
FROM v_sekolah_peta;

-- ── C3. Materialized View (cache hasil query berat) ─────────
-- Untuk query yang sering dipanggil dan datanya jarang berubah
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_statistik_kelurahan AS
SELECT
  k.id,
  k.nama_kelurahan,
  COUNT(sp.id)    AS jumlah_sekolah,
  COUNT(*) FILTER (WHERE sp.status = 'NEGERI') AS negeri,
  COUNT(*) FILTER (WHERE sp.status = 'SWASTA') AS swasta,
  -- Bounding box area kelurahan berdasarkan sekolah di dalamnya
  ST_AsText(ST_Extent(sp.geom)) AS area_coverage
FROM kelurahan k
LEFT JOIN satuan_pendidikan sp ON k.id = sp.id_kelurahan
GROUP BY k.id, k.nama_kelurahan
ORDER BY jumlah_sekolah DESC;

-- Refresh materialized view setelah ada data baru:
REFRESH MATERIALIZED VIEW mv_statistik_kelurahan;

-- Query materialized view:
SELECT * FROM mv_statistik_kelurahan;

-- ── C4. Index tambahan untuk kolom yang sering difilter ─────
CREATE INDEX IF NOT EXISTS idx_sp_bentuk  ON satuan_pendidikan (bentuk);
CREATE INDEX IF NOT EXISTS idx_sp_status  ON satuan_pendidikan (status);
CREATE INDEX IF NOT EXISTS idx_sp_kelurahan ON satuan_pendidikan (id_kelurahan);

-- Lihat semua index yang ada di tabel:
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'satuan_pendidikan';

-- ============================================================
-- ============================================================
-- BAGIAN D — QUERY UNTUK BACKEND API (Integrasi Aplikasi)
-- Komponen 6 dari rubrik penilaian (bobot 10%)
-- ============================================================
-- ============================================================

-- ── D1. Query Parameterized untuk API /api/sekolah/terdekat ─
-- Di Node.js: pool.query(query, [lng, lat, radiusMeter])
-- $1 = longitude user, $2 = latitude user, $3 = radius meter

-- Contoh query yang dipakai di backend (lihat sekolah-spasial.js):
/*
SELECT
  sp.id, sp.npsn, sp.nama_sek, sp.bentuk, sp.status,
  k.nama_kelurahan,
  sp.alamat,
  sp.latitude, sp.longitude,
  ROUND(ST_Distance(
    sp.geom::geography,
    ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
  )::numeric, 2) AS jarak_meter
FROM satuan_pendidikan sp
JOIN kelurahan k ON sp.id_kelurahan = k.id
WHERE ST_DWithin(
  sp.geom::geography,
  ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
  $3
)
ORDER BY jarak_meter
*/

-- ── D2. Contoh nilai parameter untuk pengujian manual ───────
-- Ganti $1, $2, $3 dengan nilai nyata:
SELECT
  sp.id, sp.npsn, sp.nama_sek, sp.bentuk, sp.status,
  k.nama_kelurahan,
  sp.alamat,
  sp.latitude, sp.longitude,
  ROUND(ST_Distance(
    sp.geom::geography,
    ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography
  )::numeric, 2) AS jarak_meter
FROM satuan_pendidikan sp
JOIN kelurahan k ON sp.id_kelurahan = k.id
WHERE ST_DWithin(
  sp.geom::geography,
  ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography,
  2000  -- 2 km
)
ORDER BY jarak_meter;

-- ── D3. Output GeoJSON siap pakai untuk Leaflet ─────────────
SELECT
  ST_AsGeoJSON(geom)::json AS geometry,
  json_build_object(
    'id',      id,
    'nama',    nama_sek,
    'bentuk',  bentuk,
    'status',  status
  ) AS properties
FROM satuan_pendidikan
WHERE geom IS NOT NULL;

-- ============================================================
-- VERIFIKASI AKHIR — Jalankan untuk cek semua komponen OK
-- ============================================================
SELECT
  COUNT(*)                              AS total_sekolah,
  COUNT(geom)                           AS punya_geom,
  COUNT(*) - COUNT(geom)                AS belum_ada_geom,
  ST_SRID(MAX(geom))                    AS srid_dipakai
FROM satuan_pendidikan;
