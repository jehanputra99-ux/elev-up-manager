// Badai malam: jadwal petir, cahaya kilat, dan guntur yang menyusul sesuai jarak.
// Jadwal dihitung dari jam permainan, dan jam itu sama untuk satu room, jadi semua orang melihat petir yang sama pada saat yang sama.
// Kilat selalu satu cahaya yang memudar, tidak berkedip-kedip, dan lebih redup kalau perangkat meminta gerak dikurangi.
import * as THREE from 'three';
import { KILAT } from './dunia.js';
const PETAK=.3, acak=(n,k)=>{const x=Math.sin(n*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
export class Badai{
  constructor(tenang){ this.tenang=tenang;this.bersih(); }
  bersih(){ this.petak=null;this.tunda=[];this.bunyi=[];this.t=9;this.kuat=0;this.terang=0;KILAT.uKl.value=0; }
  sambar(n){ const j=500+acak(n,3)**1.6*2700,a=acak(n,2)*6.2832; this.dekat=1-(j-500)/2700;this.t=0;this.kuat=.5+.5*this.dekat; KILAT.uKd.value.set(Math.sin(a),Math.cos(a),acak(n,5),j); this.bunyi.push({t:j/343,dekat:this.dekat,x:Math.sin(a),z:Math.cos(a)}); return j; }
  // malam 0..1; id: angka gunung; guntur(dekat, x, z) dipanggil saat suaranya sampai
  maju(dt,aktif,malam,hujan,jam,id,guntur){
    if(!aktif){ if(this.petak!==null||this.t<9)this.bersih(); return; }
    const p=Math.floor(((jam+12)%24)/PETAK); if(p!==this.petak){ const n=p+id*97; if(this.petak!==null&&malam>.6&&hujan>.4&&acak(n,1)<.74)this.tunda.push({n,t:acak(n,4)*4.2}); this.petak=p; }
    for(const e of this.tunda)if((e.t-=dt)<=0)this.sambar(e.n); this.tunda=this.tunda.filter(e=>e.t>0);
    for(const e of this.bunyi)if((e.t-=dt)<=0)guntur(e.dekat,e.x,e.z); this.bunyi=this.bunyi.filter(e=>e.t>0);
    this.t+=dt; const naik=this.tenang?.3:.05,u=this.t<naik?this.t/naik:Math.exp(-(this.t-naik)/(this.tenang?.5:.3)); this.terang=this.t>3?0:u*this.kuat*(this.tenang?.4:1); KILAT.uKl.value=this.terang; }
  // dipanggil setelah warna langit dihitung: kabut, tanah, dan pohon ikut terang sesaat
  sinari(U,sun,hemi){ const k=this.terang;if(k<.002)return; U.uHor.value.add(B.setRGB(.045,.058,.092).multiplyScalar(k));U.uZen.value.add(B.setRGB(.026,.036,.066).multiplyScalar(k)); hemi.color.add(B.setRGB(.27,.34,.54).multiplyScalar(k));sun.color.add(B.setRGB(.5,.64,1.).multiplyScalar(k)); }
}
const B=new THREE.Color();
