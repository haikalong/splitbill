/* ---------- Kartu hasil Split cepat (tampilan struk + gambar) ---------- */
const WARNA = ["#5B21D6","#00BFA5","#E65100","#C62828","#1E88E5","#8E24AA","#2E7D32","#F9A825","#00838F","#D81B60"];
function qData(){
  const T = qTotal();
  const total = Q.struk.reduce((s,x)=>s+(x.total||0),0);
  const banyak = Q.struk.length > 1;
  const judul = banyak ? "Split bill" : namaStruk(Q.struk[0],0);
  const sub = `${fmtTgl(hariIni())}${banyak?` · ${Q.struk.length} struk`:""}`;
  const orang = Q.nama.map((n,ix)=>{
    const baris = [];
    Q.struk.forEach((st,i)=>{
      const {by} = qBagianStruk(st);
      if(!(by[n]>0) || !(st.total>0)) return;
      let ket;
      if(st.cara==="Rata"){
        const p = st.peserta.filter(x=>Q.nama.includes(x)).length;
        ket = `${banyak?namaStruk(st,i):"Total bill"} (1/${p})`;
      } else {
        const mine = st.items.filter(it=>it.untuk.includes(n));
        const m = mine.map(it=>(it.menu||"Menu")+(it.untuk.length>1?` (1/${it.untuk.length})`:""));
        const menuSum = mine.reduce((a,it)=>a+(Number(it.harga)||0)/it.untuk.length,0);
        ket = (banyak?namaStruk(st,i)+": ":"") + (m.join(", ") || "Menu");
        baris.push({ket, jml:menuSum}, ...barisBiayaOrang(menuSum, by[n], qBiayaStruk(st).b));
        return;
      }
      baris.push({ket, jml:by[n]});
    });
    return {nama:n, warna:WARNA[ix%WARNA.length], total:T.bagian[n], bayar:T.dibayar[n], baris};
  }).filter(o=>o.total>0 || o.bayar>0);
  let rincian = [];
  if(!banyak && Q.struk[0].cara!=="Rata" && Q.struk[0].total>0){ const {sub:sb, b} = qBiayaStruk(Q.struk[0]); if(sb>0) rincian = rincianBiaya(sb, b); }
  return {judul, sub, total, orang, tf:T.tf, masalah:T.masalah, rincian, struk:Q.struk.map((x,i)=>({nama:namaStruk(x,i), total:x.total||0, pembayar:x.pembayar||"-"}))};
}
function qKartuHTML(d){
  let h = `<div class="kartu"><div class="k-judul">${esc(d.judul.toUpperCase())}</div><div class="k-sub">${esc(d.sub)}</div>
    <div class="k-total">${rp(d.total)}</div><div class="k-lbl">TOTAL</div>`;
  if((d.rincian||[]).length>1) h += `<div class="k-rin">${d.rincian.map(r=>`<div><span>${esc(r.ket)}</span><span>${rp(r.jml)}</span></div>`).join("")}</div>`;
  if(d.struk.length>1) h += `<div class="k-garis"></div>` + d.struk.map((s,i)=>`<div class="k-row k-kecil"><span>${i+1}. ${esc(s.nama)} · dibayar ${esc(s.pembayar)}</span><span>${rp(s.total)}</span></div>`).join("");
  d.orang.forEach(o=>{
    h += `<div class="k-garis"></div><div class="k-org"><span class="k-dot" style="background:${o.warna}">${esc(o.nama.charAt(0).toUpperCase())}</span><span class="k-nama">${esc(o.nama)}</span><b>${rp(o.total)}</b></div>`;
    h += o.baris.map(b=>`<div class="k-row"><span>${esc(b.ket)}</span><span>${rp(b.jml)}</span></div>`).join("");
    if(o.bayar>0) h += `<div class="k-row k-hijau"><span>Sudah membayar struk</span><span>${rp(o.bayar)}</span></div>`;
  });
  h += `<div class="k-garis"></div>`;
  h += d.tf.length ? `<div class="k-tf-j">Transfer</div>` + d.tf.map(t=>`<div class="k-tf"><span>${esc(t.dari)} → ${esc(t.ke)}</span><b>${rp(t.jml)}</b></div>`).join("")
                   : `<div class="k-tf-j k-tf-beres">Tidak ada yang perlu transfer</div>`;
  h += `<div class="k-kaki">Dihitung dengan Splitbill</div></div>`;
  return h;
}
// Menggambar kartu ke kanvas (tanpa pustaka luar) supaya bisa disimpan/dibagikan sebagai PNG
function qGambar(){ return gambarKartu(qData()); }
function gambarKartu(d){
  const W = 1080, P = 80, F = "system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
  const cv = document.createElement("canvas"), c = cv.getContext("2d");
  const bungkus = (teks, lebar, font)=>{ c.font=font; const kata=String(teks).split(" "), out=[]; let l="";
    kata.forEach(k=>{ const t=l?l+" "+k:k; if(c.measureText(t).width>lebar && l){ out.push(l); l=k; } else l=t; }); if(l) out.push(l); return out; };
  const gambar = (draw)=>{
    let y = 0;
    const teks = (t,x,font,warna,align)=>{ if(draw){ c.font=font; c.fillStyle=warna; c.textAlign=align||"left"; c.fillText(t,x,y); } };
    const garis = ()=>{ y+=40; if(draw){ c.strokeStyle="#C9C6BC"; c.lineWidth=3; c.setLineDash([16,12]); c.beginPath(); c.moveTo(P,y); c.lineTo(W-P,y); c.stroke(); c.setLineDash([]); } y+=56; };
    y = 150; teks(d.judul.toUpperCase(), W/2, `600 52px ${F}`, "#1F2933", "center");
    y += 56; teks(d.sub, W/2, `400 34px ${F}`, "#7A7A72", "center");
    y += 130; teks(rp(d.total), W/2, `700 120px ${F}`, "#1F2933", "center");
    y += 62; teks("TOTAL", W/2, `500 34px ${F}`, "#7A7A72", "center");
    if((d.rincian||[]).length>1){ y += 30; d.rincian.forEach(r=>{ y += 48; teks(r.ket, W/2-260, `400 32px ${F}`, "#7A7A72"); teks(rp(r.jml), W/2+260, `500 32px ${F}`, "#55554F", "right"); }); }
    if(d.struk.length>1){ garis(); d.struk.forEach((s,i)=>{ const ls = bungkus(`${i+1}. ${s.nama} · dibayar ${s.pembayar}`, W-2*P-260, `400 34px ${F}`);
      ls.forEach((l,k)=>{ teks(l, P, `400 34px ${F}`, "#55554F"); if(k===0) teks(rp(s.total), W-P, `500 34px ${F}`, "#55554F", "right"); y+=48; }); }); y-=48; }
    d.orang.forEach(o=>{
      garis(); y += 10;
      if(draw){ c.fillStyle=o.warna; c.beginPath(); c.arc(P+44, y-16, 44, 0, Math.PI*2); c.fill();
        c.font=`700 40px ${F}`; c.fillStyle="#fff"; c.textAlign="center"; c.fillText(o.nama.charAt(0).toUpperCase(), P+44, y-2); }
      teks(o.nama, P+118, `500 46px ${F}`, "#1F2933"); teks(rp(o.total), W-P, `600 46px ${F}`, "#1F2933", "right");
      y += 76;
      o.baris.forEach(b=>{ const ls = bungkus(b.ket, W-2*P-118-260, `400 36px ${F}`);
        ls.forEach((l,k)=>{ teks(l, P+118, `400 36px ${F}`, "#55554F"); if(k===0) teks(rp(b.jml), W-P, `400 36px ${F}`, "#55554F", "right"); y+=50; }); });
      if(o.bayar>0){ teks("Sudah membayar struk", P+118, `400 36px ${F}`, "#2E7D32"); teks(rp(o.bayar), W-P, `400 36px ${F}`, "#2E7D32", "right"); y+=50; }
      y -= 50;
    });
    garis();
    if(d.tf.length){
      teks("TRANSFER", P, `700 36px ${F}`, "#C62828"); y += 66;
      d.tf.forEach(t=>{ teks(`${t.dari} → ${t.ke}`, P, `500 42px ${F}`, "#1F2933"); teks(rp(t.jml), W-P, `700 42px ${F}`, "#C62828", "right"); y += 64; });
      y -= 64;
    } else teks("Tidak ada yang perlu transfer", W/2, `600 40px ${F}`, "#2E7D32", "center");
    y += 110; teks("Dihitung dengan Splitbill", W/2, `400 30px ${F}`, "#9A988F", "center");
    return y + 110;
  };
  cv.width = W; cv.height = Math.ceil(gambar(false));
  c.fillStyle = "#F3F1EA"; c.fillRect(0,0,W,cv.height);
  // kertas dengan tepi bawah bergerigi
  const H = cv.height - 40, gig = 36;
  c.fillStyle = "#FDFCF8"; c.beginPath(); c.moveTo(40,40); c.lineTo(W-40,40); c.lineTo(W-40,H);
  for(let x=W-40; x>40; x-=gig){ c.lineTo(x-gig/2, H-gig/2); c.lineTo(Math.max(40,x-gig), H); }
  c.closePath(); c.fill();
  gambar(true);
  return cv.toDataURL("image/png");
}
async function qFileGambar(d){ const url = d ? gambarKartu(d) : qGambar(); const blob = await (await fetch(url)).blob(); return {url, blob, file:new File([blob], `splitbill-${hariIni()}.png`, {type:"image/png"})}; }
const isAplikasi = ()=>!!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
async function bagikanDiAplikasi(url, nama){
  const P = window.Capacitor.Plugins;
  const tulis = await P.Filesystem.writeFile({path:nama, data:url.split(",")[1], directory:"CACHE"});
  await P.Share.share({title:"Hasil split bill", files:[tulis.uri], dialogTitle:"Bagikan hasil split bill"});
}
function qSiap(){
  if(!Q.nama.length){ toast("Belum ada nama.", true); return false; }
  const T = qTotal(); if(T.masalah.length){ toast("Lengkapi dulu: " + T.masalah[0], true); return false; }
  return true;
}
async function qBagikanGambar(){
  if(!qSiap()) return;
  try{
    const g = await qFileGambar();
    if(isAplikasi()) return await bagikanDiAplikasi(g.url, g.file.name);
    if(navigator.canShare && navigator.canShare({files:[g.file]})) return await navigator.share({files:[g.file], title:"Hasil split bill"});
    unduh(g.url, g.file.name); toast("Browser ini tidak bisa membagikan gambar langsung, jadi gambar diunduh ✓");
  }catch(e){ if(e && e.name!=="AbortError" && !/cancel/i.test(e.message||"")) toast("Gagal membagikan gambar: "+(e.message||e), true); }
}
async function qSimpanGambar(){
  if(!qSiap()) return;
  try{
    const g = await qFileGambar();
    if(isAplikasi()){ toast("Pilih tujuan penyimpanan, misalnya Galeri atau Drive."); return await bagikanDiAplikasi(g.url, g.file.name); }
    unduh(g.url, g.file.name); toast("Gambar tersimpan ✓ Cek folder Download.");
  }catch(e){ if(e && e.name!=="AbortError") toast("Gagal menyimpan gambar: "+(e.message||e), true); }
}
function unduh(url, nama){ const a=document.createElement("a"); a.href=url; a.download=nama; document.body.appendChild(a); a.click(); a.remove(); }
