// ============================================================
// filter.js - Filter Sidebar, Counter, dan Statistik Ringkasan
// Bergantung pada: peta.js (allData, renderMarker)
// ============================================================

// ── Ambil & Render Statistik ───────────────────────────────────
async function loadStatistik() {
  try {
    const response = await fetch('/api/statistik');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    if (!result.success) throw new Error(result.message);

    const d = result.data;

    // Isi kartu statistik
    document.getElementById('statTotal').textContent    = d.total      ?? '–';
    document.getElementById('statNegeri').textContent   = d.negeri     ?? '–';
    document.getElementById('statSwasta').textContent   = d.swasta     ?? '–';
    document.getElementById('statKelurahan').textContent = d.per_kelurahan?.length ?? '–';

    // Render mini bar chart per kelurahan
    renderBarKelurahan(d.per_kelurahan || []);

    // Render daftar distribusi bentuk
    renderBentukList(d.per_bentuk || []);

  } catch (error) {
    console.error('❌ Error loadStatistik:', error.message);
    document.getElementById('barKelurahan').innerHTML =
      `<div class="text-danger small">Gagal memuat statistik</div>`;
  }
}

// ── Render Bar Chart Kelurahan ─────────────────────────────────
function renderBarKelurahan(data) {
  const container = document.getElementById('barKelurahan');
  if (!container || !data.length) return;

  // Cari nilai maksimum untuk menghitung lebar bar
  const maxJumlah = Math.max(...data.map(d => d.jumlah_sekolah || d.jumlah || 0));

  container.innerHTML = data.map(k => {
    const jumlah = k.jumlah_sekolah || k.jumlah || 0;
    const persen = maxJumlah > 0 ? (jumlah / maxJumlah * 100).toFixed(0) : 0;
    const nama   = k.nama_kelurahan || '';
    // Nama kelurahan disingkat jika terlalu panjang untuk tampilan
    const namaDisplay = nama.length > 16 ? nama.substring(0, 16) + '…' : nama;

    return `
      <div class="bar-row">
        <div class="bar-label" title="${nama}">${namaDisplay}</div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${persen}%"></div>
        </div>
        <div class="bar-num">${jumlah}</div>
      </div>
    `;
  }).join('');
}

// ── Render Distribusi Bentuk Sekolah ──────────────────────────
function renderBentukList(data) {
  const container = document.getElementById('bentukList');
  if (!container || !data.length) return;

  container.innerHTML = data.map(b => `
    <div class="bentuk-item">
      <span>${b.bentuk}</span>
      <span class="bentuk-badge">${b.jumlah}</span>
    </div>
  `).join('');
}

// ── Terapkan Filter ke Peta ────────────────────────────────────
function terapkanFilter() {
  // Pastikan allData sudah terisi (dari peta.js)
  if (!allData || allData.length === 0) return;

  const kelurahan = document.getElementById('filterKelurahan')?.value || 'Semua';
  const bentuk    = document.getElementById('filterBentuk')?.value    || 'Semua';
  const status    = document.querySelector('input[name="filterStatus"]:checked')?.value || 'Semua';

  // Filter data berdasarkan pilihan user
  const filtered = allData.filter(s => {
    const cocokKelurahan = kelurahan === 'Semua' || s.nama_kelurahan?.toUpperCase() === kelurahan;
    const cocokBentuk    = bentuk    === 'Semua' || s.bentuk?.toUpperCase() === bentuk;
    const cocokStatus    = status    === 'Semua' || s.status?.toUpperCase() === status;
    return cocokKelurahan && cocokBentuk && cocokStatus;
  });

  // Kirim ke peta untuk render ulang marker
  renderMarker(filtered);

  // Sinkronkan tabel dengan filter yang sama
  if (typeof renderTabel === 'function') {
    renderTabel(filtered);
  }
}

// ── Reset Semua Filter ─────────────────────────────────────────
function resetFilter() {
  document.getElementById('filterKelurahan').value = 'Semua';
  document.getElementById('filterBentuk').value    = 'Semua';
  document.querySelector('#statusSemua').checked   = true;

  // Tampilkan semua data
  renderMarker(allData);
  if (typeof renderTabel === 'function') {
    renderTabel(allData);
  }
}

// ── Event Listeners Filter ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Terapkan filter saat dropdown berubah
  document.getElementById('filterKelurahan')
    ?.addEventListener('change', terapkanFilter);
  document.getElementById('filterBentuk')
    ?.addEventListener('change', terapkanFilter);

  // Terapkan filter saat radio status berubah
  document.querySelectorAll('input[name="filterStatus"]')
    .forEach(radio => radio.addEventListener('change', terapkanFilter));

  // Tombol reset filter
  document.getElementById('btnResetFilter')
    ?.addEventListener('click', resetFilter);

  // Muat statistik dari API
  loadStatistik();

  // Muat ulang statistik 2 detik setelah halaman siap
  // (peta.js mungkin belum selesai fetch saat ini)
  setTimeout(loadStatistik, 2000);
});
