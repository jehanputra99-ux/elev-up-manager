/* Elev-Up Manager — Bank Soal post-test: kerangka kategori → topik → level → soal, impor/ekspor, dan mesin kuis */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = (EU.views = EU.views || {});
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const th = (t, c = '') => `<th class="px-4 py-3 ${c}">${t}</th>`;
  const isMaster = () => EU.state.role === 'master_trainer';
  EU.ui = EU.ui || {};

  // ---- kerangka
  EU.QUIZ_LEVELS = ['Dasar', 'Menengah', 'Lanjut'];
  EU.QUIZ_TYPES = { PG: 'Pilihan ganda (1 jawaban)', MULTI: 'Pilihan ganda (>1 jawaban)', BS: 'Benar / Salah' };
  EU.QUIZ_COUNT = 20; EU.QUIZ_MIN = 15; // paling banyak per post-test, dan jumlah yang disarankan per materi
  EU.QUIZ_MIX = { Dasar: 0.5, Menengah: 0.3, Lanjut: 0.2 }; // komposisi level per post-test
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  // Kolom file impor (CSV / XLSX) — sama dengan kolom template
  const COLS = ['materi', 'kategori', 'topik', 'level', 'tipe', 'pertanyaan', 'opsiA', 'opsiB', 'opsiC', 'opsiD', 'opsiE', 'jawaban', 'bobot', 'pembahasan', 'aktif'];
  const TEMPLATE = [
    ['', 'Outlet Technical', 'Espresso Dial-In', 'Dasar', 'PG', 'Variabel pertama yang diubah saat ekstraksi espresso terlalu cepat adalah…', 'Ukuran gelas', 'Grind size dibuat lebih halus', 'Suhu ruangan', 'Jenis susu', '', 'B', 1, 'Ekstraksi cepat = gilingan terlalu kasar; haluskan grind dulu sebelum mengubah dosis.', 'ya'],
    ['', 'Mandatory', 'Food Safety & K3', 'Menengah', 'MULTI', 'Pilih SEMUA yang termasuk prinsip penyimpanan bahan yang benar.', 'FIFO', 'Label tanggal buka', 'Bahan mentah di atas bahan siap saji', 'Suhu chiller dicek tiap shift', '', 'A,B,D', 2, 'Bahan mentah selalu disimpan di bawah bahan siap saji untuk mencegah kontaminasi silang.', 'ya'],
    ['', 'Certification', 'Verified Staff Belt', 'Dasar', 'BS', 'Urutan belt dari terendah adalah Putih, Kuning, Merah, Hitam.', 'Benar', 'Salah', '', '', '', 'A', 1, '', 'ya'],
  ];

  EU.quizValidate = (q) => validate(q);
  EU.quizBank = () => Store.all('quiz').filter((q) => q && q.pertanyaan);
  const live = (x) => x.aktif !== false && !validate(x), matTitle = (id) => (id ? (Store.get('materi', id) || { title: 'Materi sudah dihapus' }).title : '');
  const matList = () => Store.all('materi').filter((m) => m.status !== 'Archived').sort((a, b) => a.title.localeCompare(b.title));
  EU.materiQuiz = (id) => EU.quizBank().filter((x) => x.materiId === id && live(x)).length;
  // Perkiraan soal yang akan dipakai sesi, sama dengan build() di src/quiz.js
  EU.quizPlan = (materiId, cat) => {
    const all = EU.quizBank().filter(live), own = materiId ? all.filter((x) => x.materiId === materiId).length : 0;
    return { own, enough: own >= 5, n: Math.min(EU.QUIZ_COUNT, own >= 5 ? own : own + (all.filter((x) => x.kategori === cat && !x.materiId).length || (own ? 0 : all.filter((x) => x.kategori === cat).length))) };
  };
  EU.openMateriQuiz = (id) => { EU.ui.qb = { cat: 'ALL', lvl: 'ALL', q: '', mat: id }; EU.go('quiz_bank'); };
  const optsOf = (q) => (q.tipe === 'BS' ? ['Benar', 'Salah'] : LETTERS.map((l) => q['opsi' + l]).filter((o) => o != null && String(o).trim() !== ''));
  const keyOf = (q) => String(q.jawaban || '').toUpperCase().replace(/\s/g, '').split(',').filter(Boolean)
    .map((x) => (x === 'BENAR' ? 'A' : x === 'SALAH' ? 'B' : x)).filter((x, i, a) => a.indexOf(x) === i).sort().join(',');
  const validate = (q) => {
    if (!EU.CATEGORIES.includes(q.kategori)) return 'Kategori harus salah satu: ' + EU.CATEGORIES.join(', ');
    if (!q.topik) return 'Topik kosong';
    if (!EU.QUIZ_LEVELS.includes(q.level)) return 'Level harus Dasar / Menengah / Lanjut';
    if (!EU.QUIZ_TYPES[q.tipe]) return 'Tipe harus PG / MULTI / BS';
    if (!q.pertanyaan || q.pertanyaan.length < 5) return 'Pertanyaan kosong';
    const has = LETTERS.map((l) => String(q['opsi' + l] == null ? '' : q['opsi' + l]).trim() !== '');
    if (q.tipe !== 'BS' && has.some((x, i) => x && i && !has[i - 1])) return 'Opsi harus diisi berurutan dari A, tanpa ada yang dilewati';
    const n = optsOf(q).length, k = keyOf(q).split(',').filter(Boolean);
    if (q.tipe !== 'BS' && n < 2) return 'Minimal 2 opsi';
    if (!k.length) return 'Jawaban kosong';
    if (k.some((x) => LETTERS.indexOf(x) < 0 || LETTERS.indexOf(x) >= (q.tipe === 'BS' ? 2 : n))) return 'Jawaban menunjuk opsi yang tidak ada';
    if (q.tipe !== 'MULTI' && k.length > 1) return 'Tipe PG / BS hanya boleh 1 jawaban';
    return '';
  };
  const norm = (r) => {
    const low = {}; Object.keys(r).forEach((k) => (low[k.trim().toLowerCase()] = r[k])); // judul kolom boleh huruf besar/kecil
    // tanda ' di depan =, +, -, @ ditambahkan saat ekspor (pengaman Excel): buang lagi saat impor
    const g = (k) => { const v = low[k.toLowerCase()]; return v == null ? '' : String(v).trim().replace(/^'(?=[=+\-@])/, ''); };
    const cat = EU.CATEGORIES.find((c) => c.toLowerCase() === g('kategori').toLowerCase() || EU.cat(c).toLowerCase() === g('kategori').toLowerCase()) || g('kategori');
    const lvl = EU.QUIZ_LEVELS.find((c) => c.toLowerCase() === g('level').toLowerCase()) || g('level');
    const q = { kategori: cat, topik: g('topik'), level: lvl, tipe: g('tipe').toUpperCase(), pertanyaan: g('pertanyaan'), jawaban: g('jawaban').toUpperCase(),
      bobot: +g('bobot') > 0 ? +g('bobot') : 1, pembahasan: g('pembahasan'), aktif: !/^(tidak|no|0|false|nonaktif)$/i.test(g('aktif')) };
    LETTERS.forEach((l) => (q['opsi' + l] = g('opsi' + l)));
    const t = g('materi').toLowerCase().replace(/\s+/g, ' '), hit = t && matList().filter((m) => m.title.trim().toLowerCase().replace(/\s+/g, ' ') === t).sort((a, b) => (a.status === 'Published' ? 0 : 1) - (b.status === 'Published' ? 0 : 1))[0];
    q.materiId = hit ? hit.id : null; if (t && !hit) q.noMateri = g('materi');
    return q;
  };

  // ---- halaman Bank Soal (Master Trainer)
  const rowsOf = () => {
    const f = EU.ui.qb || (EU.ui.qb = { cat: 'ALL', lvl: 'ALL', q: '', mat: 'ALL' }), q = f.q.toLowerCase(), mat = f.mat || 'ALL';
    return EU.quizBank().filter((x) => (f.cat === 'ALL' || x.kategori === f.cat) && (f.lvl === 'ALL' || x.level === f.lvl) && (mat === 'ALL' || (mat === '-' ? !x.materiId : x.materiId === mat)) && (!q || `${x.topik} ${x.pertanyaan}`.toLowerCase().includes(q)))
      .sort((a, b) => EU.CATEGORIES.indexOf(a.kategori) - EU.CATEGORIES.indexOf(b.kategori) || String(a.topik).localeCompare(String(b.topik)) || EU.QUIZ_LEVELS.indexOf(a.level) - EU.QUIZ_LEVELS.indexOf(b.level));
  };
  const body = (rows) => rows.length ? rows.slice(0, 200).map((x) => { const err = validate(x); return `<tr class="align-top hover:bg-blue-50/40 ${x.aktif === false ? 'opacity-50' : ''}">
    <td class="px-4 py-2.5">${esc(EU.cat(x.kategori))}<div class="text-[10px] text-slate-500">${esc(x.topik)}</div>${x.materiId ? `<div class="text-[10px] text-bkBlue font-semibold">${esc(matTitle(x.materiId))}</div>` : ''}</td><td class="px-4 py-2.5">${esc(x.level)}</td><td class="px-4 py-2.5 font-mono text-[11px]">${esc(x.tipe)}</td>
    <td class="px-4 py-2.5">${esc(x.pertanyaan)}<div class="text-[10px] text-slate-500 mt-0.5">${optsOf(x).map((o, j) => `${LETTERS[j]}. ${esc(o)}`).join(' · ')}</div>${err ? `<div class="text-[10px] text-bkRed font-semibold mt-0.5">⚠ ${esc(err)}</div>` : ''}</td>
    <td class="px-4 py-2.5 text-center font-bold text-emerald-700">${esc(keyOf(x))}</td><td class="px-4 py-2.5 text-center">${x.bobot || 1}</td><td class="px-4 py-2.5 text-center">${EU.editBtn('quiz', x.id)}</td></tr>`; }).join('') : EU.empty('Belum ada soal. Tambah satu per satu atau impor dari template.', 7);
  V.quizBank = () => {
    const bank = EU.quizBank(), f = EU.ui.qb || (EU.ui.qb = { cat: 'ALL', lvl: 'ALL', q: '', mat: 'ALL' }), mats = matList(), rows = rowsOf();
    const cell = (c, l) => bank.filter((x) => x.kategori === c && x.level === l && x.aktif !== false).length;
    const ready = (n) => (n >= EU.QUIZ_MIN ? '<span class="text-emerald-700 font-bold">Siap</span>' : `<span class="text-bkOrange font-semibold">Kurang ${EU.QUIZ_MIN - n}</span>`);
    const topics = (c) => [...new Set(bank.filter((x) => x.kategori === c).map((x) => x.topik))].length;
    return `<div class="${card} p-5 mb-5"><div class="flex flex-wrap justify-between gap-3 mb-3"><div><h3 class="text-sm font-bold">Kerangka Bank Soal</h3>
      <p class="text-[11px] text-slate-500">Tiap post-test mengambil sampai ${EU.QUIZ_COUNT} soal acak dari materi yang dibahas di sesinya, sama untuk semua crew. Materi yang soalnya kurang dari 5 ditambah dari kategori sesi. Komposisi ${EU.QUIZ_LEVELS.map((l) => Math.round(EU.QUIZ_MIX[l] * 100) + '% ' + l).join(', ')}. Lulus bila skor ≥ ${EU.PASS_SCORE}. Kategori yang belum punya soal tidak bisa menjalankan post-test.</p></div>
      <div class="flex flex-wrap gap-2 items-start text-xs">
        <button onclick="EU.openRecord('quiz', null, EU.quizTemplate())" class="px-4 py-2 rounded-full bg-bkBlue text-white font-semibold">+ Tambah Soal</button>
        <button onclick="EU.downloadQuizTemplate()" class="px-4 py-2 rounded-full border border-slate-300 bg-white font-semibold">Unduh template</button>
        <label class="px-4 py-2 rounded-full border border-slate-300 bg-white font-semibold cursor-pointer">Impor CSV / XLSX<input type="file" accept=".csv,.xlsx,.xls" class="hidden" onchange="EU.importQuiz(this.files[0]); this.value=''"></label>
        <button onclick="EU.exportQuiz()" class="px-4 py-2 rounded-full border border-slate-300 bg-white font-semibold">Unduh CSV</button></div></div>
      <div class="overflow-x-auto"><table class="w-full text-xs text-left"><thead><tr class="bg-slate-100 font-bold">${th('Kategori')}${th('Topik', 'text-center')}${EU.QUIZ_LEVELS.map((l) => th(l, 'text-center')).join('')}${th('Total aktif', 'text-center')}${th('Siap dipakai?', 'text-center')}</tr></thead>
      <tbody class="divide-y divide-slate-100">${EU.CATEGORIES.map((c) => { const tot = EU.QUIZ_LEVELS.reduce((n, l) => n + cell(c, l), 0); return `<tr><td class="px-4 py-2 font-semibold">${esc(EU.cat(c))}</td><td class="px-4 py-2 text-center">${topics(c)}</td>${EU.QUIZ_LEVELS.map((l) => `<td class="px-4 py-2 text-center">${cell(c, l)}</td>`).join('')}<td class="px-4 py-2 text-center font-bold">${tot}</td>
        <td class="px-4 py-2 text-center">${ready(tot)}</td></tr>`; }).join('')}</tbody></table></div>
      <h3 class="text-sm font-bold mt-5 mb-1">Soal per materi</h3><p class="text-[11px] text-slate-500 mb-2">Disarankan ${EU.QUIZ_MIN} sampai ${EU.QUIZ_COUNT} soal per materi. Tekan nama materi untuk melihat soalnya.</p>
      ${mats.length ? `<div class="grid sm:grid-cols-2 gap-x-6 text-xs">${mats.map((m) => { const n = EU.materiQuiz(m.id); return `<div class="flex items-center justify-between gap-3 py-2 border-b border-slate-100"><button type="button" onclick="EU.openMateriQuiz('${esc(m.id)}')" class="min-w-0 text-left font-semibold text-bkBlue hover:underline">${esc(m.title)}</button><span class="shrink-0"><strong>${n}</strong> soal • ${ready(n)}${n < EU.QUIZ_MIN && m.type !== 'link' ? ` • <button type="button" onclick="EU.openSoal('${esc(m.id)}')" class="font-semibold text-bkBlue hover:underline">${EU.soalDraf(m.id) ? `Cek ${EU.soalDraf(m.id)} soal` : 'Buat otomatis'}</button>` : ''}</span></div>`; }).join('')}</div>` : '<p class="text-xs text-slate-500">Belum ada materi.</p>'}</div>
    <div class="${card} p-5"><div class="flex flex-wrap gap-2 mb-3 text-xs">
      <input oninput="EU.ui.qb.q=this.value; EU.refreshQuizBank()" value="${esc(f.q)}" placeholder="Cari topik / pertanyaan…" class="px-3 py-2 border border-slate-300 rounded-full w-60 bg-white">
      <select onchange="EU.ui.qb.cat=this.value; EU.refreshQuizBank()" class="px-3 py-2 border border-slate-300 rounded-full bg-white"><option value="ALL">Semua Kategori</option>${EU.options(EU.catOpts(), f.cat)}</select>
      <select aria-label="Materi" onchange="EU.ui.qb.mat=this.value; EU.refreshQuizBank()" class="px-3 py-2 border border-slate-300 rounded-full bg-white max-w-full">${EU.options([['ALL', 'Semua Materi'], ['-', 'Tanpa materi'], ...mats.map((m) => [m.id, m.title])], f.mat || 'ALL')}</select>
      <select onchange="EU.ui.qb.lvl=this.value; EU.refreshQuizBank()" class="px-3 py-2 border border-slate-300 rounded-full bg-white"><option value="ALL">Semua Level</option>${EU.options(EU.QUIZ_LEVELS, f.lvl)}</select>
      <span id="qb-count" class="self-center text-slate-500">${rows.length} soal</span></div>
      <div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Kategori / Topik')}${th('Level')}${th('Tipe')}${th('Pertanyaan & opsi')}${th('Kunci', 'text-center')}${th('Bobot', 'text-center')}${th('', 'text-center')}</tr></thead>
      <tbody id="qb-body" class="divide-y divide-slate-200">${body(rows)}</tbody></table></div></div>`;
  };
  EU.refreshQuizBank = () => { const b = EU.$('qb-body'); if (!b) return; const r = rowsOf(); b.innerHTML = body(r); const c = EU.$('qb-count'); if (c) c.textContent = r.length + ' soal'; };
  EU.quizTemplate = () => { const f = EU.ui.qb || {}; const m = f.mat && f.mat !== 'ALL' && f.mat !== '-' ? Store.get('materi', f.mat) : null; return { materiId: m ? m.id : null, kategori: m ? m.category : f.cat && f.cat !== 'ALL' ? f.cat : EU.CATEGORIES[0], topik: '', level: 'Dasar', tipe: 'PG', pertanyaan: '', opsiA: '', opsiB: '', opsiC: '', opsiD: '', opsiE: '', jawaban: 'A', bobot: 1, pembahasan: '', aktif: true }; };
  EU.downloadQuizTemplate = () => EU.exportCSV('Template Bank Soal Elev-Up.csv', [COLS, ...TEMPLATE]);
  EU.exportQuiz = () => EU.exportCSV('Bank Soal Elev-Up.csv', [['id', ...COLS], ...EU.quizBank().map((q) => [q.id, ...COLS.map((k) => (k === 'materi' ? matTitle(q.materiId) : k === 'aktif' ? (q.aktif === false ? 'tidak' : 'ya') : q[k] == null ? '' : q[k]))])]);
  EU.importQuiz = async (file) => {
    if (!file || !isMaster()) return;
    let rows = [];
    try {
      if (/\.xlsx?$/i.test(file.name)) { await EU.loadLib('xlsx'); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }); rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); }
      else rows = Papa.parse((await file.text()).replace(/^\ufeff/, ''), { header: true, skipEmptyLines: true }).data;
    } catch (e) { return EU.toast('File tidak bisa dibaca.', 'error'); }
    const ok = [], bad = [], same = (q) => (q.materiId || '') + '|' + q.pertanyaan.trim().toLowerCase(), old = new Map(EU.quizBank().map((q) => [same(q), q.id])); let again = 0;
    rows.forEach((r, i) => { const q = norm(r); const err = q.noMateri ? `Materi "${q.noMateri}" tidak ada di aplikasi. Samakan dengan judul di menu Materi Training` : validate(q); delete q.noMateri; const was = old.get(same(q)); if (err) bad.push(`Baris ${i + 2}: ${err}`); else ok.push({ ...q, id: /^[\w.-]+$/.test(String(r.id == null ? '' : r.id).trim()) ? String(r.id).trim() : was || EU.uid('Q') }); if (!err && was) again++; });
    if (!ok.length) return EU.toast('Tidak ada soal valid. ' + (bad[0] || ''), 'error');
    if (!confirm(`${ok.length} soal valid akan dimasukkan${bad.length ? `, ${bad.length} baris dilewati:\n${bad.slice(0, 8).join('\n')}${bad.length > 8 ? '\n…' : ''}` : ''}.${again ? `\n\n${again} di antaranya sudah ada di bank dan akan diperbarui, tidak jadi dobel.` : ''}\n\nLanjut?`)) return;
    let n = 0; for (const q of ok) { Store.put('quiz', q); if (++n % 40 === 0) await new Promise((res) => setTimeout(res, 300)); }
    EU.audit('Bank soal diimpor', file.name, `${ok.length} soal`);
    EU.toast(ok.length + ' soal masuk ke bank.'); EU.render();
  };
})();
