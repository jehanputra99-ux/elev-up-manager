// Isi contoh halaman Sabuk Crew. Isi sungguhan tidak disimpan di repo: kalau ada .pratinjau/isi-sabuk.json di komputer yang menyusun, itu yang dipakai.
const skill = (...l) => l.map(([id, name, need]) => ({ id, name, need }));
const CONTOH = [
  { id: 'BELT-Putih', kind: 'belt', name: 'Putih', span: 'Contoh', goal: 'Contoh: melayani tamu', skills: skill(['S01', 'Contoh: menyapa tamu', '10 dari 10 tamu'], ['S02', 'Contoh: hafal menu', 'Tes lisan 100%']) },
  { id: 'BELT-Kuning', kind: 'belt', name: 'Kuning', span: 'Contoh', goal: 'Contoh: membuat produk', skills: skill(['S03', 'Contoh: resep sesuai standar', 'Tes resep 100%']) },
  { id: 'BELT-Merah', kind: 'belt', name: 'Merah', span: 'Contoh', goal: 'Contoh: cepat dan konsisten', skills: skill(['S04', 'Contoh: kalibrasi espresso', 'Selesai 15 menit']) },
  { id: 'BELT-Hitam', kind: 'belt', name: 'Hitam', span: 'Contoh', goal: 'Contoh: mengajarkan', skills: skill(['S05', 'Contoh: melatih rekan', 'Rekan lolos tes']) },
  { id: 'JOB-CONTOH', kind: 'role', name: 'Barista', sections: [{ h: 'Tujuan', rows: [{ t: 'Contoh: menyajikan minuman sesuai resep.', d: '' }] }, { h: 'Kompetensi', rows: [{ t: 'Contoh minuman', d: 'Level 2 dari 4' }, { t: 'Contoh kebersihan', d: 'Level 2 dari 4' }, { t: 'Contoh disiplin', d: 'Level 3 dari 4' }] }, { h: 'Perilaku kerja', rows: [{ t: 'B1 Contoh: bekerja sesuai standar.', d: 'Bermutu • Level wajib 2' }, { t: 'A1 Contoh: menepati janji.', d: 'Andal • Level wajib 2' }, { t: 'G1 Contoh: membantu rekan baru.', d: 'Gandeng • Level wajib 2' }, { t: 'I1 Contoh: melapor apa adanya.', d: 'Integritas • Level wajib 3' }] }] },
  { id: 'JOB-TRAINER', kind: 'role', name: 'Store Trainer', sections: [{ h: 'Cara mengajar', rows: ['Contoh menjelaskan', 'Contoh mencontohkan', 'Contoh membimbing'].map((t) => ({ t, d: 'Level 3 dari 4' })) }] },
  { id: 'ORG', kind: 'org', name: 'Struktur Organisasi', nodes: [['Head Store', ''], ['Store Trainer', 'Head Store'], ['Barista', 'Head Store'], ['Kitchen', 'Head Store']].map(([t, up]) => ({ b: 'Contoh toko', t, up, s: '' })) },
];
/* global ISI_SABUK */
export const SABUK = (ISI_SABUK || CONTOH).map((j) => ({ ...j, published: true }));
