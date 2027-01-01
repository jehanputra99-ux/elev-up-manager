// Ngobrol pakai suara. Suara dipadatkan (IMA ADPCM 16 kHz, sekitar 64 kbit per detik) lalu dititipkan lewat server room,
// bukan langsung antar pemain, supaya alamat internet pemain tidak terlihat orang lain. Hanya terkirim saat ada yang bicara. Tidak direkam.
const LANGKAH=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767], GESER=[-1,-1,-1,-1,2,4,6,8];
export const N=960, UKURAN=4+N/2;
const jepit=(v,a,b)=>v<a?a:v>b?b:v;
function maju(st,k){ const l=LANGKAH[st.i];let d=l>>3;if(k&4)d+=l;if(k&2)d+=l>>1;if(k&1)d+=l>>2;st.p=jepit(k&8?st.p-d:st.p+d,-32768,32767);st.i=jepit(st.i+GESER[k&7],0,88); }
export function padat(f,st){ const u=new Uint8Array(UKURAN);u[0]=1;u[1]=st.i;u[2]=st.p&255;u[3]=st.p>>8&255; for(let n=0;n<N;n++){ let d=jepit(f[n]*32767|0,-32768,32767)-st.p,k=0,l=LANGKAH[st.i];if(d<0){k=8;d=-d;}if(d>=l){k|=4;d-=l;}l>>=1;if(d>=l){k|=2;d-=l;}l>>=1;if(d>=l)k|=1;maju(st,k);u[4+(n>>1)]|=n&1?k<<4:k; } return u; }
export function urai(u){ const st={i:Math.min(88,u[1]),p:(u[2]|u[3]<<8)<<16>>16},f=new Float32Array(N);for(let n=0;n<N;n++){maju(st,n&1?u[4+(n>>1)]>>4:u[4+(n>>1)]&15);f[n]=st.p/32768;}return f; }

export class Mik{
  constructor(kirim,saat){ Object.assign(this,{kirim,saat,on:false,minta:false,tuli:false,orang:new Map(),st:{i:0,p:0},dasar:.004,buka:0,awal:null,akuBicara:0,giliran:0}); }
  // browser hanya mengizinkan bunyi setelah layar disentuh atau tombol ditekan
  siap(){ try{ this.c??=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}); if(this.c.state!=='running')this.c.resume().catch(()=>{}); }catch{} return this.c; }
  async nyala(){ if(this.on||this.minta)return; if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode)throw Error('Browser ini belum mendukung mik'); this.minta=true; const no=++this.giliran,c=this.siap(); let s;
    try{ try{if(navigator.audioSession)navigator.audioSession.type='play-and-record';}catch{} s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}}); this.modul??=c.audioWorklet.addModule('mik-olah.js'); await this.modul; if(no!==this.giliran){s.getTracks().forEach(t=>t.stop());return;}
      const a=c.createMediaStreamSource(s),o=new AudioWorkletNode(c,'olah',{numberOfInputs:1,numberOfOutputs:1}),g=c.createGain();g.gain.value=0;o.port.onmessage=e=>this.bingkai(e.data);a.connect(o).connect(g).connect(c.destination);this.jalur=[a,o,g];this.s=s;s.getTracks()[0].onended=()=>this.mati();this.on=true;this.minta=false;this.saat(); }
    catch(e){ s?.getTracks().forEach(t=>t.stop());if(no===this.giliran)this.minta=false;this.modul=this.on?this.modul:null;throw Error(e.name==='NotAllowedError'?'Izin mik ditolak. Izinkan mik untuk halaman ini di pengaturan browser.':e.name==='NotFoundError'?'Mik tidak ditemukan di perangkat ini':'Mik belum bisa dipakai'); } }
  mati(){ this.giliran++;this.minta=false;const ada=this.on;this.on=false;this.s?.getTracks().forEach(t=>{t.onended=null;t.stop();});this.jalur?.forEach(n=>n.disconnect());if(this.jalur)this.jalur[1].port.onmessage=null;this.s=this.jalur=null;this.akuBicara=0;try{if(navigator.audioSession)navigator.audioSession.type='auto';}catch{} if(ada)this.saat(); }
  // gerbang suara: diam tidak dikirim. Batasnya mengikuti bising sekitar; satu potongan sebelum bicara ikut dikirim supaya awal kata utuh
  bingkai(f){ if(!this.on)return; let e=0;for(const v of f)e+=v*v;e=Math.sqrt(e/N); this.dasar=e<this.dasar?this.dasar*.8+e*.2:Math.min(.03,this.dasar*1.004+1e-6); const w=performance.now(); if(e>Math.max(.009,this.dasar*2.6))this.buka=w+450; if(w<this.buka){ if(this.awal){this.kirim(padat(this.awal,this.st));this.awal=null;} this.kirim(padat(f,this.st));this.akuBicara=w; }else this.awal=f; }
  terima(id,u){ if(u.length!==UKURAN||u[0]!==1)return; let o=this.orang.get(id);if(!o)this.orang.set(id,o={next:0,jeda:.12,akhir:0,s:0}); o.akhir=performance.now(); const c=this.c;if(this.tuli||!c||c.state!=='running')return;
    const kini=c.currentTime; if(o.next<kini+.005){o.jeda=kini-o.next<.4?Math.min(.35,o.jeda+.05):Math.max(.1,o.jeda-.01);o.next=kini+o.jeda;}else if(o.next-kini>.7)return; // tertumpuk terlalu lama: lewati supaya tidak makin telat
    const f=urai(u),n=Math.round(N*c.sampleRate/16000),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let k=0;k<n;k++){const x=(k+1)*N/n,i=Math.min(N,x|0),t=x-i,a=i?f[i-1]:o.s;d[k]=a+((i<N?f[i]:a)-a)*t;}o.s=f[N-1]; const q=c.createBufferSource();q.buffer=b;q.connect(c.destination);q.start(o.next);o.next+=n/c.sampleRate; }
  bicara(id){ const o=this.orang.get(id);return !!o&&performance.now()-o.akhir<350; }
  get sendiri(){ return this.on&&performance.now()-this.akuBicara<350; }
  buang(id){ this.orang.delete(id); }
}
