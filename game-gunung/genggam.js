// Memegang benda dengan tepat: lengan dihitung mundur dari letak pergelangan yang diinginkan, jari menekuk menggenggam.
// Semua hitungan di ruang badan: +z depan, +y atas. Tangan: jari ke arah -y, telapak menghadap ke dalam, jempol di sisi +z.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion(), ATAS1=.225, BAWAH=.215, SX=V(1,0,0);
const a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),g=V(),m=new THREE.Matrix4(),q1=Q(),q2=Q(),q3=Q();
const jepit=(x,u,v)=>Math.min(v,Math.max(u,x)), campur=(p,r,t)=>p+(r-p)*t, halus=(u,v,x)=>{x=jepit((x-u)/(v-u),0,1);return x*x*(3-2*x);};
// arah tangan dari dua sumbu: fz sisi jempol, fy kebalikan arah jari
const arahTangan=(o,fy,fz)=>{ c.copy(fz).normalize(); b.copy(fy).addScaledVector(c,-fy.dot(c)).normalize(); a.crossVectors(b,c); return o.setFromRotationMatrix(m.makeBasis(a,b,c)); };
export const PEGANG={ L:V(.038,-.031,0), R:V(-.057,-.035,0), joran:V(-.036,-.031,0), roti:V(-.032,-.088,.014) };
export class Genggam{
  constructor(t){ this.t=t; this.qD=Q();this.pD=V();this.pK=V();this.qK=Q(); this.w={L:V(),R:V()};this.q={L:Q(),R:Q()}; this.jari={L:.3,R:.3};this.lepas=0;this.tr0=0;this.trT=0;this.lp=0;this.goy=V();this.goyV=V(); }
  // letak dada dan kepala sesudah badan bergerak
  badan(){ const t=this.t; this.qD.copy(t.pinggul.quaternion);this.pD.copy(t.pinggul.position); for(const n of['perut','dada']){this.pD.add(a.copy(t[n].position).applyQuaternion(this.qD));this.qD.multiply(t[n].quaternion);} this.qK.copy(this.qD);this.pK.copy(this.pD); for(const n of['leher','kepala']){this.pK.add(a.copy(t[n].position).applyQuaternion(this.qK));this.qK.multiply(t[n].quaternion);} }
  // S: 'L' atau 'R'; W pergelangan; siku ke arah ku; qH arah tangan (atau fz saja: tangan ikut lengan); w bobot
  lengan(S,W,ku,qH,w,fz=null){ const t=this.t,B=t['bahu'+S],K=t['siku'+S],H=t['tangan'+S]; const P=d.copy(B.position).applyQuaternion(this.qD).add(this.pD); e.copy(W).sub(P); const l=jepit(e.length(),.12,ATAS1+BAWAH-.004); e.normalize(); const ca=jepit((ATAS1*ATAS1+l*l-BAWAH*BAWAH)/(2*ATAS1*l),-1,1),sa=Math.sqrt(1-ca*ca);
    f.copy(ku).addScaledVector(e,-ku.dot(e)).normalize(); g.copy(e).multiplyScalar(ca).addScaledVector(f,sa); b.copy(g).negate(); c.copy(e).multiplyScalar(sa).addScaledVector(f,-ca).normalize(); a.crossVectors(b,c); q1.setFromRotationMatrix(m.makeBasis(a,b,c)); const lj=e.clone().multiplyScalar(l).addScaledVector(g,-ATAS1).normalize(), th=Math.acos(jepit(lj.dot(g),-1,1));
    q2.copy(this.qD).invert().multiply(q1); B.quaternion.slerp(q2,w); K.quaternion.slerp(q3.setFromAxisAngle(SX,-th),w); const qB=q1.copy(this.qD).multiply(B.quaternion),qS=q2.copy(qB).multiply(K.quaternion); this.w[S].copy(P).add(a.set(0,-ATAS1,0).applyQuaternion(qB)).add(b.set(0,-BAWAH,0).applyQuaternion(qS));
    if(fz){b.set(0,1,0).applyQuaternion(qS);qH=arahTangan(q3,b.clone(),fz);} H.quaternion.slerp(qH.clone().premultiply(a_inv.copy(qS).invert()),w); this.q[S].copy(qS).multiply(H.quaternion); return this.w[S]; }
  jemari(S,c,k){ const t=this.t,s=S==='L'?1:-1; this.jari[S]+=(c-this.jari[S])*k; const j=this.jari[S]; t['jem'+S].rotation.z=s*j*1.2; t['jam'+S].rotation.z=s*j*1.5; t['pol'+S].rotation.set(-.12*j,0,s*(j*1.15-.1)); }
  // o: {A bobot gerak, arah, tarik, dt, w langkah, f1, f2, bel, napas, umur, gd}
  terap(o){ const {A,dt}=o,ar=o.arah||[0,0],k=1-Math.exp(-dt*16); this.badan(); const bd=A.bidik,sn=A.senter*(1-bd); let cL=.3+A.duduk*.12+o.R*.35,cR=cL;
    // tangan yang memegang tidak ikut kaku dengan badan: tertinggal sedikit lalu menyusul
    this.goyV.x+=(-o.bel*.05-this.goy.x)*90*dt-this.goyV.x*13*dt; this.goyV.y+=(-(o.vy||0)*.05-this.goy.y)*110*dt-this.goyV.y*12*dt; this.goy.addScaledVector(this.goyV,dt); this.goy.clampScalar(-.06,.06);
    const D=V(Math.sin(ar[0])*Math.cos(ar[1]),Math.sin(ar[1]),Math.cos(ar[0])*Math.cos(ar[1]));
    if(sn>.001){ const g1=Math.sin(o.f1)*o.w,g2=Math.cos(o.f2-.6)*o.w, tg=jepit(ar[1],-.7,.8); const W=V(-.262-o.gd*.075+this.goy.x,-.185+tg*.17+g2*.011+o.napas*.004+this.goy.y,.225+g1*.022+Math.max(0,tg)*.06); W.applyAxisAngle(SY,ar[0]*.35).add(V(this.pD.x*.6,this.pD.y,this.pD.z));
      const F=D.clone(); F.x+=this.goy.x*.8+g1*.018; F.y+=this.goy.y*.6+g2*.014-.03; F.normalize(); this.lengan('L',W,KU.senter,null,sn,F); cL=campur(cL,.86,sn); }
    // dayung: kepalan mengikuti gagang yang dihitung perahunya; joran: tangan kanan, ujungnya terangkat ke depan
    if(A.dayung>.001&&o.kepal){ for(const S of['L','R']){const s=S==='L'?-1:1,W=o.kepal.clone();W.x*=s;W.y+=.03;W.z-=.05;this.lengan(S,W,KU[S],null,A.dayung*(S==='L'?(1-sn)*(1-A.gaya):(1-A.lambai)*(1-A.gaya)),V(s*-.35,.2,1));}cR=campur(cR,.9,A.dayung);cL=campur(cL,.9,A.dayung); }
    if(A.pancing>.001){ const u=o.ayun||0, W=V(.215+o.gd*.06,-.03+u*.27+o.napas*.004,.27-Math.max(0,u)*.2).add(V(this.pD.x*.6,this.pD.y,this.pD.z)); this.lengan('R',W,KU.R,null,A.pancing,V(-.06,.42+u*1.5,1-Math.max(0,u)*1.1)); cR=campur(cR,.92,A.pancing); }
    if(A.busur>.001)cL=campur(cL,1,A.busur);
    this.tali=null; if(bd>.001){ const tr=o.tarik||0; if(this.tr0-tr>.2)this.lepas=.62; this.tr0=tr; this.lepas=Math.max(0,this.lepas-dt); if(this.lepas<.3)this.trT+=(tr-this.trT)*(this.lepas>0?1-Math.exp(-dt*12):1-Math.exp(-dt*40)); const gemetar=tr*.0016; const U=V(.13,1,0).applyAxisAngle(SY,ar[0]); U.addScaledVector(D,-U.dot(D)).normalize();
      // jangkar: ujung tarikan di rahang, segaris dengan mata
      const J=V(.052,.035,.128).applyAxisAngle(SY,ar[0]).add(this.pK); J.y+=Math.sin(o.umur*2.1)*.002+Math.sin(o.umur*31)*gemetar;
      const qL=arahTangan(Q(),D.clone().negate(),U), PJ=.39, W=J.clone().sub(V(BUSUR.x,BUSUR.y+PJ,BUSUR.z+PANAH).applyQuaternion(qL)); W.y+=(1-halus(0,.75,bd))*-.22; W.addScaledVector(D,.045*halus(.3,.62,this.lepas)); this.lengan('L',W,KU.busur,qL,bd);
      const o0=V(BUSUR.x,BUSUR.y,BUSUR.z+PANAH).applyQuaternion(this.q.L).add(this.w.L), Dn=V(0,-1,0).applyQuaternion(this.q.L), pj=jepit(J.clone().sub(o0).dot(Dn)*-1-.17,.06,.26); this.tali=pj*tr;
      const T=o0.addScaledVector(Dn,-.17-pj*this.trT); // titik panah di tali
      // sesudah lepas, tangan terdorong ke belakang, lalu kembali mengait tali
      const lp=this.lp+=(halus(0,.3,this.lepas)-this.lp)*(1-Math.exp(-dt*22)); if(lp>.001){T.lerp(J.clone().addScaledVector(D,-.07).add(V(.07,-.01,0)),lp);}
      const fy=Dn.clone().negate().add(V(.16,.1,0)), qR=arahTangan(Q(),fy,V(0,0,1).applyQuaternion(this.q.L)); const WR=T.sub(V(-.026,-.083,0).applyQuaternion(qR)); this.lengan('R',WR,KU.tarik,qR,bd); cR=campur(cR,campur(.78,.12,lp),bd); }
    const mn=A.minum; if(mn>.001){ const M=V(0,.108,.142).applyQuaternion(this.qK).add(this.pK), B=V(-.38,-.05,-.92).applyQuaternion(this.qK).normalize(), qH=arahTangan(Q(),V(.75,-.62,.3),B), W=M.clone().sub(V(PEGANG.R.x,PEGANG.R.y,.128).applyQuaternion(qH)); this.lengan('R',W,KU.minum,qH,halus(0,1,mn)); cR=campur(cR,.58,mn); }
    const mk=A.makan*(1-mn); if(mk>.001){ const kn=.5+.5*Math.sin(o.umur*5), M=V(.012,.112,.15).applyQuaternion(this.qK).add(this.pK).add(V(.015,-.05,.05).multiplyScalar(kn)), qH=arahTangan(Q(),V(.5,-.62,.55),V(-.45,.45,.75)), W=M.sub(PEGANG.roti.clone().applyQuaternion(qH)); this.lengan('R',W,KU.minum,qH,mk); cR=campur(cR,.62,mk); }
    if(A.lambai>.001)cR=campur(cR,.04,A.lambai); if(A.ambil>.001){const q=.25+.6*halus(.5,1,A.ambil);cR=campur(cR,q,A.ambil);if(sn<.1)cL=campur(cL,q,A.ambil);}
    this.jemari('L',cL,k); this.jemari('R',cR,k); }
}
const SY=V(0,1,0), a_inv=Q(), KU={ L:V(-.8,-.5,-.3), R:V(.8,-.55,-.35), senter:V(-.75,-.35,-.65), busur:V(-.75,-.65,-.1), tarik:V(.8,.3,-.5), minum:V(.6,-.85,.1) };
// letak busur di tangan kiri (diputar supaya batangnya searah genggaman) dan tinggi anak panah di atas genggaman
export const BUSUR=V(.036,-.022,0), PANAH=.052;
