// Pendaki: satu tubuh lentur bertulang, enam tokoh, dan cara jalan yang dihitung (telapak menapak, tidak meluncur).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Rakit } from './bentuk.js';
import { matOrang, beriTepi } from './dunia.js';

export const TOKOH = [
  { id:'jaka',   nama:'Jaka',   ket:'Kupluk kuning, celana panjang', topi:'kupluk', celana:1, w:{baju:'#2f62a0',bahu:'#e0a63a',tas:'#d2552b',tas2:'#a33a22',topi:'#e8b02e',celana:'#2d3247',rambut:'#2b1d1b',kulit:'#a86c48',tikar:'#4f8a74',sepatu:'#5a3a28'} },
  { id:'melati', nama:'Melati', ket:'Topi rimba, celana pendek',     topi:'rimba',  celana:0, w:{baju:'#4c7d43',bahu:'#4c7d43',tas:'#5d6d8a',tas2:'#34508c',topi:'#e2d4ad',celana:'#5b4532',rambut:'#2b1d1b',kulit:'#b97e57',tikar:'#f1e7cd',sepatu:'#4a342b'} },
  { id:'bayu',   nama:'Bayu',   ket:'Kupluk hitam, jaket merah',     topi:'kupluk', celana:1, w:{baju:'#b3322c',bahu:'#7d211f',tas:'#3f4756',tas2:'#282e3a',topi:'#33343c',celana:'#4b4f58',rambut:'#1d1414',kulit:'#8f5a3a',tikar:'#d9a441',sepatu:'#3b2a22'} },
  { id:'intan',  nama:'Intan',  ket:'Kerudung, jaket krem',          topi:'kerudung',celana:1,w:{baju:'#e0d2b0',bahu:'#c9785a',tas:'#8a4a6b',tas2:'#632f4c',topi:'#c4635a',celana:'#3d4a63',rambut:'#c4635a',kulit:'#c38a62',tikar:'#7fa08a',sepatu:'#6b4a35'} },
  { id:'rangga', nama:'Rangga', ket:'Topi bisbol, celana pendek',    topi:'bisbol', celana:0, w:{baju:'#d9822b',bahu:'#d9822b',tas:'#2f7f74',tas2:'#1f5750',topi:'#2f7f74',celana:'#39424f',rambut:'#241816',kulit:'#9c6442',tikar:'#c9503a',sepatu:'#40302a'} },
  { id:'laras',  nama:'Laras',  ket:'Rambut kuncir, jaket ungu',     topi:'ikat',   celana:1, w:{baju:'#6a4c93',bahu:'#e3b04b',tas:'#c79a3c',tas2:'#8a6425',topi:'#d8453a',celana:'#33363f',rambut:'#3a2119',kulit:'#c08760',tikar:'#5b8fb0',sepatu:'#4a342b'} },
];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), halus=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);}, campur=(a,b,t)=>a+(b-a)*t, C=c=>new THREE.Color(c);

/* ---------- tulang ---------- */
const PAHA=.37, BETIS=.375, MATA_KAKI=.085, JARI=.105;
const TL=[ // nama, induk, posisi terhadap induk
  ['pinggul',-1,[0,.84,0]],['perut',0,[0,.11,0]],['dada',1,[0,.15,0]],['leher',2,[0,.2,0]],['kepala',3,[0,.07,.005]],
  ['bahuL',2,[-.158,.13,0]],['sikuL',5,[0,-.225,0]],['tanganL',6,[0,-.215,0]],['bahuR',2,[.158,.13,0]],['sikuR',8,[0,-.225,0]],['tanganR',9,[0,-.215,0]],
  ['pahaL',0,[-.082,-.01,0]],['lututL',11,[0,-PAHA,0]],['kakiL',12,[0,-BETIS,0]],['jariL',13,[0,-.055,JARI]],
  ['pahaR',0,[.082,-.01,0]],['lututR',15,[0,-PAHA,0]],['kakiR',16,[0,-BETIS,0]],['jariR',17,[0,-.055,JARI]],
  ['tas',2,[0,.02,-.1]],['mata',4,[0,.165,.12]] ];
const IX=Object.fromEntries(TL.map(([n],i)=>[n,i]));

/* ---------- bentuk badan ---------- */
// selubung mulus lewat cincin [y,rx,rz,warna,cx,cz]; bobot(y) mengembalikan [tulang,bobot,...]
function selubung(cc,seg,bobot,cx=0){ const P=[],K=[],SI=[],SW=[],I=[]; const n=cc.length; cc.forEach(([y,rx,rz,w,ox=0,oz=0],i)=>{ const c=C(w),b=bobot(y); for(let k=0;k<=seg;k++){ const q=k/seg*Math.PI*2; P.push(cx+ox+Math.cos(q)*rx,y,oz+Math.sin(q)*rz);K.push(c.r,c.g,c.b);SI.push(b[0],b[2]??0,b[4]??0,0);SW.push(b[1],b[3]??0,b[5]??0,0); if(i&&k){const d=i*(seg+1)+k,e=d-seg-1;I.push(e-1,d-1,e,e,d-1,d);} } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); if(cc[0][0]>cc[n-1][0])for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]]; g.setIndex(I); g.computeVertexNormals(); const N=g.attributes.normal,a=V(),b=V(); for(let i=0;i<n;i++){const s=i*(seg+1),e=s+seg;a.fromBufferAttribute(N,s).add(b.fromBufferAttribute(N,e)).normalize();N.setXYZ(s,a.x,a.y,a.z);N.setXYZ(e,a.x,a.y,a.z);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4)); return g.toNonIndexed(); }
function kaku(rakit,tulang){ const g=rakit.jadi(),n=g.attributes.position.count,a=new Uint16Array(n*4),b=new Float32Array(n*4); for(let i=0;i<n;i++){a[i*4]=typeof tulang==='function'?tulang(g.attributes.position,i):tulang;b[i*4]=1;} g.setAttribute('skinIndex',new THREE.BufferAttribute(a,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(b,4)); return g; }
// rapatkan cincin kasar jadi mulus (Catmull-Rom), warna tetap tegas
function rapat(cc,n){ const o=[]; for(let i=0;i<cc.length-1;i++){ const p=[cc[Math.max(0,i-1)],cc[i],cc[i+1],cc[Math.min(cc.length-1,i+2)]]; for(let k=0;k<n;k++){ const t=k/n,f=j=>{const [a,b,c,d]=p.map(q=>q[j]??0);return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);}; o.push([campur(p[1][0],p[2][0],t),Math.max(.002,f(1)),Math.max(.002,f(2)),p[1][3],f(4),f(5)]); } } o.push(cc.at(-1)); return o; }

// Warna pilihan pemain: tiga angka untuk jaket, topi, carrier. 0 = warna asli tokoh
export const PALET=['#c23b2f','#e07a2c','#e6b534','#5d8a3c','#2b8a86','#3465a8','#7a4f9a','#efe6d0'], BAGIAN=['Jaket','Topi','Carrier'], rapikanWarna=v=>/^[0-8]{3}$/.test(v)?v:'000';
function warnai(T,v){ const w={...T.w},[a,b,c]=[...v].map(n=>PALET[n-1]),gelap=(h,k)=>'#'+C(h).multiplyScalar(k).getHexString(); if(a){w.bahu=T.w.bahu===T.w.baju?a:gelap(a,.62);w.baju=a;} if(b){if(T.w.rambut===T.w.topi||T.topi==='kerudung')w.rambut=b;w.topi=b;} if(c){w.tas=c;w.tas2=gelap(c,.5);} return w; }
const simpananGeo=new Map(), dipakai=new Map();
// ringan: bentuk sederhana untuk teman yang agak jauh atau saat rombongan ramai
function geoTokoh(T,v,ringan=false){ const kn=T.id+v+(ringan?'r':''); if(simpananGeo.has(kn))return simpananGeo.get(kn); const w=warnai(T,v),G=[],sg=n=>ringan?Math.max(5,Math.round(n*.45)):n,rp=ringan?1:3,BL=new THREE.SphereGeometry(1,sg(22),sg(16)),TB=(a,b,h,s=20)=>new THREE.CylinderGeometry(a,b,h,sg(s)),KB=(x,y,z,r=.03)=>ringan?new THREE.BoxGeometry(x,y,z).toNonIndexed():new RoundedBoxGeometry(x,y,z,3,r),KU='#8a5532',EM='#e5b850',KL=w.kulit;
  // badan: ujung jaket menjuntai menutupi pinggang
  const bB=y=>{ if(y<.9)return[IX.pinggul,1]; if(y<1.02){const t=halus(.9,1.02,y);return[IX.pinggul,1-t,IX.perut,t];} if(y<1.16){const t=halus(1.02,1.16,y);return[IX.perut,1-t,IX.dada,t];} if(y<1.29)return[IX.dada,1]; const t=halus(1.29,1.38,y);return[IX.dada,1-t,IX.leher,t]; };
  const gl=C(w.baju).multiplyScalar(.72).getStyle();
  G.push(selubung(rapat([[.775,.128,.1,gl],[.785,.147,.115,gl],[.82,.146,.114,w.baju],[.9,.136,.106,w.baju],[1.0,.137,.105,w.baju],[1.1,.15,.112,w.baju],[1.185,.16,.114,w.bahu],[1.25,.152,.104,w.bahu],[1.295,.115,.088,w.bahu],[1.32,.07,.07,gl],[1.345,.062,.064,gl],[1.352,.05,.05,KL],[1.41,.045,.046,KL]],rp),sg(26),bB));
  G.push(selubung([[.79,.12,.095,w.celana],[.74,.125,.1,w.celana],[.7,.09,.08,w.celana]],sg(20),()=>[IX.pinggul,1]));
  // kaki
  for(const s of[-1,1]){ const p=s<0?'L':'R',cx=s*.082,ps=IX['paha'+p],lt=IX['lutut'+p],kk=IX['kaki'+p]; const bK=y=>{ if(y>.76){const t=halus(.76,.86,y);return[ps,1-t*.75,IX.pinggul,t*.75];} if(y>.53)return[ps,1]; if(y>.39){const t=halus(.53,.39,y);return[ps,1-t,lt,t];} if(y>.16)return[lt,1]; const t=halus(.16,.09,y);return[lt,1-t*.6,kk,t*.6]; };
    const cl=T.celana, d=C(w.celana).multiplyScalar(.7).getStyle();
    const kaki=cl?[[.85,.084,.092,w.celana],[.76,.092,.098,w.celana],[.64,.083,.088,w.celana],[.52,.071,.077,w.celana],[.46,.068,.074,w.celana],[.38,.067,.074,w.celana,0,-.006],[.27,.061,.068,w.celana,0,-.008],[.2,.058,.064,w.celana],[.17,.063,.068,d],[.155,.05,.055,d]]:[[.85,.086,.094,w.celana],[.76,.096,.1,w.celana],[.66,.092,.096,w.celana],[.57,.09,.094,d],[.555,.058,.062,KL],[.5,.055,.058,KL],[.455,.053,.057,KL],[.38,.053,.06,KL,0,-.009],[.3,.047,.053,KL,0,-.008],[.24,.042,.045,'#f1ede2'],[.215,.0435,.0465,'#b4382e'],[.2,.0435,.0465,'#f1ede2'],[.13,.042,.045,'#f1ede2']];
    G.push(selubung(rapat(kaki,rp),sg(18),bK,cx));
    const sp=new Rakit(); sp.t(TB(.049,.054,.09),w.sepatu,cx,.135,-.006).t(TB(.053,.053,.02),EM,cx,.178,-.006); sp.t(BL,w.sepatu,cx,.068,.035,.054,.055,.125).t(BL,w.sepatu,cx,.052,.115,.056,.043,.062); sp.t(KB(.108,.03,.255,.014),'#2c2420',cx,.017,.042); sp.t(KB(.112,.012,.262,.005),'#d8c9a8',cx,.034,.042); for(const z of[.055,.085])sp.t(KB(.05,.01,.012,.004),EM,cx,.118-(z-.055)*.6,z+.004,1,1,1,.5); G.push(kaku(sp,(P,i)=>P.getZ(i)>.098&&P.getY(i)<.12?IX['jari'+p]:kk)); }
  // tangan
  for(const s of[-1,1]){ const p=s<0?'L':'R',cx=s*.158,b=IX['bahu'+p],k=IX['siku'+p],t=IX['tangan'+p]; const bT=y=>{ if(y>1.16){const q=halus(1.17,1.28,y);return[b,1-q*.55,IX.dada,q*.55];} if(y>1.08)return[b,1]; if(y>.96){const q=halus(1.08,.96,y);return[b,1-q,k,q];} if(y>.84)return[k,1]; const q=halus(.84,.79,y);return[k,1-q,t,q]; };
    const pj=T.celana,L=pj?w.baju:KL; G.push(selubung(rapat([[1.292,.012,.012,w.bahu,-s*.03],[1.275,.045,.05,w.bahu,-s*.014],[1.235,.06,.062,w.bahu],[1.15,.055,.057,w.baju],[1.09,.051,.053,w.baju],[1.075,pj?.049:.053,pj?.051:.055,pj?w.baju:gl],[1.06,pj?.048:.038,pj?.05:.04,L],[1.02,pj?.047:.037,pj?.049:.039,L],[.93,pj?.044:.034,pj?.045:.036,L],[.86,pj?.041:.028,pj?.042:.031,L],[.83,pj?.044:.026,pj?.045:.029,pj?gl:KL],[.818,.027,.03,KL],[.79,.024,.029,KL]],ringan?1:2),sg(16),bT,cx));
    const h=new Rakit(); h.t(BL,KL,cx,.762,.004,.026,.044,.036); for(let q=0;q<4;q++)h.t(new THREE.CapsuleGeometry(.0092,.034,ringan?1:4,ringan?4:8),KL,cx-s*.004,.716+Math.abs(q-1.4)*.004,-.02+q*.0165,1,1,1,0,0,-s*.14); h.t(new THREE.CapsuleGeometry(.0105,.03,ringan?1:4,ringan?4:8),KL,cx-s*.01,.757,.04,1,1,1,-.7,0,-s*.1); G.push(kaku(h,t)); }
  // kepala
  { const k=new Rakit(),y=1.555; k.t(BL,KL,0,y,.012,.137,.146,.135).t(BL,KL,0,y-.07,.028,.1,.078,.1); if(T.topi!=='kerudung')for(const s of[-1,1])k.t(BL,KL,s*.138,y-.018,0,.02,.036,.026); k.t(BL,KL,0,y-.03,.148,.017,.014,.015); for(const s of[-1,1]){k.t(BL,'#2b1d1b',s*.05,y+.052,.134,.027,.006,.008,0,0,-s*.14);k.t(BL,C(KL).lerp(C('#e0705a'),.35).getStyle(),s*.078,y-.045,.107,.022,.014,.012);} k.t(BL,'#8f4438',0,y-.076,.124,.022,.006,.008);
    const R=w.rambut,TP=w.topi,gT=C(TP).multiplyScalar(.74).getStyle();
    if(T.topi!=='kerudung'){k.t(BL,R,0,y+.024,-.022,.147,.148,.138);k.t(BL,R,0,y-.05,-.06,.128,.09,.09);}
    if(T.topi==='kupluk'){ const c=[[0,.153,TP],[.03,.158,gT],[.06,.156,TP],[.11,.145,TP],[.15,.118,TP],[.178,.075,TP],[.19,.02,TP]]; const g=new THREE.LatheGeometry([[.13,-.012],[.158,-.008],[.163,.018],[.16,.05],[.151,.056],[.15,.075],[.142,.115],[.115,.155],[.07,.18],[.001,.19]].map(([r,h])=>new THREE.Vector2(r,h)),sg(34)); const P=g.attributes.position; for(let i=0;i<P.count;i++){const a=Math.atan2(P.getZ(i),P.getX(i)),r=1+.022*Math.cos(a*17);P.setX(i,P.getX(i)*r);P.setZ(i,P.getZ(i)*r);} g.computeVertexNormals(); k.t(g,TP,0,y+.048,-.01,1,1.05,1,-.12); k.t(TB(.163,.163,.05,34),gT,0,y+.066,-.008,1,1,1,-.12); k.t(BL,TP,0,y+.262,-.04,.036); k.t(KB(.04,.024,.01,.003),'#2c2420',0,y+.07,-.172); }
    if(T.topi==='rimba'){ k.t(TB(.142,.158,.13,34),TP,0,y+.13,-.01).t(BL,TP,0,y+.193,-.01,.142,.026,.142); const g=new THREE.LatheGeometry([[.13,.02],[.2,.004],[.272,-.034],[.276,-.043],[.2,-.012],[.13,.004]].map(([r,h])=>new THREE.Vector2(r,h)),sg(40)); const P=g.attributes.position; for(let i=0;i<P.count;i++){const a=Math.atan2(P.getZ(i),P.getX(i)),r=Math.hypot(P.getX(i),P.getZ(i));P.setY(i,P.getY(i)+(r-.13)*.16*Math.sin(a*2+.6));} g.computeVertexNormals(); k.t(g,TP,0,y+.07,-.01); k.t(TB(.1585,.161,.026,34),'#8c7850',0,y+.09,-.01); k.t(BL,R,0,y-.11,-.13,.04,.075,.036,.25).t(new THREE.TorusGeometry(.026,.014,sg(8),sg(18)),'#c4342b',0,y-.06,-.13,1,1,1,1.25); }
    if(T.topi==='bisbol'){ k.t(new THREE.SphereGeometry(.158,sg(28),sg(14),0,6.284,0,1.62),TP,0,y+.045,-.012,1,1.02,1,-.08); k.t(BL,gT,0,y+.05,.17,.105,.012,.095,.12); k.t(BL,gT,0,y+.205,-.02,.016,.008,.016); k.t(KB(.07,.04,.012,.004),'#f3e6c4',0,y+.1,.143,1,1,1,-.35); }
    if(T.topi==='kerudung'){ k.t(BL,TP,0,y+.02,-.03,.158,.165,.15).t(BL,TP,0,y-.11,-.025,.14,.1,.125).t(BL,TP,0,y-.215,.0,.165,.075,.13); k.t(new THREE.TorusGeometry(.118,.021,sg(10),sg(34)),gT,0,y-.012,.062,1,1.16,1,-.08); }
    if(T.topi==='ikat'){ k.t(BL,R,0,y+.05,-.004,.15,.135,.142); k.t(TB(.152,.153,.03,34),TP,0,y+.075,-.002,1,1,1,-.1); for(let i=0;i<6;i++)k.t(BL,R,Math.sin(i*1.3)*.008,y+.06-i*.042,-.16-Math.sin(i*.6)*.042,.05-i*.005,.044,.046-i*.004); k.t(new THREE.TorusGeometry(.034,.014,sg(8),sg(18)),TP,0,y+.062,-.15,1,1,1,.3); }
    G.push(kaku(k,IX.kepala)); const m=new Rakit(); for(const s of[-1,1]){m.t(BL,'#fffaf0',s*.05,y+.012,.133,.021,.025,.01);m.t(BL,'#1d1413',s*.049,y+.01,.1405,.0145,.02,.007);m.t(BL,'#ffffff',s*.049+.006,y+.018,.147,.0052,.006,.003);} G.push(kaku(m,IX.mata)); }
  // carrier
  { const k=new Rakit(),z=-.105; k.t(KB(.33,.4,.2,.07),w.tas,0,1.12,z-.12).t(KB(.35,.12,.235,.055),w.tas,0,1.345,z-.115).t(KB(.24,.19,.09,.035),w.tas2,0,1.05,z-.235).t(KB(.25,.05,.1,.02),w.tas,0,1.145,z-.238); k.t(KB(.13,.03,.03,.01),w.tas2,0,1.37,z-.225); for(const s of[-1,1]){ k.t(KB(.08,.2,.13,.035),w.tas2,s*.19,1.03,z-.12); k.t(KB(.026,.34,.012,.004),KU,s*.078,1.22,z-.232).t(KB(.026,.17,.012,.004),KU,s*.078,1.04,z-.286).t(KB(.04,.028,.016,.004),EM,s*.078,1.135,z-.292).t(KB(.04,.026,.016,.004),EM,s*.078,1.3,z-.24); }
    k.t(TB(.04,.04,.16),'#8fc3cf',-.195,1.2,z-.12).t(TB(.022,.022,.03),'#2f62a0',-.195,1.29,z-.12); k.t(TB(.034,.028,.06,16),'#f4f3ee',.235,.98,z-.13).t(TB(.036,.036,.01,16),'#36549a',.235,1.012,z-.13);
    k.t(TB(.072,.072,.41,22),w.tikar,0,.885,z-.13,1,1,1,0,0,1.57); for(const s of[-1,1])k.t(TB(.075,.075,.025,22),KU,s*.1,.885,z-.13,1,1,1,0,0,1.57).t(BL,'#2c2420',s*.2055,.885,z-.13,.003,.03,.03);
    G.push(kaku(k,IX.tas)); // tali bahu ikut dada
    const t=new Rakit(); for(const s of[-1,1])t.t(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s*.085,1.3,-.12),V(s*.092,1.325,-.04),V(s*.1,1.29,.075),V(s*.108,1.19,.122),V(s*.12,1.07,.105),V(s*.145,1.0,-.02)]),sg(18),.0165,sg(8)),w.tas2); t.t(KB(.2,.018,.012,.004),KU,0,1.2,.124).t(KB(.032,.026,.016,.004),EM,0,1.2,.13); G.push(kaku(t,IX.dada)); }
  const g=mergeGeometries(G); simpananGeo.set(kn,g); return g; }

/* ---------- gerak ---------- */
let botolGeo=null;
const MODEL=V(),BT=V(),BQ=new THREE.Quaternion();
export class Pendaki{
  constructor(tokoh='jaka',warna='000'){ this.g=new THREE.Group(); this.tulang=TL.map(([n,,p])=>{const b=new THREE.Bone();b.name=n;b.position.set(...p);return b;}); TL.forEach(([, i],k)=>i>=0&&this.tulang[i].add(this.tulang[k])); this.t=Object.fromEntries(TL.map(([n],i)=>[n,this.tulang[i]])); this.g.add(this.tulang[0]); this.g.updateMatrixWorld(true); this.kerangka=new THREE.Skeleton(this.tulang);
    this.fase=Math.random();this.v=0;this.w=0;this.umur=Math.random()*20;this.yPg=0;this.tanah=[0,0];this.miring=0;this.condong=0;this.bel=0;this.yawL=null;this.kedip=2;this.lirik=[0,0,0];this.a={minum:0,ambil:0,lambai:0,duduk:0,lompat:0,makan:0,gaya:0,lemas:0};this.aksi=null;this.sisa=0;this.pantul=0;this.vp=0;
    this.botol=new THREE.Mesh(botolGeo??=new Rakit().t(new THREE.CylinderGeometry(.034,.034,.13,16),'#5fb0c4',0,-.09,.035,1,1,1,1.57).t(new THREE.CylinderGeometry(.02,.02,.035,12),'#2f62a0',0,-.09,.115,1,1,1,1.57).jadi(),matOrang); this.botol.visible=false; this.t.tanganR.add(this.botol); this.pakai(tokoh,warna); }
  pakai(id,warna){ const T=TOKOH.find(t=>t.id===id)||TOKOH[0],v=rapikanWarna(warna),kn=T.id+v; if(this.rupa===kn)return; this.lepasRupa(); this.tokoh=T.id; this.rupa=kn; dipakai.set(kn,(dipakai.get(kn)||0)+1); for(const m of [this.badan,this.tipis])m?.removeFromParent(); this.tipis=null; this.badan=this.kulit(geoTokoh(T,v)); if(this.jauh){this.jauh=false;this.sederhana(true);}  }
  kulit(geo){ const m=new THREE.SkinnedMesh(geo,matOrang); m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.bind(this.kerangka,new THREE.Matrix4()); this.g.add(m); return beriTepi(m); }
  sederhana(j){ if(this.jauh===j)return; this.jauh=j; if(j&&!this.tipis){const k=this.rupa;this.tipis=this.kulit(geoTokoh(TOKOH.find(t=>t.id===this.tokoh),k.slice(-3),true));} this.badan.visible=!j; if(this.tipis)this.tipis.visible=j; }
  // bentuk berwarna khusus dibuang kalau tidak ada lagi yang memakainya
  lepasRupa(){ const k=this.rupa;this.rupa=null;if(!k)return;const n=(dipakai.get(k)||1)-1;dipakai.set(k,n);if(n<1&&!k.endsWith('000')){for(const [n,m] of [[k,this.badan],[k+'r',this.tipis]]){simpananGeo.get(n)?.dispose();simpananGeo.delete(n);m?.traverse(o=>o.geometry?.dispose());}} }
  lepas(){ this.lepasRupa(); this.g.removeFromParent(); this.kerangka.dispose(); }
  lakukan(n,lama=1.6){ this.aksi=n;this.sisa=lama; }
  // s: {x,y,z,yaw(arah hadap model),v,lari,darat,naik,duduk,tinggi(x,z)}; mengembalikan true saat telapak mendarat
  maju(dt,s){ dt=Math.min(dt,.1); const t=this.t,K=(k)=>1-Math.exp(-dt*k); this.umur+=dt; const vL=this.v; this.v+=(s.v-this.v)*K(12); const v=this.v; this.w+=((v>.12?Math.min(1,.35+v/1.2):0)-this.w)*K(9); const w=this.w, R=halus(3.3,4.6,v); // R: 0 jalan, 1 lari
    const L=Math.max(.7,.74+.41*v-.03*v*R), duty=campur(.56,.36,R), T=L*duty; const f0=this.fase; if(s.darat!==false)this.fase=(this.fase+v*dt/L)%1; const f=this.fase; let mendarat=0;
    for(const o of[0,.5])if(v>.35&&Math.floor(f0+o)!==Math.floor(f0+o+((f-f0+1)%1)))mendarat=1;
    const A=this.a,ak=(n,on,k=7)=>A[n]+=((on?1:0)-A[n])*K(k); if(this.sisa>0&&(this.sisa-=dt)<=0)this.aksi=null; for(const n of['minum','ambil','lambai','makan','gaya'])ak(n,this.aksi===n||(n==='ambil'&&s.ambil)); ak('duduk',s.duduk||s.lemas,5); ak('lemas',s.lemas,4); ak('lompat',s.darat===false,14); this.botol.visible=A.minum>.25; const dk=A.duduk,lp=A.lompat;
    const dv=(v-vL)/Math.max(dt,.001); this.condong+=(Math.max(-.12,Math.min(.16,dv*.018))-this.condong)*K(6); let bel=0; if(this.yawL!==null){bel=Math.atan2(Math.sin(s.yaw-this.yawL),Math.cos(s.yaw-this.yawL))/Math.max(dt,.001);} this.yawL=s.yaw; this.bel+=(Math.max(-1,Math.min(1,bel*.16))*Math.min(1,v/2.5)-this.bel)*K(6);
    this.g.position.set(s.x,s.y,s.z); this.g.rotation.y=s.yaw; const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw),H=(x,z)=>s.tinggi&&!lp?Math.max(-.5,Math.min(.5,s.tinggi(s.x+x*cs+z*sn,s.z-x*sn+z*cs)-s.y)):0;
    const landai=s.tinggi?Math.max(-.6,Math.min(.6,(H(0,.3)-H(0,-.3))/.6)):0; this.miring+=(landai-this.miring)*K(7);
    // sasaran kedua telapak
    const kaki=[]; for(let i=0;i<2;i++){ const p=(f+i*.5)%1, sd=i?1:-1; let z,y=0,pt; if(p<duty){ const q=p/duty; z=T*(.5-q); pt=q<.16?-campur(.34,.02,R)*(1-q/.16):q>.56?Math.pow((q-.56)/.44,1.5)*campur(.72,.95,R):0; } else { const q=(p-duty)/(1-duty),e=q*q*(3-2*q); z=campur(-T/2,T/2,campur(q,e,.55)); y=Math.sin(Math.PI*Math.pow(q,.85))*campur(.055+.02*Math.min(1,v/2),.2,R); pt=q<.55?campur(campur(.72,.95,R)+R*.35,-.05,halus(0,.55,q)):campur(-.05,-campur(.34,.02,R),halus(.55,1,q)); y+=R*.12*Math.sin(Math.PI*Math.min(1,q*1.5)); }
      z*=w; y*=w; pt*=w; const x=sd*campur(.098,campur(.066,.03,R),w), dz=z+campur(sd*.018,0,w); const h=H(x,dz); this.tanah[i]+=(h-this.tanah[i])*K(p<duty?26:16); const tp=this.tanah[i];
      // telapak berputar di ujung jari (tolakan) atau di tumit (mendarat)
      const py=pt>0?MATA_KAKI*Math.cos(pt)+JARI*Math.sin(pt):MATA_KAKI*Math.cos(pt)+.05*Math.sin(-pt), pz=pt>0?JARI-JARI*Math.cos(pt)+MATA_KAKI*Math.sin(pt):MATA_KAKI*Math.sin(pt)*.5; kaki.push({x,y:py+y+tp,z:dz+pz,pt:pt-Math.atan(this.miring)*(p<duty?1:.5)*campur(.6,1,w),h:tp,tumpu:p<duty}); }
    // pinggul: naik turun, bergeser ke kaki tumpu, berputar mengikuti langkah
    const f1=f*Math.PI*2,f2=f1*2, napas=Math.sin(this.umur*1.7), geser=Math.sin(this.umur*.45)*(1-w); const rendah=Math.min(kaki[0].h,kaki[1].h),tengah=(kaki[0].h+kaki[1].h)/2; const naikTurun=-Math.cos(f2-.35-duty*6.283*.5+.9)*campur(.017,.042,R)*w; const yT=campur(rendah*.75+tengah*.25,tengah,.3)-campur(.012,campur(.052,.075,R),w)+naikTurun; this.yPg+=(yT-this.yPg)*K(22);
    this.pantul+=this.vp*dt; this.vp+=(-this.pantul*190-this.vp*17)*dt; if(this.diUdara&&s.darat!==false)this.vp-=1.3; this.diUdara=s.darat===false;
    const pg=t.pinggul,ayun=Math.sin(f1-duty*3.1416+1.57); pg.position.set((ayun*-.024*(1-R*.5))*w+geser*.014,.84+this.yPg+this.pantul+napas*.002,this.miring*.05*w-.012*w); pg.rotation.set(campur(.03,campur(.055,.17,R),w)+Math.max(-.1,this.miring*.22)*w+this.condong,Math.cos(f1+.25)*campur(.13,.17,R)*w,ayun*.05*w-this.bel*.22+geser*.018);
    if(dk>.001){ pg.position.y=campur(pg.position.y,.30+this.tanah[0]*.3,dk); pg.position.z=campur(pg.position.z,-.08,dk); pg.rotation.x=campur(pg.rotation.x,-.14,dk); }
    const am=A.ambil; if(am>.001){pg.position.y-=.2*am;pg.rotation.x+=.25*am;}
    // punggung melawan putaran pinggul, kepala tetap tenang
    const lw=-pg.rotation.y; t.perut.rotation.set(.02+napas*.008+this.condong*.4+am*.3,lw*.85,-pg.rotation.z*.55); t.dada.rotation.set(.025+Math.max(0,this.miring)*.16*w+napas*.013+am*.28+dk*.14,lw*.95,-pg.rotation.z*.55+this.bel*.06); t.dada.scale.set(1+napas*.006,1,1+napas*.012);
    this.lirik[2]-=dt; if(this.lirik[2]<0){this.lirik[2]=1.6+Math.random()*3.5;this.lirikT=[(Math.random()-.5)*(v>.5?.35:.95),(Math.random()-.55)*.22];} const lt=this.lirikT||[0,0]; this.lirik[0]+=(lt[0]-this.lirik[0])*K(3.5);this.lirik[1]+=(lt[1]-this.lirik[1])*K(3.5);
    const jx=pg.rotation.x+t.perut.rotation.x+t.dada.rotation.x,jy=pg.rotation.y+t.perut.rotation.y+t.dada.rotation.y; t.leher.rotation.set(-jx*.42,-jy*.5+this.lirik[0]*.4,0); t.kepala.rotation.set(-jx*.4-this.miring*.12+this.lirik[1]+Math.cos(f2)*.012*w-A.minum*.34,-jy*.5+this.lirik[0]*.6+this.bel*.35,-(pg.rotation.z+t.perut.rotation.z+t.dada.rotation.z)*.7);
    { const q=A.lemas; if(q>.001){t.dada.rotation.x+=.42*q;t.dada.rotation.z+=.12*q;t.leher.rotation.x+=.35*q;t.kepala.rotation.x+=.42*q;t.kepala.rotation.z+=.16*q;} }
    this.kedip-=dt; if(this.kedip<0)this.kedip=2+Math.random()*3.4; t.mata.scale.y=this.kedip<.13||A.minum>.6||A.lemas>.5?.12:1;
    // carrier berayun sedikit terlambat dari badan
    t.tas.rotation.set(Math.sin(f2-.9)*campur(.016,.045,R)*w,Math.sin(f1-.7)*.03*w,Math.sin(f1-1.3)*campur(.022,.04,R)*w+this.bel*.09); t.tas.position.y=.02+Math.cos(f2-1.1)*campur(.004,.013,R)*w;
    // kaki lewat dua ruas
    pg.updateMatrix(); for(let i=0;i<2;i++){ const q=kaki[i],S=i?'R':'L',sd=i?1:-1; MODEL.set(q.x,q.y,q.z); if(dk>.001)MODEL.lerp(BT.set(sd*.15,MATA_KAKI+this.tanah[i],.5),dk); if(lp>.001)MODEL.lerp(BT.set(sd*.09,i?.3:.17,i?.16:-.13),lp*.85); BT.copy(MODEL).sub(pg.position).applyQuaternion(BQ.copy(pg.quaternion).invert()).sub(t['paha'+S].position); const jr=PAHA+BETIS-.004,d=Math.min(jr,Math.max(.12,BT.length())); BT.setLength(d); const al=Math.acos(Math.min(1,Math.max(-1,(PAHA*PAHA+d*d-BETIS*BETIS)/(2*PAHA*d)))),lu=Math.PI-Math.acos(Math.min(1,Math.max(-1,(PAHA*PAHA+BETIS*BETIS-d*d)/(2*PAHA*BETIS)))),ph=Math.atan2(-BT.z,-BT.y); t['paha'+S].rotation.set(ph-al,0,Math.asin(Math.min(1,Math.max(-1,BT.x/d)))); t['lutut'+S].rotation.x=lu; const pt=campur(campur(q.pt,.5,lp),-.1,dk); t['kaki'+S].rotation.set(pt-(ph-al+lu)-pg.rotation.x,sd*campur(.16,.05,w)-pg.rotation.y*.6,0); t['jari'+S].rotation.x=q.tumpu&&pt>0?-pt*.85:0; }
    // lengan berayun berlawanan dengan kaki, siku sedikit terlambat
    for(let i=0;i<2;i++){ const S=i?'R':'L',sd=i?1:-1,fa=f1+(i?Math.PI:0)-duty*3.1416+.15, ay=Math.cos(fa)*w,ys=Math.cos(fa-.45)*w; let bx=ay*campur(.42,.78,R)*Math.min(1,.4+v/3)-.02+R*.05*w, sk=-(campur(.17,.34,w)+R*1.05*w)-Math.max(0,-ys)*campur(.34,.4,R), bz=sd*(campur(.13,.15,w)+R*.08+napas*.006), by=-sd*R*.25*w, tz=0;
      bx=campur(bx,-.55,dk);sk=campur(sk,-.75,dk);bz=campur(bz,sd*.1,dk); bx=campur(bx,-.5-i*.35,lp*.9);sk=campur(sk,-.9,lp*.8);bz=campur(bz,sd*.42,lp*.9);
      if(i){ const m=Math.max(A.minum,A.makan*(.82+.1*Math.sin(this.umur*9))); bx=campur(bx,-1.42,m);sk=campur(sk,-2.02,m);bz=campur(bz,-.30,m);by=campur(by,.25,m); const l=A.lambai; bx=campur(bx,-.35,l);bz=campur(bz,2.5+Math.sin(this.umur*9)*.22,l);sk=campur(sk,-.55,l);tz=Math.sin(this.umur*9-.6)*.3*l; }
      { const q=A.gaya; bx=campur(bx,i?-.25:.1,q);bz=campur(bz,i?2.35:-.62,q);sk=campur(sk,i?-.5:-1.75,q);by=campur(by,i?0:.9,q);tz*=1-q; } bx=campur(bx,-.15,A.lemas);sk=campur(sk,-.25,A.lemas);
      bx=campur(bx,-1.25-(i?.25:0),am);sk=campur(sk,-.3,am); t['bahu'+S].rotation.set(bx,by,bz); t['siku'+S].rotation.set(sk,0,0); t['tangan'+S].rotation.set(-.08-Math.max(0,ys)*.18,0,tz-sd*.05); }
    return mendarat; }
}
