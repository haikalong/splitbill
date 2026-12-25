/* ---------- Pajak & servis ---------- */
const persen = v => (v===null || v===undefined || String(v).trim()==="") ? null : Math.max(0, Number(v)||0);
const fmtPersen = v => String(Math.round(v*100)/100).replace(".",",") + "%";
// sub = jumlah harga menu sebelum pajak/servis. o = {servis, pajak, servisUnit, pajakUnit}; unit "%" atau "rp".
// Servis persen dihitung dari subtotal; pajak persen dihitung dari subtotal + servis. Nominal Rp dipakai apa adanya.
function hitungBiaya(sub, total, o){
  o = o || {};
  const s = persen(o.servis), p = persen(o.pajak);
  const su = o.servisUnit==="rp" ? "rp" : "%", pu = o.pajakUnit==="rp" ? "rp" : "%";
  if(s!==null || p!==null){
    const sv = s===null ? 0 : (su==="rp" ? s : sub*s/100);
    const pj = p===null ? 0 : (pu==="rp" ? p : (sub+sv)*p/100);
    return {manual:true, sub, s, p, su, pu, servis:sv, pajak:pj, total:Math.round(sub+sv+pj)};
  }
  return {manual:false, sub, total:total, lain: total - sub};
}
const labelBiaya = (nama, v, u) => u==="rp" ? nama : `${nama} ${fmtPersen(v)}`;
// Baris rincian untuk kartu hasil (di bawah TOTAL)
function rincianBiaya(sub, b){
  const r = [{ket:"Subtotal menu", jml:sub}];
  if(b.manual){
    if(b.s) r.push({ket:labelBiaya("Servis", b.s, b.su), jml:b.servis});
    if(b.p) r.push({ket:labelBiaya("Pajak", b.p, b.pu), jml:b.total - sub - b.servis});
  } else if(Math.round(b.lain)!==0){
    r.push({ket: b.lain>0 ? `Pajak & servis (${fmtPersen(b.lain/sub*100)})` : `Diskon (${fmtPersen(-b.lain/sub*100)})`, jml:b.lain});
  }
  return r;
}
// Rincian per orang: harga menu + bagian servis/pajak sebanding harga menunya
function barisBiayaOrang(menuSum, share, b){
  const r = [];
  if(b.manual){
    const sv = b.sub>0 ? b.servis*menuSum/b.sub : 0;
    if(b.s) r.push({ket:labelBiaya("Servis", b.s, b.su), jml:sv});
    if(b.p) r.push({ket:labelBiaya("Pajak", b.p, b.pu), jml:share - menuSum - (b.s?sv:0)});
  } else if(Math.round(share - menuSum)!==0){
    r.push({ket: share>menuSum ? "Pajak & servis" : "Diskon", jml:share - menuSum});
  }
  return r;
}
const opsiForm = ()=>({servis:$("m-servis").value, pajak:$("m-pajak").value, servisUnit:$("m-servis-u").value, pajakUnit:$("m-pajak-u").value});
const opsiStruk = st => ({servis:st.servis, pajak:st.pajak, servisUnit:st.servisUnit, pajakUnit:st.pajakUnit});
const opsiTx = t => ({servis:t.servis, pajak:t.pajak, servisUnit:t.servisUnit, pajakUnit:t.pajakUnit});
