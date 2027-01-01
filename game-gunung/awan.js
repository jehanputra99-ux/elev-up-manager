// Lautan awan: satu permukaan bergelombang yang benar-benar punya tinggi. Bentuk gumpalan dihitung sekali di awal menjadi
// satu peta berulang (4,7 km), jadi tiap gambar cukup membacanya. Cincin digambar dari yang terjauh supaya tumpukannya benar
// tanpa menulis kedalaman.
import * as THREE from 'three';
const S=512, LEBAR=4760, H=135; let peta=null, asal=null;
const hl=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// R: kerapatan (menentukan di mana awan menutup), G: tinggi gumpalan 0 sampai 1. Semua skala kelipatan bulat supaya sambungannya rapi
function buatPeta(det){ if(asal===det&&peta)return peta; peta?.dispose(); asal=det; const W=det.image.width,D=det.image.data,am=(u,v,c)=>{u=(u-Math.floor(u))*W;v=(v-Math.floor(v))*W;const i=u|0,j=v|0,a=u-i,b=v-j,i1=(i+1)%W,j1=(j+1)%W;return((D[(j*W+i)*4+c]*(1-a)+D[(j*W+i1)*4+c]*a)*(1-b)+(D[(j1*W+i)*4+c]*(1-a)+D[(j1*W+i1)*4+c]*a)*b)/255;}, kubah=(u,v)=>{const b=1-am(u,v,2);return 1-b*b;};
  let n=S,d=new Float32Array(S*S*2); for(let j=0;j<S;j++)for(let i=0;i<S;i++){ const u=(i+.5)/S,v=(j+.5)/S,a=am(u,v,3)*.62+am(u*4+.37,v*4+.37,3)*.38,s=hl(.36,.66,a),gx=u+(am(u*5,v*5,0)-.5)*.0315,gy=v+(am(u*5+.5,v*5+.5,0)-.5)*.0315,k=(j*S+i)*2; d[k]=a; d[k+1]=.12+.34*s+kubah(gx,gy)*.36*(.35+.65*s)+kubah(gx*2+.21,gy*2+.21)*.18; }
  const mip=[]; for(;;){ const h=new Uint16Array(d.length);for(let i=0;i<d.length;i++)h[i]=THREE.DataUtils.toHalfFloat(d[i]);mip.push({data:h,width:n,height:n}); if(n===1)break; const m=n>>1,e=new Float32Array(m*m*2);for(let j=0;j<m;j++)for(let i=0;i<m;i++)for(let c=0;c<2;c++)e[(j*m+i)*2+c]=(d[(j*2*n+i*2)*2+c]+d[(j*2*n+i*2+1)*2+c]+d[((j*2+1)*n+i*2)*2+c]+d[((j*2+1)*n+i*2+1)*2+c])/4; d=e;n=m; }
  peta=new THREE.DataTexture(mip[0].data,S,S,THREE.RGFormat,THREE.HalfFloatType);peta.mipmaps=mip;peta.generateMipmaps=false;peta.wrapS=peta.wrapT=THREE.RepeatWrapping;peta.magFilter=THREE.LinearFilter;peta.minFilter=THREE.LinearMipmapLinearFilter;peta.anisotropy=4;peta.needsUpdate=true;return peta; }
const BACA=`uniform sampler2D tAw; vec2 gumpal(vec2 g){ float t=mix(.60,.36,uLaut),c=smoothstep(t-.03,t+.10,g.x); return vec2(c*g.y,c); }
`;
export function buatLautan({U,UMUM,KABUT,AKHIR,y,rinci}){ const [A,B]=rinci?[512,120]:[320,76],P=new Float32Array((A+1)*(B+1)*3),I=[]; for(let j=0;j<=B;j++){const r=560*Math.pow(9200/560,j/B);for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,k=(j*(A+1)+i)*3;P[k]=Math.cos(a)*r;P[k+2]=Math.sin(a)*r;}} for(let j=B-1;j>=0;j--)for(let i=0;i<A;i++){const k=j*(A+1)+i;I.push(k+A+1,k+1,k+A+2,k,k+1,k+A+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(I);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...U,tAw:{value:buatPeta(U.uDet.value)}},
    vertexShader:UMUM+BACA+`varying vec3 vWp;varying float vH; void main(){ vec4 w=modelMatrix*vec4(position,1.); float r=length(w.xz); vH=gumpal(textureLod(tAw,(w.xz+vec2(uT*3.,uT*1.2))/${LEBAR}.,1.).rg).x; w.y+=vH*${H}.*smoothstep(600.,1300.,r)-(r*r)*2.2e-7; vWp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:UMUM+KABUT+BACA+`varying vec3 vWp;varying float vH;
      void main(){ float r=length(vWp.xz),tp=(1.-smoothstep(7200.,9000.,r))*smoothstep(8.,80.,cameraPosition.y-${y.toFixed(1)})*min(1.,.35+uLaut)*smoothstep(580.,1080.,r+(vH-.4)*420.); if(tp<.004)discard;
        vec2 p=vWp.xz+vec2(uT*3.,uT*1.2),k=p/${LEBAR}.; vec2 q=gumpal(texture2D(tAw,k).rg); float a=q.y*tp; if(a<.004)discard;
        vec3 v=vWp-cameraPosition; float d=length(v),e=14.+d*.007,dk=exp(-d*.00018); vec3 u=v/d;
        // kemiringan gumpalan besar dari peta, gumpalan kecil dari peta relief
        vec4 rf=texture2D(uDn,p*.0019+.4)-.5; vec2 gr=vec2(gumpal(texture2D(tAw,k+vec2(e/${LEBAR}.,0.)).rg).x,gumpal(texture2D(tAw,k+vec2(0.,e/${LEBAR}.)).rg).x)-q.x; vec3 n=normalize(vec3(-gr.x*${H}./e-(rf.x*.55+rf.z*.75)*dk,1.15,-gr.y*${H}./e-(rf.y*.55+rf.w*.75)*dk));
        vec3 s=normalize(vec3(uSun.x,0.,uSun.z)+vec3(1e-4,clamp(uSun.y,.2,.62),0.)); float t=dot(n,s)*.5+.5, lk=smoothstep(.04,.62,q.x), sm=max(dot(u,uSun),0.);
        // dua undakan lembut seperti awan lukisan: teduh di lekuk, terang di sisi matahari
        float li=smoothstep(.40,.62,t)*.5+smoothstep(.62,.9,t)*.5; li*=.25+.75*lk; li*=.72+.28*smoothstep(.45,.62,texture2D(uDet,p*.00052+.13).a+(lk-.5)*.12);
        vec3 td=mix(uZen*.46+uHor*.12,uHor*.42+uZen*.26,lk), tr=uSunC*.46+uHor*.42; vec3 c=mix(td,tr,li)+uSunC*pow(sm,10.)*(.10+.22*(1.-lk))*(1.-uNight);
        float f=1.-exp(-d*(.00006+uFog*.16)); c=mix(c,langit(normalize(vec3(u.x,.02,u.z))),min(f,.86));
        gl_FragColor=vec4(c,a*.97);${AKHIR}}`});
  const o=new THREE.Mesh(g,m);o.position.y=y;o.renderOrder=3;o.frustumCulled=false;return o; }
