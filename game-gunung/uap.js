// Uap bervolume: tiap kepulan adalah ruang berisi, bukan gambar tempelan. Kartu grafis menelusuri isinya sedikit demi sedikit,
// jadi uap bergulung, menebal dan menipis, tembus cahaya matahari, dan kena sorot senter. Mutu Ringan tidak memakainya.
import * as THREE from 'three';
import { U, UMUM, KABUT, KAIT } from './dunia.js';
import { rng } from './bentuk.js';
let gulung=null; // derau tiga dimensi yang menyambung di semua sisi
function buatGulung(){ if(gulung)return gulung; const n=32,d=new Uint8Array(n**3),R=rng(77),L=[4,8,16].map(k=>({k,v:Float32Array.from({length:k**3},()=>R())})),h=t=>t*t*(3-2*t),B=[.55,.3,.15];
  const ambil=({k,v},x,y,z)=>{const X=x*k/n,Y=y*k/n,Z=z*k/n,i=X|0,j=Y|0,l=Z|0,a=h(X-i),b=h(Y-j),c=h(Z-l),g=(p,q,r)=>v[(r%k)*k*k+(q%k)*k+p%k],m=(p,q,t)=>p+(q-p)*t;return m(m(m(g(i,j,l),g(i+1,j,l),a),m(g(i,j+1,l),g(i+1,j+1,l),a),b),m(m(g(i,j,l+1),g(i+1,j,l+1),a),m(g(i,j+1,l+1),g(i+1,j+1,l+1),a),b),c);};
  for(let z=0,o=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,o++){let s=0;L.forEach((q,i)=>s+=ambil(q,x,y,z)*B[i]);d[o]=Math.min(255,Math.max(0,((s-.5)*1.7+.5)*255));}
  const t=gulung=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t; }
export const senter={ uSnP:{value:new THREE.Vector3()},uSnA:{value:new THREE.Vector3(0,0,1)},uSnK:{value:0} };
const VS='varying vec3 vWp;void main(){vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
// uP: letak dasar dan tinggi; uB: jari-jari bawah, atas, condong angin, setengah lebar kotak; uS: kepekatan, laju naik, rapat gulungan, benih
const FS=UMUM+KABUT+`precision highp sampler3D; varying vec3 vWp; uniform sampler3D uGl; uniform sampler2D tBz; uniform vec2 uNf; uniform float uBi,uAda,uSnK; uniform vec4 uP,uB,uS; uniform vec3 uHgt,uSnP,uSnA;
float isi(vec3 p,bool rinci){ float y=p.y/uP.w; if(y<=0.||y>=1.)return 0.; vec2 c=vec2((.35+min(uWind,1.)*.65)*uB.z*pow(y,1.5),sin(uT*.5+uS.w+y*4.)*uB.x*.35*y); float r=mix(uB.x,uB.y,pow(y,.75)),e=1.-length(p.xz-c)/r; if(e<=0.)return 0.;
  vec3 q=p*uS.z+vec3(uS.w,-uT*uS.y*uS.z,uS.w*.37); float n=texture(uGl,q).r; if(e*.95+n*1.25<.62)return 0.; if(rinci)n=n*.66+texture(uGl,q*2.3+vec3(0.,-uT*uS.y*uS.z*.5,.3)).r*.34;
  return smoothstep(.0,.42,e*.95+n*1.25-.88-y*.16)*smoothstep(0.,.05,y)*(1.-smoothstep(.4,1.,y)); }
void main(){ vec3 rd=normalize(vWp-cameraPosition),o=cameraPosition-uP.xyz; vec3 iv=1./(rd+vec3(1e-5)),a=(vec3(-uB.w,0.,-uB.w)-o)*iv,b=(vec3(uB.w,uP.w,uB.w)-o)*iv,mn=min(a,b),mx=max(a,b); float t0=max(max(mn.x,mn.y),max(mn.z,.05)),t1=min(mx.x,min(mx.y,mx.z));
  // persempit ke tabung miring yang benar-benar berisi uap, supaya langkahnya rapat dan halus
  float mr=(.35+min(uWind,1.)*.65)*uB.z/uP.w,Rj=uB.y+mr*uP.w*.16+uB.x*.36; vec2 os=vec2(o.x-mr*o.y,o.z),ds=vec2(rd.x-mr*rd.y,rd.z); float qa=dot(ds,ds)+1e-6,qb=dot(os,ds),qc=dot(os,os)-Rj*Rj,qd=qb*qb-qa*qc; if(qd<=0.)discard; qd=sqrt(qd); t0=max(t0,(-qb-qd)/qa); t1=min(t1,(-qb+qd)/qa);
  if(uBi>.5){ float d=texture2D(tBz,gl_FragCoord.xy/vec2(textureSize(tBz,0))).r,z=uNf.x*uNf.y/(uNf.y-d*(uNf.y-uNf.x)); t1=min(t1,z/max(dot(rd,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])),.1)); }
#ifdef TENGAH
  { float z=max(-qb/qa,.1)*max(dot(rd,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])),.1); gl_FragDepth=clamp(uNf.y*(z-uNf.x)/(z*(uNf.y-uNf.x)),0.,1.); }
#endif
  if(t1<=t0)discard; float st=(t1-t0)/float(LK),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=t0+st*(.15+g*.7); float T=1.; vec3 C=vec3(0.); float malam=step(uSun.y,-.06); vec3 L=mix(uSun,uMoon,malam); vec3 LC=mix(uSunC*sinar(uP.xyz+vec3(0.,uP.w*.6,0.)),vec3(.05,.07,.12),malam); float mu=max(dot(rd,L),0.),fase=.34+pow(mu,5.)*1.15+pow(mu,40.)*.8; vec3 A=uHor*.86+uZen*.2+vec3(.004,.006,.01); float pj=1./uB.y;
  for(int i=0;i<LK;i++){ vec3 p=o+rd*t; float d=isi(p,true); if(d>.01){ float y=p.y/uP.w; float te=exp(-isi(p+L*mix(uB.x,uB.y,y)*.55,false)*1.7-d*.35); vec3 c=LC*fase*(te*.95+.05)+A*(.72+.28*y)+uHgt*(1.-y)*(1.-y);
      if(uSnK>.01){ vec3 w=p+uP.xyz-uSnP; float l=length(w); c+=vec3(1.,.93,.78)*uSnK*smoothstep(.84,.95,dot(w/l,uSnA))/(1.+l*l*.05)*(.5+.5*te); }
      float k=1.-exp(-d*uS.x*pj*st); C+=T*k*c; T*=1.-k; if(T<.02)break; } t+=st; }
  float al=(1.-T); if(al<.004)discard; C/=al; C=kabut(C,cameraPosition+rd*max(t0,.3)); al*=uAda; gl_FragColor=vec4(C,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb*=al; }`;
// Semeru meletup berkala: mengepul besar, lalu mereda
const letusan=t=>{const x=Math.min(1,Math.max(0,(Math.sin(t*.11)-.05)/.6));return x*x*(3-2*x);};
const kotak=new THREE.BoxGeometry(2,1,2).translate(0,.5,0);
export class Uap{
  constructor(Q){ this.g=new THREE.Group();this.a=[];this.Q=Q;this.lk=Q.tembus?(Q.px>=2?24:16):10;this.mati=!Q.tembus&&!Q.msaa; }
  // o: tinggi, bawah, atas, condong, pekat, laju, gulung, jauh (jarak terlihat), hangat (cahaya api atau lampu), lama (detik; kosong = terus)
  pasang(x,y,z,o){ if(this.mati)return null; const e={tinggi:1,bawah:.08,atas:.25,condong:.2,pekat:3,laju:.4,gulung:.6,jauh:30,hangat:null,lama:0,ada:0,...o}; const B=e.atas*1.05+e.condong+e.bawah*.4;
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:!this.Q.tembus,side:THREE.BackSide,defines:this.Q.tembus?{LK:this.lk}:{LK:this.lk,TENGAH:1},uniforms:{...U,...senter,uGl:{value:buatGulung()},uAda:{value:0},uP:{value:new THREE.Vector4(x,y,z,e.tinggi)},uB:{value:new THREE.Vector4(e.bawah,e.atas,e.condong,B)},uS:{value:new THREE.Vector4(e.pekat,e.laju,e.gulung,(x*7.3+z*3.1)%50)},uHgt:{value:new THREE.Vector3()}},vertexShader:VS,fragmentShader:FS,
      // garis tinta di belakang uap ikut memudar: kadar alfa layar dikurangi dua kali setebal uapnya
      blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquationAlpha:THREE.ReverseSubtractEquation,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor});
    e.o=new THREE.Mesh(kotak,m);e.o.position.set(x,y,z);e.o.scale.set(B,e.tinggi,B);e.o.renderOrder=6;e.o.visible=false;e.o.onBeforeRender=()=>KAIT.salin?.();this.g.add(e.o);this.a.push(e);e.x=x;e.y=y;e.z=z;return e; }
  pindah(e,x,y,z){ if(!e)return;e.x=x;e.y=y;e.z=z;e.o.position.set(x,y,z);e.o.material.uniforms.uP.value.set(x,y,z,e.tinggi); }
  maju(dt,p,sn){ senter.uSnK.value=sn&&sn.intensity>0?sn.intensity/70*1.5:0; if(senter.uSnK.value){senter.uSnP.value.copy(sn.position);senter.uSnA.value.copy(sn.target.position).sub(sn.position).normalize();}
    const mlm=U.uNight.value; for(let i=this.a.length-1;i>=0;i--){ const e=this.a[i],u=e.o.material.uniforms; if(e.lama&&(e.lama-=dt)<=0){this.lepas(i);continue;} const d=Math.hypot(p.x-e.x,p.y-e.y,p.z-e.z),mau=(e.lama?Math.min(1,e.lama/1.6):1)*(1-Math.min(1,Math.max(0,(d-e.jauh*.7)/(e.jauh*.3)))); e.ada+=(mau-e.ada)*Math.min(1,dt*(e.lama?2.5:4));
      const lt=e.letus?letusan(U.uT.value):1; e.o.visible=e.ada*lt>.01;u.uAda.value=e.ada*lt; if(e.letus)u.uP.value.w=e.tinggi*(.45+.55*lt);if(e.hangat)u.uHgt.value.set(...e.hangat).multiplyScalar(e.api?1:mlm); } }
  lepas(i){ const e=this.a[i];e.o.removeFromParent();e.o.material.dispose();this.a.splice(i,1); }
  buang(){ while(this.a.length)this.lepas(0);this.g.removeFromParent(); }
}
