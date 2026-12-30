/* ---------- Perhitungan: utang per pasangan, dua arah saling dikurangi ---------- */
function hitungUtang(d){
  const owe = {}; // owe[a][b] = utang a ke b sebelum dikurangi
  const add = (a,b,v)=>{ if(!a||!b||a===b) return; (owe[a]=owe[a]||{}); owe[a][b]=(owe[a][b]||0)+v; };
  const bagian = {}; // bagian per transaksi: [{nama, nilai}]
  for(const t of d.transaksi){
    let list = [];
    if(t.cara === "Rata"){
      const p = String(t.peserta||"").split(",").map(s=>s.trim()).filter(Boolean);
      if(p.length) list = p.map(n=>({nama:n, nilai:t.total/p.length}));
    } else {
      const rows = d.menu.filter(m=>m.id===t.id);
      const sum = rows.reduce((s,m)=>s+Number(m.harga||0),0);
      if(sum>0){
        const by = {};
        rows.forEach(m=>{ by[m.nama]=(by[m.nama]||0)+Number(m.harga)*t.total/sum; });
        list = Object.entries(by).map(([nama,nilai])=>({nama,nilai}));
      }
    }
    bagian[t.id] = list;
    list.forEach(x=>add(x.nama, t.pembayar, x.nilai));
  }
  for(const tr of d.transfer) add(tr.dari, tr.ke, -Number(tr.jumlah||0));
  const nm = d.anggota, pasangan = [];
  for(const a of nm) for(const b of nm){
    if(a===b) continue;
    const net = ((owe[a]||{})[b]||0) - ((owe[b]||{})[a]||0);
    // Bagian bisa berpecahan (misalnya 41.731 / 2 = 20.865,5). Pelunasan memakai angka yang dibulatkan,
    // jadi sisa di bawah Rp1 adalah sisa pembulatan, bukan utang, dan dianggap lunas.
    pasangan.push({dari:a, ke:b, utang: net >= 1 ? Math.round(net) : 0});
  }
  return {pasangan, bagian};
}
