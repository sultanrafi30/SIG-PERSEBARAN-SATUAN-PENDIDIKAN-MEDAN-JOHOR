# LAPORAN TUGAS AKHIR

**SISTEM INFORMASI GEOGRAFIS DAN ANALISIS SPASIAL SATUAN PENDIDIKAN DI KECAMATAN MEDAN JOHOR BERBASIS WEB MENGGUNAKAN POSTGIS**

---

## ABSTRAK
Pertumbuhan kawasan urban di Kecamatan Medan Johor mendorong perlunya pemerataan akses dan fasilitas pendidikan. Namun, informasi mengenai persebaran satuan pendidikan dan aksesibilitas wilayah seringkali sulit diakses oleh masyarakat umum maupun pengambil kebijakan. Penelitian ini bertujuan untuk merancang dan membangun Sistem Informasi Geografis (SIG) berbasis web yang dilengkapi dengan fitur analisis spasial tingkat lanjut. Sistem dibangun menggunakan arsitektur RESTful API dengan Node.js dan Express.js di sisi *backend*, PostgreSQL dengan ekstensi PostGIS untuk pengolahan data geospasial, serta Leaflet.js untuk visualisasi peta interaktif di sisi *frontend*. Fitur utama yang dikembangkan meliputi pencarian radius (Buffer Analysis), matriks jarak (Distance Matrix), pemetaan kepadatan (Heatmap), dan analisis area kelurahan. Hasil pengujian menunjukkan bahwa sistem mampu melakukan visualisasi dan query analisis spasial secara *real-time*, sehingga dapat membantu masyarakat dalam mencari sekolah terdekat dan membantu institusi terkait dalam evaluasi perencanaan tata letak fasilitas pendidikan di masa mendatang.

---

## BAB I: PENDAHULUAN

### 1.1 Latar Belakang
Pendidikan adalah sektor krusial dalam pembangunan suatu daerah. Di Kecamatan Medan Johor, Kota Medan, terdapat berbagai satuan pendidikan mulai dari jenjang TK, SD, SMP, SMA, hingga program pendidikan non-formal (PKBM). Penyebaran lokasi institusi pendidikan yang tidak merata dapat menyebabkan ketimpangan fasilitas pendidikan dan masalah aksesibilitas bagi masyarakat di wilayah tertentu.
Penggunaan Sistem Informasi Geografis (SIG) memberikan solusi untuk memetakan titik-titik satuan pendidikan dalam peta digital interaktif. Selain sekadar memetakan, diperlukan adanya analisis spasial yang cerdas untuk mengukur jangkauan (buffer), kepadatan area, dan efisiensi jarak tempuh antar fasilitas. Oleh karena itu, Tugas Akhir ini merancang "Sistem Informasi Geografis dan Analisis Spasial Satuan Pendidikan di Kecamatan Medan Johor" untuk mempermudah akses informasi tersebut secara publik.

### 1.2 Rumusan Masalah
1. Bagaimana merancang dan membangun aplikasi web SIG yang menampilkan persebaran satuan pendidikan di Kecamatan Medan Johor secara interaktif?
2. Bagaimana mengimplementasikan fungsi analisis spasial kompleks, seperti *Buffer Analysis*, *Distance Matrix*, *Polygon Area*, dan *Heatmap* menggunakan database PostgreSQL dan ekstensi PostGIS?
3. Bagaimana mengintegrasikan hasil pengolahan data geospasial *backend* ke antarmuka peta interaktif berbasis Leaflet.js?

### 1.3 Batasan Masalah
1. Sistem ini hanya memetakan 10 data sampel satuan pendidikan yang berada dalam lingkup Kecamatan Medan Johor (meliputi 6 kelurahan: Kwala Bekala, Gedung Johor, Pangkalan Masyhur, Titi Kuning, Suka Maju, dan Kedai Durian).
2. Data sekolah mencakup informasi NPSN, Nama Sekolah, Bentuk (SD, SMP, dll), Status (Negeri/Swasta), dan Titik Koordinat (Latitude & Longitude).
3. Pengolahan query spasial sepenuhnya mengandalkan fungsionalitas dari ekstensi PostGIS di PostgreSQL.

### 1.4 Tujuan Penelitian
Tujuan dari penelitian ini adalah merancang dan membangun Sistem Informasi Geografis berbasis web yang memiliki kemampuan analisis spasial untuk memetakan dan mengevaluasi persebaran satuan pendidikan di Kecamatan Medan Johor.

### 1.5 Manfaat Penelitian
1. **Bagi Masyarakat:** Memudahkan orang tua atau siswa dalam mencari sekolah terdekat berdasarkan radius posisi *real-time*.
2. **Bagi Pemerintah / Dinas Pendidikan:** Menjadi dasar pertimbangan dalam pengambilan kebijakan terkait pembangunan sekolah baru atau evaluasi pemerataan pendidikan.
3. **Bagi Akademik:** Mengaplikasikan ilmu Rekayasa Perangkat Lunak khususnya dalam pengembangan sistem web geospasial (GIS Web Programming).

---

## BAB II: LANDASAN TEORI

### 2.1 Sistem Informasi Geografis (SIG)
Sistem Informasi Geografis (SIG) adalah sistem komputer yang digunakan untuk menangkap, menyimpan, memeriksa, dan menampilkan data yang terkait dengan posisi di permukaan bumi. SIG dapat menunjukkan berbagai jenis data pada satu peta, memungkinkan pengguna melihat, menganalisis, dan memahami pola dan hubungan spasial.

### 2.2 PostgreSQL & PostGIS
**PostgreSQL** adalah sistem manajemen database relasional *open-source* (RDBMS).
**PostGIS** adalah ekstensi *open-source* untuk PostgreSQL yang menambahkan dukungan untuk objek geografis. PostGIS memungkinkan eksekusi query lokasi langsung di dalam SQL.
Fungsi kunci PostGIS yang digunakan dalam penelitian ini:
- `ST_MakePoint`: Mengkonversi data longitude dan latitude ke tipe geometri titik (*point*).
- `ST_Distance`: Menghitung jarak linier geodetic antar dua titik geometri (dalam meter).
- `ST_DWithin`: Memeriksa apakah dua objek geometri berada dalam radius jarak tertentu.
- `ST_AsGeoJSON`: Mengonversi tipe geometri PostGIS menjadi standar format GeoJSON yang mudah dikonsumsi oleh JavaScript.

### 2.3 Leaflet.js & Marker Cluster
**Leaflet.js** merupakan pustaka JavaScript *open-source* ringan untuk peta interaktif ramah seluler.
**Leaflet Marker Cluster** adalah plugin Leaflet yang memungkinkan pengelompokan banyak *marker* yang berdekatan menjadi satu *cluster icon* saat peta diperkecil (*zoom out*), untuk meningkatkan kinerja dan estetika visual UI.
**Leaflet.Heat** adalah ekstensi untuk merender *heatmap* berdasarkan tingkat kepadatan titik pada peta.

### 2.4 Node.js, Express.js, & Vanilla JS
Sistem menggunakan **Node.js** bersama **Express.js** untuk membuat API RESTful yang cepat dan *scalable*. Sedangkan sisi klien/antarmuka (frontend) dikembangkan menggunakan pendekatan **Vanilla JavaScript** (tanpa framework berat) bersama dengan **Bootstrap 5** dan CSS khusus (*Glassmorphism Design*) untuk antarmuka yang sangat responsif, modern, dan minimalis.

---

## BAB III: ANALISIS DAN PERANCANGAN SISTEM

### 3.1 Analisis Kebutuhan Sistem
**Kebutuhan Fungsional:**
1. Sistem harus menampilkan Landing Page yang informatif dan mengarahkan pengguna ke halaman peta interaktif.
2. Sistem dapat menampilkan titik lokasi sekolah pada *basemap* OpenStreetMap.
3. Pengguna dapat memfilter data berdasarkan kelurahan, jenjang pendidikan, dan status sekolah.
4. Sistem dapat mendeteksi lokasi (*geolocation*) pengguna.
5. Sistem menyediakan fungsi *Buffer Analysis* untuk mencari sekolah dalam radius meter tertentu.
6. Sistem menyediakan *Distance Matrix* antar sekolah terdekat.
7. Sistem memiliki mode tampilan *Heatmap* untuk menganalisis pemusatan sekolah.

**Kebutuhan Non-Fungsional:**
1. Respon pemuatan antarmuka Peta cepat.
2. Antarmuka berdesain adaptif / *responsive* pada perangkat seluler maupun komputer.
3. Koneksi yang stabil dengan *database pooling* PostgreSQL.

### 3.2 Arsitektur Sistem
Arsitektur aplikasi menggunakan skema arsitektur *Client-Server*:
1. **Frontend (Client-side):** Browser me-render file `map.html` dan CSS. Script `spatial.js`, `peta.js`, dll menangani *event listener* pengguna dan mengirimkan permintaan *fetch* API.
2. **Backend (Server-side):** Express.js menerima *request*, mengeksekusi routing di modul `sekolah-spasial.js`.
3. **Database (Data Layer):** Permintaan diterjemahkan ke *query SQL PostGIS*, dan mengembalikan hasil olahan jarak/kepadatan ke Backend dalam format JSON/GeoJSON.

### 3.3 Perancangan Database
Sistem memiliki dua tabel utama:
1. **Tabel `satuan_pendidikan`**
   Berisi kolom `id`, `npsn`, `nama_sek`, `bentuk`, `status`, `latitude`, `longitude`, `nama_kelurahan`, `kecamatan`, dan kolom spasial `geom` bertipe `GEOMETRY(POINT, 4326)`.
   Diberikan indeks spasial `GIST (geom)` untuk optimalisasi pencarian data lokasi (spasial).
2. **Tabel `kelurahan`**
   Tabel relasi atau data pelengkap untuk agregasi jumlah sekolah per-kelurahan. Area/Polygon kelurahan direpresentasikan dengan titik atau poligon (jika digambar menggunakan GeoJSON).

### 3.4 Perancangan Antarmuka (UI)
Antarmuka dibagi menjadi dua komponen rute besar:
1. **Landing Page (`/`)**: Layar beranda elegan (*deep space blue theme*) dengan animasi dan penjelasan singkat, bertujuan menarik dan memandu pengguna (*User Experience / UX*).
2. **Peta Interaktif (`/map`)**: Terdiri dari *Navbar*, *Sidebar* Kiri (memuat *Filter* dan Panel *Analisis Spasial*), Kanvas Peta Leaflet Utama, serta *Collapsible Data Table* di bagian bawah (menampilkan data detail & ekspor CSV).

---

## BAB IV: IMPLEMENTASI DAN PENGUJIAN

### 4.1 Implementasi Database dan Query Spasial
**Buffer Analysis Query:**
Sistem menggunakan `ST_DWithin` untuk efisiensi indeks basis data:
```sql
SELECT npsn, nama_sek, bentuk, status, 
  ST_Distance(geom::geography, ST_MakePoint($1, $2)::geography) as jarak_meter
FROM satuan_pendidikan 
WHERE ST_DWithin(geom::geography, ST_MakePoint($1, $2)::geography, $3)
ORDER BY jarak_meter ASC;
```

**Distance Matrix Query:**
Untuk mengkalkulasi matriks N×N sekolah terdekat digunakan kombinasi CROSS JOIN atau Subquery terbatas dengan `ST_Distance`.

### 4.2 Implementasi Backend
Backend menggunakan modul bawaan Node.js (`pg` untuk interaksi ke PostgreSQL). Rute `server.js` dipisah menjadi sub-modul (seperti `routes/sekolah-spasial.js`). Data respon selalu diformat menjadi JSON standar (`success`, `data`, `message`) untuk konsistensi di *frontend*.

### 4.3 Implementasi Frontend
Kode *frontend* disusun modular agar pemeliharaannya mudah:
- `assets/js/peta.js`: Konfigurasi *layer* dasar OSM, *custom icon* Leaflet, *Marker Cluster*, dan Popups.
- `assets/js/spatial.js`: Logika asinkron memanggil API `/api/spasial/*`. Termasuk menggambar layer *Circle* untuk buffer, mengolah gradien warna dari `Leaflet.Heat`, dan menggambar area kelurahan dengan `L.geoJSON`.
- `assets/css/style.css` & `landing.css`: Mengontrol *layout Flexbox*, tata letak absolut peta, dan tema transparansi modern (*glassmorphism*).

### 4.4 Pengujian (Testing)
Pengujian fungsional (*Blackbox Testing*) telah dilakukan dengan hasil sebagai berikut:
1. **Uji Buffer Analysis:** Ketika radius diatur menjadi 2000 meter dari titik tertentu, sistem sukses memunculkan lingkaran SVG di kanvas Leaflet dan menampilkan daftar sekolah yang secara aktual jarak garis lurusnya kurang dari 2 KM.
2. **Uji Heatmap:** Berdasarkan kluster lokasi SD yang paling padat di Kelurahan Kwala Bekala, lapisan warna *Heatmap* berubah memerah di titik tersebut, menandakan implementasi kepadatan poin `Leaflet.Heat` terintegrasi dengan valid terhadap array GeoJSON dari server.
3. **Uji UI/UX Responsif:** Dilihat dari simulator seluler, *sidebar* otomatis menyembunyikan panelnya (menjadi menu hamburger/toggle), mempertahankan rasio visual kanvas peta Leaflet tetap mudah disentuh pengguna *mobile*.

---

## BAB V: PENUTUP

### 5.1 Kesimpulan
Penelitian dan pengembangan proyek ini membuktikan bahwa:
1. Pembangunan Sistem Informasi Geografis (SIG) berbasis Web dengan teknologi Node.js dan Leaflet.js telah berhasil membuat proses visualisasi dan manajemen data sekolah di Kecamatan Medan Johor menjadi lebih interaktif dan sentralisasi.
2. Ekstensi PostGIS di PostgreSQL sangat mumpuni dalam menjalankan kueri kalkulasi jarak geodetic (*haversine/spheroid*) berat seperti fungsi pencarian Radius (Buffer) dan Matriks Jarak, lalu secara cepat meneruskannya ke *client web* secara asinkron (AJAX).
3. Pemisahan arsitektur antara desain *Landing Page* premium dan Panel Peta Interaktif memastikan antarmuka yang ramah (*user-friendly*) sekaligus menjaga kekayaan fungsionalitas spasial di dalamnya.

### 5.2 Saran
1. **Penambahan Data:** Data perlu diperluas cakupannya menjadi skala Kota Medan secara menyeluruh agar nilai analisis kepadatan dan pemerataan pendidikan menjadi lebih relevan bagi Pemerintah Kota.
2. **Routing / Navigasi Jalan Aktual:** Analisis saat ini masih berdasarkan jarak lurus udara (*euclidean/geodesic distance*). Penambahan engine rute lalu-lintas nyata seperti OSRM (Open Source Routing Machine) atau pgRouting akan menghasilkan prediksi jarak berkendara secara nyata.
3. **Integrasi Data Pemerintah:** Memungkinkan implementasi web *scraping* otomatis atau sinkronisasi dengan *API Dapodik Kemdikbud* agar informasi seperti jumlah siswa, guru, dan akreditasi fasilitas dapat dimasukkan sebagai parameter statistik pemfilteran di aplikasi.

---
*Laporan Tugas Akhir ini disusun secara sistematis berdasarkan pengembangan codebase aplikasi SIG Pendidikan Medan Johor. (2026, Politeknik Negeri Medan - Program Studi Teknologi Rekayasa Perangkat Lunak)*
