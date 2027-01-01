// Jejak teman: menebak posisi teman saat ini dari kabar yang datang tidak teratur.
// Tiap kabar membawa jam pengirim, jadi naik turunnya internet bisa dipisahkan dari gerak aslinya.
const MAJU_MAKS=320, sudut=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export class Jejak{
  constructor(){ this.kosong(); }
  kosong(){ this.b=[];this.sel=[];this.tunda=60; }
  // p: [x,z,dy,yaw,v,sikap,jam pengirim,lirik,tunduk]; lirik dan tunduk: arah pandang terhadap badan, untuk senter dan busur; w: jam di sini saat kabar tiba
  tambah(p,w){ const ts=p[6]??w, s=w-ts; if(this.sel.length&&Math.abs(s-this.sel.at(-1))>4000)this.kosong(); this.sel.push(s); if(this.sel.length>50)this.sel.shift(); const dasar=Math.min(...this.sel);
    // jeda secukupnya: mengikuti telatnya kabar akhir-akhir ini, bukan angka tetap
    const urut=this.sel.slice(-30).map(v=>v-dasar).sort((a,b)=>a-b),mau=Math.min(260,urut[Math.floor(urut.length*.8)]+15); this.tunda+=(mau-this.tunda)*(mau>this.tunda?.3:.06); this.dasar=dasar;
    if(this.b.length&&ts<=this.b.at(-1)[0])return; this.b.push([ts,...p.slice(0,6),p[7]||0,p[8]||0]); if(this.b.length>24)this.b.shift(); }
  // posisi pada jam w; dulu: perkiraan lama perjalanan kabar (ms) yang ikut dikejar
  di(w,dulu=0){ const b=this.b; if(!b.length)return null; const t=w-this.dasar-this.tunda+dulu; let i=b.length-1; while(i>0&&b[i][0]>t)i--; const p=b[i],q=b[i+1];
    if(q&&p[0]<=t){ const u=(t-p[0])/Math.max(1,q[0]-p[0]); return[p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u,p[3]+(q[3]-p[3])*u,sudut(p[4],q[4],u),p[5]+(q[5]-p[5])*u,p[6],sudut(p[7],q[7],u),p[8]+(q[8]-p[8])*u]; }
    const o=b[i-1],d=p[0]-(o?.[0]??0); if(!o||t<=p[0]||p[5]<.3||p[6]&20||d<30||d>450)return p.slice(1);
    // kabar berikutnya belum tiba: teruskan langkah terakhir, makin lama makin pelan
    const e=Math.min(MAJU_MAKS,t-p[0]),l=e-e*e/(2*MAJU_MAKS)*.6; let vx=(p[1]-o[1])/d,vz=(p[2]-o[2])/d; const v=Math.hypot(vx,vz)*1000; if(v>9){vx*=9/v;vz*=9/v;} return[p[1]+vx*l,p[2]+vz*l,p[3],p[4],p[5],p[6],p[7],p[8]]; }
}
