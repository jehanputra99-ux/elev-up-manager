// Permukaan yang pernah dipakai: pinggiran kayu dan logam aus, gores halus, noda, dan percikan lumpur di sepatu.
// Tiap titik bangunan membawa letaknya di sisi benda dan setengah lebar sisi itu, jadi jarak ke pinggir diketahui persis. Hidup di mutu HD dan Ultra lewat uTbs.
import * as THREE from 'three';
// geo: bentuk dasar sebelum digeser; s: skala. Hasil per titik: (u, v, setengah lebar, setengah tinggi). Setengah lebar negatif = piringan
export function pinggir(geo,sx,sy,sz){ const p=geo.attributes.position,n=geo.attributes.normal,a=new Float32Array(p.count*4),q=geo.parameters,jenis=geo.type; if(jenis!=='BoxGeometry'&&jenis!=='CylinderGeometry')return a;
  for(let i=0;i<p.count;i++){ const x=p.getX(i)*sx,y=p.getY(i)*sy,z=p.getZ(i)*sz,nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
    if(jenis==='BoxGeometry'){ const X=q.width*sx/2,Y=q.height*sy/2,Z=q.depth*sz/2; a.set(nx>.9?[z,y,Z,Y]:ny>.9?[x,z,X,Z]:[x,y,X,Y],i*4); }
    else { const H=q.height*sy/2,r=Math.max(.001,(p.getY(i)>0?q.radiusTop:q.radiusBottom)); if(ny>.9)a.set([x/sx,z/sz,-r,1],i*4); else a.set([Math.atan2(p.getZ(i),p.getX(i))*r,y,9,H],i*4); } } return a; }
const DEPAN='varying vec4 vAu;';
export function aus(s){ s.vertexShader=s.vertexShader.replace('void main() {','attribute vec4 au;'+DEPAN+'\nvoid main() { vAu=au;');
  s.fragmentShader=s.fragmentShader.replace('void main() {',DEPAN+'float gNd=1.;\nvoid main() {').replace('/*warna*/',`/*warna*/
  if(uTbs>.5&&vAu.z!=0.){ vec2 p=vAu.xy+vOp.zx*vec2(.37,.21); float dj=length(vWp-cameraPosition),dk=1.-smoothstep(9.,22.,dj); if(dk>0.){
    float d=vAu.z<0.?-vAu.z-length(vAu.xy):min(vAu.z-abs(vAu.x),vAu.w-abs(vAu.y)); vec4 a=texture2D(uDet,p*.55),b=texture2D(uDet,p*2.3+.3); float lg=smoothstep(.62,1.,vKl);
    float tebal=min(min(abs(vAu.z),vAu.w)*.34,.028); // benda tipis ausnya ikut tipis
    float w=smoothstep(.0,.16,(1.-d/tebal)*.62+(a.r-.5)*1.5+(b.r-.5)*.9-.30)*dk*smoothstep(-.15,.1,a.a-.42);
    vec3 dalam=mix(diffuseColor.rgb*1.45+vec3(.085,.062,.036),mix(vec3(.24,.10,.045),vec3(.62),step(.52,b.g)),lg); diffuseColor.rgb=mix(diffuseColor.rgb,dalam,w*.72);
    // gores tipis searah panjang benda, noda lembap, dan debu yang mengumpul di dekat pinggir
    vec2 g=vAu.w>abs(vAu.z)?p.yx:p.xy; float gr=smoothstep(.655,.70,texture2D(uDet,vec2(g.x*.35,g.y*7.)).r)*smoothstep(.5,.6,texture2D(uDet,p*.8+.6).a); diffuseColor.rgb*=1.+gr*dk*.26*(1.-w);
    float nd=smoothstep(.55,.70,texture2D(uDet,p*.31+.13).a*.7+b.a*.3); diffuseColor.rgb*=1.-nd*dk*.17; gNd=mix(1.,(.35+.65*(1.-nd))*(.55+.9*smoothstep(.42,.58,b.r)),dk)*(1.-w*.4*(1.-lg)); } }`); }
// lumpur kering di sepatu dan ujung celana
export const lumpur=s=>{ s.fragmentShader=s.fragmentShader.replace('/*warna*/',`/*warna*/
  if(uTbs>.5&&vOp.y<.34){ float n=texture2D(uDet,vOp.xy*1.9+vOp.z*2.3).a*.6+texture2D(uDet,vOp.zy*5.1+vOp.x).r*.4; float l=smoothstep(.0,.07,n-.47-vOp.y*.42); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.105,.058)*(1.-uBasah*.35),l*.72); }`); };
