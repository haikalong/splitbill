/* ---------- Profil anggota: rekening bank / e-wallet ---------- */
const profilDari = n => (D && D.profil && D.profil[n]) || {rekening:[], diubah:""};
const fmtWaktu = s => { const [tgl, jam] = String(s||"").split(" "); return tgl ? fmtTgl(tgl) + (jam ? " " + jam : "") : ""; };
let pfNama = null;

// Daftar rekening seseorang, masing-masing dengan tombol Salin
function htmlRekening(n){
  const r = profilDari(n).rekening;
  if(!r.length) return `<div class="small">${esc(n)} belum mengisi rekening atau e-wallet.</div>`;
  return r.map(x=>`<div class="rek">
      <div class="rek-isi"><div class="tebal">${esc(x.jenis)}</div><div class="rek-no">${esc(x.nomor)}</div>${x.atasNama?`<div class="small">a.n. ${esc(x.atasNama)}</div>`:""}</div>
      <button class="btn btn-ghost btn-s" onclick="salinNomor(${jsArg(x.nomor)})">Salin</button>
    </div>`).join("");
}

function bukaProfil(n){
  pfNama = n; $("pf-judul").textContent = "Profil " + n;
  tampilProfil(); $("profilModal").style.display = "flex";
}
function tutupProfil(){ $("profilModal").style.display = "none"; pfNama = null; }
function tampilProfil(){
  if(!pfNama) return;
  const p = profilDari(pfNama);
  $("pf-diubah").textContent = p.diubah ? "Terakhir diubah " + fmtWaktu(p.diubah) : "";
  $("pf-daftar").innerHTML = htmlRekening(pfNama);
  $("pf-lihat").classList.remove("sembunyi"); $("pf-ubah").classList.add("sembunyi");
}
function ubahProfil(){
  const r = profilDari(pfNama).rekening;
  [1,2].forEach(k=>{ const x = r[k-1] || {}; $("pf-j"+k).value = x.jenis||""; $("pf-n"+k).value = x.nomor||""; $("pf-a"+k).value = x.atasNama||""; });
  $("pf-lihat").classList.add("sembunyi"); $("pf-ubah").classList.remove("sembunyi");
  $("pf-j1").focus();
}
async function simpanProfil(){
  const rekening = [1,2].map(k=>({jenis:$("pf-j"+k).value.trim(), nomor:$("pf-n"+k).value.trim(), atasNama:$("pf-a"+k).value.trim()}))
    .filter(x=>x.jenis || x.nomor || x.atasNama);
  for(const [i,x] of rekening.entries()){
    if(!x.jenis) return toast(`Rekening ${i+1}: isi nama bank atau e-wallet.`, true);
    if(!/^\+?[0-9][0-9 .\-]{4,29}$/.test(x.nomor)) return toast(`Rekening ${i+1}: nomor hanya boleh angka (5 sampai 30 digit).`, true);
  }
  const nama = pfNama;
  if(await kirim("profil", {nama, rekening}, $("pf-simpan"))){
    toast("Rekening " + nama + " tersimpan ✓");
    if(pfNama === nama) tampilProfil();
  }
}

async function salinNomor(no){
  const angka = String(no).replace(/[\s.\-]/g, "");
  try{ await navigator.clipboard.writeText(angka); }
  catch(e){
    // Cadangan untuk browser atau WebView yang menolak clipboard
    const t = document.createElement("textarea"); t.value = angka; document.body.appendChild(t); t.select();
    const ok = document.execCommand && document.execCommand("copy"); t.remove();
    if(!ok) return toast("Tidak bisa menyalin. Nomor: " + angka, true);
  }
  toast("Nomor " + angka + " disalin ✓");
}

// Rekening penerima di halaman Pelunasan, diperbarui setiap kali "Ke" berubah
function rekeningPelunasan(){
  const el = $("t-rek"), ke = $("t-ke").value;
  if(!el) return;
  if(!D || !ke){ el.innerHTML = ""; return; }
  const ada = profilDari(ke).rekening.length;
  el.innerHTML = `<div class="small tebal">Transfer ke rekening ${esc(ke)}</div>` + htmlRekening(ke) +
    `<button class="link" onclick="bukaProfil(${jsArg(ke)})">${ada ? "Lihat atau ubah rekening " : "Isi rekening "}${esc(ke)}</button>`;
}
