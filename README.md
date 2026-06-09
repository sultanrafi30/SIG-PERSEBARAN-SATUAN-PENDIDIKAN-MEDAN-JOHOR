# 🗺️ SIG Satuan Pendidikan — Kecamatan Medan Johor

**Sistem Informasi Geografis (GIS)** berbasis web untuk menampilkan persebaran satuan pendidikan di Kecamatan Medan Johor, Kota Medan.

> **Politeknik Negeri Medan** — Program Studi Teknologi Rekayasa Perangkat Lunak (TRPL)

---

## 📋 Deskripsi

Aplikasi web GIS yang menampilkan **10 satuan pendidikan** di Kecamatan Medan Johor menggunakan peta interaktif Leaflet.js. Fitur utama meliputi filter data, statistik, tabel ekspor CSV, deteksi lokasi pengguna, dan **analisis spasial lanjutan**.

### Fitur Utama

✅ **Peta Interaktif** - Visualisasi lokasi sekolah dengan marker clustering  
✅ **Filter Data** - Filter berdasarkan kelurahan, bentuk, status sekolah  
✅ **Statistik Ringkasan** - Distribusi sekolah per kelurahan dan bentuk  
✅ **Tabel Data** - Lihat detail setiap sekolah + export CSV  
✅ **User Location** - Deteksi lokasi pengguna + cari sekolah terdekat

#### 🆕 Fitur Analisis Spasial (New!)

✨ **Buffer Analysis** - Cari sekolah dalam radius tertentu dari lokasi  
✨ **Distance Matrix** - Analisis jarak antar sekolah untuk routing  
✨ **Area Analysis** - Statistik persebaran sekolah per kelurahan + polygon overlay  
✨ **Heatmap** - Visualisasi kepadatan sekolah dengan heatmap gradient

> 📚 Dokumentasi lengkap fitur spatial: [SPATIAL_FEATURES.md](SPATIAL_FEATURES.md)

### Teknologi

| Layer    | Teknologi                                |
| -------- | ---------------------------------------- |
| Backend  | Node.js + Express.js                     |
| Database | PostgreSQL + PostGIS (Spatial)           |
| Frontend | HTML5 + CSS3 + JavaScript (Vanilla)      |
| Peta     | Leaflet.js v1.9.x + MarkerCluster + Heat |
| Styling  | Bootstrap 5                              |

---

## ⚙️ Prerequisites

Pastikan sudah terinstal:

- **Node.js** v18 atau lebih baru → https://nodejs.org
- **PostgreSQL** v14 atau lebih baru → https://www.postgresql.org
- **npm** (sudah termasuk dalam Node.js)

---

## 🚀 Cara Instalasi & Menjalankan

### 1. Clone / Download Project

```bash
# Ekstrak file zip, masuk ke folder project
cd sig-medan-johor
```

### 2. Setup Database PostgreSQL

```bash
# Login ke PostgreSQL sebagai superuser
psql -U postgres

# Buat database baru
CREATE DATABASE sig_pendidikan_medan_johor;

# Keluar dari psql
\q

# Import skema + data
psql -U postgres -d sig_pendidikan_medan_johor -f database.sql
```

Atau buka file `database.sql` di pgAdmin dan jalankan seluruh isinya.

### 3. Setup Backend

```bash
# Masuk ke folder backend
cd backend

# Install dependencies
npm install

# Salin file konfigurasi environment
cp .env.example .env

# Edit .env sesuai konfigurasi PostgreSQL Anda
# (Minimal ubah DB_PASSWORD)
nano .env   # atau buka dengan editor teks apapun
```

**Isi file `.env`:**

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sig_pendidikan_medan_johor
DB_USER=postgres
DB_PASSWORD=password_anda_di_sini
PORT=3000
```

### 4. Jalankan Server

```bash
# Mode produksi
npm start

# Mode development (auto-restart dengan nodemon)
npm run dev
```

### 5. Buka di Browser

```
http://localhost:3000
```

---

## 📡 Dokumentasi API

### Base URL

```
http://localhost:3000/api
```

### Endpoints

#### `GET /api/sekolah`

Ambil semua data sekolah (JOIN kelurahan).

**Query Parameters (opsional):**
| Parameter | Contoh | Keterangan |
|-----------|--------|------------|
| `bentuk` | `?bentuk=SD` | Filter berdasarkan bentuk sekolah |
| `status` | `?status=NEGERI` | Filter NEGERI atau SWASTA |
| `kelurahan` | `?kelurahan=GEDUNG+JOHOR` | Filter berdasarkan nama kelurahan |

**Response:**

```json
{
  "success": true,
  "total": 10,
  "data": [
    {
      "id": 1,
      "npsn": "10262413",
      "nama_sek": "SD ISLAM TERPADU KHAIRUL IMAM",
      "bentuk": "SD",
      "status": "SWASTA",
      "latitude": 3.533309,
      "longitude": 98.692667,
      "nama_kelurahan": "SUKA MAJU",
      "kecamatan": "KEC. MEDAN JOHOR"
    }
  ]
}
```

#### `GET /api/sekolah/:id`

Ambil detail satu sekolah berdasarkan ID.

**Contoh:** `GET /api/sekolah/1`

#### `GET /api/kelurahan`

Ambil semua kelurahan beserta jumlah sekolah (dihitung realtime via COUNT JOIN).

#### `GET /api/statistik`

Ambil statistik ringkasan.

**Response:**

```json
{
  "success": true,
  "data": {
    "total": 10,
    "negeri": 2,
    "swasta": 8,
    "formal": 8,
    "non_formal": 2,
    "per_bentuk": [{ "bentuk": "SD", "jumlah": 3 }],
    "per_kelurahan": [{ "nama_kelurahan": "KWALA BEKALA", "jumlah": 3 }]
  }
}
```

---

## 🗂️ Struktur Project

```
sig-medan-johor/
├── backend/
│   ├── server.js           ← Entry point Express + CORS + middleware
│   ├── db.js               ← PostgreSQL pool connection
│   ├── .env                ← Konfigurasi DB (JANGAN di-commit)
│   ├── .env.example        ← Template konfigurasi
│   ├── .gitignore
│   ├── package.json
│   └── routes/
│       ├── sekolah.js      ← GET /api/sekolah (+ filter)
│       ├── kelurahan.js    ← GET /api/kelurahan
│       └── statistik.js    ← GET /api/statistik
│
├── frontend/
│   ├── index.html          ← Halaman utama (single page)
│   └── assets/
│       ├── css/
│       │   └── style.css   ← Custom styles
│       └── js/
│           ├── peta.js     ← Leaflet map, marker, popup
│           ├── filter.js   ← Filter sidebar + statistik
│           ├── tabel.js    ← Tabel data + search + export CSV
│           └── lokasi.js   ← Geolocation + Haversine
│
├── database.sql            ← Skema + data + query analisis
└── README.md
```

---

## 🗺️ Fitur Aplikasi

| Fitur               | Keterangan                                    |
| ------------------- | --------------------------------------------- |
| **Peta Interaktif** | Leaflet.js dengan tile OpenStreetMap          |
| **Marker Cluster**  | Marker dikelompokkan saat zoom out            |
| **Warna Marker**    | Berbeda per jenjang (SD/SMP/SMA/TK/PKBM)      |
| **Popup Detail**    | Klik marker → info lengkap + link Google Maps |
| **Filter**          | Filter per kelurahan, bentuk, dan status      |
| **Statistik**       | Kartu ringkasan + bar chart kelurahan         |
| **Lokasi Saya**     | Deteksi GPS + radius 1km + sekolah terdekat   |
| **Tabel Data**      | Panel collapsible + search + klik-to-zoom     |
| **Export CSV**      | Download data sebagai file .csv               |
| **Responsive**      | Mendukung tampilan mobile                     |

---

## 🗃️ Data Sekolah

| No  | Nama Sekolah                  | Bentuk | Status | Kelurahan         |
| --- | ----------------------------- | ------ | ------ | ----------------- |
| 1   | SD Islam Terpadu Khairul Imam | SD     | Swasta | Suka Maju         |
| 2   | SMP Swasta Alif Inayah        | SMP    | Swasta | Gedung Johor      |
| 3   | SMAS Harapan Baru             | SMA    | Swasta | Kwala Bekala      |
| 4   | MTsS Al-Manar                 | MTS    | Swasta | Pangkalan Masyhur |
| 5   | RA/BA/TA Kartini              | RA     | Swasta | Titi Kuning       |
| 6   | SMKS Al Razi Sinar Harapan    | SMK    | Swasta | Gedung Johor      |
| 7   | UPT SD Negeri 067776          | SD     | Negeri | Kwala Bekala      |
| 8   | TK Methodist 11               | TK     | Swasta | Kedai Durian      |
| 9   | PKBM Anak Sumatera            | PKBM   | Swasta | Titi Kuning       |
| 10  | UPT SD Negeri 060934          | SD     | Negeri | Kwala Bekala      |

**Sumber data:** DAPODIK Kemdikbudristek + GeoJSON, Februari 2026

---

## 🛠️ Troubleshooting

**Error: `connect ECONNREFUSED 127.0.0.1:5432`**
→ PostgreSQL tidak berjalan. Jalankan service PostgreSQL terlebih dahulu.

**Error: `password authentication failed`**
→ Periksa nilai `DB_PASSWORD` di file `.env`.

**Error: `database "sig_pendidikan_medan_johor" does not exist`**
→ Buat database terlebih dahulu: `CREATE DATABASE sig_pendidikan_medan_johor;`

**Peta tidak muncul / blank**
→ Pastikan terhubung ke internet (tile OpenStreetMap memerlukan koneksi).

**Data tidak tampil di peta**
→ Buka browser DevTools (F12) → Console, lihat pesan error.

---

## 📄 Lisensi

Project ini dibuat untuk keperluan akademik — Politeknik Negeri Medan, Program Studi TRPL.
