// ============================================================
// peta.js - Inisialisasi Leaflet Map, Marker, Popup, dan Layer
// SIG Satuan Pendidikan Kecamatan Medan Johor
// ============================================================

// ── State Global ──────────────────────────────────────────────
// Variabel-variabel ini diakses oleh file JS lainnya (filter, tabel, lokasi)
let map; // Objek map Leaflet
let allData = []; // Semua data sekolah dari API
let markerClusterGroup; // Layer cluster marker
let markerMap = {}; // Map: id sekolah → objek marker (untuk fly-to dari tabel)

// ── Fungsi Warna Marker berdasarkan Bentuk Sekolah ────────────
function getWarnaBentuk(bentuk) {
  const b = (bentuk || "").toUpperCase();
  if (["SMA", "SMK", "MA", "MAK"].includes(b)) return "#e74c3c"; // Merah  - Menengah Atas
  if (["SMP", "MTS"].includes(b)) return "#3498db"; // Biru   - Menengah Pertama
  if (["SD", "MI"].includes(b)) return "#27ae60"; // Hijau  - Dasar
  if (["TK", "RA", "KB", "BA"].includes(b)) return "#f39c12"; // Kuning - PAUD
  return "#9b59b6"; // Ungu - PKBM/Kursus/Lainnya
}

// ── Buat Konten Popup HTML ─────────────────────────────────────
function buatPopupHTML(s) {
  const badgeStatus =
    s.status === "NEGERI"
      ? `<span class="badge-negeri">${s.status}</span>`
      : `<span class="badge-swasta">${s.status}</span>`;

  return `
    <div style="min-width:240px; max-width:280px;">
      <div class="popup-header">${s.nama_sek}</div>
      <table class="popup-table">
        <tr><td>NPSN</td><td>${s.npsn || "–"}</td></tr>
        <tr><td>Bentuk</td><td>${s.bentuk || "–"} ${s.jenjang ? "— " + s.jenjang : ""}</td></tr>
        <tr><td>Status</td><td>${badgeStatus}</td></tr>
        <tr><td>Kelurahan</td><td>${s.nama_kelurahan || "–"}, ${s.kecamatan || "–"}</td></tr>
        <tr><td>Alamat</td><td>${s.alamat || "–"}</td></tr>
        <tr><td>Jalur</td><td>${s.jalur || "–"}</td></tr>
        <tr><td>Pembina</td><td>${s.pembina || "–"}</td></tr>
        ${s.ket ? `<tr><td>Ket</td><td>${s.ket}</td></tr>` : ""}
      </table>
      <a class="popup-gmaps"
         href="https://maps.google.com?q=${s.latitude},${s.longitude}"
         target="_blank" rel="noopener">
        📍 Lihat di Google Maps
      </a>
    </div>
  `;
}

// ── Render Marker ke Peta ──────────────────────────────────────
// data: array sekolah yang akan ditampilkan (bisa hasil filter)
function renderMarker(data) {
  // Hapus semua marker lama
  markerClusterGroup.clearLayers();
  markerMap = {};

  if (!data || data.length === 0) return;

  // Buat marker untuk setiap sekolah
  data.forEach((sekolah) => {
    const warna = getWarnaBentuk(sekolah.bentuk);

    // Buat circleMarker
    const marker = L.circleMarker([sekolah.latitude, sekolah.longitude], {
      radius: 8,
      fillColor: warna,
      color: "#ffffff",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.9,
    });

    // Tooltip: tampil nama saat hover
    marker.bindTooltip(sekolah.nama_sek, {
      permanent: false,
      direction: "top",
      offset: [0, -8],
      className: "leaflet-tooltip",
    });

    // Popup: tampil detail saat klik
    marker.bindPopup(buatPopupHTML(sekolah), {
      maxWidth: 300,
      className: "custom-popup",
    });

    // Simpan referensi marker berdasarkan id sekolah
    markerMap[sekolah.id] = marker;

    // Tambahkan ke cluster group
    markerClusterGroup.addLayer(marker);
  });

  // Sesuaikan zoom peta ke semua marker yang ditampilkan
  if (markerClusterGroup.getLayers().length > 0) {
    try {
      map.fitBounds(markerClusterGroup.getBounds().pad(0.1));
    } catch (e) {
      /* Abaikan error bounds jika hanya 1 marker */
    }
  }

  // Update counter di sidebar
  updateCounter(data.length, allData.length);
}

// ── Update Counter Badge ───────────────────────────────────────
function updateCounter(tampil, total) {
  const el = document.getElementById("counterBadge");
  if (el) {
    el.textContent = `Menampilkan ${tampil} dari ${total} sekolah`;
  }
}

// ── Fly To Marker (dipanggil dari tabel.js) ───────────────────
function flyToMarker(id) {
  const marker = markerMap[id];
  if (!marker) return;

  // Zoom ke lokasi marker
  const latlng = marker.getLatLng();
  map.setView(latlng, 17, { animate: true });

  // Buka popup
  setTimeout(() => {
    marker.openPopup();
  }, 400);
}

// ── Inisialisasi Peta Utama ────────────────────────────────────
async function initPeta() {
  // Buat objek map Leaflet
  // Titik tengah: koordinat pusat Kecamatan Medan Johor
  map = L.map("map", {
    center: [3.5279, 98.6741],
    zoom: 13,
    zoomControl: true,
  });

  // Basemap OpenStreetMap (gratis, tanpa API key)
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);

  // Tambahkan scale bar
  L.control.scale({ imperial: false, metric: true }).addTo(map);

  // Buat cluster group untuk mengelompokkan marker berdekatan
  markerClusterGroup = L.markerClusterGroup({
    maxClusterRadius: 40,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
  });
  map.addLayer(markerClusterGroup);

  // Ambil data dari API backend
  await loadDataSekolah();
}

// ── Ambil Data dari API ────────────────────────────────────────
async function loadDataSekolah() {
  const loadingEl = document.getElementById("mapLoading");

  try {
    // Tampilkan overlay loading
    if (loadingEl) loadingEl.classList.remove("hidden");

    const response = await fetch("/api/sekolah");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const result = await response.json();

    if (!result.success) throw new Error(result.message || "Gagal memuat data");

    // Simpan ke state global
    allData = result.data;

    // Tampilkan semua marker
    renderMarker(allData);

    console.log(`✅ Berhasil memuat ${allData.length} sekolah`);

    // Initialize spatial features setelah data siap
    if (typeof initSpatialFeatures === "function") {
      initSpatialFeatures();
    }
  } catch (error) {
    console.error("❌ Error loadDataSekolah:", error.message);
    // Tampilkan pesan error di overlay loading
    if (loadingEl) {
      loadingEl.innerHTML = `
        <div class="text-danger text-center">
          <i class="bi bi-exclamation-circle fs-3"></i>
          <div class="mt-2">Gagal memuat data</div>
          <div class="small">${error.message}</div>
          <button class="btn btn-sm btn-primary mt-3" onclick="loadDataSekolah()">
            Coba Lagi
          </button>
        </div>
      `;
      return;
    }
  } finally {
    // Sembunyikan loading overlay
    if (loadingEl) loadingEl.classList.add("hidden");
  }
}

// ── Jalankan saat DOM siap ─────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initPeta();

  // Toggle sidebar
  const btnToggle = document.getElementById("btnToggleSidebar");
  const sidebar = document.getElementById("sidebar");
  if (btnToggle && sidebar) {
    btnToggle.addEventListener("click", () => {
      sidebar.classList.toggle("hidden");
      // Invalidate peta agar tile tidak rusak saat sidebar dibuka/tutup
      setTimeout(() => map && map.invalidateSize(), 310);
    });
  }
});
