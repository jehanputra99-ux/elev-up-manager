// Jalur gambar HD: MSAA, oklusi ambien, bloom, berkas cahaya, warna film, FXAA + penajaman, pantulan air.
import * as THREE from 'three';
import { U, KABUT, UMUM, KAIT } from './dunia.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', tri=new THREE.BufferGeometry();
tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)); tri.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));
const layar=new THREE.Mesh(tri); layar.frustumCulled=false; const ds=new THREE.Scene(); ds.add(layar); const dc=new THREE.Camera();
const mat=(uni,fs,x={})=>new THREE.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(uni).map(([k,v])=>[k,{value:v}])),vertexShader:VS,fragmentShader:'varying vec2 u;\n'+fs,depthTest:false,depthWrite:false,toneMapped:false,...x});
const V2=()=>new THREE.Vector2();
const DALAM=`uniform sampler2D tD;uniform vec2 nf,iv,px;float Z(vec2 q){float d=texture2D(tD,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));} vec3 Ps(vec2 q){q=(floor(q/px+.01)+.5)*px;float z=Z(q);return vec3((q*2.-1.)*iv*z,-z);}`;
export class Pipa{
  constructor(ren){ this.ren=ren; this.skala=1; this.rt=[]; this.n=0;
    this.mAO=mat({tD:null,nf:V2(),iv:V2(),px:V2()},DALAM+`void main(){ float z=Z((floor(u/px+.01)+.5)*px); if(z>150.){gl_FragColor=vec4(1.,z,0.,1.);return;} vec3 P=Ps(u),a=Ps(u+vec2(px.x,0.))-P,b=P-Ps(u-vec2(px.x,0.)),c=Ps(u+vec2(0.,px.y))-P,d=P-Ps(u-vec2(0.,px.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=.55+z*.022, r0=min(R/(z*iv.y)*.5,.14), g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), o=0.; for(int i=0;i<LK;i++){ float t=(float(i)+g)/float(LK),s=(float(i)+g)*2.39996; vec3 S=Ps(u+vec2(cos(s)*iv.y/iv.x,sin(s))*r0*sqrt(t))-P; float l=length(S)+1e-4; o+=max(0.,dot(N,S)/l-.14-z*.0012)*(1.-smoothstep(R*.6,R*1.7,l)); }
      gl_FragColor=vec4(mix(clamp(1.-o/float(LK)*2.5,0.,1.),1.,smoothstep(70.,150.,z)),z,0.,1.); }`,{defines:{LK:10}});
    this.mBl=mat({t:null,px:V2()},`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,u);float s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=texture2D(t,u+(vec2(float(i),float(j))-1.5)*px).rg;float k=1./(.02+abs(q.g-c.g)/(c.g*.06+.05));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
    this.mDn=mat({t:null,px:V2(),aw:0},`uniform sampler2D t;uniform vec2 px;uniform float aw;vec3 A(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(30.));if(aw>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,2.2,l);c/=1.+l*.12;}return c;}void main(){gl_FragColor=vec4(A(vec2(0.))*.2+(A(vec2(-1.,-1.))+A(vec2(1.,-1.))+A(vec2(-1.,1.))+A(vec2(1.,1.)))*.2,1.);}`);
    this.mUp=mat({t:null,px:V2()},`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*.85,1.);}`,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
    this.mRy=mat({tD:null,t:null,sp:V2(),k:0},`uniform sampler2D tD,t;uniform vec2 sp;uniform float k;void main(){vec2 d=(sp-u)/22.*.85,q=u;float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));q+=d*g;vec3 s=vec3(0.);float w=1.;for(int i=0;i<22;i++){if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.&&texture2D(tD,q).r>.99999)s+=min(texture2D(t,q).rgb,vec3(3.))*w*smoothstep(.75,.0,length(q-sp));w*=.95;q+=d;}gl_FragColor=vec4(s/22.*k,1.);}`);
    this.mAk=mat({tD:null,nf:V2(),iv:V2(),px:V2(),tb:1,t:null,ao:null,bl:null,ry:null,ex:1,ka:1,kb:.1,wt:0,ml:0},DALAM+`uniform sampler2D t,ao,bl,ry;uniform float tb,ex,ka,kb,wt,ml;
      vec3 film(vec3 c){ mat3 a=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)),b=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); c=a*(c*ex/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(b*c,0.,1.); }
      float garis(){ // garis tinta: siluet dan lekuk benda
        float tn=texture2D(t,u).a; if(tn<.3)return 0.; vec2 q=(floor(u/px+.01)+.5)*px; float z=Z(q); if(z>95.)return 0.; vec2 e=px*tb; float a=Z(q+vec2(e.x,0.)),b=Z(q-vec2(e.x,0.)),c=Z(q+vec2(0.,e.y)),d=Z(q-vec2(0.,e.y)); float jh=max(max(a,b),max(c,d))-z, ku=step(.75,tn);
        float g=smoothstep(.8,1.2,jh/mix(1.1+z*.05,.13+z*.03,ku))*mix(.6,.95,ku); float lk=(abs(1./a+1./b-2./z)+abs(1./c+1./d-2./z))*z; g=max(g,ku*smoothstep(.012,.035,lk)*.6*(1.-smoothstep(9.,20.,z))); return g*(1.-smoothstep(28.,95.,z)); }
      void main(){ vec3 c=texture2D(t,u).rgb; float o=mix(1.,texture2D(ao,u).r,ka); float l=dot(c,vec3(.3,.6,.1)); c*=mix(vec3(o),vec3(1.),smoothstep(1.2,4.,l)*.6); float gr=garis(); c=mix(c,c*.13+vec3(.006,.003,.003),gr); c+=texture2D(bl,u).rgb*kb+texture2D(ry,u).rgb; c=film(c);
        float y=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(y),c,1.0-ml*.15); c=mix(c,c*c*(3.-2.*c),.10); c+=mix(vec3(.018,.010,.014),vec3(.012,.004,-.012),smoothstep(.05,.7,y)); vec2 q=u-.5; c*=1.-dot(q,q)*.30; c=max(c,0.);
        c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006; gl_FragColor=vec4(c,1.); }`);
    this.mFx=mat({t:null,px:V2(),tj:.25},`uniform sampler2D t;uniform vec2 px;uniform float tj;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}void main(){ vec3 m=texture2D(t,u).rgb,a=texture2D(t,u+vec2(-px.x,-px.y)).rgb,b=texture2D(t,u+vec2(px.x,-px.y)).rgb,c=texture2D(t,u+vec2(-px.x,px.y)).rgb,d=texture2D(t,u+px).rgb; float lm=L(m),la=L(a),lb=L(b),lc=L(c),ld=L(d),mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));
      vec3 o=m; if(mx-mn>max(.035,mx*.11)){ vec2 g=vec2(-((la+lb)-(lc+ld)),((la+lc)-(lb+ld))); float r=max((la+lb+lc+ld)*.03125,.0078),k=1./(min(abs(g.x),abs(g.y))+r); g=clamp(g*k,-6.,6.)*px; vec3 A=.5*(texture2D(t,u+g*(1./3.-.5)).rgb+texture2D(t,u+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,u-g*.5).rgb+texture2D(t,u+g*.5).rgb); float q=L(B); o=(q<mn||q>mx)?A:B; }
      vec3 s=o-(a+b+c+d)*.25; o+=clamp(s*tj,-.05,.05); gl_FragColor=vec4(o,1.); }`);
    this.hitam=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);this.hitam.needsUpdate=true;this.putih=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);this.putih.needsUpdate=true;
    // pantulan danau
    this.pR=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}); this.kc=new THREE.PerspectiveCamera(); KAIT.salin=()=>this.salin(); }
  // salin warna dan kedalaman yang sudah tergambar (sebelum air) langsung di kartu grafis, sekali per bingkai
  salin(){ const R=this.ren,A=this.adegan,B=this.bias; if(!B||R.getRenderTarget()!==A||this.nS===this.n)return; this.nS=this.n; const gl=R.getContext(),a=R.properties.get(A).__webglMultisampledFramebuffer,b=R.properties.get(B).__webglFramebuffer; if(!a||!b){U.uBi.value=0;return;} R.state.bindFramebuffer(gl.READ_FRAMEBUFFER,a);R.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b);gl.blitFramebuffer(0,0,A.width,A.height,0,0,A.width,A.height,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);R.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,a); }
  ukur(w,h,Q,skala=this.skala){ this.Q=Q;this.skala=skala; const px=ren_px(Q); const W=Math.max(2,Math.round(w*px*skala)),H=Math.max(2,Math.round(h*px*skala)); if(this.W===W&&this.H===H&&this.sm===Q.msaa)return; this.W=W;this.H=H;this.sm=Q.msaa; this.rt.forEach(r=>{r.depthTexture?.dispose();r.dispose();});this.rt=[]; const b=(w,h,o={})=>{const r=new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});this.rt.push(r);return r;};
    this.adegan=b(W,H,{samples:Q.msaa,depthBuffer:true,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)}); this.bias=null;if(Q.tembus&&Q.msaa){this.bias=b(W,H,{depthBuffer:true,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)});this.ren.initRenderTarget(this.bias);U.tBg.value=this.bias.texture;U.tBz.value=this.bias.depthTexture;} this.ao1=b(W/2,H/2);this.ao2=b(W/2,H/2); this.bl=[];for(let i=1;i<=Q.bloom;i++)this.bl.push(b(W>>i,H>>i)); this.ry=b(W/4,H/4);this.ldr=b(W,H,{type:THREE.UnsignedByteType}); const s=Q.pantul||.3;this.pR.setSize(Math.max(2,W*s|0),Math.max(2,H*s|0)); }
  lukis(m,t){ layar.material=m;this.ren.setRenderTarget(t);this.ren.render(ds,dc); }
  pantulan(sc,cam,D,sembunyi){ // cermin datar di danau terdekat, dirender kecil
    const M=D.ma?.uniforms; if(!M)return; let d=null,b=1e9; for(const q of D.danau){const j=Math.hypot(cam.position.x-q.x,cam.position.z-q.z)-q.r;if(j<b){b=j;d=q;}} const y=d?.y, ok=this.Q.pantul&&d&&b<260&&cam.position.y>y+.05&&cam.position.y<y+170; M.pA.value=ok?1:0; M.pY.value=y??0; if(!ok)this.siapP=false; if(!ok||(this.n%2&&this.siapP))return; this.siapP=true;
    const c=this.kc,p=cam.position,f=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion); c.position.set(p.x,2*y-p.y,p.z); c.up.set(up.x,-up.y,up.z).negate(); c.up.set(-up.x,up.y,-up.z); c.lookAt(p.x+f.x,2*y-p.y-f.y,p.z+f.z); c.near=cam.near;c.far=cam.far; c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld();
    M.pM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-(y-.12)).applyMatrix4(c.matrixWorldInverse),cp=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=c.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]); cp.multiplyScalar(2/cp.dot(q)); e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;
    const v=sembunyi.map(o=>o&&o.visible); sembunyi.forEach(o=>o&&(o.visible=false)); this.ren.setRenderTarget(this.pR); this.ren.render(sc,c); sembunyi.forEach((o,i)=>o&&(o.visible=v[i])); M.pT.value=this.pR.texture; }
  render(sc,cam,ex){ const R=this.ren,Q=this.Q,A=this.adegan,s=(m,o)=>{for(const k in o)m.uniforms[k].value=o[k];return m;}, px=(t)=>new THREE.Vector2(1/t.width,1/t.height); this.n++;
    U.uBi.value=this.bias?1:0;U.uNf.value.set(cam.near,cam.far);R.setRenderTarget(A);R.render(sc,cam);U.uBi.value=0; const nf=new THREE.Vector2(cam.near,cam.far),t=Math.tan(cam.fov*Math.PI/360),iv=new THREE.Vector2(t*cam.aspect,t);
    if(Q.ao){ if(this.mAO.defines.LK!==Q.ao){this.mAO.defines.LK=Q.ao;this.mAO.needsUpdate=true;} this.lukis(s(this.mAO,{tD:A.depthTexture,nf,iv,px:px(A)}),this.ao1); this.lukis(s(this.mBl,{t:this.ao1.texture,px:px(this.ao1)}),this.ao2); }
    let sb=A; this.bl.forEach((b,i)=>{this.lukis(s(this.mDn,{t:sb.texture,px:px(sb),aw:i?0:1}),b);sb=b;}); R.autoClear=false; for(let i=this.bl.length-1;i>0;i--)this.lukis(s(this.mUp,{t:this.bl[i].texture,px:px(this.bl[i])}),this.bl[i-1]); R.autoClear=true;
    let ray=0; if(Q.sinar){ const v=U.uSun.value.clone().multiplyScalar(5000).add(cam.position).project(cam),h=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion).dot(U.uSun.value); ray=h>0?Math.min(1,h*1.6)*Math.max(0,1-Math.max(Math.abs(v.x),Math.abs(v.y))/1.9)*(.85-U.uNight.value*.85):0; if(ray>.01)this.lukis(s(this.mRy,{tD:A.depthTexture,t:A.texture,sp:new THREE.Vector2(v.x*.5+.5,v.y*.5+.5),k:ray*.24}),this.ry); }
    this.lukis(s(this.mAk,{tD:A.depthTexture,nf,iv,px:px(A),tb:Math.max(1,Math.round(A.height/720)),t:A.texture,ao:Q.ao?this.ao2.texture:this.putih,bl:this.bl[0].texture,ry:ray>.01?this.ry.texture:this.hitam,ex,kb:.075+U.uNight.value*.05,ka:.55,wt:U.uT.value,ml:U.uNight.value}),this.ldr);
    this.lukis(s(this.mFx,{t:this.ldr.texture,px:px(this.ldr),tj:this.skala<.95?.5:.28}),null); }
}
export const ren_px=Q=>Math.min(window.devicePixelRatio||1,Q.px);

/* Penjaga kelancaran: ukur waktu tiap bingkai, lalu naik-turunkan resolusi dan kerapatan rumput sendiri. */
export class Penjaga{
  constructor(ubah){ this.ubah=ubah;this.setel(); }
  setel(){ this.t=[];this.tk=0;this.atap=0;this.tenang=0;this.dulu=0;this.sia=0;this.patok=0; }
  // tingkat 0 = penuh. tiap tingkat lebih ringan dari sebelumnya
  static TK=[[1,1],[.9,.9],[.8,.75],[.7,.6],[.62,.45],[.55,.3]];
  catat(dt){ if(dt>.25)return; this.t.push(dt); if(this.t.length<50)return; const a=this.t.sort((x,y)=>x-y),med=a[25];this.t=[]; const M=Penjaga.TK.length-1;
    if(this.dulu){ // turun mutu tidak menambah laju: perangkat memang membatasi (misalnya hemat baterai 30 fps), jadi kembalikan ketajaman
      if(med>this.dulu*.94&&med>1/45&&med<1/27){if(++this.sia>=2){this.patok=med;this.tk=0;this.sia=0;this.ubah(1,1);}}else this.sia=0; this.dulu=0; }
    if(this.patok){ if(med>this.patok*1.18){this.patok=0;}else{this.fps=1/med;return;} }
    if(med>1/50&&this.tk<M){ this.dulu=med; const lompat=med>1/28?2:1; if(this.tenang&&this.tenang<14)this.atap=Math.min(M,this.tk+1); this.tk=Math.min(M,this.tk+lompat);this.tenang=0;this.ubah(...Penjaga.TK[this.tk]); }
    else if(med<1/56){ if(++this.tenang>=10&&this.tk>this.atap){this.tk--;this.tenang=1;this.ubah(...Penjaga.TK[this.tk]);} } this.fps=1/med; }
}
