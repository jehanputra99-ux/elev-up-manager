// Pengganti server mabar khusus di halaman pratinjau (artifact): pemain yang sedang membuka halaman yang sama
// disambungkan langsung lewat fasilitas "room" milik halaman itu. Tidak dipakai di alamat online yang asli.
import { GUNUNG } from './data.js';
import { TOKOH } from './orang.js';
const HURUF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAKS=10, baru=new Map(), tunggu=ms=>new Promise(r=>setTimeout(r,ms));
const teks=(v,n)=>typeof v==='string'?v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n):'', gn=g=>GUNUNG.some(q=>q.id===g)?g:null, ank=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,v)):null;
let L=null; // ruang bersama halaman ini, dipakai untuk daftar room

const usir=new Set(), KELUAR='Kamu dikeluarkan oleh ketua room';
export async function siap(){ if(L)return true; try{ const r=await Promise.race([window.claude.use('room'),tunggu(20000)]); if(!r)return false; const ok=r.connected()||await new Promise(y=>{const s=r.onConnection(c=>{if(c){y(true);queueMicrotask(()=>s());}},()=>y(false));setTimeout(()=>y(false),12000);}); if(!ok)return false; r.onPeers(()=>{},()=>{L=null;}); await tunggu(1500); L=r; return true; }catch{ return false; } }
export function daftar(){ if(!L)throw Error(); const m=new Map(); for(const p of L.peers()){const r=p.presence.r,g=gn(r?.g);if(!g||!/^[A-Z0-9]{5}$/.test(r.kode))continue;const t=ank(r.t,0,1e15)??1e15,a=m.get(r.kode);if(!a)m.set(r.kode,{kode:r.kode,g,n:1,nm:teks(r.nm,20)||'Tim pendaki',nama:teks(r.nama,16),m:r.m?1:0,t});else{a.n++;if(r.m)a.m=1;if(t<a.t)Object.assign(a,{t,g,nm:teks(r.nm,20)||'Tim pendaki',nama:teks(r.nama,16)});}} return [...m.values()].sort((a,b)=>(a.n>=MAKS)-(b.n>=MAKS)||b.t-a.t); }
export function buat(g,nm,b){ const kode=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>HURUF[v%32]).join('');baru.set(kode,{g,nm,b:b?1:0});return {kode,g}; }

// bentuknya sama seperti WebSocket supaya mabar.js tidak perlu tahu bedanya
export class Soket{
  constructor(kode){ this.kode=kode;this.readyState=0;this.lalu=new Map();this.no=0;setTimeout(()=>{if(this.readyState===0){this.readyState=1;this.onopen?.();}},0); }
  beri(d){ if(this.readyState===1)this.onmessage?.({data:JSON.stringify(d)}); }
  tutup(code,reason=''){ if(this.readyState===3)return;this.readyState=3;this.R?.leave().catch(()=>{});L?.presence({r:null}).catch(()=>{});this.onclose?.({code,reason}); }
  close(){ this.tutup(1000); }
  // anggota urut dari yang paling lama; yang pertama jadi pemimpin
  isi(){ return this.R.peers().filter(p=>p.kind==='viewer'&&p.presence.i&&typeof p.presence.i==='object').map(p=>({p,t:ank(p.presence.i.t,0,1e15)??1e15})).sort((a,b)=>a.t-b.t||(a.p.peer<b.p.peer?-1:1)).slice(0,MAKS).map(q=>q.p); }
  async masuk(d){ try{ if(!L)throw 0; const R=this.R=await L.join('pbj-'+this.kode.toLowerCase()); let dengar; const gagal=()=>this.tutup(1006); R.onPeers(()=>dengar?.(),gagal); if(!baru.has(this.kode))for(let i=0;i<12&&!this.isi().length;i++)await tunggu(250); await tunggu(300);
      if(this.readyState!==1){R.leave().catch(()=>{});return;} if(usir.has(this.kode))return this.tutup(4410,KELUAR); const l=this.isi(),r=l.length?l[0].presence.i:baru.get(this.kode),g=gn(r?.g); if(!g)return this.tutup(4404,'Room tidak ditemukan. Cek lagi kodenya'); if(l.length>=MAKS)return this.tutup(4403,'Room sudah penuh');
      this.aku={n:teks(d.n,16)||'Pendaki',k:d.k,w:d.w,m:0,t:Date.now(),g,nm:teks(r.nm,20)||'Tim pendaki',b:r.b?1:0}; await R.presence({i:this.aku}); for(let i=0;i<20&&!R.peers().some(p=>p.sameTab);i++)await tunggu(100); this.id=R.peers().find(p=>p.sameTab)?.peer; if(!this.id)return gagal();
      this.g=g; this.papan(); this.beri({j:'masuk',id:this.id,kode:this.kode,g,w:this.waktu(l[0]?.presence.w),kemah:l.map(p=>[p.peer,this.kemah(p.presence.c)])});
      for(const p of l)this.lalu.set(p.peer,{c:JSON.stringify(p.presence.c)}); dengar=()=>this.segar(); R.on('m',m=>this.pesan(m),gagal); R.on('v',m=>{if(m.peer===this.id||typeof m.data?.b!=='string'||m.data.b.length>700||!this.isi().some(p=>p.peer===m.peer))return;try{this.onsuara?.(m.peer,Uint8Array.from(atob(m.data.b),q=>q.charCodeAt(0)));}catch{}},gagal); this.segar(); }catch{ this.tutup(1006); } }
  // yang tampil di daftar; room berkode tidak ikut ditampilkan
  papan(){ const a=this.aku;L?.presence({r:a.b?null:{kode:this.kode,g:this.g,nm:a.nm,nama:a.n,m:a.m,t:a.t}}).catch(()=>{}); }
  waktu(w){ const h=ank(w?.h,0,24);const lm=ank(Date.now()-w?.t,0,36e5)??0; return h!==null&&['cerah','berawan','kabut','hujan','badai'].includes(w.c)?{h:(h+lm/1000*.024)%24,c:w.c}:null; }
  kemah(c){ return Array.isArray(c)?c.slice(0,8).map(e=>Array.isArray(e)&&['api','tenda'].includes(e[0])?[e[0],ank(e[1],-900,900),ank(e[2],-900,900),ank(e[3],-10,10),e[4]?1:0]:null).filter(e=>e&&!e.includes(null)):[]; }
  segar(){ if(this.readyState!==1)return; const l=this.isi(),d=l.map((p,i)=>{const a=p.presence.i;return{id:p.peer,n:teks(a.n,16)||'Pendaki',k:TOKOH.some(t=>t.id===a.k)?a.k:'jaka',w:/^[0-8]{3}$/.test(a.w)?a.w:'000',m:a.m?1:0,s:a.s?1:0,p:i?0:1};}),s=JSON.stringify(d); if(s!==this.akhir){this.akhir=s;this.beri({j:'tim',g:this.g,nm:this.aku.nm,b:this.aku.b,l:d});}
    l.forEach((p,i)=>{ if(p.peer===this.id)return; const q=p.presence,o=this.lalu.get(p.peer)||{};this.lalu.set(p.peer,o); if(Array.isArray(q.p)&&q.p[7]!==o.no&&d[i].m){o.no=q.p[7];const b=[[-900,900],[-900,900],[0,12],[-7,7],[0,9],[0,63],[0,1e10]],v=b.map((r,k)=>ank(q.p[k],...r));if(!v.includes(null))this.beri({j:'p',id:p.peer,p:v});} const c=JSON.stringify(q.c);if(c!==o.c){o.c=c;this.beri({j:'c',id:p.peer,c:this.kemah(q.c)});} if(!i&&q.w!==o.w){o.w=q.w;const w=this.waktu(q.w);if(w)this.beri({j:'w',...w});} }); }
  pesan({peer,data:d}){ if(!d||typeof d!=='object')return; const a=this.isi().find(p=>p.peer===peer);if(!a)return; const n=teks(a.presence.i.n,16)||'Pendaki',ke=d.ke===this.id,no=ank(d.no,0,1e9);
    if(d.j==='o'){const o=teks(d.o,120);if(o)this.beri({j:'o',id:peer,n,o});} else if(d.j==='s'&&['halo','ayo','tunggu','istirahat','mantap'].includes(d.s))this.beri({j:'s',id:peer,s:d.s}); else if(d.j==='k'){const x=ank(d.x,-900,900),z=ank(d.z,-900,900);if(x!==null&&z!==null&&['sini','air','tolong'].includes(d.t))this.beri({j:'k',id:peer,t:d.t,x,z});} else if(d.j==='x'){if(ke&&this.isi()[0]?.peer===peer){usir.add(this.kode);this.tutup(4410,KELUAR);}} else if(d.j==='f')this.beri({j:'f',id:peer}); else if(d.j==='t'&&ke)this.beri({j:'t',id:peer}); else if(d.j==='bb'&&ke)this.beri({j:'bb',id:peer,no,ok:d.ok?1:0});
    else if(d.j==='b'&&ke){const j=ank(d.n,1,20)|0;if(j&&/^[a-z_]{2,14}$/.test(d.k))this.beri({j:'b',id:peer,k:d.k,n:j,no});} else if(d.j==='u'&&peer!==this.id&&gn(d.g)&&/^[A-Z0-9]{5}$/.test(d.kode))this.beri({j:'u',n,kode:d.kode,g:d.g}); }
  send(s){ if(this.readyState!==1)return; if(typeof s!=='string'){if(this.id)this.R.emit('v',{b:btoa(String.fromCharCode(...s))}).catch(()=>{});return;} if(s==='ping')return this.onmessage?.({data:'pong'}); const d=JSON.parse(s),P=p=>this.R.presence(p).catch(()=>{}); if(d.j==='halo')return void this.masuk(d); if(!this.id)return;
    if(d.j==='p')P({p:[...d.p,++this.no]}); else if(d.j==='c')P({c:d.c}); else if(d.j==='w')P({w:{h:d.h,c:d.c,t:Date.now()}}); else if(d.j==='m'){P({i:this.aku={...this.aku,m:d.m}});this.papan();} else if(d.j==='mik')P({i:this.aku={...this.aku,s:d.s?1:0}}); else if(d.j==='aku'){P({i:this.aku={...this.aku,n:d.n,k:d.k,w:d.w}});this.papan();} else this.R.emit('m',d).catch(()=>{}); }
}
