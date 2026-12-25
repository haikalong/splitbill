# Splitbill untuk Android

Folder ini membungkus website Splitbill (`index.html`, `css/`, `js/`, dan `components/` di root repo) menjadi aplikasi Android dengan [Capacitor](https://capacitorjs.com/).

## Cara kerjanya

1. Setiap kali `index.html` atau isi folder ini berubah di GitHub, workflow `.github/workflows/build-apk.yml` berjalan otomatis.
2. Workflow menyalin website ke folder `www/`, membuat proyek Android (`npx cap add android`), membuat ikon dari folder `assets/`, lalu membangun APK dengan Gradle.
3. Hasilnya diunggah ke halaman **Releases** repo dengan nama `Splitbill.apk`.

## Isi folder

- `capacitor.config.json`: nama aplikasi, ID paket, dan folder web.
- `assets/`: gambar sumber untuk ikon dan layar pembuka (splash).
- `keystore/debug.keystore`: kunci tanda tangan tetap, supaya versi baru bisa dipasang menimpa versi lama tanpa uninstall. Ini kunci debug untuk belajar, jangan dipakai untuk rilis Play Store.

## Mencoba di komputer sendiri (opsional)

Butuh Node.js, JDK 21, dan Android Studio.

```
npm install
npm run siapkan-web
npx cap add android
npx capacitor-assets generate --android
npx cap open android
```
