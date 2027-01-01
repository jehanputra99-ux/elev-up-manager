// Ajakan memasang game ke layar utama. Muncul tiap kali game dibuka lewat tautan, dan tidak pernah muncul kalau game sudah dibuka dari ikonnya.
const ua=navigator.userAgent, ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1, android=/Android/.test(ua);
const ikonnya=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches&&!document.fullscreenElement||navigator.standalone===true;
// halaman yang dibuka di dalam aplikasi lain (Instagram, TikTok, dan sejenisnya) tidak punya menu pasang
const dalamApp=/FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|Bytedance|Twitter|Threads|Snapchat|; wv\)/i.test(ua)||ios&&/iPhone|iPad|iPod/.test(ua)&&!/Safari\//.test(ua);
const baca=(t,k)=>{try{return t.getItem(k);}catch{return null;}}, tulis=(t,k,v)=>{try{v===null?t.removeItem(k):t.setItem(k,v);}catch{}};
const BAGIKAN='<svg viewBox="0 0 24 24" fill="none" stroke="#1c74d9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 6.500 12 3l4 3.500M7 10H5v11h14V10h-2"/></svg>', TAMBAH='<svg viewBox="0 0 24 24" fill="none" stroke="#3b1d10" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>', TITIK='<svg viewBox="0 0 24 24" fill="#3b1d10" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
export class Pasang{
  constructor({pratinjau,maju,berubah}){ this.e=null;this.berubah=berubah;this.maju=maju;this.tim=new URLSearchParams(location.search).get('tim');this.mati=pratinjau||self!==top;
    const k=this.k=document.createElement('div');k.id='pasang';k.hidden=true;k.setAttribute('role','dialog');k.setAttribute('aria-modal','true');k.setAttribute('aria-labelledby','pasangJ');
    k.innerHTML='<section><img src="ikon/logo.svg" alt="" width="76" height="76"><div><h2 id="pasangJ"></h2><p id="pasangK"></p><ol id="pasangL"></ol><p id="pasangC"></p><div class="tbl"><button id="pasangYa" class="tmb m">Pasang</button><button id="pasangNanti" class="tmb s"></button></div></div></section>';document.body.append(k);
    this.q=n=>k.querySelector('#pasang'+n); this.q('Nanti').onclick=()=>this.tutup(); this.q('Ya').onclick=()=>this.pasang();
    // selama ajakan terbuka, tombol papan ketik tidak boleh ikut memulai game
    addEventListener('keydown',e=>{if(k.hidden)return;e.stopImmediatePropagation();if(e.key==='Escape')this.tutup();},true);
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();this.e=e;tulis(localStorage,'kepuncak-terpasang',null);this.berubah();if(k.hidden)this.sapa();else this.isi();});
    addEventListener('appinstalled',()=>{this.e=null;tulis(localStorage,'kepuncak-terpasang','1');k.hidden=true;this.berubah();});
    if(ios||android)this.sapa(); }
  get bisa(){ return !this.mati&&!ikonnya()&&(!!this.e||ios||android&&!baca(localStorage,'kepuncak-terpasang')); }
  sapa(){ if(this.bisa&&!baca(sessionStorage,'kepuncak-nanti')&&!this.sibuk?.())this.tampil(); }
  tampil(){ this.isi();this.k.hidden=false;this.q(this.e?'Ya':'Nanti').focus({preventScroll:true}); }
  tutup(){ this.k.hidden=true;tulis(sessionStorage,'kepuncak-nanti','1'); }
  async pasang(){ const e=this.e;if(!e)return;this.e=null;this.tutup();e.prompt();await e.userChoice?.catch(()=>{});this.berubah(); }
  isi(){ const L=[],e=!!this.e;
    this.q('J').textContent='Pasang Kepuncak di '+(ios||android?'layar utama':'laptop');
    this.q('K').textContent=ios||android?'Main satu layar penuh, dan tinggal ketuk ikonnya kalau mau muncak lagi. Gratis.':'Buka game langsung dari ikonnya, tanpa bilah browser. Gratis.';
    if(!e){ if(dalamApp)L.push([TITIK,`Buka menu titik tiga di pojok layar, lalu pilih <b>Buka di ${ios?'Safari':'Chrome'}</b>`],[TAMBAH,'Ajakan ini akan muncul lagi di sana, lengkap dengan caranya']);
      else if(ios)L.push([BAGIKAN,'Tekan tombol <b>Bagikan</b>. Kalau tidak terlihat, buka dulu menu titik tiga'],[TAMBAH,'Gulir, lalu pilih <b>Tambah ke Layar Utama</b>']);
      else L.push([TITIK,'Buka menu titik tiga di pojok browser'],[TAMBAH,'Pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>']); }
    this.q('L').innerHTML=L.map(([i,t])=>`<li>${i}<span>${t}</span></li>`).join('');this.q('L').hidden=!L.length;
    // di iPhone, simpanan game di ikon terpisah dari Safari
    const c=this.q('C');c.textContent=[this.tim&&/^[A-Z0-9]{3,8}$/i.test(this.tim)&&ios?`Kode room temanmu ${this.tim.toUpperCase()}. Ingat dulu, nanti dimasukkan lagi.`:'',ios&&!dalamApp&&this.maju()?'Kemajuanmu di sini tidak ikut pindah ke ikon.':''].filter(Boolean).join(' ');c.hidden=!c.textContent;
    this.q('Ya').hidden=!e;this.q('Nanti').textContent=e?'Nanti saja':'Main di sini dulu'; }
}
