/* ---------- Peringkat pembayar (uji coba) ----------
   Bayar struk = total struk yang dibayari (menalangi teman), tanpa catatan "Saldo awal".
   Pelunasan   = total transfer pelunasan yang dikirim. */
let prMetrik = "struk", prPeriode = "bulan";

function setPeringkat(jenis, nilai){
  if(jenis === "metrik") prMetrik = nilai; else prPeriode = nilai;
  renderPeringkat();
}

function dataPeringkat(){
  const bulan = hariIni().slice(0, 7);
  const masuk = t => prPeriode === "semua" || String(t.tanggal||"").startsWith(bulan);
  const per = {}; (D ? D.anggota : []).forEach(n=>per[n] = {nama:n, jumlah:0, kali:0});
  if(D){
    if(prMetrik === "struk") D.transaksi.filter(t=>!isSaldoAwal(t) && masuk(t)).forEach(t=>{ const x = per[t.pembayar]; if(x){ x.jumlah += Number(t.total)||0; x.kali++; } });
    else D.transfer.filter(masuk).forEach(t=>{ const x = per[t.dari]; if(x){ x.jumlah += Number(t.jumlah)||0; x.kali++; } });
  }
  return Object.values(per).sort((a,b)=>b.jumlah-a.jumlah || b.kali-a.kali || a.nama.localeCompare(b.nama));
}

const prWarna = n => WARNA[Math.max(0, (D ? D.anggota.indexOf(n) : 0)) % WARNA.length];
const prAvatar = (n, besar) => `<span class="pr-av${besar?" besar":""}" style="background:${prWarna(n)}">${esc(String(n).charAt(0).toUpperCase())}</span>`;

function renderPeringkat(){
  if(!$("pr-podium")) return;
  $("pr-m-struk").classList.toggle("on", prMetrik==="struk"); $("pr-m-lunas").classList.toggle("on", prMetrik!=="struk");
  $("pr-p-bulan").classList.toggle("on", prPeriode==="bulan"); $("pr-p-semua").classList.toggle("on", prPeriode!=="bulan");
  const urut = dataPeringkat(), total = urut.reduce((s,x)=>s+x.jumlah,0), kata = prMetrik==="struk" ? "membayari" : "melunasi";
  const satuan = prMetrik==="struk" ? "struk" : "transfer";

  // Kotak sorotan seperti "#4 You are doing better…"
  const juara = urut[0];
  $("pr-sorot").innerHTML = juara && juara.jumlah > 0
    ? `<span class="pr-no">#1</span><span><b>${esc(juara.nama)}</b> paling banyak ${kata}: ${rp(juara.jumlah)}, atau ${Math.round(juara.jumlah/total*100)}% dari semua ${prMetrik==="struk"?"pembayaran struk":"pelunasan"}${prPeriode==="bulan"?" bulan ini":""}.</span>`
    : `<span class="pr-no">–</span><span>Belum ada ${prMetrik==="struk"?"struk yang dibayar":"pelunasan"}${prPeriode==="bulan"?" bulan ini":""}. Jadilah yang pertama!</span>`;

  // Sisa hari periode bulanan
  if(prPeriode === "bulan"){
    const k = new Date(), akhir = new Date(k.getFullYear(), k.getMonth()+1, 1);
    const sisa = Math.max(0, Math.ceil((akhir - k) / 86400000));
    $("pr-sisa").textContent = `⏱ Sisa ${sisa} hari bulan ini`; $("pr-sisa").classList.remove("sembunyi");
  } else $("pr-sisa").classList.add("sembunyi");

  // Podium: urutan tampil 2 – 1 – 3
  const kolom = i => { const x = urut[i];
    if(!x || x.jumlah <= 0) return `<div class="pr-kol k${i+1}"><div class="pr-org"><span class="pr-av kosong">?</span><div class="pr-nama">Belum ada</div></div><div class="pr-balok">${i+1}</div></div>`;
    return `<div class="pr-kol k${i+1}"><div class="pr-org">${i===0?'<div class="pr-mahkota">👑</div>':""}${prAvatar(x.nama, i===0)}
      <div class="pr-nama">${esc(x.nama)}</div><div class="pr-nilai">${rp(x.jumlah)}</div></div><div class="pr-balok">${i+1}</div></div>`; };
  $("pr-podium").innerHTML = kolom(1) + kolom(0) + kolom(2);

  // Daftar peringkat 4 dan seterusnya (atau semua kalau anggota sedikit)
  const sisaDaftar = urut.slice(3);
  $("pr-daftar").innerHTML = sisaDaftar.length ? sisaDaftar.map((x,i)=>`<div class="pr-baris"><span class="pr-urut">${i+4}</span>${prAvatar(x.nama)}
      <div class="pr-baris-isi"><div class="tebal">${esc(x.nama)}</div><div class="small">${x.kali ? `${x.kali} ${satuan}` : "Belum ada"}</div></div><b>${rp(x.jumlah)}</b></div>`).join("")
    : `<div class="small">Semua anggota sudah tampil di podium.</div>`;
  $("pr-ket").textContent = prMetrik==="struk"
    ? "Bayar struk = jumlah struk yang dibayari lebih dulu untuk teman. Catatan saldo awal tidak dihitung."
    : "Pelunasan = jumlah transfer pelunasan utang yang dikirim.";
}

// Kartu pintasan di Ringkasan
function renderPintasanPeringkat(){
  const el = $("pr-pintasan"); if(!el || !D) return;
  const simpan = [prMetrik, prPeriode]; prMetrik = "struk"; prPeriode = "bulan";
  const j = dataPeringkat()[0]; [prMetrik, prPeriode] = simpan;
  el.innerHTML = `<span class="pr-pin-ikon">🏆</span><span class="pr-pin-isi"><b>Peringkat pembayar</b><small>${j && j.jumlah>0 ? `Juara bulan ini: ${esc(j.nama)} (${rp(j.jumlah)})` : "Lihat siapa yang paling sering membayari"}</small></span><span class="pr-pin-panah">›</span>`;
}
