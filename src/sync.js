// Siapa boleh membaca apa. Penyaringan terjadi di database: data yang tidak boleh dilihat tidak pernah dikirim ke HP.
const RAW = 'data';
const visible = (me, v2, v3) => {
  const jobs = v3 ? [{ cond: `coll = 'jobs' AND ref = 'Published'`, args: [] }] : []; // yang masih draf hanya untuk Master Trainer
  const o = me.outletId, u = me.id;
  if (me.role === 'master_trainer') return null;
  const belts = { as: 'belts', cond: `coll = 'staff' AND deleted = 0 AND COALESCE(json_extract(data, '$.active'), 1) <> 0`, args: [],
    data: `json_object('id', id, 'name', json_extract(data, '$.name'), 'outletId', outlet_id, 'workType', json_extract(data, '$.workType'), 'belt', COALESCE(json_extract(data, '$.belt'), 'Putih'))` };
  if (me.role === 'store_trainer') return [belts, ...jobs,
    { cond: `coll = 'outlets'`, args: [] },
    { cond: `coll IN ('staff', 'sessions', 'att', 'certs', 'tna') AND outlet_id = ?`, args: [o] },
    ...(v2 ? [{ cond: `coll = 'profiles'`, args: [] }] : []),
    { cond: `coll = 'materi' AND ref = 'Published'`, args: [] },
    { cond: `coll = 'inbox' AND ref IN ('role:store_trainer', ?, ?)`, args: ['outlet:' + o, 'staff:' + u] },
    { cond: `coll = 'audit' AND staff_id = ?`, args: [u] }];
  return [belts, ...jobs,
    { cond: `coll = 'outlets'`, args: [] },
    { cond: `coll = 'staff' AND id = ?`, args: [u] },
    { cond: `coll IN ('att', 'certs') AND staff_id = ?`, args: [u] },
    // kode sesi & foto trainer tidak ikut dikirim: kodenya harus didapat crew dari trainer
    { cond: `coll = 'sessions' AND (outlet_id = ? OR id IN (SELECT ref FROM docs WHERE coll = 'att' AND staff_id = ?)) AND EXISTS (SELECT 1 FROM json_each(data, '$.expected') WHERE value = ?)`, args: [o, u, u], data: `json_remove(data, '$.code', '$.photos')` },
    { cond: `coll = 'inbox' AND ref = ?`, args: ['staff:' + u] }];
};

export const scopeOf = (me) => [me.role, me.outletId || '', me.id].join(':');
const pack = (r) => `{"c":${JSON.stringify(r.c)},"i":${JSON.stringify(r.id)},"s":${r.seq},"d":${r.data}}`;

// v: versi aplikasi di HP. Versi 1 (sebelum ada profil trainer) macet kalau menerima jenis data baru, jadi `profiles` tidak dikirim ke sana. Begitu juga `jobs` (profil sabuk) untuk versi 2.
export const sync = async (db, me, since, scope, ver) => {
  const v2 = ver >= 2, v3 = ver >= 3, mine = scopeOf(me) + (v3 ? ':v3' : v2 ? ':v2' : ''), old = v3 ? '' : v2 ? ` AND coll <> 'jobs'` : ` AND coll NOT IN ('profiles', 'jobs')`;
  if (scope !== mine) since = 0;
  const head = (seq, full) => `{"seq":${seq},"scope":${JSON.stringify(mine)},"full":${full},"me":${JSON.stringify(me)}`;
  if (since > 0) {
    const top = await db.prepare('SELECT COALESCE(MAX(seq), 0) s FROM docs').first();
    if (top.s === since) return head(since, false) + ',"docs":[],"changed":[]}';
    if (top.s < since) since = 0; // database dipulihkan ke titik lama
  }
  const q = [db.prepare('SELECT COALESCE(MAX(seq), 0) s FROM docs')], v = visible(me, v2, v3);
  if (since > 0) {
    q.push(db.prepare('SELECT coll c, id FROM docs WHERE seq > ?' + old).bind(since));
    if (!v) q.push(db.prepare('SELECT coll c, id, seq, data FROM docs WHERE seq > ?' + old).bind(since));
    else v.forEach((x) => q.push(db.prepare(`SELECT ${x.as ? `'${x.as}'` : 'coll'} c, id, seq, ${x.data || RAW} data FROM docs INDEXED BY docs_seq WHERE seq > ? AND deleted = 0 AND ${x.cond}`).bind(since, ...x.args)));
  } else if (!v) {
    // crew yang sudah dihapus tetap dikirim (sebagai penanda) supaya nomor ID-nya tidak dipakai ulang
    q.push(db.prepare(`SELECT coll c, id, seq, data FROM docs WHERE coll IN ('outlets', 'staff', 'sessions', 'att', 'certs', 'tna', 'materi', 'quiz'${v2 ? `, 'profiles'` : ''}${v3 ? `, 'jobs'` : ''}) AND (deleted = 0 OR coll = 'staff')`));
    ['audit', 'inbox'].forEach((c) => q.push(db.prepare(`SELECT coll c, id, seq, data FROM docs WHERE coll = ? AND deleted = 0 ORDER BY seq DESC LIMIT 500`).bind(c)));
  } else v.forEach((x) => q.push(db.prepare(`SELECT ${x.as ? `'${x.as}'` : 'coll'} c, id, seq, ${x.data || RAW} data FROM docs WHERE deleted = 0 AND ${x.cond}`).bind(...x.args)));
  const res = await db.batch(q), seq = res[0].results[0].s;
  const changed = since > 0 ? res[1].results.map((r) => [r.c, r.id]) : [];
  const docs = res.slice(since > 0 ? 2 : 1).flatMap((r) => r.results.map(pack));
  return head(seq, since === 0) + `,"docs":[${docs.join(',')}],"changed":${JSON.stringify(changed)}}`;
};
