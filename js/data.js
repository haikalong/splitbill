/* ---------- Data ---------- */
async function muat(){
  $("sub").textContent = "Memuat data…";
  try{
    if(!API_URL){ $("demo").style.display="block"; D = JSON.parse(JSON.stringify(CONTOH)); }
    else {
      let pin = localStorage.getItem("patunganPin");
      if(!pin) pin = await mintaPin();
      if(!pin) return terkunci();
      const r = await fetch(API_URL, {method:"POST", body: JSON.stringify({aksi:"baca", pin})});
      const j = await r.json();
      if(!j.ok){
        if(/PIN salah/i.test(j.error)) localStorage.removeItem("patunganPin");
        if(/PIN/i.test(j.error)){ toast(j.error, true); return terkunci(); }
        throw new Error(j.error||"Gagal memuat");
      }
      localStorage.setItem("patunganPin", pin);
      D = j;
    }
    render();
    $("sub").textContent = "Diperbarui " + new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
  }catch(e){
    $("sub").textContent = "Gagal memuat data";
    toast("Gagal memuat: " + e.message, true);
  }
}

// Tanpa PIN yang benar, data grup tidak ditampilkan. Split cepat tetap bisa dipakai.
function terkunci(){
  $("sub").textContent = "Data terkunci";
  if(!D) $("utang").innerHTML = `<div class="small">Data grup terkunci. Ketuk "Muat ulang", lalu masukkan PIN grup.</div>`;
}
