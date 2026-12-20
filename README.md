# Patungan Makan Bareng

Website pencatat patungan saat makan atau jalan bareng. Utang dicatat per pasangan, dan utang dua arah saling dikurangi.

- `index.html`: halaman website (GitHub Pages).
- `Code.gs`: skrip Google Apps Script yang menghubungkan website dengan Google Sheet "Patungan Makan Bareng". Data tersimpan di Sheet, bukan di repo ini.

Setelah skrip dipasang sebagai Web App, tempel alamatnya ke `API_URL` di `index.html`. Penyimpanan data dari website memakai PIN grup yang diatur di Script Properties.
