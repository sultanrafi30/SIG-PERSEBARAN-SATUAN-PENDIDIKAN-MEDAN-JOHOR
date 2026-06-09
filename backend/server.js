// ============================================================
// server.js - Entry Point Aplikasi Express
// SIG Satuan Pendidikan Kecamatan Medan Johor
// Politeknik Negeri Medan - Program Studi TRPL
// ============================================================

const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors()); // Izinkan akses dari semua origin
app.use(express.json()); // Parse body JSON
app.use(express.urlencoded({ extended: true })); // Parse body URL-encoded

// Sajikan file statis frontend dari folder ../frontend
app.use(express.static(path.join(__dirname, "../frontend")));

// ── Import Routes ─────────────────────────────────────────────
const sekolahRoutes = require("./routes/sekolah");
const kelurahanRoutes = require("./routes/kelurahan");
const statistikRoutes = require("./routes/statistik");
const spasialRoutes = require("./routes/sekolah-spasial");

// ── Daftarkan Routes ──────────────────────────────────────────
app.use("/api/sekolah", sekolahRoutes);
app.use("/api/kelurahan", kelurahanRoutes);
app.use("/api/statistik", statistikRoutes);
app.use("/api/spasial", spasialRoutes);

// ── Root Route: sajikan Landing Page (index.html) ─────────────
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

// ── Map Route: sajikan Peta Interaktif (map.html) ─────────────
app.get("/map", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/map.html"));
});

// ── Middleware Error Global ───────────────────────────────────
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Terjadi kesalahan pada server",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ── 404 Handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.url} tidak ditemukan`,
  });
});

// ── Jalankan Server ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("============================================================");
  console.log("  SIG Satuan Pendidikan - Kecamatan Medan Johor");
  console.log("  Politeknik Negeri Medan | Program Studi TRPL");
  console.log("============================================================");
  console.log(`🚀 Server berjalan di: http://localhost:${PORT}`);
  console.log(`📡 API Sekolah    : http://localhost:${PORT}/api/sekolah`);
  console.log(`📡 API Kelurahan  : http://localhost:${PORT}/api/kelurahan`);
  console.log(`📡 API Statistik  : http://localhost:${PORT}/api/statistik`);
  console.log(`📡 API Spasial    : http://localhost:${PORT}/api/spasial`);
  console.log("============================================================");
});
