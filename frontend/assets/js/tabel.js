// ============================================================
// tabel.js - Panel Tabel Data: Render, Search, Export CSV
// Bergantung pada: peta.js (allData, flyToMarker)
// ============================================================

// ── State tabel ───────────────────────────────────────────────
let currentTableData = []; // Data yang sedang ditampilkan di tabel

// ── Render Tabel ──────────────────────────────────────────────
function renderTabel(data) {
  currentTableData = data || [];
  const tbody    = document.getElementById('tableBody');
  const counter  = document.getElementById('tableCounter');

  if (!tbody) return;

  // Update counter
  if (counter) {
    counter.textContent = `${currentTableData.length} sekolah ditampilkan`;
  }

  // Kosong?
  if (currentTableData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center py-3 text-muted">
          <i class="bi bi-inbox me-2"></i>Tidak ada data yang sesuai filter
        </td>
      </tr>`;
    return;
  }

  // Render baris tabel
  tbody.innerHTML = currentTableData.map((s, i) => {
    const badgeStatus = s.status === 'NEGERI'
      ? `<span class="badge bg-success">${s.status}</span>`
      : `<span class="badge bg-danger">${s.status}</span>`;

    const badgeBentuk = `<span class="badge bg-secondary">${s.bentuk || '–'}</span>`;
    
    // Kolom jarak (jika user sudah klik Lokasi Saya)
    let jarakCol = '–';
    if (typeof userLocation !== 'undefined' && userLocation && s.jarak_meter) {
      const jarak = s.jarak_meter;
      jarakCol = jarak < 1000 
        ? `<span style="color:#4285f4; font-weight:600;">${Math.round(jarak)} m</span>`
        : `<span style="color:#4285f4; font-weight:600;">${(jarak/1000).toFixed(2)} km</span>`;
    }

    return `
      <tr data-id="${s.id}" class="table-row-clickable">
        <td>${i + 1}</td>
        <td><code style="font-size:.72rem">${s.npsn || '–'}</code></td>
        <td class="fw-semibold">${s.nama_sek || '–'}</td>
        <td>${badgeBentuk}</td>
        <td>${badgeStatus}</td>
        <td>${s.nama_kelurahan || '–'}</td>
        <td style="max-width:140px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"
            title="${s.alamat || ''}">${s.alamat || '–'}</td>
        <td style="text-align:center; color:#4285f4; font-weight:600;">${jarakCol}</td>
        <td>
          <button class="btn btn-primary btn-sm py-0 px-2 btn-zoom"
                  data-id="${s.id}" title="Zoom ke peta">
            <i class="bi bi-geo-alt-fill"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');


  // Event: klik baris atau tombol zoom → fly ke marker di peta
  tbody.querySelectorAll('tr[data-id]').forEach(row => {
    row.addEventListener('click', (e) => {
      const id = parseInt(row.dataset.id);
      flyToMarker(id);

      // Tutup panel tabel agar peta terlihat
      const content = document.getElementById('tableContent');
      if (content && content.style.display !== 'none') {
        toggleTabel();
      }
    });
  });
}

// ── Toggle Panel Tabel (show/hide) ────────────────────────────
function toggleTabel() {
  const content  = document.getElementById('tableContent');
  const chevron  = document.getElementById('tableChevron');
  const toggleEl = document.getElementById('tableToggle');

  if (!content) return;

  const isHidden = content.style.display === 'none' || !content.style.display;

  if (isHidden) {
    // Buka panel tabel
    content.style.display = 'flex';
    if (chevron) chevron.className = 'bi bi-chevron-down ms-2';

    // Isi tabel dengan allData jika belum ada data
    if (currentTableData.length === 0 && typeof allData !== 'undefined') {
      renderTabel(allData);
    }

    // Adjust tinggi layout peta
    document.querySelector('.main-layout').style.height =
      `calc(100vh - var(--navbar-height) - var(--table-panel-toggle) - 280px)`;

  } else {
    // Tutup panel tabel
    content.style.display = 'none';
    if (chevron) chevron.className = 'bi bi-chevron-up ms-2';

    // Kembalikan tinggi layout peta
    document.querySelector('.main-layout').style.height =
      `calc(100vh - var(--navbar-height) - var(--table-panel-toggle))`;
  }

  // Refresh peta agar tile tidak rusak
  setTimeout(() => {
    if (typeof map !== 'undefined' && map) map.invalidateSize();
  }, 310);
}

// ── Pencarian Realtime di Tabel ───────────────────────────────
function searchTabel(keyword) {
  const kw    = keyword.toLowerCase().trim();
  const tbody = document.getElementById('tableBody');
  if (!tbody) return;

  // Ambil semua baris, sembunyikan yang tidak cocok
  const rows = tbody.querySelectorAll('tr[data-id]');
  let tampil = 0;

  rows.forEach(row => {
    const nama = row.querySelector('td:nth-child(3)')?.textContent?.toLowerCase() || '';
    if (nama.includes(kw)) {
      row.style.display = '';
      tampil++;
    } else {
      row.style.display = 'none';
    }
  });

  // Update counter
  const counter = document.getElementById('tableCounter');
  if (counter) {
    counter.textContent = kw
      ? `${tampil} dari ${currentTableData.length} sekolah`
      : `${currentTableData.length} sekolah ditampilkan`;
  }
}

// ── Export CSV ────────────────────────────────────────────────
function exportCSV() {
  if (!currentTableData.length) {
    alert('Tidak ada data untuk diekspor.');
    return;
  }

  // Header kolom CSV
  const header = ['No', 'NPSN', 'Nama Sekolah', 'Bentuk', 'Jenjang',
                   'Status', 'Jalur', 'Pembina', 'Kelurahan', 'Kecamatan',
                   'Alamat', 'Latitude', 'Longitude', 'Keterangan'];

  // Baris data
  const rows = currentTableData.map((s, i) => [
    i + 1,
    s.npsn         || '',
    `"${(s.nama_sek || '').replace(/"/g, '""')}"`,
    s.bentuk        || '',
    s.jenjang       || '',
    s.status        || '',
    s.jalur         || '',
    s.pembina       || '',
    s.nama_kelurahan || '',
    s.kecamatan     || '',
    `"${(s.alamat || '').replace(/"/g, '""')}"`,
    s.latitude      || '',
    s.longitude     || '',
    `"${(s.ket || '').replace(/"/g, '""')}"`
  ]);

  // Gabungkan header + rows
  const csvContent = [header, ...rows]
    .map(r => r.join(','))
    .join('\n');

  // Tambahkan BOM agar Excel membaca UTF-8 dengan benar
  const BOM  = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);

  // Trigger download
  const a = document.createElement('a');
  a.href     = url;
  a.download = `sig_satuan_pendidikan_medan_johor_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Event Listeners ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Toggle panel tabel saat klik bar judul
  document.getElementById('tableToggle')
    ?.addEventListener('click', toggleTabel);

  // Search realtime
  document.getElementById('tableSearch')
    ?.addEventListener('input', e => searchTabel(e.target.value));

  // Tombol Export CSV
  document.getElementById('btnExportCSV')
    ?.addEventListener('click', exportCSV);
});
