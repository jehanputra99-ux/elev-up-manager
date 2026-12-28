/* Elev-Up Manager — Materi: pustaka (Master Trainer), editor slide/PDF/tautan, presenter mode (Store Trainer) */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = (EU.views = EU.views || {});
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const isMaster = () => EU.state.role === 'master_trainer';
  const TYPES = { slide: 'Slide', pdf: 'PDF', link: 'Tautan' };
  const MIN_PRESENT_SEC = 15; // presentasi < 15 detik tidak dicatat di sesi (anti salah klik)
  EU.ui = EU.ui || {};
  EU.ui.materiCat = 'ALL'; EU.ui.materiStatus = 'ALL'; EU.ui.draft = null; EU.ui.draftSlide = 0;

  const safeHttps = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch (e) { return null; } };
  EU.materiPublished = () => Store.all('materi').filter((m) => m.status === 'Published');
  EU.materiUsage = (id) => Store.all('sessions').filter((s) => s.materiId === id).length;
  const statusBadge = (s) => {
    const m = { Published: 'bg-emerald-100 text-emerald-700', Draft: 'bg-amber-100 text-amber-700', Archived: 'bg-slate-200 text-slate-600' };
    return `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${m[s]}">${s === 'Published' ? 'Terbit' : s === 'Draft' ? 'Draft' : 'Arsip'}</span>`;
  };

  // =================================================================== LIBRARY
  V.materi = () => {
    const all = Store.all('materi').filter((m) => (isMaster() ? true : m.status === 'Published'));
    const cat = EU.ui.materiCat, st = EU.ui.materiStatus;
    const list = all.filter((m) => (cat === 'ALL' || m.category === cat) && (!isMaster() || st === 'ALL' || m.status === st)).sort((a, b) => ((b.updatedAt || '') > (a.updatedAt || '') ? 1 : -1));
    return `<div class="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div class="flex flex-wrap gap-2">
        <select onchange="EU.ui.materiCat=this.value; EU.render()" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white"><option value="ALL">Semua Kategori</option>${EU.options(EU.catOpts(), cat)}</select>
        ${isMaster() ? `<select onchange="EU.ui.materiStatus=this.value; EU.render()" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white">${EU.options([['ALL', 'Semua Status'], ['Published', 'Terbit'], ['Draft', 'Draft'], ['Archived', 'Arsip']], st)}</select>` : ''}
      </div>
      ${isMaster() ? `<button onclick="EU.newMateri()" class="px-4 py-2 rounded-full bg-bkBlue hover:bg-bkBlueDark text-white text-xs font-semibold">+ Upload Materi</button>` : `<p class="text-xs text-slate-500">Materi disiapkan Master Trainer. Pilih materi lalu <strong>Mulai Presentasi</strong>, atau pasang materi di sesi lewat detail sesinya.</p>`}
    </div>
    ${list.length ? `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${list.map((m) => {
      const n = m.type === 'slide' ? `${(m.slides || []).length} slide` : TYPES[m.type];
      return `<div class="${card} p-5 flex flex-col">
        <div class="flex items-start justify-between gap-2 mb-2"><span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-bkBlue text-[10px] font-bold">${esc(EU.cat(m.category))}</span>${isMaster() ? statusBadge(m.status) : ''}</div>
        <h3 class="text-sm font-bold text-bkBlack">${esc(m.title)}</h3>
        <p class="text-xs text-slate-500 mt-1 flex-1">${esc(m.description || '')}</p>
        <div class="text-[11px] text-slate-500 mt-3">${n} • ~${m.durationMin || '-'} menit • v${m.version || 0} • dipakai di ${EU.materiUsage(m.id)} sesi</div>${isMaster() ? `<button type="button" onclick="EU.openSoal('${esc(m.id)}')" class="text-left text-[11px] font-semibold text-bkBlue hover:underline mt-1">${EU.soalDraf(m.id) ? `${EU.soalDraf(m.id)} soal menunggu dicek` : EU.materiQuiz(m.id) ? `${EU.materiQuiz(m.id)} soal post-test` : 'Belum punya soal. Buat otomatis'}</button>` : ''}
        <div class="flex flex-wrap gap-2 mt-4">
          ${m.status === 'Published' || isMaster() ? `<button onclick="EU.present('${m.id}')" class="px-3.5 py-1.5 rounded-full bg-bkOrange text-white text-[11px] font-semibold">${isMaster() ? 'Preview' : '▶ Mulai Presentasi'}</button>` : ''}
          ${isMaster() ? `<button onclick="EU.editMateri('${m.id}')" class="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold">Edit</button>
            ${m.status === 'Published' ? `<button onclick="EU.setMateriStatus('${m.id}','Draft')" class="px-3.5 py-1.5 rounded-full bg-slate-100 text-[11px] font-semibold">Tarik</button>` : m.status === 'Draft' ? `<button onclick="EU.setMateriStatus('${m.id}','Published')" class="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold">Terbitkan</button>` : `<button onclick="EU.setMateriStatus('${m.id}','Draft')" class="px-3.5 py-1.5 rounded-full bg-slate-100 text-[11px] font-semibold">Pulihkan</button>`}
            ${m.status !== 'Archived' ? `<button onclick="EU.setMateriStatus('${m.id}','Archived')" class="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold">Arsipkan</button>` : ''}` : ''}
        </div></div>`; }).join('')}</div>`
    : `<div class="${card} p-10 text-center text-sm text-slate-500">${isMaster() ? 'Belum ada materi. Klik <strong>+ Upload Materi</strong>, lalu pilih file PDF atau PowerPoint.' : 'Belum ada materi yang diterbitkan Master Trainer.'}</div>`}`;
  };
  EU.setMateriStatus = (id, status) => {
    const m = Store.get('materi', id); if (!m || !isMaster()) return;
    const publish = status === 'Published';
    Store.put('materi', { ...m, status, version: publish ? (m.version || 0) + 1 : m.version || 0, updatedAt: EU.today(), updatedBy: EU.state.user.name });
    EU.audit('Materi ' + status, id, m.title);
    if (publish) EU.notify('role:store_trainer', 'Materi baru: ' + m.title, `${m.category} • v${(m.version || 0) + 1}. Tersedia di menu Materi Training.`, 'materi');
    EU.toast(publish ? 'Materi diterbitkan ke Store Trainer.' : 'Status materi diperbarui.', 'info');
  };

  // =================================================================== EDITOR
  EU.newMateri = () => {
    EU.ui.draft = { id: EU.uid('MAT'), title: '', category: EU.ui.lastCat || 'Mandatory', description: '', type: 'slide', durationMin: 60, status: 'Draft', version: 0, slides: [{ title: '', bulletsText: '', notes: '', imageId: null }], pdfId: null, pdfName: '', linkUrl: '', notes: '', createdBy: EU.state.user.name };
    EU.ui.draftSlide = 0; EU.ui.matAdv = false; EU.ui.matBusy = ''; EU.go('materi_edit');
  };
  EU.editMateri = (id) => {
    const m = Store.get('materi', id); if (!m) return;
    EU.ui.draft = JSON.parse(JSON.stringify(m));
    EU.ui.draft.slides = (m.slides && m.slides.length ? m.slides : [{ title: '', bullets: [], notes: '' }]).map((s) => ({ title: s.title || '', bulletsText: (s.bullets || []).join('\n'), notes: s.notes || '', imageId: s.imageId || null, art: s.art || null }));
    EU.ui.draftSlide = 0; EU.ui.matAdv = m.type === 'link'; EU.ui.matBusy = ''; EU.go('materi_edit');
  };
  EU.dField = (k, v, rerender) => { if (!EU.ui.draft) return; EU.ui.draft[k] = v; if (rerender) EU.render(); };
  EU.sField = (k, v) => { const d = EU.ui.draft; const s = d && d.slides[EU.ui.draftSlide]; if (!s) return; s[k] = v; if (k !== 'notes' && s.art) { s.art = null; const el = EU.$('art-note'); if (el) el.textContent = 'Slide ini sekarang memakai tampilan bawaan aplikasi, karena isinya kamu ubah.'; } };
  EU.selSlide = (i) => { EU.ui.draftSlide = i; EU.render(); };
  EU.addSlide = () => { const d = EU.ui.draft; d.slides.push({ title: '', bulletsText: '', notes: '', imageId: null }); EU.ui.draftSlide = d.slides.length - 1; EU.render(); };
  EU.delSlide = (i) => { const d = EU.ui.draft; if (d.slides.length <= 1) return EU.toast('Minimal 1 slide.', 'warning'); d.slides.splice(i, 1); EU.ui.draftSlide = Math.min(EU.ui.draftSlide, d.slides.length - 1); EU.render(); };
  EU.moveSlide = (i, dir) => { const d = EU.ui.draft, j = i + dir; if (j < 0 || j >= d.slides.length) return; [d.slides[i], d.slides[j]] = [d.slides[j], d.slides[i]]; EU.ui.draftSlide = j; EU.render(); };
  EU.cancelDraft = () => { EU.ui.draft = null; EU.go('materi'); };

  EU.uploadSlideImage = async (input) => {
    const f = input.files && input.files[0], slide = EU.ui.draft && EU.ui.draft.slides[EU.ui.draftSlide]; if (!f || !slide) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return EU.toast('Gambar harus PNG, JPG, WEBP atau GIF.', 'warning');
    if (f.size > 8 * 1024 * 1024) return EU.toast('Gambar maksimal 8 MB.', 'warning');
    try { EU.toast('Mengunggah gambar…', 'info'); const r = await EU.uploadFile(f); slide.imageId = r.id; slide.art = null; EU.render(); } // slide asal, walau pengguna sudah pindah slide
    catch (e) { EU.toast('Upload gagal: ' + ((e && e.message) || e), 'error'); }
  };
  EU.uploadPdf = async (input) => {
    const f = input.files && input.files[0], d = EU.ui.draft; if (!f || !d) return;
    if (f.type !== 'application/pdf') return EU.toast('File harus PDF.', 'warning');
    if (f.size > 20 * 1024 * 1024) return EU.toast('PDF maksimal 20 MB. Kompres dulu filenya.', 'warning');
    try { EU.toast('Mengunggah PDF…', 'info'); const r = await EU.uploadFile(f); d.pdfId = r.id; d.pdfName = f.name; EU.render(); }
    catch (e) { EU.toast('Upload gagal: ' + ((e && e.message) || e), 'error'); }
  };

  // ---- jalur utama: satu file, nama materi mengikuti nama file
  const filled = (d) => (d.type === 'pdf' ? !!d.pdfId : d.type === 'link' ? !!d.linkUrl : d.slides.some((s) => s.title || s.bulletsText || s.imageId));
  EU.uploadMateri = async (f) => {
    const d = EU.ui.draft; if (!f || !d || EU.ui.matBusy) return;
    const pdf = /\.pdf$/i.test(f.name), here = () => EU.ui.draft === d, busy = (t) => { if (!here()) return; EU.ui.matBusy = t; const el = EU.$('mat-busy'); if (el) el.textContent = t; else EU.render(); };
    if (!pdf && !/\.pptx$/i.test(f.name)) return EU.toast(/\.ppt$/i.test(f.name) ? 'File .ppt lama belum bisa dibaca. Simpan ulang sebagai PDF atau .pptx.' : 'File harus PDF atau PowerPoint (.pptx).', 'warning');
    if (f.size > (pdf ? 20 : 60) * 1024 * 1024) return EU.toast(pdf ? 'PDF maksimal 20 MB. Kompres dulu filenya.' : 'File maksimal 60 MB.', 'warning');
    try {
      busy('Membaca file…');
      if (pdf) {
        let pages; try { pages = (await (await loadPdfJs()).getDocument({ data: new Uint8Array(await readBuf(f)), isEvalSupported: false }).promise).numPages; } catch (e) { throw new Error('PDF ini tidak bisa dibuka. Coba unduh ulang filenya, dan pastikan tidak dikunci password.'); }
        const r = await EU.uploadFile(f.type === 'application/pdf' ? f : new Blob([f], { type: 'application/pdf' }), (n) => busy(`Mengunggah ${n}%…`)); if (!here()) return;
        Object.assign(d, { type: 'pdf', pdfId: r.id, pdfName: f.name, pages });
      } else {
        const r = await readPptx(f, busy); if (!here()) return;
        Object.assign(d, { type: 'slide', slides: r.slides }); EU.ui.draftSlide = 0; EU.ui.matMiss = r.skipped; if (r.skipped) EU.toast(`${r.skipped} bagian slide tidak bisa dibaca dan dilewati.`, 'warning');
      }
      // materi yang sudah pernah disimpan tidak berganti nama, supaya soal dan jadwalnya tetap cocok
      if (!Store.get('materi', d.id)) d.title = f.name.replace(/\.(pdf|pptx)$/i, '').replace(/_+/g, ' ').trim();
    } catch (e) { EU.toast('Upload gagal: ' + ((e && e.message) || e), 'error'); }
    if (here()) { EU.ui.matBusy = ''; EU.render(); }
  };
  const simpleEdit = (d, prev) => {
    const ok = filled(d), busy = EU.ui.matBusy, n = d.type === 'pdf' ? (d.pages ? d.pages + ' halaman' : 'PDF') : d.type === 'link' ? 'Tautan' : d.slides.length + ' slide', live = prev && prev.status === 'Published';
    const pick = (cls, label) => `<label class="${cls} cursor-pointer focus-within:ring-2 focus-within:ring-bkBlue">${label}<input type="file" class="sr-only" accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation" onchange="EU.uploadMateri(this.files[0]); this.value=''"></label>`;
    return `<div class="max-w-2xl"><div class="${card} p-5" ondragover="event.preventDefault()" ondrop="event.preventDefault(); EU.uploadMateri(event.dataTransfer.files[0])">
      ${busy ? `<div class="py-12 text-center text-sm font-bold text-bkBlue" role="status" id="mat-busy">${esc(busy)}</div>`
        : ok ? `<div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-base font-bold break-words">${esc(d.title)}</div><div class="text-xs text-slate-500 mt-1">${n} • siap ditampilkan</div></div>${pick('shrink-0 px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-semibold', 'Ganti file')}</div>
          ${d.type === 'slide' ? `<p class="text-[11px] text-slate-500 mt-3">${d.slides.some(EU.hasArt) ? 'Warna, kotak, huruf, dan gambar mengikuti file aslinya. Animasi dan grafik tidak ikut.' + (EU.ui.matMiss ? ` <b class="text-bkRed">${EU.ui.matMiss} bagian tidak terbaca.</b>` : '') + ' Cek dulu lewat Lihat Preview. Kalau ada yang bergeser, upload versi PDF.' : 'Materi ini diupload sebelum tampilan asli didukung, jadi hanya teksnya yang tersimpan. Tekan <b>Ganti file</b> dan pilih file yang sama supaya tampilannya mengikuti slide aslinya. Soal post-test-nya tetap dipakai.'}</p>` : ''}
          <div class="mt-4 text-xs sm:w-1/2">${EU.field('Kategori training', `<select onchange="EU.dField('category',this.value)" class="${EU.inputCls}">${EU.options(EU.catOpts(), d.category)}</select>`)}</div>`
        : pick('block rounded-2xl border-2 border-dashed border-slate-300 hover:border-bkBlue bg-slate-50 px-5 py-12 text-center', '<span class="block text-sm font-bold text-bkBlue">Pilih file materi</span><span class="block text-xs text-slate-500 mt-1.5">PDF (paling rapi, maksimal 20 MB) atau PowerPoint .pptx</span><span class="block text-xs text-slate-500 mt-1">Dari Google Slides: File, Unduh, Dokumen PDF.</span>')}</div>
      <div class="flex flex-wrap items-center gap-2 mt-4">${ok && !busy ? `${EU.btn('Lihat Preview', 'EU.previewDraft()', 'bg-slate-700 text-white hover:bg-slate-900')}${EU.btn(live ? 'Terbitkan Versi Baru' : 'Terbitkan', "EU.saveMateri('Published')", 'bg-emerald-600 text-white hover:bg-emerald-700')}${EU.btn(live ? 'Tarik jadi Draft' : 'Simpan Draft', "EU.saveMateri('Draft')", 'bg-white border border-slate-300 hover:bg-slate-50')}` : ''}${EU.btn('Batal', 'EU.cancelDraft()', 'bg-slate-200 hover:bg-slate-300')}
        ${busy ? '' : `<button type="button" onclick="EU.ui.matAdv=true; EU.render()" class="ml-auto text-xs font-semibold text-bkBlue hover:underline">${ok ? 'Ubah detail' : 'Buat manual atau pakai tautan'}</button>`}</div></div>`;
  };

  V.materiEdit = () => {
    const d = EU.ui.draft;
    if (!d) return `<div class="${card} p-8 text-center text-sm">Tidak ada draft. <button class="text-bkBlue font-semibold" onclick="EU.go('materi')">Kembali ke pustaka</button></div>`;
    const prev = Store.get('materi', d.id);
    if (!EU.ui.matAdv) return simpleEdit(d, prev);
    const i = EU.ui.draftSlide, s = d.slides[i];
    const body = d.type === 'slide' ? `
      <div class="${card} p-4 mb-4 text-xs flex flex-wrap items-center gap-3"><div class="flex-1 min-w-[240px]"><div class="font-bold text-sm">Import dari PowerPoint (.pptx)</div>
        <p class="text-slate-500 mt-0.5">Judul, poin teks, catatan pembicara, dan tampilan tiap slide dibaca di browser kamu. Grafik dan animasi tidak ikut, jadi cek hasilnya. Google Slides: File → Unduh → Microsoft PowerPoint (.pptx), lalu import di sini.</p></div>
        <input type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" onchange="EU.importPptx(this)"></div>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-4 ${card} p-4"><div class="flex items-center justify-between mb-2"><h3 class="text-sm font-bold">Slide (${d.slides.length})</h3><button onclick="EU.addSlide()" class="text-xs font-semibold text-bkBlue hover:underline">+ Tambah</button></div>
          <div class="space-y-1.5 max-h-[460px] overflow-y-auto">${d.slides.map((x, k) => `<div class="flex items-center gap-1 rounded-lg border ${k === i ? 'border-bkBlue bg-blue-50' : 'border-slate-200'}">
            <button onclick="EU.selSlide(${k})" class="flex-1 text-left px-3 py-2 text-xs truncate"><span class="font-bold text-bkBlue mr-1">${k + 1}.</span>${esc(x.title || '(tanpa judul)')}</button>
            <button onclick="EU.moveSlide(${k},-1)" class="px-1.5 text-slate-400 hover:text-bkBlue" title="Naik">▲</button><button onclick="EU.moveSlide(${k},1)" class="px-1.5 text-slate-400 hover:text-bkBlue" title="Turun">▼</button><button onclick="EU.delSlide(${k})" class="px-2 text-slate-400 hover:text-bkRed" title="Hapus">✕</button></div>`).join('')}</div></div>
        <div class="lg:col-span-8 ${card} p-5 text-xs space-y-3">
          <h3 class="text-sm font-bold">Slide ${i + 1}</h3>${EU.hasArt(s) ? '<p id="art-note" role="status" class="text-[11px] text-slate-500">Slide ini tampil seperti file aslinya. Kalau judul, poin, atau gambarnya diubah di sini, slide ini memakai tampilan bawaan aplikasi.</p>' : ''}
          ${EU.field('Judul slide', `<input value="${esc(s.title)}" oninput="EU.sField('title',this.value)" class="${EU.inputCls}" placeholder="Boleh dikosongkan">`)}
          ${EU.field('Poin materi (satu poin per baris; "1. Judul" = kartu bernomor, "> teks" = keterangan)', `<textarea rows="7" oninput="EU.sField('bulletsText',this.value)" class="${EU.inputCls}" placeholder="Poin 1&#10;Poin 2">${esc(s.bulletsText)}</textarea>`)}
          ${EU.field('Gambar (opsional)', `<div class="flex items-center gap-3">${s.imageId ? `<img data-file="${esc(s.imageId)}" class="h-20 rounded-lg border border-slate-200 object-contain bg-slate-50" alt=""><button onclick="EU.sField('imageId',null); EU.render()" class="text-bkRed font-semibold hover:underline">Hapus gambar</button>` : ''}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="EU.uploadSlideImage(this)"></div>`)}
          ${EU.field('Catatan trainer (tidak tampil di layar presentasi)', `<textarea rows="4" oninput="EU.sField('notes',this.value)" class="${EU.inputCls}" placeholder="Tips membawakan, pertanyaan ke peserta, contoh kasus…">${esc(s.notes)}</textarea>`)}
        </div></div>`
    : d.type === 'pdf' ? `<div class="${card} p-5 text-xs space-y-3">
        ${EU.field('File PDF', `<div class="flex items-center gap-3"><input type="file" accept="application/pdf" onchange="EU.uploadPdf(this)">${d.pdfId ? `<span class="text-emerald-700 font-semibold">✓ ${esc(d.pdfName || 'PDF tersimpan')}</span>` : '<span class="text-slate-400">belum ada file</span>'}</div>`)}
        <p class="text-[11px] text-slate-500">Maksimal 20 MB. Dipresentasikan halaman demi halaman; bila tampilan PDF gagal di perangkat trainer, tersedia tombol buka PDF di tab baru.</p>
        ${EU.field('Catatan trainer', `<textarea rows="5" oninput="EU.dField('notes',this.value)" class="${EU.inputCls}">${esc(d.notes || '')}</textarea>`)}</div>`
    : `<div class="${card} p-5 text-xs space-y-3">
        ${EU.field('Tautan materi (https)', `<input value="${esc(d.linkUrl || '')}" oninput="EU.dField('linkUrl',this.value)" class="${EU.inputCls}" placeholder="https://docs.google.com/presentation/…">`)}
        <p class="text-[11px] text-slate-500">Cocok untuk Google Slides atau video. Untuk Google Slides, tombol presentasi membuka mode presentasi Google langsung. Pastikan akses file sudah dibagikan ke Store Trainer.</p>
        ${EU.field('Catatan trainer', `<textarea rows="5" oninput="EU.dField('notes',this.value)" class="${EU.inputCls}">${esc(d.notes || '')}</textarea>`)}</div>`;
    return `<button type="button" onclick="EU.ui.matAdv=false; EU.render()" class="mb-3 text-xs font-semibold text-bkBlue hover:underline">← Kembali ke upload file</button><div class="${card} p-5 mb-4"><div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div class="md:col-span-2">${EU.field('Judul materi', `<input value="${esc(d.title)}" oninput="EU.dField('title',this.value)" class="${EU.inputCls}" placeholder="Contoh: SOP Mastery &amp; Customer Handling">`)}</div>
        ${EU.field('Kategori', `<select onchange="EU.dField('category',this.value)" class="${EU.inputCls}">${EU.options(EU.catOpts(), d.category)}</select>`)}
        ${EU.field('Durasi (menit)', `<input type="number" min="5" max="480" value="${esc(d.durationMin)}" oninput="EU.dField('durationMin',+this.value)" class="${EU.inputCls}">`)}
        <div class="md:col-span-3">${EU.field('Deskripsi singkat', `<input value="${esc(d.description)}" oninput="EU.dField('description',this.value)" class="${EU.inputCls}">`)}</div>
        ${EU.field('Format materi', `<select onchange="EU.dField('type',this.value,true)" class="${EU.inputCls}">${EU.options(Object.entries(TYPES), d.type)}</select>`)}
      </div></div>
      ${body}
      <div class="flex flex-wrap items-center justify-between gap-3 mt-5"><div class="text-[11px] text-slate-500">${prev ? `Versi saat ini v${prev.version || 0} (${prev.status === 'Published' ? 'terbit' : prev.status}).` : 'Materi baru.'} Menerbitkan menaikkan versi dan memberi tahu Store Trainer.</div>
        <div class="flex gap-2">${EU.btn('Batal', 'EU.cancelDraft()', 'bg-slate-200 hover:bg-slate-300')}${EU.btn('Preview', 'EU.previewDraft()', 'bg-slate-700 text-white hover:bg-slate-900')}${EU.btn(prev && prev.status === 'Published' ? 'Simpan sebagai Draft (tarik)' : 'Simpan Draft', "EU.saveMateri('Draft')", 'bg-white border border-slate-300 hover:bg-slate-50')}${EU.btn(prev && prev.status === 'Published' ? 'Terbitkan Versi Baru' : 'Terbitkan', "EU.saveMateri('Published')", 'bg-emerald-600 text-white hover:bg-emerald-700')}</div></div>`;
  };

  const compile = (d) => {
    const out = { ...d };
    if (d.type !== 'pdf') { out.pdfId = null; out.pdfName = ''; delete out.pages; }
    out.slides = d.type === 'slide' ? d.slides.map((s) => ({ title: s.title.trim(), bullets: s.bulletsText.split('\n').map((x) => x.trim()).filter(Boolean), notes: (s.notes || '').trim(), imageId: s.imageId || null, ...(EU.hasArt(s) && { art: s.art }) })) : [];
    out.title = d.title.trim(); out.description = (d.description || '').trim();
    return out;
  };
  const validate = (d) => {
    if (!d.title.trim()) return 'Nama materi wajib diisi.';
    if (!(d.durationMin >= 5)) return 'Durasi minimal 5 menit.';
    if (d.type === 'slide' && !filled(d)) return 'Materinya masih kosong. Pilih file dulu.';
    if (d.type === 'pdf' && !d.pdfId) return 'Unggah file PDF dulu.';
    if (d.type === 'link' && !safeHttps(d.linkUrl)) return 'Tautan harus diawali https://';
    return null;
  };
  EU.saveMateri = (status) => {
    const d = EU.ui.draft; if (!d || !isMaster()) return;
    const err = validate(d); if (err) return EU.toast(err, 'warning');
    const prev = Store.get('materi', d.id);
    const doc = compile(d);
    if (doc.type === 'link') doc.linkUrl = safeHttps(doc.linkUrl);
    doc.status = status; doc.updatedAt = EU.today(); doc.updatedBy = EU.state.user.name;
    doc.version = status === 'Published' ? ((prev && prev.version) || 0) + 1 : (prev && prev.version) || 0;
    Store.put('materi', doc);
    EU.audit(status === 'Published' ? 'Materi diterbitkan' : 'Materi disimpan draft', doc.id, `${doc.title} v${doc.version}`);
    if (status === 'Published') EU.notify('role:store_trainer', 'Materi ' + (doc.version > 1 ? 'diperbarui' : 'baru') + ': ' + doc.title, `${doc.category} • v${doc.version}. Tersedia di menu Materi Training.`, 'materi');
    // hanya isinya yang dibandingkan: file yang sama diupload ulang demi tampilannya tidak membuat soal lama dianggap usang
    const isi = (x) => JSON.stringify([x.type, x.pdfId || null, (x.slides || []).map((s) => [s.title, s.bullets, s.notes || ''])]), now = isi(doc), was = prev && isi(prev);
    EU.ui.lastCat = doc.category; EU.ui.draft = null; EU.toast(status === 'Published' ? 'Materi diterbitkan.' : 'Draft disimpan.');
    if (status !== 'Published' || !EU.soalSetelahTerbit(doc, !!prev && now !== was)) EU.go('materi');
  };
  EU.previewDraft = () => {
    const d = EU.ui.draft; if (!d) return;
    const err = validate(d); if (err) return EU.toast(err, 'warning');
    EU.present(compile(d), { preview: true });
  };


  // =================================================================== IMPORT PPTX
  const loadJSZip = async () => { await EU.loadLib('jszip'); return window.JSZip; };
  const readBuf = (f) => (f.arrayBuffer ? f.arrayBuffer() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsArrayBuffer(f); }));
  const parseXml = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const paras = (node) => [...node.getElementsByTagName('a:p')].map((p) => [...p.getElementsByTagName('a:t')].map((t) => t.textContent).join('').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const phOf = (sp) => { const ph = sp.getElementsByTagName('p:ph')[0]; return ph ? (ph.getAttribute('type') || 'body') : null; };
  const relsOf = async (zip, path) => {
    const dir = path.replace(/[^/]+$/, ''), name = path.slice(dir.length);
    const f = zip.file(dir + '_rels/' + name + '.rels'); const map = {};
    if (!f) return map;
    [...parseXml(await f.async('string')).getElementsByTagName('Relationship')].forEach((r) => {
      let t = r.getAttribute('Target') || '';
      if (!/^https?:/.test(t)) { const parts = (t.startsWith('/') ? t.slice(1) : dir + t).split('/'); const out = []; parts.forEach((x) => { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); }); t = out.join('/'); }
      map[r.getAttribute('Id')] = { type: r.getAttribute('Type') || '', target: t };
    });
    return map;
  };
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

  // Parse a .pptx (zip) into [{title, bullets[], notes, imagePath}] — exported for tests
  // Angka sendirian (1–2 digit) = badge nomor: baris berikutnya jadi "N. judul", sisanya "> keterangan".
  EU.structureLines = (lines) => {
    if (!lines.some((l) => /^\d{1,2}$/.test(l))) return lines;
    const out = []; let num = null, headDone = false;
    lines.forEach((l) => {
      if (/^\d{1,2}$/.test(l)) { num = l; headDone = false; return; }
      if (/^(catatan|note|nb)\s*[:.]/i.test(l)) { out.push(l); num = null; return; }
      if (num === null) { out.push(l); return; }
      if (!headDone) { out.push(num + '. ' + l); headDone = true; } else out.push('> ' + l);
    });
    return out;
  };
  EU.parsePptx = async (buf) => {
    const JSZip = await loadJSZip(); const zip = await JSZip.loadAsync(buf);
    const pres = zip.file('ppt/presentation.xml'); if (!pres) throw new Error('Bukan file .pptx yang valid');
    const prels = await relsOf(zip, 'ppt/presentation.xml');
    const ids = [...parseXml(await pres.async('string')).getElementsByTagName('p:sldId')].map((e) => e.getAttribute('r:id'));
    const slides = [];
    for (const rid of ids.slice(0, 120)) {
      const rel = prels[rid]; if (!rel || !zip.file(rel.target)) continue;
      const doc = parseXml(await zip.file(rel.target).async('string')), rels = await relsOf(zip, rel.target);
      let title = ''; const body = [], size = new Map(); // size: huruf terbesar tiap baris, untuk menebak judul
      const big = (sp) => [...sp.getElementsByTagName('a:p')].forEach((p) => { const t = [...p.getElementsByTagName('a:t')].map((x) => x.textContent).join('').replace(/\s+/g, ' ').trim(), z = Math.max(0, ...[...p.getElementsByTagName('a:rPr')].map((x) => +x.getAttribute('sz') || 0)); if (t) size.set(t, Math.max(z, size.get(t) || 0)); });
      [...doc.getElementsByTagName('p:sp')].forEach((sp) => {
        const ph = phOf(sp); if (['sldNum', 'dt', 'ftr', 'hdr'].includes(ph)) return;
        const ps = paras(sp); if (!ps.length) return;
        if (ph === 'title' || ph === 'ctrTitle') title = title || ps.join(' '); else { body.push(...ps); big(sp); }
      });
      [...doc.getElementsByTagName('p:graphicFrame')].forEach((g) => body.push(...paras(g)));
      const images = [];
      for (const pic of [...doc.getElementsByTagName('p:pic')]) {
        const blip = pic.getElementsByTagName('a:blip')[0]; const r = blip && rels[blip.getAttribute('r:embed')];
        if (r && MIME[(r.target.split('.').pop() || '').toLowerCase()] && !images.includes(r.target)) images.push(r.target);
      }
      let notes = '';
      const nrel = Object.values(rels).find((r) => /notesSlide$/.test(r.type));
      if (nrel && zip.file(nrel.target)) {
        const nd = parseXml(await zip.file(nrel.target).async('string'));
        notes = [...nd.getElementsByTagName('p:sp')].filter((sp) => phOf(sp) === 'body').map((sp) => paras(sp).join('\n')).join('\n').trim();
      }
      slides.push({ title, bullets: body, size, notes, images, path: rel.target });
    }
    // nomor halaman yang diketik sebagai teks biasa ("1", "02", "3 / 19") bukan isi materi
    const isNo = (t, k) => { const m = /^(\d{1,3})(?:\s*(?:\/|dari|of)\s*\d{1,3})?$/i.exec(t); return !!m && +m[1] === k + 1; };
    if (slides.length > 2 && slides.filter((sl, k) => sl.bullets.some((t) => isNo(t, k)) || isNo(sl.title, k)).length > slides.length * 0.6) slides.forEach((sl, k) => {
      if (isNo(sl.title, k)) { sl.title = ''; return; }
      const at = isNo(sl.bullets[0] || '', k) ? 0 : sl.bullets.map((t) => isNo(t, k)).lastIndexOf(true); if (at >= 0) sl.bullets.splice(at, 1);
    });
    // buang teks footer/template yang berulang di > separuh slide
    if (slides.length > 3) {
      const freq = {}; slides.forEach((sl) => new Set(sl.bullets).forEach((t) => { freq[t] = (freq[t] || 0) + 1; }));
      slides.forEach((sl) => { sl.bullets = sl.bullets.filter((t) => freq[t] <= slides.length / 2); });
    }
    // tanpa kotak judul resmi: baris dengan huruf terbesar yang dipakai
    slides.forEach((sl) => {
      if (!sl.title) { const c = sl.bullets.filter((t) => /[a-z]{3}/i.test(t) && t.length <= 120), top = Math.max(0, ...c.map((t) => sl.size.get(t) || 0)), t = c.find((x) => (sl.size.get(x) || 0) === top); if (t) { sl.title = t; sl.bullets.splice(sl.bullets.indexOf(t), 1); } }
      delete sl.size;
    });
    slides.forEach((sl) => { sl.bullets = EU.structureLines(sl.bullets.filter((t) => t.toLowerCase() !== sl.title.toLowerCase())); });
    return { zip, slides };
  };

  // Baca .pptx, unggah gambarnya, lalu kembalikan slide siap edit
  const readPptx = async (f, say) => {
    const { zip, slides } = await EU.parsePptx(await readBuf(f));
    if (!slides.length) throw new Error('Tidak ada slide yang terbaca.');
    // logo/gambar template yang muncul di > separuh slide diabaikan; ambil gambar konten pertama
    const count = {}; slides.forEach((s) => s.images.forEach((p) => { count[p] = (count[p] || 0) + 1; }));
    const isTpl = (p) => slides.length > 3 && count[p] > slides.length / 2;
    slides.forEach((s) => { s.imagePath = s.images.find((p) => !isTpl(p)) || null; });
    const cache = {}; let skipped = 0, done = 0, total = 0;
    // tiap gambar diunggah sekali walau dipakai di banyak slide
    const put = (p) => (cache[p] = cache[p] || (async () => {
      const type = MIME[p.split('.').pop().toLowerCase()], z = type && zip.file(p); if (!z) return null;
      const bytes = await z.async('uint8array'); if (bytes.length > 8 * 1024 * 1024) return null;
      say(`Mengunggah gambar ${++done}…`); return (await EU.uploadFile(new Blob([bytes], { type }))).id;
    })());
    const read = await EU.artReader(zip, { xml: parseXml, rels: relsOf, put });
    for (const s of slides) {
      s.imageId = null; s.art = null; say(`Membaca slide ${slides.indexOf(s) + 1} dari ${slides.length}…`);
      const r = await read(s.path).catch((e) => { if (e && (e.offline || e.status)) throw e; return null; }); // tata letak yang aneh: slide itu memakai tampilan bawaan
      if (r) { s.art = EU.hasArt(r) ? r.art : null; skipped += r.miss; total += s.art ? JSON.stringify(s.art).length : 0; if (total > 9e5) s.art = null; } else skipped++;
      if (s.imagePath) s.imageId = await put(s.imagePath);
    }
    return { skipped, slides: slides.map((s) => ({ title: s.title, bulletsText: s.bullets.join('\n'), notes: s.notes, imageId: s.imageId, art: s.art })) };
  };
  // Dari halaman Ubah detail: slide PowerPoint ditambahkan ke yang sudah ada
  EU.importPptx = async (input) => {
    const f = input.files && input.files[0], d = EU.ui.draft; if (!f || !d) return;
    if (!/\.pptx$/i.test(f.name)) return EU.toast('Hanya file .pptx. Simpan ulang file .ppt lama sebagai .pptx.', 'warning');
    if (f.size > 60 * 1024 * 1024) return EU.toast('File maksimal 60 MB.', 'warning');
    EU.toast('Membaca PowerPoint…', 'info');
    try {
      const r = await readPptx(f, () => {}); if (EU.ui.draft !== d) return EU.toast('Import dibatalkan karena editor sudah ditutup.', 'info');
      const blank = !filled(d); EU.ui.draftSlide = blank ? 0 : d.slides.length; d.slides = blank ? r.slides : d.slides.concat(r.slides);
      if (!d.title.trim()) d.title = f.name.replace(/\.pptx$/i, '').replace(/_+/g, ' ');
      EU.render(); EU.toast(`${r.slides.length} slide diimport.${r.skipped ? ' ' + r.skipped + ' bagian dilewati.' : ''}`, r.skipped ? 'warning' : 'success');
    } catch (e) { EU.toast('Import gagal: ' + ((e && e.message) || e), 'error'); }
  };

  // =================================================================== PRESENTER
  let P = null;
  let pdfDoc = null;
  const loadPdfJs = EU.loadPdfJs = async () => { await EU.loadLib('pdf'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.js'; return window.pdfjsLib; };

  EU.present = async (src, opts) => {
    opts = opts || {};
    const m = typeof src === 'string' ? Store.get('materi', src) : src;
    if (!m) return;
    if (!isMaster() && m.status !== 'Published' && !opts.preview) return EU.toast('Materi ini belum diterbitkan.', 'warning');
    // dibuka dari menu Materi saat training hari ini memakai materi yang sama: anggap untuk sesi itu
    if (!opts.sessionId && !opts.preview && EU.state.role === 'store_trainer') { const on = Store.all('sessions').filter((s) => s.outletId === EU.state.outletId && s.materiId === m.id && s.status === 'Terjadwal' && EU.isNow(s)); if (on.length === 1) opts.sessionId = on[0].id; }
    P = { m, idx: 0, total: m.type === 'slide' ? m.slides.length : 1, notes: false, t0: Date.now(), sessionId: opts.sessionId || null, viewed: new Set([0]), pdfErr: false, preview: !!opts.preview };
    const ses = P.sessionId && !P.preview && Store.get('sessions', P.sessionId); P.cast = ses && ses.status !== 'Terverifikasi' && EU.isNow(ses) ? 'wait' : '';
    pdfDoc = null; push();
    EU.closeModal();
    const root = EU.$('presenter'); root.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    P.key = (e) => {
      if (!P) return;
      if (e.key === 'Escape') EU.closePresenter();
      else if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); EU.pzGo(1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); EU.pzGo(-1); }
      else if (e.key === 'n' || e.key === 'N') EU.pzNotes();
    };
    document.addEventListener('keydown', P.key);
    P.timer = setInterval(() => { const el = EU.$('pz-timer'); if (el) { const s = Math.floor((Date.now() - P.t0) / 1000); el.textContent = EU.pad(Math.floor(s / 60)) + ':' + EU.pad(s % 60); } }, 1000);
    if (m.type === 'pdf') {
      const my = P;
      drawPresenter();
      try { const lib = await loadPdfJs(); const doc = await lib.getDocument({ url: await EU.fileUrl(m.pdfId), isEvalSupported: false }).promise; if (P !== my) return; pdfDoc = doc; P.total = doc.numPages; }
      catch (e) { if (P !== my) return; P.pdfErr = true; } // presenter sudah ditutup / diganti
    }
    drawPresenter();
  };
  // Bagian yang sedang tampil dikirim ke HP crew. Hanya posisi terakhir yang penting, jadi kiriman tidak menumpuk saat slide dipencet cepat.
  const push = async () => {
    const p = P; if (!p || !p.cast) return; if (p.busy) { p.again = true; return; } p.busy = true; clearTimeout(p.retry);
    try { do { p.again = false; await EU.api('show', { sid: p.sessionId, mid: p.m.id, idx: p.idx }); } while (p.again && P === p); p.cast = 'on'; }
    catch (e) { p.cast = 'off'; if (e.offline || e.status >= 500) p.retry = setTimeout(push, 4000); }
    p.busy = false; if (P !== p) return hide(p); const el = EU.$('pz-cast'); if (el) el.textContent = castText(p);
  };
  const hide = (p) => { if (p.cast && !p.busy) EU.api('show', { sid: p.sessionId, off: true }).catch(() => setTimeout(() => { if (!P) EU.api('show', { sid: p.sessionId, off: true }).catch(() => {}); }, 5000)); };
  const castText = (p) => ({ on: '● Tampil di HP crew', off: 'HP crew belum tersambung', wait: 'Menyambungkan HP crew…' }[p.cast] || '');
  EU.pzGo = (d) => { if (!P) return; const n = Math.max(0, Math.min(P.total - 1, P.idx + d)); if (n === P.idx) return; P.idx = n; P.viewed.add(n); drawPresenter(); push(); };
  EU.pzNotes = () => { if (P) { P.notes = !P.notes; drawPresenter(); } };
  EU.pzFull = () => { try { const r = EU.$('presenter'); if (document.fullscreenElement) document.exitFullscreen(); else r.requestFullscreen && r.requestFullscreen().catch(() => {}); } catch (e) {} };

  // Sintaks poin: "1. Judul" = kartu bernomor, "> teks" = keterangan di bawahnya, selain itu poin biasa.
  const parseItems = (bullets) => {
    const items = []; let cur = null;
    (bullets || []).forEach((raw) => {
      const line = String(raw).trim(); if (!line) return;
      const num = /^(\d{1,2})[.)]\s+(.+)$/.exec(line), sub = /^>\s*(.+)$/.exec(line);
      if (/^(catatan|note|nb)\s*[:.]/i.test(line)) { cur = null; items.push({ type: 'sub', text: line }); }
      else if (num) { cur = { type: 'card', n: num[1], head: num[2], desc: [] }; items.push(cur); }
      else if (sub) { if (cur) cur.desc.push(sub[1]); else items.push({ type: 'sub', text: sub[1] }); }
      else { cur = null; items.push({ type: 'bullet', text: line }); }
    });
    return items;
  };
  // Slide dengan tata letak asli. Di HP tegak slide jadi kecil, jadi tulisannya diulang lebih besar di bawahnya.
  const artBody = (s) => { const t = parseItems(s.bullets).map((i) => (i.type === 'card' ? `<p><b>${esc(i.n)}. ${esc(i.head)}</b>${i.desc.map((d) => '<br>' + esc(d)).join('')}</p>` : `<p>${esc(i.text)}</p>`)).join(''); return `${EU.artHtml(s.art)}<div class="pz-read">${s.title ? `<h2>${esc(s.title)}</h2>` : ''}${t}</div>`; };
  EU.parseItems = parseItems; EU.slideBody = (m, s) => slideBody(m, s);
  function slideBody(m, s) {
    if (EU.hasArt(s)) return artBody(s);
    const items = parseItems(s.bullets);
    const chars = EU.sum(items, (i) => (i.text || i.head || '').length + (i.desc ? i.desc.join('').length : 0));
    const units = EU.sum(items, (i) => (i.type === 'card' ? 2.4 + i.desc.length * 0.4 : 1));
    const tier = units <= 4 && chars < 260 ? 1 : units <= 7 && chars < 520 ? 2 : units <= 12 && chars < 900 ? 3 : 4;
    let html = '', list = [], cards = [];
    const flushList = () => { if (list.length) { html += `<ul class="pz-list ${list.length > 6 ? 'many' : ''}">${list.join('')}</ul>`; list = []; } };
    const flushCards = () => { if (cards.length) { html += `<div class="pz-cards">${cards.join('')}</div>`; cards = []; } };
    items.forEach((i) => {
      if (i.type === 'card') { flushList(); cards.push(`<div class="pz-card"><span class="pz-num">${esc(i.n)}</span><h3>${esc(i.head)}</h3>${i.desc.map((d) => `<p>${esc(d)}</p>`).join('')}</div>`); }
      else if (i.type === 'sub') { flushList(); flushCards(); html += `<p class="pz-sub">${esc(i.text)}</p>`; }
      else { flushCards(); list.push(`<li><span>${esc(i.text)}</span></li>`); }
    });
    flushList(); flushCards();
    const img = s.imageId ? `<div class="pz-img"><img data-file="${esc(s.imageId)}" alt=""></div>` : '';
    return `<div class="pz-slide ${img ? 'has-img' : ''}" data-tier="${tier}"><div>${s.title ? `<h2 class="pz-title">${esc(s.title)}</h2>` : ''}${html}</div>${img}</div>`;
  }
  function drawPresenter() {
    if (!P) return;
    const m = P.m, root = EU.$('presenter');
    let body, notes = '';
    if (m.type === 'slide') { const s = m.slides[P.idx]; body = slideBody(m, s); notes = s.notes || ''; }
    else if (m.type === 'pdf') {
      notes = m.notes || '';
      body = P.pdfErr || !m.pdfId
        ? `<div class="pz-center"><h2>PDF tidak bisa ditampilkan di sini</h2><a data-file="${esc(m.pdfId || '')}" target="_blank" rel="noopener">Buka PDF di tab baru</a></div>`
        : (pdfDoc ? `<div style="display:flex;justify-content:center"><canvas id="pz-canvas"></canvas></div>` : `<p style="text-align:center;opacity:.8">Memuat PDF…</p>`);
    } else {
      notes = m.notes || '';
      const u = safeHttps(m.linkUrl);
      const gs = u && /^https:\/\/docs\.google\.com\/presentation\/d\/([\w-]{10,})/.exec(u);
      const presentUrl = gs ? `https://docs.google.com/presentation/d/${gs[1]}/present` : null;
      body = `<div class="pz-center"><h2>${esc(m.title)}</h2><p style="opacity:.85;margin:0 0 18px">Materi ini berupa tautan eksternal${gs ? ' (Google Slides)' : ''}. Terbuka di tab baru — presentasikan dari sana, lalu kembali ke sini dan klik Keluar untuk mencatat sesi.</p>
        ${presentUrl ? `<a href="${esc(presentUrl)}" target="_blank" rel="noopener">▶ Mode presentasi Google</a>` : ''}${u ? `<a href="${esc(u)}" target="_blank" rel="noopener" class="${presentUrl ? 'alt' : ''}">Buka materi</a>` : '<p style="color:#EFB918">Tautan tidak valid.</p>'}</div>`;
    }
    const secs = Math.floor((Date.now() - P.t0) / 1000);
    root.innerHTML = `<div class="pz">
      <div class="pz-bar"><div class="t">${esc(m.title)}${P.preview ? ' <span style="font-weight:400;opacity:.7">• PREVIEW</span>' : ''}</div>
        <div class="r"><span id="pz-cast" role="status" style="font-weight:700">${castText(P)}</span><span style="opacity:.8">${P.idx + 1} / ${P.total}</span><span id="pz-timer" style="font-family:monospace">${EU.pad(Math.floor(secs / 60))}:${EU.pad(secs % 60)}</span>
          <button class="pz-btn ${P.notes ? 'on' : ''}" onclick="EU.pzNotes()">Catatan<span class="pz-kbd"> (N)</span></button><button class="pz-btn pz-full" onclick="EU.pzFull()">Layar penuh</button>${P.preview && EU.ui.draft ? '<button class="pz-btn go" onclick="EU.closePresenter(); EU.saveMateri(\'Published\')">Terbitkan</button>' : ''}<button class="pz-btn red" onclick="EU.closePresenter()">${P.preview ? 'Kembali' : 'Keluar<span class="pz-kbd"> (Esc)</span>'}</button></div></div>
      <div class="pz-stage${m.type === 'slide' && EU.hasArt(m.slides[P.idx]) ? ' art' : ''}" id="pz-body"><div class="pz-inner">${body}</div></div>
      ${P.notes ? `<div class="pz-notes"><b>Catatan trainer — sembunyikan sebelum membagikan layar</b>${notes ? esc(notes).replace(/\n/g, '<br>') : '<span style="color:#A5A8AB">Tidak ada catatan untuk bagian ini.</span>'}</div>` : ''}
      <div class="pz-foot"><button class="pz-btn big" onclick="EU.pzGo(-1)" ${P.idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
        <div class="pz-dots">${P.total <= 40 ? Array.from({ length: P.total }, (_, k) => `<i class="${k === P.idx ? 'cur' : P.viewed.has(k) ? 'seen' : ''}"></i>`).join('') : ''}</div>
        <button class="pz-btn big go" onclick="EU.pzGo(1)" ${P.idx >= P.total - 1 ? 'disabled' : ''}>Berikutnya →</button></div></div>`;
    EU.hydrateFiles(root); EU.fitArt(root);
    if (m.type === 'pdf' && pdfDoc && !P.pdfErr) renderPdfPage();
  }
  async function renderPdfPage() {
    const c = EU.$('pz-canvas'), host = EU.$('pz-body'); if (!c || !host) return;
    try {
      const page = await pdfDoc.getPage(P.idx + 1);
      if (!c.isConnected) return; // sudah pindah halaman
      const vp0 = page.getViewport({ scale: 1 });
      const scale = Math.min((host.clientWidth - 60) / vp0.width, (host.clientHeight - 40) / vp0.height) * (window.devicePixelRatio || 1);
      const vp = page.getViewport({ scale: Math.max(scale, 0.3) });
      c.width = vp.width; c.height = vp.height; c.style.width = vp.width / (window.devicePixelRatio || 1) + 'px';
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    } catch (e) { if (P && c.isConnected) { P.pdfErr = true; drawPresenter(); } }
  }

  // Seperti presentasi Google: klik slide untuk lanjut, geser di HP, dan bilah tombol menghilang saat layar penuh
  const awake = () => { const el = EU.$('presenter').firstElementChild; if (!el) return; el.classList.remove('idle'); clearTimeout(awake.t); if (document.fullscreenElement) awake.t = setTimeout(() => { const x = EU.$('presenter').firstElementChild; if (x && document.fullscreenElement && !x.querySelector('.pz-bar:hover,.pz-foot:hover')) { x.classList.add('idle'); refit(); } }, 2500); refit(); };
  const refit = () => { if (!P) return; EU.fitArt(EU.$('presenter')); };
  let swipe = null;
  addEventListener('DOMContentLoaded', () => {
    const root = EU.$('presenter'); if (!root) return; const inStage = (e) => P && e.target.closest('#pz-body') && !e.target.closest('a,button');
    root.addEventListener('mousemove', awake); root.addEventListener('touchstart', (e) => { awake(); swipe = inStage(e) && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    root.addEventListener('touchend', (e) => { if (!swipe) return; const t = e.changedTouches[0], dx = t.clientX - swipe[0], dy = t.clientY - swipe[1]; swipe = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) EU.pzGo(dx < 0 ? 1 : -1); }, { passive: true });
    root.addEventListener('click', (e) => { if (inStage(e) && (e.pointerType || 'mouse') === 'mouse' && P.m.type !== 'link') EU.pzGo(1); });
  });
  document.addEventListener('fullscreenchange', () => { if (P) awake(); });
  addEventListener('resize', () => { if (!P) return; refit(); if (P.m.type === 'pdf' && pdfDoc && !P.pdfErr) { clearTimeout(refit.t); refit.t = setTimeout(() => P && renderPdfPage(), 150); } });

  EU.closePresenter = () => {
    if (!P) return;
    const p = P; P = null; pdfDoc = null; clearTimeout(p.retry); hide(p);
    document.removeEventListener('keydown', p.key); clearInterval(p.timer);
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    document.body.style.overflow = '';
    const root = EU.$('presenter'); root.classList.add('hidden'); root.innerHTML = '';
    const secs = Math.floor((Date.now() - p.t0) / 1000);
    if (p.sessionId && !p.preview && secs >= MIN_PRESENT_SEC) {
      const s = Store.get('sessions', p.sessionId);
      if (s) {
        const log = { at: new Date().toISOString(), by: EU.state.user.name, materiId: p.m.id, title: p.m.title, version: p.m.version || 0, viewed: p.viewed.size, total: p.total, seconds: secs };
        Store.put('sessions', { ...s, materiId: p.m.id, presentations: [...(s.presentations || []), log].slice(-10) });
        EU.audit('Materi dipresentasikan', s.id, `${p.m.title} v${log.version} • ${log.viewed}/${log.total} bagian • ${Math.round(secs / 60)} menit`);
        EU.toast('Presentasi dicatat di sesi.');
        EU.render(); return;
      }
    }
    EU.render();
  };

  // =================================================================== SESSION INTEGRATION
  EU.sessionMateriBlock = (s, canAct) => {
    const m = s.materiId ? Store.get('materi', s.materiId) : null;
    const last = (s.presentations || []).slice(-1)[0];
    const pub = EU.materiPublished();
    let h = `<div class="mb-3 p-3 rounded-xl border border-slate-200 bg-white text-xs"><div class="font-bold mb-1">Materi Training</div>`;
    if (m) {
      h += `<div class="flex flex-wrap items-center justify-between gap-2"><div><span class="font-semibold">${esc(m.title)}</span> <span class="text-slate-400">v${m.version || 0} • ${TYPES[m.type]}${m.status !== 'Published' ? ' • ' + (m.status === 'Archived' ? 'diarsipkan' : 'ditarik') : ''}</span></div>
        ${canAct && (m.status === 'Published' || isMaster()) ? `<button onclick="EU.presentSession('${s.id}')" class="px-3.5 py-1.5 rounded-full bg-bkOrange text-white font-semibold">▶ Mulai Presentasi</button>` : ''}</div>`;
    } else h += `<div class="text-slate-400">Belum ada materi terpasang.</div>`;
    if (canAct && !m && pub.length) h += `<div class="flex gap-2 mt-2"><select id="mt-pick" class="${EU.inputCls} text-xs">${EU.options(pub.map((x) => [x.id, `${x.title} (${x.category})`]))}</select>${EU.btn('Pasang', `EU.attachMateri('${s.id}')`)}</div>`;
    if (canAct && m) h += `<button onclick="EU.detachMateri('${s.id}')" class="mt-2 text-[11px] text-slate-500 hover:underline">Lepas materi</button>`;
    if (last) h += `<div class="mt-2 text-[11px] text-slate-500">Terakhir dipresentasikan oleh ${esc(last.by)} pada ${EU.fmtDate(last.at)} ${EU.fmtTime(last.at)} — ${last.viewed}/${last.total} bagian, ${Math.max(1, Math.round(last.seconds / 60))} menit (v${last.version}).</div>`;
    return h + '</div>';
  };
  EU.attachMateri = (sid) => {
    const s = Store.get('sessions', sid), id = EU.val('mt-pick'); if (!s || !id) return;
    Store.put('sessions', { ...s, materiId: id }); EU.audit('Materi dipasang', sid, id); EU.openSession(sid);
  };
  EU.detachMateri = (sid) => { const s = Store.get('sessions', sid); if (!s) return; Store.put('sessions', { ...s, materiId: null }); EU.audit('Materi dilepas', sid, ''); EU.openSession(sid); };
  EU.presentSession = (sid) => { const s = Store.get('sessions', sid); if (s && s.materiId) EU.present(s.materiId, { sessionId: sid }); };
})();
