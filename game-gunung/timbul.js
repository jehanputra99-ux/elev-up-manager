// Tanah timbul: jalur dekat kamera benar-benar punya batu dan lekuk (displacement map), bukan sekadar gambar.
// Satu peta tinggi dipakai tiga kali: menggeser titik permukaan, menghitung arah cahaya, dan menaruh telapak kaki di atas batu.
import * as THREE from 'three';
import { U, UK, SEL, N, halus } from './dunia.js';
const S=512, PETAK=4.6, T_TANAH=.055, T_BATU=.11; let data=null, tek=null;
const acak=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// R: gundukan tanah, G: kubah batu, B: nomor batu (untuk memilih batu mana yang muncul), A: warna batu
function peta(){ if(tek)return tek; const R=acak(71),d=data=new Uint8Array(S*S*4),gl=[],bt=[]; for(let i=0;i<34;i++){const f=2+R()*R()*26,a=R()*6.283;gl.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),R()*6.283,1/Math.sqrt(1+f*.6)]);}
  for(let c=0;c<6000&&bt.length<420;c++){const r=.03+Math.pow(R(),3.2)*.17,x=R()*PETAK,y=R()*PETAK;if(bt.some(b=>{let dx=Math.abs(b.x-x),dy=Math.abs(b.y-y);dx=Math.min(dx,PETAK-dx);dy=Math.min(dy,PETAK-dy);return Math.hypot(dx,dy)<(b.r+r)*1.02;}))continue;bt.push({x,y,r,a:R()*6.283,l:.68+R()*.3,s:[R()*6.28,R()*6.28],n:R(),w:R(),t:[R()*.5-.25,R()*.5-.25],h:.5+R()*.5});}
  const nada=gl.reduce((a,g)=>a+g[3],0)*.42, G=16,sel=Array.from({length:G*G},()=>[]); bt.forEach(b=>{const m=Math.ceil((b.r*1.7)/PETAK*G)+1,ci=b.x/PETAK*G|0,cj=b.y/PETAK*G|0;for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++)sel[((cj+j+G*4)%G)*G+(ci+i+G*4)%G].push(b);});
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){ const x=(i+.5)/S*PETAK,y=(j+.5)/S*PETAK,k=(j*S+i)*4; let h=0;for(const [a,b,f,q] of gl)h+=Math.sin((a*i+b*j)/S*6.28318+f)*q; let td=9,g=0,p=null; for(const b of sel[(y/PETAK*G|0)*G+(x/PETAK*G|0)]){let dx=x-b.x,dy=y-b.y;dx-=Math.round(dx/PETAK)*PETAK;dy-=Math.round(dy/PETAK)*PETAK;const c=Math.cos(b.a),s=Math.sin(b.a),u=(dx*c+dy*s)/b.r,v=(-dx*s+dy*c)/(b.r*b.l),q=Math.atan2(v,u),l=Math.hypot(u,v)/(1+.09*Math.sin(q*3+b.s[0])+.06*Math.sin(q*5+b.s[1]));if(l<td){td=l;p=b;g=l<1?Math.min(1,Math.pow(1-l*l,.42)*(1+b.t[0]*u+b.t[1]*v))*b.h*Math.min(1,.35+b.r*7):0;}}
    d[k]=Math.max(0,Math.min(255,127+h/nada*150));d[k+1]=g*255;d[k+2]=(p?.n||0)*255;d[k+3]=(p?.w||0)*255; }
  tek=new THREE.DataTexture(d,S,S);tek.wrapS=tek.wrapT=THREE.RepeatWrapping;tek.magFilter=THREE.LinearFilter;tek.minFilter=THREE.LinearMipmapLinearFilter;tek.generateMipmaps=true;tek.anisotropy=4;tek.needsUpdate=true;return tek; }
export const uTimbul=()=>({uTb:{value:peta()}});
// tinggi di titik p; bt: seberapa batu titik itu, wn: warna batunya
export const GLSL=`uniform sampler2D uTb; float ramai(vec2 p){ return .22+.55*smoothstep(.40,.60,texture2D(uDet,p*.013+.21).a); }
float tonjol(vec2 p,float rm,out float bt,out float wn){ vec4 q=texture2D(uTb,p/${PETAK.toFixed(2)}); bt=q.g*step(q.b,rm); wn=q.a; return q.r*${T_TANAH.toFixed(3)}+bt*${T_BATU.toFixed(3)}; }
float kering(vec2 p){ float g=texture2D(uDet,p*.031+.17).a*.75+texture2D(uDet,p*.11).a*.25,t=mix(.652,.518,uBasah); return 1.-smoothstep(t-.05,t-.012,g); }
`;
// kisi rapat yang mengikuti pemain, dibagi ubin: hanya ubin yang memuat jalur dan masuk layar yang digambar.
// Titiknya melompat per petak supaya permukaan tidak merayap.
export function kisi(mat,Q){ const [L,st]=Q.timbul,T=10,m=Math.round(L*2/st/T),n=m*T,P=new Float32Array((n+1)*(n+1)*3),G=new THREE.Group(); for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const q=(j*(n+1)+i)*3;P[q]=(i-n/2)*st;P[q+2]=(j-n/2)*st;} const pa=new THREE.BufferAttribute(P,3);
  for(let b=0;b<T;b++)for(let a=0;a<T;a++){ const I=new Uint32Array(m*m*6);let k=0;for(let j=0;j<m;j++)for(let i=0;i<m;i++){const v=(b*m+j)*(n+1)+a*m+i;I.set([v,v+n+1,v+1,v+1,v+n+1,v+n+2],k);k+=6;} const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setIndex(new THREE.BufferAttribute(I,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),m*st*.75+1.2); const o=new THREE.Mesh(g,mat);o.receiveShadow=true;o.matrixAutoUpdate=false;o.userData.p=[((a+.5)*m-n/2)*st,((b+.5)*m-n/2)*st];G.add(o); } G.userData={st,r:m*st*.71,x:1e9,z:1e9};return G; }
export function geserKisi(G,D){ const u=G.userData,x=Math.floor(U.uPl.value.x/u.st+.5)*u.st,z=Math.floor(U.uPl.value.z/u.st+.5)*u.st;if(x===u.x&&z===u.z)return;u.x=x;u.z=z; for(const o of G.children){const X=x+o.userData.p[0],Z=z+o.userData.p[1];o.visible=jarakJalur(D,X,Z)<u.r+3.7;if(o.visible)o.geometry.boundingSphere.center.set(X,D.tinggi(X,Z),Z);} }
export const VERTEKS=(st,L)=>`vec2 w=floor(uPl.xz/${st.toFixed(4)}+.5)*${st.toFixed(4)}+position.xz; vec2 kg=(w+${UK/2}.)/${SEL.toFixed(8)}; ivec2 q=ivec2(floor(kg)); vec2 f=kg-vec2(q);
  float A=hh(q),B=hh(q+ivec2(1,0)),C=hh(q+ivec2(0,1)),E=hh(q+ivec2(1,1)); bool ats=f.x+f.y<1.; float y=ats?A+(B-A)*f.x+(C-A)*f.y:E+(C-E)*(1.-f.x)+(B-E)*(1.-f.y);
  vec3 nA=nn(q),nB=nn(q+ivec2(1,0)),nC=nn(q+ivec2(0,1)),nE=nn(q+ivec2(1,1)); vNw=ats?nA+(nB-nA)*f.x+(nC-nA)*f.y:nE+(nC-nE)*(1.-f.x)+(nB-nE)*(1.-f.y);
  float b0,w0,jl0=texture2D(uPt,w/${UK}.+.5).r,tj=tonjol(w,ramai(w),b0,w0)*smoothstep(.3,.72,jl0)*kering(w)*(1.-smoothstep(.78,.98,length(position.xz)/${L.toFixed(1)}));
  vec3 transformed=vec3(w.x,y+tj,w.y);`;
const jarakJalur=(D,x,z)=>{let u=(x+UK/2)/SEL,v=(z+UK/2)/SEL;const i=u|0,j=v|0,o=j*N+i,d=D.dj;if(i<0||j<0||i>N-2||j>N-2)return 99;u-=i;v-=j;return(d[o]*(1-u)+d[o+1]*u)*(1-v)+(d[o+N]*(1-u)+d[o+N+1]*u)*v;};
// versi hitungan biasa, untuk telapak kaki
export function tonjol(D,x,z){ if(!data)return 0; const m=1-halus(1.7,2.7,jarakJalur(D,x,z));if(m<=0)return 0;
  const t=U.uDet.value.image,W=t.width,a=(p,q)=>t.data[((((q*W|0)%W+W)%W)*W+((p*W|0)%W+W)%W)*4+3]/255,wt=.652+(.518-.652)*U.uBasah.value,kr=1-halus(wt-.05,wt-.012,a(x*.031+.17,z*.031+.17)*.75+a(x*.11,z*.11)*.25); if(kr<=0)return 0;
  const k=((((z/PETAK*S)|0)%S+S)%S)*S+(((x/PETAK*S)|0)%S+S)%S,r=halus(.4,.6,a(x*.013+.21,z*.013+.21)); return m*kr*(data[k*4]/255*T_TANAH+(data[k*4+2]/255<=.22+.55*r?data[k*4+1]/255:0)*T_BATU); }
