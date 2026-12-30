/* Pemuat: memasang komponen HTML dari folder components/, lalu menjalankan
   skrip di folder js/ satu per satu sesuai urutan. File baru harus ditambahkan
   ke daftar SKRIP di sini dan ke daftar SHELL di sw.js. */
const SKRIP = ["inti", "data", "hitung", "tampilan", "catat", "biaya", "simpan", "pelunasan", "profil", "struk-ai", "split-cepat", "kartu", "peringkat", "hasil", "pwa", "mulai"];

// Dipasang paling awal supaya tawaran "Pasang aplikasi" dari browser tidak terlewat
let promptPasang = null;
window.addEventListener("beforeinstallprompt", e=>{
  e.preventDefault(); promptPasang = e;
  const b = document.getElementById("btn-pasang"); if(b) b.style.display = "block";
});

async function pasangKomponen(){
  const slot = [...document.querySelectorAll("[data-komponen]")];
  await Promise.all(slot.map(async el=>{
    const r = await fetch("components/" + el.dataset.komponen + ".html");
    if(!r.ok) throw new Error("Komponen " + el.dataset.komponen + " gagal dimuat (" + r.status + ")");
    el.outerHTML = await r.text();
  }));
}
function jalankanSkrip(nama){
  return new Promise((ok, gagal)=>{
    const s = document.createElement("script");
    s.src = "js/" + nama + ".js";
    s.onload = ok; s.onerror = ()=>gagal(new Error("Skrip " + nama + " gagal dimuat"));
    document.body.appendChild(s);
  });
}
(async ()=>{
  try{
    await pasangKomponen();
    for(const n of SKRIP) await jalankanSkrip(n);
  }catch(e){
    document.body.insertAdjacentHTML("afterbegin", '<div class="status err">Aplikasi gagal dimuat: ' + String(e.message||e).replace(/[<>&]/g,"") + '</div>');
  }
})();
