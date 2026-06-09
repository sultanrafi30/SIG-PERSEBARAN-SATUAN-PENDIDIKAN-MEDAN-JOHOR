# 📍 Panduan Fitur Spatial Analysis

Dokumentasi lengkap fitur analisis spasial yang telah ditambahkan ke SIG Satuan Pendidikan Medan Johor.

## 📋 Daftar Fitur

### 1. **Buffer/Radius Analysis** 🔴

Analisis untuk mencari sekolah-sekolah dalam radius tertentu dari suatu lokasi.

**Cara Menggunakan:**

- Klik tombol "📍 Lokasi Saya" di navbar untuk mendeteksi lokasi user
- Jika lokasi sudah terdeteksi, klik tombol "Buffer Analysis" di panel Analisis Spasial
- Sistem akan menampilkan:
  - Lingkaran radius di peta (default 1 km)
  - Daftar sekolah terdekat dengan jarak dalam kilometer
  - Statistik distribusi bentuk sekolah (SD, SMP, SMA, dll)

**Backend Endpoint:**

```
GET /api/spasial/buffer?lat=3.5279&lng=98.6741&radius=2000
```

**Parameter:**

- `lat` (required): Latitude lokasi
- `lng` (required): Longitude lokasi
- `radius` (optional): Radius dalam meter (default: 1000 m = 1 km)

**Response:**

```json
{
  "success": true,
  "titik_acuan": {"lat": 3.5279, "lng": 98.6741},
  "radius_meter": 2000,
  "total": 5,
  "statistik_bentuk": {
    "SD": 2,
    "SMP": 2,
    "SMA": 1
  },
  "data": [...]
}
```

---

### 2. **Distance Matrix** 📊

Menampilkan matriks jarak antar sekolah untuk analisis routing dan aksesibilitas.

**Cara Menggunakan:**

- Klik tombol "Distance Matrix" di panel Analisis Spasial
- Sistem akan menampilkan jarak dari setiap sekolah ke 3 sekolah terdekat
- Berguna untuk analisis konektivitas antar sekolah

**Backend Endpoint:**

```
GET /api/spasial/jarak-matrix?limit=10
```

**Parameter:**

- `limit` (optional): Jumlah sekolah untuk analisis matrix (default: 10)
  - **Warning:** Untuk jumlah > 50 sekolah, query bisa lambat

**Response:**

```json
{
  "success": true,
  "total_sekolah": 10,
  "data": {
    "1": {
      "nama": "SD ISLAM TERPADU KHAIRUL IMAM",
      "targets": [
        {
          "id": 2,
          "nama": "SMP SWASTA ALIF INAYAH",
          "jarak_meter": 2500.45
        },
        ...
      ]
    },
    ...
  }
}
```

---

### 3. **Area/Polygon Analysis** 🗺️

Analisis persebaran sekolah per kelurahan dengan visualisasi polygon area.

**Cara Menggunakan:**

- Klik tombol "Area Analysis" di panel Analisis Spasial
- Sistem akan menampilkan:
  - Polygon/point setiap kelurahan di peta
  - Tabel statistik sekolah per kelurahan
  - Breakdown negeri vs swasta per area
  - Daftar sekolah di setiap kelurahan

**Backend Endpoint:**

```
GET /api/spasial/statistik-kelurahan
```

**Response:**

```json
{
  "success": true,
  "total_kelurahan": 6,
  "data": [
    {
      "id": 1,
      "nama_kelurahan": "KWALA BEKALA",
      "kecamatan": "KEC. MEDAN JOHOR",
      "jumlah_sekolah": 3,
      "negeri": 1,
      "swasta": 2,
      "sekolah_list": [...]
    },
    ...
  ]
}
```

**GeoJSON Kelurahan Endpoint:**

```
GET /api/spasial/kelurahan-geojson
```

---

### 4. **Heatmap Visualization** 🔥

Visualisasi kepadatan sekolah menggunakan heatmap untuk melihat area dengan konsentrasi sekolah tinggi.

**Cara Menggunakan:**

- Klik tombol "Heatmap" di panel Analisis Spasial
- Peta akan menampilkan layer heatmap dengan gradasi warna:
  - **Biru** (0.0-0.25): Kepadatan rendah
  - **Cyan** (0.25-0.45): Kepadatan sedang rendah
  - **Kuning** (0.45-0.75): Kepadatan sedang tinggi
  - **Oranye** (0.75-0.85): Kepadatan tinggi
  - **Merah** (0.85-1.0): Kepadatan sangat tinggi
- Panel info akan menampilkan cluster tersibuk

**Backend Endpoint:**

```
GET /api/spasial/heatmap-data
```

**Response:**

```json
{
  "success": true,
  "total_clusters": 8,
  "data": [
    {
      "lat_grid": 3.53,
      "lng_grid": 98.68,
      "latitude": 3.533309,
      "longitude": 98.692667,
      "intensity": 3,
      "sekolah": [...]
    },
    ...
  ]
}
```

---

## 🔧 Teknologi & Library

### Backend

- **Node.js + Express.js**: Framework server
- **PostgreSQL + PostGIS**: Database spatial dengan query ST_Distance, ST_DWithin, ST_AsGeoJSON

### Frontend

- **Leaflet.js v1.9.4**: Library pemetaan interaktif
- **Leaflet.Heat v0.2.0**: Plugin heatmap untuk Leaflet
- **Leaflet.MarkerCluster**: Pengelompokan marker otomatis

### File Aplikasi

**Backend Routes:**

```
backend/routes/sekolah-spasial.js  ← Main file spatial queries
  - GET /api/spasial/terdekat       (Cari sekolah terdekat)
  - GET /api/spasial/geojson        (Export GeoJSON sekolah)
  - GET /api/spasial/jarak          (Hitung jarak 2 sekolah)
  - GET /api/spasial/buffer         (Buffer analysis)
  - GET /api/spasial/jarak-matrix   (Distance matrix)
  - GET /api/spasial/statistik-kelurahan
  - GET /api/spasial/heatmap-data
  - GET /api/spasial/kelurahan-geojson
```

**Frontend Scripts:**

```
frontend/assets/js/
  - peta.js         ← Inisialisasi peta + marker clustering
  - lokasi.js       ← User location + nearest school
  - spatial.js      ← NEW: Spatial analysis features
  - filter.js       ← Filter data
  - tabel.js        ← Data table + export
```

**Frontend Styles:**

```
frontend/assets/css/
  - style.css       ← Main stylesheet + spatial feature styles
```

---

## 💾 Database PostGIS

### Tabel Utama

```sql
-- Tabel sekolah dengan geometry
CREATE TABLE satuan_pendidikan (
  id SERIAL PRIMARY KEY,
  npsn VARCHAR(15) UNIQUE NOT NULL,
  nama_sek VARCHAR(200) NOT NULL,
  bentuk VARCHAR(20),
  status VARCHAR(10),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  geom GEOMETRY(POINT, 4326),  ← Spatial column
  ...
);

-- Tabel kelurahan
CREATE TABLE kelurahan (
  id SERIAL PRIMARY KEY,
  nama_kelurahan VARCHAR(50) UNIQUE,
  kecamatan VARCHAR(50),
  ...
);
```

### PostGIS Spatial Functions Digunakan

- `ST_MakePoint(lng, lat)`: Membuat point dari koordinat
- `ST_Distance(...::geography)`: Hitung jarak geodetic (meter)
- `ST_DWithin(...::geography, radius)`: Query spatial dengan radius
- `ST_AsGeoJSON(geom)`: Export geometry sebagai GeoJSON
- `ST_SetSRID(geom, 4326)`: Set coordinate system (WGS84)

---

## 🎨 UI Components

### Spatial Analysis Panel

Panel di sidebar kiri dengan 4 tombol utama:

```
┌─────────────────────────────────┐
│  Analisis Spasial               │
├─────────────────────────────────┤
│ ◯ Buffer Analysis               │
│ ◯ Distance Matrix               │
│ ◯ Area Analysis                 │
│ ◯ Heatmap                       │
├─────────────────────────────────┤
│ [Hasil analisis ditampilkan di  │
│  panel info di bawah]           │
└─────────────────────────────────┘
```

### Map Layers

- **Base Layer**: OpenStreetMap
- **Marker Cluster Layer**: Marker sekolah dengan clustering otomatis
- **User Location Layer**: Marker lokasi user + radius circle
- **Buffer Circle**: Lingkaran radius untuk buffer analysis
- **Kelurahan Polygon**: Polygon/point layer untuk area analysis
- **Heatmap Layer**: Heatmap kepadatan sekolah

---

## 📝 Contoh Penggunaan

### 1. Buffer Analysis - Cari Sekolah dalam 2 km dari Lokasi User

```javascript
// Frontend
loadBufferAnalysis(3.5279, 98.6741, 2000); // lat, lng, radius(meter)

// Backend API
fetch("/api/spasial/buffer?lat=3.5279&lng=98.6741&radius=2000")
  .then((r) => r.json())
  .then((data) => console.log(data));
```

### 2. Distance Matrix - Analisis Routing Antar Sekolah

```javascript
// Frontend
loadDistanceMatrix(10); // Analisis 10 sekolah

// Backend API
fetch("/api/spasial/jarak-matrix?limit=10")
  .then((r) => r.json())
  .then((data) => console.log(data));
```

### 3. Area Analysis - Statistik per Kelurahan

```javascript
// Frontend
loadAreaAnalysis();

// Backend API
fetch("/api/spasial/statistik-kelurahan")
  .then((r) => r.json())
  .then((data) => console.log(data));
```

### 4. Heatmap - Visualisasi Kepadatan

```javascript
// Frontend
loadHeatmapVisualization();

// Backend API
fetch("/api/spasial/heatmap-data")
  .then((r) => r.json())
  .then((data) => console.log(data));
```

---

## ⚙️ Konfigurasi & Customization

### Mengubah Radius Buffer Default

File: `frontend/assets/js/spatial.js`

```javascript
// Baris 5
let spatialState = {
  bufferRadius: 1000,  // ← Ubah nilai ini (dalam meter)
  ...
};
```

### Mengubah Warna Heatmap

File: `frontend/assets/js/spatial.js` - Function `loadHeatmapVisualization()`

```javascript
gradient: {
  0.0: '#313695',   // ← Biru
  0.25: '#4575b4',
  ...
  1.0: '#d73027'    // ← Merah
}
```

### Mengubah Styling Polygon Area

File: `frontend/assets/js/spatial.js` - Function `loadKelurahanGeoJSON()`

```javascript
style: function() {
  return {
    color: '#9370db',      // ← Warna garis
    weight: 2,
    fillColor: '#9370db',  // ← Warna isi
    fillOpacity: 0.1,
  };
}
```

---

## 🐛 Troubleshooting

### Error: "Gagal memuat analisis buffer"

- Pastikan koordinat user valid (dalam range Medan)
- Check browser console untuk error detail
- Pastikan backend API running di `http://localhost:3000`

### Heatmap tidak muncul

- Pastikan library `leaflet.heat` sudah ter-load:
  ```html
  <script src="https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js"></script>
  ```
- Check console untuk error JavaScript

### Query Spatial Lambat

- Distance matrix dengan > 50 sekolah bisa slow
- Pastikan PostGIS spatial index sudah dibuat:
  ```sql
  CREATE INDEX idx_satuan_pendidikan_geom
  ON satuan_pendidikan USING GIST(geom);
  ```

### User Location Tidak Detect

- Check izin lokasi di browser (Allow/Block)
- Beberapa browser hanya support HTTPS untuk geolocation
- Test di `localhost` atau domain HTTPS

---

## 📊 Performance Tips

1. **Limit distance matrix** ke max 20 sekolah untuk performa optimal
2. **Defer heatmap loading** jika ada banyak data
3. **Gunakan spatial index** di PostgreSQL untuk query cepat
4. **Cache GeoJSON responses** di CDN untuk data statis

---

## 🔐 Security Notes

- Semua query menggunakan parameterized queries `$1, $2, $3` untuk prevent SQL injection
- Input lat/lng divalidasi dalam range koordinat Medan
- CORS sudah dikonfigurasi di server

---

## 📚 Referensi

- **PostGIS Docs**: https://postgis.net/documentation/
- **Leaflet.js**: https://leafletjs.com/
- **Leaflet.Heat**: https://github.com/Leaflet/Leaflet.heat
- **GeoJSON Format**: https://geojson.org/

---

## ✅ Checklist Integrasi

- [x] Backend endpoints implemented (sekolah-spasial.js)
- [x] Frontend spatial.js dibuat dengan semua features
- [x] HTML updated dengan Leaflet.Heat library
- [x] CSS styling untuk spatial components
- [x] Integrasi dengan peta.js untuk initialization
- [x] Integrasi dengan lokasi.js untuk user location
- [x] Distance matrix implementation
- [x] Area/Polygon analysis implementation
- [x] Heatmap visualization implementation
- [x] UI buttons dan panels di sidebar

---

**Dokumentasi Terakhir Update:** Mei 2026  
**Version:** 2.0 - Fitur Spatial Complete
