# Splitbill

Website pencatat patungan saat makan atau jalan bareng. Utang dicatat per pasangan, dan utang dua arah saling dikurangi.

- `index.html`: kerangka halaman website (GitHub Pages). Isinya hanya tempat komponen dan `js/pemuat.js`.
- `components/`: potongan HTML per bagian.
- `css/style.css`: seluruh gaya tampilan. Markup tidak memakai `style="..."`, kecuali nilai yang dihitung saat berjalan.
- `js/`: kode per fitur, dijalankan berurutan sesuai daftar `SKRIP` di `js/pemuat.js`. File baru juga harus masuk daftar `SHELL` di `sw.js`.

Karena komponen dimuat dengan `fetch`, halaman harus dibuka lewat server (GitHub Pages, aplikasi Android, atau `npx serve`), bukan dengan klik ganda.
- `Code.gs`: skrip Google Apps Script yang menghubungkan website dengan Google Sheet "Patungan Makan Bareng". Data tersimpan di Sheet, bukan di repo ini.

Setelah skrip dipasang sebagai Web App, tempel alamatnya ke `API_URL` di `js/inti.js`. Membuka dan menyimpan data memakai PIN grup yang diatur di Script Properties (sebaiknya minimal 6 angka). Setelah 10 kali PIN salah, akses terkunci 15 menit.

Setiap kali `Code.gs` berubah, tempel ulang ke Apps Script lalu Deploy → Manage deployments → Edit → New version, supaya alamat Web App tetap sama.

Profil anggota: ketuk nama di bagian Anggota untuk mengisi sampai 2 rekening bank atau e-wallet. Data tersimpan di tab "Profil" (dibuat otomatis) dan setiap perubahan dicatat di tab "Log Profil". Rekening penerima tampil di halaman Pelunasan beserta tombol Salin.
