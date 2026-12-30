/**
 * Patungan Makan Bareng - penghubung Google Sheet dengan website.
 * Pasang lewat Extensions > Apps Script di Google Sheet "Patungan Makan Bareng".
 *
 * GET  -> tidak mengirim data apa pun.
 * POST -> membaca (aksi "baca") dan menambah atau menghapus data. Semuanya wajib menyertakan PIN grup.
 *
 * PIN disimpan di Project Settings > Script Properties dengan nama PIN (sebaiknya minimal 6 angka).
 * Setelah 10 kali PIN salah, semua permintaan ditolak selama 15 menit.
 */

var TZ = 'Asia/Jakarta';
var BATAS_SALAH = 10, DETIK_KUNCI = 15 * 60;

function doGet() {
  return json_({ ok: false, error: 'PIN dibutuhkan.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var tolak = periksaPin_(body.pin);
    if (tolak) return json_({ ok: false, error: tolak });

    if (body.aksi === 'baca') return json_(bacaSemua_());
    if (body.aksi === 'bacaStruk') return json_(bacaStruk_(body.data)); // tidak mengubah Sheet, tanpa antrean

    lock.waitLock(20000);
    var hasil;
    if (body.aksi === 'transaksi') hasil = tambahTransaksi_(body.data);
    else if (body.aksi === 'transfer') hasil = tambahTransfer_(body.data);
    else if (body.aksi === 'anggota') hasil = tambahAnggota_(body.data);
    else if (body.aksi === 'profil') hasil = simpanProfil_(body.data);
    else if (body.aksi === 'hapusTransaksi') hasil = hapusTransaksi_(body.data);
    else if (body.aksi === 'hapusTransfer') hasil = hapusTransfer_(body.data);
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

/* ---------- PIN ---------- */

// Mengembalikan pesan penolakan, atau '' kalau PIN benar. Diantrekan supaya percobaan serentak tetap terhitung.
function periksaPin_(masukan) {
  var pin = PropertiesService.getScriptProperties().getProperty('PIN');
  if (!pin) return 'PIN belum diatur di Script Properties.';
  var antre = LockService.getScriptLock();
  antre.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache();
    var salah = Number(cache.get('pinSalah')) || 0;
    if (salah >= BATAS_SALAH) return 'Terlalu banyak percobaan PIN. Coba lagi 15 menit lagi.';
    if (String(masukan || '') === String(pin)) return '';
    cache.put('pinSalah', String(salah + 1), DETIK_KUNCI);
    return 'PIN salah.';
  } finally {
    antre.releaseLock();
  }
}

/* ---------- Membaca ---------- */

function bacaSemua_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var anggota = isi_(ss.getSheetByName('Anggota'), 1)
    .map(function (r) { return String(r[0]).trim(); })
    .filter(String);

  var transaksi = isi_(ss.getSheetByName('Transaksi'), 16)
    .map(function (r, i) {
      var t = {
        baris: i + 2, id: String(r[0]).trim() || idTransaksi_(i + 2), tanggal: tgl_(r[1]), tempat: String(r[2]),
        pembayar: String(r[3]).trim(), total: angka_(r[4]),
        cara: String(r[5]).trim(), peserta: String(r[6])
      };
      // Kolom M-P: servis, satuan servis, pajak, satuan pajak (khusus Per menu, boleh kosong)
      if (String(r[12]).trim() !== '') { t.servis = angka_(r[12]); t.servisUnit = String(r[13]).trim() === 'rp' ? 'rp' : '%'; }
      if (String(r[14]).trim() !== '') { t.pajak = angka_(r[14]); t.pajakUnit = String(r[15]).trim() === 'rp' ? 'rp' : '%'; }
      return t;
    })
    .filter(function (t) { return t.tempat.trim() !== ''; });

  var menu = isi_(ss.getSheetByName('Rincian Menu'), 4)
    .filter(function (r) { return String(r[0]).trim() !== '' && String(r[1]).trim() !== ''; })
    .map(function (r) {
      return { id: String(r[0]).trim(), nama: String(r[1]).trim(), menu: String(r[2]), harga: angka_(r[3]) };
    });

  var transfer = isi_(ss.getSheetByName('Transfer Lunas'), 5)
    .map(function (r, i) {
      return { baris: i + 2, tanggal: tgl_(r[0]), dari: String(r[1]).trim(), ke: String(r[2]).trim(), jumlah: angka_(r[3]), catatan: String(r[4]) };
    })
    .filter(function (t) { return t.dari !== '' && t.ke !== ''; });

  return { ok: true, anggota: anggota, transaksi: transaksi, menu: menu, transfer: transfer, profil: bacaProfil_(), diperbarui: new Date().toISOString() };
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
  sh.getRange(row, 2, 1, 6).setValues([[keTanggal_(d.tanggal), teks_(d.tempat), teks_(d.pembayar), Number(d.total), d.cara, teks_(peserta)]]);
  var isiBiaya = function (v) { return v === null || v === undefined || String(v).trim() === '' ? '' : Number(v); };
  var sv = d.cara === 'Per menu' ? isiBiaya(d.servis) : '', pj = d.cara === 'Per menu' ? isiBiaya(d.pajak) : '';
  sh.getRange(row, 13, 1, 4).setValues([[sv, sv === '' ? '' : (d.servisUnit === 'rp' ? 'rp' : '%'), pj, pj === '' ? '' : (d.pajakUnit === 'rp' ? 'rp' : '%')]]);
  var id = idTransaksi_(row);

  if (d.cara === 'Per menu') {
    var shm = ss.getSheetByName('Rincian Menu');
    var r2 = barisKosong_(shm, 1);
    var vals = d.menu.map(function (m) { return [id, teks_(m.nama), teks_(m.menu || ''), Number(m.harga)]; });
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
  sh.getRange(row, 1, 1, 5).setValues([[keTanggal_(d.tanggal), teks_(d.dari), teks_(d.ke), Number(d.jumlah), teks_(d.catatan || 'Dicatat lewat website')]]);
  return { ok: true };
}

function tambahAnggota_(d) {
  var nama = String(d && d.nama || '').trim();
  if (!nama) throw new Error('Nama kosong.');
  if (nama.indexOf(',') >= 0) throw new Error('Nama tidak boleh memakai koma.');
  var anggota = daftarAnggota_();
  if (anggota.some(function (a) { return a.toLowerCase() === nama.toLowerCase(); })) throw new Error('Nama sudah ada.');
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Anggota');
  sh.getRange(barisKosong_(sh, 1), 1).setValue(teks_(nama));
  return { ok: true };
}

/* ---------- Profil anggota: rekening bank / e-wallet ---------- */
// Tab "Profil" (dibuat otomatis): Nama | Rek 1 bank/e-wallet | nomor | atas nama | Rek 2 ... | Diubah.
// Siapa pun yang tahu PIN grup bisa mengubah. Setiap perubahan dicatat di tab "Log Profil".
var MAKS_REKENING = 2;

function lembarProfil_(buat) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Profil');
  if (!sh && buat) {
    sh = ss.insertSheet('Profil');
    sh.getRange(1, 1, 1, 8).setValues([['Nama', 'Rekening 1: bank/e-wallet', 'Rekening 1: nomor', 'Rekening 1: atas nama',
      'Rekening 2: bank/e-wallet', 'Rekening 2: nomor', 'Rekening 2: atas nama', 'Diubah']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function bacaProfil_() {
  var sh = lembarProfil_(false), out = {};
  if (!sh) return out;
  isi_(sh, 8).forEach(function (r) {
    var nama = String(r[0]).trim();
    if (!nama) return;
    var rek = [];
    for (var k = 0; k < MAKS_REKENING; k++) {
      var jenis = String(r[1 + k * 3]).trim(), nomor = String(r[2 + k * 3]).trim(), an = String(r[3 + k * 3]).trim();
      if (jenis || nomor) rek.push({ jenis: jenis, nomor: nomor, atasNama: an });
    }
    var diubah = r[7] instanceof Date ? Utilities.formatDate(r[7], TZ, 'yyyy-MM-dd HH:mm') : String(r[7] || '');
    out[nama] = { rekening: rek, diubah: diubah };
  });
  return out;
}

function simpanProfil_(d) {
  var nama = String(d && d.nama || '').trim();
  cekNama_(nama, daftarAnggota_());
  var masuk = (d.rekening || []).filter(function (x) {
    return x && (String(x.jenis || '').trim() || String(x.nomor || '').trim() || String(x.atasNama || '').trim());
  });
  if (masuk.length > MAKS_REKENING) throw new Error('Maksimal ' + MAKS_REKENING + ' rekening/e-wallet.');
  var rek = masuk.map(function (x, i) {
    var jenis = String(x.jenis || '').trim(), nomor = String(x.nomor || '').trim(), an = String(x.atasNama || '').trim();
    var ke = 'Rekening ' + (i + 1) + ': ';
    if (!jenis) throw new Error(ke + 'isi nama bank atau e-wallet.');
    if (!nomor) throw new Error(ke + 'isi nomornya.');
    if (!/^\+?[0-9][0-9 .\-]{4,29}$/.test(nomor)) throw new Error(ke + 'nomor hanya boleh berisi angka (5 sampai 30 digit).');
    if (jenis.length > 30) throw new Error(ke + 'nama bank/e-wallet terlalu panjang.');
    if (an.length > 60) throw new Error(ke + 'nama pemilik terlalu panjang.');
    return { jenis: jenis, nomor: nomor, atasNama: an };
  });

  var sh = lembarProfil_(true);
  var baris = 0, lama = [];
  isi_(sh, 8).forEach(function (r, i) { if (!baris && String(r[0]).trim() === nama) { baris = i + 2; lama = r; } });
  if (!baris) baris = barisKosong_(sh, 1);

  var nilai = [teks_(nama)];
  for (var k = 0; k < MAKS_REKENING; k++) {
    var x = rek[k];
    // Petik di depan nomor menjaga angka 0 di awal (misalnya 0812...) dan mencegah Sheet mengubahnya jadi angka.
    nilai.push(x ? teks_(x.jenis) : '', x ? "'" + x.nomor : '', x ? teks_(x.atasNama) : '');
  }
  nilai.push(new Date());
  sh.getRange(baris, 1, 1, 8).setValues([nilai]);

  var ringkas = function (list) {
    return list.length ? list.map(function (x) { return x.jenis + ' ' + x.nomor + (x.atasNama ? ' a.n. ' + x.atasNama : ''); }).join(' ; ') : '(kosong)';
  };
  var sebelum = [];
  for (var j = 0; j < MAKS_REKENING; j++) {
    if (lama.length && (String(lama[1 + j * 3]).trim() || String(lama[2 + j * 3]).trim()))
      sebelum.push({ jenis: String(lama[1 + j * 3]).trim(), nomor: String(lama[2 + j * 3]).trim(), atasNama: String(lama[3 + j * 3]).trim() });
  }
  logProfil_(nama, ringkas(sebelum), ringkas(rek));
  return { ok: true };
}

function logProfil_(nama, sebelum, sesudah) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Log Profil');
  if (!sh) {
    sh = ss.insertSheet('Log Profil');
    sh.getRange(1, 1, 1, 4).setValues([['Waktu', 'Nama', 'Sebelum', 'Sesudah']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  sh.appendRow([Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm'), teks_(nama), teks_(sebelum), teks_(sesudah)]);
}

/* ---------- Membaca struk dengan Gemini ---------- */
// Butuh Script Property GEMINI_API_KEY. Opsional: GEMINI_MODEL (bawaan: gemini-flash-latest).
function bacaStruk_(d) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('GEMINI_API_KEY');
  if (!key) return { ok: false, error: 'Kunci Gemini belum diatur (GEMINI_API_KEY di Script Properties).' };
  var model = props.getProperty('GEMINI_MODEL') || 'gemini-flash-latest';
  if (!d || !d.gambar) return { ok: false, error: 'Foto struk kosong.' };

  // Split cepat mengirim daftar nama sendiri; kalau tidak ada, pakai daftar Anggota.
  var anggota = (d.nama && d.nama.length)
    ? d.nama.map(function (n) { return String(n).trim(); }).filter(String)
    : daftarAnggota_();
  var catatan = String(d.catatan || '').trim();
  var prompt =
    'Kamu membaca foto struk/nota makan di Indonesia. Balas HANYA JSON dengan bentuk:\n' +
    '{"tempat": string, "tanggal": "YYYY-MM-DD" atau "", "items": [{"menu": string, "qty": number, "harga": number, "untuk": [string]}], ' +
    '"subtotal": number, "total": number, "terbaca": boolean, "catatan_ai": string}\n' +
    'Aturan: "harga" adalah harga total baris itu (qty x harga satuan) dalam rupiah, angka bulat tanpa titik. ' +
    '"total" adalah jumlah akhir yang dibayar termasuk pajak, servis, dan potongan. Jangan masukkan pajak, servis, diskon, atau subtotal sebagai item. ' +
    'Kalau foto bukan struk atau tidak terbaca, isi "terbaca": false dan jelaskan di "catatan_ai". ' +
    'Daftar nama anggota yang valid: ' + JSON.stringify(anggota) + '. ' +
    (catatan
      ? 'Pengguna menulis siapa makan apa: "' + catatan.replace(/"/g, "'") + '". Isi "untuk" setiap item dengan nama dari daftar anggota sesuai keterangan itu. ' +
        'Item yang dibagi beberapa orang atau "bagi rata" diisi beberapa nama. Kalau tidak yakin, biarkan "untuk" kosong. Jangan mengarang nama di luar daftar.'
      : 'Isi "untuk" dengan array kosong untuk semua item.');

  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      contents: [{ parts: [
        { inline_data: { mime_type: d.mime || 'image/jpeg', data: d.gambar } },
        { text: prompt }
      ] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  var code = res.getResponseCode();
  var body = res.getContentText();
  if (code !== 200) {
    var pesan = body;
    try { pesan = JSON.parse(body).error.message; } catch (x) {}
    return { ok: false, error: 'Gemini menolak (' + code + '): ' + String(pesan).slice(0, 300) };
  }
  var teks = '';
  try {
    var j = JSON.parse(body);
    teks = j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
  } catch (x) { return { ok: false, error: 'Jawaban Gemini tidak terbaca.' }; }
  var hasil;
  try { hasil = JSON.parse(teks.replace(/^```(json)?/i, '').replace(/```$/, '').trim()); }
  catch (x) { return { ok: false, error: 'Gemini tidak mengembalikan data struk yang rapi. Coba foto ulang.' }; }

  hasil.items = (hasil.items || []).map(function (it) {
    return {
      menu: String(it.menu || ''), qty: Number(it.qty) || 1, harga: Math.round(Number(it.harga) || 0),
      untuk: (it.untuk || []).map(String).filter(function (n) { return anggota.indexOf(n) >= 0; })
    };
  }).filter(function (it) { return it.harga > 0; });
  hasil.total = Math.round(Number(hasil.total) || 0);
  return { ok: true, struk: hasil };
}

/* ---------- Menghapus ---------- */

// Baris transaksi dikosongkan (tidak dihapus) supaya ID transaksi lain tidak bergeser.
function hapusTransaksi_(d) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Transaksi');
  var row = Number(d && d.baris);
  if (!(row >= 2)) throw new Error('Baris tidak valid.');
  var v = sh.getRange(row, 1, 1, 7).getValues()[0];
  var idBaris = String(v[0]).trim() || idTransaksi_(row);
  // Baris yang dikosongkan dipakai lagi oleh transaksi baru dengan ID yang sama,
  // jadi tempat dan total juga dicocokkan agar HP yang belum memuat ulang tidak menghapus transaksi baru.
  var berubah = idBaris !== String(d.id) || String(v[2]).trim() === '' ||
    (d.tempat !== undefined && String(v[2]) !== String(d.tempat)) ||
    (d.total !== undefined && angka_(v[4]) !== Number(d.total));
  if (berubah) throw new Error('Data sudah berubah. Muat ulang halaman lalu coba lagi.');
  logHapus_('Makan bersama', [d.id, tgl_(v[1]), v[2], 'dibayar ' + v[3], v[4], v[5], v[6]].join(' | '));
  sh.getRange(row, 2, 1, 6).clearContent();
  sh.getRange(row, 13, 1, 4).clearContent();

  var shm = ss.getSheetByName('Rincian Menu');
  var last = shm.getLastRow();
  if (last >= 2) {
    var ids = shm.getRange(2, 1, last - 1, 4).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0]).trim() === String(d.id)) {
        logHapus_('Rincian menu', [ids[i][0], ids[i][1], ids[i][2], ids[i][3]].join(' | '));
        shm.deleteRow(i + 2);
      }
    }
  }
  return { ok: true };
}

function hapusTransfer_(d) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Transfer Lunas');
  var row = Number(d && d.baris);
  if (!(row >= 2)) throw new Error('Baris tidak valid.');
  var v = sh.getRange(row, 1, 1, 5).getValues()[0];
  if (String(v[1]).trim() !== d.dari || String(v[2]).trim() !== d.ke || angka_(v[3]) !== Number(d.jumlah))
    throw new Error('Data sudah berubah. Muat ulang halaman lalu coba lagi.');
  logHapus_('Pembayaran', [tgl_(v[0]), v[1] + ' ke ' + v[2], v[3], v[4]].join(' | '));
  sh.deleteRow(row);
  return { ok: true };
}

// Setiap penghapusan dicatat di tab "Log Hapus" agar bisa dicek atau dikembalikan.
function logHapus_(jenis, isi) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Log Hapus');
  if (!sh) {
    sh = ss.insertSheet('Log Hapus');
    sh.getRange(1, 1, 1, 3).setValues([['Waktu dihapus', 'Jenis', 'Isi data yang dihapus']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  sh.appendRow([Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm'), jenis, teks_(isi)]);
}

/* ---------- Bantuan ---------- */

// Tanda petik di depan membuat Sheet menyimpan isian sebagai teks biasa; petiknya tidak ikut terbaca.
function teks_(v) {
  var s = String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function daftarAnggota_() {
  return isi_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Anggota'), 1)
    .map(function (r) { return String(r[0]).trim(); }).filter(String);
}

// ID transaksi dari nomor baris: T001 ... T999, lalu T1000 dan seterusnya (sama dengan TEXT(ROW()-1;"000")).
function idTransaksi_(row) {
  var n = row - 1;
  return 'T' + (n < 1000 ? ('000' + n).slice(-3) : String(n));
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

/* Jalankan sekali dari editor (pilih cekIzin, lalu Run) untuk memberi izin skrip menghubungi Gemini. */
function cekIzin() {
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/', { muteHttpExceptions: true });
  Logger.log('Izin akses luar aktif. Kode jawaban: ' + res.getResponseCode());
}

/* Jalankan dari editor (pilih tesGemini, lalu Run) untuk mengecek kunci, model, dan lama jawaban Gemini. Lihat hasilnya di Execution log. */
function tesGemini() {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('GEMINI_API_KEY');
  if (!key) { Logger.log('GEMINI_API_KEY belum diisi di Script Properties.'); return; }
  var model = props.getProperty('GEMINI_MODEL') || 'gemini-flash-latest';
  var mulai = Date.now();
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({ contents: [{ parts: [{ text: 'Balas dengan satu kata: siap' }] }] })
  });
  Logger.log('Model: ' + model);
  Logger.log('Kode jawaban: ' + res.getResponseCode() + ' (200 berarti berhasil)');
  Logger.log('Lama: ' + Math.round((Date.now() - mulai) / 1000) + ' detik');
  Logger.log('Isi: ' + res.getContentText().slice(0, 400));
}
