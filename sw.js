// Service worker Splitbill: menyimpan tampilan aplikasi agar cepat terbuka.
// Data (Google Apps Script) tidak pernah disimpan di sini; selalu diambil langsung.
const CACHE = "splitbill-v5";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png",
  "./css/style.css",
  "./js/pemuat.js",
  "./js/inti.js",
  "./js/data.js",
  "./js/hitung.js",
  "./js/tampilan.js",
  "./js/catat.js",
  "./js/biaya.js",
  "./js/simpan.js",
  "./js/pelunasan.js",
  "./js/profil.js",
  "./js/struk-ai.js",
  "./js/split-cepat.js",
  "./js/kartu.js",
  "./js/peringkat.js",
  "./js/hasil.js",
  "./js/pwa.js",
  "./js/mulai.js",
  "./components/header.html",
  "./components/halaman-ringkasan.html",
  "./components/halaman-catat.html",
  "./components/halaman-pelunasan.html",
  "./components/halaman-riwayat.html",
  "./components/halaman-split-cepat.html",
  "./components/halaman-peringkat.html",
  "./components/nav.html",
  "./components/modal-hasil.html",
  "./components/modal-pin.html",
  "./components/modal-profil.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return; // biarkan permintaan data lewat apa adanya
  // Utamakan versi terbaru dari internet; pakai simpanan hanya kalau offline.
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});
