/* ---------- Pelunasan ---------- */
async function kirimTransfer(){
  const data = {tanggal:$("t-tgl").value, dari:$("t-dari").value, ke:$("t-ke").value, jumlah:Number($("t-jml").value), catatan:$("t-cat").value.trim()};
  if(data.dari===data.ke) return toast("Pengirim dan penerima harus berbeda.", true);
  if(!(data.jumlah>0)) return toast("Isi jumlah.", true);
  if(await kirim("transfer", data, $("t-kirim"))){ toast("Pelunasan tersimpan ✓"); $("t-jml").value=""; $("t-cat").value=""; buka("ringkasan"); }
}
function lunasi(dari, ke, jml){ buka("bayar"); $("t-dari").value=dari; $("t-ke").value=ke; $("t-jml").value=jml; saranJumlah(); }
function saranJumlah(){
  rekeningPelunasan();
  if(!hitung) return;
  const p = hitung.pasangan.find(x=>x.dari===$("t-dari").value && x.ke===$("t-ke").value);
  $("t-info").textContent = p ? (p.utang>0 ? `Utang ${p.dari} ke ${p.ke} saat ini ${rp(p.utang)}.` : `${p.dari} tidak punya utang ke ${p.ke}.`) : "";
}
