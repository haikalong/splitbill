/* ====== PENGATURAN: tempel alamat Web App Apps Script di sini ====== */
const API_URL = "https://script.google.com/macros/s/AKfycby_5nawTuv2XmL6jU5mADf2a91I-dKkGcRSfr4Eo7JcIdjyhOvDruQcmjkOrRWtmRRPFQ/exec";
/* =================================================================== */

const CONTOH = {
  anggota:["Alwan","Chris","Ikal"],
  transaksi:[
    {id:"T001",tanggal:"2026-12-19",tempat:"Saldo awal: utang lama Alwan ke Ikal",pembayar:"Ikal",total:111000,cara:"Rata",peserta:"Alwan"},
    {id:"T002",tanggal:"2026-12-19",tempat:"Saldo awal: utang lama Chris ke Alwan",pembayar:"Alwan",total:54000,cara:"Rata",peserta:"Chris"},
    {id:"T003",tanggal:"2026-12-19",tempat:"Ayam",pembayar:"Alwan",total:55000,cara:"Rata",peserta:"Alwan, Chris, Ikal"}
  ],
  menu:[],
  transfer:[{tanggal:"2026-12-20",dari:"Alwan",ke:"Ikal",jumlah:93000,catatan:"Pelunasan sesuai catatan WhatsApp"}]
};

let D = null, cara = "Rata", hitung = null;
const $ = id => document.getElementById(id);
const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Teks sebagai argumen JavaScript di dalam atribut onclick: aman untuk nama yang memuat ' " \ dan sejenisnya.
const jsArg = s => esc(JSON.stringify(String(s ?? "")));
const hariIni = () => { const d = new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const fmtTgl = s => { if(!s) return ""; const [y,m,d] = s.split("-"); return `${d}/${m}/${y}`; };
const isSaldoAwal = t => /^saldo awal/i.test(t.tempat||"");

function toast(msg, err){ const t=$("toast"); t.textContent=msg; t.className="toast"+(err?" err":""); t.style.display="block"; clearTimeout(t._h); t._h=setTimeout(()=>t.style.display="none", err?8000:3500); }

function buka(p){
  document.querySelectorAll(".page").forEach(e=>e.classList.toggle("on", e.id==="p-"+p));
  document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on", b.dataset.p===p));
  window.scrollTo(0,0);
}
