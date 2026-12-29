// Mabar: sambungan ke server tim, gerak teman yang diperhalus, tanda nama, dan obrolan.
import * as THREE from 'three';
import { Pendaki } from './orang.js';

export const SALAM = { halo:'Halo!', ayo:'Ayo jalan', tunggu:'Tunggu saya', istirahat:'Istirahat dulu', mantap:'Mantap!' };
const LAMBAT=260, sudut=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t, V=new THREE.Vector3();
let kunci; try{kunci=sessionStorage.getItem('pbj-kunci');if(!kunci)sessionStorage.setItem('pbj-kunci',kunci=crypto.randomUUID());}catch{kunci=(crypto.randomUUID?.()||'k'+Math.random().toString(36).repeat(3)).slice(0,36);}

export class Mabar{
  // saat: { tim, obrol, salam, waktu, kemah, putus }
  constructor(adegan,wadah,saat){ Object.assign(this,{adegan,wadah,saat,teman:new Map(),log:[],belum:0,kode:null,id:null,l:[],g:null,ws:null,kemah:new Map(),tKirim:0,akhir:''}); }
  get aktif(){ return !!this.id; }
  get pemimpin(){ return this.l[0]?.id===this.id; }
  static async bisa(){ if(location.protocol==='file:')return false; try{ const r=await fetch('/api/hidup',{signal:AbortSignal.timeout(6000)}); return r.ok&&(await r.json()).mabar===1; }catch{ return false; } }
  static async daftar(){ const r=await fetch('/api/ruang',{signal:AbortSignal.timeout(6000)}); if(!r.ok)throw Error(); return (await r.json()).l; }
  async buat(aku,g){ const r=await fetch('/api/tim',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({g})}); const d=await r.json().catch(()=>({})); if(!d.kode)throw Error(d.pesan||'Server belum bisa dihubungi'); this.kirim({j:'u',kode:d.kode,g}); return this.gabung(d.kode,aku); }
  gabung(kode,aku){ this.tutup(); this.aku=aku; this.ingin=kode; return new Promise((ya,tidak)=>{ const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/tim/'+kode); const batas=setTimeout(()=>{tidak(Error('Server tidak menjawab'));ws.close();},9000);
      ws.onopen=()=>ws.send(JSON.stringify({j:'halo',kunci,n:aku.n,k:aku.k,w:aku.w}));
      ws.onmessage=e=>{ if(e.data==='pong'||ws!==this.ws)return; const d=JSON.parse(e.data); if(d.j==='masuk'){clearTimeout(batas);this.id=d.id;this.kode=d.kode;this.g=d.g;this.ajakan=null;this.coba=0;this.kemah=new Map(d.kemah);this.saat.kemah();if(d.w)this.saat.waktu(d.w);clearInterval(this.det);this.det=setInterval(()=>ws.readyState===1&&ws.send('ping'),25000);ya(d.kode);} else this.terima(d); };
      ws.onclose=e=>{ clearTimeout(batas); if(ws!==this.ws)return; const masuk=this.id; this.lepas(); const alasan=e.code>=4400?e.reason:''; if(!masuk){tidak(Error(alasan||'Tidak bisa tersambung ke room'));return;} if(alasan){this.kode=null;this.saat.putus(alasan);return;} this.ulang(); }; }); }
  ulang(){ const n=this.coba=(this.coba||0)+1; if(n>6){this.kode=null;this.saat.putus('Sambungan ke room terputus');return;} if(n===1)this.saat.putus('Sambungan putus. Mencoba masuk lagi.',true); this.tUlang=setTimeout(()=>{ const c=this.coba; this.gabung(this.ingin,this.aku).then(()=>this.saat.tim(),e=>{ this.coba=c; if(/ditemukan|penuh/.test(e.message)){this.kode=null;this.saat.putus(e.message);}else this.ulang(); }); },Math.min(8000,600*2**n)); }
  kirim(d){ if(this.ws?.readyState===1&&this.id)this.ws.send(JSON.stringify(d)); }
  terima(d){ const t=this.teman.get(d.id);
    if(d.j==='tim'){ const lama=this.l;this.l=d.l;this.g=d.g; for(const [id,o] of this.teman)if(!d.l.some(a=>a.id===id))this.buang(id,o); for(const a of d.l){ if(a.id===this.id)continue; let o=this.teman.get(a.id); if(!o){ o={id:a.id,p:new Pendaki(a.k,a.w),b:[],x:0,z:0,ada:false}; o.p.g.visible=false; this.adegan.add(o.p.g); o.e=document.createElement('div'); o.e.className='nama'; o.e.hidden=true; o.e.append(document.createElement('b'),document.createElement('q')); this.wadah.append(o.e); this.teman.set(a.id,o); if(lama.length)this.catat(null,a.n+' bergabung'); } o.p.pakai(a.k,a.w); o.n=a.n; o.m=a.m; if(!a.m){o.ada=false;o.b=[];} o.e.firstChild.textContent=(a.p?'★ ':'')+a.n; } for(const a of lama)if(a.id!==this.id&&!d.l.some(b=>b.id===a.id))this.catat(null,a.n+' keluar'); this.saat.tim(); }
    else if(d.j==='p'){ if(!t)return; const w=performance.now(); t.b.push([w,...d.p]); if(t.b.length>14)t.b.shift(); }
    else if(d.j==='o'){ this.catat(d.n,d.o,d.id===this.id); this.bilang(d.id,d.o); this.saat.obrol(d,d.id===this.id); }
    else if(d.j==='s'){ this.bilang(d.id,SALAM[d.s]); if(t)t.p.lakukan('lambai',1.8); this.catat(this.l.find(a=>a.id===d.id)?.n,SALAM[d.s],d.id===this.id); this.saat.obrol({id:d.id,n:this.l.find(a=>a.id===d.id)?.n,o:SALAM[d.s]},d.id===this.id); }
    else if(d.j==='b'||d.j==='bb'||d.j==='t'||d.j==='f')this.saat.antar(d,t); else if(d.j==='u'){ this.ajakan=d; this.saat.ajakan(d); } else if(d.j==='w')this.saat.waktu(d); else if(d.j==='c'){ this.kemah.set(d.id,d.c); this.saat.kemah(); } }
  catat(n,o,aku){ this.log.push({n,o,aku}); if(this.log.length>60)this.log.shift(); }
  bilang(id,o){ const t=this.teman.get(id); if(!t)return; t.e.lastChild.textContent=o; t.bicara=6; }
  buang(id,o){ o.p.g.removeFromParent(); o.p.lepas(); o.e.remove(); this.teman.delete(id); if(this.kemah.delete(id))this.saat.kemah(); }
  lepas(){ clearInterval(this.det); this.id=null; for(const [id,o] of this.teman)this.buang(id,o); this.l=[]; this.kemah.clear(); this.saat.kemah(); }
  tutup(){ clearTimeout(this.tUlang); const w=this.ws; this.ws=null; this.lepas(); if(w&&w.readyState<2)w.close(1000); }
  keluar(){ this.tutup(); this.kode=null; this.ajakan=null; this.log=[]; this.belum=0; this.coba=0; }
  // aku: {x,z,dy,yaw,v,sikap,main}; dipanggil tiap gambar
  maju(dt,D,cam,aku,lebar,tinggi){ if(!this.id)return; if(aku.main){ const w=performance.now(), s=[+aku.x.toFixed(2),+aku.z.toFixed(2),+aku.dy.toFixed(2),+aku.yaw.toFixed(2),+aku.v.toFixed(2),aku.sikap],j=s.join(); if(w-this.tKirim>(j===this.akhir?2000:190)){this.tKirim=w;this.akhir=j;this.kirim({j:'p',p:s});} }
    const w=performance.now()-LAMBAT; let no=0; for(const t of this.teman.values()){ const b=t.b; t.bicara=Math.max(0,(t.bicara||0)-dt); if(!aku.main&&aku.berdiri){const q=aku.berdiri(no++);t.p.g.visible=true;t.e.hidden=true;t.p.maju(dt,{...q,y:D.tinggi(q.x,q.z),v:0,tinggi:(a,c)=>D.tinggi(a,c)});continue;} if(!b.length||!t.m||!aku.main){t.p.g.visible=false;t.e.hidden=true;continue;} let i=b.length-1; while(i>0&&b[i][0]>w)i--; const p=b[i],q=b[i+1]; let x,z,dy,ya,v,sk; if(q&&q[0]>w&&p[0]<=w){ const u=(w-p[0])/Math.max(1,q[0]-p[0]); x=p[1]+(q[1]-p[1])*u;z=p[2]+(q[2]-p[2])*u;dy=p[3]+(q[3]-p[3])*u;ya=sudut(p[4],q[4],u);v=p[5]+(q[5]-p[5])*u;sk=p[6]; } else [,x,z,dy,ya,v,sk]=p;
      if(!t.ada||Math.hypot(x-t.x,z-t.z)>14){t.x=x;t.z=z;t.yaw=ya;t.ada=true;} const k=1-Math.exp(-dt*14),x0=t.x,z0=t.z; t.x+=(x-t.x)*k;t.z+=(z-t.z)*k;t.yaw=sudut(t.yaw,ya,k); const nyata=Math.hypot(t.x-x0,t.z-z0)/Math.max(dt,.001),jr=Math.hypot(t.x-aku.x,t.z-aku.z); t.jarak=jr; const lihat=jr<190; t.p.g.visible=lihat; if(lihat){ t.vv=(t.vv||0)+(Math.min(nyata,8)-(t.vv||0))*(1-Math.exp(-dt*12)); t.dy=(t.dy||0)+(dy-(t.dy||0))*k; t.lemas=!!(sk&16);t.senter=!!(sk&32); if(sk&1&&!t.mn)t.p.lakukan('minum',1.8); t.mn=sk&1; t.p.maju(dt,{x:t.x,y:D.tinggi(t.x,t.z)+t.dy,z:t.z,yaw:t.hadap??t.yaw,v:t.vv,darat:!(sk&2),duduk:!!(sk&4),lemas:!!(sk&16),ambil:!!(sk&8),tinggi:t.dy<.05?(a,c)=>D.tinggi(a,c):null}); }
      V.set(t.x,D.tinggi(t.x,t.z)+t.dy+(sk&20?1.35:2.02),t.z).project(cam); const tampil=V.z<1&&Math.abs(V.x)<1.05&&Math.abs(V.y)<1.05&&jr<420; t.e.hidden=!tampil; if(tampil){ t.e.style.transform=`translate(-50%,-100%) translate(${((V.x*.5+.5)*lebar).toFixed(1)}px,${((-V.y*.5+.5)*tinggi).toFixed(1)}px)`; t.e.classList.toggle('jauh',jr>60); t.e.lastChild.hidden=!t.bicara; const jd=(t.lemas?'Butuh pertolongan ':'')+(jr>25?Math.round(jr)+' m':''); t.e.classList.toggle('lemas',!!t.lemas); if(t.e.dataset.j!==jd)t.e.dataset.j=jd; } } }
}
