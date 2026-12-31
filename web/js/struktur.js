/* Elev-Up Manager — struktur organisasi. Isinya dari lembar Struktur di Excel profil sabuk, bukan dari kode ini. */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = EU.views, isMaster = () => EU.state.role === 'master_trainer', low = (v) => String(v || '').trim().toLowerCase();
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  // nama jabatan di data crew boleh beda dengan di bagan: "Waitress / Cashier" cocok dengan Waitress maupun Cashier
  const ALIAS = { waiters: 'waitress', 'head store (hs)': 'head store', ahs: 'assistant head store' };
  const names = (t) => t.split('/').map(low), same = (t, job) => !!job && names(t).includes(ALIAS[low(job)] || low(job));
  const mine = () => { if (isMaster()) return EU.isOwner() ? 'Master Trainer' : ''; const s = EU.staffById(EU.state.staffId); return EU.state.role === 'store_trainer' ? 'Store Trainer' : s ? s.workType : ''; };

  // Periksa isi lembar Struktur. Mengembalikan { nodes } atau { bad }.
  EU.readOrg = (rows, T) => {
    const nodes = [], bad = []; rows.forEach((r, i) => { const b = T(r.bagan, 100) || 'Struktur', t = T(r.jabatan, 100); if (!t) return; if (nodes.some((x) => x.b === b && low(x.t) === low(t))) return bad.push(`Lembar Struktur baris ${i + 2}: jabatan "${t}" tertulis dua kali di bagan ${b}`); nodes.push({ b, t, up: T(r.atasan, 100), s: T(r.keterangan, 200) }); });
    nodes.forEach((x) => {
      if (!x.up) return; const find = (t) => nodes.find((y) => y.b === x.b && low(y.t) === low(t)), p = find(x.up); if (!p) return bad.push(`Lembar Struktur: atasan "${x.up}" untuk ${x.t} tidak ada di bagan ${x.b}`); x.up = p.t;
      for (let y = p, n = 0; y; y = y.up && find(y.up)) if (y === x || ++n > 200) { bad.push(`Lembar Struktur: ${x.t} jadi atasan untuk dirinya sendiri`); break; }
    });
    return { nodes, bad };
  };

  V.struktur = () => {
    const d = Store.get('jobs', 'ORG'), all = (d && d.nodes) || [], me = mine(), roles = Store.all('jobs').filter((j) => j.kind === 'role');
    if (!all.length) return `<div class="${card} p-8 max-w-lg mx-auto text-center"><div class="text-lg font-bold mb-2">Struktur organisasi belum ada</div><p class="text-sm text-slate-600">${isMaster() ? 'Isi lembar "Struktur" di file Excel, lalu upload lewat Sabuk Crew → Upload Excel.' : 'Akan muncul di sini setelah Master Trainer menerbitkannya.'}</p></div>`;
    const node = (x, top) => { const on = same(x.t, me), r = roles.find((j) => same(x.t, j.name)), tag = r ? 'button' : 'div'; return `<${tag} ${r ? `type="button" onclick="EU.openRole('${esc(r.id)}')"` : ''} class="org-n ${on ? 'me' : top ? 'top' : ''}">${on ? '<b>Posisimu</b>' : ''}${esc(x.t)}${x.s ? `<small>${esc(x.s)}</small>` : ''}${r ? '<i>Lihat profil</i>' : ''}</${tag}>`; };
    const tree = (l, x, top) => { const k = l.filter((y) => y.up === x.t), leaf = (y) => !l.some((z) => z.up === y.t); const st = k.length > 1 && k.every(leaf); return `<li${st ? ' class="wide"' : ''}>${node(x, top)}${k.length ? `<ul class="${st ? 'stack' : 'row'}">${k.map((y) => tree(l, y)).join('')}</ul>` : ''}</li>`; };
    // bagan yang memuat posisi orangnya tampil lebih dulu
    const charts = [...new Set(all.map((x) => x.b))].map((b) => ({ b, l: all.filter((x) => x.b === b) })), has = ({ l }) => l.some((x) => same(x.t, me));
    return `${isMaster() && !d.published ? '<p class="text-xs p-3 mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">Masih draf, baru kamu yang bisa melihat. Terbitkan dari halaman Sabuk Crew.</p>' : ''}${charts.sort((a, b) => has(b) - has(a)).map(({ b, l }) => `<section class="${card} p-5 mb-5" data-org="${esc(b)}"><h2 class="text-sm font-bold mb-4">${esc(b)}</h2><div class="org"><ul>${l.filter((x) => !x.up).map((x) => tree(l, x, true)).join('')}</ul></div></section>`).join('')}`;
  };
})();
