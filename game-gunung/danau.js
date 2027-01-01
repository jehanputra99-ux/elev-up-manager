// Danau: letak air yang sebenarnya, perahu kecil, kursi pancing di tepi, dan perahu yang dinaiki teman.
// Tidak ada kabar baru ke server: teman yang duduk di atas air digambar naik perahu, yang di air dalam tanpa duduk digambar berenang.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { matWarna, beriTepi, halus } from './dunia.js';
import { Rakit } from './bentuk.js';
import { pendar } from './alam.js';
export const APUNG=1.32; // air sedalam ini membuat badan terangkat: bahu tepat di permukaan
const GELADAK=.07, BANGKU=.27, KERUK=.32, TINGGI_KURSI=.36; // lantai perahu di atas permukaan air, bangku di atas lantai, air terdangkal untuk perahu
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), KOTAK=new THREE.BoxGeometry(1,1,1), TAB=(a,b,h,s=9)=>new THREE.CylinderGeometry(a,b,h,s);
const sudut=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

/* ---------- bentuk ---------- */
const PJ=1.7, lebar=z=>.64*(1-Math.pow(Math.abs(z)/(PJ+.06),2.7)), bibir=z=>.33+.17*Math.pow(z/PJ,2);
function kulit(irisan,n=22){ const P=[],I=[],m=irisan(0).length; for(let i=0;i<=n;i++)for(const [x,y] of irisan(-PJ+i/n*2*PJ))P.push(x,y,-PJ+i/n*2*PJ); for(let i=0;i<n;i++)for(let k=0;k<m-1;k++){const a=i*m+k,b=a+m;I.push(a,a+1,b,b,a+1,b+1);} const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);const h=mergeVertices(g.toNonIndexed(),1e-4);h.computeVertexNormals();return h; }
let G=null;
function geo(){ if(G)return G; const k=new Rakit(), T=(p,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),24,r,7);
  k.t(kulit(z=>{const w=lebar(z),h=bibir(z);return[[w,h],[w*.97,h*.5],[w*.74,-.13],[0,-.2],[-w*.74,-.13],[-w*.97,h*.5],[-w,h]];}),'#a85c2c');
  k.t(kulit(z=>{const w=Math.max(.004,lebar(z)-.04),h=bibir(z);return[[-w,h],[-w*.93,GELADAK],[0,GELADAK],[w*.93,GELADAK],[w,h]];}),'#c98a4d');
  for(const s of[-1,1]){ const L=[];for(let i=0;i<=14;i++){const z=-PJ+i/14*2*PJ;L.push(V(s*Math.max(0,lebar(z)-.015),bibir(z)+.005,z));}k.t(T(L,.03),'#6e3d20'); const M=[];for(let i=0;i<=14;i++){const z=(-PJ+i/14*2*PJ)*.985;M.push(V(s*lebar(z)*.985+s*.004,bibir(z)*.62,z));}k.t(T(M,.02),'#e9dcb8'); k.t(TAB(.022,.026,.13),'#4a2c1a',s*.6,.4,.42); }
  for(let i=-2;i<=2;i++)k.t(KOTAK,'#8f5b30',i*.165,GELADAK+.004,0,.012,.012,2.3);
  for(const [z,l] of[[-.06,1.16],[-1.02,.86],[.98,.88]])k.t(KOTAK,'#b9793f',0,GELADAK+BANGKU-.025,z,l,.05,z===-.06?.36:.26);
  k.t(TAB(.09,.075,.17,12),'#5b7f8c',.2,GELADAK+.09,-.66);k.t(new THREE.TorusGeometry(.09,.02,6,14),'#d9c48a',-.17,GELADAK+.03,.72,1,1,1,1.57);k.t(new THREE.TorusGeometry(.06,.02,6,12),'#cbb375',-.17,GELADAK+.06,.72,1,1,1,1.57);
  // lampu di haluan
  k.t(TAB(.018,.022,.8,7),'#4a2c1a',0,.83,1.42).t(TAB(.05,.062,.02,10),'#3b3f45',0,1.23,1.42).t(TAB(.045,.045,.13,10),'#f6d28a',0,1.305,1.42).t(new THREE.ConeGeometry(.075,.07,10),'#3b3f45',0,1.4,1.42);
  const d=new Rakit().t(TAB(.017,.02,1.6,8),'#c79a5e',0,0,.32,1,1,1,1.57).t(new THREE.CapsuleGeometry(.075,.26,4,10),'#c0492f',0,0,1.23,1,1,.2,1.57,0,0);
  // kursi: batang kayu dibelah di atas dua tunggul, dengan cagak joran di samping
  const u=new Rakit().t(new THREE.CylinderGeometry(.21,.21,1.15,14,1,false,0,Math.PI),'#7a5233',0,TINGGI_KURSI-.012,0,1,1,.9,0,0,-Math.PI/2).t(KOTAK,'#d3a066',0,TINGGI_KURSI-.02,0,1.14,.03,.4).t(TAB(.13,.16,.46,10),'#64432b',-.36,.02,0).t(TAB(.13,.16,.46,10),'#64432b',.36,.02,0).t(TAB(.02,.026,.7,7),'#6e4c30',-.78,.25,.5,1,1,1,.12).t(TAB(.013,.017,.17,6),'#6e4c30',-.815,.65,.55,1,1,1,0,0,.5).t(TAB(.013,.017,.17,6),'#6e4c30',-.745,.65,.55,1,1,1,0,0,-.5).t(TAB(.12,.1,.22,12),'#4f7f94',.82,.1,.22).t(new THREE.TorusGeometry(.12,.012,6,14),'#dfe6e8',.82,.21,.22,1,1,1,1.57);
  return G={perahu:k.jadi(),dayung:d.jadi(),kursi:u.jadi()}; }
const mesh=g=>{const o=new THREE.Mesh(g,matWarna);o.castShadow=o.receiveShadow=true;return o;};

/* ---------- mendayung: letak kepalan dan daun dayung dari hitungan yang sama ---------- */
// f: fase kayuh, k: 0 diam sampai 1 mendayung penuh. Titik kepalan terhadap perahu, x untuk sisi kanan
export const kayuh=(f,k,o)=>o.set(.27,GELADAK+BANGKU+.27+.075*Math.cos(f)*k-(1-k)*.05,.33+.15*Math.sin(f)*k);
const H=V(),TL=V(.6,.45,.42),AR=V(),ZP=V(0,0,1);
class Perahu{
  constructor(){ const g=geo();this.g=new THREE.Group();this.b=beriTepi(mesh(g.perahu));this.g.add(this.b);this.dy=[-1,1].map(s=>{const o=beriTepi(mesh(g.dayung));this.g.add(o);o.userData.s=s;return o;});this.f=0;this.k=0;this.y=0;this.ox=0;this.oz=0;this.sela=0;this.g.rotation.order='YXZ'; }
  // laju: kecepatan maju, belok: kecepatan putar
  // ikut ombak: tinggi rata-rata di bawah lambung, mengangguk dan oleng menurut kemiringan airnya. D: dunia, p: partikel
  ombak(dt,D,p,laju){ const s=Math.sin(this.a),c=Math.cos(this.a),h=(m,n)=>D.ombak(this.x+s*m+c*n,this.z+c*m-s*n),a=h(1.25,0),b=h(-1.25,0),e=h(0,.55),f=h(0,-.55),k=1-Math.exp(-dt*9),jp=x=>Math.max(-.26,Math.min(.26,x)),x0=this.ox; this.ox+=(jp(-Math.atan((a-b)/2.5))-this.ox)*k;this.oz+=(jp(Math.atan((e-f)/1.1)*.8)-this.oz)*k; this.naik=(a+b+e+f+h(0,0))/5+.02;
    if(!p)return; const cs=Math.floor(this.f/6.2832-.02);if(cs!==this.cs){this.cs=cs;if(this.k>.35)for(const o of this.dy){const n=o.userData.s*1.72;p.ciprat(this.x+c*n+s*.52,this.y+.02,this.z-s*n+c*.52,-s*.5,-c*.5,.55,5);}}
    // haluan menghantam air sesudah terangkat
    this.sela-=dt;if(this.sela<0&&this.ox>.03&&this.ox-x0>.0012&&Math.abs(this.ox)+Math.abs(laju)*.05>.1){this.sela=.9;for(const n of[-1,1])p.ciprat(this.x+s*1.45+c*n*.3,this.y+.05,this.z+c*1.45-s*n*.3,s*(.5+laju*.4)+c*n*.9,c*(.5+laju*.4)-s*n*.9,1.15,9);} }
  maju(dt,t,air,laju=0,belok=0,D=null,p=null){ this.lj=laju; if(D)this.ombak(dt,D,p,laju); const mau=Math.min(1,Math.abs(laju)/1.1+Math.abs(belok)*.7);this.k+=(mau-this.k)*(1-Math.exp(-dt*5));this.f+=dt*(1.5+Math.abs(laju)*1.25)*Math.min(1,this.k*4)*(laju<-.1?-1:1); this.y=air+(this.naik||0)+Math.sin(t*1.3+this.x*.7)*.01;
    this.g.position.set(this.x,this.y,this.z);this.g.rotation.set(this.ox+Math.sin(t*1.1+this.z)*.008,this.a,this.oz+Math.sin(t*.9+this.x)*.014-belok*.035);
    for(const o of this.dy){ const s=o.userData.s; kayuh(this.f,this.k,H);H.x*=s;AR.set(TL.x*s,TL.y,TL.z).sub(H);o.quaternion.setFromUnitVectors(ZP,AR.normalize());o.position.copy(H).addScaledVector(AR,.42); } }
}
/* ---------- semua danau di satu gunung ---------- */
export class Danau{
  constructor(D,gugus){ this.D=D;this.gugus=gugus;this.p=[];this.kursi=[];this.kawan=new Map();this.t=0;this.besar=.07; for(const d of D.danau)this.isi(d); if(this.p.length){this.sinar=pendar(Array.from({length:12},()=>({x:0,y:-999,z:0,r:.95,a:.9,w:[2.4,1.35,.5]})));gugus.add(this.sinar);} }
  muka(x,z){ const w=this.D.basah(x,z);return w?w.y+this.D.ombak(x,z):null; }
  semua(){ return[...this.p.filter(o=>o.g.visible),...this.kawan.values()]; }
  // tempat lampu perahu, untuk cahaya di sekitarnya
  lampu(){ return this.semua().map(o=>({x:o.x+Math.sin(o.a)*1.42,y:o.y+1.3-o.ox*1.4,z:o.z+Math.cos(o.a)*1.42})); }
  dalam(x,z){ const w=this.D.basah(x,z);return w?w.y-this.D.tinggi(x,z):0; }
  // gunung kecil di tengah danau tidak bisa ditembus; geser titik P ke luar tepinya
  luarPulau(P,lebih=0){ for(const {pulau:q} of this.D.danau)if(q){const a=P.x-q.x,b=P.z-q.z,l=Math.hypot(a,b),r=q.r+lebih;if(l<r){P.x=q.x+(l?a/l:1)*r;P.z=q.z+(l?b/l:0)*r;return true;}} return false; }
  // yang diinjak kaki: dasar danau, atau permukaan air dikurangi badan yang terendam
  lantai(x,z){ const w=this.D.basah(x,z),h=this.D.tinggi(x,z);return w?Math.max(h,w.y-APUNG):h; }
  // titik air pertama dari (x,z) ke tengah danau, sedalam n
  bibirAir(d,x,z,n=.1){ const l=Math.hypot(d.x-x,d.z-z)||1,ux=(d.x-x)/l,uz=(d.z-z)/l; for(let r=0;r<l;r+=.4){const a=x+ux*r,b=z+uz*r;if(Math.hypot(a-d.x,b-d.z)<d.r*1.1&&d.y-this.D.tinggi(a,b)>=n)return{x:a,z:b,ux,uz,jarak:r};} return null; }
  lapang(x,z,r){ for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,q] of this.D.kis.get(((x>>3)+i)+','+((z>>3)+j))||[])if(Math.hypot(a-x,b-z)<q+r)return false; return true; }
  isi(d){ const D=this.D,t=d.tepi||{x:d.x+d.r,z:d.z},a0=Math.atan2(t.z-d.z,t.x-d.x),R=d.r*1.35,di=a=>this.bibirAir(d,d.x+Math.cos(a)*R,d.z+Math.sin(a)*R); d.air=this.bibirAir(d,t.x,t.z)||t;
    const cari=(urut,n,jr,cek,pasang)=>{ const ada=[]; for(const s of urut){ if(ada.length>=n)break; const q=di(a0+s/d.r); if(!q||ada.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<jr)||!cek(q))continue; ada.push(q);pasang(q); } };
    // tiga perahu tertambat dekat ujung jalur
    cari([-6,-12,-18,-24,-30,24,30,36,-38,-46],3,5.2,q=>this.bibirAir(d,q.x,q.z,.55)?.jarak<9,q=>{ const w=this.bibirAir(d,q.x,q.z,.55),o=new Perahu();o.x=w.x+w.ux*.9;o.z=w.z+w.uz*.9;o.a=Math.atan2(w.ux,w.uz)+.5*(this.p.length%2?1:-1);o.d=d;o.rumah={x:o.x,z:o.z,a:o.a};this.gugus.add(o.g);this.p.push(o); });
    // tiga kursi menghadap air
    const kursi=q=>{ const b=1.25,x=q.x-q.ux*b,z=q.z-q.uz*b,y=D.tinggi(x,z);return y-d.y<1.1&&y>d.y-.02&&D.normal(x,z).y>.9&&this.lapang(x,z,.6)&&!D.liar.some(o=>Math.hypot(o.x-x,o.z-z)<1.35)?{x,y,z}:null; };
    cari([5,9,13,17,-3,-34,33,38,-42,48,-50,60,-62],3,3.4,q=>kursi(q)&&this.bibirAir(d,q.x,q.z,.35)?.jarak<5,q=>{ const k={...kursi(q),a:Math.atan2(q.ux,q.uz),d},o=beriTepi(mesh(geo().kursi)),n=D.normal(k.x,k.z);o.position.set(k.x,k.y,k.z);o.rotation.y=k.a;o.rotation.order='YXZ';o.rotation.z=Math.max(-.12,Math.min(.12,-(n.x*Math.cos(k.a)-n.z*Math.sin(k.a))));this.gugus.add(o);this.kursi.push(k); }); }
  // sumber air danau terdekat: garis air yang sungguhan, bukan ujung jalurnya
  sumber(P){ return this.D.danau.map(d=>{ if(!d.air)return null; if(Math.hypot(d.air.x-P.x,d.air.z-P.z)>45)return d.air; return this.dalam(P.x,P.z)>.08?{x:P.x,z:P.z}:this.bibirAir(d,P.x,P.z)||d.air; }).filter(Boolean); }
  // air yang bisa dijangkau tangan atau joran dari tepi
  dekatAir(P,r=2.6){ for(const d of this.D.danau){ if(Math.hypot(P.x-d.x,P.z-d.z)>d.r*1.5)continue; if(this.dalam(P.x,P.z)>.05)return d; const q=this.bibirAir(d,P.x,P.z,.05);if(q&&q.jarak<r&&this.D.tinggi(P.x,P.z)<d.y+1.3)return d; } return null; }
  // tempat pelampung jatuh: jarak ke depan, atau 0 kalau di depan tidak ada air
  umpan(x,z,a,mulai=3.4,sampai=7.5){ const s=Math.sin(a),c=Math.cos(a);for(let r=mulai;r<=sampai;r+=.4)if(this.dalam(x+s*r,z+c*r)>.35)return r;return 0; }
  arahAir(P){ const d=this.dekatAir(P);if(!d)return null;const a0=Math.atan2(d.x-P.x,d.z-P.z);for(const s of[0,.4,-.4,.8,-.8,1.3,-1.3]){const r=this.umpan(P.x,P.z,a0+s);if(r)return{d,a:a0+s,r};}return null; }
  perahuDekat(P,r=3.4){ let b=null;for(const o of this.p){if(!o.g.visible)continue;const e=Math.hypot(o.x-P.x,o.z-P.z);if(e<r){r=e;b=o;}}return b; }
  // daratan terdekat untuk turun
  darat(P,r=6.5){ for(let q=.8;q<=r;q+=.4)for(let i=0;i<20;i++){const a=i*.31416,x=P.x+Math.sin(a)*q,z=P.z+Math.cos(a)*q;if(this.dalam(x,z)<.12&&this.lapang(x,z,.3))return{x,z};}return null; }
  // alas untuk badan yang duduk: x,z dunia; o punya x,z,a
  static alas(o,dasar,bangku,batas,lain){ const s=Math.sin(o.a),c=Math.cos(o.a);return(x,z)=>{const dx=x-o.x,dz=z-o.z,m=dx*s+dz*c,n=dx*c-dz*s;return m<batas&&m>-.5&&Math.abs(n)<.62?bangku:lain?lain(x,z):dasar;}; }
  alasPerahu(o){ const y=o.y+GELADAK;return Danau.alas(o,y,y+BANGKU,.33); }
  alasKursi(k){ return Danau.alas(k,k.y,k.y+TINGGI_KURSI,.25,this.D.tinggi.bind(this.D)); }
  // satu langkah mendayung. mx,mz: arah yang diinginkan (dunia), l: kuatnya
  dayung(o,dt,mx,mz,l){ const mau=l>.05?Math.atan2(mx,mz):o.a,b=Math.atan2(Math.sin(mau-o.a),Math.cos(mau-o.a)),bl=l>.05?Math.max(-1.25,Math.min(1.25,b*2)):0; o.w=(o.w||0)+(bl-(o.w||0))*(1-Math.exp(-dt*3)); o.a+=o.w*dt; o.v=(o.v||0)+(l*Math.max(0,Math.cos(b))*2.9-(o.v||0))*(1-Math.exp(-dt*(l>.05?1.3:.7)));
    const s=Math.sin(o.a),c=Math.cos(o.a),x=o.x+s*o.v*dt,z=o.z+c*o.v*dt,d0=this.dalam(o.x,o.z),d1=this.dalam(x,z),h0=this.dalam(o.x+s*1.5,o.z+c*1.5),h1=this.dalam(x+s*1.5,z+c*1.5); let kandas=false; const batu=(a,b)=>!this.lapang(a,b,.62)||!this.lapang(a+s*1.15,b+c*1.15,.42); if((d1<KERUK&&d1<=d0)||(h1<.12&&h1<=h0)||(o.v>.02&&batu(x,z)&&!batu(o.x,o.z))){kandas=o.v>.6;o.v=0;}else{o.x=x;o.z=z;if(this.luarPulau(o,5))o.v*=Math.max(0,1-dt*3);} return kandas; }
  // teman di danau; dipanggil dari mabar.js. sk: sikapnya
  teman(t,sk,dt){ const D=this.D,w=D.basah(t.x,t.z),dl=w?w.y-D.tinggi(t.x,t.z):0,o={}; if(sk&16&&!(sk&4))return o; let a=t.yaw;
    if(w&&dl>.3&&sk&4){ let q=this.kawan.get(t.id);if(!q){q=new Perahu();q.a=a;q.x=t.x;q.z=t.z;this.kawan.set(t.id,q);this.gugus.add(q.g);} const v=Math.hypot(t.x-q.x,t.z-q.z)/Math.max(dt,.001);q.a=sudut(q.a,a,1);q.x=t.x;q.z=t.z;q.d=w;q.saat=this.t;q.g.visible=t.p.g.visible;q.v=(q.v||0)+(Math.min(3,v)-(q.v||0))*(1-Math.exp(-dt*4));q.maju(dt,this.t,w.y,q.v,0,D,t.jarak<45?this.ptk:null); Object.assign(o,{y:q.y+GELADAK,v:0,darat:true,duduk:true,tinggi:this.alasPerahu(q),oleng:q.g.rotation,dayung:sk&8?null:q,ambil:false}); }
    else if(dl>APUNG&&!(sk&2)){ Object.assign(o,{y:w.y-APUNG+D.ombak(t.x,t.z),tinggi:null,renang:true,darat:true,busur:0}); }
    else if(sk&4){ const k=this.kursi.find(k=>Math.hypot(k.x-t.x,k.z-t.z)<.35);if(k)o.tinggi=this.alasKursi(k); }
    // memancing: sedang sibuk dan menghadap air
    if(sk&8&&(o.dayung===null||(!w||dl<1)&&this.dekatAir(t))){ const r=this.umpan(t.x,t.z,a);if(r){t.pc=(t.pc||0)+dt;o.pancing={t:t.pc,lama:1e9,jauh:r,air:this.muka(t.x+Math.sin(a)*r,t.z+Math.cos(a)*r)};o.ambil=false;} } if(!o.pancing)t.pc=0; return o; }
  // pakai: perahu yang sedang kunaiki; cuaca: menentukan besar ombaknya
  maju(dt,t,pakai,cam,cuaca,ptk){ this.t=t;this.ptk=ptk; if(cuaca){const b=.06+.13*Math.min(1,cuaca.hujan*1.4)+.24*halus(.55,1,cuaca.hujan)+.05*cuaca.angin;this.besar+=(b-this.besar)*(1-Math.exp(-dt*.35));}
    if(cam){this.D.aturAir(cam,this.besar,this.semua().map(o=>({x:o.x,z:o.z,a:o.a,v:o.lj}))); if(this.sinar){const l=this.lampu(),a=this.sinar.geometry.attributes.a;for(let i=0;i<12;i++){const q=l[i];if(q)a.setXYZ(i,q.x,q.y,q.z);else a.setY(i,-999);}a.needsUpdate=true;}} for(const [id,q] of this.kawan)if(q.saat===undefined||t-q.saat>.5){q.g.removeFromParent();this.kawan.delete(id);}
    for(const d of this.D.danau){ let n=0;for(const q of this.kawan.values())if(q.d===d)n++; const L=this.p.filter(o=>o.d===d);for(let i=L.length-1;i>=0;i--){const o=L[i];if(o===pakai){o.g.visible=true;continue;}o.g.visible=n<=0;n--;} }
    for(const o of this.p)if(o!==pakai&&o.g.visible){ if(o.v){this.dayung(o,dt,0,0,0);if(Math.abs(o.v)<.02)o.v=0;} const j=cam?Math.hypot(o.x-cam.position.x,o.z-cam.position.z):0;o.maju(dt,t,o.d.y,o.v||0,0,j<80?this.D:null,null); } }
}
