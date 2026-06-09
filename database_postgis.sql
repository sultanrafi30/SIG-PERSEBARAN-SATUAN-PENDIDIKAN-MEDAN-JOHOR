-- ============================================================
-- DATABASE SIG SATUAN PENDIDIKAN MEDAN JOHOR + PostGIS
-- Versi: 2.0 (dengan dukungan Spatial Query)
-- Sumber: DAPODIK Kemdikbudristek + GeoJSON, Februari 2026
-- Normalisasi: 2 Tabel (kelurahan + satuan_pendidikan)
-- Total data: 10 sekolah (semua punya koordinat real)
-- Politeknik Negeri Medan | Program Studi TRPL
--
-- FILE INI MENGGABUNGKAN:
-- - Struktur database dasar (database.sql)
-- - Fitur PostGIS spatial (postgis_upgrade.sql)
--
-- SETUP: Jalankan file ini SATU KALI di database baru
-- ============================================================

-- Buat database (jalankan sebagai superuser jika belum ada)
-- CREATE DATABASE sig_pendidikan_medan_johor;

-- Pastikan sudah terhubung ke database yang benar:
-- \c sig_pendidikan_medan_johor

-- ============================================================
-- LANGKAH 1: Aktifkan ekstensi PostGIS
-- (Jalankan sebagai superuser, cukup sekali per database)
-- ============================================================
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- Verifikasi PostGIS aktif
SELECT PostGIS_Version();

-- ============================================================
-- LANGKAH 2: Drop tabel lama (jika ada)
-- ============================================================
DROP TABLE IF EXISTS satuan_pendidikan CASCADE;
DROP TABLE IF EXISTS kelurahan CASCADE;

-- ============================================================
-- TABEL 1: kelurahan (lookup/referensi)
-- ============================================================
CREATE TABLE kelurahan (
    id              SERIAL PRIMARY KEY,
    nama_kelurahan  VARCHAR(50)  NOT NULL UNIQUE,
    kecamatan       VARCHAR(50)  NOT NULL DEFAULT 'KEC. MEDAN JOHOR',
    kabupaten       VARCHAR(50)  NOT NULL DEFAULT 'KOTA MEDAN',
    jumlah_sekolah  INTEGER      DEFAULT 0,
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO kelurahan (id, nama_kelurahan, kecamatan, kabupaten, jumlah_sekolah) VALUES
(1, 'KWALA BEKALA',       'KEC. MEDAN JOHOR', 'KOTA MEDAN', 3),
(2, 'GEDUNG JOHOR',       'KEC. MEDAN JOHOR', 'KOTA MEDAN', 2),
(3, 'PANGKALAN MASYHUR',  'KEC. MEDAN JOHOR', 'KOTA MEDAN', 1),
(4, 'TITI KUNING',        'KEC. MEDAN JOHOR', 'KOTA MEDAN', 2),
(5, 'SUKA MAJU',          'KEC. MEDAN JOHOR', 'KOTA MEDAN', 1),
(6, 'KEDAI DURIAN',       'KEC. MEDAN JOHOR', 'KOTA MEDAN', 1);

-- Reset sequence setelah manual insert id
SELECT setval('kelurahan_id_seq', (SELECT MAX(id) FROM kelurahan));

-- ============================================================
-- TABEL 2: satuan_pendidikan (tabel utama + FK ke kelurahan)
-- ============================================================
CREATE TABLE satuan_pendidikan (
    id              SERIAL PRIMARY KEY,
    npsn            VARCHAR(15)       UNIQUE NOT NULL,
    nama_sek        VARCHAR(200)      NOT NULL,
    bentuk          VARCHAR(20),
    jenis           VARCHAR(50),
    status          VARCHAR(10)       CHECK (status IN ('NEGERI','SWASTA')),
    jenjang         VARCHAR(60),
    jalur           VARCHAR(20)       CHECK (jalur IN ('FORMAL','NON FORMAL')),
    pembina         VARCHAR(100),
    alamat          TEXT,
    id_kelurahan    INTEGER           REFERENCES kelurahan(id) ON DELETE SET NULL,
    latitude        DOUBLE PRECISION  NOT NULL,
    longitude       DOUBLE PRECISION  NOT NULL,
    ket             TEXT,
    created_at      TIMESTAMP         DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- INSERT 10 SEKOLAH (semua punya koordinat real dari GeoJSON)
-- ============================================================
INSERT INTO satuan_pendidikan
    (npsn, nama_sek, bentuk, jenis, status, jenjang, jalur, pembina,
     alamat, id_kelurahan, latitude, longitude, ket)
VALUES
('10262413', 'SD ISLAM TERPADU KHAIRUL IMAM',
    'SD', 'PENDIDIKAN UMUM', 'SWASTA', 'PENDIDIKAN DASAR', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL. STM UJUNG SUKA TEGUH NO. 1',
    5, 3.533309001842864, 98.69266713301602,
    'Sekolah Dasar Islam Terpadu'),

('70056300', 'SMP SWASTA ALIF INAYAH',
    'SMP', 'PENDIDIKAN UMUM', 'SWASTA', 'PENDIDIKAN DASAR', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL IDI NO 2',
    2, 3.518621320482516, 98.66653890066962,
    'Sekolah Menengah Pertama Swasta'),

('10260219', 'SMAS HARAPAN BARU',
    'SMA', 'PENDIDIKAN UMUM', 'SWASTA', 'PENDIDIKAN MENENGAH', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL. PINTU AIR IV / LINGGA RAYA',
    1, 3.510633261684776, 98.65284866979948,
    'Sekolah Menengah Atas Swasta'),

('60727915', 'MTSS AL-MANAR',
    'MTS', 'PENDIDIKAN UMUM', 'SWASTA', 'PENDIDIKAN DASAR', 'FORMAL',
    'KEMENTERIAN AGAMA', 'JL. KARYA BAKTI NO. 34',
    3, 3.536362381696441, 98.67349682944683,
    'Madrasah Tsanawiyah Swasta'),

('69730265', 'RA/BA/TA KARTINI',
    'RA', NULL, 'SWASTA', 'PENDIDIKAN ANAK USIA DINI', 'NON FORMAL',
    'KEMENTERIAN AGAMA', 'JL. B. ZEIN HAMID KM.6,5 NO. 6',
    4, 3.532868508995631, 98.68571385079039,
    'Raudhatul Athfal / PAUD'),

('69925844', 'SMKS AL RAZI SINAR HARAPAN',
    'SMK', 'PENDIDIKAN KEJURUAN', 'SWASTA', 'PENDIDIKAN MENENGAH', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL. MELINJO I NO. 19 KOMPLEK JOHOR PERMAI',
    2, 3.52663911660763, 98.66346639611656,
    'Sekolah Menengah Kejuruan Swasta'),

('10259150', 'UPT SD NEGERI 067776',
    'SD', 'PENDIDIKAN UMUM', 'NEGERI', 'PENDIDIKAN DASAR', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL. PINTU AIR IV GANG SEKOLAH',
    1, 3.524910378303522, 98.65470345386547,
    'Sekolah Dasar Negeri'),

('10259144', 'TK METHODIST 11',
    'TK', 'PENDIDIKAN UMUM', 'SWASTA', 'PENDIDIKAN ANAK USIA DINI', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL. BERLIAN SARI III NO. 151 A',
    6, 3.527443872997596, 98.68931060558035,
    'Taman Kanak-Kanak Swasta'),

('P2963572', 'PKBM ANAK SUMATERA',
    'PKBM', NULL, 'SWASTA', 'PENDIDIKAN KEMASYARAKATAN', 'NON FORMAL',
    'KEMDIKBUDRISTEK', 'JL. TRITURA NO. 07/10-F MEDAN',
    4, 3.538018240937711, 98.68828864942233,
    'Pusat Kegiatan Belajar Masyarakat'),

('10210503', 'UPT SD NEGERI 060934',
    'SD', NULL, 'NEGERI', 'PENDIDIKAN DASAR', 'FORMAL',
    'KEMDIKBUDRISTEK', 'JL. LUKU II',
    1, 3.536594202168287, 98.6541725675497,
    'Sekolah Dasar Negeri');

-- Reset sequence
SELECT setval('satuan_pendidikan_id_seq', (SELECT MAX(id) FROM satuan_pendidikan));

-- ============================================================
-- LANGKAH 3: Tambahkan kolom geometry ke tabel satuan_pendidikan
-- Tipe: POINT, SRID: 4326 (WGS84 — standar GPS/web mapping)
-- ============================================================
ALTER TABLE satuan_pendidikan
  ADD COLUMN IF NOT EXISTS geom GEOMETRY(POINT, 4326);

-- ============================================================
-- LANGKAH 4: Isi kolom geom dari latitude & longitude yang sudah ada
-- ST_MakePoint(longitude, latitude) — PERHATIAN: X=lng, Y=lat
-- ============================================================
UPDATE satuan_pendidikan
SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
WHERE geom IS NULL;

-- Verifikasi: pastikan semua baris terisi
SELECT id, nama_sek,
       ST_AsText(geom)   AS wkt,
       ST_SRID(geom)     AS srid
FROM satuan_pendidikan
ORDER BY id;

-- ============================================================
-- LANGKAH 5: Buat Spatial Index GIST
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
-- VERIFIKASI AKHIR — Jalankan untuk cek semua komponen OK
-- ============================================================
SELECT
  COUNT(*)                              AS total_sekolah,
  COUNT(geom)                           AS punya_geom,
  COUNT(*) - COUNT(geom)                AS belum_ada_geom,
  ST_SRID(MAX(geom))                    AS srid_dipakai
FROM satuan_pendidikan;

-- ============================================================
-- QUERY ANALISIS SPASIAL — Siap digunakan
-- ============================================================

-- ── B1. Tampilkan semua titik sebagai GeoJSON ───────────────
-- (Berguna untuk dikirim ke frontend Leaflet)
-- SELECT json_build_object(
--   'type',     'FeatureCollection',
--   'features', json_agg(
--     json_build_object(
--       'type',       'Feature',
--       'geometry',   ST_AsGeoJSON(geom)::json,
--       'properties', json_build_object(
--         'id',             id,
--         'nama_sek',       nama_sek,
--         'bentuk',         bentuk,
--         'status',         status,
--         'nama_kelurahan', nama_kelurahan
--       )
--     )
--   )
-- ) AS geojson
-- FROM (
--   SELECT sp.*, k.nama_kelurahan
--   FROM satuan_pendidikan sp
--   JOIN kelurahan k ON sp.id_kelurahan = k.id
--   WHERE sp.geom IS NOT NULL
-- ) sub;

-- ── B2. Cari Sekolah Terdekat dari Titik Referensi ─────────
-- (Nearest Neighbor — operator <-> adalah KNN distance)
-- SELECT
--   sp.id,
--   sp.nama_sek,
--   sp.bentuk,
--   sp.status,
--   k.nama_kelurahan,
--   ROUND(
--     ST_Distance(
--       sp.geom::geography,
--       ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography
--     )::numeric, 2
--   ) AS jarak_meter
-- FROM satuan_pendidikan sp
-- JOIN kelurahan k ON sp.id_kelurahan = k.id
-- WHERE sp.geom IS NOT NULL
-- ORDER BY sp.geom <-> ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)
-- LIMIT 3;

-- ── B3. Cari Sekolah dalam Radius Tertentu ─────────────────
-- SELECT
--   sp.id,
--   sp.nama_sek,
--   sp.bentuk,
--   sp.status,
--   k.nama_kelurahan,
--   sp.alamat,
--   ROUND(
--     ST_Distance(
--       sp.geom::geography,
--       ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography
--     )::numeric, 2
--   ) AS jarak_meter
-- FROM satuan_pendidikan sp
-- JOIN kelurahan k ON sp.id_kelurahan = k.id
-- WHERE
--   sp.geom IS NOT NULL
--   AND ST_DWithin(
--     sp.geom::geography,
--     ST_SetSRID(ST_MakePoint(98.6741, 3.5279), 4326)::geography,
--     1500
--   )
-- ORDER BY jarak_meter;

-- ── B4. Hitung Jarak Antar Dua Sekolah Tertentu ────────────
-- SELECT
--   a.nama_sek                         AS sekolah_asal,
--   b.nama_sek                         AS sekolah_tujuan,
--   ROUND(
--     ST_Distance(a.geom::geography, b.geom::geography)::numeric, 2
--   )                                   AS jarak_meter,
--   ROUND(
--     ST_Distance(a.geom::geography, b.geom::geography)::numeric / 1000, 3
--   )                                   AS jarak_km
-- FROM satuan_pendidikan a,
--      satuan_pendidikan b
-- WHERE a.id = 7
--   AND b.id = 2;

-- ============================================================
-- VIEW UNTUK API BACKEND
-- ============================================================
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

-- ============================================================
-- ADDITIONAL INDEXES UNTUK PERFORMA
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_sp_bentuk  ON satuan_pendidikan (bentuk);
CREATE INDEX IF NOT EXISTS idx_sp_status  ON satuan_pendidikan (status);
CREATE INDEX IF NOT EXISTS idx_sp_kelurahan ON satuan_pendidikan (id_kelurahan);

-- ============================================================
-- QUERY ANALISIS DASAR (non-spasial)
-- ============================================================

-- 1. Semua sekolah lengkap dengan nama kelurahan (JOIN)
-- SELECT sp.id, sp.npsn, sp.nama_sek, sp.bentuk, sp.status,
--        k.nama_kelurahan, k.kecamatan,
--        sp.alamat, sp.latitude, sp.longitude
-- FROM satuan_pendidikan sp
-- JOIN kelurahan k ON sp.id_kelurahan = k.id
-- ORDER BY k.nama_kelurahan, sp.bentuk;

-- 2. Jumlah sekolah per kelurahan
-- SELECT k.nama_kelurahan,
--        COUNT(sp.id) AS jumlah
-- FROM kelurahan k
-- LEFT JOIN satuan_pendidikan sp ON k.id = sp.id_kelurahan
-- GROUP BY k.nama_kelurahan
-- ORDER BY jumlah DESC;

-- 3. Filter by bentuk (contoh: SD)
-- SELECT sp.npsn, sp.nama_sek, sp.bentuk,
--        k.nama_kelurahan, sp.latitude, sp.longitude
-- FROM satuan_pendidikan sp
-- JOIN kelurahan k ON sp.id_kelurahan = k.id
-- WHERE sp.bentuk = 'SD';

-- 4. Perbandingan Negeri vs Swasta + persentase
-- SELECT status,
--        COUNT(*) AS jumlah,
--        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) AS persen
-- FROM satuan_pendidikan
-- GROUP BY status;

-- 5. Formal vs Non Formal
-- SELECT jalur,
--        COUNT(*) AS jumlah
-- FROM satuan_pendidikan
-- GROUP BY jalur;

-- ============================================================
-- CARA TAMBAH SEKOLAH BARU + GEOM
-- ============================================================
-- Langkah 1: Cek id_kelurahan yang tersedia
-- SELECT id, nama_kelurahan FROM kelurahan;

-- Langkah 2: INSERT sekolah baru dengan geom
-- INSERT INTO satuan_pendidikan
--   (npsn, nama_sek, bentuk, status, jenjang, jalur, pembina,
--    alamat, id_kelurahan, latitude, longitude, geom, ket)
-- VALUES
--   ('NPSN_BARU', 'NAMA SEKOLAH', 'SD', 'NEGERI',
--    'PENDIDIKAN DASAR', 'FORMAL', 'KEMDIKBUDRISTEK',
--    'JL. CONTOH NO. 1', 1, 3.530000, 98.670000,
--    ST_SetSRID(ST_MakePoint(98.670000, 3.530000), 4326),
--    'Keterangan');

-- ============================================================
-- SETUP SELESAI! Database siap digunakan
-- ============================================================
