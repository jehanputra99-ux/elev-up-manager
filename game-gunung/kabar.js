// Pemberitahuan update. Angka pertama yang terbaca dari versi.json adalah versi halaman ini; kalau nanti angkanya naik, berarti ada versi baru.
export class Kabar{
  constructor(saat){ this.saat=saat;this.v=0;this.riwayat=[];this.baru=null;this.akhir=0;setInterval(()=>this.cek(),5*60e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.cek(60e3);}); }
  async cek(jeda=0){ if(this.baru||document.hidden&&this.v||Date.now()-this.akhir<jeda)return; this.akhir=Date.now();
    try{ const r=await fetch('versi.json',{cache:'no-store'}),d=r.ok?await r.json():null; if(!Number.isInteger(d?.v)||!Array.isArray(d.riwayat))return; if(!this.v){this.v=d.v;this.riwayat=d.riwayat;this.saat.siap();}else if(d.v>this.v){this.baru=d.v;this.saat.baru();} }catch{} }
}
