# Splitbill

Website pencatat patungan saat makan atau jalan bareng. Utang dicatat per pasangan, dan utang dua arah saling dikurangi.

- `index.html`: halaman website (GitHub Pages).
- `Code.gs`: skrip Google Apps Script yang menghubungkan website dengan Google Sheet "Patungan Makan Bareng". Data tersimpan di Sheet, bukan di repo ini.

Setelah skrip dipasang sebagai Web App, tempel alamatnya ke `API_URL` di `index.html`. Membuka dan menyimpan data memakai PIN grup yang diatur di Script Properties (sebaiknya minimal 6 angka). Setelah 10 kali PIN salah, akses terkunci 15 menit.

Setiap kali `Code.gs` berubah, tempel ulang ke Apps Script lalu Deploy → Manage deployments → Edit → New version, supaya alamat Web App tetap sama.
