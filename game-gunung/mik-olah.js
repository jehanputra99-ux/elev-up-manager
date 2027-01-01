// Berjalan di jalur suara browser: menurunkan suara mik ke 16 kHz dan memotongnya per 60 ms.
class Olah extends AudioWorkletProcessor{
  constructor(){ super();this.b=new Float32Array(960);this.i=0;this.f=0;this.j=0;this.n=0; }
  process([masuk]){ const s=masuk[0];if(!s)return true; const maju=16000/sampleRate; for(const v of s){ this.j+=v;this.n++;this.f+=maju; while(this.f>=1){this.f-=1;this.b[this.i++]=this.n?this.j/this.n:v;this.j=this.n=0;if(this.i===960){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(960);this.i=0;}} } return true; }
}
registerProcessor('olah',Olah);
