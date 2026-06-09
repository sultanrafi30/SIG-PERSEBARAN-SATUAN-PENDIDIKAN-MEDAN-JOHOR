// ============================================================
// lokasi.js - Fitur Lokasi Pengguna + Haversine Distance
// Bergantung pada: peta.js (map, allData)
// ============================================================

// ── State lokasi user ─────────────────────────────────────────
let userMarker = null;  // Marker posisi user
let userCircle = null;  // Lingkaran radius 1km
let userLocation = null; // Menyimpan lokasi user saat ini untuk dipakai fitur lain
let sekolahTerdekat = []; // Menyimpan hasil spasial query

// ── Rumus Haversine ───────────────────────────────────────────
// Menghitung jarak (meter) antara 2 titik koordinat di bumi
function hitungJarakHaversine(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Radius bumi dalam meter
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Jarak dalam meter
}

// ── Format Jarak ke String ────────────────────────────────────
// Tampilkan meter jika < 1000, kilometer jika >= 1000
function formatJarak(meter) {
  if (meter < 1000) {
    return `${Math.round(meter)} m`;
  }
  return `${(meter / 1000).toFixed(1)} km`;
}

// ── Cari Sekolah Terdekat via API Spasial ──────────────────────
// Menggunakan PostGIS ST_DWithin untuk query yang lebih akurat
async function cariSekolahTerdekatSpasial(userLat, userLng, radiusMeter = 2000) {
  try {
    const response = await fetch(
      `/api/spasial/terdekat?lat=${userLat}&lng=${userLng}&radius=${radiusMeter}`
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const result = await response.json();
    if (!result.success) throw new Error(result.message || 'Gagal query spasial');
    
    sekolahTerdekat = result.data || [];
    console.log(`✅ Found ${sekolahTerdekat.length} schools via PostGIS (radius ${radiusMeter}m)`);
    return sekolahTerdekat;
  } catch (error) {
    console.error('❌ Error cariSekolahTerdekatSpasial:', error.message);
    // Fallback: gunakan Haversine jika API gagal
    return cariSekolahTerdekatHaversine(userLat, userLng);
  }
}

// ── Cari Sekolah Terdekat via Haversine (Fallback) ──────────────
function cariSekolahTerdekatHaversine(userLat, userLng) {
  if (!allData || allData.length === 0) return [];

  const result = allData
    .map(s => ({
      ...s,
      jarak_meter: hitungJarakHaversine(userLat, userLng, s.latitude, s.longitude)
    }))
    .sort((a, b) => a.jarak_meter - b.jarak_meter)
    .slice(0, 5); // Return 5 terdekat

  return result;
}

// ── Buat Icon Marker User (pulsing) ───────────────────────────
function buatIconUserLocation() {
  return L.divIcon({
    className: '',
    html: '<div class="user-location-marker"></div>',
    iconSize:   [14, 14],
    iconAnchor: [7, 7],
    popupAnchor:[0, -10]
  });
}

// ── Tampilkan Lokasi User di Peta ─────────────────────────────
async function tampilkanLokasiUser(lat, lng) {
  // Simpan lokasi user global untuk fitur lain
  userLocation = { lat, lng };

  // Hapus marker dan lingkaran lama jika ada
  if (userMarker) { map.removeLayer(userMarker); userMarker = null; }
  if (userCircle) { map.removeLayer(userCircle); userCircle = null; }

  // Buat marker pulsing di posisi user
  userMarker = L.marker([lat, lng], {
    icon: buatIconUserLocation(),
    zIndexOffset: 1000
  }).addTo(map);

  // Buat lingkaran radius 2km berwarna biru transparan
  userCircle = L.circle([lat, lng], {
    radius:      2000,
    color:       '#4285f4',
    fillColor:   '#4285f4',
    fillOpacity: 0.08,
    weight:      2,
    dashArray:   '6, 4'
  }).addTo(map);

  // Cari sekolah terdekat via API Spasial PostGIS
  const terdekatList = await cariSekolahTerdekatSpasial(lat, lng, 2000);
  const terdekat = terdekatList.length > 0 ? terdekatList[0] : null;
  
  // Update allData dengan jarak_meter dari setiap sekolah untuk ditampilkan di tabel
  if (typeof allData !== 'undefined' && allData) {
    allData.forEach(sekolah => {
      const found = terdekatList.find(t => t.id === sekolah.id);
      if (found) {
        sekolah.jarak_meter = found.jarak_meter;
      }
    });
    // Sort by jarak
    allData.sort((a, b) => {
      const jarakA = a.jarak_meter || Infinity;
      const jarakB = b.jarak_meter || Infinity;
      return jarakA - jarakB;
    });
  }
  
  // Update tabel jika sedang dibuka
  if (typeof currentTableData !== 'undefined' && currentTableData.length > 0) {
    renderTabel(currentTableData);
  }

  // Buat konten popup untuk marker user
  let popupContent = `
    <div style="min-width:200px;">
      <div class="popup-header" style="color:#4285f4;">
        📍 Lokasi Anda
      </div>
      <div style="font-size:.78rem; color:#555; margin-bottom:8px;">
        <b>Koordinat:</b><br>
        ${lat.toFixed(6)}, ${lng.toFixed(6)}
      </div>
  `;

  if (terdekat) {
    popupContent += `
      <div style="font-size:.78rem; background:#e8f4fd; padding:6px 8px; border-radius:6px; border-left:3px solid #4285f4;">
        <b>🏫 Sekolah Terdekat (PostGIS):</b><br>
        <span style="font-weight:600;">${terdekat.nama_sek}</span><br>
        <span style="color:#4285f4; font-weight:700;">📏 ${formatJarak(terdekat.jarak_meter)}</span>
        dari lokasi Anda
      </div>
    `;
  }

  // Tampilkan hasil query spasial (jika ada)
  if (terdekatList && terdekatList.length > 0) {
    popupContent += `
      <div style="font-size:.74rem; margin-top:8px;">
        <b style="color:#555;">5 Sekolah Terdekat (PostGIS):</b>
        <ol style="margin:4px 0 0 16px; padding:0; color:#333;">
          ${terdekatList.slice(0, 5).map(s => `<li>${s.nama_sek} <span style="color:#4285f4;">(${formatJarak(s.jarak_meter)})</span></li>`).join('')}
        </ol>
      </div>
      <div style="font-size:.72rem; color:#666; margin-top:6px; font-style:italic;">
        ⚡ Data dari PostGIS ST_DWithin (lebih akurat)
      </div>
    `;
  }

  popupContent += `</div>`;

  // Bind dan buka popup
  userMarker.bindPopup(popupContent, { maxWidth: 280 }).openPopup();

  // Zoom ke posisi user
  map.setView([lat, lng], 15, { animate: true });
}

// ── Handler Tombol "Lokasi Saya" ──────────────────────────────
function handleLokasiSaya() {
  const btn = document.getElementById('btnLokasiSaya');
  if (!btn) return;

  // Cek dukungan Geolocation API
  if (!navigator.geolocation) {
    alert('Browser Anda tidak mendukung fitur Geolocation.');
    return;
  }

  // Ubah tampilan tombol saat loading
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Mencari...`;

  // Minta izin lokasi
  navigator.geolocation.getCurrentPosition(
    // Berhasil mendapat lokasi
    (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      tampilkanLokasiUser(lat, lng);

      // Kembalikan tampilan tombol
      btn.disabled = false;
      btn.innerHTML = `<i class="bi bi-crosshair2 me-1"></i>Lokasi Saya`;
    },
    // Gagal / ditolak
    (error) => {
      btn.disabled = false;
      btn.innerHTML = `<i class="bi bi-crosshair2 me-1"></i>Lokasi Saya`;

      let pesan = 'Gagal mendapatkan lokasi.';
      switch (error.code) {
        case error.PERMISSION_DENIED:
          pesan = 'Izin lokasi ditolak. Mohon izinkan akses lokasi di browser.';
          break;
        case error.POSITION_UNAVAILABLE:
          pesan = 'Informasi lokasi tidak tersedia.';
          break;
        case error.TIMEOUT:
          pesan = 'Waktu permintaan lokasi habis. Coba lagi.';
          break;
      }
      alert(pesan);
    },
    // Opsi: akurasi tinggi, timeout 10 detik
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// ── Ekspor fungsi global untuk dipakai di file lain ──────────────
window.userLocation = userLocation;
window.sekolahTerdekat = sekolahTerdekat;
window.cariSekolahTerdekatSpasial = cariSekolahTerdekatSpasial;

// ── Event Listener ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnLokasiSaya')
    ?.addEventListener('click', handleLokasiSaya);
});
