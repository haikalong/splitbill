/* ---------- Hasil akhir per catatan riwayat (gambar PNG) ---------- */
let hasilD = null;
function dataTransaksi(t){
  const b = (hitung.bagian[t.id]||[]).filter(x=>x.nilai>0);
  const subT = D.menu.filter(r=>r.id===t.id).reduce((a,r)=>a+Number(r.harga||0),0);
  const biayaT = t.cara==="Per menu" ? hitungBiaya(subT, t.total, (t.servis!=null || t.pajak!=null) ? opsiTx(t) : {}) : null;
  if(biayaT && biayaT.manual) biayaT.total = t.total;
  const n = b.length;
  const orang = b.map(x=>{
    const ix = Math.max(0, D.anggota.indexOf(x.nama));
    let baris;
    if(t.cara==="Rata") baris = [{ket:`Bagi rata (1/${n})`, jml:x.nilai}];
    else {
      const rows = D.menu.filter(r=>r.id===t.id && r.nama===x.nama);
      const menuSum = rows.reduce((a,r)=>a+Number(r.harga||0),0);
      baris = [{ket: rows.map(r=>r.menu||"Menu").join(", ") || "Menu", jml:menuSum}, ...barisBiayaOrang(menuSum, x.nilai, biayaT)];
    }
    return {nama:x.nama, warna:WARNA[ix%WARNA.length], total:x.nilai, bayar: x.nama===t.pembayar ? t.total : 0, baris};
  });
  if(t.pembayar && !orang.some(o=>o.nama===t.pembayar)){
    const ix = Math.max(0, D.anggota.indexOf(t.pembayar));
    orang.push({nama:t.pembayar, warna:WARNA[ix%WARNA.length], total:0, bayar:t.total, baris:[]});
  }
  const tf = b.filter(x=>x.nama!==t.pembayar && Math.round(x.nilai)>0).map(x=>({dari:x.nama, ke:t.pembayar, jml:Math.round(x.nilai)}));
  return {judul:t.tempat || "Patungan", sub:`${fmtTgl(t.tanggal)} · dibayar ${t.pembayar}`, total:t.total, orang, tf, masalah:[], struk:[],
    rincian: biayaT ? rincianBiaya(subT, biayaT) : []};
}
function bukaHasil(id, baris){
  const t = D.transaksi.find(x=>x.id===id && x.baris===baris); if(!t) return;
  hasilD = dataTransaksi(t);
  $("hasilIsi").innerHTML = qKartuHTML(hasilD) + `<div class="small catatan-hasil">Hasil untuk catatan ini saja, sebelum dikurangi utang dari catatan lain.</div>`;
  $("hasilModal").style.display = "flex"; $("hasilModal").scrollTop = 0;
}
function tutupHasil(){ $("hasilModal").style.display = "none"; hasilD = null; }
async function hasilBagikan(){
  if(!hasilD) return;
  try{
    const g = await qFileGambar(hasilD);
    if(isAplikasi()) return await bagikanDiAplikasi(g.url, g.file.name);
    if(navigator.canShare && navigator.canShare({files:[g.file]})) return await navigator.share({files:[g.file], title:"Hasil patungan"});
    unduh(g.url, g.file.name); toast("Browser ini tidak bisa membagikan gambar langsung, jadi gambar diunduh ✓");
  }catch(e){ if(e && e.name!=="AbortError" && !/cancel/i.test(e.message||"")) toast("Gagal membagikan gambar: "+(e.message||e), true); }
}
async function hasilSimpan(){
  if(!hasilD) return;
  try{
    const g = await qFileGambar(hasilD);
    if(isAplikasi()){ toast("Pilih tujuan penyimpanan, misalnya Galeri atau Drive."); return await bagikanDiAplikasi(g.url, g.file.name); }
    unduh(g.url, g.file.name); toast("Gambar PNG tersimpan ✓ Cek folder Download.");
  }catch(e){ if(e && e.name!=="AbortError") toast("Gagal menyimpan gambar: "+(e.message||e), true); }
}
