/**
 * Patungan Makan Bareng - penghubung Google Sheet dengan website.
 * Pasang lewat Extensions > Apps Script di Google Sheet "Patungan Makan Bareng".
 *
 * GET  -> mengirim data (anggota, transaksi, rincian menu, transfer) ke website.
 * POST -> menambah data dari website. Wajib menyertakan PIN grup yang benar.
 *
 * PIN disimpan di Project Settings > Script Properties dengan nama PIN.
 */

var TZ = 'Asia/Jakarta';

function doGet() {
  return json_(bacaSemua_());
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var pin = PropertiesService.getScriptProperties().getProperty('PIN');
    if (!pin) return json_({ ok: false, error: 'PIN belum diatur di Script Properties.' });
    if (String(body.pin || '') !== String(pin)) return json_({ ok: false, error: 'PIN salah.' });

    lock.waitLock(20000);
    var hasil;
    if (body.aksi === 'transaksi') hasil = tambahTransaksi_(body.data);
    else if (body.aksi === 'transfer') hasil = tambahTransfer_(body.data);
    else if (body.aksi === 'anggota') hasil = tambahAnggota_(body.data);
    else if (body.aksi === 'cekPin') hasil = { ok: true };
    else return json_({ ok: false, error: 'Aksi tidak dikenal.' });

    SpreadsheetApp.flush();
    hasil.data = bacaSemua_();
    return json_(hasil);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- Membaca ---------- */

function bacaSemua_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var anggota = isi_(ss.getSheetByName('Anggota'), 1)
    .map(function (r) { return String(r[0]).trim(); })
    .filter(String);

  var transaksi = isi_(ss.getSheetByName('Transaksi'), 7)
    .filter(function (r) { return String(r[2]).trim() !== ''; })
    .map(function (r) {
      return {
        id: String(r[0]), tanggal: tgl_(r[1]), tempat: String(r[2]),
        pembayar: String(r[3]).trim(), total: angka_(r[4]),
        cara: String(r[5]).trim(), peserta: String(r[6])
      };
    });

  var menu = isi_(ss.getSheetByName('Rincian Menu'), 4)
    .filter(function (r) { return String(r[0]).trim() !== '' && String(r[1]).trim() !== ''; })
    .map(function (r) {
      return { id: String(r[0]).trim(), nama: String(r[1]).trim(), menu: String(r[2]), harga: angka_(r[3]) };
    });

  var transfer = isi_(ss.getSheetByName('Transfer Lunas'), 5)
    .filter(function (r) { return String(r[1]).trim() !== '' && String(r[2]).trim() !== ''; })
    .map(function (r) {
      return { tanggal: tgl_(r[0]), dari: String(r[1]).trim(), ke: String(r[2]).trim(), jumlah: angka_(r[3]), catatan: String(r[4]) };
    });

  return { ok: true, anggota: anggota, transaksi: transaksi, menu: menu, transfer: transfer, diperbarui: new Date().toISOString() };
}

function isi_(sheet, kolom) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, kolom).getValues();
}

/* ---------- Menulis ---------- */

function tambahTransaksi_(d) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Transaksi');
  wajib_(d, ['tanggal', 'tempat', 'pembayar', 'total', 'cara']);
  var anggota = daftarAnggota_();
  cekNama_(d.pembayar, anggota);
  if (d.cara !== 'Rata' && d.cara !== 'Per menu') throw new Error('Cara bagi harus Rata atau Per menu.');
  if (!(Number(d.total) > 0)) throw new Error('Total harus lebih dari 0.');

  var peserta = '';
  if (d.cara === 'Rata') {
    var list = (d.peserta || []).map(function (x) { return String(x).trim(); }).filter(String);
    if (!list.length) throw new Error('Pilih minimal satu peserta.');
    list.forEach(function (n) { cekNama_(n, anggota); });
    peserta = list.join(', ');
  } else {
    if (!d.menu || !d.menu.length) throw new Error('Isi minimal satu menu.');
    d.menu.forEach(function (m) { cekNama_(m.nama, anggota); if (!(Number(m.harga) > 0)) throw new Error('Harga menu harus lebih dari 0.'); });
  }

  var row = barisKosong_(sh, 3); // kolom C (Tempat) menandai baris terisi
  sh.getRange(row, 2, 1, 6).setValues([[keTanggal_(d.tanggal), String(d.tempat), d.pembayar, Number(d.total), d.cara, peserta]]);
  var id = 'T' + ('000' + (row - 1)).slice(-3);

  if (d.cara === 'Per menu') {
    var shm = ss.getSheetByName('Rincian Menu');
    var r2 = barisKosong_(shm, 1);
    var vals = d.menu.map(function (m) { return [id, m.nama, String(m.menu || ''), Number(m.harga)]; });
    shm.getRange(r2, 1, vals.length, 4).setValues(vals);
  }
  return { ok: true, id: id };
}

function tambahTransfer_(d) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Transfer Lunas');
  wajib_(d, ['tanggal', 'dari', 'ke', 'jumlah']);
  var anggota = daftarAnggota_();
  cekNama_(d.dari, anggota); cekNama_(d.ke, anggota);
  if (d.dari === d.ke) throw new Error('Pengirim dan penerima tidak boleh sama.');
  if (!(Number(d.jumlah) > 0)) throw new Error('Jumlah harus lebih dari 0.');
  var row = barisKosong_(sh, 2);
  sh.getRange(row, 1, 1, 5).setValues([[keTanggal_(d.tanggal), d.dari, d.ke, Number(d.jumlah), String(d.catatan || 'Dicatat lewat website')]]);
  return { ok: true };
}

function tambahAnggota_(d) {
  var nama = String(d && d.nama || '').trim();
  if (!nama) throw new Error('Nama kosong.');
  if (nama.indexOf(',') >= 0) throw new Error('Nama tidak boleh memakai koma.');
  var anggota = daftarAnggota_();
  if (anggota.some(function (a) { return a.toLowerCase() === nama.toLowerCase(); })) throw new Error('Nama sudah ada.');
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Anggota');
  sh.getRange(barisKosong_(sh, 1), 1).setValue(nama);
  return { ok: true };
}

/* ---------- Bantuan ---------- */

function daftarAnggota_() {
  return isi_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Anggota'), 1)
    .map(function (r) { return String(r[0]).trim(); }).filter(String);
}

function cekNama_(n, anggota) {
  if (anggota.indexOf(String(n).trim()) < 0) throw new Error('Nama "' + n + '" tidak ada di daftar anggota.');
}

function wajib_(d, kunci) {
  if (!d) throw new Error('Data kosong.');
  kunci.forEach(function (k) { if (d[k] === undefined || d[k] === null || String(d[k]).trim() === '') throw new Error('Kolom ' + k + ' wajib diisi.'); });
}

function barisKosong_(sheet, kolom) {
  var last = Math.max(sheet.getLastRow(), 1);
  var vals = sheet.getRange(1, kolom, last, 1).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]).trim() !== '') return i + 2;
  }
  return 2;
}

function keTanggal_(s) {
  var p = String(s).split('-');
  if (p.length !== 3) throw new Error('Format tanggal salah.');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function tgl_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v || '');
}

function angka_(v) {
  if (typeof v === 'number') return v;
  var n = Number(String(v).replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
