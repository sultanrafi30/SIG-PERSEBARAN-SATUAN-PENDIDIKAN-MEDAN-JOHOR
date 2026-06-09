// ============================================================
// spatial.js - Fitur Analisis Spasial Lanjutan
// - Buffer/Radius Analysis
// - Distance Matrix
// - Area/Polygon Analysis
// - Heatmap Visualization
// ============================================================

// ── State Global ──────────────────────────────────────────────
let spatialState = {
  bufferRadius: 1000, // Radius buffer dalam meter
  bufferCircle: null, // Circle layer
  distanceMatrixData: null, // Data distance matrix
  areaAnalysisData: null, // Data analisis area
  heatmapLayer: null, // Leaflet heatmap layer
  kelurahanLayer: null, // Polygon kelurahan layer
};

// ============================================================
// 1. BUFFER / RADIUS ANALYSIS
// ============================================================

// ── Ambil data buffer dari API dan tampilkan ─────────────────
async function loadBufferAnalysis(lat, lng, radiusMeters = null) {
  try {
    let radius = radiusMeters || spatialState.bufferRadius;
    const initialRadius = radius;
    let result = null;
    let expanded = false;

    // Coba dengan radius awal
    let response = await fetch(
      `/api/spasial/buffer?lat=${lat}&lng=${lng}&radius=${radius}`,
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    result = await response.json();
    if (!result.success) throw new Error(result.message);

    // Jika tidak ada sekolah, auto-expand radius
    if (result.total === 0) {
      console.log(
        `⚠️  Tidak ada sekolah dalam radius ${radius}m, mencoba expand...`,
      );

      // Coba radius 2km, 5km, 10km secara bertahap
      const radiusOptions = [2000, 5000, 10000, 20000];

      for (const newRadius of radiusOptions) {
        if (result.total > 0) break; // Jika sudah ada hasil, stop

        console.log(`🔄 Mencoba expand radius ke ${newRadius}m...`);
        response = await fetch(
          `/api/spasial/buffer?lat=${lat}&lng=${lng}&radius=${newRadius}`,
        );
        if (!response.ok) continue;

        result = await response.json();
        if (result.success && result.total > 0) {
          radius = newRadius;
          expanded = true;
          console.log(
            `✅ Menemukan ${result.total} sekolah dengan radius ${newRadius}m`,
          );
          break;
        }
      }
    }

    // Tampilkan hasil dengan indikasi expansion jika ada
    displayBufferResults(result, expanded, initialRadius, radius);

    // Tampilkan circle di peta
    drawBufferCircle(lat, lng, radius);

    console.log(
      `✅ Buffer analysis: ${result.total} sekolah dalam radius ${radius}m`,
    );
    return result;
  } catch (error) {
    console.error("❌ Error loadBufferAnalysis:", error.message);
    showAlert("Gagal memuat analisis buffer", "danger");
  }
}

// ── Gambar lingkaran buffer di peta ───────────────────────────
function drawBufferCircle(lat, lng, radiusMeters) {
  // Hapus circle lama jika ada
  if (spatialState.bufferCircle) {
    map.removeLayer(spatialState.bufferCircle);
  }

  // Buat circle baru
  spatialState.bufferCircle = L.circle([lat, lng], {
    radius: radiusMeters,
    color: "#3498db",
    weight: 2,
    opacity: 0.6,
    fill: true,
    fillColor: "#3498db",
    fillOpacity: 0.1,
  }).addTo(map);

  // Marker di pusat buffer
  const markerCenter = L.marker([lat, lng], {
    icon: L.divIcon({
      className: "buffer-center-marker",
      html: '<div style="width:12px;height:12px;background:#3498db;border:2px solid white;border-radius:50%;box-shadow:0 0 4px rgba(0,0,0,0.3);"></div>',
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    }),
  }).addTo(map);
}

// ── Tampilkan hasil buffer di panel info ──────────────────────
function displayBufferResults(
  data,
  isExpanded = false,
  initialRadius = null,
  currentRadius = null,
) {
  const panel = document.getElementById("spatialInfoPanel");
  if (!panel) return;

  const radius = currentRadius || data.radius_meter;
  const hasResults = data.total > 0;

  // Jika tidak ada hasil, tampilkan pesan dan saran
  if (!hasResults) {
    const html = `
      <div class="spatial-result-card">
        <h5 class="mb-3">
          <i class="bi bi-circle me-2"></i>Buffer Analysis
        </h5>
        <div class="alert alert-warning mb-3">
          <i class="bi bi-exclamation-triangle me-2"></i>
          <strong>Tidak ada sekolah ditemukan</strong><br>
          <small>Lokasi Anda terlalu jauh dari sekolah manapun. Coba perluas radius pencarian.</small>
        </div>

        <div class="spatial-result-stat mb-3">
          <div class="stat-row">
            <span>Radius Saat Ini:</span>
            <strong>${(radius / 1000).toFixed(1)} km</strong>
          </div>
        </div>

        <div class="mb-3">
          <h6 class="text-muted small mb-2">Coba Perluas Radius:</h6>
          <div class="d-grid gap-2">
            <button class="btn btn-sm btn-outline-primary" onclick="expandBufferRadius(userLocation.lat, userLocation.lng, 2000)">
              → 2 km
            </button>
            <button class="btn btn-sm btn-outline-primary" onclick="expandBufferRadius(userLocation.lat, userLocation.lng, 5000)">
              → 5 km
            </button>
            <button class="btn btn-sm btn-outline-primary" onclick="expandBufferRadius(userLocation.lat, userLocation.lng, 10000)">
              → 10 km
            </button>
          </div>
        </div>

        <div class="alert alert-info small mb-0">
          <i class="bi bi-info-circle me-2"></i>
          <strong>Saran:</strong> Cek apakah lokasi Anda sudah benar. Gunakan tombol 
          <span class="badge bg-primary">📍 Lokasi Saya</span> untuk refresh lokasi.
        </div>
      </div>
    `;
    panel.innerHTML = html;
    return;
  }

  // Jika ada hasil, tampilkan normal
  const html = `
    <div class="spatial-result-card">
      <h5 class="mb-3">
        <i class="bi bi-circle me-2"></i>Buffer Analysis
      </h5>
      
      ${
        isExpanded
          ? `
        <div class="alert alert-info mb-3 p-2">
          <small>
            <i class="bi bi-info-circle me-1"></i>
            Radius diperluas dari ${(initialRadius / 1000).toFixed(1)} km menjadi ${(radius / 1000).toFixed(1)} km untuk menemukan sekolah terdekat.
          </small>
        </div>
      `
          : ""
      }

      <div class="spatial-result-stat">
        <div class="stat-row">
          <span>Radius:</span>
          <strong>${(radius / 1000).toFixed(1)} km</strong>
        </div>
        <div class="stat-row">
          <span>Total Sekolah:</span>
          <strong>${data.total}</strong>
        </div>
      </div>

      <div class="mt-3">
        <h6 class="text-muted small">Distribusi Bentuk:</h6>
        ${Object.entries(data.statistik_bentuk || {})
          .map(
            ([bentuk, count]) => `
          <div class="small d-flex justify-content-between py-1">
            <span>${bentuk}</span>
            <strong>${count}</strong>
          </div>
        `,
          )
          .join("")}
      </div>

      <div class="mt-3 spatial-result-list">
        <h6 class="text-muted small mb-2">Sekolah Terdekat:</h6>
        ${(data.data || [])
          .slice(0, 5)
          .map(
            (s, idx) => `
          <div class="small py-1 border-bottom">
            <div class="d-flex justify-content-between">
              <strong>${s.nama_sek}</strong>
              <span class="badge bg-info">${(s.jarak_meter / 1000).toFixed(2)} km</span>
            </div>
            <div class="text-muted small">${s.nama_kelurahan}</div>
          </div>
        `,
          )
          .join("")}
      </div>

      <div class="mt-3 small">
        <button class="btn btn-sm btn-outline-secondary w-100" onclick="adjustBufferRadius()">
          ⚙️ Sesuaikan Radius Custom
        </button>
      </div>
    </div>
  `;

  panel.innerHTML = html;
}

// ============================================================
// 2. DISTANCE MATRIX
// ============================================================

// ── Ambil distance matrix dari API ────────────────────────────
async function loadDistanceMatrix(limitSekolah = 10) {
  try {
    const response = await fetch(
      `/api/spasial/jarak-matrix?limit=${limitSekolah}`,
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const result = await response.json();
    if (!result.success) throw new Error(result.message);

    spatialState.distanceMatrixData = result.data;

    // Format dan tampilkan di modal
    displayDistanceMatrix(result.data);

    console.log(`✅ Distance matrix loaded: ${result.total_sekolah} sekolah`);
    return result;
  } catch (error) {
    console.error("❌ Error loadDistanceMatrix:", error.message);
    showAlert("Gagal memuat distance matrix", "danger");
  }
}

// ── Tampilkan distance matrix sebagai tabel ───────────────────
function displayDistanceMatrix(matrixData) {
  const panel = document.getElementById("spatialInfoPanel");
  if (!panel) return;

  const schools = Object.keys(matrixData);
  const htmlRows = schools
    .map((fromId) => {
      const fromSchool = matrixData[fromId];
      const targets = fromSchool.targets.slice(0, 3); // Top 3 terdekat
      return `
      <div class="mb-3 p-2 border rounded" style="background:#f8f9fa;">
        <div class="fw-bold small">${fromSchool.nama}</div>
        ${targets
          .map(
            (t) => `
          <div class="small text-muted d-flex justify-content-between py-1">
            <span>→ ${t.nama}</span>
            <span class="badge bg-secondary">${(t.jarak_meter / 1000).toFixed(2)} km</span>
          </div>
        `,
          )
          .join("")}
      </div>
    `;
    })
    .join("");

  const html = `
    <div class="spatial-result-card">
      <h5 class="mb-3">
        <i class="bi bi-diagram-3 me-2"></i>Distance Matrix
      </h5>
      <div class="small text-muted mb-3">
        Jarak antar sekolah (top 3 terdekat):
      </div>
      <div style="max-height:400px; overflow-y:auto;">
        ${htmlRows}
      </div>
    </div>
  `;

  panel.innerHTML = html;
}

// ============================================================
// 3. AREA / POLYGON ANALYSIS
// ============================================================

// ── Ambil statistik per kelurahan (polygon analysis) ──────────
async function loadAreaAnalysis() {
  try {
    const response = await fetch("/api/spasial/statistik-kelurahan");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const result = await response.json();
    if (!result.success) throw new Error(result.message);

    spatialState.areaAnalysisData = result.data;

    // Tampilkan statistik per area
    displayAreaAnalysis(result.data);

    // Load dan tampilkan polygon layer
    await loadKelurahanGeoJSON();

    console.log(`✅ Area analysis loaded: ${result.total_kelurahan} kelurahan`);
    return result;
  } catch (error) {
    console.error("❌ Error loadAreaAnalysis:", error.message);
    showAlert("Gagal memuat analisis area", "danger");
  }
}

// ── Tampilkan statistik area/kelurahan ────────────────────────
function displayAreaAnalysis(areaData) {
  const panel = document.getElementById("spatialInfoPanel");
  if (!panel) return;

  const html = `
    <div class="spatial-result-card">
      <h5 class="mb-3">
        <i class="bi bi-map me-2"></i>Analisis Per Kelurahan
      </h5>
      <div style="max-height:400px; overflow-y:auto;">
        ${areaData
          .map(
            (area) => `
          <div class="mb-2 p-2 border rounded" style="background:#f8f9fa;">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="fw-bold small">${area.nama_kelurahan}</div>
                <div class="text-muted small">${area.kecamatan}</div>
              </div>
              <span class="badge bg-primary">${area.jumlah_sekolah}</span>
            </div>
            <div class="mt-2 small text-muted">
              <span class="me-2">
                <i class="bi bi-building text-success"></i> Negeri: <strong>${area.negeri}</strong>
              </span>
              <span>
                <i class="bi bi-shop text-danger"></i> Swasta: <strong>${area.swasta}</strong>
              </span>
            </div>
            ${
              area.sekolah_list && area.sekolah_list.length > 0
                ? `
              <div class="mt-2 small">
                <button class="btn btn-link btn-sm p-0" onclick="toggleAreaDetail(${area.id})">
                  Lihat ${area.sekolah_list.length} sekolah <i class="bi bi-chevron-right"></i>
                </button>
                <div id="detail-area-${area.id}" style="display:none;" class="mt-2">
                  ${area.sekolah_list
                    .map(
                      (s) => `
                    <div class="py-1 border-bottom">• ${s.nama_sek} (${s.bentuk})</div>
                  `,
                    )
                    .join("")}
                </div>
              </div>
            `
                : ""
            }
          </div>
        `,
          )
          .join("")}
      </div>
    </div>
  `;

  panel.innerHTML = html;
}

// ── Toggle detail area ────────────────────────────────────────
function toggleAreaDetail(areaId) {
  const detail = document.getElementById(`detail-area-${areaId}`);
  if (detail) {
    detail.style.display = detail.style.display === "none" ? "block" : "none";
  }
}

// ── Load polygon kelurahan dari API ───────────────────────────
async function loadKelurahanGeoJSON() {
  try {
    const response = await fetch("/api/spasial/kelurahan-geojson");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const result = await response.json();
    if (!result.success) throw new Error(result.message);

    // Hapus layer lama jika ada
    if (spatialState.kelurahanLayer) {
      map.removeLayer(spatialState.kelurahanLayer);
    }

    // Tambahkan layer polygon/point baru
    spatialState.kelurahanLayer = L.geoJSON(result.data, {
      style: function () {
        return {
          color: "#9370db",
          weight: 2,
          opacity: 0.5,
          fillOpacity: 0.1,
        };
      },
      pointToLayer: function (feature, latlng) {
        return L.circleMarker(latlng, {
          radius: 8,
          fillColor: "#9370db",
          color: "#fff",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.7,
        });
      },
      onEachFeature: function (feature, layer) {
        const props = feature.properties;
        const popup = `
          <div class="small">
            <strong>${props.nama_kelurahan}</strong><br>
            ${props.kecamatan}<br>
            <small class="text-muted">Sekolah: ${props.jumlah_sekolah || "–"}</small>
          </div>
        `;
        layer.bindPopup(popup);
      },
    }).addTo(map);

    console.log("✅ Kelurahan GeoJSON loaded");
  } catch (error) {
    console.error("❌ Error loadKelurahanGeoJSON:", error.message);
  }
}

// ============================================================
// 4. HEATMAP VISUALIZATION
// ============================================================

// ── Ambil data heatmap dan visualisasi ────────────────────────
async function loadHeatmapVisualization() {
  try {
    const response = await fetch("/api/spasial/heatmap-data");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const result = await response.json();
    if (!result.success) throw new Error(result.message);

    // Format data untuk Leaflet.heat plugin
    const heatData = result.data.map((point) => [
      point.latitude,
      point.longitude,
      point.intensity / Math.max(...result.data.map((p) => p.intensity)), // Normalize 0-1
    ]);

    // Hapus layer lama jika ada
    if (spatialState.heatmapLayer) {
      map.removeLayer(spatialState.heatmapLayer);
    }

    // Tambahkan heatmap layer
    spatialState.heatmapLayer = L.heatLayer(heatData, {
      radius: 60,
      blur: 25,
      maxZoom: 17,
      max: 1,
      minOpacity: 0.1,
      gradient: {
        0.0: "#313695",
        0.25: "#4575b4",
        0.45: "#74add1",
        0.55: "#abd9e9",
        0.65: "#e0f3f8",
        0.75: "#ffffbf",
        0.85: "#fee090",
        1.0: "#d73027",
      },
    }).addTo(map);

    displayHeatmapInfo(result);

    console.log(`✅ Heatmap loaded: ${result.total_clusters} cluster points`);
    return result;
  } catch (error) {
    console.error("❌ Error loadHeatmapVisualization:", error.message);
    showAlert("Gagal memuat heatmap", "danger");
  }
}

// ── Tampilkan info heatmap ────────────────────────────────────
function displayHeatmapInfo(heatmapData) {
  const panel = document.getElementById("spatialInfoPanel");
  if (!panel) return;

  const maxIntensity = Math.max(...heatmapData.data.map((d) => d.intensity));
  const clustersByIntensity = heatmapData.data.slice(0, 10);

  const html = `
    <div class="spatial-result-card">
      <h5 class="mb-3">
        <i class="bi bi-fire me-2"></i>Heatmap - Kepadatan Sekolah
      </h5>
      <div class="spatial-result-stat">
        <div class="stat-row">
          <span>Total Cluster:</span>
          <strong>${heatmapData.total_clusters}</strong>
        </div>
        <div class="stat-row">
          <span>Max Intensity:</span>
          <strong>${maxIntensity} sekolah</strong>
        </div>
      </div>

      <div class="mt-3">
        <h6 class="text-muted small">Cluster Tersibuk:</h6>
        ${clustersByIntensity
          .map(
            (cluster, idx) => `
          <div class="small py-1 d-flex align-items-center">
            <div class="progress flex-grow-1" style="height:8px; margin-right:8px;">
              <div class="progress-bar" style="width:${(cluster.intensity / maxIntensity) * 100}%; background:${getHeatmapColor(cluster.intensity / maxIntensity)}"></div>
            </div>
            <span class="badge bg-light text-dark">${cluster.intensity}</span>
          </div>
        `,
          )
          .join("")}
      </div>
    </div>
  `;

  panel.innerHTML = html;
}

// ── Mapping intensity ke warna untuk heatmap ───────────────────
function getHeatmapColor(intensity) {
  if (intensity < 0.2) return "#4575b4"; // Blue
  if (intensity < 0.4) return "#74add1"; // Light blue
  if (intensity < 0.6) return "#ffffbf"; // Yellow
  if (intensity < 0.8) return "#fee090"; // Light orange
  return "#d73027"; // Red
}

// ============================================================
// 5. UI HELPERS & INTEGRATION
// ============================================================

// ── Buat panel info spatial di sidebar ─────────────────────────
function createSpatialInfoPanel() {
  // Cek apakah panel sudah ada
  let panel = document.getElementById("spatialInfoPanel");
  if (panel) return;

  // Ambil sidebar
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  // Buat section baru
  const section = document.createElement("div");
  section.className = "sidebar-section";
  section.innerHTML = `
    <div class="sidebar-section-title">
      <i class="bi bi-geo me-2"></i>Analisis Spasial
    </div>
    <div class="spatial-tools mb-3">
      <button class="btn btn-sm btn-outline-primary w-100 mb-2" id="btnBufferAnalysis">
        <i class="bi bi-circle me-1"></i>Buffer Analysis
      </button>
      <button class="btn btn-sm btn-outline-primary w-100 mb-2" id="btnDistanceMatrix">
        <i class="bi bi-diagram-3 me-1"></i>Distance Matrix
      </button>
      <button class="btn btn-sm btn-outline-primary w-100 mb-2" id="btnAreaAnalysis">
        <i class="bi bi-map me-1"></i>Area Analysis
      </button>
      <button class="btn btn-sm btn-outline-primary w-100" id="btnHeatmap">
        <i class="bi bi-fire me-1"></i>Heatmap
      </button>
    </div>
    <div id="spatialInfoPanel" class="spatial-info-panel"></div>
  `;

  // Tambahkan ke sidebar sebelum closing tag
  sidebar.appendChild(section);

  // Attach event listeners
  document.getElementById("btnBufferAnalysis").addEventListener("click", () => {
    if (userLocation) {
      loadBufferAnalysis(userLocation.lat, userLocation.lng);
    } else {
      showAlert("Aktifkan lokasi user terlebih dahulu", "warning");
    }
  });

  document
    .getElementById("btnDistanceMatrix")
    .addEventListener("click", loadDistanceMatrix);
  document
    .getElementById("btnAreaAnalysis")
    .addEventListener("click", loadAreaAnalysis);
  document
    .getElementById("btnHeatmap")
    .addEventListener("click", loadHeatmapVisualization);
}

// ── Show alert helper ─────────────────────────────────────────
function showAlert(message, type = "info") {
  // Jika ada alert element, tampilkan alert
  console.log(`[${type.toUpperCase()}] ${message}`);

  // Optional: tampilkan toast jika ada elemen untuk itu
  const alertContainer = document.getElementById("alertContainer");
  if (alertContainer) {
    const alert = document.createElement("div");
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.innerHTML = `
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    alertContainer.appendChild(alert);
    setTimeout(() => alert.remove(), 5000);
  }
}

// ── Toggle spatial layer visibility ───────────────────────────
function toggleSpatialLayer(layerName, show) {
  if (layerName === "buffer" && spatialState.bufferCircle) {
    if (show) map.addLayer(spatialState.bufferCircle);
    else map.removeLayer(spatialState.bufferCircle);
  } else if (layerName === "area" && spatialState.kelurahanLayer) {
    if (show) map.addLayer(spatialState.kelurahanLayer);
    else map.removeLayer(spatialState.kelurahanLayer);
  } else if (layerName === "heatmap" && spatialState.heatmapLayer) {
    if (show) map.addLayer(spatialState.heatmapLayer);
    else map.removeLayer(spatialState.heatmapLayer);
  }
}

// ============================================================
// 5. RADIUS EXPANSION & ADJUSTMENT HELPERS
// ============================================================

// ── Expand radius ke nilai tertentu ───────────────────────────
async function expandBufferRadius(lat, lng, newRadius) {
  try {
    console.log(`📍 Expanding buffer radius to ${newRadius}m...`);
    await loadBufferAnalysis(lat, lng, newRadius);
  } catch (error) {
    console.error("❌ Error expandBufferRadius:", error.message);
    showAlert("Gagal expand radius", "danger");
  }
}

// ── Adjust custom radius dengan input ─────────────────────────
function adjustBufferRadius() {
  if (!userLocation) {
    showAlert("Aktifkan lokasi terlebih dahulu", "warning");
    return;
  }

  const currentRadius = spatialState.bufferRadius;
  const newRadiusKm = prompt(
    "Masukkan radius pencarian (dalam km):\n\nContoh: 1, 2, 5, 10",
    (currentRadius / 1000).toFixed(1),
  );

  if (newRadiusKm === null) return; // User cancel

  const newRadiusMeters = parseFloat(newRadiusKm) * 1000;

  // Validasi
  if (isNaN(newRadiusMeters) || newRadiusMeters <= 0) {
    showAlert("Masukkan nilai radius yang valid (> 0)", "danger");
    return;
  }

  if (newRadiusMeters > 50000) {
    showAlert("Radius maksimal 50 km untuk performa optimal", "warning");
    return;
  }

  // Simpan ke state dan load
  spatialState.bufferRadius = newRadiusMeters;
  loadBufferAnalysis(userLocation.lat, userLocation.lng, newRadiusMeters);
}

// ── Initialize spatial features (dipanggil saat peta siap) ────
function initSpatialFeatures() {
  console.log("🔧 Initializing spatial features...");

  // Buat panel UI
  createSpatialInfoPanel();

  console.log("✅ Spatial features ready");
}

// ============================================================
// EXPORT & AUTO-INIT
// ============================================================
if (typeof window !== "undefined") {
  window.initSpatialFeatures = initSpatialFeatures;
  window.loadBufferAnalysis = loadBufferAnalysis;
  window.loadDistanceMatrix = loadDistanceMatrix;
  window.loadAreaAnalysis = loadAreaAnalysis;
  window.loadHeatmapVisualization = loadHeatmapVisualization;
  window.toggleSpatialLayer = toggleSpatialLayer;
  window.toggleAreaDetail = toggleAreaDetail;
  window.expandBufferRadius = expandBufferRadius;
  window.adjustBufferRadius = adjustBufferRadius;
}
