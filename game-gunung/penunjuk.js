// Penunjuk di tepi layar: ke mana teman dan tanda lokasi berada.
import * as THREE from 'three';
export const TANDA={ sini:{n:'Ke sini',g:'<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>'}, air:{n:'Ada air',g:'<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z"/>'}, tolong:{n:'Butuh bantuan',g:'<path d="M12 4l9 16H3zM12 10v4M12 17v.2"/>'} };
const V=new THREE.Vector3(), PANAH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l10 8-10 8z" fill="currentColor"/></svg>';
export class Penunjuk{
  constructor(wadah){ this.wadah=wadah;this.e=new Map();this.tanda=new Map(); }
  pasang(id,d){ this.tanda.set(id,{...d,w:performance.now()+60e3}); }
  buang(id){ this.tanda.delete(id); }
  kosong(){ this.tanda.clear();this.gambar([]); }
  // l: { id, n, x, y, z, lemas, tampak } tampak = label namanya sudah terlihat di layar
  maju(cam,P,D,teman,lebar,tinggi,sentuh,nama){
    const kini=performance.now(),l=[]; for(const [id,t] of this.tanda){ if(t.w<kini){this.tanda.delete(id);continue;} l.push({id:'t'+id,j:t.t,n:TANDA[t.t].n+(nama(id)?', '+nama(id):''),x:t.x,y:D.tinggi(t.x,t.z)+1.6,z:t.z}); } for(const t of teman)if(!t.tampak)l.push(t);
    const atas=sentuh?100:150,bawah=Math.max(atas+40,Math.min(tinggi*.55,tinggi-(sentuh?200:120))),sisi={kiri:[],kanan:[],dalam:[]};
    for(const o of l){ o.jr=Math.hypot(o.x-P.x,o.z-P.z); if(o.j&&o.jr<4)continue; V.set(o.x,o.y,o.z).applyMatrix4(cam.matrixWorldInverse); const belakang=V.z>-.1,kanan=V.x>0; V.applyMatrix4(cam.projectionMatrix); const px=(V.x*.5+.5)*lebar,py=(-V.y*.5+.5)*tinggi;
      if(!belakang&&px>50&&px<lebar-50){o.px=px;o.py=Math.min(tinggi*.62,Math.max(sentuh?70:110,py));sisi.dalam.push(o);}else{o.py=belakang?(atas+bawah)/2:Math.min(bawah,Math.max(atas,py));sisi[kanan?'kanan':'kiri'].push(o);} }
    const muat=Math.max(2,Math.floor((bawah-atas)/28)+1),hasil=sisi.dalam; for(const s of['kiri','kanan']){ const q=sisi[s].sort((a,b)=>!!(b.j||b.lemas)-!!(a.j||a.lemas)||a.jr-b.jr).slice(0,muat).sort((a,b)=>a.py-b.py); let y=atas-28;for(const o of q){o.py=Math.max(o.py,y+28);y=o.py;} let b=bawah;for(let i=q.length-1;i>=0;i--){q[i].py=Math.min(q[i].py,b);b=q[i].py-28;} for(const o of q)o.s=s; hasil.push(...q); }
    this.gambar(hasil); }
  gambar(l){ const ada=new Set(); for(const o of l){ ada.add(o.id);let e=this.e.get(o.id); if(!e){e=document.createElement('div');e.innerHTML=PANAH+'<b></b><span></span>';this.wadah.append(e);this.e.set(o.id,e);}
      const k='tj '+(o.s||'dalam')+(o.j?' tanda '+o.j:'')+(o.lemas?' lemas':''); if(e.className!==k){e.className=k;e.firstChild.outerHTML=o.j?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TANDA[o.j].g}</svg>`:PANAH;}
      const [,b,s]=e.children,j=Math.round(o.jr)+' m'; if(b.textContent!==o.n)b.textContent=o.n; if(s.textContent!==j)s.textContent=j; e.style.transform=o.s?`translateY(${o.py.toFixed(1)}px) translateY(-50%)`:`translate(${o.px.toFixed(1)}px,${o.py.toFixed(1)}px) translate(-50%,-100%)`; }
    for(const [id,e] of this.e)if(!ada.has(id)){e.remove();this.e.delete(id);} }
}
