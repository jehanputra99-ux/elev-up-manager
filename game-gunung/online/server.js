// Server mabar: satu ruang per kode, satu gunung per ruang (tidak bisa diganti), maksimal 10 orang. Room bebas tampil di daftar dan boleh dimasuki siapa saja; room berkode tidak tampil, masuknya hanya lewat kode. Tidak menyimpan akun atau data pribadi;
// ruang terhapus sendiri 15 menit setelah semua orang keluar.
import { DurableObject } from 'cloudflare:workers';

const MAKS = 10, HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GUNUNG = ['artapela','gede','merbabu','merapi','semeru','rinjani','kerinci'], TOKOH = ['jaka','melati','bayu','intan','rangga','laras','kakek'], CUACA = ['cerah','berawan','kabut','hujan','badai'], WARNA = /^[0-8]{3}$/, BARANG = /^[a-z_]{2,14}$/, TANDA = ['sini','air','tolong'], SALAM = ['halo','ayo','tunggu','istirahat','mantap'];
const KODE = new RegExp(`^[${HURUF}]{5}$`), SISA = 5 * 60e3; // room kosong bertahan segini, sama dengan LAMA_PERGI di main.js
const teks = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const angka = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null;
// Room berada dekat pembuatnya. Kalau internet pembuatnya diputar lewat luar Asia, room tetap ditaruh di Asia
const dekat = q => q.cf?.continent === 'AS' && !/^(CGK|SIN|KUL|JHB|BKK|HKG|MNL|SGN|HAN|TPE|NRT|KIX|ICN|BOM|MAA|DEL)$/.test(q.cf.colo) ? { locationHint: 'apac' } : undefined;
const kodeAcak = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => HURUF[v % 32]).join('');
const tolak = (s, pesan) => Response.json({ pesan }, { status: s });
// Kegagalan dari sisi Cloudflare: jatah gratis harian habis, atau gangguan sesaat
const sebab = e => /free tier|exceeded/i.test(e?.message ?? '') ? 'Jatah server gratis hari ini habis. Bisa dipakai lagi mulai jam 07.00 WIB' : 'Server sedang tersendat. Coba lagi sebentar';

export default {
  async fetch(q, env) { try { return await layani(q, env); } catch (e) { console.error('gagal', new URL(q.url).pathname.replace(/\/tim\/.*/, '/tim'), e?.message); return tolak(503, sebab(e)); } },
};

async function layani(q, env) {
    const u = new URL(q.url);
    if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(q);
    if (u.pathname === '/api/hidup') return Response.json({ mabar: 1 });
    const asal = q.headers.get('Origin'); // hanya halaman game ini sendiri yang boleh memakai server
    if (asal && URL.parse(asal)?.host !== u.host) return tolak(403, 'Alamat asal tidak dikenal');
    if (u.pathname === '/api/tim' && q.method === 'POST') {
      const d = await q.json().catch(() => null), g = d?.g; if (!GUNUNG.includes(g)) return tolak(400, 'Pilih gunungnya dulu');
      for (let i = 0; i < 6; i++) { const kode = kodeAcak(); if (await env.TIM.get(env.TIM.idFromName(kode), dekat(q)).buat(kode, g, teks(d.nm, 20) || 'Tim pendaki', d.b ? 1 : 0)) return Response.json({ kode, g }); }
      return tolak(503, 'Coba lagi sebentar');
    }
    if (u.pathname === '/api/ruang' && q.method === 'GET') return Response.json({ l: await env.LOBI.get(env.LOBI.idFromName('umum')).isi() }, { headers: { 'cache-control': 'no-store' } });
    const kode = u.pathname.match(/^\/api\/tim\/(\w+)$/)?.[1];
    if (kode && KODE.test(kode)) {
      if (q.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return Response.json({ n: await env.TIM.get(env.TIM.idFromName(kode)).jumlah() }, { headers: { 'cache-control': 'no-store' } }); // dipakai halaman untuk mencari tahu kenapa gagal masuk
      return env.TIM.get(env.TIM.idFromName(kode)).fetch(q);
    }
    return tolak(404, 'Tidak ada');
}

// Daftar room yang sedang buka. Room melapor saat isinya berubah dan tiap 10 menit selama ada yang bermain.
// Room yang cuma menunggu tidak mengirim apa-apa, jadi yang lama diam ditanya dulu isinya; hanya yang kosong dihapus.
export class Lobi extends DurableObject {
  async catat(kode, d) { if (d) await this.ctx.storage.put('r:' + kode, { ...d, nama: d.nama || (await this.ctx.storage.get('r:' + kode))?.nama || '', t: Date.now() }); else await this.ctx.storage.delete('r:' + kode); }
  async isi() {
    const l = [], basi = [], semua = await this.ctx.storage.list({ prefix: 'r:', limit: 500 });
    await Promise.all([...semua].filter(([, v]) => Date.now() - v.t > SISA).slice(0, 20).map(async ([k, v]) => {
      const n = await this.env.TIM.get(this.env.TIM.idFromName(k.slice(2))).jumlah().catch(() => null); if (n === null) return; // sedang tersendat: ditanya lagi nanti
      if (n > 0) { v.n = n; v.t = Date.now(); await this.ctx.storage.put(k, v); } else { semua.delete(k); basi.push(k); }
    }));
    for (const [k, v] of semua) l.push({ kode: k.slice(2), g: v.g, n: v.n, nm: v.nm, nama: v.nama, m: v.m, t: v.t });
    if (basi.length) await this.ctx.storage.delete(basi.slice(0, 128));
    return l.sort((a, b) => (a.n >= MAKS) - (b.n >= MAKS) || b.t - a.t).slice(0, 30).map(({ t, ...a }) => a);
  }
}

export class Tim extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.jatah = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async buat(kode, g, nm, b) { if (await this.ctx.storage.get('r')) return false; await this.ctx.storage.put('r', { kode, g, nm, b, w: null }); await this.ctx.storage.setAlarm(Date.now() + SISA); return true; }
  async jumlah() { if (!await this.ruang()) return -1; this.sapu(); return this.semua().length; }
  async ruang() { return this.r ??= await this.ctx.storage.get('r'); }
  semua() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && w.deserializeAttachment()?.id).sort((a, b) => a.deserializeAttachment().t - b.deserializeAttachment().t); }
  // diterima dulu; saat 'halo' baru ditolak lewat kode penutup supaya halaman bisa menampilkan alasannya
  async fetch() {
    const { 0: klien, 1: ws } = new WebSocketPair(); this.ctx.acceptWebSocket(ws); ws.serializeAttachment({});
    return new Response(null, { status: 101, webSocket: klien });
  }
  kirim(ws, d) { try { ws.send(typeof d === 'string' ? d : JSON.stringify(d)); } catch {} }
  sebar(d, kecuali) { const s = JSON.stringify(d); for (const w of this.semua()) if (w !== kecuali) this.kirim(w, s); }
  daftar(kecuali, pamit) { const l = this.semua().filter(w => w !== kecuali); this.sebar({ j: 'tim', g: this.r.g, nm: this.r.nm, b: this.r.b, l: l.map((w, i) => { const a = w.deserializeAttachment(); return { id: a.id, n: a.n, k: a.k, w: a.w, m: a.m, s: a.s ? 1 : 0, p: i === 0 ? 1 : 0 }; }) }, kecuali); this.lapor(kecuali, pamit); }
  // isi room untuk daftar umum; hanya dikirim kalau berubah atau sudah 10 menit. Room yang kosong karena sambungannya putus
  // (pembuatnya pindah ke WhatsApp, layar HP mati) tetap tampil sebentar; yang kosong karena semua pamit langsung dicoret
  lapor(kecuali, pamit) {
    const l = this.semua().filter(w => w !== kecuali), n = l.length, nama = l[0]?.deserializeAttachment().n ?? '', m = l.some(w => w.deserializeAttachment().m) ? 1 : 0, s = `${n} ${m} ${nama} ${n ? '' : !!pamit}`; if (!this.r || this.r.b || this.lap?.s === s && Date.now() - this.lap.t < 6e5) return;
    this.lap = { s, t: Date.now() }; const kode = this.r.kode, d = n || !pamit ? { g: this.r.g, n, nm: this.r.nm, nama, m } : null, tulis = () => this.env.LOBI.get(this.env.LOBI.idFromName('umum')).catat(kode, d);
    this.antre = (this.antre ?? Promise.resolve()).then(() => tulis().catch(tulis)).catch(() => { this.lap = null; }); this.ctx.waitUntil(this.antre); // berurutan, dan dicoba sekali lagi kalau gagal
  }
  // jam room jalan terus sejak kabar terakhir ketua (0,024 jam per detik, sama dengan LAJU_JAM di main.js)
  jam() { const w = this.r.w; return w && { h: (w.h + (Date.now() - (w.t ?? Date.now())) / 1000 * .024) % 24, c: w.c }; }
  // pemain yang hilang tanpa pamit dikeluarkan dari daftar; kalau kembali ia menyambung sendiri
  sapu() {
    const t = Date.now(); if (t - (this.tSapu ?? 0) < 15e3) return; this.tSapu = t; let ada = false;
    for (const w of this.semua()) { const a = w.deserializeAttachment(), akhir = Math.max(a.t0 ?? a.t, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() ?? 0, this.kabar?.get(w) ?? 0); if (t - akhir > 95e3) { w.serializeAttachment({}); try { w.close(4000, ''); } catch {} ada = true; } }
    if (ada) { this.daftar(undefined, true); if (!this.semua().length) this.ctx.waitUntil(this.ctx.storage.put('r', this.r).then(() => this.ctx.storage.setAlarm(Date.now() + SISA))); }
  }
  boleh(ws, biaya) { const t = Date.now(), q = this.jatah.get(ws) ?? { n: 40, t }; q.n = Math.min(40, q.n + (t - q.t) / 1000 * 22) - biaya; q.t = t; this.jatah.set(ws, q); return q.n >= 0; }

  // satu pesan yang bermasalah tidak boleh menjatuhkan room; yang gagal saat baru masuk diminta mencoba lagi
  async webSocketMessage(ws, isi) { try { await this.olah(ws, isi); } catch (e) { console.error('pesan', e?.message); if (!ws.deserializeAttachment()?.id) try { ws.close(4001, ''); } catch {} } }
  async olah(ws, isi) {
    if (typeof isi !== 'string') { // suara mik: diteruskan ke anggota lain, tidak disimpan. 4 byte kepala + 480 byte suara (60 ms)
      const a = ws.deserializeAttachment(), t = Date.now(), q = (this.jatahS ??= new Map()).get(ws) ?? { n: 40, t }; q.n = Math.min(40, q.n + (t - q.t) / 1000 * 20) - 1; q.t = t; this.jatahS.set(ws, q);
      if (q.n < -300) return ws.close(4429, 'Terlalu sering mengirim'); if (!a?.id || !a.s || isi.byteLength !== 484 || q.n < 0) return; if (!await this.ruang()) return;
      (this.kabar ??= new Map()).set(ws, t); const u = new Uint8Array(492); for (let i = 0; i < 8; i++) u[i] = a.id.charCodeAt(i); u.set(new Uint8Array(isi), 8);
      for (const w of this.semua()) if (w !== ws && w.deserializeAttachment().v) try { w.send(u); } catch {} return;
    }
    if (isi.length > 1500) return ws.close(4400, 'Pesan tidak sah');
    const q = this.boleh(ws, 1); if (!q) { if (this.jatah.get(ws).n < -200) ws.close(4429, 'Terlalu sering mengirim'); return; }
    let d; try { d = JSON.parse(isi); } catch { return; } if (!d || typeof d !== 'object') return;
    const a = ws.deserializeAttachment() ?? {}; if (!await this.ruang()) return ws.close(4404, 'Room tidak ditemukan. Cek lagi kodenya');
    if (d.j === 'halo') {
      if (a.id) return; const kunci = teks(d.kunci, 40); if (kunci.length < 16) return ws.close(4400, 'Pesan tidak sah');
      let t = Date.now(); for (const w of this.semua()) { const b = w.deserializeAttachment(); if (b.kunci === kunci) { t = b.t; w.serializeAttachment({}); try { w.close(4409, 'Tersambung dari tempat lain'); } catch {} } }
      const hp = teks(d.hp, 40); if (this.r.x?.some(k => k === kunci || k === hp)) return ws.close(4410, 'Kamu dikeluarkan oleh ketua room');
      if (this.semua().length >= MAKS) { this.tSapu = 0; this.sapu(); } // yang sudah hilang tidak boleh memakan tempat
      if (this.semua().length >= MAKS) return ws.close(4403, 'Room sudah penuh');
      const b = { id: crypto.randomUUID().slice(0, 8), kunci, hp, t, t0: Date.now(), n: teks(d.n, 16) || 'Pendaki', k: TOKOH.includes(d.k) ? d.k : 'jaka', w: WARNA.test(d.w) ? d.w : '000', m: 0, s: 0, v: d.v ? 1 : 0, c: [] };
      ws.serializeAttachment(b); this.kirim(ws, { j: 'masuk', id: b.id, kode: this.r.kode, g: this.r.g, w: this.jam(), kemah: this.semua().filter(w => w !== ws).map(w => { const x = w.deserializeAttachment(); return [x.id, x.c]; }) }); this.daftar(); return;
    }
    if (!a.id) return; (this.kabar ??= new Map()).set(ws, Date.now()); this.sapu();
    const pemimpin = this.semua()[0] === ws; if (!this.lap || Date.now() - this.lap.t > 6e5) this.lapor();
    if (d.j === 'p') { // tempat: x, z, tinggi dari tanah, arah, kecepatan, sikap, jam pengirim, lalu arah pandang (samping, atas-bawah)
      if (!Array.isArray(d.p) || d.p.length < 6 || d.p.length > 9) return; const b = [[-900, 900], [-900, 900], [0, 12], [-7, 7], [0, 9], [0, 255], [0, 1e10], [-4, 4], [-2, 2]], p = d.p.map((v, i) => angka(v, ...b[i])); if (p.includes(null)) return; this.sebar({ j: 'p', id: a.id, p }, ws);
    } else if (d.j === 'o') { const o = teks(d.o, 120); if (o && this.boleh(ws, 5)) this.sebar({ j: 'o', id: a.id, n: a.n, o }); }
    else if (d.j === 's') { if (SALAM.includes(d.s) && this.boleh(ws, 4)) this.sebar({ j: 's', id: a.id, s: d.s }); }
    else if (d.j === 'k') { const x = angka(d.x, -900, 900), z = angka(d.z, -900, 900); if (x !== null && z !== null && TANDA.includes(d.t) && this.boleh(ws, 6)) this.sebar({ j: 'k', id: a.id, t: d.t, x, z }); } // tanda lokasi
    else if (d.j === 'x') { // ketua mengeluarkan pemain; perangkatnya ditolak sampai room bubar
      if (!pemimpin || !this.boleh(ws, 2)) return; const w = this.semua().find(w => w !== ws && w.deserializeAttachment().id === d.ke); if (!w) return;
      const b = w.deserializeAttachment(); this.r = { ...this.r, x: [...(this.r.x ?? []), b.kunci, b.hp].filter(Boolean).slice(-60) }; await this.ctx.storage.put('r', this.r);
      w.serializeAttachment({}); try { w.close(4410, 'Kamu dikeluarkan oleh ketua room'); } catch {} this.daftar();
    }
    else if (d.j === 'h') { // hewan buruan: x, z, arah, laju, nyawa, nomor kemunculan
      if (!Array.isArray(d.h) || d.h.length > 12) return; const h = d.h.map(e => Array.isArray(e) && e.length === 6 ? [angka(e[0], -900, 900), angka(e[1], -900, 900), angka(e[2], -4, 4), angka(e[3], 0, 9), angka(e[4], 0, 9), angka(e[5], 0, 999)] : [null]); if (h.flat().includes(null)) return;
      const w = Array.isArray(d.w) && d.w.length <= 24 ? d.w.map(e => Array.isArray(e) && e.length === 5 ? [angka(e[0], -900, 900), angka(e[1], -900, 900), angka(e[2], -4, 4), angka(e[3], 0, 9), e[4] ? 1 : 0] : [null]) : [null]; // hewan lain yang berkeliaran: x, z, arah, laju, sedang mengejar
      this.sebar(w.flat().includes(null) ? { j: 'h', id: a.id, h } : { j: 'h', id: a.id, h, w }, ws);
    }
    else if (d.j === 'sr') { // hantu, macan, dan hewan yang mengganggu; artinya ada di seram.js. ke: hanya untuk satu orang
      if (typeof d.a !== 'string' || !/^[hpkbgucmnwd]$/.test(d.a) || !this.boleh(ws, 1)) return; const p = [angka(d.x ?? 0, -900, 900), angka(d.z ?? 0, -900, 900), angka(d.r ?? 0, -4, 4), angka(d.q ?? 0, 0, 99)]; if (p.includes(null)) return;
      const k = { j: 'sr', id: a.id, a: d.a, x: p[0], z: p[1], r: p[2], q: p[3] | 0 }; if (d.ke) { const w = this.semua().find(w => w !== ws && w.deserializeAttachment().id === d.ke); if (w) this.kirim(w, { ...k, ke: d.ke }); } else if (d.a !== 'c' && d.a !== 'd') this.sebar(k, ws);
    }
    else if (d.j === 'hk') { const i = angka(d.i, 0, 11), c = angka(d.c, 0, 999); if (i !== null && c !== null && this.boleh(ws, 1)) this.sebar({ j: 'hk', id: a.id, i: i | 0, c: c | 0 }, ws); } // kena panah
    else if (d.j === 'hs') { const b = [[-900, 900], [-2e3, 9e3], [-900, 900], [-60, 60], [-60, 60], [-60, 60]], p = Array.isArray(d.p) && d.p.length === 6 ? d.p.map((v, i) => angka(v, ...b[i])) : [null]; if (!p.includes(null) && this.boleh(ws, 1)) this.sebar({ j: 'hs', id: a.id, p }, ws); } // panah melesat
    else if (d.j === 'f') { if (this.boleh(ws, 8)) this.sebar({ j: 'f', id: a.id }); } // ajakan foto bareng
    else if (d.j === 'b' || d.j === 'bb' || d.j === 't') { // beri barang, jawaban terima, tolong teman: hanya ke satu orang
      if (!this.boleh(ws, 2)) return; const ke = this.semua().find(w => w !== ws && w.deserializeAttachment().id === d.ke), no = angka(d.no, 0, 1e9) | 0;
      if (d.j === 't') { if (ke) this.kirim(ke, { j: 't', id: a.id }); }
      else if (d.j === 'bb') { if (ke) this.kirim(ke, { j: 'bb', id: a.id, no, ok: d.ok ? 1 : 0 }); }
      else { const n = angka(d.n, 1, 20) | 0; if (ke && n && typeof d.k === 'string' && BARANG.test(d.k)) this.kirim(ke, { j: 'b', id: a.id, k: d.k, n, no }); else this.kirim(ws, { j: 'bb', id: '', no, ok: 0 }); }
    }
    else if (d.j === 'aku') { ws.serializeAttachment({ ...a, n: teks(d.n, 16) || a.n, k: TOKOH.includes(d.k) ? d.k : a.k, w: WARNA.test(d.w) ? d.w : a.w }); this.daftar(); }
    else if (d.j === 'm') { ws.serializeAttachment({ ...a, m: d.m ? 1 : 0 }); this.daftar(); }
    else if (d.j === 'mik') { if (this.boleh(ws, 2)) { ws.serializeAttachment({ ...a, s: d.s ? 1 : 0 }); this.daftar(); } }
    else if (d.j === 'u') { if (KODE.test(d.kode) && GUNUNG.includes(d.g) && this.boleh(ws, 8)) this.sebar({ j: 'u', n: a.n, kode: d.kode, g: d.g }, ws); } // ajakan pindah ke room baru
    else if (d.j === 'w') { const h = angka(d.h, 0, 24), n = angka(d.n, 0, 1); if (pemimpin && h !== null && CUACA.includes(d.c)) { const t = Date.now(), lalu = this.jam(), loncat = !lalu || Math.abs(((h - lalu.h + 36) % 24) - 12) > .1; this.r = { ...this.r, w: { h, c: d.c, n: n ?? 0, t: t } }; if (loncat || t - (this.tSimpan ?? 0) > 60e3) { this.tSimpan = t; await this.ctx.storage.put('r', this.r); } this.sebar({ j: 'w', h, c: d.c }, ws); } }
    else if (d.j === 'c') { // api dan tenda: jenis, x, z, arah, menyala
      if (!Array.isArray(d.c) || !this.boleh(ws, 2)) return; const c = d.c.slice(0, 8).map(e => Array.isArray(e) && ['api', 'tenda'].includes(e[0]) ? [e[0], angka(e[1], -900, 900), angka(e[2], -900, 900), angka(e[3], -10, 10), e[4] ? 1 : 0] : null).filter(e => e && !e.includes(null));
      ws.serializeAttachment({ ...a, c }); this.sebar({ j: 'c', id: a.id, c }, ws);
    }
  }
  async pergi(ws, pamit) { this.jatah.delete(ws); this.jatahS?.delete(ws); this.kabar?.delete(ws); const a = ws.deserializeAttachment(); if (!await this.ruang()) return; if (a?.id) { ws.serializeAttachment({}); this.daftar(ws, pamit); } if (!this.semua().some(w => w !== ws)) { await this.ctx.storage.put('r', this.r); await this.ctx.storage.setAlarm(Date.now() + SISA); } }
  async webSocketClose(ws, kode) { try { ws.close(kode === 1005 || kode === 1006 ? 1000 : kode); } catch {} await this.pergi(ws, kode === 1000 || kode === 1001); }
  async webSocketError(ws) { await this.pergi(ws); }
  async alarm() { if (this.semua().length) return; this.r = null; await this.ctx.storage.deleteAll(); }
}
