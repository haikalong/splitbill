/* ---------- Tampilan ---------- */
function render(){
  hitung = hitungUtang(D);
  const ada = hitung.pasangan.filter(p=>p.utang>0).sort((a,b)=>b.utang-a.utang);
  const beres = hitung.pasangan.filter(p=>p.utang===0);
  const makan = D.transaksi.filter(t=>!isSaldoAwal(t));
  $("k1").textContent = rp(ada.reduce((s,p)=>s+p.utang,0));
  $("k2").textContent = ada.length;
  $("k3").textContent = makan.length;
  $("k4").textContent = rp(makan.reduce((s,t)=>s+Number(t.total||0),0));

  $("utang").innerHTML = ada.length ? ada.map(p=>`
    <div class="debt">
      <div class="who">${esc(p.dari)} → ${esc(p.ke)}<small>${esc(p.dari)} perlu transfer ke ${esc(p.ke)}</small></div>
      <div class="amt">${rp(p.utang)}</div>
      <button class="btn btn-red btn-s" onclick="lunasi(${jsArg(p.dari)},${jsArg(p.ke)},${p.utang})">Lunasi</button>
    </div>`).join("") : `<div class="empty">🎉 Semua utang sudah beres</div>`;
  $("beres").innerHTML = beres.map(p=>`<div><span>${esc(p.dari)} ke ${esc(p.ke)}</span><span>0</span></div>`).join("") || `<div class="small">Belum ada.</div>`;

  const per = D.anggota.map(n=>({
    n, o: ada.filter(p=>p.dari===n).reduce((s,p)=>s+p.utang,0),
    i: ada.filter(p=>p.ke===n).reduce((s,p)=>s+p.utang,0)
  }));
  const mx = Math.max(1, ...per.map(x=>Math.max(x.o,x.i)));
  $("orang").innerHTML = per.map(x=>`
    <div class="person"><div class="nm">${esc(x.n)}</div><div class="bars">
      ${x.o>0?`<div class="bar o" style="width:${Math.max(30,x.o/mx*100)}%">Bayar ${rp(x.o)}</div>`:""}
      ${x.i>0?`<div class="bar i" style="width:${Math.max(30,x.i/mx*100)}%">Terima ${rp(x.i)}</div>`:""}
      ${!x.o&&!x.i?`<div class="bar z bar-min">Beres</div>`:""}
    </div></div>`).join("");

  // Ketuk nama untuk melihat atau mengisi rekening; 💳 berarti rekening sudah diisi
  $("anggota").innerHTML = D.anggota.map(n=>`<span class="chip" onclick="bukaProfil(${jsArg(n)})">${profilDari(n).rekening.length?"💳 ":""}${esc(n)}</span>`).join("");

  // isi pilihan nama
  const opsi = D.anggota.map(n=>`<option>${esc(n)}</option>`).join("");
  for(const id of ["m-byr","t-dari","t-ke"]){ const v=$(id).value; $(id).innerHTML=opsi; if(D.anggota.includes(v)) $(id).value=v; }
  if($("t-dari").value===$("t-ke").value && D.anggota.length>1) $("t-ke").selectedIndex = 1;
  const pilih = new Set([...document.querySelectorAll("#m-peserta .chip.on")].map(e=>e.dataset.n));
  // Tidak ada yang otomatis ikut: pengguna memilih sendiri. Pilihan yang sudah dibuat dipertahankan.
  $("m-peserta").innerHTML = D.anggota.map(n=>`<span class="chip ${pilih.has(n)?"on":""}" data-n="${esc(n)}" onclick="this.classList.toggle('on');preview()">${esc(n)}</span>`).join("");
  if(!$("menu-rows").children.length) { tambahBarisMenu(); tambahBarisMenu(); }
  else document.querySelectorAll("#menu-rows select").forEach(s=>{ const v=s.value; s.innerHTML=opsi; if(D.anggota.includes(v)) s.value=v; });

  renderRiwayat();
  if(itemsStruk) renderStruk();
  preview(); saranJumlah();
  if(typeof renderPintasanPeringkat === "function"){ renderPintasanPeringkat(); renderPeringkat(); }
}

let modeRw = "makan", orangRw = "Semua";
function setRiwayat(m){
  modeRw = m;
  $("rw-makan").classList.toggle("on", m==="makan"); $("rw-bayar").classList.toggle("on", m!=="makan");
  $("sec-rw-makan").style.display = m==="makan"?"block":"none"; $("sec-rw-bayar").style.display = m==="makan"?"none":"block";
}
function pilihOrang(n){ orangRw = n; renderRiwayat(); }

function renderRiwayat(){
  // Makan bersama
  const mk = [...D.transaksi].sort((a,b)=>(b.tanggal||"").localeCompare(a.tanggal||"") || (b.baris||0)-(a.baris||0));
  $("riwayat-makan").innerHTML = mk.length ? mk.map(t=>{
    const sa = isSaldoAwal(t), b = hitung.bagian[t.id]||[];
    return `<div class="hist"><div class="top"><span><span class="tag ${sa?"s":"m"}">${sa?"SALDO AWAL":t.cara==="Rata"?"RATA":"PER MENU"}</span>${esc(t.tempat)}</span><span>${rp(t.total)}</span></div>
      <div class="meta">${fmtTgl(t.tanggal)} · dibayar ${esc(t.pembayar)} · ${esc(t.id)}</div>
      ${b.length?`<details><summary>Bagian tiap orang</summary>${b.map(y=>`<div><span>${esc(y.nama)}${y.nama===t.pembayar?" (yang bayar)":""}</span><span>${rp(y.nilai)}</span></div>`).join("")}</details>`:""}
      <div class="act"><button class="hasil-btn" onclick="bukaHasil(${jsArg(t.id)},${t.baris})">🖼 Hasil</button><button class="del" onclick="hapusMakan(this,${jsArg(t.id)},${t.baris})">🗑 Hapus</button></div>
    </div>`;
  }).join("") : `<div class="small">Belum ada catatan makan.</div>`;

  // Pembayaran per orang
  if(orangRw!=="Semua" && !D.anggota.includes(orangRw)) orangRw = "Semua";
  $("rw-orang").innerHTML = ["Semua",...D.anggota].map(n=>`<span class="chip ${n===orangRw?"on":""}" onclick="pilihOrang(${jsArg(n)})">${esc(n)}</span>`).join("");
  let tr = [...D.transfer].sort((a,b)=>(b.tanggal||"").localeCompare(a.tanggal||"") || (b.baris||0)-(a.baris||0));
  if(orangRw!=="Semua"){
    tr = tr.filter(x=>x.dari===orangRw || x.ke===orangRw);
    const kel = tr.filter(x=>x.dari===orangRw).reduce((s,x)=>s+x.jumlah,0);
    const msk = tr.filter(x=>x.ke===orangRw).reduce((s,x)=>s+x.jumlah,0);
    $("rw-ringkas").innerHTML = `<div class="ring"><div class="o">${esc(orangRw)} sudah membayar<b>${rp(kel)}</b></div><div class="i">${esc(orangRw)} sudah menerima<b>${rp(msk)}</b></div></div>`;
  } else {
    $("rw-ringkas").innerHTML = `<div class="ring"><div class="i penuh">Total semua pembayaran<b>${rp(tr.reduce((s,x)=>s+x.jumlah,0))}</b></div></div>`;
  }
  $("riwayat-bayar").innerHTML = tr.length ? tr.map(x=>{
    let tag = `<span class="tag t">LUNAS</span>`;
    if(orangRw!=="Semua") tag = x.dari===orangRw ? `<span class="tag k">KELUAR</span>` : `<span class="tag d">MASUK</span>`;
    return `<div class="hist"><div class="top"><span>${tag}${esc(x.dari)} → ${esc(x.ke)}</span><span>${rp(x.jumlah)}</span></div>
      <div class="meta">${fmtTgl(x.tanggal)}${x.catatan?" · "+esc(x.catatan):""}</div>
      <div class="act"><button class="del" onclick="hapusBayar(this,${x.baris},${jsArg(x.dari)},${jsArg(x.ke)},${x.jumlah})">🗑 Hapus</button></div>
    </div>`;
  }).join("") : `<div class="small mt-8">Belum ada pembayaran${orangRw!=="Semua"?" untuk "+esc(orangRw):""}.</div>`;
}

async function hapusMakan(btn, id, baris){
  const t = D.transaksi.find(x=>x.id===id && x.baris===baris); if(!t) return;
  if(!confirm(`Hapus catatan "${t.tempat}" (${rp(t.total)}, dibayar ${t.pembayar})?\n\nUtang dari catatan ini akan ikut hilang. Setelah itu Anda bisa mencatat ulang yang benar.`)) return;
  if(await kirim("hapusTransaksi", {id, baris, tempat:t.tempat, total:t.total}, btn)) toast("Catatan makan dihapus ✓");
}
async function hapusBayar(btn, baris, dari, ke, jumlah){
  if(!confirm(`Hapus pembayaran ${dari} → ${ke} sebesar ${rp(jumlah)}?`)) return;
  if(await kirim("hapusTransfer", {baris, dari, ke, jumlah}, btn)) toast("Pembayaran dihapus ✓");
}
