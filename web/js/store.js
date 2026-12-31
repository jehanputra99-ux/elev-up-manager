/* Elev-Up Manager — penyimpanan online: sinkron dengan server, simpan salinan di HP, kirim perubahan */
(function () {
  const EU = window.EU;
  const COLLS = ['sessions', 'staff', 'certs', 'tna', 'att', 'outlets', 'inbox', 'audit', 'materi', 'quiz', 'profiles', 'jobs', 'rapot', 'belts'];
  const POLL_MS = 45000;

  // ---- panggilan server
  EU.api = async (path, body, opts) => {
    opts = opts || {};
    let r;
    try {
      r = await fetch('/api/' + path, { method: opts.method || (body === undefined ? 'GET' : 'POST'), credentials: 'same-origin', headers: body === undefined || opts.raw ? {} : { 'content-type': 'application/json' }, body: opts.raw ? body : body === undefined ? undefined : JSON.stringify(body) });
    } catch (e) { const x = new Error('Tidak ada koneksi internet. Perubahan belum tersimpan.'); x.offline = true; throw x; }
    if (opts.text && r.ok) return r.text();
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j) { const x = new Error((j && j.error) || 'Server sedang tidak bisa dipakai. Coba lagi nanti.'); x.status = r.status; x.offline = !j; throw x; }
    return j;
  };

  // ---- salinan di HP (IndexedDB), supaya cepat dibuka dan tetap bisa dilihat saat offline
  const idb = () => new Promise((res, rej) => { const q = indexedDB.open('elevup', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const kv = async (mode, fn) => { try { const db = await idb(); return await new Promise((res, rej) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => { db.close(); res(q.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; }); } catch (e) { return null; } };
  const cacheGet = () => kv('readonly', (s) => s.get('snap')), cachePut = (v) => kv('readwrite', (s) => s.put(v, 'snap')), cacheClear = () => kv('readwrite', (s) => s.clear());

  const blank = () => Object.fromEntries(COLLS.map((c) => [c, {}]));
  const Store = (EU.Store = {
    seed: { areas: [] }, mode: 'shared', me: null, offline: false,
    overlay: blank(), // data resmi terakhir dari server (termasuk penanda terhapus)
    vers: {}, seq: 0, scope: '',
    groups: [], // perubahan yang belum dikonfirmasi server; satu aksi pengguna = satu kiriman utuh
    _cache: {}, onChange: null, onWriteError: null, onAccount: null, onExpired: null,

    async start(me, areas, snap) {
      this.stop(); this.me = me; this.seed = { areas };
      this.overlay = blank(); this.vers = {}; this.seq = 0; this.scope = ''; this.groups = [];
      if (snap && snap.me && snap.me.id === me.id) { Object.assign(this.overlay, snap.docs); this.vers = snap.vers; this.seq = snap.seq; this.scope = snap.scope; }
      this._timer = setInterval(() => { if (!document.hidden && !EU.following()) this.kick(); }, POLL_MS);
      this._bump();
      if (this.seq) this.kick(); else await this.kick();
    },
    stop() { clearInterval(this._timer); clearTimeout(this._save); this.me = null; this.overlay = blank(); this.groups = []; this._cache = {}; },
    snapshot: cacheGet, forget: cacheClear,

    _bump() { this._cache = {}; if (this.onChange) this.onChange(); },
    all(coll) {
      if (this._cache[coll]) return this._cache[coll];
      const map = new Map();
      Object.entries(this.overlay[coll] || {}).forEach(([id, d]) => { if (!d.deleted) map.set(id, d); });
      this.groups.forEach((g) => g.forEach((op) => { if (op.coll !== coll) return; if (op.data.deleted) map.delete(op.id); else map.set(op.id, op.data); }));
      return (this._cache[coll] = [...map.values()]);
    },
    get(coll, id) { return this.all(coll).find((x) => x.id === id); },
    // Papan sabuk: nama, outlet dan sabuk semua crew aktif
    beltList() {
      if (!this.me || this.me.role !== 'master_trainer') return this.all('belts');
      return this.all('staff').filter((s) => s.active !== false).map((s) => ({ id: s.id, name: s.name, outletId: s.outletId, workType: s.workType, belt: s.belt || 'Putih' }));
    },

    put(coll, obj, opts) {
      if (!this.me || this.refused) return;
      if (this.offline || navigator.onLine === false) return this._refuse('Kamu sedang offline. Perubahan TIDAK disimpan, ulangi saat ada internet.');
      const key = coll + '/' + obj.id;
      if (!this._open) { this._open = new Map(); this.groups.push(this._open); queueMicrotask(() => { this._open = null; this.kick(); }); }
      const old = this._open.get(key);
      this._open.set(key, { coll, id: obj.id, data: { ...obj, _ts: Date.now() }, base: old ? old.base : this.vers[key] || 0, restore: !!(opts && opts.restore) });
      this._bump();
    },
    // Tolak seluruh aksi ini: pesan "berhasil" di langkah yang sama ikut dibatalkan.
    _refuse(message) { this.refused = true; setTimeout(() => { this.refused = false; }, 0); if (this.onWriteError) this.onWriteError({ message }); },
    pending() { return this.groups.length > 0; },
    async idle() { while (this._busy || this.groups.length) await (this._busy || this.kick()); },

    // Kirim semua perubahan berurutan, lalu ambil yang baru. Tidak pernah berjalan dobel.
    kick() {
      if (!this.me) return Promise.resolve();
      if (this._busy) { this._again = true; return this._busy; }
      const me = this.me;
      this._busy = (async () => {
        do {
          this._again = false;
          while (this.groups.length && this.groups[0] !== this._open && this.me === me) await this._send(this.groups[0]);
          if (this.me === me) await this._pull(me);
        } while (this._again && this.me === me && !this.offline);
      })().finally(() => { this._busy = null; });
      return this._busy;
    },
    async _send(g) {
      try {
        const { saved } = await EU.api('write', { ops: [...g.values()] });
        saved.forEach((r) => {
          const key = r.coll + '/' + r.id, op = g.get(key); if (!op) return;
          this.overlay[r.coll][r.id] = op.data; this.vers[key] = r.seq;
          this.groups.forEach((h) => { if (h !== g && h.has(key)) h.get(key).base = r.seq; });
        });
      } catch (e) {
        // koneksi putus: belum pasti sampai atau tidak, jadi tampilkan lagi keadaan resmi dari server
        if (e.offline) { this.groups = []; this._setOffline(true); }
        this._failed(e);
      }
      this.groups = this.groups.filter((x) => x !== g); this._bump();
    },
    _failed(e) { if (e.status === 401) { if (this.onExpired) this.onExpired(); } else if (this.onWriteError) this.onWriteError(e); },
    _setOffline(v) { if (this.offline !== v) { this.offline = v; this._bump(); } },
    async _pull(me) {
      let r;
      try {
        // data yang banyak datang per bagian; dipasang sekaligus setelah lengkap supaya tampilan tidak setengah jadi
        const get = async (seq, scope, more) => {
          const go = () => EU.api(`sync?since=${seq}&scope=${encodeURIComponent(scope)}&v=4&p=1${more ? '&more=' + more : ''}`);
          try { return await go(); } catch (e) { if (!more || !e.offline || this.me !== me) throw e; await new Promise((ok) => setTimeout(ok, 1500)); return go(); }
        };
        r = await get(this.seq, this.scope);
        while (r.more && this.me === me) { const n = await get(r.seq, r.scope, r.more); r = n.full ? n : { ...n, full: r.full, docs: r.docs.concat(n.docs), changed: r.changed.concat(n.changed) }; }
      } catch (e) { if (e.status === 401) { if (this.onExpired) this.onExpired(); } else this._setOffline(true); return; }
      if (this.me !== me) return;
      this._setOffline(false);
      const quiet = !r.full && !r.docs.length && !r.changed.length; this.seq = r.seq; this.scope = r.scope;
      if (JSON.stringify(r.me) !== JSON.stringify(this.me)) { Object.assign(this.me, r.me); if (this.onAccount) this.onAccount(this.me); }
      if (quiet) return;
      if (r.full) { this.overlay = blank(); this.vers = {}; }
      // dokumen yang berubah tapi tidak ikut terkirim = sudah dihapus atau di luar hak akses
      r.changed.forEach(([c, id]) => { delete this.overlay[c][id]; delete this.vers[c + '/' + id]; if (c === 'staff') delete this.overlay.belts[id]; });
      r.docs.forEach((x) => { this.overlay[x.c][x.i] = x.d; this.vers[x.c + '/' + x.i] = x.s; });
      this._bump();
      clearTimeout(this._save); this._save = setTimeout(() => { if (this.me === me) cachePut({ me: this.me, areas: this.seed.areas, docs: this.overlay, vers: this.vers, seq: this.seq, scope: this.scope }); }, 800);
    },
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Store.kick(); });
  window.addEventListener('online', () => Store.kick());
  window.addEventListener('beforeunload', (e) => { if (Store.pending()) { e.preventDefault(); e.returnValue = ''; } });

  // ---- file materi (PDF & gambar), dipotong-potong supaya muat di database
  const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  const shrink = async (blob) => { // foto besar diperkecil dulu; GIF dibiarkan
    if (!/^image\/(png|jpeg|webp)$/.test(blob.type)) return blob;
    try {
      const img = await createImageBitmap(blob), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const out = await new Promise((r) => c.toBlob(r, 'image/webp', 0.85)); return out && out.size < blob.size ? out : blob;
    } catch (e) { return blob; }
  };
  EU.uploadFile = async (file, onPart) => {
    const blob = await shrink(file), data = await b64(blob);
    const f = await EU.api('file-new', { name: file.name || '', type: blob.type, size: blob.size });
    for (let n = 0; n < f.chunks; n++) await EU.api(`file?id=${f.id}&n=${n}`, data.slice(n * f.chunk, (n + 1) * f.chunk), { method: 'PUT', raw: true }).then(() => onPart && onPart(Math.round(((n + 1) / f.chunks) * 100)));
    return { id: f.id };
  };
  // Foto kamera dikecilkan jadi JPEG (sekitar 100 KB) supaya cepat terkirim dan hemat tempat di database
  EU.shrinkPhoto = async (file, max = 1100, limit = 140000) => {
    let img; try { img = await createImageBitmap(file); } catch (e) { throw new Error('Foto tidak bisa dibaca. Pakai foto JPG atau PNG.'); }
    for (let side = max, q = 0.7; ; side *= 0.8, q = 0.6) {
      const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const out = await new Promise((r) => c.toBlob(r, 'image/jpeg', q)); if (!out) throw new Error('Foto tidak bisa diproses.');
      if (out.size <= limit || side < 300) return b64(out);
    }
  };
  const urls = {};
  // sid: diisi oleh crew yang membuka file dari materi sesi yang ia ikuti
  EU.fileUrl = (id, sid) => (urls[id] = urls[id] || (async () => {
    const via = sid ? '&sid=' + encodeURIComponent(sid) : '', f = await EU.api('file?id=' + encodeURIComponent(id) + via), parts = [];
    for (let n = 0; n < f.chunks; n++) parts.push(await EU.api(`file?id=${encodeURIComponent(id)}&n=${n}${via}`, undefined, { text: true }));
    const bytes = parts.map((p) => Uint8Array.from(atob(p), (c) => c.charCodeAt(0))); // tiap potongan kelipatan 4 huruf, jadi aman dibaca terpisah
    return URL.createObjectURL(new Blob(bytes, { type: f.type }));
  })().catch((e) => { delete urls[id]; throw e; }));
  EU.hydrateFiles = (root, sid) => root.querySelectorAll('[data-file]').forEach((el) => EU.fileUrl(el.dataset.file, sid).then((u) => { if (el.tagName === 'IMG') el.src = u; else el.href = u; }, () => { if (el.tagName === 'IMG') el.alt = 'Gambar gagal dimuat'; }));
  // pustaka besar dimuat hanya saat dibutuhkan
  const libs = {};
  EU.loadLib = (name) => (libs[name] = libs[name] || new Promise((res, rej) => { const s = document.createElement('script'); s.src = `/vendor/${name}.js`; s.onload = res; s.onerror = () => { delete libs[name]; rej(new Error('Komponen gagal dimuat, cek koneksi internet')); }; document.head.appendChild(s); }));
})();
