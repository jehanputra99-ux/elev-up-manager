/* Elev-Up Manager — Soal otomatis: dibuat dari isi materi setelah diterbitkan, dicek Master Trainer, baru dipakai di post-test */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = (EU.views = EU.views || {});
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm', L = ['A', 'B', 'C', 'D', 'E'], PART = 12000, ROUND = 7;
  const isMaster = () => EU.state.role === 'master_trainer';
  let G = null; // pembuatan yang sedang berjalan: { mid, n, say }
  const E = {}; // pesan terakhir per materi
  EU.ui = EU.ui || {};

  const all = (mid) => EU.quizBank().filter((q) => q.materiId === mid), isDraft = (q) => !!q.draf && q.aktif === false;
  const drafts = (mid) => all(mid).filter(isDraft).sort((a, b) => !!a.ragu - !!b.ragu), sure = (mid) => drafts(mid).filter((q) => !q.ragu);
  EU.soalDraf = (mid) => drafts(mid).length;
  EU.soalJalan = (mid) => !!G && G.mid === mid;
  EU.openSoal = (mid) => { EU.ui.soalMat = mid; EU.go('soal_materi'); };
  const show = () => { if (EU.viewing() === 'soal_materi') EU.render(); };

  // ---- ambil teks materi
  const textOf = async (m) => {
    if (m.type === 'link') throw new Error('Materi berupa tautan tidak bisa dibaca aplikasi. Upload filenya sebagai PDF atau PowerPoint.');
    if (m.type === 'slide') return m.slides.map((s) => [s.title, ...(s.bullets || []).map((x) => x.replace(/^>\s*/, '')), s.notes ? 'Penjelasan trainer: ' + s.notes : ''].filter(Boolean).join('\n'));
    const lib = await EU.loadPdfJs(), doc = await lib.getDocument({ url: await EU.fileUrl(m.pdfId), isEvalSupported: false }).promise, out = [];
    for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); out.push(c.items.map((x) => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim()); }
    doc.destroy(); return out;
  };
  // dibagi rata supaya soal tersebar dari awal sampai akhir materi
  const split = (pages) => {
    const total = pages.reduce((n, p) => n + p.length + 2, 0), parts = Math.max(1, Math.ceil(total / PART)), size = total / parts, out = [''];
    pages.forEach((p) => { if (out[out.length - 1].length >= size && out.length < parts) out.push(''); out[out.length - 1] += p + '\n\n'; });
    return out.map((t) => t.trim().slice(0, 24000)).filter((t) => t.length >= 200);
  };
  EU.buatSoal = async (mid) => {
    const m = Store.get('materi', mid); if (!m || !isMaster()) return; if (G) return EU.toast('Masih membuat soal untuk materi lain. Tunggu sebentar.', 'warning');
    const my = (G = { mid, n: 0, say: 'Membaca isi materi…' }), unsure = []; let extra = 0; E[mid] = ''; show();
    const add = (q) => Store.put('quiz', { ...q, id: EU.uid('Q'), materiId: mid, kategori: m.category, aktif: false, draf: true });
    // yang kuncinya diragukan hanya disimpan kalau soal yang yakin masih kurang
    const flush = () => { if (my.n < EU.QUIZ_MIN) { const u = unsure.splice(0).slice(0, EU.QUIZ_COUNT - my.n); u.forEach(add); extra = u.length; } };
    try {
      const pages = await textOf(m), parts = split(pages); if (!parts.length) throw new Error(m.type === 'pdf' ? 'Tulisan di PDF ini tidak terbaca, mungkin isinya gambar. Upload versi PowerPoint-nya, atau PDF yang diunduh langsung dari PowerPoint atau Google Slides.' : 'Isi materinya terlalu sedikit untuk dibuat soal.');
      const avoid = all(mid).map((q) => q.pertanyaan), used = Math.min(parts.length, 6); let dry = 0;
      for (let i = 0; i < 6 && my.n < EU.QUIZ_COUNT && dry < 2; i++) {
        my.say = `Membuat soal dan mengecek kuncinya… ${my.n} dari ${EU.QUIZ_COUNT} siap`; show();
        const r = await EU.api('soal', { text: parts[used < parts.length ? Math.floor((i * parts.length) / 6) : i % parts.length], n: Math.min(ROUND, EU.QUIZ_COUNT - my.n), avoid }); if (G !== my || !isMaster()) return;
        r.soal.forEach((q) => { avoid.push(q.pertanyaan); if (q.ragu) unsure.push(q); else { my.n++; add(q); } });
        if (!r.soal.length) dry++;
      }
      flush(); if (!my.n && !extra) throw new Error(`AI belum bisa menyusun soal dari materi ini. Tulisan yang terbaca dari filemu (${pages.join('').length} huruf): “${pages.join(' ').replace(/\s+/g, ' ').trim().slice(0, 160)}…”. Kalau tulisannya berantakan, upload versi PowerPoint-nya.`);
      EU.audit('Soal otomatis dibuat', mid, `${my.n + extra} soal • ${m.title}`); EU.toast(`${my.n + extra} soal siap dicek.`);
    } catch (e) { E[mid] = (e && e.message) || String(e); if (isMaster() && G === my) flush(); if (my.n + extra) E[mid] += ` ${my.n + extra} soal yang sudah jadi tetap tersimpan.`; }
    if (G === my) G = null; show();
  };
  // Dipanggil setelah materi terbit. Materi yang sudah punya soal tidak dibuatkan lagi tanpa diminta.
  EU.soalSetelahTerbit = (m, changed) => {
    if (m.type === 'link') return false; const has = all(m.id).length;
    if (has && !changed) return false; EU.ui.soalGanti = has ? m.id : ''; EU.openSoal(m.id); if (!has) EU.buatSoal(m.id); return true;
  };

  // ---- setujui atau buang
  EU.pakaiSoal = (mid, swap) => {
    const d = sure(mid), old = all(mid).filter((q) => q.aktif !== false); if (!d.length || !isMaster()) return;
    if (swap) old.forEach((q) => Store.put('quiz', { ...q, aktif: false }));
    d.forEach((q) => Store.put('quiz', { ...q, aktif: true, draf: false }));
    EU.ui.soalGanti = ''; EU.audit('Soal post-test disetujui', mid, `${d.length} soal${swap ? `, ${old.length} soal lama dinonaktifkan` : ''}`); EU.toast(`${d.length} soal siap dipakai di post-test.`); EU.render();
  };
  EU.kunciBenar = (id) => { const q = Store.get('quiz', id); if (!q || !isMaster()) return; Store.put('quiz', { ...q, ragu: false }); EU.render(); };
  EU.buangSoal = (id) => { const q = Store.get('quiz', id); if (!q || !isMaster() || !confirm('Hapus soal ini?')) return; Store.put('quiz', { id, deleted: true }); EU.render(); };

  const item = (q, i) => { const k = String(q.jawaban).split(','); return `<li class="${card} p-4 text-xs"><div class="flex items-start justify-between gap-3"><div class="text-sm font-bold">${i + 1}. ${esc(q.pertanyaan)}</div><div class="shrink-0 flex gap-3">${EU.editBtn('quiz', q.id, 'Ubah')}<button type="button" onclick="EU.buangSoal('${esc(q.id)}')" class="text-bkRed font-semibold hover:underline">Hapus</button></div></div>
    <ul class="mt-2 space-y-1">${(q.tipe === 'BS' ? ['Benar', 'Salah'] : L.map((l) => q['opsi' + l])).map((o, j) => (o ? `<li class="px-3 py-1.5 rounded-lg ${k.includes(L[j]) ? 'bg-emerald-50 text-emerald-700 font-bold' : 'bg-slate-50'}">${L[j]}. ${esc(o)}${k.includes(L[j]) ? ' ✓ kunci' : ''}</li>` : '')).join('')}</ul>
    ${isDraft(q) && q.ragu ? `<div class="mt-2 rounded-lg bg-orange-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2"><span class="font-semibold text-bkOrange">${esc(q.alasan || 'AI ragu dengan kuncinya.')} Belum ikut dipakai.</span><button type="button" onclick="EU.kunciBenar('${esc(q.id)}')" class="font-bold text-bkBlue hover:underline">Tetap pakai</button></div>` : ''}
    ${q.pembahasan ? `<p class="mt-2 text-slate-600">${esc(q.pembahasan)}</p>` : ''}${q.sumber ? `<p class="mt-1 text-[11px] text-slate-500">Dari materi: “${esc(q.sumber)}”</p>` : ''}<div class="mt-1 text-[11px] text-slate-500">${esc(q.level)} • ${esc(q.topik)}</div></li>`; };
  V.soalMateri = () => {
    const mid = EU.ui.soalMat, m = mid && Store.get('materi', mid); if (!m) return `<div class="${card} p-8 text-center text-sm">Pilih materinya dulu. <button class="text-bkBlue font-semibold" onclick="EU.go('materi')">Buka Materi Training</button></div>`;
    const d = drafts(mid), nOk = sure(mid).length, on = all(mid).filter((q) => q.aktif !== false), run = G && G.mid === mid, make = (t, c) => EU.btn(t, `EU.buatSoal('${esc(mid)}')`, c);
    const use = nOk && !run ? (on.length ? EU.btn(`Ganti soal lama dengan ${nOk} soal ini`, `EU.pakaiSoal('${esc(mid)}', true)`, 'bg-emerald-600 text-white hover:bg-emerald-700') + EU.btn('Tambahkan ke soal lama', `EU.pakaiSoal('${esc(mid)}')`, 'bg-white border border-slate-300 hover:bg-slate-50') : EU.btn(`Pakai ${nOk} soal ini`, `EU.pakaiSoal('${esc(mid)}')`, 'bg-emerald-600 text-white hover:bg-emerald-700')) : '';
    return `<div class="max-w-3xl"><div class="${card} p-5 mb-4"><div class="text-base font-bold break-words">${esc(m.title)}</div>
      <p class="text-xs text-slate-500 mt-1">${on.length ? `${on.length} soal sudah dipakai di post-test.` : 'Belum ada soal yang dipakai untuk materi ini.'}${d.length ? ` ${d.length} soal menunggu dicek.` : ''}</p>
      ${run ? `<div class="mt-4 rounded-xl bg-blue-50 px-4 py-4 text-sm font-bold text-bkBlue" role="status">${esc(G.say)}<div class="text-xs font-normal text-slate-600 mt-1">Biasanya sekitar 1 sampai 2 menit. Jangan tutup aplikasinya dulu.</div></div>` : ''}
      ${!run && E[mid] ? `<div class="mt-4 rounded-xl bg-orange-50 px-4 py-3 text-xs font-semibold text-bkOrange" role="alert">${esc(E[mid])}</div>` : ''}
      ${!run && EU.ui.soalGanti === mid && !d.length ? '<p class="mt-3 text-xs font-semibold text-bkOrange">File materinya baru diganti. Soal lama masih dipakai. Buat soal baru kalau isinya berubah.</p>' : ''}
      ${d.length && !run ? '<p class="mt-3 text-xs">Baca dulu soal dan kuncinya. Kunci yang salah langsung memengaruhi nilai crew. Yang kurang cocok bisa diubah atau dihapus. Soal bertanda oranye baru ikut dipakai setelah kamu tekan <strong>Tetap pakai</strong>.</p>' : ''}
      ${run ? '' : `<div class="flex flex-wrap gap-2 mt-4">${use}${m.type === 'link' ? '' : make(d.length || on.length ? 'Buat soal tambahan' : 'Buat soal otomatis', use ? 'bg-slate-200 hover:bg-slate-300' : 'bg-bkBlue text-white hover:bg-bkBlueDark')}</div>`}</div>
      ${d.length ? `<h3 class="text-sm font-bold mb-2">Menunggu dicek (${d.length})</h3><ol class="space-y-3 mb-6">${d.map(item).join('')}</ol>` : ''}
      ${d.length && use ? `<div class="flex flex-wrap gap-2 mb-6">${use}</div>` : ''}
      ${on.length ? `<h3 class="text-sm font-bold mb-2">Dipakai di post-test (${on.length})</h3><ol class="space-y-3">${on.map(item).join('')}</ol>` : ''}</div>`;
  };
})();
