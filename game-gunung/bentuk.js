// Bentuk 3D: pohon, tumbuhan, batu, bangunan, pendaki, hewan. Semuanya dibuat dari kode, tanpa file gambar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function rng(seed){ let a=seed|0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; }
const V=(x,y,z)=>new THREE.Vector3(x,y,z), C=c=>new THREE.Color(c);

/* ---------- tekstur daun ---------- */
function kanvasTex(w,h,gambar){
  const c=document.createElement('canvas'); c.width=w;c.height=h; const x=c.getContext('2d',{willReadFrequently:true}); gambar(x,w,h);
  const d=x.getImageData(0,0,w,h).data, o=new Uint8Array(w*h*4); let r=0,g=0,b=0,n=0;
  for(let i=0;i<d.length;i+=4) if(d[i+3]>200){r+=d[i];g+=d[i+1];b+=d[i+2];n++;} r/=n||1;g/=n||1;b/=n||1;
  for(let y=0;y<h;y++)for(let i=0;i<w;i++){const s=(y*w+i)*4,t=((h-1-y)*w+i)*4,a=d[s+3]; o[t]=a<40?r:d[s];o[t+1]=a<40?g:d[s+1];o[t+2]=a<40?b:d[s+2];o[t+3]=a;}
  const t=new THREE.DataTexture(o,w,h); t.colorSpace=THREE.SRGBColorSpace; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.anisotropy=4; t.needsUpdate=true; return t;
}
const hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;
function daun(x,px,py,a,len,w,h,s,l){ x.save();x.translate(px,py);x.rotate(a); const g=x.createLinearGradient(0,-w,0,w); g.addColorStop(0,hsl(h,s,l+7));g.addColorStop(.5,hsl(h,s,l));g.addColorStop(1,hsl(h,s,l-8)); x.fillStyle=g;
  x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.4,-w,len,0);x.quadraticCurveTo(len*.4,w,0,0);x.fill(); x.strokeStyle=hsl(h,s*.7,l+13);x.lineWidth=Math.max(.6,w*.08);x.beginPath();x.moveTo(0,0);x.lineTo(len*.9,0);x.stroke(); x.restore(); }
export function teksturDaun(S=512){
  const kj=(w,h,f)=>{const s=S/512;return kanvasTex(w*s,h*s,(x,W,H)=>{x.scale(s,s);f(x,w,h);});};
  const R=rng(5);
  const rumpun=(h,s,l,len,w,n,vh)=>kj(512,512,(x)=>{ for(let k=0;k<n;k++){ const t=k/n, a=R()*6.283, r=Math.sqrt(R())*190*(1-t*.25), px=256+Math.cos(a)*r, py=256+Math.sin(a)*r; daun(x,px,py,a+(R()-.5)*1.8,len*(.7+R()*.6),w*(.8+R()*.4),h+(R()-.5)*vh,s+(R()-.5)*14,l*(.45+t*.7)); } });
  const jarum=kj(512,512,x=>{ x.lineCap='round'; for(let b=0;b<46;b++){ const t=b/46, sd=R()<.5?-1:1, y0=40+R()*170, px=256+sd*R()*70, L=(90+R()*150), ax=px+sd*L*(.35+R()*.7), ay=y0+L*.95; x.strokeStyle='#4b3b28';x.lineWidth=2;x.beginPath();x.moveTo(px,y0);x.quadraticCurveTo(px+sd*30,y0+10,ax,ay);x.stroke(); for(let k=0;k<34;k++){ const q=k/34,mx=(1-q)*(1-q)*px+2*q*(1-q)*(px+sd*30)+q*q*ax,my=(1-q)*(1-q)*y0+2*q*(1-q)*(y0+10)+q*q*ay,l=15+t*15+R()*13,n=22+R()*34; x.strokeStyle=hsl(84+R()*24,28+R()*14,l);x.lineWidth=1.7+R()*1.1;x.beginPath();x.moveTo(mx,my);x.lineTo(Math.min(505,Math.max(7,mx+(R()-.5)*n*1.3)),Math.min(500,my+n*(.4+R()*.7)));x.stroke(); } } });
  const pelepah=kj(256,1024,x=>{ x.strokeStyle='#5d5a2a';x.lineWidth=7;x.beginPath();x.moveTo(128,1024);x.lineTo(128,20);x.stroke(); for(let i=0;i<58;i++){ const t=i/58,y=1000-t*970,w=118*Math.sin(Math.min(1,t*1.15+.12)*Math.PI*.96)+6; for(const sd of[-1,1]){ const n=10; for(let k=0;k<n;k++){const q=k/n; daun(x,128+sd*w*q,y-q*22,sd>0?-1.0+(k%2)*1.5:Math.PI+1.0-(k%2)*1.5,15*(1-q*.4),4.500,92+R()*14,46,24+t*9+R()*7);} x.strokeStyle='#5f7a33';x.lineWidth=2;x.beginPath();x.moveTo(128,y);x.lineTo(128+sd*w,y-22);x.stroke(); } } });
  const kulit=kj(256,512,(x,w,h)=>{ x.fillStyle='#584a3c';x.fillRect(0,0,w,h); for(let i=0;i<1500;i++){const l=14+R()*30;x.fillStyle=`hsla(${28+R()*20} ${12+R()*14}% ${l}% / .5)`;x.fillRect(R()*w,R()*h,2+R()*6,14+R()*60);} for(let i=0;i<420;i++){x.fillStyle=`hsla(${75+R()*30} 34% ${20+R()*18}% / .35)`;x.beginPath();x.arc(R()*w,R()*h,2+R()*9,0,7);x.fill();} });
  kulit.wrapS=kulit.wrapT=THREE.RepeatWrapping;
  const kw=kulit.image.width,kh=kulit.image.height,kd=kulit.image.data,nd=new Uint8Array(kw*kh*4),lt=(x,y)=>{const i=(((y+kh)%kh)*kw+(x+kw)%kw)*4;return(kd[i]+kd[i+1]+kd[i+2])/3;}; for(let y=0;y<kh;y++)for(let x=0;x<kw;x++){const i=(y*kw+x)*4,a=(lt(x-1,y)-lt(x+1,y))*2.2,b=(lt(x,y-1)-lt(x,y+1))*2.2,l=Math.hypot(a,b,100);nd[i]=128+a/l*127;nd[i+1]=128+b/l*127;nd[i+2]=128+100/l*127;nd[i+3]=255;}
  const kulitN=new THREE.DataTexture(nd,kw,kh);kulitN.wrapS=kulitN.wrapT=THREE.RepeatWrapping;kulitN.generateMipmaps=true;kulitN.minFilter=THREE.LinearMipmapLinearFilter;kulitN.magFilter=THREE.LinearFilter;kulitN.anisotropy=4;kulitN.needsUpdate=true;
  return { rimba:rumpun(94,42,30,62,15,330,26), cantigi:rumpun(80,40,33,34,11,520,62), jarum, pelepah, kulit, kulitN };
}
/* ---------- pohon ---------- */
function tabung(titik,jari,seg=7){ // pipa mengikuti titik
  const P=[],N=[],U=[],I=[]; let v=0;
  titik.forEach((p,i)=>{ const t=(titik[i+1]||p).clone().sub(titik[i-1]||p).normalize(), a=V(1,0,.01).cross(t).normalize(), b=t.clone().cross(a); if(i)v+=p.distanceTo(titik[i-1]);
    for(let k=0;k<=seg;k++){ const q=k/seg*6.283, n=a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b,Math.sin(q)); P.push(p.x+n.x*jari[i],p.y+n.y*jari[i],p.z+n.z*jari[i]);N.push(n.x,n.y,n.z);U.push(k/seg*Math.max(1,Math.round(jari[0]*5)),v*.28);
      if(i&&k){const c=i*(seg+1)+k,d=c-seg-1; I.push(d-1,d,c-1,d,c,c-1);} } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g; }
function kartu(list,pusat,lebar){ // lembaran daun, normal membulat supaya teduhnya halus
  const P=[],N=[],U=[],I=[]; const m=new THREE.Matrix4(),e=new THREE.Euler();
  for(const [p,s,rx,ry,rz,ay] of list){ m.makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')); const b=P.length/3; for(const [u,w] of [[0,0],[1,0],[1,1],[0,1]]){ const q=V((u-.5)*s,(w-(ay??.5))*s,0).applyMatrix4(m).add(p); P.push(q.x,q.y,q.z); const n=q.clone().sub(pusat); n.y=n.y*.8+lebar*.35; n.normalize(); N.push(n.x,n.y,n.z);U.push(u,w);} I.push(b,b+1,b+2,b,b+2,b+3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g; }
function pelepahGeo(n,pj,lb,naik,R,y0){ const P=[],N=[],U=[],I=[]; const S=6;
  for(let f=0;f<n;f++){ const a=f/n*6.283+R()*.5,nk=naik*(.75+R()*.5),L=pj*(.8+R()*.35), ca=Math.cos(a),sa=Math.sin(a); let r=.05,y=y0,th=nk; const b=P.length/3;
    for(let i=0;i<=S;i++){ const t=i/S; for(const s of[-1,1]){ P.push(ca*r-sa*s*lb*.5,y-Math.abs(s)*.04,sa*r+ca*s*lb*.5); const nx=-Math.sin(th)*.5; N.push(ca*nx,.9,sa*nx);U.push(s*.5+.5,t);} if(i){const c=b+i*2;I.push(c-2,c-1,c,c-1,c+1,c);} r+=Math.cos(th)*L/S;y+=Math.sin(th)*L/S;th-=(nk+.75)/S; } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g; }
export function buatPohon(T){
  const out={};
  { const R=rng(3), kayu=[],d=[]; const tr=[],jr=[]; for(let i=0;i<=8;i++){const t=i/8;tr.push(V(Math.sin(t*3)*.35,t*11.5,Math.cos(t*2.4)*.3-.3));jr.push(.42*(1-t*.75)+(i?0:.28));} kayu.push(tabung(tr,jr,8));
    for(let b=0;b<14;b++){ const t=.4+b/14*.56, o=V(Math.sin(t*3)*.35,t*11.5,Math.cos(t*2.4)*.3-.3), a=b*2.4+R()*.8, L=(5.4-t*2.6)*(.7+R()*.55), e=V(o.x+Math.cos(a)*L,o.y+L*(.35+R()*.4),o.z+Math.sin(a)*L), m=o.clone().lerp(e,.5).add(V(0,-.25,0)); kayu.push(tabung([o,m,e],[.15,.09,.03],5));
      for(let k=0;k<11;k++){ const q=R()*6.28,w=Math.sqrt(R())*1.35,c=e.clone().add(V(Math.cos(q)*w,(R()-.35)*1.15,Math.sin(q)*w)); d.push([c,1.35+R()*.8,(R()-.5)*1.3-(R()<.5?.9:0),R()*6.300,R()*6]); } for(let k=0;k<2;k++)d.push([o.clone().lerp(e,.55+R()*.3).add(V(0,.4,0)),1.7,(R()-.5)*1.5,R()*6.3,R()*6]); }
    for(let k=0;k<20;k++)d.push([V((R()-.5)*3.4,11.4+R()*2.1,(R()-.5)*3.4),1.7,(R()-.5)*1.6,R()*6.3,R()*6]);
    out.rimba={kayu:mergeGeometries(kayu),daun:kartu(d,V(0,8.2,0),4),tex:T.rimba,w:11.5,h:15,r:.5}; }
  { const R=rng(8), kayu=[],d=[]; const tr=[],jr=[]; for(let i=0;i<=8;i++){const t=i/8;tr.push(V(Math.sin(t*2)*.2,t*13,0));jr.push(.3*(1-t*.88)+(i?0:.12));} kayu.push(tabung(tr,jr,7));
    for(let b=0;b<24;b++){ const t=.2+b/24*.78,a=b*2.4+R(),L=(1-t)*3.4+.5,o=V(Math.sin(t*2)*.2,t*13,0),e=V(o.x+Math.cos(a)*L,o.y+L*.42,Math.sin(a)*L); kayu.push(tabung([o,e],[.055,.015],4)); for(let k=0;k<4;k++){const q=.4+k*.22;d.push([o.clone().lerp(e,q).add(V((R()-.5)*.5,.35,(R()-.5)*.5)),1.9+(1-t)*.7,(R()-.5)*.5,R()*6.3,(R()-.5)*.5,.68]);} }
    d.push([V(.2,13.2,0),1.8,0,0,0,.6],[V(.2,13.2,0),1.8,0,1.57,0,.6]);
    out.cemara={kayu:mergeGeometries(kayu),daun:kartu(d,V(0,5.5,0),2.5),tex:T.jarum,w:7.5,h:14.5,r:.35}; }
  { const R=rng(13); const tr=[],jr=[]; for(let i=0;i<=5;i++){const t=i/5;tr.push(V(Math.sin(t*2)*.18,t*3.6,0));jr.push(.17-.04*t+(i?0:.08));}
    out.paku={kayu:tabung(tr,jr,7),daun:pelepahGeo(13,2.9,1.05,.75,R,3.55),tex:T.pelepah,w:6,h:5.4,r:.25}; }
  { const R=rng(21),kayu=[],d=[]; for(let s=0;s<5;s++){const a=s*1.26+R(),e=V(Math.cos(a)*.8,1.25+R()*.5,Math.sin(a)*.8);kayu.push(tabung([V(0,-.1,0),V(e.x*.4,.55,e.z*.4),e],[.07,.05,.02],5));for(let k=0;k<9;k++)d.push([V(e.x*(.6+R()*.7)+(R()-.5)*.5,1+R()*.85,e.z*(.6+R()*.7)+(R()-.5)*.5),.75+R()*.35,(R()-.5)*1.6,R()*6.3,R()*6]);}
    out.cantigi={kayu:mergeGeometries(kayu),daun:kartu(d,V(0,.9,0),1),tex:T.cantigi,w:3.2,h:2.4,r:.3}; }
  { const R=rng(31); out.semak={kayu:null,daun:pelepahGeo(9,1.15,.42,1.0,R,0),tex:T.pelepah,w:2.4,h:1.2,r:0}; }
  for(const k in out){ const s=out[k]; if(s.kayu){ s.geo=mergeGeometries([s.kayu,s.daun],true); } else { s.geo=s.daun; } }
  return out;
}
/* ---------- benda berwarna (warna di tiap titik) ---------- */
export class Rakit{ constructor(){this.g=[];}
  t(geo,warna,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0,gelap=0){ geo=geo.index?geo.toNonIndexed():geo.clone(); geo.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz))); for(const k of Object.keys(geo.attributes))if(!['position','normal'].includes(k))geo.deleteAttribute(k);
    const c=C(warna),n=geo.attributes.position.count,a=new Float32Array(n*3); geo.computeBoundingBox(); const b=geo.boundingBox; for(let i=0;i<n;i++){const q=gelap?1-gelap*(1-(geo.attributes.position.getY(i)-b.min.y)/(b.max.y-b.min.y+1e-5)):1;a[i*3]=c.r*q;a[i*3+1]=c.g*q;a[i*3+2]=c.b*q;} geo.setAttribute('color',new THREE.BufferAttribute(a,3)); this.g.push(geo); return this; }
  jadi(){ return mergeGeometries(this.g); } }
const BOLA=new THREE.SphereGeometry(1,14,10), KOTAK=new THREE.BoxGeometry(1,1,1), TAB=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s), KAP=(r,h)=>new THREE.CapsuleGeometry(r,h,6,12);
function lembar(L,W,lengkung=.5,S=6){ const P=[],I=[]; let y=0,z=0,th=0; for(let i=0;i<=S;i++){const t=i/S,w=W*Math.sin(Math.pow(t,.7)*Math.PI*.97+.03); P.push(-w,y,z,0,y-w*.25,z,w,y,z); if(i){const c=i*3;for(const k of[0,1])I.push(c-3+k,c+k,c-2+k,c-2+k,c+k,c+1+k);} th=t*lengkung*2;y+=Math.cos(th)*L/S;z+=Math.sin(th)*L/S;} const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g; }
export function batuGeo(seed,rinci=2){ const g=new THREE.IcosahedronGeometry(1,rinci), p=g.attributes.position, R=rng(seed), bid=[]; for(let i=0;i<13;i++)bid.push([V(R()-.5,(R()-.5)*.9,R()-.5).normalize(),.62+R()*.3]); const v=V(); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const u=v.clone(); for(const [n,d] of bid){const s=v.dot(n)-d;if(s>0)v.addScaledVector(n,-s*.93);} v.multiplyScalar(1+.025*Math.sin(u.x*9+seed)*Math.sin(u.y*11)*Math.sin(u.z*8)); v.y*=.78; p.setXYZ(i,v.x,v.y,v.z);} g.computeVertexNormals(); return g; }
export function buatLiar(){
  const R=rng(77), o={}, bintang=(r,n,f)=>{for(let i=0;i<n;i++)f(i/n*6.283+R()*.4,i);};
  { const k=new Rakit(); for(let i=0;i<6;i++)k.t(TAB(.022,.034,1.1+R()*.4,6),['#6b5038','#7d6248','#59422f'][i%3],(R()-.5)*.3,.05+i*.022,(R()-.5)*.25,1,1,1,1.57,0,R()*1.4-.7); o.ranting=k.jadi(); }
  { const k=new Rakit(); for(let i=0;i<4;i++)k.t(batuGeo(40+i),['#8a857d','#77726b','#9a948a'][i%3],(R()-.5)*.5,.08,(R()-.5)*.5,.13+R()*.09); o.batu=k.jadi(); }
  { const k=new Rakit(); for(let i=0;i<34;i++){const a=R()*6.28;k.t(lembar(1.1+R()*.6,.013,.35+R()*.35,5),['#b3a653','#9aa045','#c9b56a'][i%3],Math.cos(a)*.1,0,Math.sin(a)*.1,1,1,1,0,a+1.57,0,.5);} for(let i=0;i<7;i++)k.t(KAP(.028,.2),'#efe6d2',(R()-.5)*.6,1.35+R()*.3,(R()-.5)*.6,1,1,1,(R()-.5)*.6,0,(R()-.5)*.6); o.serat=k.jadi(); }
  { const k=new Rakit(); bintang(0,8,a=>{ k.t(TAB(.012,.018,.42,5),'#7fae3f',Math.cos(a)*.13,.2,Math.sin(a)*.13,1,1,1,Math.sin(a)*.3,0,-Math.cos(a)*.3); k.t(new THREE.TorusGeometry(.05,.014,6,12,5),'#96c94c',Math.cos(a)*.2,.43,Math.sin(a)*.2,1,1,1,0,-a,0);}); bintang(0,9,a=>k.t(lembar(.65,.09,.7),'#5c8a2f',0,.02,0,1,1,1,0,a,0,.4)); o.pakis=k.jadi(); }
  const semak=(warna,buah,n,ubah)=>{ const k=new Rakit(); for(let i=0;i<8;i++){const a=R()*6.28;k.t(TAB(.008,.018,.75,5),'#6a4b33',Math.cos(a)*.13,.33,Math.sin(a)*.13,1,1,1,Math.sin(a)*.4,0,-Math.cos(a)*.4);} for(let i=0;i<110;i++){const a=R()*6.28,r=.12+R()*.38,y=.18+R()*.62;k.t(lembar(.15+R()*.07,.042,.4,3),warna[i%warna.length],Math.cos(a)*r,y,Math.sin(a)*r,1,1,1,.5+R(),a,0);} for(let i=0;i<n;i++){const a=R()*6.28,r=.33+R()*.18;ubah(k,Math.cos(a)*r,.3+R()*.5,Math.sin(a)*r,buah);} return k.jadi(); };
  o.arbei=semak(['#4c7a2d','#5f8f38','#3d6626'],'#d21f33',20,(k,x,y,z,c)=>{for(let j=0;j<5;j++)k.t(BOLA,c,x+(R()-.5)*.03,y+(R()-.5)*.03,z+(R()-.5)*.03,.02);});
  o.cantigi=semak(['#5e7a34','#a2452c','#7d8f3f'],'#3e1f4d',26,(k,x,y,z,c)=>k.t(BOLA,c,x,y,z,.026));
  o.ceri=semak(['#2f6b2c','#3c7d35','#285a26'],'#c8261f',34,(k,x,y,z,c)=>k.t(BOLA,c,x,y,z,.028));
  { const k=new Rakit(); k.t(TAB(.1,.13,1.3,9),'#54422f',0,.1,0,1,1,1,1.5,0,.3); for(let i=0;i<13;i++)k.t(new THREE.SphereGeometry(1,12,8,0,6.283,0,1.5),['#7a4a36','#935d45','#643a2a'][i%3],(R()-.5)*.26,.2+R()*.05,(R()-.5)*1.1,.07+R()*.05,.045,.07+R()*.04,(R()-.5)*.8,R()*3,(R()-.5)*.8); o.jamur=k.jadi(); }
  { const k=new Rakit(); for(let i=0;i<4;i++){const x=(R()-.5)*.4,z=(R()-.5)*.4,s=.7+R()*.7;k.t(TAB(.022*s,.032*s,.19*s,9),'#efe7d3',x,.09*s,z);k.t(new THREE.SphereGeometry(1,16,8,0,6.283,0,1.55),'#cf2118',x,.17*s,z,.1*s,.075*s,.1*s);for(let j=0;j<9;j++){const a=R()*6.28,q=.3+R()*.95;k.t(BOLA,'#fff6e6',x+Math.sin(q)*Math.cos(a)*.1*s,.17*s+Math.cos(q)*.075*s,z+Math.sin(q)*Math.sin(a)*.1*s,.011*s);}} o.jamurracun=k.jadi(); }
  { const k=new Rakit(); for(let i=0;i<60;i++){const a=R()*6.28,r=R()*.4;k.t(lembar(.14,.055,.8,3),['#4f9a35','#6bb54a','#3f8230'][i%3],Math.cos(a)*r,.02+R()*.12,Math.sin(a)*r,1,1,1,.7,a,0);} o.selada=k.jadi(); }
  { const k=new Rakit(); for(let s=0;s<6;s++){const x=(R()-.5)*.4,z=(R()-.5)*.4,h=.7+R()*.4;k.t(TAB(.012,.02,h,6),'#7ba046',x,h/2,z);for(let i=0;i<9;i++)k.t(lembar(.34,.032,.5,4),['#5f9a38','#71ab43'][i%2],x,.15+i*h*.1,z,1,1,1,.6,(i%2)*3.14+s,0);} k.t(BOLA,'#cfa15f',.08,.02,.05,.09,.05,.06); o.jahe=k.jadi(); }
  { const k=new Rakit(); for(let s=0;s<3;s++){const x=(R()-.5)*.35,z=(R()-.5)*.35,h=1.5+R()*.4;k.t(TAB(.018,.03,h,7),'#8a6a4e',x,h/2,z);for(let i=0;i<9;i++){const a=i*2.4,y=h*(.55+i*.055),bx=x+Math.cos(a)*.26,bz=z+Math.sin(a)*.26;k.t(TAB(.006,.006,.3,4),'#a8483a',(x+bx)/2,y,(z+bz)/2,1,1,1,1.57,0,-a+1.57);for(let j=0;j<6;j++)k.t(lembar(.24,.03,.5,3),['#3f7a2f','#4e8f3a'][j%2],bx,y,bz,1,1,1,1.3,a*-1+1.57+(j-2.5)*.55,0);}} o.singkong=k.jadi(); }
  { const k=new Rakit(); k.t(TAB(.1,.16,2.3,11),'#8b9350',0,1.15,0,1,1,1,0,0,0,.3); for(let i=0;i<9;i++)k.t(lembar(2.1,.27,.62,9),['#4f8f33','#62a23e','#3f7a2a'][i%3],0,2.2,0,1,1,1,.22+R()*.3,i*2.4,0,.25); for(let r=0;r<3;r++)for(let i=0;i<9;i++){const a=i*.7;k.t(KAP(.024,.13),r?'#c9c23c':'#dcc63a',.24+Math.cos(a)*.08,1.85-r*.15,Math.sin(a)*.08,1,1,1,Math.sin(a)*.5,0,2.7);} k.t(BOLA,'#6e2a3c',.27,1.32,0,.055,.12,.055); o.pisang=k.jadi(); }
  { const k=new Rakit(); k.t(TAB(.035,.035,.2,12),'#a9d6e6',0,.04,0,1,1,1,1.57,0,.5); k.t(TAB(.015,.015,.03,8),'#2f6fc0',.06,.04,-.1,1,1,1,1.57,0,.5); k.t(KOTAK,'#e0a326',.25,.02,.1,.16,.015,.12,.1,.6,.1); k.t(KOTAK,'#d8342a',.25,.03,.1,.16,.005,.05,.1,.6,.1); o.sampah=k.jadi(); }
  { const k=new Rakit(); for(let i=0;i<9;i++){const a=R()*6.28,l=.75+R()*.35;k.t(TAB(.01,.022,l,5),'#8b8170',Math.cos(a)*.16,l*.45,Math.sin(a)*.16,1,1,1,Math.sin(a)*.42,0,-Math.cos(a)*.42);const tx=Math.cos(a)*.36*l,ty=l*.9,tz=Math.sin(a)*.36*l;for(let j=0;j<12;j++)k.t(lembar(.17,.018,.3,3),['#93a284','#a9b59a'][j%2],tx*.85,ty-.12-R()*.1,tz*.85,1,1,1,.5+R()*.5,j*.6,0);for(let j=0;j<11;j++){const x=tx+(R()-.5)*.17,z=tz+(R()-.5)*.17,y=ty+R()*.05;k.t(BOLA,'#f6f1df',x,y,z,.026,.014,.026);k.t(BOLA,'#e2b63c',x,y+.01,z,.011);}} o.edelweis=k.jadi(); }
  return o;
}
/* ---------- tanaman kebun ---------- */
export function tanamanGeo(id,tahap){ const k=new Rakit(), s=[.25,.6,1,1][tahap], R=rng(id.length*7+tahap); const n=id==='b_kopi'?46:id==='b_wortel'?26:30;
  for(let i=0;i<n;i++){const a=R()*6.28,r=R()*.12*s; if(id==='b_wortel')k.t(lembar(.42*s,.014,.4,3),i%2?'#5fa53a':'#79bb4c',Math.cos(a)*r*.4,0,Math.sin(a)*r*.4,1,1,1,.3+R()*.3,a,0); else k.t(lembar(.17*s,.05*s,.5,3),['#3f7f2c','#53963a','#6aab48'][i%3],Math.cos(a)*r,R()*(id==='b_kopi'?.75:.3)*s,Math.sin(a)*r,1,1,1,.7+R()*.4,a,0);}
  if(tahap===3){ const w={b_kentang:'#d0a563',b_wortel:'#ee7c26',b_stroberi:'#e01f2f',b_kopi:'#c9251e'}[id]; for(let i=0;i<9;i++){const a=i*.7,r=id==='b_wortel'?.04:.15;k.t(BOLA,w,Math.cos(a)*r,id==='b_kopi'?.2+i*.06:id==='b_wortel'?.02:.05+R()*.06,Math.sin(a)*r,id==='b_kopi'?.024:.036);} }
  return k.jadi(); }
/* ---------- bangunan ---------- */
export function papan(teks,sub){ const c=document.createElement('canvas');c.width=512;c.height=224;const x=c.getContext('2d');x.fillStyle='#1f5a3c';x.fillRect(0,0,512,224);x.strokeStyle='#f3efe2';x.lineWidth=8;x.strokeRect(12,12,488,200);x.fillStyle='#f3efe2';x.textAlign='center';let f=76;do{x.font=`700 ${f}px "Saira Condensed","Arial Narrow",sans-serif`;f-=4;}while(x.measureText(teks).width>450);x.fillText(teks,256,112);x.font='600 42px "Saira Condensed","Arial Narrow",sans-serif';x.fillText(sub,256,176);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t; }
export function buatBangunan(jenis){
  const k=new Rakit(), kayu=['#6e5237','#7c5e41','#5f462f'];
  if(jenis==='pondok'){ for(const x of[-2.6,2.6])for(const z of[-1.9,1.9])k.t(TAB(.09,.1,3,8),kayu[2],x,1.4,z); k.t(KOTAK,'#8a6c4b',0,.32,0,5.4,.12,4); for(let i=0;i<20;i++)k.t(KOTAK,kayu[i%3],-2.57+i*.27,1.42,-1.95,.25,2.1,.05); for(const s of[-1,1])for(let i=0;i<14;i++)k.t(KOTAK,kayu[(i+1)%3],s*2.65,1.42,-1.75+i*.27,.05,2.1,.25); for(let i=0;i<20;i++)k.t(KOTAK,kayu[(i+2)%3],-2.57+i*.27,.8,1.95,.25,.85,.05); k.t(KOTAK,'#94744f',0,1.26,2.05,5.5,.08,.55);
    for(const s of[-1,1])for(let i=0;i<30;i++)k.t(TAB(.11,.11,2.9,7),i%7===2?'#80472f':i%3?'#8f938f':'#7b7f7c',-3.1+i*.213,3.35,s*1.22,1,1,.45,s*1.1,0,0); for(let i=0;i<7;i++){k.t(TAB(.06,.06,.22,8),['#d8342a','#2f6fc0','#e0a326','#3f8a4a'][i%4],-2+i*.3,1.41,2.05);k.t(KOTAK,['#e0a326','#d8342a','#efe6cf'][i%3],.6+i*.25,1.38,2.05,.18,.18,.12);} }
  if(jenis==='shelter'){ for(const x of[-1.7,1.7])for(const z of[-1.2,1.2])k.t(TAB(.07,.08,z>0?2.5:2,7),kayu[2],x,z>0?1.2:.95,z); k.t(KOTAK,'#86683f',0,.42,-.4,3.4,.08,1.4); for(let i=0;i<20;i++)k.t(TAB(.1,.1,3.1,7),i%5===1?'#80472f':'#878c87',-2.02+i*.212,2.25,0,1,1,.4,1.38,0,0); }
  if(jenis==='gapura'){ for(const x of[-2.1,2.1]){k.t(TAB(.17,.21,3.7,10),kayu[2],x,1.8,0);k.t(batuGeo(3),'#827c74',x,.15,0,.5);} k.t(KOTAK,kayu[0],0,3.45,0,5.2,.16,.2); k.t(KOTAK,kayu[1],0,2.55,0,4.2,.12,.14); }
  if(jenis==='tiang'){ k.t(TAB(.06,.07,1.8,7),kayu[2],-.55,.8,0);k.t(TAB(.06,.07,1.8,7),kayu[2],.55,.8,0); }
  if(jenis==='api'){ for(let i=0;i<9;i++){const a=i*.7;k.t(batuGeo(60+i%4),i%2?'#6d6862':'#5a5651',Math.cos(a)*.55,.08,Math.sin(a)*.55,.17);} for(let i=0;i<6;i++){const a=i*1.05;k.t(TAB(.04,.05,.8,7),i%2?'#4a3323':'#33241a',Math.cos(a)*.17,.24,Math.sin(a)*.17,1,1,1,-Math.sin(a)*.85,0,Math.cos(a)*.85);} }
  if(jenis==='kebun'){ for(const z of[-1.15,1.15])k.t(TAB(.07,.07,3.5,7),kayu[0],0,.12,z,1,1,1,0,0,1.57); for(const x of[-1.7,1.7])k.t(TAB(.07,.07,2.3,7),kayu[1],x,.12,0,1,1,1,1.57,0,0); k.t(KOTAK,'#3c2819',0,.03,0,3.4,.2,2.3); for(let i=0;i<3;i++)for(const z of[-.55,.55])k.t(BOLA,'#4b3220',-1.1+i*1.1,.12,z,.45,.1,.38); }
  if(jenis==='tadah'){ for(let i=0;i<4;i++){const a=i*1.57+.78;k.t(TAB(.03,.04,1.5,6),kayu[i%3],Math.cos(a)*.7,.7,Math.sin(a)*.7);} k.t(new THREE.ConeGeometry(1,.45,4,1,true),'#3f8ab0',0,1.22,0,1,1,1,3.14,.78,0); k.t(TAB(.28,.24,.6,14),'#4a6670',0,.3,0); }
  if(jenis==='tenda'){ const P=[],I=[]; const S=14,Q=8; for(let i=0;i<=S;i++)for(let j=0;j<=Q;j++){const u=i/S*Math.PI,z=(j/Q-.5)*2.7,e=Math.sqrt(Math.max(.02,1-Math.pow(Math.abs(z)/1.4,2.6)));P.push(-Math.cos(u)*1.15*e,Math.pow(Math.sin(u),.8)*1.25*e,z);if(i&&j){const c=i*(Q+1)+j,d=c-Q-1;I.push(d-1,c-1,d,d,c-1,c);}} const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals(); k.t(g,'#d9622b',0,0,0,1,1,1,0,0,0,.25); for(const s of[-1,1])k.t(new THREE.TorusGeometry(1.2,.018,5,20,Math.PI),'#dfe3e2',0,0,0,1,1.08,1,0,s*.65,0); k.t(BOLA,'#2b1d18',0,.42,1.16,.45,.5,.17); k.t(KOTAK,'#29323a',0,.01,0,2.5,.03,2.9); }
  return k.jadi(); }
/* ---------- pendaki & hewan ---------- */
export function buatPendaki(mat){ const KAP=(r,h)=>new THREE.CapsuleGeometry(r,h,10,26),BOLA=new THREE.SphereGeometry(1,28,20);
  const G=new THREE.Group(), m=(g,p,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;}, J='#c33a2c', S='#1f2a30', kulit='#a8704c';
  const b=new Rakit(); b.t(KAP(.19,.3),J,0,1.17,0,1,1,.74); b.t(KAP(.165,.08),S,0,.93,0,1.02,1,.78); b.t(TAB(.17,.175,.05,14),'#17191b',0,.99,0,1.04,1,.8); b.t(BOLA,J,0,1.4,.01,.2,.1,.14); b.t(new THREE.TorusGeometry(.085,.035,8,16),J,0,1.46,.01,1,1,1,1.57);
  b.t(TAB(.055,.06,.12,10),kulit,0,1.5,0); b.t(BOLA,kulit,0,1.63,.01,.1,.125,.112); b.t(BOLA,kulit,0,1.61,.12,.016,.02,.02); for(const s of[-1,1]){b.t(BOLA,kulit,s*.1,1.625,0,.018,.03,.02);b.t(BOLA,'#1a1412',s*.036,1.645,.108,.011);}
  b.t(new THREE.SphereGeometry(1,16,10,0,6.283,0,1.6),'#2f5f4c',0,1.655,0,.115,.115,.122); b.t(TAB(.17,.19,.018,20),'#2a5443',0,1.665,.01,1,1,1.08); b.t(TAB(.118,.12,.03,18),'#d8b45a',0,1.68,0,1,1,1.06);
  // carrier
  const H='#2d6f62'; b.t(KAP(.17,.36),H,0,1.24,-.26,1.02,1,.78); b.t(KAP(.15,.08),'#255c51',0,1.55,-.25,1.1,.75,.9); b.t(KAP(.09,.16),'#255c51',0,1.12,-.42,1.15,1,.55); for(const s of[-1,1]){b.t(KAP(.055,.2),'#255c51',s*.2,1.12,-.27);b.t(new THREE.TorusGeometry(.15,.02,6,14,3.3),'#14181a',s*.12,1.25,-.02,.5,1.15,1,0,1.57,0);b.t(KOTAK,'#dcb13d',s*.09,1.3,-.405,.018,.36,.012);} b.t(TAB(.075,.075,.5,14),'#c8963c',0,.88,-.3,1,1,1,0,0,1.57); b.t(TAB(.077,.077,.03,14),'#222',.15,.88,-.3,1,1,1,0,0,1.57);b.t(TAB(.077,.077,.03,14),'#222',-.15,.88,-.3,1,1,1,0,0,1.57);
  const badan=m(b.jadi(),G);
  const anggota=(x,y,up,lo)=>{const a=new THREE.Group();a.position.set(x,y,0);G.add(a);m(up[0],a);const c=new THREE.Group();c.position.y=up[1];a.add(c);m(lo,c);return[a,c];};
  const paha=new Rakit().t(KAP(.082,.3),S,0,-.2,0,1,1,1.08).jadi(), betis=new Rakit().t(KAP(.06,.27),S,0,-.17,0).t(TAB(.066,.07,.13,10),'#6e4a2c',0,-.34,.0).t(KAP(.055,.13),'#7b5433',0,-.42,.05,1,1,.85,1.57).t(KOTAK,'#1b1715',0,-.475,.05,.115,.03,.3).jadi();
  const lA=new Rakit().t(KAP(.062,.2),J,0,-.13,0).jadi(), lB=new Rakit().t(KAP(.05,.18),J,0,-.12,0).t(BOLA,kulit,0,-.28,.01,.042,.055,.045).jadi();
  const k1=anggota(-.095,.92,[paha,-.41],betis),k2=anggota(.095,.92,[paha,-.41],betis),t1=anggota(-.235,1.38,[lA,-.27],lB),t2=anggota(.235,1.38,[lA,-.27],lB);
  const tongkat=m(new Rakit().t(TAB(.009,.007,1.15,7),'#c9ced0',0,-.5,0).t(TAB(.018,.016,.13,8),'#1c1c1c',0,.05,0).jadi(),t2[1],0,-.28,.05);
  G.userData={k1,k2,t1,t2,badan,tongkat}; return G; }
export function buatHewan(j,mat){ const G=new THREE.Group(),b=new Rakit(),w=j==='kijang'?'#8f5a34':'#3b322c',h=j==='kijang'?.78:.52;
  if(j==='kijang'){ b.t(KAP(.19,.55),w,0,h,0,1,1,1.08,1.57);b.t(KAP(.09,.36),w,0,h+.3,.45,1,1,1,.55);b.t(BOLA,w,0,h+.58,.62,.085,.09,.15);b.t(BOLA,'#2a1c14',0,h+.55,.76,.035);b.t(BOLA,'#efe0c4',0,h+.02,-.48,.1,.12,.06);for(const s of[-1,1]){b.t(BOLA,w,s*.09,h+.69,.55,.03,.08,.02,0,0,-s*.5);b.t(TAB(.008,.016,.22,6),'#4d3a28',s*.045,h+.75,.54,1,1,1,-.4,0,-s*.2);b.t(BOLA,'#120c08',s*.072,h+.61,.65,.014);} }
  else { b.t(KAP(.25,.5),w,0,h,0,1,1,1.15,1.57);b.t(BOLA,'#2c2521',0,h+.17,.12,.13,.17,.4);b.t(BOLA,w,0,h-.02,.55,.17,.18,.28);b.t(TAB(.06,.09,.22,10),'#5b463c',0,h-.09,.8,1,1,1,1.57);for(const s of[-1,1]){b.t(BOLA,w,s*.12,h+.16,.47,.04,.08,.025);b.t(new THREE.ConeGeometry(.016,.09,6),'#efe8d8',s*.075,h-.06,.82,1,1,1,0,0,-s*.4);b.t(BOLA,'#0d0a08',s*.12,h+.04,.68,.014);} }
  const o=new THREE.Mesh(b.jadi(),mat);o.castShadow=true;G.add(o); const kaki=[],kg=new Rakit().t(TAB(.045,.024,h-.05,7),w,0,-(h-.05)/2,0).jadi(); for(const x of[-.11,.11])for(const z of[-.32,.32]){const l=new THREE.Mesh(kg,mat);l.position.set(x,h-.05,z);l.castShadow=true;G.add(l);kaki.push(l);} G.userData={kaki}; return G; }
