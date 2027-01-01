// Gangguan di hutan: macan yang mengintai malam hari, ular di pinggir jalur, penampakan, dan kejutan satu layar.
// Di room semuanya dilihat bersama: yang paling lama di room dalam satu rombongan (jarak 45 m) memunculkan, lalu mengabarkan.
// Macan digerakkan oleh perangkat yang memunculkannya; siapa saja bisa mengusirnya, dan hantu hilang atau mengagetkan untuk semua yang dekat.
// Kabar (j:'sr'): h hantu, p hantu pergi, k kejutan, b macan bergerak, g macan hilang, u macan diusir, c kena cakar, m mata di semak, n mata hilang.
import * as THREE from 'three';
import { Rakit, rng } from './bentuk.js';
import { pendar } from './alam.js';
import { toon, matWarna, beriTepi } from './dunia.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), BOLA=new THREE.SphereGeometry(1,16,12), KAP=(r,h)=>new THREE.CapsuleGeometry(r,h,6,12), TAB=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,9), acak=(a,b)=>a+Math.random()*(b-a), pecah=v=>Math.abs(v*7%1); // pecah: undian yang hasilnya sama di semua perangkat
const LIN=(titik,n=12)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik),26,n,8), PUTAR=l=>new THREE.LatheGeometry(l.map(([r,y])=>new THREE.Vector2(r,y)),22);
// kainnya sedikit terang sendiri supaya terlihat samar di gelap
const matHantu=toon({vertexColors:true,side:THREE.DoubleSide},s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor*vec3(.1,.13,.16);');});

export const BUAS={ gede:'Macan tutul', artapela:'Macan tutul', merbabu:'Macan tutul', merapi:'Macan tutul', semeru:'Macan tutul', kerinci:'Harimau' }; // di Lombok (Rinjani) tidak ada kucing besar
function buatBuas(harimau){ const G=new THREE.Group(),b=new Rakit(),R=rng(9),w=harimau?'#c8651f':'#c4903f',p='#ead9b4',g='#1d1512',h=.62;
  b.t(KAP(.2,.72),w,0,h,0,1,1,1.12,1.57).t(BOLA,p,0,h-.13,0,.14,.1,.46).t(BOLA,w,0,h+.05,.4,.2,.22,.24).t(BOLA,w,0,h+.14,.68,.15,.14,.17).t(BOLA,p,0,h+.08,.81,.085,.065,.08).t(BOLA,'#4a2a22',0,h+.12,.885,.028,.02,.015);
  for(const s of[-1,1]){b.t(BOLA,w,s*.1,h+.28,.63,.045,.055,.025).t(BOLA,g,s*.1,h+.28,.65,.025,.03,.02).t(BOLA,'#ffe27a',s*.062,h+.18,.815,.022,.02,.014).t(BOLA,g,s*.064,h+.18,.828,.008,.016,.006);
    if(harimau)for(let i=0;i<9;i++)b.t(BOLA,g,s*.17,h+.1-(i%2)*.03,-.42+i*.1,.05,.13,.016,0,0,s*.5); else for(let i=0;i<62;i++){const a=R()*1.95-.4,z=R()*1.02-.52,k=.7+R()*.5;b.t(BOLA,g,s*Math.cos(a)*.206,h+Math.sin(a)*.224,z*.98,.009,.019*k,.024*k,0,0,s*a);}}
  b.t(LIN([V(0,h+.05,-.5),V(0,h-.05,-.78),V(0,h-.22,-.98),V(0,h-.12,-1.2)],.03),w).t(BOLA,g,0,h-.12,-1.2,.04);
  const o=new THREE.Mesh(b.jadi(),matWarna);o.castShadow=true;G.add(o); const kaki=[],kg=new Rakit().t(new THREE.CylinderGeometry(.1,.055,.3,12),w,0,-.13,0).t(new THREE.CylinderGeometry(.056,.05,.3,12),w,0,-.4,0).t(BOLA,w,0,0,0,.115,.13,.13).t(BOLA,p,0,-.545,.035,.068,.05,.095).jadi(); for(const x of[-.12,.12])for(const z of[-.38,.38]){const l=new THREE.Mesh(kg,matWarna);l.position.set(x,h-.04,z);l.castShadow=true;G.add(l);kaki.push(l);} beriTepi(G);G.userData={kaki};return G; }
function buatKunti(){ const b=new Rakit(),R=rng(4),k='#8f9894',h='#060508'; b.t(PUTAR([[.36,.06],[.31,.3],[.25,.7],[.19,1.02],[.215,1.25],[.13,1.4],[.06,1.45]]),k,0,0,0,1,1,.78,0,0,0,.72);
  for(let i=0;i<22;i++){const a=i*.29;b.t(new THREE.ConeGeometry(.06,.3+R()*.25,4),'#2c302e',Math.cos(a)*.31,.02,Math.sin(a)*.25,1,1,.4,Math.PI,-a,0);}
  for(const s of[-1,1])b.t(LIN([V(s*.2,1.3,0),V(s*.29,1.02,.04),V(s*.27,.74,.12)],.05),k).t(BOLA,'#77786c',s*.27,.66,.14,.035,.09,.03);
  b.t(BOLA,'#aab0a2',0,1.58,.03,.12,.165,.12).t(BOLA,h,0,1.66,-.035,.185,.18,.155).t(BOLA,h,0,1.15,-.12,.26,.62,.09); for(const s of[-1,1]){b.t(BOLA,h,s*.145,1.3,.06,.075,.46,.095).t(BOLA,'#010101',s*.048,1.61,.13,.036,.046,.022);} b.t(BOLA,'#160507',0,1.49,.13,.032,.062,.02);
  for(let i=0;i<9;i++){const x=(i-4)*.026;b.t(LIN([V(x*.6,1.78,.05),V(x*1.25,1.64,.15),V(x*1.7+(R()-.5)*.03,1.2+R()*.12,.17+R()*.02)],.006),h);} return b.jadi(); }
function buatPocong(){ const b=new Rakit(),k='#8d8877'; b.t(PUTAR([[.1,.02],[.17,.08],[.12,.17],[.2,.4],[.25,.85],[.27,1.15],[.2,1.36],[.17,1.44],[.19,1.6],[.13,1.74],[.045,1.8],[.12,1.96],[.05,1.93]]),k,0,0,0,1,1,.8,0,0,0,.6);
  for(const [y,r] of[[.17,.128],[.75,.245],[1.42,.18],[1.8,.055]])b.t(new THREE.TorusGeometry(r,.014,6,20),'#4b4433',0,y,0,1,.8,1,1.57); b.t(BOLA,'#1c1714',0,1.58,.1,.115,.15,.075); for(const s of[-1,1])b.t(BOLA,'#d8d2ad',s*.042,1.61,.168,.013,.015,.01); b.t(BOLA,'#040303',0,1.52,.152,.03,.024,.014); return b.jadi(); }
function buatUlar(w,p){ const t=[];for(let i=0;i<=34;i++){const a=i*.52,r=.3-i*.0052;t.push(V(Math.cos(a)*r,.045+i*.0045,Math.sin(a)*r));}t.push(V(.02,.3,.06),V(0,.36,.17)); const b=new Rakit().t(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t),190,.042,8),w).t(BOLA,w,0,.37,.23,.055,.036,.085); for(let i=2;i<34;i++){b.t(BOLA,p,t[i].x,t[i].y+.032,t[i].z,.03,.014,.03);} for(const s of[-1,1])b.t(BOLA,'#f2d23c',s*.036,.385,.265,.012); return b.t(TAB(.003,.003,.07),'#c22a1f',0,.355,.335,1,1,1,1.57).jadi(); }

// wajah satu layar, dilukis sekali lalu disimpan
function lukisWajah(){ const W=1280,H=900,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),R=rng(13),cx=W/2,cy=430; x.fillStyle='#020203';x.fillRect(0,0,W,H);
  const oval=(X,Y,a,b,f,r=0)=>{x.beginPath();x.ellipse(X,Y,a,b,r,0,7);x.fillStyle=f;x.fill();}, rad=(X,Y,r,...s)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);s.forEach(([t,w])=>g.addColorStop(t,w));return g;};
  for(let i=0;i<260;i++){const s=i%2?1:-1,u=R();x.strokeStyle=`rgba(${14+R()*16|0},${14+R()*14|0},${18+R()*16|0},.9)`;x.lineWidth=2+R()*5;x.beginPath();x.moveTo(cx+s*R()*130,40+R()*70);x.bezierCurveTo(cx+s*(230+u*110),90+R()*80,cx+s*(250+u*170),430,cx+s*(210+u*260),H+40);x.stroke();}
  x.save();x.beginPath();x.moveTo(cx,95);x.bezierCurveTo(cx+235,95,cx+262,330,cx+222,500);x.bezierCurveTo(cx+190,690,cx+110,835,cx,842);x.bezierCurveTo(cx-110,835,cx-190,690,cx-222,500);x.bezierCurveTo(cx-262,330,cx-235,95,cx,95);x.closePath();x.fillStyle=rad(cx,330,470,[0,'#dfe2d2'],[.42,'#b4bbab'],[.72,'#67716a'],[1,'#1a2020']);x.fill();x.clip();
  for(let i=0;i<900;i++){x.fillStyle=R()<.5?`rgba(60,70,62,${R()*.11})`:`rgba(240,240,220,${R()*.09})`;const a=8+R()*46;x.beginPath();x.ellipse(cx+(R()-.5)*520,90+R()*770,a,a*(.3+R()*.7),R()*3,0,7);x.fill();}
  const urat=(X,Y,a,l,w)=>{x.lineWidth=w;x.beginPath();x.moveTo(X,Y);for(let i=0;i<l;i++){a+=(R()-.5)*.9;X+=Math.cos(a)*13;Y+=Math.sin(a)*13;x.lineTo(X,Y);if(w>1&&R()<.22){x.stroke();urat(X,Y,a+(R()-.5)*1.8,l*.5|0,w*.6);x.lineWidth=w;x.beginPath();x.moveTo(X,Y);}}x.stroke();}; x.strokeStyle='rgba(40,34,58,.5)';for(let i=0;i<26;i++)urat(cx+(R()-.5)*400,170+R()*520,R()*6.3,12,2.4);
  for(const s of[-1,1]){oval(cx+s*150,560,70,150,rad(cx+s*150,560,150,[0,'rgba(16,20,20,.75)'],[1,'rgba(16,20,20,0)']));const X=cx+s*103,Y=362;x.save();x.translate(X,Y);x.rotate(s*.16);x.scale(1,1.12);oval(0,0,128,118,rad(0,0,128,[0,'#000'],[.56,'#050304'],[.78,'rgba(34,12,14,.85)'],[1,'rgba(30,20,20,0)']));x.restore();
    oval(X,Y+4,43,45,rad(X-6,Y-6,52,[0,'#f1efe0'],[.6,'#c9c3a8'],[1,'#5e3a34']));x.strokeStyle='rgba(150,16,16,.7)';for(let i=0;i<13;i++){const a=i*.48;x.lineWidth=1.3;x.beginPath();x.moveTo(X+Math.cos(a)*43,Y+4+Math.sin(a)*44);x.lineTo(X+Math.cos(a+.2)*(19+R()*10),Y+4+Math.sin(a+.2)*(19+R()*10));x.stroke();} oval(X-s*3,Y+5,9,9,'#000');oval(X-s*3-3,Y+1,2.6,2.6,'#fff');
    for(let i=0;i<6;i++){x.strokeStyle=`rgba(8,3,4,${.55+R()*.4})`;x.lineWidth=3+R()*8;x.beginPath();x.moveTo(X+(i-2.5)*15,Y+42);x.bezierCurveTo(X+(i-2.5)*17,Y+130,X+(i-2.5)*14+(R()-.5)*30,Y+190,X+(i-2.5)*15,Y+190+R()*230);x.stroke();}}
  oval(cx-16,506,11,20,'#0b0707',.2);oval(cx+16,506,11,20,'#0b0707',-.2);
  oval(cx,672,150,176,rad(cx,672,176,[0,'#000'],[.66,'#1c0606'],[.84,'rgba(52,14,14,.8)'],[1,'rgba(40,20,20,0)']));oval(cx,674,104,146,'#020001'); x.fillStyle='#cfc6a2';for(let i=0;i<11;i++){const u=(i-5)/5.6,X=cx+u*96,b=Math.sqrt(1-u*u)*140,l=26+R()*30;for(const s of[-1,1]){x.fillStyle=`rgb(${165+R()*50|0},${152+R()*45|0},${108+R()*36|0})`;x.beginPath();x.moveTo(X-9,674-s*b);x.lineTo(X+9,674-s*b);x.lineTo(X+(R()-.5)*8,674-s*(b-l));x.fill();}}
  x.strokeStyle='rgba(12,8,10,.75)';for(let i=0;i<34;i++){const a=i*.185;x.lineWidth=1.5+R()*2.5;x.beginPath();x.moveTo(cx+Math.cos(a)*112,674+Math.sin(a)*152);x.lineTo(cx+Math.cos(a)*(140+R()*34),674+Math.sin(a)*(178+R()*26));x.stroke();} x.restore();
  for(let i=0;i<150;i++){const s=i%2?1:-1,u=R(),dalam=R()<.16;x.strokeStyle=`rgba(${R()*18|0},${R()*17|0},${6+R()*18|0},${.75+R()*.25})`;x.lineWidth=1+R()*(dalam?3:6);x.beginPath();x.moveTo(cx+s*R()*60,66+R()*40);x.bezierCurveTo(cx+s*(dalam?40+u*90:170+u*60),120+R()*50,cx+s*(dalam?60+u*110:205+u*60),430,cx+s*(dalam?30+u*150:165+u*130),dalam?560+R()*330:H+20);x.stroke();}
  x.fillStyle=rad(cx,cy,820,[0,'rgba(0,0,0,0)'],[.42,'rgba(0,0,0,.05)'],[.8,'rgba(0,0,0,.9)'],[1,'#000']);x.fillRect(0,0,W,H); const d=x.getImageData(0,0,W,H),q=d.data;for(let i=0;i<q.length;i+=4){const n=(R()-.5)*26;q[i]=q[i]*.95+n;q[i+1]=q[i+1]*.99+n;q[i+2]=q[i+2]*.97+n+3;}x.putImageData(d,0,0);return c; }

export class Seram{
  // saat: { pesan, lukai, kejut, suara, usir, kirim, urutan(id), jarak(id), nama(id), benih() }
  constructor(adegan,wadah,saat){ Object.assign(this,{wadah,saat,g:new THREE.Group(),ular:[],hantu:null,buas:null,tH:12,tB:60,tKejut:0,tS:5,tJ:0,tPaksa:90,kedip:1,tKedip:0,tSepi:0,kel:0,tLalu:-1e9,tCakar:-1e9}); adegan.add(this.g); this.mata=pendar([{x:0,y:-99,z:0,r:.16,a:1,w:[1.9,2.1,.5]},{x:0,y:-99,z:0,r:.16,a:1,w:[1.9,2.1,.5]}]);this.mata.visible=false;this.g.add(this.mata); this.intip=pendar([{x:0,y:-99,z:0,r:.1,a:1,w:[3,.7,.25]},{x:0,y:-99,z:0,r:.1,a:1,w:[3,.7,.25]}]);this.intip.visible=false;this.g.add(this.intip);this.tI=15; }
  bersih(){ this.intip.visible=false;this.pergi();this.buasPergi();for(const u of this.ular){u.o.removeFromParent();u.o.geometry.dispose();}this.ular=[];this.modelB?.removeFromParent();this.modelB?.traverse(o=>o.geometry?.dispose());this.modelB=null;this.tH=acak(8,16);this.tB=acak(45,80);this.tKejut=0;this.tPaksa=acak(70,110);this.kedip=1;this.tKedip=0; }
  kabari(a,d){ this.saat.kirim({j:'sr',a,...d}); }
  // dipanggil saat pemain sedang tidak bisa diganggu (pingsan, tidur, berfoto)
  lenyap(){ if(this.hantu)this.pergi();if(this.buas)this.buasPergi(); }
  isi(D){ this.bersih();this.D=D;this.isiUlar(this.saat.benih()); }
  // ular melingkar di tepi jalur, tidak pernah tepat di tengah. Tempatnya dari kode room, jadi sama untuk semua anggota
  isiUlar(benih){ for(const u of this.ular){u.o.removeFromParent();u.o.geometry.dispose();}this.ular=[];this.benih=benih;const D=this.D,J=D.jalan[0],R=rng([...String(benih)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)),acak=(a,b)=>a+R()*(b-a);for(let n=0,c=0;n<5&&c<60;c++){const i=J.length*acak(.09,.72)|0,p=J[i],q=J[i+1],l=Math.hypot(q.x-p.x,q.z-p.z)||1,s=(R()<.5?-1:1)*acak(1.75,2.5),x=p.x+(q.z-p.z)/l*s,z=p.z-(q.x-p.x)/l*s;if(D.basah(x,z)||D.normal(x,z).y<.8||D.jd(x,z)<1.3||this.ular.some(u=>Math.hypot(u.x-x,u.z-z)<45)||D.pos.some(o=>Math.hypot(o.x-x,o.z-z)<12))continue; const o=new THREE.Mesh(buatUlar(...[['#3f5a2c','#c9b64a'],['#4a3626','#b98a4a'],['#23242a','#d9c23a']][n%3]),matWarna);o.castShadow=true;o.scale.setScalar(1.25);o.position.set(x,D.tinggi(x,z),z);this.g.add(o);this.ular.push({o,x,z,jeda:0});n++;} }
  tempat(k,r0,r1,sudut){ const {P,yaw,hias}=k,D=this.D;let b=null,bn=1e9;for(let i=0;i<26;i++){const a=yaw+Math.PI+sudut+acak(-.5,.5),r=acak(r0,r1),x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;if(Math.abs(x)>850||Math.abs(z)>850||D.basah(x,z)||D.normal(x,z).y<.72)continue;let n=(hias?.pohon(x,z,.7)||0)*5+Math.abs(D.tinggi(x,z)-P.y)*.5;for(let u=.15;u<.95;u+=.1)n+=(hias?.pohon(P.x+(x-P.x)*u,P.z+(z-P.z)*u,.25)||0)*2;if(n<bn){bn=n;b={x,z};}}return b; }
  // k: { P, yaw, malam, senter, api, teman, hias, lari, buas }
  maju(dt,k){ const {P,yaw,D=this.D}=k;if(!this.D)return;const arah=o=>{const dx=o.x-P.x,dz=o.z-P.z,d=Math.hypot(dx,dz)||1;return {d,c:(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/d};};
    this.tSepi+=dt;if(k.kel!==this.kel){this.kel=k.kel;this.tSepi=0;this.tH=Math.max(this.tH,acak(8,20));this.tB=Math.max(this.tB,acak(35,80));this.tPaksa=Math.max(this.tPaksa,30);}
    // hanya satu orang per rombongan yang memunculkan; kalau ia lama diam, yang berikutnya menggantikan
    this.boleh=!k.santai&&(!k.kel||this.tSepi>80+k.kel*15); this.tKejut-=dt; const malam=k.malam>.3&&k.api<.2;
    // senter meredup dua kali saat ada yang datang
    if(this.tKedip>0){this.tKedip-=dt;const t=this.tKedip;this.kedip=t>1.1&&t<1.5||t>.2&&t<.7?.12:1;}else this.kedip=1;
    if(malam){ if((this.tS-=dt)<0){this.tS=acak(7,17);const l=['hantuBurung','kedasih','lolong','hantuBurung','bisik','ranting','langkahLain','lolong','tawa','tangis'].filter(n=>n!==this.sAkhir),n=l[Math.random()*l.length|0];this.sAkhir=n;this.saat.suara[n]();} if(this.hantu||this.buas){if((this.tJ-=dt)<0){this.tJ=this.buas?.s==='terkam'?.5:.85;this.saat.suara.jantung();}}
      // paling lama sekian detik di kegelapan, pasti ada satu
      if((this.tPaksa-=dt)<0&&!this.buas&&this.boleh){this.pergi();this.kejutSemua();} }
    for(const u of this.ular){ u.jeda-=dt;const d=Math.hypot(u.x-P.x,u.z-P.z);u.o.visible=d<70;if(d>6)continue;{const q=this.dekat(k,u);u.o.rotation.y=Math.atan2(q.x-u.x,q.z-u.z);}if(k.santai)continue;if(!u.tahu){u.tahu=1;this.saat.suara.desis();this.saat.pesan('Ada ular di pinggir jalur. Jaga jarak.','g');}if(d<1.05&&u.jeda<=0){u.jeda=12;this.saat.suara.desis();this.saat.lukai(10,'Dipatuk ular');} }
    this.majuIntip(dt,k,arah,malam);this.majuBuas(dt,k,arah);this.majuHantu(dt,k,arah); }
  // jangkrik mendadak diam kalau ada yang mendekat
  get sunyi(){ return !!(this.hantu||this.buas&&this.buas.s!=='kabur'); }
  // sepasang mata di semak: tidak menyerang, hilang begitu disorot atau didekati
  majuIntip(dt,k,arah,malam){ const o=this.intip;if(!o.visible){if(malam&&!this.sunyi&&(this.tI-=dt)<0&&this.boleh){this.tI=acak(16,38);const t=this.tempat(k,11,19,(Math.random()<.5?-1:1)*acak(.25,.75));if(t){this.mt={...t,t:acak(5,9),k:acak(1,2.5)};o.visible=true;this.kabari('m',{x:t.x,z:t.z,q:Math.round(this.mt.t)});}}return;} const m=this.mt,{d,c}=arah(m);m.t-=dt;m.k-=dt;if(m.k<-.14)m.k=acak(1.2,3);if(!malam||m.t<0||d<6||k.senter&&c>.92){if(malam&&m.t>=0)this.kabari('n');o.visible=false;return;} const e=o.geometry.attributes.a,y=m.k<0?-99:this.D.tinggi(m.x,m.z)+.55,sx=(k.P.z-m.z)/d*.1,sz=-(k.P.x-m.x)/d*.1;e.setXYZW(0,m.x+sx,y,m.z+sz,.13);e.setXYZW(1,m.x-sx,y,m.z-sz,.13);e.needsUpdate=true; }
  dekat(k,o){ let b=k.P,n=1e9;for(const q of k.L){const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<n){n=d;b=q;}}return b; }
  /* ---------- macan ---------- */
  panggilBuas(k){ const t=this.tempat(k,20,26,(Math.random()<.5?-1:1)*acak(1.1,2.2));if(!t)return false;this.pasangBuas(k,t);this.buas.tK=0;return true; }
  // id: perangkat yang menggerakkan; kosong berarti perangkat ini
  pasangBuas(k,t,id){ this.modelB??=buatBuas(k.buas==='Harimau');this.g.add(this.modelB);this.modelB.visible=true;this.modelB.scale.setScalar(k.buas==='Harimau'?1.45:1.12);this.buas={x:t.x,z:t.z,ax:t.x,az:t.z,id,n:k.buas,s:'intai',t:acak(9,14),hadap:0,a:0,f:0,sepi:0};this.saat.suara.geram();this.saat.pesan(`${k.buas} mengintai. ${k.sentuh?'Nyalakan senter':'Nyalakan senter (F)'} dan hadapi, jangan lari.`,'g'); }
  buasPergi(){ if(this.buas&&!this.buas.id)this.kabari('g');this.buas=null;if(this.modelB)this.modelB.visible=false;this.mata.visible=false; }
  // diusir dari perangkat ini: berlaku di layar semua orang
  usirBuas(P){ const b=this.buas;if(!b||b.s==='kabur')return;this.kaburkan(P);this.saat.suara.geram(.7);this.saat.usir(b.n);this.kabari('u'); }
  kaburkan(P){ const b=this.buas;b.s='kabur';b.t=6;b.a=Math.atan2(b.x-P.x,b.z-P.z); }
  majuBuas(dt,k,arah){ let b=this.buas; if(!b){ if(k.malam>.3&&k.buas&&k.api<.2&&!this.hantu&&(this.tB-=dt)<0&&this.boleh){this.tB=acak(150,260);if(k.teman<3&&this.D.jd(k.P.x,k.P.z)<60)this.panggilBuas(k);}return; }
    const {P}=k,D=this.D,{d,c}=arah(b);let v=0;b.t-=dt;
    if(b.s!=='kabur'&&!k.santai){ const sorot=k.senter&&c>.88&&d<28,tatap=c>.86&&!k.lari&&d<40;b.hadap=Math.max(0,b.hadap+(sorot?dt:tatap?dt*.42:-dt*.6)); if(b.hadap>1.1||k.api>.2&&d<30||!b.id&&k.teman>=3)this.usirBuas(P); }
    if(b.id){ if((b.sepi+=dt)>3.5||d>90)return this.buasPergi(); const q=1-Math.exp(-dt*7),x0=b.x,z0=b.z;if(b.s==='kabur'){b.ax+=Math.sin(b.a)*7*dt;b.az+=Math.cos(b.a)*7*dt;}b.x+=(b.ax-b.x)*q;b.z+=(b.az-b.z)*q;return this.gambarBuas(dt,Math.min(7,Math.hypot(b.x-x0,b.z-z0)/Math.max(dt,.001))); }
    // yang diincar: pemain terdekat yang tidak sedang membuka menu
    let T=null,dT=1e9;for(const q of k.L){if(q.santai)continue;const e=Math.hypot(q.x-b.x,q.z-b.z);if(e<dT){dT=e;T=q;}} const ke=T?Math.atan2(T.x-b.x,T.z-b.z):b.a;
    if(b.s==='kabur'){ v=7;if(b.t<0||Math.min(d,dT)>60)return this.buasPergi(); }
    else if(!T)b.t=Math.max(b.t,1);
    else if(b.s==='intai'){ b.a=ke;if(dT>17)v=1.5;else if(dT<13)v=-1;if(b.t<0||T.lari&&dT<24&&b.t<9){b.s='terkam';b.t=9;b.tK=0;this.saat.suara.geram(1.3);this.saat.pesan(b.n+' menerkam!','g');} }
    else { b.a=ke;v=6.5;if(dT<1.35){if(T.aku)this.cakar(b.n);else this.kabari('c',{ke:T.id});b.s='kabur';b.t=6;b.a=ke+2.6;b.tK=0;}else if(b.t<0){b.s='kabur';b.t=6;b.a=ke+Math.PI;} }
    if(Math.min(d,dT)>80)return this.buasPergi();
    if(k.L.length>1&&(b.tK-=dt)<=0){b.tK=.25;this.kabari('b',{x:+b.x.toFixed(1),z:+b.z.toFixed(1),r:+Math.atan2(Math.sin(b.a),Math.cos(b.a)).toFixed(2),q:b.s==='intai'?0:b.s==='terkam'?1:2});}
    const p={x:b.x+Math.sin(b.a)*v*dt,z:b.z+Math.cos(b.a)*v*dt};if(D.basah(p.x,p.z))b.a+=1.5;else{D.tabrak(p,.35);b.x=p.x;b.z=p.z;} this.gambarBuas(dt,v); }
  cakar(n){ this.tCakar=performance.now();this.saat.lukai(20,'Diterkam '+n.toLowerCase());this.saat.cakar(); }
  gambarBuas(dt,v){ const b=this.buas,D=this.D,G=this.modelB,y=D.tinggi(b.x,b.z),q=b.a-G.rotation.y;G.position.set(b.x,y,b.z);G.rotation.y+=Math.atan2(Math.sin(q),Math.cos(q))*Math.min(1,dt*9);b.f+=v*dt*2.6;const w=Math.min(.75,Math.abs(v)*.13);G.userData.kaki.forEach((l,i)=>l.rotation.x=Math.sin(b.f+(i===0||i===3?0:Math.PI))*w);
    const e=this.mata.geometry.attributes.a,s=G.scale.x,r=G.rotation.y,sx=Math.sin(r),cx=Math.cos(r);[-.07,.07].forEach((o,i)=>e.setXYZW(i,b.x+(sx*.86+cx*o)*s,y+.8*s,b.z+(cx*.86-sx*o)*s,.13));e.needsUpdate=true;this.mata.visible=b.s!=='kabur'; }
  /* ---------- penampakan ---------- */
  panggil(k,belakang=Math.random()<.42){ let t=belakang?this.tempat(k,4.5,6,Math.PI):null; // di belakang hanya kalau tidak ada teman yang sedang melihat ke sana
    if(t&&k.L.some(q=>{const x=t.x-q.x,z=t.z-q.z,d=Math.hypot(x,z)||1;return !q.aku&&d<35&&(x*q.hx+z*q.hz)/d>.25;}))t=null; belakang=!!t; t??=this.tempat(k,15,27,acak(-.45,.45)); if(!t)return false; t={x:+t.x.toFixed(2),z:+t.z.toFixed(2)};
    const j=Math.random()<.6?'kunti':'pocong';this.tampil(k,t,j,belakang);this.kabari('h',{...t,q:(j==='pocong'?1:0)+(belakang?2:0)});return true; }
  tampil(k,t,j,belakang,id){ this.model??={};this.pergi();const o=this.model[j]??=new THREE.Mesh(j==='kunti'?buatKunti():buatPocong(),matHantu);o.position.set(t.x,this.D.tinggi(t.x,t.z)+(j==='kunti'?.22:0),t.z);{const q=this.dekat(k,t);o.rotation.y=Math.atan2(q.x-t.x,q.z-t.z);}o.scale.setScalar(1.12);this.g.add(o);this.hantu={x:t.x,z:t.z,o,j,id,t:belakang?13:16,belakang,lihat:0,y:o.position.y};this.tKedip=1.7;if(belakang||pecah(t.x)>.4){const s=-Math.sin(Math.atan2(t.x-k.P.x,t.z-k.P.z)-k.yaw);this.saat.suara[j==='kunti'?pecah(t.z)<.75?'tawa':'tangis':'bisik'](s);}if(!this.wajah)setTimeout(()=>this.wajah??=lukisWajah(),900); }
  pergi(){ this.hantu?.o.removeFromParent();this.hantu=null; }
  hilang(){ this.pergi();this.kabari('p'); }
  majuHantu(dt,k,arah){ const h=this.hantu;
    if(!h){ if(k.malam>.3&&k.api<.2&&!this.buas&&(this.tH-=dt)<0&&this.boleh){this.tH=acak(28,60);this.panggil(k);}return; }
    const {d,c}=arah(h);h.t-=dt;h.o.position.y=h.y+(h.j==='kunti'?Math.sin(h.t*1.7)*.05:0);if(!h.belakang||h.lihat){const q=this.dekat(k,h);h.o.rotation.y=Math.atan2(q.x-h.x,q.z-h.z);}
    if(h.t<0)return this.pergi();if(k.santai||d>45)return; if(c>.8)h.lihat+=dt; const siap=this.tKejut<=0;
    if(h.belakang){ if(h.lihat>.22&&d<16){this.hilang();if(siap)this.kejutSemua();else this.saat.suara.bisik();}else if(d>16&&!h.id)this.hilang(); return; }
    if(d<8.5){this.hilang();if(siap&&Math.random()<.85)this.kejutSemua();else this.saat.suara.bisik();} else if(k.senter&&c>.93&&h.lihat>1.6||k.api>.2&&d<30||h.lihat>7)this.hilang(); }
  // kabar dari teman. k: keadaan pemain ini
  terima(d,k){ if(!this.D)return; const P=k.P,j=Math.hypot(d.x-P.x,d.z-P.z),b=this.buas,u=this.saat.urutan(d.id),kalah=o=>o&&(o.id?this.saat.urutan(o.id):this.saat.urutan())<u; if('hkbm'.includes(d.a)&&(this.saat.jarak(d.id)<60||j<60))this.tSepi=0;
    if(d.a==='h'){ if(j<90&&!kalah(this.hantu)) this.tampil(k,d,d.q&1?'pocong':'kunti',!!(d.q&2),d.id); }
    else if(d.a==='p'){ const h=this.hantu;if(h&&(this.saat.jarak(d.id)<90))this.pergi(); }
    else if(d.a==='k'){ if(this.saat.jarak(d.id)<45&&!k.santai&&k.api<=.2&&performance.now()-this.tLalu>2e4){this.pergi();this.kejut();} }
    else if(d.a==='b'){ if(!b||b.id!==d.id){if(!k.buas||j>75||d.q===2||kalah(b))return;if(b)this.buasPergi();this.pasangBuas(k,d,d.id);} const o=this.buas;o.sepi=0;o.ax=d.x;o.az=d.z;o.a=d.r;if(o.s!=='kabur'){if(d.q===1&&o.s==='intai'){this.saat.suara.geram(1.3);this.saat.pesan(o.n+' menerkam!','g');}o.s=['intai','terkam','kabur'][d.q]||'intai';} }
    else if(d.a==='g'){ if(b?.id===d.id)this.buasPergi(); }
    else if(d.a==='u'){ if(b&&b.s!=='kabur'&&this.saat.jarak(d.id)<90){this.kaburkan(this.saat.tempat(d.id)||P);b.tK=0;this.saat.suara.geram(.6);this.saat.pesan(this.saat.nama(d.id)+' mengusir '+b.n.toLowerCase(),'b');} }
    else if(d.a==='c'){ if(b?.id===d.id&&Math.hypot(b.x-P.x,b.z-P.z)<14&&!k.santai&&performance.now()-this.tCakar>6e3)this.cakar(b.n); }
    else if(d.a==='m'){ if(j<60&&!this.intip.visible){this.mt={x:d.x,z:d.z,t:Math.min(9,d.q),k:acak(1,2.5)};this.intip.visible=true;} }
    else if(d.a==='n'){ if(this.saat.jarak(d.id)<60)this.intip.visible=false; } }
  kejutSemua(){ this.kabari('k');this.kejut(); }
  // kejutan satu layar: satu gambar yang membesar lalu hilang, tidak berkedip-kedip
  kejut(){ this.tLalu=performance.now();this.tKejut=acak(60,100);this.tPaksa=acak(95,150);this.wajah??=lukisWajah();const w=this.wadah;w.replaceChildren(this.wajah);w.hidden=false;const tenang=matchMedia('(prefers-reduced-motion:reduce)').matches; this.wajah.animate(tenang?[{transform:'scale(1.05)'},{transform:'scale(1.05)'}]:[{transform:'scale(.82)',offset:0},{transform:'scale(1.12)',offset:.13},{transform:'scale(1.16) translate(-8px,5px)',offset:.3},{transform:'scale(1.2) translate(9px,-6px)',offset:.45},{transform:'scale(1.25) translate(-7px,-4px)',offset:.6},{transform:'scale(1.32) translate(5px,6px)',offset:.8},{transform:'scale(1.42)'}],{duration:1150,easing:'ease-out',fill:'forwards'}); const a=w.animate([{opacity:1},{opacity:1,offset:.78},{opacity:0}],{duration:1250,fill:'forwards'});a.onfinish=()=>{w.hidden=true;a.cancel();}; this.saat.suara.teriak();this.saat.kejut(); }
}
