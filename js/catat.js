/* ---------- Form makan ---------- */
function setCara(c){
  cara = c;
  if(c==="Rata"){ $("m-tot").readOnly = false; $("m-tot").classList.remove("auto"); }
  $("seg-rata").classList.toggle("on", c==="Rata"); $("seg-menu").classList.toggle("on", c!=="Rata");
  $("box-rata").style.display = c==="Rata"?"block":"none"; $("box-menu").style.display = c==="Rata"?"none":"block";
  preview();
}
function tambahBarisMenu(){
  const div = document.createElement("div"); div.className="menu-row";
  const ke = $("menu-rows").children.length, ang = D?D.anggota:[];
  div.innerHTML = `<select oninput="preview()">${ang.map((n,i)=>`<option ${ang.length&&i===ke%ang.length?"selected":""}>${esc(n)}</option>`).join("")}</select>
    <input placeholder="Menu" oninput="preview()"><input type="number" inputmode="numeric" placeholder="Harga" oninput="preview()">
    <button class="x" onclick="this.parentElement.remove();preview()">×</button>`;
  $("menu-rows").appendChild(div); preview();
}
function bacaMenu(){
  if(itemsStruk){
    const out = [];
    itemsStruk.forEach(it=>{
      const h = Number(it.harga)||0, u = it.untuk||[];
      if(h>0 && u.length) u.forEach(n=>out.push({nama:n, menu:(it.menu||"")+(u.length>1?` (dibagi ${u.length})`:""), harga:h/u.length}));
    });
    return out;
  }
  return [...document.querySelectorAll("#menu-rows .menu-row")].map(r=>{
    const [s,m,h] = r.querySelectorAll("select,input");
    return {nama:s.value, menu:m.value.trim(), harga:Number(h.value)};
  }).filter(x=>x.harga>0);
}
let totalSebelum = null; // total ketikan pengguna selama total dihitung dari servis/pajak
function preview(){
  if(!D) return;
  // Servis/pajak diisi manual: total struk dihitung otomatis dan kolom total dikunci
  let biaya = null;
  if(cara!=="Rata" && (persen($("m-servis").value)!==null || persen($("m-pajak").value)!==null)){
    const subAll = itemsStruk ? itemsStruk.reduce((t,it)=>t+(Number(it.harga)||0),0) : bacaMenu().reduce((t,r)=>t+r.harga,0);
    biaya = hitungBiaya(subAll, 0, opsiForm());
    if(totalSebelum===null) totalSebelum = $("m-tot").value;
    $("m-tot").value = biaya.total || ""; $("m-tot").readOnly = true; $("m-tot").classList.add("auto");
  } else {
    if(totalSebelum!==null){ $("m-tot").value = totalSebelum; totalSebelum = null; }
    $("m-tot").readOnly = false; $("m-tot").classList.remove("auto");
  }
  const tot = Number($("m-tot").value)||0, byr = $("m-byr").value;
  let html = "";
  if(cara==="Rata"){
    const p = [...document.querySelectorAll("#m-peserta .chip.on")].map(e=>e.dataset.n);
    $("m-jml").textContent = p.length ? `${p.length} dari ${D.anggota.length} orang ikut` : "Belum ada yang dipilih. Ketuk nama yang ikut.";
    if(!p.length) html = `<span class="warn">Pilih minimal satu peserta.</span>`;
    else { const s = tot/p.length; html = p.map(n=>`<div><span>${esc(n)}${n===byr?" (yang bayar)":""}</span><b>${rp(s)}</b></div>`).join(""); }
  } else {
    const rows = bacaMenu(), sum = rows.reduce((s,r)=>s+r.harga,0);
    const belum = itemsStruk ? itemsStruk.filter(it=>Number(it.harga)>0 && !(it.untuk||[]).length).length : 0;
    if(belum) html = `<span class="warn">${belum} menu belum dipilih siapa yang makan.</span>`;
    if(!rows.length) html = `<span class="warn">Isi minimal satu menu beserta harganya.</span>`;
    else {
      const sumAll = itemsStruk ? itemsStruk.reduce((s,it)=>s+(Number(it.harga)||0),0) : sum;
      const f = tot>0 ? tot/(belum ? sumAll : sum) : 1, by = {};
      rows.forEach(r=>by[r.nama]=(by[r.nama]||0)+r.harga*f);
      html = Object.entries(by).map(([n,v])=>`<div><span>${esc(n)}${n===byr?" (yang bayar)":""}</span><b>${rp(v)}</b></div>`).join("");
      if(!belum && tot>0){
        const b = biaya || hitungBiaya(sum, tot);
        const rin = rincianBiaya(sum, b);
        if(rin.length>1) html += `<div class="rincian-biaya">${rin.map(x=>`<div class="small"><span>${esc(x.ket)}</span><span>${rp(x.jml)}</span></div>`).join("")}<div class="small tebal"><span>Total</span><span>${rp(tot)}</span></div></div>`;
      }
      if(tot>0 && f<1) html += `<span class="warn">Total struk lebih kecil dari jumlah harga menu. Periksa lagi.</span>`;
      if(belum) html = `<span class="warn">${belum} menu belum dipilih siapa yang makan.</span>` + html;
    }
  }
  $("m-prev").innerHTML = tot>0 ? `<div class="prev-judul"><span>Bagian masing-masing</span></div>`+html : `<span class="small">Isi total struk untuk melihat bagian masing-masing.</span>`;
}
["m-tot","m-byr"].forEach(id=>document.addEventListener("input", e=>{ if(e.target.id===id) preview(); }));


/* Simpan catatan makan */
async function kirimMakan(){
  const data = {tanggal:$("m-tgl").value, tempat:$("m-tmp").value.trim(), pembayar:$("m-byr").value, total:Number($("m-tot").value), cara};
  if(!data.tanggal||!data.tempat||!(data.total>0)) return toast("Isi tanggal, tempat, dan total.", true);
  if(cara==="Rata"){ data.peserta = [...document.querySelectorAll("#m-peserta .chip.on")].map(e=>e.dataset.n); if(!data.peserta.length) return toast("Pilih peserta.", true); }
  else {
    if(itemsStruk && itemsStruk.some(it=>Number(it.harga)>0 && !(it.untuk||[]).length)) return toast("Masih ada menu yang belum dipilih siapa yang makan.", true);
    data.menu = bacaMenu().map(m=>({...m, harga: Math.round(m.harga*100)/100}));
    data.servis = persen($("m-servis").value); data.pajak = persen($("m-pajak").value);
    data.servisUnit = $("m-servis-u").value; data.pajakUnit = $("m-pajak-u").value;
    if(!data.menu.length) return toast("Isi menu dan harga.", true);
  }
  if(await kirim("transaksi", data, $("m-kirim"))){
    toast("Tersimpan ✓"); document.querySelectorAll("#m-peserta .chip.on").forEach(e=>e.classList.remove("on")); totalSebelum=null; $("m-tmp").value=""; $("m-tot").value=""; $("m-servis").value=""; $("m-pajak").value=""; $("menu-rows").innerHTML=""; tambahBarisMenu(); tambahBarisMenu();
    tutupStruk(); $("s-cat").value=""; $("s-prev").style.display="none"; $("s-file").value=""; fotoB64=null; buka("ringkasan");
  }
}
function pilihSemuaPeserta(){
  const c = [...document.querySelectorAll("#m-peserta .chip")], semua = c.length && c.every(e=>e.classList.contains("on"));
  c.forEach(e=>e.classList.toggle("on", !semua)); preview();
}
