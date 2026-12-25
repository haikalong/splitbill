/* ---------- Foto struk + Gemini ---------- */
let itemsStruk = null, fotoB64 = null;
function pilihFoto(inp){
  const f = inp.files && inp.files[0]; if(!f) return;
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = ()=>{
    const maks = 1600, sk = Math.min(1, maks/Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width*sk); c.height = Math.round(img.height*sk);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const durl = c.toDataURL("image/jpeg", 0.82);
    fotoB64 = durl.split(",")[1];
    $("s-prev").src = durl; $("s-prev").style.display = "block";
    URL.revokeObjectURL(url);
  };
  img.onerror = ()=>toast("Foto tidak bisa dibuka. Coba format JPG/PNG.", true);
  img.src = url;
}
async function bacaStruk(){
  if(!fotoB64) return toast("Pilih atau foto struk dulu.", true);
  if(!D) return toast('Buka data grup dulu: ketuk "Muat ulang".', true);
  const j = await panggil("bacaStruk", {gambar: fotoB64, mime:"image/jpeg", catatan: $("s-cat").value.trim()}, $("s-baca"), "✨ Membaca struk…", "s-status");
  if(!j) return;
  const st = j.struk || {};
  if(st.terbaca === false || !(st.items||[]).length){ return status("s-status","err","Struk tidak terbaca" + (st.catatan_ai ? ": " + st.catatan_ai : ". Coba foto lebih jelas.")); }
  status("s-status","ok",`Terbaca ${st.items.length} menu ✓ Cek di bawah dan pilih siapa yang makan.`);
  if(st.tempat) $("m-tmp").value = st.tempat;
  if(st.total > 0){ $("m-tot").value = st.total; totalSebelum = null; }
  if(/^\d{4}-\d{2}-\d{2}$/.test(st.tanggal||"") && st.tanggal <= hariIni()) $("m-tgl").value = st.tanggal;
  itemsStruk = st.items.map(it=>({menu: it.qty>1 ? `${it.menu} x${it.qty}` : it.menu, harga: it.harga, untuk: it.untuk||[]}));
  setCara("Per menu"); $("struk-box").style.display="block"; $("manual-box").style.display="none";
  renderStruk();
  const jum = st.items.reduce((s,i)=>s+i.harga,0);
  toast(`Terbaca ${st.items.length} menu ✓ Cek dan pilih siapa yang makan.`);
  if(st.total>0 && jum>st.total*1.02) toast("Jumlah harga menu melebihi total struk. Mohon cek lagi.", true);
  $("struk-box").scrollIntoView({behavior:"smooth", block:"start"});
}
function renderStruk(){
  if(!itemsStruk) return;
  $("struk-items").innerHTML = itemsStruk.map((it,i)=>{
    const semua = D.anggota.length && D.anggota.every(n=>it.untuk.includes(n));
    return `<div class="item ${it.untuk.length?"":"kosong"}">
      <div class="baris"><input value="${esc(it.menu)}" placeholder="Menu" oninput="itemsStruk[${i}].menu=this.value">
      <input type="number" inputmode="numeric" value="${it.harga}" oninput="itemsStruk[${i}].harga=Number(this.value);preview()">
      <button class="x" onclick="itemsStruk.splice(${i},1);renderStruk()">×</button></div>
      <div class="chips pilihan">${D.anggota.map(n=>`<span class="chip ${it.untuk.includes(n)?"on":""}" onclick="toggleUntuk(${i},${jsArg(n)})">${esc(n)}</span>`).join("")}
      <span class="chip semua ${semua?"on":""}" onclick="semuaUntuk(${i})">Bagi semua</span></div>
      ${it.untuk.length>1?`<div class="small mt-4">Dibagi ${it.untuk.length} orang, masing-masing ${rp((Number(it.harga)||0)/it.untuk.length)} sebelum pajak/servis.</div>`:""}
      ${it.untuk.length?"":`<div class="hint">Pilih siapa yang makan menu ini.</div>`}
    </div>`;
  }).join("") || `<div class="small">Tidak ada menu. Tambahkan manual.</div>`;
  preview();
}
function toggleUntuk(i,n){ const u=itemsStruk[i].untuk; const k=u.indexOf(n); if(k>=0) u.splice(k,1); else u.push(n); renderStruk(); }
function semuaUntuk(i){ const it=itemsStruk[i]; it.untuk = D.anggota.every(n=>it.untuk.includes(n)) ? [] : [...D.anggota]; renderStruk(); }
function tambahItemStruk(){ itemsStruk.push({menu:"", harga:0, untuk:[]}); renderStruk(); }
function tutupStruk(){ itemsStruk=null; $("struk-box").style.display="none"; $("manual-box").style.display="block"; preview(); }


/* Foto struk untuk Split cepat */
function kompres(file, cb){
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = ()=>{
    const sk = Math.min(1, 1600/Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width=Math.round(img.width*sk); c.height=Math.round(img.height*sk);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url);
    cb(c.toDataURL("image/jpeg",0.82));
  };
  img.onerror = ()=>toast("Foto tidak bisa dibuka. Coba format JPG/PNG.", true);
  img.src = url;
}
function qPilihFoto(inp){ const f=inp.files&&inp.files[0]; if(!f) return; kompres(f, d=>{ qFoto=d.split(",")[1]; $("q-prev").src=d; $("q-prev").style.display="block"; }); }
async function qBacaStruk(){
  if(!qFoto) return toast("Pilih atau foto struk dulu.", true);
  if(!Q.nama.length) return toast("Tambahkan nama dulu supaya AI bisa mencocokkan.", true);
  const tujuan = S();
  const j = await panggil("bacaStruk", {gambar:qFoto, mime:"image/jpeg", catatan:$("q-cat").value.trim(), nama:Q.nama}, $("q-baca"), "✨ Membaca struk…", "q-status");
  if(!j) return;
  const st = j.struk||{};
  if(!Q.struk.includes(tujuan)) return toast("Struk itu sudah dihapus, hasil bacaan dibuang.", true);
  if(st.terbaca===false || !(st.items||[]).length) return status("q-status","err","Struk tidak terbaca"+(st.catatan_ai?": "+st.catatan_ai:". Coba foto lebih jelas."));
  status("q-status","ok",`Terbaca ${st.items.length} menu ✓ Cek dan pilih siapa yang makan.`);
  if(st.tempat && !tujuan.ket) tujuan.ket = st.tempat;
  if(st.total>0){ tujuan.total = st.total; delete tujuan.totalSebelum; }
  tujuan.items = st.items.map(it=>({menu: it.qty>1?`${it.menu} x${it.qty}`:it.menu, harga:it.harga, untuk:(it.untuk||[]).filter(n=>Q.nama.includes(n))}));
  tujuan.cara = "Per menu"; Q.aktif = Q.struk.indexOf(tujuan); qRender();
}
