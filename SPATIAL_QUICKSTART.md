## 🚀 QUICK START - Fitur Spatial Analysis

Panduan cepat untuk mulai menggunakan fitur analisis spasial yang baru di SIG Medan Johor.

---

## 📥 Setup (Jika Belum Dilakukan)

### 1. Install Dependencies Backend

```bash
cd backend
npm install
```

### 2. Setup Database PostgreSQL

```bash
# Jalankan file SQL untuk setup database dengan PostGIS
psql -U postgres -d sig_pendidikan_medan_johor -f ../database_postgis.sql
```

### 3. Jalankan Backend

```bash
# Mode development
npm run dev

# Atau mode production
npm start
```

Server akan berjalan di: `http://localhost:3000`

---

## 🎯 Cara Menggunakan Fitur Spatial

### Step 1: Buka Aplikasi

1. Buka browser ke `http://localhost:3000`
2. Tunggu peta selesai loading (4 tombol spatial akan muncul di sidebar)

### Step 2: Aktifkan User Location

1. Klik tombol "📍 Lokasi Saya" di navbar atas
2. Izinkan browser untuk mengakses lokasi Anda
3. Marker pulsing + lingkaran radius akan muncul di peta
4. Di popup akan ditampilkan sekolah terdekat (PostGIS)

### Step 3: Gunakan Spatial Analysis Tools

#### 🔴 Buffer Analysis

```
Tombol: "Buffer Analysis"
Kegunaan: Cari sekolah dalam radius tertentu
Cara: Klik tombol (lokasi user harus sudah aktif)
Hasil:
  - Lingkaran radius di peta
  - Daftar sekolah terdekat
  - Statistik bentuk sekolah
```

#### 📊 Distance Matrix

```
Tombol: "Distance Matrix"
Kegunaan: Lihat jarak antar sekolah
Cara: Klik tombol
Hasil:
  - Matriks jarak dari setiap sekolah
  - 3 sekolah terdekat per sekolah
  - Format mudah dibaca
```

#### 🗺️ Area Analysis

```
Tombol: "Area Analysis"
Kegunaan: Statistik sekolah per kelurahan
Cara: Klik tombol
Hasil:
  - Polygon/point layer overlay peta
  - Tabel statistik per kelurahan
  - Breakdown negeri vs swasta
  - Daftar sekolah expandable
```

#### 🔥 Heatmap

```
Tombol: "Heatmap"
Kegunaan: Visualisasi kepadatan sekolah
Cara: Klik tombol
Hasil:
  - Layer heatmap gradient warna
  - Warna merah = kepadatan tinggi
  - Info cluster tersibuk
```

---

## 🎨 UI Layout

```
┌────────────────────────────────────────────────────────────┐
│  Navbar: [Logo] | Lokasi Saya | Toggle Sidebar            │
├──────────────────┬──────────────────────────────────────────┤
│  SIDEBAR         │                                          │
├──────────────────┤          PETA INTERAKTIF                │
│ Filter           │  - Base layer: OpenStreetMap            │
│ Legenda          │  - Marker cluster sekolah               │
│ Statistik        │  - User location + radius circle        │
│ Distribusi       │  - Polygon/heatmap (saat diaktifkan)    │
│                  │                                          │
│ ┌──────────────┐ │                                          │
│ │Analisis Spasial                                          │
│ ├──────────────┤                                          │
│ │ Buffer Anal. │                                          │
│ │ Distance Mat │                                          │
│ │ Area Analys. │                                          │
│ │ Heatmap      │                                          │
│ ├──────────────┤                                          │
│ │ [Hasil      │                                          │
│ │  Analysis]  │                                          │
│ └──────────────┘                                          │
├──────────────────┴──────────────────────────────────────────┤
│ Table Panel: [NPSN] [Nama] [Bentuk] [Status] ... [Jarak]  │
└────────────────────────────────────────────────────────────┘
```

---

## 🔌 API Endpoints Reference

### Nearest School (Buffer)

```
GET /api/spasial/buffer?lat=3.5279&lng=98.6741&radius=2000
Response: Array of schools within radius
```

### Distance Matrix

```
GET /api/spasial/jarak-matrix?limit=10
Response: Matrix of distances between schools
```

### Area Statistics

```
GET /api/spasial/statistik-kelurahan
Response: Statistics grouped by kelurahan
```

### Heatmap Data

```
GET /api/spasial/heatmap-data
Response: Clustered data for heatmap visualization
```

### GeoJSON Exports

```
GET /api/spasial/geojson              ← All schools
GET /api/spasial/kelurahan-geojson    ← Kelurahan boundaries
```

---

## 💡 Tips & Tricks

### Zoom ke Cluster Area

1. Klik pada cluster di peta untuk zoom in
2. Atau gunakan "Area Analysis" untuk fokus ke kelurahan tertentu

### Export Data

1. Buka "Tabel Data" panel (klik toggle di bawah)
2. Klik "Export CSV" untuk download data

### Precision Lokasi

- User location menggunakan geolocation browser (akurat ±10m)
- Spatial queries menggunakan PostGIS (akurat hingga 0.01m)

### Performance

- Limit distance matrix: max 20 sekolah
- Heatmap bisa menggunakan data semua sekolah
- Area analysis optimal dengan 10-30 area

---

## 🐛 Troubleshooting

| Masalah                     | Solusi                                                 |
| --------------------------- | ------------------------------------------------------ |
| Tombol spatial tidak muncul | Tunggu peta selesai loading, refresh page              |
| Location not detected       | Izinkan browser akses lokasi, atau test pakai HTTPS    |
| Heatmap tidak muncul        | Check console, pastikan library `leaflet.heat` loaded  |
| Query lambat                | Reduce limit di distance matrix, atau check DB indexes |
| CORS error                  | Pastikan backend running di `localhost:3000`           |

---

## 📱 Mobile Compatibility

- ✅ Responsive sidebar (auto-hide pada layar kecil)
- ✅ Touch-friendly buttons
- ✅ Geolocation API support
- ⚠️ Heatmap mungkin lambat pada device lama
- ⚠️ Distance matrix terbatas untuk performa

---

## 📊 Data Accuracy Notes

| Feature         | Accuracy              | Method                         |
| --------------- | --------------------- | ------------------------------ |
| User Location   | ±10m                  | Browser Geolocation API        |
| Buffer Radius   | Exact                 | PostGIS ST_Distance (geodetic) |
| Distance Calc   | Exact                 | PostGIS ST_DWithin (3D)        |
| Area Boundaries | Point approximation   | Centroid dari sekolah          |
| Heatmap         | Grid-based clustering | 0.01° grid resolution          |

---

## 🔐 Security

- ✅ SQL Injection Protected (parameterized queries)
- ✅ Input validation (lat/lng range check)
- ✅ CORS configured
- ✅ No sensitive data exposed

---

## 📚 File Structure

```
sig-medan-johor/
├── backend/
│   ├── routes/
│   │   └── sekolah-spasial.js       ← Spatial endpoints
│   ├── db.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── assets/
│   │   ├── js/
│   │   │   ├── peta.js              ← Map initialization
│   │   │   ├── lokasi.js            ← User location
│   │   │   ├── spatial.js           ← NEW: Spatial analysis
│   │   │   ├── filter.js
│   │   │   └── tabel.js
│   │   └── css/
│   │       └── style.css             ← Updated with spatial styles
├── SPATIAL_FEATURES.md              ← Dokumentasi lengkap
├── README.md
└── database_postgis.sql             ← Database setup
```

---

## 🚀 Next Steps

1. **Explore the features** - Coba semua 4 spatial analysis tools
2. **Check documentation** - Baca `SPATIAL_FEATURES.md` untuk detail
3. **Customize** - Edit warna, radius, styling sesuai kebutuhan
4. **Extend** - Tambahkan fitur spatial baru dengan query PostGIS

---

## ✅ Checklist Implementasi

- [x] Backend spatial endpoints (8 endpoints)
- [x] Frontend spatial.js dengan 4 fitur
- [x] HTML + Leaflet.Heat library
- [x] CSS styling untuk spatial components
- [x] Integration dengan existing code
- [x] Dokumentasi lengkap
- [x] Quick start guide ini

---

**Selamat menggunakan SIG Medan Johor dengan fitur Spatial Analysis! 🎉**

Untuk pertanyaan atau bantuan, baca [SPATIAL_FEATURES.md](SPATIAL_FEATURES.md)
