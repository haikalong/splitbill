/* ---------- Kirim ---------- */
let pinResolve = null;
function mintaPin(){ return new Promise(res=>{ pinResolve=res; $("pinInput").value=""; $("pinModal").style.display="flex"; setTimeout(()=>$("pinInput").focus(),50); }); }
function tutupPin(v){ $("pinModal").style.display="none"; if(pinResolve){ pinResolve(v); pinResolve=null; } }

function status(id, kelas, teks){ const e=$(id); if(!e) return; e.className="status "+(kelas||""); e.textContent=teks||""; }
async function panggil(aksi, data, tombol, teksTunggu, statusId){
  if(!API_URL){ toast("Mode contoh: data tidak disimpan. Isi API_URL dulu.", true); return null; }
  let pin = localStorage.getItem("patunganPin");
  if(!pin){ pin = await mintaPin(); if(!pin) return null; }
  tombol.disabled = true; const teks = tombol.textContent; tombol.textContent = teksTunggu || "Menyimpan…";
  const mulai = Date.now(), ctl = new AbortController(), batas = setTimeout(()=>ctl.abort(), 120000);
  let jam = null;
  if(statusId){ status(statusId,"wait","Mengirim foto…"); jam = setInterval(()=>status(statusId,"wait",`Menunggu jawaban AI… ${Math.round((Date.now()-mulai)/1000)} detik`), 1000); }
  try{
    const r = await fetch(API_URL, {method:"POST", body: JSON.stringify({aksi, pin, data}), signal: ctl.signal});
    const teksR = await r.text();
    let j; try{ j = JSON.parse(teksR); }catch(x){ throw new Error("Jawaban server tidak terbaca. Pastikan skrip sudah di-deploy versi terbaru."); }
    if(!j.ok){ if(/PIN salah/i.test(j.error)) localStorage.removeItem("patunganPin"); throw new Error(j.error); }
    localStorage.setItem("patunganPin", pin);
    if(statusId) status(statusId,"ok",`Selesai dalam ${Math.round((Date.now()-mulai)/1000)} detik.`);
    return j;
  }catch(e){
    const m = e.name==="AbortError" ? "Tidak ada jawaban setelah 2 menit. Coba lagi atau pakai foto yang lebih kecil." : (e.message || String(e));
    if(statusId) status(statusId,"err","Gagal: "+m); else toast(m, true);
    return null;
  }
  finally{ clearTimeout(batas); if(jam) clearInterval(jam); tombol.disabled = false; tombol.textContent = teks; }
}
async function kirim(aksi, data, tombol){
  const j = await panggil(aksi, data, tombol);
  if(!j) return false;
  D = j.data; render(); return true;
}

/* Anggota */
async function tambahAnggota(){
  const nama = $("namaBaru").value.trim(); if(!nama) return;
  if(await kirim("anggota", {nama}, document.querySelector(".addm button"))){ $("namaBaru").value=""; toast("Anggota ditambahkan ✓"); }
}
