/* ---------- Aplikasi (PWA) ---------- */
if(promptPasang) $("btn-pasang").style.display="block";
window.addEventListener("appinstalled", ()=>{ $("btn-pasang").style.display="none"; toast("Splitbill terpasang ✓"); });
async function pasangApp(){ if(!promptPasang) return; promptPasang.prompt(); await promptPasang.userChoice; promptPasang=null; $("btn-pasang").style.display="none"; }
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
