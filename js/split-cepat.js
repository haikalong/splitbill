/* ---------- Split cepat (tidak tersimpan ke Sheet), bisa beberapa struk ---------- */
const Q_KEY = "splitCepat";
const strukBaru = (nama)=>({ket:"", total:0, pembayar: nama[0]||"", cara:"Rata", peserta:[...nama], items:[]});
let Q = {nama:[], struk:[strukBaru([])], aktif:0}, qFoto = null;
try{
  const sv = JSON.parse(localStorage.getItem(Q_KEY)||"null");
  if(sv && Array.isArray(sv.nama)){
    if(Array.isArray(sv.struk) && sv.struk.length) Q = {nama:sv.nama, struk:sv.struk, aktif:Math.min(sv.aktif||0, sv.struk.length-1)};
    else Q = {nama:sv.nama, struk:[{ket:sv.ket||"", total:sv.total||0, pembayar:sv.pembayar||"", cara:sv.cara||"Rata", peserta:sv.peserta||[], items:sv.items||[]}], aktif:0}; // data versi lama
  }
}catch(e){}
const S = ()=>Q.struk[Q.aktif];
function qSimpan(){ try{ localStorage.setItem(Q_KEY, JSON.stringify(Q)); }catch(e){} }
const namaStruk = (st,i)=> st.ket ? st.ket : `Struk ${i+1}`;

function qTambahNama(){
  const v = $("q-namabaru").value.trim(); if(!v) return;
  v.split(",").map(x=>x.trim()).filter(Boolean).forEach(n=>{
    if(Q.nama.some(a=>a.toLowerCase()===n.toLowerCase())) return toast(`${n} sudah ada.`, true);
    Q.nama.push(n);
    Q.struk.forEach(st=>{ if(!st.peserta.includes(n)) st.peserta.push(n); if(!st.pembayar && Q.nama.length===1) st.pembayar = n; });
  });
  $("q-namabaru").value=""; qRender();
}
function qHapusNama(i){
  const n = Q.nama[i];
  if(!confirm(`Hapus ${n} dari semua struk?`)) return;
  Q.nama.splice(i,1);
  Q.struk.forEach(st=>{
    st.peserta = st.peserta.filter(x=>x!==n);
    st.items.forEach(it=>it.untuk = it.untuk.filter(x=>x!==n));
    if(st.pembayar===n) st.pembayar = ""; // harus dipilih ulang
  });
  qRender();
}
function qTambahStruk(){ Q.struk.push(strukBaru(Q.nama)); Q.aktif = Q.struk.length-1; qResetFoto(); qRender(); $("q-ket").focus(); }
function qPilihStruk(i){ Q.aktif = i; qResetFoto(); qRender(); }
function qHapusStruk(){
  const st = S();
  if(!confirm(`Hapus ${namaStruk(st,Q.aktif)}?`)) return;
  Q.struk.splice(Q.aktif,1);
  if(!Q.struk.length) Q.struk.push(strukBaru(Q.nama));
  Q.aktif = Math.max(0, Q.aktif-1); qResetFoto(); qRender();
}
function qResetFoto(){ qFoto=null; const p=$("q-prev"); if(p) p.style.display="none"; if($("q-cat")) $("q-cat").value=""; if($("q-file")) $("q-file").value=""; status("q-status",""); }
function qCara(c){ S().cara=c; qRender(); }
function qTogglePeserta(x){ const n=Q.nama[x], p=S().peserta, k=p.indexOf(n); if(k>=0) p.splice(k,1); else p.push(n); qRender(); }
function qToggleUntuk(i,x){ const n=Q.nama[x], u=S().items[i].untuk, k=u.indexOf(n); if(k>=0) u.splice(k,1); else u.push(n); qRender(); }
function qSemua(i){ const it=S().items[i]; it.untuk = Q.nama.every(n=>it.untuk.includes(n)) ? [] : [...Q.nama]; qRender(); }

function qTabs(){
  $("q-tabs").innerHTML = Q.struk.map((st,i)=>`<span class="chip ${i===Q.aktif?"on":""}" onclick="qPilihStruk(${i})">${i+1}. ${esc(namaStruk(st,i).slice(0,18))}${st.total?` · ${rp(st.total)}`:""}</span>`).join("");
  $("q-judul").textContent = `Struk ${Q.aktif+1} dari ${Q.struk.length}`;
}
function qRender(){
  const st = S();
  $("q-nama").innerHTML = Q.nama.length ? Q.nama.map((n,i)=>`<span class="chip on" onclick="qHapusNama(${i})">${esc(n)}<span class="rm">×</span></span>`).join("") : `<span class="small">Belum ada nama. Tambahkan di bawah.</span>`;
  qBiayaStruk(st);
  qTabs();
  const qAuto = st.cara!=="Rata" && (persen(st.servis)!==null || persen(st.pajak)!==null);
  $("q-ket").value = st.ket; $("q-tot").value = st.total || ""; $("q-tot").readOnly = qAuto; $("q-tot").classList.toggle("auto", qAuto);
  $("q-servis").value = st.servis ?? ""; $("q-pajak").value = st.pajak ?? "";
  $("q-servis-u").value = st.servisUnit==="rp" ? "rp" : "%"; $("q-pajak-u").value = st.pajakUnit==="rp" ? "rp" : "%";
  $("q-byr").innerHTML = `<option value="">(belum dipilih)</option>` + Q.nama.map(n=>`<option ${n===st.pembayar?"selected":""}>${esc(n)}</option>`).join("");
  $("q-seg-rata").classList.toggle("on", st.cara==="Rata"); $("q-seg-menu").classList.toggle("on", st.cara!=="Rata");
  $("q-box-rata").style.display = st.cara==="Rata"?"block":"none"; $("q-box-menu").style.display = st.cara==="Rata"?"none":"block";
  $("q-peserta").innerHTML = Q.nama.map((n,x)=>`<span class="chip ${st.peserta.includes(n)?"on":""}" onclick="qTogglePeserta(${x})">${esc(n)}</span>`).join("") || `<span class="small">Tambahkan nama dulu.</span>`;
  $("q-items").innerHTML = st.items.map((it,i)=>{
    const semua = Q.nama.length && Q.nama.every(n=>it.untuk.includes(n));
    return `<div class="item ${it.untuk.length?"":"kosong"}">
      <div class="baris"><input value="${esc(it.menu)}" placeholder="Menu" oninput="S().items[${i}].menu=this.value;qSimpan()">
      <input type="number" inputmode="numeric" value="${it.harga||""}" placeholder="Harga" oninput="S().items[${i}].harga=Number(this.value)||0;qHitung()">
      <button class="x" onclick="S().items.splice(${i},1);qRender()">×</button></div>
      <div class="chips">${Q.nama.map((n,x)=>`<span class="chip ${it.untuk.includes(n)?"on":""}" onclick="qToggleUntuk(${i},${x})">${esc(n)}</span>`).join("")}
      ${Q.nama.length?`<span class="chip semua ${semua?"on":""}" onclick="qSemua(${i})">Bagi semua</span>`:""}</div>
      ${it.untuk.length?"":`<div class="hint">Pilih siapa yang makan menu ini.</div>`}
    </div>`;
  }).join("") || `<div class="small mb-8">Belum ada menu. Foto struk atau tambah manual.</div>`;
  qHitung();
}

// Bagian tiap orang untuk satu struk
function qBiayaStruk(st){
  const sub = st.items.reduce((a,it)=>a+(Number(it.harga)||0),0);
  if(st.cara!=="Rata" && (persen(st.servis)!==null || persen(st.pajak)!==null)){
    const b = hitungBiaya(sub, 0, opsiStruk(st));
    if(st.totalSebelum===undefined) st.totalSebelum = st.total;
    st.total = b.total; return {sub, b};
  }
  if(st.totalSebelum!==undefined){ st.total = st.totalSebelum; delete st.totalSebelum; }
  return {sub, b: hitungBiaya(sub, st.total||0)};
}
function qBagianStruk(st){
  qBiayaStruk(st);
  const by = {}; Q.nama.forEach(n=>by[n]=0);
  let warn = "", info = "";
  if(!(st.total>0)) warn = "Isi total struk.";
  if(st.cara==="Rata"){
    const p = st.peserta.filter(n=>Q.nama.includes(n));
    if(!p.length) warn = warn || "Pilih siapa yang ikut.";
    else if(st.total>0) p.forEach(n=>by[n] += st.total/p.length);
  } else {
    const all = st.items.reduce((s,it)=>s+(Number(it.harga)||0),0);
    const belum = st.items.filter(it=>Number(it.harga)>0 && !it.untuk.length).length;
    if(!st.items.length) warn = warn || "Tambahkan menu.";
    else if(belum) warn = `${belum} menu belum dipilih siapa yang makan.`;
    const f = st.total>0 && all>0 ? st.total/all : 1;
    st.items.forEach(it=>{ const h=(Number(it.harga)||0)*f; if(it.untuk.length) it.untuk.forEach(n=>by[n]+=h/it.untuk.length); });
    if(st.total>0 && all>0 && !belum){ const rin = rincianBiaya(all, qBiayaStruk(st).b); if(rin.length>1) info = rin.slice(1).map(x=>`${x.ket} ${rp(x.jml)}`).join(" · ") + " sudah dibagi sesuai harga menu."; }
  }
  if(!warn && !st.pembayar) warn = "Pilih siapa yang membayar struk ini.";
  return {by, warn, info};
}
// Gabungan semua struk: utang dua arah saling dikurangi
function qTotal(){
  const owe = {}, dibayar = {}, bagian = {}, masalah = [];
  Q.nama.forEach(n=>{ dibayar[n]=0; bagian[n]=0; });
  Q.struk.forEach((st,i)=>{
    const {by, warn} = qBagianStruk(st);
    if(warn) masalah.push(`${namaStruk(st,i)}: ${warn}`);
    if(!(st.total>0)) return;
    Q.nama.forEach(n=>bagian[n]+=by[n]);
    if(st.pembayar && Q.nama.includes(st.pembayar)){
      dibayar[st.pembayar] += st.total;
      Q.nama.forEach(n=>{ if(n!==st.pembayar && by[n]>0){ owe[n]=owe[n]||{}; owe[n][st.pembayar]=(owe[n][st.pembayar]||0)+by[n]; } });
    }
  });
  const tf = [];
  Q.nama.forEach((a,i)=>Q.nama.forEach((b,j)=>{
    if(j<=i) return;
    const net = ((owe[a]||{})[b]||0) - ((owe[b]||{})[a]||0);
    // Selisih di bawah Rp1 hanya sisa pembulatan, jadi tidak perlu transfer.
    if(net >= 1) tf.push({dari:a, ke:b, jml:Math.round(net)});
    else if(net <= -1) tf.push({dari:b, ke:a, jml:Math.round(-net)});
  }));
  return {tf, dibayar, bagian, masalah};
}

function qHitung(){
  const st = S(), {by, warn, info} = qBagianStruk(st);
  qSimpan();
  if(st.cara!=="Rata" && (persen(st.servis)!==null || persen(st.pajak)!==null)){ $("q-tot").value = st.total || ""; $("q-tot").readOnly = true; $("q-tot").classList.add("auto"); qTabs(); }
  else {
    $("q-tot").readOnly = false; $("q-tot").classList.remove("auto");
    if((Number($("q-tot").value)||0) !== (st.total||0)){ $("q-tot").value = st.total || ""; qTabs(); }
  }
  const isi = Q.nama.filter(n=>by[n]>0);
  let h = "";
  if(warn) h += `<div class="small peringatan mb-6">${esc(warn)}</div>`;
  else if(info) h += `<div class="small info-biru mb-6">${esc(info)}</div>`;
  if(isi.length) h += `<div class="small sub-judul">Bagian di struk ini</div>` + isi.map(n=>`<div class="r"><span>${esc(n)}${n===st.pembayar?" (yang bayar)":""}</span><b>${rp(by[n])}</b></div>`).join("");
  $("q-hasil-struk").innerHTML = h;

  if(!Q.nama.length){ $("q-hasil").innerHTML = `<div class="small">Tambahkan nama dan struk untuk melihat total akhir.</div>`; return; }
  const d = qData();
  $("q-hasil").innerHTML = (d.masalah.length ? `<div class="small peringatan mb-8">${d.masalah.map(esc).join("<br>")}</div>` : "") + qKartuHTML(d);
}

function qTeks(){
  const T = qTotal();
  const totalSemua = Q.struk.reduce((s,x)=>s+(x.total||0),0);
  let t = `Split bill (${fmtTgl(hariIni())})\n` + Q.struk.map((x,i)=>`${i+1}. ${namaStruk(x,i)}: ${rp(x.total||0)} (dibayar ${x.pembayar||"-"})`).join("\n");
  t += `\nTotal: ${rp(totalSemua)}\n\nBagian per orang:\n` + Q.nama.filter(n=>T.bagian[n]>0).map(n=>`- ${n}: ${rp(T.bagian[n])}`).join("\n");
  t += T.tf.length ? `\n\nTransfer akhir:\n` + T.tf.map(x=>`- ${x.dari} → ${x.ke}: ${rp(x.jml)}`).join("\n") : `\n\nTidak ada yang perlu transfer.`;
  return t;
}
async function qBagikan(){
  if(!Q.nama.length) return toast("Belum ada nama.", true);
  const T = qTotal();
  if(T.masalah.length) return toast("Lengkapi dulu: " + T.masalah[0], true);
  const t = qTeks();
  try{
    if(isAplikasi()) return await window.Capacitor.Plugins.Share.share({title:"Hasil split bill", text:t, dialogTitle:"Bagikan hasil split bill"});
    if(navigator.share){ await navigator.share({text:t}); return; }
    await navigator.clipboard.writeText(t); toast("Hasil disalin ✓ Tinggal tempel.");
  }catch(e){ if(e && e.name!=="AbortError" && !/cancel/i.test(e.message||"")){ try{ await navigator.clipboard.writeText(t); toast("Hasil disalin ✓"); }catch(x){ toast("Tidak bisa membagikan dari browser ini.", true); } } }
}
function qBaru(){
  if((Q.nama.length || Q.struk.some(s=>s.total||s.items.length)) && !confirm("Mulai split baru? Semua nama dan struk akan dihapus dari HP ini.")) return;
  Q = {nama:[], struk:[strukBaru([])], aktif:0}; qResetFoto(); qRender();
}
