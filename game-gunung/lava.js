// Lava Merapi: kubah di kawah, alirannya di lereng, warnanya di tanah, dan batu pijar yang berguguran.
// Aliran dihitung dari bentuk lereng setelah jalur jadi, dan selalu menjaga jarak dari jalur pendakian.
import * as THREE from 'three';
import { U, UK, N, SEL, halus } from './dunia.js';
import { rng } from './bentuk.js';
const campur=(a,b,t)=>a+(b-a)*t, JAUHI=21; // jarak terdekat pusat aliran ke jalur, meter

// A: [arah x, arah z, panjang, lebar setengah, panas 0..1, tertarik ke jalur 0..1]
export function buatLava(D){ const M=D.M,h=D.h,R=rng(M.seed+71),k=M.kawah,J=D.jalan[0].filter((_,i)=>i%3===0),alir=[]; const dekat=(x,z)=>{let b=null,d=1e9;for(const p of J){const q=Math.hypot(p.x-x,p.z-z);if(q<d){d=q;b=p;}}return[d,b];};
  // kubah lava di tengah kawah
  const kub=k.kubah; for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*SEL-UK/2,z=j*SEL-UK/2,d=Math.hypot(x,z+190);if(d<kub.r)h[j*N+i]+=kub.t*Math.sqrt(Math.max(0,1-d*d/kub.r/kub.r))*(1+D.n(x/9,z/9)*.35);}
  const e=14,ler=(x,z)=>[D.tinggi(x-e,z)-D.tinggi(x+e,z),D.tinggi(x,z-e)-D.tinggi(x,z+e)];
  for(const [ax,az,pj,lb,panas,tarik] of M.lava){ const l=Math.hypot(ax,az);let x=0,z=-190,dx=ax/l,dz=az/l;const P=[];
    for(let s=0;s<pj;s+=3){ P.push({x,z,s}); const r=Math.hypot(x,z+190); if(r>k.r*1.45){ const [gx,gz]=ler(x,z),g=Math.hypot(gx,gz)||1,[d,b]=dekat(x,z),t=1-halus(JAUHI+4,JAUHI+30,d); const tk=tarik*(1-halus(300,350,s)); if(d<JAUHI){x-=(b.x-x)/d*(JAUHI-d);z-=(b.z-z)/d*(JAUHI-d);} let tx=gx/g,tz=gz/g;if(b){const q=d||1,w=-(tk?1-halus(JAUHI+2,JAUHI+9,d):t)*1.6+tk*halus(JAUHI+7,JAUHI+20,d)*1.5;tx+=(b.x-x)/q*w;tz+=(b.z-z)/q*w;} const o=D.n(s/38+ax*9,az*7)*.5;dx=dx*.86+(tx-tz*o)*.14;dz=dz*.86+(tz+tx*o)*.14;const q=Math.hypot(dx,dz)||1;dx/=q;dz/=q; } x+=dx*3;z+=dz*3;if(Math.abs(x)>UK/2-60||Math.abs(z)>UK/2-60)break; }
    const a=P.at(-1).s||1; P.forEach((p,i)=>{const q=P[Math.min(P.length-1,i+1)],o=P[Math.max(0,i-1)],m=Math.hypot(q.x-o.x,q.z-o.z)||1;p.tx=(q.x-o.x)/m;p.tz=(q.z-o.z)/m;const f=p.s/a;p.w=i<1?kub.r*.8:lb*(1-.28*f)*(1+.16*Math.sin(p.s/23+ax*5))*(1+.3*halus(.9,1,f));if(p.s<kub.r)p.w=Math.max(p.w,Math.sqrt(Math.max(0,1-(p.s/kub.r)**2))*kub.r*.8);p.p=panas*(1-.45*halus(.35,1,f));p.y=D.tinggi(p.x,p.z);});
    // dasar alur selalu menurun, jadi bibir kawah ikut jebol di tempat lava keluar
    for(let i=1;i<P.length;i++)if(P[i].s>kub.r)P[i].y=Math.min(P[i].y,P[i-1].y-.05); alir.push(P); }
  D.alirLava=alir;  // peta jarak: r = jarak/lebar, g = panas, b dan a = arah alir
  const jr=new Float32Array(N*N).fill(9),pn=new Float32Array(N*N),tx=new Float32Array(N*N),tz=new Float32Array(N*N),yb=new Float32Array(N*N);
  for(const P of alir)for(const p of P){const q=p.w*5+6,ci=(p.x+UK/2)/SEL,cj=(p.z+UK/2)/SEL,o=q/SEL;for(let j=Math.max(0,Math.ceil(cj-o));j<=Math.min(N-1,cj+o);j++)for(let i=Math.max(0,Math.ceil(ci-o));i<=Math.min(N-1,ci+o);i++){const c=j*N+i,r=Math.hypot(i-ci,j-cj)*SEL/p.w;if(r<jr[c]){jr[c]=r;pn[c]=p.p;tx[c]=p.tx;tz[c]=p.tz;yb[c]=p.s>kub.r*.8?p.y:1e9;}}}
  const ht=new Uint16Array(N*N*4),H=THREE.DataUtils.toHalfFloat;
  for(let c=0;c<N*N;c++){const r=jr[c]; if(r<2.6&&yb[c]<1e8){const w=halus(6,14,D.dj[c]);h[c]+=((Math.min(h[c],yb[c]+.3)-h[c])*(1-halus(.75,2,r))+1.7*halus(.8,1.35,r)*(1-halus(1.5,2.6,r)))*w;} ht[c*4]=H(r);ht[c*4+1]=H(pn[c]);ht[c*4+2]=H(tx[c]);ht[c*4+3]=H(tz[c]);}
  // titik pandang: bagian jalur terdekat yang letaknya di atas lava; gundukan di antaranya dilandaikan supaya lavanya kelihatan
  { let b=null,m=1e9;const Q=D.jalan[0];for(const P of alir)for(let i=30;i<P.length;i+=2){const p=P[i],y=D.tinggi(p.x,p.z);for(let n=8;n<Q.length-8;n++){const q=Q[n],d=Math.hypot(q.x-p.x,q.z-p.z);if(d>45||D.pos.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<20))continue;const t=D.tinggi(q.x,q.z)-y,c=d+Math.max(0,5-t)*6+Math.max(0,t-d*.6)*3;if(c<m){m=c;b={x:q.x,z:q.z,n,lx:p.x,lz:p.z,w:p.w,d};}}}
    D.tepiLava=b; if(b){const y0=D.tinggi(b.x,b.z),y1=D.tinggi(b.lx,b.lz),ux=(b.lx-b.x)/b.d,uz=(b.lz-b.z)/b.d;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*SEL-UK/2-b.x,z=j*SEL-UK/2-b.z,u=x*ux+z*uz,v=Math.abs(x*uz-z*ux);if(u<3||u>b.d+2||v>30)continue;const c=j*N+i,mau=campur(y0-.4,y1,Math.min(1,u/(b.d-b.w*.5))),w=(1-halus(9+u*.3,18+u*.4,v))*halus(4,9,D.dj[c]);if(h[c]>mau)h[c]+=(mau-h[c])*w;}} }
  D.jrLava=jr;D.pnLava=pn;const t=D.lvtex=new THREE.DataTexture(ht,N,N,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;D.buang.push(t); }
// jarak ke lava: 0 di tengah alur, 1 di tepi yang menyala, 9 jauh sekali
export function jarakLava(D,x,z){ if(!D.jrLava)return 9;const u=Math.min(N-1.001,Math.max(0,(x+UK/2)/SEL)),v=Math.min(N-1.001,Math.max(0,(z+UK/2)/SEL)),i=u|0,j=v|0,a=u-i,b=v-j,c=j*N+i,q=D.jrLava;return(q[c]*(1-a)+q[c+1]*a)*(1-b)+(q[c+N]*(1-a)+q[c+N+1]*a)*b; }

/* ---------- warna di tanah ---------- */
export const LAVA_DEKLARASI=`uniform sampler2D uLv; vec3 gL;
vec2 acL(vec2 c){ return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453); }
// kerak retak: x = jarak ke retakan, y = angka acak lempengnya
vec2 kerak(vec2 p){ vec2 n=floor(p),f=p-n; float a=9.,b=9.,id=0.; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 g=vec2(i,j),o=acL(n+g),r=g+o*.86+.07-f; float d=dot(r,r); if(d<a){b=a;a=d;id=o.x;}else if(d<b)b=d; } return vec2(sqrt(b)-sqrt(a),id); }
`;
// ringan: satu lapis kerak yang berdenyut; selain itu dua lapis bergantian supaya kelihatan mengalir
export const lavaWarna=ringan=>`gL=vec3(0.); { vec4 lv=texture2D(uLv,uvS); if(lv.r<5.){ float pn=lv.g,gr=(b.r-.5)*.5+(s2-.5)*.55+(a.a-.5)*.2, r=lv.r+gr*.55; vec2 ar=normalize(lv.ba+1e-4);
  float bk=1.-smoothstep(1.9,2.7,r); vec3 btu=mix(vec3(.030,.026,.025),vec3(.085,.074,.070),TN(b.a*.5+r2.a*.5,.5)); btu*=mix(.62,1.12,TN(s2*.5+r1.r*.5,.48)); btu*=mix(1.,.72,smoothstep(.46,.6,a.a)*dekat); btu=mix(btu,vec3(.120,.062,.042),TN(s1*.5+b.b*.5,.6)*.5); k=mix(k,btu,bk);
  float inti=(1.-smoothstep(.62,1.02,r))*smoothstep(.02,.1,pn); 
  if(r<2.2){ vec2 q=p+(b.rg-.5)*1.6+(a.rg-.5)*.5; vec2 kr; ${ringan?`kr=kerak(q*.42);`:`float t1=fract(uT*.045),t2=fract(t1+.5); vec2 k1=kerak((q-ar*(t1-.5)*9.)*.42),k2=kerak((q-ar*(t2-.5)*9.+37.)*.42); kr=mix(k1,k2,abs(t1-.5)*2.);`}
    float dt=.82+.18*sin(uT*.7+kr.y*19.+p.x*.11), lb=mix(.07,.30,pn)*mix(1.25,.55,smoothstep(.1,.9,r)); float aL=clamp(jarak*.0022,.012,.5), rt=1.-smoothstep(lb*.35-aL*.4,lb+aL,kr.x), tp2=1.-smoothstep(0.,lb*2.6+aL,kr.x);
    vec3 lmp=mix(vec3(.020,.015,.014),vec3(.060,.046,.042),TN(b.a*.5+kr.y*.5,.5)); k=mix(k,lmp,inti);
    vec3 api=vec3(.95,.085,.006)*tp2*.55+vec3(2.6,.62,.055)*rt*rt+vec3(1.6,1.0,.25)*pow(rt,6.)*pn; api+=vec3(.55,.035,.002)*step(.72,kr.y)*pn*.5;
    gL+=api*inti*pn*dt*1.25;
    float sisa=(1.-inti)*(1.-smoothstep(1.,2.1,r))*pn*smoothstep(.56,.66,b.a*.6+s1*.4); gL+=vec3(.9,.10,.008)*(1.-smoothstep(.02,.07+aL,kr.x))*sisa*.55*dt; }
  // cahaya lava jatuh ke tanah di sekitarnya, kuat waktu gelap
  float hl=exp(-max(r-.7,0.)*1.05)*(1.-smoothstep(3.6,5.,lv.r)); gL+=k*vec3(1.,.23,.035)*hl*pn*(.35+3.4*uNight)*(1.-inti); jm*=1.-inti; } }
`;

/* ---------- batu pijar yang berguguran ---------- */
const JML=26;
export class Guguran{
  constructor(D,g){ this.D=D;this.P=D.alirLava;this.R=Math.random;this.t=3;this.b=[]; const o=this.o=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xffffff}),JML);o.frustumCulled=false;o.count=0;for(let i=0;i<JML;i++)o.setColorAt(i,new THREE.Color(1,.3,.05));g.add(o);
    this.m=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.v=new THREE.Vector3();this.s=new THREE.Vector3();this.c=new THREE.Color(); }
  lepas(){ this.o.geometry.dispose();this.o.material.dispose();this.o.dispose(); }
  maju(dt,P,gemuruh){ if((this.t-=dt)<0){ this.t=14+this.R()*16;const a=this.R()*this.P.length|0,n=8+this.R()*8|0;if(this.b.length+n<=JML){for(let i=0;i<n;i++)this.b.push({a,s:16+this.R()*12,v:7+this.R()*8,o:(this.R()-.5)*1.1,r:.28+this.R()*this.R()*.8,f:this.R()*9,l:60+this.R()*190,t:-this.R()*2.5});const d=Math.hypot(P.x,P.z+190);gemuruh?.(Math.max(.05,1-d/620)); } }
    let n=0;for(let i=this.b.length-1;i>=0;i--){ const b=this.b[i],L=this.P[b.a];b.t+=dt;if(b.t<0)continue;b.v=Math.min(21,b.v+dt*3);b.s+=b.v*dt;const k=b.s/3,j=k|0;if(b.s>b.l||j>=L.length-2){this.b.splice(i,1);continue;} const p=L[j],q=L[j+1],u=k-j,x=campur(p.x,q.x,u)-p.tz*b.o*p.w,z=campur(p.z,q.z,u)+p.tx*b.o*p.w,hb=Math.abs(Math.sin(b.s*.34+b.f))*b.r*2.6,sisa=1-b.s/b.l;
      this.o.setMatrixAt(n,this.m.compose(this.v.set(x,this.D.tinggi(x,z)+b.r*.5+hb,z),this.q.setFromEuler(this.e.set(b.s*.7+b.f,b.f,b.s*.3)),this.s.setScalar(b.r*(.5+.5*Math.min(1,sisa*3)))));this.o.setColorAt(n,this.c.setRGB(.25+2.6*sisa,.03+.62*sisa*sisa,.01+.06*sisa*sisa));n++; }
    this.o.count=n;if(n){this.o.instanceMatrix.needsUpdate=true;this.o.instanceColor.needsUpdate=true;} } }
