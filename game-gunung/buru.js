// Berburu: hewan buruan yang sama untuk semua anggota room, busur, dan anak panah.
// Satu pemain (yang paling lama di gunung) menjalankan gerak hewan dan mengabarkannya; kalau ia diam, pemain berikutnya mengambil alih.
import { jarakLava } from './lava.js';
import * as THREE from 'three';
import { matWarna, UK } from './dunia.js';
import { Rakit } from './bentuk.js';
import { buatSatwa } from './alam.js';
const acak=(a,b)=>a+Math.random()*(b-a), G=9.8, V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), putar=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
export const BURUAN={
  ayam:{n:'Ayam hutan',hp:1,r:.3,y:.32,v:4.8,lari:8,dapat:['dagingayam',2],kaki:11},
  kelinci:{n:'Kelinci',hp:1,r:.28,y:.2,v:5.6,lari:9,dapat:['daging',1],kaki:9},
  kambing:{n:'Kambing liar',hp:3,r:.55,y:.62,v:5.4,lari:15,dapat:['daging',4],kaki:4.4} };
const SUSUNAN=['ayam','ayam','ayam','ayam','kelinci','kelinci','kelinci','kelinci','kambing','kambing','kambing'], LINDUNG={kijang:['Kijang',.7,.5],monyet:['Monyet',.4,.35],lutung:['Lutung',.4,.35],babi:['Babi hutan',.5,.5]};
let geo=null; const panahGeo=()=>geo??=new Rakit().t(new THREE.CylinderGeometry(.009,.009,.74,6),'#c9a566',0,0,0,1,1,1,1.57).t(new THREE.ConeGeometry(.02,.07,6),'#aeb6ba',0,0,.4,1,1,1,1.57).t(new THREE.BoxGeometry(.006,.07,.13),'#d8342a',0,0,-.3).t(new THREE.BoxGeometry(.07,.006,.13),'#efe6cf',0,0,-.3).jadi();

export class Buru{
  // saat: { pesan, suara, kirim, kena(j), lindung(i), macan(), dapat(j,n) }
  constructor(adegan,saat){ Object.assign(this,{saat,h:[],panah:[],D:null,aktif:false,tarik:0,menarik:false,sumber:-1,tDengar:0,tKirim:0,sasaran:null}); this.g=new THREE.Group();adegan.add(this.g); }
  bersih(){ for(const o of this.h)this.g.remove(o.g);for(const p of this.panah)this.g.remove(p.o);for(const o of this.h)o.g.traverse(q=>q.geometry?.dispose());this.h=[];this.panah=[];this.D=null;this.batal(); }
  isi(D,P){ this.D=D;this.sumber=-1;this.h=SUSUNAN.map((j,i)=>{const g=buatSatwa(j);g.visible=false;this.g.add(g);return{i,j,g,x:0,z:0,a:0,v:0,hp:BURUAN[j].hp,c:0,t:0,f:0,takut:0,mati:0,ada:false,ambil:0,ax:0,az:0};}); for(const o of this.h)this.taruh(o,[P]); }
  // hewan yang jauh dari semua pemain dipindah ke hutan dekat salah satu pemain, di luar jarak pandang dekat
  taruh(o,L){ const D=this.D,ik=o.j==='kambing'&&o.i>8?this.h[8]:null; for(let k=0;k<26;k++){ const q=ik?.ada?ik:L[Math.random()*L.length|0],a=Math.random()*6.283,r=ik?.ada?acak(2,6):acak(38,80),x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r; if(Math.abs(x)>UK/2-45||Math.abs(z)>UK/2-45||D.basah(x,z)||D.normal(x,z).y<.8||D.jd(x,z)<3||!ik&&L.some(p=>Math.hypot(p.x-x,p.z-z)<34))continue; Object.assign(o,{x,z,a:Math.random()*6.283,v:0,hp:BURUAN[o.j].hp,c:(o.c+1)%1000,t:acak(1,4),takut:0,mati:0,ada:true,ambil:0});return true; } return false; }
  sim(dt,L){ const D=this.D; for(const o of this.h){ const B=BURUAN[o.j]; if(o.mati){if((o.mati+=dt)>80)this.taruh(o,L);continue;} let d=1e9,p=null;for(const q of L){const e=Math.hypot(q.x-o.x,q.z-o.z);if(e<d){d=e;p=q;}} if(!o.ada||d>150){o.t2=(o.t2||0)+dt;if(!o.ada||o.t2>6){o.t2=0;this.taruh(o,L);}continue;} o.t2=0;o.t-=dt;o.takut-=dt;
      const dengar=B.lari*(p.diam?.45:p.lari?1.35:.8); if(d<dengar)o.takut=Math.max(o.takut,2.6); if(o.takut>0){o.a=putar(o.a,Math.atan2(o.x-p.x,o.z-p.z)+Math.sin(o.t*1.7+o.i)*.6,Math.min(1,dt*5));o.v=B.v*(.4+.6*o.hp/B.hp);} else if(o.t<0){o.t=acak(2,7);o.v=Math.random()<.55?0:B.v*.16;o.a+=acak(-1.3,1.3);const k=this.h[8];if(o.i>8&&k.ada&&!k.mati&&Math.hypot(k.x-o.x,k.z-o.z)>8){o.a=Math.atan2(k.x-o.x,k.z-o.z);o.v=1.3;}}
      if(o.v){const x=o.x+Math.sin(o.a)*o.v*dt,z=o.z+Math.cos(o.a)*o.v*dt;if(D.normal(x,z).y>.7&&!D.basah(x,z)&&jarakLava(D,x,z)>1.8&&Math.abs(x)<UK/2-40&&Math.abs(z)<UK/2-40){const q={x,z};D.tabrak(q,.3);o.x=q.x;o.z=q.z;}else o.a+=1.8;} } }
  // L: pemain di gunung [{x,z,lari,diam}], urut: nomor urutku di room (0 paling lama), ramai: ada orang lain
  maju(dt,k){ if(!this.D||!this.h.length)return; const D=this.D,P=k.P; this.tDengar+=dt; const gembala=!k.ramai||k.urut===0||this.tDengar>2.5+k.urut*1.5; this.gembala=gembala;
    if(gembala){ this.sim(dt,k.L); if(k.ramai&&(this.tKirim-=dt)<0){this.tKirim=.4;this.saat.kirim({j:'h',h:this.h.map(o=>[+o.x.toFixed(1),+o.z.toFixed(1),+Math.atan2(Math.sin(o.a),Math.cos(o.a)).toFixed(2),+o.v.toFixed(1),o.mati?0:o.ada?o.hp:9,o.c])});} }
    else for(const o of this.h){ if(o.mati){o.mati+=dt;continue;} const q=1-Math.exp(-dt*5);o.ax+=Math.sin(o.a)*o.v*dt;o.az+=Math.cos(o.a)*o.v*dt;o.x+=(o.ax-o.x)*q;o.z+=(o.az-o.z)*q; }
    for(const o of this.h){ const g=o.g,d=Math.hypot(o.x-P.x,o.z-P.z);g.visible=o.ada&&d<130&&!(o.mati&&o.ambil);if(!g.visible)continue; const y=D.tinggi(o.x,o.z); if(o.mati){g.position.set(o.x,y+(o.j==='kambing'?.16:.07),o.z);g.rotation.z+=(1.5-g.rotation.z)*Math.min(1,dt*7);continue;} o.f+=o.v*dt*BURUAN[o.j].kaki;const lompat=o.j==='kelinci'?Math.abs(Math.sin(o.f*.5))*Math.min(.22,o.v*.05):0;g.position.set(o.x,y+lompat,o.z);g.rotation.z=0;g.rotation.y=putar(g.rotation.y,o.a,Math.min(1,dt*8));const s=o.v?Math.min(.75,.25+o.v*.09):0;g.userData.kaki.forEach((l,i)=>l.rotation.x=Math.sin(o.f+(i===0||i===3?0:Math.PI))*s); }
    this.majuPanah(dt,P); if(this.menarik)this.tarik=Math.min(1,this.tarik+dt/.75); }
  dariTeman(d,urut,aku){ if(!this.h.length)return; if(d.j==='h'){ if(this.gembala&&(aku===0||urut>aku))return; if(this.sumber>=0&&urut>this.sumber&&this.tDengar<2)return; this.sumber=urut;this.tDengar=0; d.h.forEach((q,i)=>{const o=this.h[i];if(!o)return;const [x,z,a,v,hp,c]=q;if(c!==o.c||!o.ada){Object.assign(o,{c,x,z,mati:0,ambil:0,hp:9});} o.ada=hp!==9;o.ax=x;o.az=z;o.a=a;o.v=v;if(!hp&&!o.mati){o.mati=.01;o.x=x;o.z=z;}else if(hp&&hp<9)o.hp=Math.min(o.hp,hp);}); return true; }
    else if(d.j==='hk'){ const o=this.h[d.i];if(o&&o.c===d.c&&!o.mati)this.luka(o); }
    else if(d.j==='hs'){ const [x,y,z,a,b,c]=d.p;this.terbang(V(x,y,z),V(a,b,c),false); } }
  luka(o){ o.hp--;o.takut=4;this.saat.suara.jerit(o.j); if(o.hp<=0){o.mati=.01;o.v=0;} }
  /* ---------- busur ---------- */
  mulaiTarik(){ if(this.aktif&&!this.menarik){this.menarik=true;this.tarik=0;this.saat.suara.gesek(700,.5,.08);} }
  batal(){ this.menarik=false;this.tarik=0;this.sasaran=null; }
  // yang ada di tengah layar: hewan di dekat garis bidik, atau tanah
  bidik(cam,longgar){ const D=this.D,a=cam.position,r=V(0,0,-1).applyQuaternion(cam.quaternion),t=V(),c=V(); let b=null,bn=1e9; for(const o of this.h){ if(!o.ada||o.mati||!o.g.visible)continue;const B=BURUAN[o.j];c.set(o.x,o.g.position.y+B.y,o.z).sub(a);const s=c.dot(r);if(s<2||s>75)continue;const m=Math.sqrt(Math.max(0,c.lengthSq()-s*s)),lg=B.r+(longgar?.5:.22)+s*(longgar?.022:.008);if(m<lg&&m/lg+s*.01<bn&&this.terbuka(a,V(o.x,o.g.position.y+B.y,o.z))){bn=m/lg+s*.01;b=o;} } let s=2;for(;s<60;s+=.7){t.copy(a).addScaledVector(r,s);if(t.y<D.tinggi(t.x,t.z))break;} t.copy(a).addScaledVector(r,s); this.sasaran=b; return b?V(b.x,b.g.position.y+BURUAN[b.j].y,b.z):t; }
  terbuka(a,b){ for(let i=1;i<14;i++){const t=i/14,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(this.D.tinggi(x,z)>a.y+(b.y-a.y)*t+.05)return false;}return true; }
  lepasPanah(dari,titik){ if(!this.menarik)return false; const k=this.tarik;this.menarik=false;this.tarik=0;if(k<.25)return false; const v=16+24*k,o=this.sasaran,T=titik.clone(); let w=T.distanceTo(dari)/v;if(o){T.x+=Math.sin(o.a)*o.v*w;T.z+=Math.cos(o.a)*o.v*w;w=T.distanceTo(dari)/v;} const u=T.sub(dari).divideScalar(Math.max(.02,w));u.y+=.5*G*w;const s=(1-k)*2.4;u.x+=acak(-s,s);u.y+=acak(-s,s)*.6;u.z+=acak(-s,s);
    this.terbang(dari.clone(),u,true);this.saat.kirim({j:'hs',p:[dari.x,dari.y,dari.z,u.x,u.y,u.z].map(q=>+q.toFixed(2))});this.saat.suara.busur();for(const h of this.h)if(!h.mati&&Math.hypot(h.x-dari.x,h.z-dari.z)<7)h.takut=3; return true; }
  terbang(p,v,aku){ const o=new THREE.Mesh(panahGeo(),matWarna);o.castShadow=true;this.g.add(o);this.panah.push({o,p,v,aku,t:0,diam:false});if(this.panah.length>40)this.g.remove(this.panah.shift().o); }
  majuPanah(dt,P){ const D=this.D,n=V(),q=V(); for(let i=this.panah.length-1;i>=0;i--){ const a=this.panah[i];a.t+=dt; if(a.diam){if(a.aku&&a.t>.4&&Math.hypot(a.p.x-P.x,a.p.z-P.z)<1.9&&Math.abs(a.p.y-P.y)<3){this.saat.dapat('anakpanah',1);a.t=99;}if(a.t>45){this.g.remove(a.o);this.panah.splice(i,1);}continue;}
      const L=4;for(let s=0;s<L&&!a.diam;s++){ const e=dt/L;n.copy(a.p).addScaledVector(a.v,e);a.v.y-=G*e; for(const o of this.h){if(!o.ada||o.mati)continue;const B=BURUAN[o.j];q.set(o.x,o.g.position.y+B.y,o.z);if(this.jarak(a.p,n,q)<B.r+.14){a.t=99;a.diam=true;if(a.aku){a.aku=false;this.saat.kirim({j:'hk',i:o.i,c:o.c});this.luka(o);this.saat.kena(o);}break;}} if(a.diam)break;
        if(a.aku){const l=this.saat.lindung?.(a.p,n,LINDUNG,(x,y,z,r)=>this.jarak(a.p,n,q.set(x,y,z))<r+.12);if(l){a.aku=false;a.t=99;a.diam=true;break;}}
        a.p.copy(n); const y=D.tinggi(n.x,n.z);if(n.y<y+.02){n.y=y+.02;a.p.copy(n);a.diam=true;a.t=0;this.saat.suara.gesek(500,.08,.14);for(const h of this.h)if(!h.mati&&Math.hypot(h.x-n.x,h.z-n.z)<5)h.takut=3.5;}
        else for(let X=-1;X<2&&!a.diam;X++)for(let Z=-1;Z<2;Z++)for(const [x,z,r] of D.kis.get(((n.x>>3)+X)+','+((n.z>>3)+Z))||[])if(Math.hypot(n.x-x,n.z-z)<r*.85&&n.y<y+(r>.7?1.3:6)){a.diam=true;a.t=0;this.saat.suara.nada(190,.09,.16,'triangle',120);}
        if(a.t>7)a.aku=false,a.t=99,a.diam=true; }
      a.o.position.copy(a.p);if(!a.diam||a.t===0)a.o.lookAt(n.copy(a.p).add(a.v)); } }
  jarak(a,b,c){ const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=x*x+y*y+z*z||1,t=Math.max(0,Math.min(1,((c.x-a.x)*x+(c.y-a.y)*y+(c.z-a.z)*z)/l));return Math.hypot(a.x+x*t-c.x,a.y+y*t-c.y,a.z+z*t-c.z); }
  // bangkai di dekat pemain yang bagiannya belum diambil
  bangkai(P){ for(const o of this.h)if(o.mati&&o.ada&&!o.ambil&&Math.hypot(o.x-P.x,o.z-P.z)<2.4)return o;return null; }
}
