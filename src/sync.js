// Siapa boleh membaca apa. Penyaringan terjadi di database: data yang tidak boleh dilihat tidak pernah dikirim ke HP.
const RAW = 'data';
const visible = (me, v2, v3, v4) => {
  const jobs = v3 ? [{ cond: `coll = 'jobs' AND ref = 'Published'`, args: [] }] : []; // yang masih draf hanya untuk Master Trainer
  const o = me.outletId, u = me.id;
  // rapot: hanya miliknya sendiri dan hanya yang sudah selesai dinilai. Store Trainer juga tidak menerima rapot crew-nya
  if (v4) jobs.push({ cond: `coll = 'rapot' AND staff_id = ? AND ref = 'Published'`, args: [u], ix: 'docs_staff' });
  if (me.role === 'master_trainer') return null;
  // ix: indeks untuk pemuatan pertama. Harus disebut, kalau tidak SQLite membaca seluruh koleksi.
  const belts = { as: 'belts', cond: `coll = 'staff' AND deleted = 0 AND COALESCE(json_extract(data, '$.active'), 1) <> 0`, args: [],
    data: `json_object('id', id, 'name', json_extract(data, '$.name'), 'outletId', outlet_id, 'workType', json_extract(data, '$.workType'), 'belt', COALESCE(json_extract(data, '$.belt'), 'Putih'))` };
  if (me.role === 'store_trainer') return [belts, ...jobs,
    { cond: `coll = 'outlets'`, args: [] },
    { cond: `coll IN ('staff', 'sessions', 'att', 'certs', 'tna') AND outlet_id = ?`, args: [o], ix: 'docs_outlet' },
    ...(v2 ? [{ cond: `coll = 'profiles'`, args: [] }] : []),
    { cond: `coll = 'materi' AND ref = 'Published'`, args: [] },
    { cond: `coll = 'inbox' AND ref IN ('role:store_trainer', ?, ?)`, args: ['outlet:' + o, 'staff:' + u], ix: 'docs_ref' },
    { cond: `coll = 'audit' AND staff_id = ?`, args: [u], ix: 'docs_staff' }];
  return [belts, ...jobs,
    { cond: `coll = 'outlets'`, args: [] },
    { cond: `coll = 'staff' AND id = ?`, args: [u] },
    { cond: `coll IN ('att', 'certs') AND staff_id = ?`, args: [u], ix: 'docs_staff' },
    // kode sesi & foto trainer tidak ikut dikirim: kodenya harus didapat crew dari trainer
    { cond: `coll = 'sessions' AND (outlet_id = ? OR id IN (SELECT ref FROM docs WHERE coll = 'att' AND staff_id = ?)) AND EXISTS (SELECT 1 FROM json_each(data, '$.expected') WHERE value = ?)`, args: [o, u, u],
      full: `coll = 'sessions' AND id IN (SELECT id FROM docs INDEXED BY docs_outlet WHERE coll = 'sessions' AND outlet_id = ? UNION SELECT ref FROM docs INDEXED BY docs_staff WHERE coll = 'att' AND staff_id = ?) AND EXISTS (SELECT 1 FROM json_each(data, '$.expected') WHERE value = ?)`, data: `json_remove(data, '$.code', '$.photos')` },
    { cond: `coll = 'inbox' AND ref = ?`, args: ['staff:' + u], ix: 'docs_ref' }];
};

export const scopeOf = (me) => [me.role, me.outletId || '', me.id].join(':');
const pack = (r) => `{"c":${JSON.stringify(r.c)},"i":${JSON.stringify(r.id)},"s":${r.seq},"d":${r.data}}`;

// v: versi aplikasi di HP. Versi 1 (sebelum ada profil trainer) macet kalau menerima jenis data baru, jadi `profiles` tidak dikirim ke sana. Begitu juga `jobs` (profil sabuk) untuk versi 2 dan `rapot` untuk versi 3.
// paged: Master Trainer menerima data per bagian, urut seq. Yang berubah di tengah jalan pindah ke seq lebih besar, jadi pasti ikut di bagian berikutnya.
// `more` dikembalikan HP apa adanya: batas bawah riwayat audit & pesan (500 terakhir) selama pemuatan pertama.
const PAGE = 1500;
export const sync = async (db, me, since, scope, ver, paged, more) => {
  const v2 = ver >= 2, v3 = ver >= 3, v4 = ver >= 4, mine = scopeOf(me) + (v4 ? ':v4' : v3 ? ':v3' : v2 ? ':v2' : ''), old = v4 ? '' : v3 ? ` AND coll <> 'rapot'` : v2 ? ` AND coll NOT IN ('jobs', 'rapot')` : ` AND coll NOT IN ('profiles', 'jobs', 'rapot')`;
  if (scope !== mine) since = 0;
  const head = (seq, full) => `{"seq":${seq},"scope":${JSON.stringify(mine)},"full":${full},"me":${JSON.stringify(me)}`;
  if (since > 0) {
    const top = await db.prepare('SELECT COALESCE(MAX(seq), 0) s FROM docs').first();
    if (top.s === since) return head(since, false) + ',"docs":[],"changed":[]}';
    if (top.s < since) since = 0; // database dipulihkan ke titik lama
  }
  if (paged && v3 && me.role === 'master_trainer') {
    let low = since ? (String(more || '').match(/^(\d+)\.(\d+)$/) || [0, 0, 0]).slice(1).map(Number) : null;
    if (!low) low = (await db.batch(['audit', 'inbox'].map((c) => db.prepare('SELECT seq FROM docs WHERE coll = ? ORDER BY seq DESC LIMIT 1 OFFSET 499').bind(c)))).map((r) => (r.results[0] || { seq: 0 }).seq);
    const [top, page] = await db.batch([db.prepare('SELECT COALESCE(MAX(seq), 0) s FROM docs'), db.prepare(`SELECT coll c, id, seq, data FROM docs INDEXED BY docs_seq WHERE seq > ?1 AND (?1 > 0 OR deleted = 0 OR coll = 'staff')
      AND NOT (coll = 'audit' AND seq < ?2) AND NOT (coll = 'inbox' AND seq < ?3)${old} ORDER BY seq LIMIT ${PAGE}`).bind(since, ...low)]);
    const rows = page.results, next = rows.length === PAGE;
    return head(next ? rows[PAGE - 1].seq : top.results[0].s, since === 0) + `${next ? `,"more":"${low.join('.')}"` : ''},"docs":[${rows.map(pack).join(',')}],"changed":[]}`;
  }
  const q = [db.prepare('SELECT COALESCE(MAX(seq), 0) s FROM docs')], v = visible(me, v2, v3, v4);
  if (since > 0) {
    q.push(db.prepare('SELECT coll c, id FROM docs WHERE seq > ?' + old).bind(since));
    if (!v) q.push(db.prepare('SELECT coll c, id, seq, data FROM docs WHERE seq > ?' + old).bind(since));
    else v.forEach((x) => q.push(db.prepare(`SELECT ${x.as ? `'${x.as}'` : 'coll'} c, id, seq, ${x.data || RAW} data FROM docs INDEXED BY docs_seq WHERE seq > ? AND deleted = 0 AND ${x.cond}`).bind(since, ...x.args)));
  } else if (!v) {
    // crew yang sudah dihapus tetap dikirim (sebagai penanda) supaya nomor ID-nya tidak dipakai ulang
    q.push(db.prepare(`SELECT coll c, id, seq, data FROM docs WHERE coll IN ('outlets', 'staff', 'sessions', 'att', 'certs', 'tna', 'materi', 'quiz'${v2 ? `, 'profiles'` : ''}${v3 ? `, 'jobs'` : ''}${v4 ? `, 'rapot'` : ''}) AND (deleted = 0 OR coll = 'staff')`));
    ['audit', 'inbox'].forEach((c) => q.push(db.prepare(`SELECT coll c, id, seq, data FROM docs WHERE coll = ? AND deleted = 0 ORDER BY seq DESC LIMIT 500`).bind(c)));
  } else v.forEach((x) => q.push(db.prepare(`SELECT ${x.as ? `'${x.as}'` : 'coll'} c, id, seq, ${x.data || RAW} data FROM docs ${x.ix ? 'INDEXED BY ' + x.ix : ''} WHERE deleted = 0 AND ${x.full || x.cond}`).bind(...x.args)));
  const res = await db.batch(q), seq = res[0].results[0].s;
  const changed = since > 0 ? res[1].results.map((r) => [r.c, r.id]) : [];
  const docs = res.slice(since > 0 ? 2 : 1).flatMap((r) => r.results.map(pack));
  return head(seq, since === 0) + `,"docs":[${docs.join(',')}],"changed":${JSON.stringify(changed)}}`;
};
