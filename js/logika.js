/* ============================================================================
 * KELINDAN · logika.js  (Logika.gs di backend: isi IDENTIK)
 * Logika bisnis murni: skema koleksi, aturan PRD, RBAC, dan registry aksi.
 * Tidak menyentuh SpreadsheetApp/DOM. Semua I/O lewat CC.env (adaptor):
 *   server  → Kode.gs (Google Sheets)   ·   peramban → demo.js (memori lokal)
 * ==========================================================================*/
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.VERSI_SKEMA = 5;   // v1.4.0: + import_log, change_history

/* ---------------------------------------------------------------- SKEMA
 * Satu koleksi = satu sheet (PRD Tabel 5). pk = kunci primer.
 * json  = kolom berisi larik/objek (disimpan sebagai teks JSON di sel).
 * angka = kolom numerik. prefix = awalan ID baru.                          */
CC.SKEMA = {
  projects: { pk: 'projectId', prefix: 'PRJ', label: 'Proyek', json: ['modulAktif'],
    kolom: ['projectId', 'jenis', 'nama', 'singkatan', 'status', 'prioritas', 'tahap', 'tenggat', 'modulAktif', 'hambatan', 'folderDrive', 'mitra', 'tujuan', 'arsip', 'dibuat', 'diperbarui'] },
  milestones: { pk: 'milestoneId', prefix: 'MS', label: 'Milestone', angka: ['urutan'],
    kolom: ['milestoneId', 'projectId', 'nama', 'target', 'urutan', 'diperbarui'] },
  tasks: { pk: 'taskId', prefix: 'TSK', label: 'Tugas', json: ['dependsOn'],
    kolom: ['taskId', 'projectId', 'milestoneId', 'nama', 'status', 'assigneeId', 'menungguPihak', 'dependsOn', 'tenggat', 'selesaiPada', 'catatan', 'dibuat', 'diperbarui'] },
  journal: { pk: 'entryId', prefix: 'JRN', label: 'Journal',
    kolom: ['entryId', 'projectId', 'jenis', 'tanggal', 'isi', 'alasan', 'alternatif', 'status', 'sumber', 'penulisId', 'dibuat'] },
  checkpoints: { pk: 'checkpointId', prefix: 'CKP', label: 'Checkpoint',
    kolom: ['checkpointId', 'projectId', 'tanggal', 'posisi', 'lanjutkan', 'belumTerjawab', 'berkasDibuka', 'pemahaman', 'dibuat'] },
  papers: { pk: 'paperId', prefix: 'PPR', label: 'Paper', json: ['tags', 'figures'],
    kolom: ['paperId', 'doi', 'url', 'citation', 'authors', 'year', 'title', 'venue', 'volume', 'issue', 'pages', 'problem', 'method', 'theory', 'findings', 'gap', 'context', 'scope', 'limitations', 'tags', 'summary', 'figures', 'readStatus', 'verification', 'verifiedAt', 'verifiedSource', 'arsip', 'dibuat', 'diperbarui'] },
  project_papers: { pk: 'linkId', prefix: 'PP', label: 'Tautan paper', json: ['sotaScores'],
    kolom: ['linkId', 'projectId', 'paperId', 'role', 'rqLink', 'theme', 'priority', 'contributionToGap', 'differentiation', 'relatedConcept', 'sotaScores', 'inSota', 'diperbarui'] },
  concepts: { pk: 'conceptId', prefix: 'KON', label: 'Konsep', json: ['alias', 'projectIds'], angka: ['penguasaan'],
    kolom: ['conceptId', 'namaBaku', 'alias', 'jenis', 'bidang', 'penjelasan', 'kritik', 'relevansi', 'rujukan', 'penguasaan', 'projectIds', 'diperbarui'] },
  concept_items: { pk: 'itemId', prefix: 'KIT', label: 'Butir konsep', json: ['isi'], angka: ['urutan'],
    kolom: ['itemId', 'conceptId', 'jenis', 'isi', 'urutan'] },
  learning: { pk: 'sessionId', prefix: 'LRN', label: 'Riwayat belajar', angka: ['skor'],
    kolom: ['sessionId', 'conceptId', 'tanggal', 'jenis', 'skor', 'catatan', 'penulisId'] },
  inbox: { pk: 'itemId', prefix: 'INB', label: 'Inbox',
    kolom: ['itemId', 'isi', 'jenis', 'status', 'tujuan', 'pemilikId', 'dibuat', 'diklasifikasiPada'] },
  courses: { pk: 'courseId', prefix: 'CRS', label: 'Mata kuliah', json: ['cpl', 'cpmk', 'subCpmk'], angka: ['sks'],
    kolom: ['courseId', 'kode', 'nama', 'sks', 'cpl', 'cpmk', 'subCpmk', 'diperbarui'] },
  offerings: { pk: 'offeringId', prefix: 'OFR', label: 'Offering', json: ['pertemuan'],
    kolom: ['offeringId', 'courseId', 'semester', 'kelas', 'pertemuan', 'projectId', 'diperbarui'] },
  assessments: { pk: 'asesmenId', prefix: 'ASM', label: 'Asesmen', json: ['butir', 'identitas'], angka: ['pertemuan', 'ambang', 'n'],
    kolom: ['asesmenId', 'offeringId', 'judul', 'jenis', 'tanggal', 'pertemuan', 'sumber', 'ambang', 'butir', 'identitas', 'n', 'catatan', 'dibuat', 'diperbarui'] },
  assessment_results: { pk: 'hasilId', prefix: 'HSL', label: 'Hasil asesmen', json: ['jawaban', 'skor'], angka: ['total', 'maks', 'persen'],
    kolom: ['hasilId', 'asesmenId', 'offeringId', 'nim', 'nama', 'waktu', 'jawaban', 'skor', 'total', 'maks', 'persen', 'catatan'] },
  people: { pk: 'personId', prefix: 'PSN', label: 'Orang', json: ['cakupan'],
    kolom: ['personId', 'nama', 'namaLengkap', 'username', 'email', 'hp', 'peran', 'kelompok', 'cakupan', 'aktif', 'dibuat'] },
  documents: { pk: 'docId', prefix: 'DOC', label: 'Dokumen',
    kolom: ['docId', 'judul', 'tautan', 'jenis', 'pemilikJenis', 'pemilikId', 'versi', 'statusReview', 'catatan', 'dibuat', 'diperbarui'] },
  submissions: { pk: 'submissionId', prefix: 'SUB', label: 'Submission',
    kolom: ['submissionId', 'taskId', 'personId', 'tautan', 'catatan', 'status', 'umpanBalik', 'diajukan', 'direview'] },
  project_meta: { pk: 'metaId', prefix: 'MTA', label: 'Data tambahan proyek', json: ['isi'],
    kolom: ['metaId', 'projectId', 'kunci', 'isi', 'diperbarui'] },
  settings: { pk: 'kunci', label: 'Pengaturan', kolom: ['kunci', 'nilai', 'keterangan'] },
  AntrianNotif: { pk: 'AntrianID', prefix: 'ANT', label: 'Antrean notifikasi', angka: ['Percobaan'], sistem: true,
    kolom: ['AntrianID', 'Kanal', 'Tujuan', 'NamaPenerima', 'Subjek', 'Pesan', 'Event', 'RefID', 'Status', 'Percobaan', 'Respon', 'DibuatPada', 'DikirimPada'] },
  LogAudit: { pk: 'logId', prefix: 'LOG', label: 'Log aktivitas (audit trail)', angka: ['jumlah'], sistem: true,
    kolom: ['logId', 'waktu', 'personId', 'nama', 'aksi', 'ringkasan', 'jumlah'] },
  import_log: { pk: 'imporId', prefix: 'IMP', label: 'Riwayat impor', sistem: true, angka: ['jumlahBaru', 'jumlahUbah', 'jumlahLewat', 'jumlahGalat', 'jumlahHapus'],
    kolom: ['imporId', 'waktu', 'personId', 'modul', 'templat', 'sumber', 'mode', 'jumlahBaru', 'jumlahUbah', 'jumlahLewat', 'jumlahGalat', 'jumlahHapus', 'grupImpor', 'berkasJejak', 'cadangan', 'dibatalkanPada', 'dibatalkanOleh', 'catatan'] },
  change_history: { pk: 'riwayatId', prefix: 'RWY', label: 'Riwayat perubahan', sistem: true,
    kolom: ['riwayatId', 'waktu', 'personId', 'aksiApp', 'koleksi', 'recordId', 'aksi', 'kolom', 'nilaiLama', 'nilaiBaru'] }
};
CC.KOLEKSI_DATA = ['projects', 'milestones', 'tasks', 'journal', 'checkpoints', 'papers', 'project_papers', 'concepts', 'concept_items', 'learning', 'inbox', 'courses', 'offerings', 'assessments', 'assessment_results', 'people', 'documents', 'submissions', 'project_meta'];

/* ---------------------------------------------------------------- KONSTANTA PRD */
CC.JENIS_PROYEK = ['riset', 'pengajaran', 'konsultansi', 'pengembangan diri', 'tim'];
CC.MODUL = {   // modul aktif per jenis (tab di detail proyek)
  riset: ['brief', 'fondasi', 'teori', 'literatur', 'sota', 'tugas', 'journal', 'publikasi', 'lokasi', 'mindmap'],
  pengajaran: ['brief', 'tugas', 'journal', 'cpmk', 'dokumen'],
  konsultansi: ['brief', 'tugas', 'journal', 'literatur', 'dokumen'],
  'pengembangan diri': ['brief', 'tugas', 'journal', 'teori'],
  tim: ['brief', 'tugas', 'journal', 'anggota', 'dokumen']
};
CC.STATUS_TUGAS = ['Belum', 'Berjalan', 'Menunggu', 'Selesai'];
CC.VERIFIKASI = ['belum', 'sebagian', 'terverifikasi'];
CC.STATUS_SUBMISSION = ['Diajukan', 'Perlu revisi', 'Disetujui'];
CC.KOSONG = '[.........]';
CC.PERAN = { principal: 'Principal', asisten: 'Asisten', kolaborator: 'Kolaborator' };

/* ---------------------------------------------------------------- UTILITAS */
CC.u = {
  hariIni: function (now) { var d = now || CC.env.now(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
  stempel: function () { return CC.env.now().toISOString(); },
  isoTanggal: function (s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); },
  hari: function (a, b) {   // selisih hari b - a (YYYY-MM-DD)
    var pa = Date.parse(String(a).slice(0, 10) + 'T00:00:00Z'), pb = Date.parse(String(b).slice(0, 10) + 'T00:00:00Z');
    return isNaN(pa) || isNaN(pb) ? null : Math.round((pb - pa) / 864e5);
  },
  normDoi: function (d) {
    d = String(d || '').trim().toLowerCase();
    d = d.replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '');
    return d;
  },
  kunciJudul: function (judul, tahun) {
    return String(judul || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + '|' + String(tahun || '');
  },
  arr: function (v) {
    if (Array.isArray(v)) return v;
    if (v === null || v === undefined || v === '') return [];
    if (typeof v === 'string') { var s = v.trim(); if (s.charAt(0) === '[') { try { return JSON.parse(s); } catch (e) { } } return s.split(/\s*[,;]\s*/).filter(String); }
    return [v];
  },
  obj: function (v) {
    if (v && typeof v === 'object') return v;
    if (typeof v === 'string' && /^[\[{]/.test(v.trim())) { try { return JSON.parse(v); } catch (e) { } }
    return v === '' || v === null || v === undefined ? null : v;
  },
  bool: function (v) { return v === true || v === 'TRUE' || v === 'true' || v === 'Ya' || v === 1 || v === '1'; }
};

/* Normalisasi satu baris mentah (dari Sheets / cache) → objek bersih sesuai skema */
CC.KOLOM_OBJEK = { isi: 1, sotaScores: 1, identitas: 1, jawaban: 1, skor: 1 };   // kolom JSON berbentuk objek (bukan daftar)
CC.nilaiKolom = function (s, k, v) {   // satu nilai sel → bentuk bersih sesuai skema
  if (v === undefined || v === null) v = '';
  if (s.json && s.json.indexOf(k) > -1) return k === 'pertemuan' ? (CC.u.obj(v) || []) : CC.KOLOM_OBJEK[k] ? (CC.u.obj(v) || {}) : CC.u.arr(v);
  if (s.angka && s.angka.indexOf(k) > -1) return v === '' ? '' : Number(v);
  return typeof v === 'string' ? v : String(v);
};
CC.rapikan = function (t, r) {
  var s = CC.SKEMA[t], o = {};
  if (!s || !r) return r;
  s.kolom.forEach(function (k) { o[k] = CC.nilaiKolom(s, k, r[k]); });
  return o;
};
CC.teksNilai = function (v) { return v === undefined || v === null ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)); };
CC.kosong = function (v) { return v === undefined || v === null || (typeof v === 'object' ? Object.keys(v).length === 0 : String(v).trim() === ''); };   // '', [], {} = tidak diisi
CC.teksStabil = function (v) {   // seperti teksNilai, tetapi urutan kunci objek tidak berpengaruh
  var urut = function (x) { if (Array.isArray(x)) return x.map(urut); if (x && typeof x === 'object') { var o = {}; Object.keys(x).sort().forEach(function (k) { o[k] = urut(x[k]); }); return o; } return x; };
  return v !== null && typeof v === 'object' ? JSON.stringify(urut(v)) : CC.teksNilai(v);
};

/* ---------------------------------------------------------------- ATURAN PRD
 * Status proyek (PRD §5.1, pers. 1-2, Tabel 7).                              */
CC.statusProyek = function (p, data, hariIni) {
  if (CC.u.bool(p.arsip)) return 'Arsip';
  var id = p.projectId, tgl = [];
  (data.journal || []).forEach(function (j) { if (j.projectId === id && j.tanggal) tgl.push(j.tanggal); });
  (data.checkpoints || []).forEach(function (c) { if (c.projectId === id && c.tanggal) tgl.push(c.tanggal); });
  var tugas = (data.tasks || []).filter(function (t) { return t.projectId === id; });
  tugas.forEach(function (t) { if (t.selesaiPada) tgl.push(t.selesaiPada); if (t.diperbarui) tgl.push(String(t.diperbarui).slice(0, 10)); });
  var tAkhir = tgl.length ? tgl.sort()[tgl.length - 1].slice(0, 10) : String(p.diperbarui || p.dibuat || '').slice(0, 10);
  var d = tAkhir ? CC.u.hari(tAkhir, hariIni) : null;
  var menunggu = tugas.some(function (t) { return t.status === 'Menunggu'; }) || CC.tugasBerikutTerblokirPihakLain(tugas);
  var info = { tAkhir: tAkhir || '', hari: d };
  if (d !== null && d <= 7) return CC._st('Aktif', info);
  if (menunggu) return CC._st('Menunggu', info);
  if (d === null || d <= 21) return CC._st(d === null ? 'Aktif' : 'Melambat', info);
  var tenggat = p.tenggat && CC.u.isoTanggal(p.tenggat) ? CC.u.hari(hariIni, p.tenggat) : null;
  if (tenggat !== null && tenggat <= 30) return CC._st('Kritis', info);
  return CC._st('Dingin', info);
};
CC._st = function (s, info) { info.status = s; return info; };
CC.tugasBerikutTerblokirPihakLain = function (tugas) {
  var peta = {}; tugas.forEach(function (t) { peta[t.taskId] = t; });
  var belum = tugas.filter(function (t) { return t.status !== 'Selesai'; });
  if (!belum.length) return false;
  var berikut = belum[0];
  return CC.u.arr(berikut.dependsOn).some(function (d) { var x = peta[d]; return x && x.status !== 'Selesai' && x.menungguPihak; });
};

/* Dependensi tugas: hanya proyek yang sama, tanpa diri sendiri, tanpa lingkaran (Tabel 8) */
CC.cekDependensi = function (tugasBaru, semuaTugas) {
  var dep = CC.u.arr(tugasBaru.dependsOn), peta = {};
  semuaTugas.forEach(function (t) { peta[t.taskId] = t; });
  peta[tugasBaru.taskId] = tugasBaru;
  for (var i = 0; i < dep.length; i++) {
    if (dep[i] === tugasBaru.taskId) return 'Tugas tidak boleh bergantung pada dirinya sendiri.';
    var x = peta[dep[i]];
    if (!x) return 'Tugas rujukan ' + dep[i] + ' tidak ditemukan.';
    if (x.projectId !== tugasBaru.projectId) return 'Dependensi hanya boleh merujuk tugas pada proyek yang sama.';
  }
  var kunjung = {}, tumpuk = {};
  function dfs(id) {
    if (tumpuk[id]) return true; if (kunjung[id]) return false;
    kunjung[id] = tumpuk[id] = true;
    var t = peta[id], ds = t ? CC.u.arr(t.dependsOn) : [];
    for (var j = 0; j < ds.length; j++) if (dfs(ds[j])) return true;
    tumpuk[id] = false; return false;
  }
  return dfs(tugasBaru.taskId) ? 'Dependensi melingkar ditolak.' : '';
};

/* Validasi umum per koleksi. Mengembalikan objek {kolom: pesan} atau null. */
CC.validasi = function (t, r) {
  var g = {};
  function wajib(k, lbl) { if (!String(r[k] || '').trim()) g[k] = (lbl || k) + ' wajib diisi.'; }
  function tanggal(k) { if (r[k] && !CC.u.isoTanggal(String(r[k]).slice(0, 10))) g[k] = 'Format tanggal harus YYYY-MM-DD.'; }
  if (t === 'projects') { wajib('nama', 'Nama proyek'); if (CC.JENIS_PROYEK.indexOf(r.jenis) < 0) g.jenis = 'Jenis proyek tidak dikenal.'; tanggal('tenggat');
    if (r.tenggat && r.dibuat && String(r.tenggat) < String(r.dibuat).slice(0, 10)) g.tenggat = 'Tenggat tidak boleh sebelum tanggal dibuat.'; }
  if (t === 'tasks') { wajib('nama', 'Nama tugas'); wajib('projectId', 'Proyek'); if (CC.STATUS_TUGAS.indexOf(r.status) < 0) g.status = 'Status tugas tidak dikenal.'; tanggal('tenggat');
    if (r.status === 'Menunggu' && !String(r.menungguPihak || '').trim()) g.menungguPihak = 'Isi pihak yang ditunggu.'; }
  if (t === 'milestones') { wajib('nama', 'Nama milestone'); wajib('projectId', 'Proyek'); tanggal('target'); }
  if (t === 'journal') { wajib('isi', 'Isi'); wajib('projectId', 'Proyek'); tanggal('tanggal'); }
  if (t === 'checkpoints') { wajib('posisi', 'Posisi'); wajib('projectId', 'Proyek'); }
  if (t === 'papers') { wajib('title', 'Judul');
    if (r.verification && CC.VERIFIKASI.indexOf(r.verification) < 0) g.verification = 'Status verifikasi hanya: belum, sebagian, terverifikasi.';
    if (r.verification === 'terverifikasi' && (!r.verifiedAt || !String(r.verifiedSource || '').trim())) g.verifiedSource = 'Status terverifikasi wajib disertai tanggal dan sumber.';
    tanggal('verifiedAt'); }
  if (t === 'concepts') { wajib('namaBaku', 'Nama baku'); var pg = Number(r.penguasaan || 0); if (isNaN(pg) || pg < 0 || pg > 5) g.penguasaan = 'Penguasaan 0 sampai 5.'; }
  if (t === 'courses') { wajib('kode', 'Kode'); wajib('nama', 'Nama mata kuliah'); }
  if (t === 'offerings') { wajib('courseId', 'Mata kuliah'); wajib('semester', 'Semester'); }
  if (t === 'people') { wajib('nama', 'Nama'); if (!CC.PERAN[r.peran]) g.peran = 'Peran tidak dikenal.';
    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) g.email = 'Format email tidak valid.'; }
  if (t === 'documents') { wajib('judul', 'Judul'); }
  if (t === 'inbox') { wajib('isi', 'Isi'); }
  return Object.keys(g).length ? g : null;
};

/* ---------------------------------------------------------------- RBAC (PRD Tabel 3) */
CC.cakupan = function (me, data) {
  // proyek & offering yang boleh dilihat oleh asisten/kolaborator
  var pr = {}, of = {};
  CC.u.arr(me.cakupan).forEach(function (c) { if (/^OFR/.test(c)) of[c] = 1; else pr[c] = 1; });
  (data.tasks || []).forEach(function (t) { if (t.assigneeId === me.personId) pr[t.projectId] = 1; });
  (data.offerings || []).forEach(function (o) { if (of[o.offeringId] && o.projectId) pr[o.projectId] = 1; });
  return { proyek: pr, offering: of };
};
CC.saringSnapshot = function (me, data) {
  if (me.peran === 'principal') return data;
  var c = CC.cakupan(me, data), out = {}, id = me.personId;
  var diProyek = function (r) { return !!c.proyek[r.projectId]; };
  out.projects = data.projects.filter(function (p) { return c.proyek[p.projectId] && !CC.u.bool(p.arsip); });
  out.milestones = data.milestones.filter(diProyek);
  out.tasks = data.tasks.filter(function (t) { return t.assigneeId === id || (me.peran === 'kolaborator' && diProyek(t)); });
  var pp = data.project_papers.filter(diProyek), adaPaper = {};
  pp.forEach(function (x) { adaPaper[x.paperId] = 1; });
  out.project_papers = pp;
  out.papers = data.papers.filter(function (p) { return adaPaper[p.paperId]; });
  out.offerings = data.offerings.filter(function (o) { return c.offering[o.offeringId]; });
  var adaCourse = {}; out.offerings.forEach(function (o) { adaCourse[o.courseId] = 1; });
  out.courses = data.courses.filter(function (x) { return adaCourse[x.courseId]; });
  out.assessments = (data.assessments || []).filter(function (a) { return c.offering[a.offeringId]; });
  out.assessment_results = (data.assessment_results || []).filter(function (a) { return c.offering[a.offeringId]; });
  out.documents = data.documents.filter(function (d) { return (d.pemilikJenis === 'projects' && c.proyek[d.pemilikId]) || (d.pemilikJenis === 'offerings' && c.offering[d.pemilikId]) || d.pemilikId === id; });
  out.submissions = data.submissions.filter(function (s) { return s.personId === id; });
  out.inbox = data.inbox.filter(function (i) { return i.pemilikId === id; });
  // email & HP hanya untuk akses: tidak ditampilkan ke peran lain (Tabel 5)
  out.people = data.people.filter(function (p) { return CC.u.bool(p.aktif) || p.personId === id; }).map(function (p) {
    return p.personId === id ? p : { personId: p.personId, nama: p.nama, peran: p.peran, kelompok: p.kelompok, aktif: p.aktif };
  });
  ['journal', 'checkpoints', 'concepts', 'concept_items', 'learning', 'project_meta'].forEach(function (k) { out[k] = []; });
  return out;
};

/* ---------------------------------------------------------------- REGISTRY AKSI
 * CC.A[nama] = { roles:[..]|'*', tulis:bool, publik:bool, fn(ctx, p) }
 * ctx = { me, db: CC.env.db }. Aksi tulis mengembalikan { ubah:{t:[rows]}, hapus:{t:[id]} }  */
CC.A = {};
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; };
CC.semua = function (t) { return CC.env.db.all(t).map(function (r) { return CC.rapikan(t, r); }); };
CC.ambil = function (t, id) { var r = CC.env.db.get(t, id); return r ? CC.rapikan(t, r) : null; };
CC.idBaru = function (t) {
  var s = CC.SKEMA[t], ada = {}, n = 0;
  CC.env.db.all(t).forEach(function (r) { ada[r[s.pk]] = 1; var m = String(r[s.pk] || '').match(/(\d+)$/); if (m && String(r[s.pk]).indexOf(s.prefix) === 0) n = Math.max(n, +m[1]); });
  var id; do { n++; id = s.prefix + ('000' + n).slice(-4); } while (ada[id]);
  return id;
};
CC.simpanBaris = function (t, row, hasil) {
  var s = CC.SKEMA[t], id = row[s.pk], lama = id ? CC.env.db.get(t, id) : null, kini = CC.u.stempel();
  var bersih = {};
  s.kolom.forEach(function (k) { if (row[k] !== undefined) bersih[k] = row[k]; });
  if (s.kolom.indexOf('diperbarui') > -1) bersih.diperbarui = kini;
  if (lama) {
    CC.env.db.update(t, id, bersih);
  } else {
    if (!id) { id = CC.idBaru(t); bersih[s.pk] = id; }
    if (s.kolom.indexOf('dibuat') > -1 && !bersih.dibuat) bersih.dibuat = kini;
    var baru = {}; s.kolom.forEach(function (k) { baru[k] = bersih[k] !== undefined ? bersih[k] : ''; });
    CC.env.db.insert(t, [baru]);
  }
  var r = CC.ambil(t, id);
  if (hasil) { hasil.ubah = hasil.ubah || {}; (hasil.ubah[t] = hasil.ubah[t] || []).push(r); }
  return r;
};
CC.hapusBaris = function (t, id, hasil) {
  if (!CC.env.db.get(t, id)) return;
  CC.env.db.remove(t, id);
  if (hasil) { hasil.hapus = hasil.hapus || {}; (hasil.hapus[t] = hasil.hapus[t] || []).push(id); }
};

function aksi(nama, def) { CC.A[nama] = def; }
var P = ['principal'], SEMUA = ['principal', 'asisten', 'kolaborator'];   // nama global: jangan dipakai ulang di berkas .gs lain

/* ---- autentikasi (kripto lewat CC.env.auth) */
aksi('auth.login', { publik: true, tulis: false, fn: function (ctx, p) {
  var u = String(p.username || '').trim().toLowerCase();
  if (!u || !p.sandi) throw CC.galat('VALIDATION', 'Isi nama pengguna dan kata sandi.');
  var orang = CC.semua('people').filter(function (x) { return String(x.username).toLowerCase() === u && CC.u.bool(x.aktif); })[0];
  if (!orang || !CC.env.auth.cekSandi(orang.personId, p.sandi, u)) throw CC.galat('AUTH_FAILED', 'Nama pengguna atau kata sandi salah.');
  return { token: CC.env.auth.buatToken(orang), me: CC.profil(orang) };
} });
CC.profil = function (o) { return { personId: o.personId, nama: o.nama, peran: o.peran, username: o.username, cakupan: CC.u.arr(o.cakupan) }; };
aksi('auth.boot', { roles: SEMUA, fn: function (ctx) {
  var s = {}; CC.semua('settings').forEach(function (x) { if (CC.SETTING_PUBLIK.indexOf(x.kunci) > -1) s[x.kunci] = x.nilai; });
  return { me: CC.profil(ctx.me), setelan: s, versiSkema: CC.VERSI_SKEMA, versiData: CC.env.versiData() };
} });
aksi('auth.gantiSandi', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  if (!CC.env.auth.cekSandi(ctx.me.personId, p.lama, ctx.me.username)) throw CC.galat('VALIDATION', 'Kata sandi lama salah.', { lama: 'Kata sandi lama salah.' });
  if (String(p.baru || '').length < 8) throw CC.galat('VALIDATION', 'Kata sandi baru minimal 8 karakter.', { baru: 'Minimal 8 karakter.' });
  CC.env.auth.setSandi(ctx.me.personId, p.baru);
  return { pesan: 'Kata sandi diganti.' };
} });
CC.SETTING_PUBLIK = ['NAMA_PRINCIPAL', 'INSTITUSI', 'TEMA', 'MINGGU_MULAI'];

/* ---- data: satu snapshot untuk seluruh koleksi yang boleh dilihat */
aksi('data.snapshot', { roles: SEMUA, fn: function (ctx) {
  var d = {};
  CC.KOLEKSI_DATA.forEach(function (t) { d[t] = CC.semua(t); });
  d = CC.saringSnapshot(ctx.me, d);
  if (ctx.me.peran === 'principal') d.settings = CC.semua('settings');   // Kelas C (tanpa rahasia): mengisi formulir Pengaturan
  return { koleksi: d, versi: CC.env.versiData(), hariIni: CC.u.hariIni() };
} });
aksi('data.versi', { roles: SEMUA, fn: function () { return { versi: CC.env.versiData() }; } });

/* ---- simpan generik (Principal). Koleksi dengan aturan khusus memakai aksi sendiri. */
var KHUSUS = { tasks: 'task.simpan', papers: 'paper.simpan', people: 'orang.simpan', settings: 'setelan.simpan', assessments: 'asesmen.simpan', assessment_results: 'asesmen.simpan', AntrianNotif: '-', LogAudit: '-', import_log: '-', change_history: '-' };
aksi('ent.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var t = p.t, s = CC.SKEMA[t];
  if (!s || KHUSUS[t]) throw CC.galat('VALIDATION', 'Koleksi ini disimpan lewat aksi khusus.');
  var row = p.row || {}, lama = row[s.pk] ? CC.ambil(t, row[s.pk]) : null, gabung = {};
  Object.keys(lama || {}).forEach(function (k) { gabung[k] = lama[k]; });
  Object.keys(row).forEach(function (k) { gabung[k] = row[k]; });
  if (!lama && t === 'projects') { gabung.dibuat = CC.u.hariIni(); if (!gabung.modulAktif || !gabung.modulAktif.length) row.modulAktif = gabung.modulAktif = CC.MODUL[gabung.jenis] || CC.MODUL.riset; if (!row.status) row.status = 'Aktif'; }
  var g = CC.validasi(t, gabung); if (g) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', g);
  if (t === 'checkpoints' && lama) throw CC.galat('VALIDATION', 'Checkpoint lama disimpan sebagai riwayat dan tidak ditimpa. Buat checkpoint baru.');
  if (t === 'journal' && gabung.jenis === 'keputusan' && !String(gabung.alasan || '').trim()) row.alasan = CC.KOSONG;   // PRD Tabel 5
  var hasil = {};
  return CC.env.lock(function () { CC.simpanBaris(t, row, hasil); return hasil; });
} });
aksi('ent.hapus', { roles: P, tulis: true, fn: function (ctx, p) {
  var t = p.t, s = CC.SKEMA[t]; if (!s || s.sistem) throw CC.galat('VALIDATION', 'Koleksi tidak dikenal.');
  var hasil = {};
  return CC.env.lock(function () {
    if ((t === 'projects' || t === 'papers') && !p.permanen) { CC.simpanBaris(t, (function () { var o = {}; o[s.pk] = p.id; o.arsip = p.pulihkan ? '' : 'TRUE'; return o; })(), hasil); return hasil; }   // Tabel 8: diarsipkan
    if (t === 'projects') {   // hapus permanen: ikut hapus anak
      ['milestones', 'tasks', 'journal', 'checkpoints', 'project_papers', 'project_meta'].forEach(function (a) { CC.semua(a).forEach(function (r) { if (r.projectId === p.id) CC.hapusBaris(a, r[CC.SKEMA[a].pk], hasil); }); });
    }
    if (t === 'papers') CC.semua('project_papers').forEach(function (r) { if (r.paperId === p.id) CC.hapusBaris('project_papers', r.linkId, hasil); });
    if (t === 'tasks') CC.semua('tasks').forEach(function (r) { var d = CC.u.arr(r.dependsOn); if (d.indexOf(p.id) > -1) CC.simpanBaris('tasks', { taskId: r.taskId, dependsOn: d.filter(function (x) { return x !== p.id; }) }, hasil); });
    if (t === 'concepts') CC.semua('concept_items').forEach(function (r) { if (r.conceptId === p.id) CC.hapusBaris('concept_items', r.itemId, hasil); });
    if (t === 'offerings') CC.semua('assessments').forEach(function (a) { if (a.offeringId === p.id) CC.hapusAsesmen(a.asesmenId, hasil); });
    if (t === 'assessments') { CC.hapusAsesmen(p.id, hasil); return hasil; }
    CC.hapusBaris(t, p.id, hasil);
    return hasil;
  });
} });

/* ---- tugas (dependensi, status Menunggu, penugasan + notifikasi) */
aksi('task.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}, lama = row.taskId ? CC.ambil('tasks', row.taskId) : null, g = {};
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (!g.status) g.status = row.status = 'Belum';
  if (!g.taskId) g.taskId = '__baru__';
  var v = CC.validasi('tasks', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var hasil = {};
  return CC.env.lock(function () {
    var e = CC.cekDependensi(g, CC.semua('tasks')); if (e) throw CC.galat('VALIDATION', e, { dependsOn: e });
    if (g.status === 'Selesai' && !g.selesaiPada) row.selesaiPada = CC.u.hariIni();
    if (g.status !== 'Selesai') row.selesaiPada = '';
    var r = CC.simpanBaris('tasks', row, hasil);
    if (r.assigneeId && (!lama || lama.assigneeId !== r.assigneeId)) CC.notif('TUGAS_BARU', r.assigneeId, { tugas: r.nama, tenggat: r.tenggat || CC.KOSONG }, r.taskId);
    return hasil;
  });
} });
aksi('task.status', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = CC.ambil('tasks', p.taskId); if (!t) throw CC.galat('NOT_FOUND', 'Tugas tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && t.assigneeId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Anda hanya dapat mengubah tugas sendiri.');
  if (CC.STATUS_TUGAS.indexOf(p.status) < 0) throw CC.galat('VALIDATION', 'Status tidak dikenal.');
  if (p.status === 'Menunggu' && !String(p.menungguPihak || t.menungguPihak || '').trim()) throw CC.galat('VALIDATION', 'Isi pihak yang ditunggu.', { menungguPihak: 'Wajib saat status Menunggu.' });
  var hasil = {};
  return CC.env.lock(function () {
    CC.simpanBaris('tasks', { taskId: t.taskId, status: p.status, menungguPihak: p.menungguPihak !== undefined ? p.menungguPihak : t.menungguPihak, selesaiPada: p.status === 'Selesai' ? CC.u.hariIni() : '' }, hasil);
    return hasil;
  });
} });

/* ---- paper: deduplikasi DOI / judul+tahun (Tabel 8), tautan ke proyek */
CC.cariPaperGanda = function (row, semua) {
  var doi = CC.u.normDoi(row.doi), kj = CC.u.kunciJudul(row.title, row.year);
  return semua.filter(function (x) {
    if (x.paperId === row.paperId) return false;
    if (doi) return CC.u.normDoi(x.doi) === doi;
    return !x.doi && CC.u.kunciJudul(x.title, x.year) === kj;
  })[0] || null;
};
aksi('paper.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}, lama = row.paperId ? CC.ambil('papers', row.paperId) : null, g = {};
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (row.doi !== undefined) row.doi = g.doi = CC.u.normDoi(row.doi);
  if (!g.verification) g.verification = row.verification = 'belum';
  var v = CC.validasi('papers', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var hasil = {};
  return CC.env.lock(function () {
    var ganda = CC.cariPaperGanda(g, CC.semua('papers')), paperId;
    if (ganda && !lama) { paperId = ganda.paperId; hasil.info = 'Paper dengan DOI/judul yang sama sudah ada (' + paperId + '). Paper lama ditautkan, tidak dibuat rekaman baru.'; hasil.paperId = paperId; }
    else if (ganda && lama) throw CC.galat('VALIDATION', 'DOI ini sudah dipakai paper ' + ganda.paperId + '.', { doi: 'DOI ganda.' });
    else paperId = CC.simpanBaris('papers', row, hasil).paperId;
    if (p.tautan && p.tautan.projectId) CC.tautkanPaper(Object.assign({}, p.tautan, { paperId: paperId }), hasil);
    hasil.paperId = paperId;
    return hasil;
  });
} });
CC.tautkanPaper = function (l, hasil) {
  var ada = CC.semua('project_papers').filter(function (x) { return x.projectId === l.projectId && x.paperId === l.paperId; })[0];
  if (ada) l.linkId = ada.linkId;
  return CC.simpanBaris('project_papers', l, hasil);
};
aksi('paper.tautkan', { roles: P, tulis: true, fn: function (ctx, p) {
  if (!p.projectId || !p.paperId) throw CC.galat('VALIDATION', 'Proyek dan paper wajib.');
  var hasil = {}; return CC.env.lock(function () { CC.tautkanPaper(p, hasil); return hasil; });
} });

/* ---- orang & akses (Principal) */
aksi('orang.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}, lama = row.personId ? CC.ambil('people', row.personId) : null, g = {};
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (row.username !== undefined) row.username = g.username = String(row.username || '').trim().toLowerCase();
  if (row.aktif === undefined && !lama) row.aktif = g.aktif = 'TRUE';
  var v = CC.validasi('people', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  if (lama && lama.peran === 'principal' && g.peran !== 'principal' && CC.semua('people').filter(function (x) { return x.peran === 'principal' && CC.u.bool(x.aktif); }).length < 2) throw CC.galat('VALIDATION', 'Harus ada minimal satu Principal aktif.');
  var hasil = {};
  return CC.env.lock(function () {
    if (g.username && CC.semua('people').some(function (x) { return x.username === g.username && x.personId !== g.personId; })) throw CC.galat('VALIDATION', 'Nama pengguna sudah dipakai.', { username: 'Sudah dipakai.' });
    var r = CC.simpanBaris('people', row, hasil);
    if (p.sandi) { if (String(p.sandi).length < 8) throw CC.galat('VALIDATION', 'Kata sandi minimal 8 karakter.', { sandi: 'Minimal 8 karakter.' }); CC.env.auth.setSandi(r.personId, p.sandi); }
    if (lama && (!CC.u.bool(r.aktif) || lama.peran !== r.peran)) CC.env.auth.cabut(r.personId);
    return hasil;
  });
} });

/* ---- checkpoint (riwayat, tidak ditimpa) */
aksi('checkpoint.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}; delete row.checkpointId; if (!row.tanggal) row.tanggal = CC.u.hariIni();
  var v = CC.validasi('checkpoints', row); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('checkpoints', row, hasil); return hasil; });
} });

/* ---- inbox: tangkap cepat & klasifikasi (dipindahkan, bukan disalin) */
aksi('inbox.tangkap', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var isi = String(p.isi || '').trim(); if (!isi) throw CC.galat('VALIDATION', 'Tulis sesuatu dulu.', { isi: 'Wajib.' });
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('inbox', { isi: isi, jenis: p.jenis || CC.tebakJenisInbox(isi), status: 'baru', pemilikId: ctx.me.personId }, hasil); return hasil; });
} });
CC.tebakJenisInbox = function (s) {
  s = String(s).toLowerCase();
  if (/\b10\.\d{4,9}\/\S+|doi\.org/.test(s)) return 'paper';
  if (/^https?:\/\//.test(s.trim())) return 'tautan';
  if (/\b(kerjakan|selesaikan|kirim|buat|siapkan|cek|periksa|deadline|tenggat|besok|minggu depan)\b/.test(s)) return 'tugas';
  if (/\?$|\bide\b|\bbagaimana kalau\b|\bmungkin\b/.test(s)) return 'ide';
  return 'catatan';
};
aksi('inbox.klasifikasi', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var it = CC.ambil('inbox', p.itemId); if (!it) throw CC.galat('NOT_FOUND', 'Item tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && it.pemilikId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Bukan item Anda.');
  var hasil = {};
  return CC.env.lock(function () {
    var tujuan = '';
    if (p.arsip) { CC.simpanBaris('inbox', { itemId: it.itemId, status: 'diarsipkan', diklasifikasiPada: CC.u.stempel() }, hasil); return hasil; }
    if (ctx.me.peran !== 'principal') throw CC.galat('FORBIDDEN', 'Klasifikasi ke entitas hanya oleh Principal.');
    var t = p.target && p.target.t, row = (p.target && p.target.row) || {};
    if (t === 'tasks') { if (!row.status) row.status = 'Belum'; var v = CC.validasi('tasks', row); if (v) throw CC.galat('VALIDATION', 'Periksa isian.', v); tujuan = 'tasks:' + CC.simpanBaris('tasks', row, hasil).taskId; }
    else if (t === 'journal') { if (!row.tanggal) row.tanggal = CC.u.hariIni(); var vj = CC.validasi('journal', row); if (vj) throw CC.galat('VALIDATION', 'Periksa isian.', vj); tujuan = 'journal:' + CC.simpanBaris('journal', row, hasil).entryId; }
    else if (t === 'papers') { row.doi = CC.u.normDoi(row.doi); if (!row.verification) row.verification = 'belum'; var vp = CC.validasi('papers', row); if (vp) throw CC.galat('VALIDATION', 'Periksa isian.', vp);
      var gd = CC.cariPaperGanda(row, CC.semua('papers')), pid = gd ? gd.paperId : CC.simpanBaris('papers', row, hasil).paperId;
      if (p.target.projectId) CC.tautkanPaper({ projectId: p.target.projectId, paperId: pid }, hasil); tujuan = 'papers:' + pid; }
    else if (t === 'concepts') { var vc = CC.validasi('concepts', row); if (vc) throw CC.galat('VALIDATION', 'Periksa isian.', vc); tujuan = 'concepts:' + CC.simpanBaris('concepts', row, hasil).conceptId; }
    else if (t === 'documents') { tujuan = 'documents:' + CC.simpanBaris('documents', row, hasil).docId; }
    else throw CC.galat('VALIDATION', 'Tujuan klasifikasi tidak dikenal.');
    CC.simpanBaris('inbox', { itemId: it.itemId, status: 'diklasifikasi', tujuan: tujuan, diklasifikasiPada: CC.u.stempel() }, hasil);
    return hasil;
  });
} });

/* ---- pengetahuan: riwayat kuis per percobaan */
aksi('learning.catat', { roles: P, tulis: true, fn: function (ctx, p) {
  if (!p.conceptId) throw CC.galat('VALIDATION', 'Konsep wajib.');
  var hasil = {};
  return CC.env.lock(function () {
    CC.simpanBaris('learning', { conceptId: p.conceptId, tanggal: p.tanggal || CC.u.hariIni(), jenis: p.jenis || 'sesi', skor: p.skor === undefined ? '' : p.skor, catatan: p.catatan || '', penulisId: ctx.me.personId }, hasil);
    if (p.penguasaan !== undefined && p.penguasaan !== '') CC.simpanBaris('concepts', { conceptId: p.conceptId, penguasaan: Number(p.penguasaan) }, hasil);
    return hasil;
  });
} });

/* ---- Team Workspace: submission & review (F-18) */
aksi('submission.ajukan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = CC.ambil('tasks', p.taskId); if (!t) throw CC.galat('NOT_FOUND', 'Tugas tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && t.assigneeId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Anda hanya dapat mengumpulkan tugas sendiri.');
  if (!String(p.tautan || '').trim() && !String(p.catatan || '').trim()) throw CC.galat('VALIDATION', 'Isi tautan hasil atau catatan.', { tautan: 'Isi tautan atau catatan.' });
  var hasil = {};
  return CC.env.lock(function () {
    var s = CC.simpanBaris('submissions', { taskId: t.taskId, personId: t.assigneeId || ctx.me.personId, tautan: p.tautan || '', catatan: p.catatan || '', status: 'Diajukan', diajukan: CC.u.stempel() }, hasil);
    if (t.status !== 'Selesai') CC.simpanBaris('tasks', { taskId: t.taskId, status: 'Menunggu', menungguPihak: 'Review Principal' }, hasil);
    CC.semua('people').filter(function (x) { return x.peran === 'principal' && CC.u.bool(x.aktif); }).forEach(function (pr) {
      CC.notif('SUBMISSION_MASUK', pr.personId, { asisten: ctx.me.nama, tugas: t.nama }, s.submissionId);
    });
    return hasil;
  });
} });
aksi('submission.review', { roles: P, tulis: true, fn: function (ctx, p) {
  var s = CC.ambil('submissions', p.submissionId); if (!s) throw CC.galat('NOT_FOUND', 'Submission tidak ditemukan.');
  if (['Perlu revisi', 'Disetujui'].indexOf(p.status) < 0) throw CC.galat('VALIDATION', 'Status review tidak dikenal.');
  var hasil = {};
  return CC.env.lock(function () {
    CC.simpanBaris('submissions', { submissionId: s.submissionId, status: p.status, umpanBalik: p.umpanBalik || '', direview: CC.u.stempel() }, hasil);
    var t = CC.ambil('tasks', s.taskId);
    if (t) CC.simpanBaris('tasks', p.status === 'Disetujui' ? { taskId: t.taskId, status: 'Selesai', menungguPihak: '', selesaiPada: CC.u.hariIni() } : { taskId: t.taskId, status: 'Berjalan', menungguPihak: '' }, hasil);
    CC.notif('REVIEW_SELESAI', s.personId, { tugas: t ? t.nama : s.taskId, status: p.status, umpanBalik: p.umpanBalik || '-' }, s.submissionId);
    return hasil;
  });
} });

/* ---- Teaching Ops: asisten boleh memperbarui catatan pertemuan offering yang ditugaskan */
aksi('offering.pertemuan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var o = CC.ambil('offerings', p.offeringId); if (!o) throw CC.galat('NOT_FOUND', 'Offering tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && CC.u.arr(ctx.me.cakupan).indexOf(o.offeringId) < 0) throw CC.galat('FORBIDDEN', 'Offering ini tidak ditugaskan kepada Anda.');
  var daftar = CC.u.arr(o.pertemuan).slice(), i = Number(p.indeks);
  if (!(i >= 0 && i < daftar.length)) throw CC.galat('VALIDATION', 'Pertemuan tidak ditemukan.');
  var izin = ctx.me.peran === 'principal' ? null : ['status', 'catatan'];
  Object.keys(p.patch || {}).forEach(function (k) { if (!izin || izin.indexOf(k) > -1) daftar[i][k] = p.patch[k]; });
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('offerings', { offeringId: o.offeringId, pertemuan: daftar }, hasil); return hasil; });
} });

/* ---- pengaturan (Kelas C di sheet; rahasia Kelas A lewat CC.env.rahasia) */
aksi('setelan.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var hasil = {};
  return CC.env.lock(function () {
    Object.keys(p.nilai || {}).forEach(function (k) { if (CC.SETTING_BOLEH.indexOf(k) > -1) CC.simpanBaris('settings', { kunci: k, nilai: String(p.nilai[k]) }, hasil); });
    if (p.rahasia) CC.env.rahasia.simpan(p.rahasia);
    return hasil;
  });
} });
CC.SETTING_BOLEH = ['NAMA_PRINCIPAL', 'INSTITUSI', 'TEMA', 'MINGGU_MULAI', 'NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF', 'NOTIF_MATRIKS', 'APP_URL', 'DIGEST_EMAIL'];
aksi('setelan.rahasia', { roles: P, fn: function () { return CC.env.rahasia.status(); } });
aksi('notif.uji', { roles: P, tulis: true, fn: function (ctx, p) {
  var hasil = {}; return CC.env.lock(function () { CC.notif('UJI', ctx.me.personId, { waktu: CC.u.stempel() }, 'UJI', true); hasil.pesan = 'Pesan uji masuk antrean.'; return hasil; });
} });
aksi('notif.kuras', { roles: SEMUA, fn: function () { return { terkirim: CC.env.kurasNotif ? CC.env.kurasNotif() : 0 }; } });

/* ---------------------------------------------------------------- ASESMEN & CAPAIAN OBE
 * Jawaban kuis (mis. ekspor Google Form) disimpan mentah per mahasiswa, lalu diskor dari peta butir:
 *   butir = [{ kode, kolom, tipe: 'pg'|'angka', kunci, maks, subCpmk, bloom }]
 * Semua angka capaian dihitung ulang dari data mentah (tidak disimpan), jadi kunci/peta boleh diubah kapan saja.
 * Rumus (ditampilkan juga di UI):
 *   capaian Sub-CPMK = Σ skor butir ber-Sub-CPMK itu ÷ Σ skor maksimum butir itu (gabungan seluruh mahasiswa)
 *   tuntas Sub-CPMK  = proporsi mahasiswa yang skor pribadinya pada Sub-CPMK itu ≥ ambang
 *   CPMK / CPL       = gabungan butir yang Sub-CPMK-nya menginduk ke CPMK tsb (dan CPMK yang menginduk ke CPL tsb)
 *   p butir          = rerata skor ÷ maks;  D butir = (rerata 27% atas − rerata 27% bawah) ÷ maks
 *   α Cronbach       = k/(k−1) · (1 − Σσ²butir ÷ σ²total), varians populasi (setara KR-20 bila butir benar/salah) */
CC.obe = {
  norm: function (v) { return String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim(); },
  kodeKey: function (v) { return CC.obe.norm(v).toUpperCase().replace(/\s+/g, ''); },
  akar: function (kode) { var m = CC.obe.norm(kode).match(/^([A-Za-z]+(?:-[A-Za-z]+)*)\s*-?\s*(\d+(?:\.\d+)?)/); return m ? (m[1] + '-' + m[2]).toUpperCase() : CC.obe.kodeKey(kode); },
  nimKey: function (v) { return CC.obe.norm(v).toUpperCase().replace(/\s+/g, ''); },
  huruf: function (v) { var t = CC.obe.norm(v), m = t.match(/^([A-Ea-e])(?:[.):\s]|$)/); return m ? m[1].toUpperCase() : t.toLowerCase(); },
  angka: function (v) { var t = CC.obe.norm(v); if (!t || t === '-') return 0; var m = t.match(/^(-?\d+(?:[.,]\d+)?)/); return m ? Number(m[1].replace(',', '.')) : NaN; },
  aktif: function (b) { return b && (b.tipe === 'angka' || (b.tipe === 'pg' && CC.obe.norm(b.kunci) !== '')); },
  maks: function (b) { var m = Number(b.maks); return m > 0 ? m : 1; },
  skorButir: function (b, v) {
    if (!CC.obe.aktif(b)) return null;
    var mk = CC.obe.maks(b);
    if (b.tipe === 'angka') { var x = CC.obe.angka(v); return isNaN(x) ? 0 : Math.max(0, Math.min(mk, x)); }
    var j = CC.obe.huruf(v); if (!j) return 0;
    return CC.obe.norm(b.kunci).split(/[\/,;|]/).map(CC.obe.huruf).filter(String).indexOf(j) > -1 ? mk : 0;
  },
  nilai: function (butir, jawaban) {   // → { skor:{kode:x}, total, maks, persen }
    var skor = {}, tot = 0, mk = 0; jawaban = jawaban || {};
    CC.u.arr(butir).forEach(function (b) { var x = CC.obe.skorButir(b, jawaban[b.kode]); if (x === null) return; skor[b.kode] = x; tot += x; mk += CC.obe.maks(b); });
    return { skor: skor, total: Math.round(tot * 1000) / 1000, maks: mk, persen: mk ? Math.round(tot / mk * 10000) / 100 : 0 };
  },
  pecah: function (s) { return CC.obe.norm(s).split(/\s*[,;]\s*/).filter(String); },
  rata: function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; },
  varPop: function (a) { var m = CC.obe.rata(a); return a.length ? CC.obe.rata(a.map(function (x) { return (x - m) * (x - m); })) : 0; },
  r: function (x, d) { var f = Math.pow(10, d === undefined ? 3 : d); return Math.round(x * f) / f; },
  /* Analisis satu atau beberapa asesmen sebuah kelas. asesmen: [rows], hasil: [rows], course: row */
  analisis: function (asesmen, hasil, course, opsi) {
    opsi = opsi || {}; var O = CC.obe, ambang = Number(opsi.ambang) > 0 ? Number(opsi.ambang) : (asesmen.length === 1 && Number(asesmen[0].ambang) > 0 ? Number(asesmen[0].ambang) : 60);
    var subRps = CC.u.arr(course && course.subCpmk), cpmkRps = CC.u.arr(course && course.cpmk), cplRps = CC.u.arr(course && course.cpl);
    var subIdx = {}; subRps.forEach(function (x) { if (x && x.kode) subIdx[O.kodeKey(x.kode)] = x; });
    // daftar butir aktif lintas asesmen (kunci unik = asesmenId|kode)
    var butir = [];
    asesmen.forEach(function (a) { CC.u.arr(a.butir).forEach(function (b) { if (O.aktif(b)) butir.push({ id: a.asesmenId + '|' + b.kode, asesmenId: a.asesmenId, judul: a.judul, b: b, maks: O.maks(b), sub: O.norm(b.subCpmk) }); }); });
    var perAsm = {}; hasil.forEach(function (h) { (perAsm[h.asesmenId] = perAsm[h.asesmenId] || []).push(h); });
    // matriks skor per mahasiswa (NIM; tanpa NIM → baris sendiri)
    var mhs = {}, urutMhs = [], anomali = [];
    asesmen.forEach(function (a) {
      var lihat = {};
      (perAsm[a.asesmenId] || []).forEach(function (h, i) {
        var k = O.nimKey(h.nim);
        if (!k) { anomali.push({ asesmen: a.judul, jenis: 'NIM kosong', rinci: (h.nama || 'baris ' + (i + 1)) }); k = '#' + a.asesmenId + '-' + i; }
        else if (lihat[k] !== undefined) { anomali.push({ asesmen: a.judul, jenis: 'NIM ganda', rinci: O.norm(h.nim) + ': ' + lihat[k] + ' dan ' + O.norm(h.nama) }); k = k + '#' + (i + 1); }   // dihitung terpisah, tidak digabung diam-diam
        else lihat[k] = O.norm(h.nama);
        if (!mhs[k]) { mhs[k] = { kunci: k, nim: O.norm(h.nim), nama: O.norm(h.nama), skor: {}, asesmen: {} }; urutMhs.push(k); }
        mhs[k].asesmen[a.asesmenId] = 1;
        var nl = O.nilai(a.butir, h.jawaban);
        Object.keys(nl.skor).forEach(function (kode) { mhs[k].skor[a.asesmenId + '|' + kode] = nl.skor[kode]; });
        var kosong = CC.u.arr(a.butir).filter(function (b) { return O.aktif(b) && O.norm((h.jawaban || {})[b.kode]) === ''; }).length;
        if (kosong && kosong === CC.u.arr(a.butir).filter(O.aktif).length) anomali.push({ asesmen: a.judul, jenis: 'Semua butir kosong', rinci: O.norm(h.nim) + ' ' + O.norm(h.nama) });
      });
    });
    var daftarMhs = urutMhs.map(function (k) { return mhs[k]; });
    // statistik butir
    var perButir = butir.map(function (it) {
      var peserta = daftarMhs.filter(function (m) { return m.asesmen[it.asesmenId]; });
      var sk = peserta.map(function (m) { return m.skor[it.id] || 0; }), n = sk.length;
      var tot = peserta.map(function (m) { return butir.filter(function (x) { return x.asesmenId === it.asesmenId; }).reduce(function (s, x) { return s + (m.skor[x.id] || 0); }, 0); });
      var urut = sk.map(function (v, i) { return { v: v, t: tot[i] }; }).sort(function (a, b) { return b.t - a.t; }), g = Math.max(1, Math.round(n * 0.27));
      var D = n >= 2 ? (O.rata(urut.slice(0, g).map(function (x) { return x.v; })) - O.rata(urut.slice(-g).map(function (x) { return x.v; }))) / it.maks : null;
      var b = it.b;
      return { id: it.id, asesmenId: it.asesmenId, asesmen: it.judul, kode: b.kode, tipe: b.tipe, kunci: b.kunci || '', maks: it.maks, subCpmk: it.sub, bloom: b.bloom || '', n: n,
        p: n ? O.r(O.rata(sk) / it.maks) : null, D: D === null ? null : O.r(D), subDiRps: !it.sub || !!subIdx[O.kodeKey(it.sub)] };
    });
    // reliabilitas per asesmen
    var reliabilitas = asesmen.map(function (a) {
      var its = butir.filter(function (x) { return x.asesmenId === a.asesmenId; }), peserta = daftarMhs.filter(function (m) { return m.asesmen[a.asesmenId]; });
      var k = its.length, n = peserta.length, alpha = null;
      if (k >= 2 && n >= 2) {
        var vt = O.varPop(peserta.map(function (m) { return its.reduce(function (s, x) { return s + (m.skor[x.id] || 0); }, 0); }));
        var vi = its.reduce(function (s, x) { return s + O.varPop(peserta.map(function (m) { return m.skor[x.id] || 0; })); }, 0);
        if (vt > 0) alpha = O.r(k / (k - 1) * (1 - vi / vt));
      }
      return { asesmenId: a.asesmenId, judul: a.judul, k: k, n: n, alpha: alpha };
    });
    // kelompok capaian: Sub-CPMK → CPMK → CPL (lewat kolom induk)
    function capaianGrup(pilihButir) {
      var its = butir.filter(pilihButir); if (!its.length) return null;
      var sumS = 0, sumM = 0, tuntas = 0, ikut = 0;
      daftarMhs.forEach(function (m) {
        var s = 0, mk = 0; its.forEach(function (x) { if (!m.asesmen[x.asesmenId]) return; s += m.skor[x.id] || 0; mk += x.maks; });
        if (!mk) return; ikut++; sumS += s; sumM += mk; if (s / mk * 100 >= ambang) tuntas++;
      });
      return { butir: its.length, n: ikut, capaian: sumM ? O.r(sumS / sumM * 100, 1) : null, tuntas: ikut ? O.r(tuntas / ikut * 100, 1) : null };
    }
    var subDipakai = {}; butir.forEach(function (x) { if (x.sub) subDipakai[O.kodeKey(x.sub)] = x.sub; });
    var perSub = subRps.map(function (x) { var k = O.kodeKey(x.kode); return Object.assign({ kode: x.kode, deskripsi: x.deskripsi || '', induk: x.induk || '', diRps: true }, capaianGrup(function (b) { return O.kodeKey(b.sub) === k; }) || { butir: 0, n: 0, capaian: null, tuntas: null }); });
    Object.keys(subDipakai).forEach(function (k) { if (!subIdx[k]) perSub.push(Object.assign({ kode: subDipakai[k], deskripsi: 'Tidak ada di daftar Sub-CPMK mata kuliah', induk: '', diRps: false }, capaianGrup(function (b) { return O.kodeKey(b.sub) === k; }))); });
    var tanpaSub = capaianGrup(function (b) { return !b.sub; });
    var subKeCpmk = {}; subRps.forEach(function (x) { subKeCpmk[O.kodeKey(x.kode)] = O.pecah(x.induk).map(O.akar); });
    var perCpmk = cpmkRps.map(function (c) { var ak = O.akar(c.kode); return Object.assign({ kode: c.kode, deskripsi: c.deskripsi || '', induk: c.induk || '' }, capaianGrup(function (b) { return (subKeCpmk[O.kodeKey(b.sub)] || []).indexOf(ak) > -1; }) || { butir: 0, n: 0, capaian: null, tuntas: null }); });
    var cpmkKeCpl = {}; cpmkRps.forEach(function (c) { cpmkKeCpl[O.akar(c.kode)] = O.pecah(c.induk).map(O.akar); });
    var perCpl = cplRps.map(function (c) { var ak = O.akar(c.kode); return Object.assign({ kode: c.kode, deskripsi: c.deskripsi || '' }, capaianGrup(function (b) { return (subKeCpmk[O.kodeKey(b.sub)] || []).some(function (cp) { return (cpmkKeCpl[cp] || []).indexOf(ak) > -1; }); }) || { butir: 0, n: 0, capaian: null, tuntas: null }); });
    // per mahasiswa
    var subAktif = perSub.filter(function (x) { return x.butir; });
    var mahasiswa = daftarMhs.map(function (m) {
      var s = 0, mk = 0, perS = {}, bawah = [];
      butir.forEach(function (x) { if (!m.asesmen[x.asesmenId]) return; s += m.skor[x.id] || 0; mk += x.maks; });
      subAktif.forEach(function (sb) { var k = O.kodeKey(sb.kode), ss = 0, mm = 0; butir.forEach(function (x) { if (O.kodeKey(x.sub) !== k || !m.asesmen[x.asesmenId]) return; ss += m.skor[x.id] || 0; mm += x.maks; }); if (mm) { perS[sb.kode] = O.r(ss / mm * 100, 1); if (perS[sb.kode] < ambang) bawah.push(sb.kode); } });
      return { nim: m.nim, nama: m.nama, ikut: Object.keys(m.asesmen).length, persen: mk ? O.r(s / mk * 100, 1) : null, perSub: perS, bawah: bawah };
    });
    var bloom = {}; butir.forEach(function (x) { var k = O.norm(x.b.bloom) || 'Tanpa level'; bloom[k] = (bloom[k] || 0) + 1; });
    var nilaiKelas = mahasiswa.map(function (m) { return m.persen; }).filter(function (v) { return v !== null; });
    var pgTanpaKunci = 0; asesmen.forEach(function (a) { CC.u.arr(a.butir).forEach(function (b) { if (b.tipe === 'pg' && !O.norm(b.kunci)) pgTanpaKunci++; }); });
    return { ambang: ambang, nAsesmen: asesmen.length, nMahasiswa: mahasiswa.length, nButir: butir.length, pgTanpaKunci: pgTanpaKunci,
      rerata: nilaiKelas.length ? O.r(O.rata(nilaiKelas), 1) : null, lulusAmbang: nilaiKelas.length ? O.r(nilaiKelas.filter(function (v) { return v >= ambang; }).length / nilaiKelas.length * 100, 1) : null,
      perButir: perButir, perSub: perSub, tanpaSub: tanpaSub, perCpmk: perCpmk, perCpl: perCpl, mahasiswa: mahasiswa, reliabilitas: reliabilitas, bloom: bloom, anomali: anomali };
  }
};
CC.hapusAsesmen = function (id, hasil) {
  CC.semua('assessment_results').forEach(function (r) { if (r.asesmenId === id) CC.hapusBaris('assessment_results', r.hasilId, hasil); });
  CC.hapusBaris('assessments', id, hasil);
};
/* simpan asesmen (+ jawaban mentah bila dikirim). Tanpa `baris`: skor dihitung ulang dari jawaban yang tersimpan. */
aksi('asesmen.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var a = p.asesmen || {}, O = CC.obe, g = {};
  if (!CC.ambil('offerings', a.offeringId)) g.offeringId = 'Pilih kelas (offering).';
  if (!O.norm(a.judul)) g.judul = 'Wajib diisi.';
  var butir = CC.u.arr(a.butir), kodeAda = {};
  if (!butir.length) g.butir = 'Tandai minimal satu kolom sebagai butir soal.';
  if (butir.length > 300) g.butir = 'Maksimal 300 butir per asesmen.';
  butir.forEach(function (b) { b.kode = O.norm(b.kode); if (!b.kode || kodeAda[b.kode]) g.butir = 'Kode butir kosong atau ganda: ' + (b.kode || '(kosong)'); kodeAda[b.kode] = 1; if (['pg', 'angka'].indexOf(b.tipe) < 0) g.butir = 'Tipe butir ' + b.kode + ' harus pg atau angka.'; });
  var baris = p.baris === undefined ? null : CC.u.arr(p.baris);
  if (baris && baris.length > 1000) g.baris = 'Maksimal 1.000 baris jawaban per asesmen.';
  if (Object.keys(g).length) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', g);
  var hasil = {};
  return CC.env.lock(function () {
    var lama = a.asesmenId ? CC.ambil('assessments', a.asesmenId) : null;
    if (a.asesmenId && !lama && !p.baru) throw CC.galat('NOT_FOUND', 'Asesmen tidak ditemukan.');
    var row = { offeringId: a.offeringId, judul: O.norm(a.judul), jenis: a.jenis || 'Kuis', tanggal: a.tanggal || '', pertemuan: a.pertemuan === '' || a.pertemuan === undefined ? '' : Number(a.pertemuan),
      sumber: a.sumber || '', ambang: Number(a.ambang) > 0 ? Number(a.ambang) : 60, butir: butir, identitas: a.identitas || {}, catatan: a.catatan || '' };
    if (lama) row.asesmenId = lama.asesmenId; else if (a.asesmenId) row.asesmenId = a.asesmenId;
    var asm = CC.simpanBaris('assessments', row, hasil), id = asm.asesmenId;
    var sumber = baris;
    if (!sumber) sumber = CC.semua('assessment_results').filter(function (r) { return r.asesmenId === id; }).map(function (r) { return { nim: r.nim, nama: r.nama, waktu: r.waktu, jawaban: r.jawaban, catatan: r.catatan }; });
    var lamaH = {}; CC.semua('assessment_results').forEach(function (r) { if (r.asesmenId === id) lamaH[r.hasilId] = 1; });
    var n = 0;
    sumber.forEach(function (b, i) {
      var nl = O.nilai(butir, b.jawaban || {}), hid = id + '-' + ('00' + (i + 1)).slice(-3);
      CC.simpanBaris('assessment_results', { hasilId: hid, asesmenId: id, offeringId: a.offeringId, nim: O.norm(b.nim), nama: O.norm(b.nama), waktu: O.norm(b.waktu),
        jawaban: b.jawaban || {}, skor: nl.skor, total: nl.total, maks: nl.maks, persen: nl.persen, catatan: b.catatan || '' }, hasil);
      delete lamaH[hid]; n++;
    });
    Object.keys(lamaH).forEach(function (hid) { CC.hapusBaris('assessment_results', hid, hasil); });
    CC.simpanBaris('assessments', { asesmenId: id, n: n }, hasil);
    hasil.ubah.assessments = [CC.ambil('assessments', id)];
    hasil.info = n + ' jawaban tersimpan dan diskor.';
    return hasil;
  });
} });

/* ---- migrasi / impor (idempoten, dry-run, upsert berbasis kunci) */
aksi('migrasi.impor', { roles: P, tulis: true, fn: function (ctx, p) {
  var koleksi = p.koleksi || {}, kering = !!p.dryRun, lap = {}, hasil = { laporan: lap, dryRun: kering };
  var kerja = function () {
    Object.keys(koleksi).forEach(function (t) {
      var s = CC.SKEMA[t]; if (!s || s.sistem) { lap[t] = { galat: 'koleksi tidak dikenal' }; return; }
      var r = lap[t] = { tambah: 0, ubah: 0, lewat: 0 }, ada = {};
      CC.env.db.all(t).forEach(function (x) { ada[x[s.pk]] = x; });
      var dilihat = {};
      (koleksi[t] || []).forEach(function (row) {
        var id = row[s.pk]; if (!id || dilihat[id]) { r.lewat++; return; } dilihat[id] = 1;
        if (t === 'papers' && row.doi) row.doi = CC.u.normDoi(row.doi);
        var lama = ada[id];
        if (lama) {
          var patch = {}, beda = false;
          s.kolom.forEach(function (k) { if (row[k] === undefined || row[k] === '' || (p.kebijakan === 'isiKosong' && String(lama[k] || '') !== '')) return; var v = typeof row[k] === 'object' ? JSON.stringify(row[k]) : String(row[k]); var l = typeof lama[k] === 'object' ? JSON.stringify(lama[k]) : String(lama[k] || ''); if (v !== l) { patch[k] = row[k]; beda = true; } });
          if (beda) { r.ubah++; if (!kering) CC.env.db.update(t, id, patch); } else r.lewat++;
        } else {
          r.tambah++;
          if (!kering) { var baru = {}; s.kolom.forEach(function (k) { baru[k] = row[k] !== undefined ? row[k] : ''; }); CC.env.db.insert(t, [baru]); }
        }
      });
    });
    return hasil;
  };
  return kering ? kerja() : CC.env.lock(kerja);
} });

/* ---------------------------------------------------------------- IMPORT CENTER (v1.4.0, PRD Bab 5)
 * Satu mekanisme impor untuk semua modul: paket pertukaran standar → periksa (pratinjau per baris,
 * tanpa menulis) → simpan baris yang disetujui → riwayat import_log + jurnal pembatalan.
 * Status baris: Baru, Ubah, Sama, Galat, Ganda (duplikat dalam paket), Lewat (tidak diproses
 * pada mode ini atau tidak dicentang), Hapus (hanya mode Replace).                                */
CC.FORMAT_PAKET = 1;
CC.MODE_IMPOR = ['Create', 'Update', 'Append', 'Replace'];
CC.URUT_IMPOR = ['people', 'projects', 'courses', 'papers', 'concepts', 'milestones', 'offerings', 'tasks', 'journal', 'checkpoints', 'project_papers', 'concept_items', 'learning', 'inbox', 'documents', 'assessments', 'assessment_results', 'submissions', 'project_meta'];
CC.normTeks = function (v) { var t = CC.teksNilai(v).toLowerCase().replace(/\s+/g, ' ').trim(); return t === CC.KOSONG ? '' : t; };   // placeholder [.........] tidak pernah dipakai sebagai kunci
/* Kunci alami: dipakai untuk mengenali baris yang sama walaupun ID-nya berbeda atau tidak ada. */
CC.KUNCI_ALAMI = {
  projects: function (r) { return CC.normTeks(r.nama); },
  milestones: function (r) { return r.projectId && CC.normTeks(r.nama) ? r.projectId + '|' + CC.normTeks(r.nama) : ''; },
  tasks: function (r) { return r.projectId && CC.normTeks(r.nama) ? r.projectId + '|' + CC.normTeks(r.nama) : ''; },
  journal: function (r) { return r.projectId && CC.normTeks(r.isi) ? r.projectId + '|' + r.tanggal + '|' + CC.normTeks(r.isi) : ''; },
  checkpoints: function (r) { return r.projectId && CC.normTeks(r.posisi) ? r.projectId + '|' + r.tanggal + '|' + CC.normTeks(r.posisi) : ''; },
  papers: function (r) { var d = CC.u.normDoi(r.doi); return d ? 'doi:' + d : (r.title ? 'judul:' + CC.u.kunciJudul(r.title, r.year) : ''); },
  project_papers: function (r) { return r.projectId && r.paperId ? r.projectId + '|' + r.paperId : ''; },
  concepts: function (r) { return CC.normTeks(r.namaBaku); },
  concept_items: function (r) { var i = CC.u.obj(r.isi) || {}; var j = i.soal || i.judul || ''; return r.conceptId && j ? r.conceptId + '|' + r.jenis + '|' + CC.normTeks(j) : ''; },
  learning: function (r) { return r.conceptId ? r.conceptId + '|' + r.tanggal + '|' + r.jenis + '|' + CC.normTeks(r.catatan) : ''; },
  inbox: function (r) { return CC.normTeks(r.isi); },
  courses: function (r) { return CC.normTeks(r.kode); },
  offerings: function (r) { return r.courseId && r.semester ? r.courseId + '|' + CC.normTeks(r.semester) + '|' + CC.normTeks(r.kelas) : ''; },
  assessments: function (r) { return r.offeringId && r.judul ? r.offeringId + '|' + CC.normTeks(r.judul) + '|' + r.tanggal : ''; },
  assessment_results: function (r) { return r.asesmenId && r.nim ? r.asesmenId + '|' + CC.normTeks(r.nim) : ''; },
  people: function (r) { return CC.normTeks(r.username); },
  documents: function (r) { return r.tautan ? 'url:' + CC.normTeks(r.tautan) : (r.judul ? r.pemilikId + '|' + CC.normTeks(r.judul) : ''); },
  submissions: function (r) { return r.taskId && r.personId ? r.taskId + '|' + r.personId + '|' + CC.normTeks(r.tautan) : ''; },
  project_meta: function (r) { return r.projectId && r.kunci ? r.projectId + '|' + r.kunci : ''; }
};
/* Templat impor tahap 1. Templat modul lain (RPS, konsep-bidang, kegiatan, jadwal) ditambahkan pada tahapnya. */
CC.TEMPLAT = {
  umum: { label: 'Paket KELINDAN (semua koleksi)', modul: 'umum', koleksi: CC.KOLEKSI_DATA,
    kunci: 'ID, atau kunci alami tiap koleksi', alias: {} },
  'paper-ekstraksi': { label: 'Paper beserta hasil ekstraksi', modul: 'library', koleksi: ['papers', 'project_papers'],
    kunci: 'DOI, atau judul + tahun yang dinormalkan',
    alias: { papers: { judul: 'title', penulis: 'authors', tahun: 'year', jurnal: 'venue', sitasi: 'citation', masalah: 'problem', metode: 'method', teori: 'theory', temuan: 'findings', konteks: 'context', keterbatasan: 'limitations', ringkasan: 'summary' } } }
};
CC.promptTemplat = function (nama) {
  var tp = CC.TEMPLAT[nama] || CC.TEMPLAT.umum, kol = {};
  tp.koleksi.forEach(function (t) { kol[t] = CC.SKEMA[t].kolom.filter(function (k) { return ['dibuat', 'diperbarui'].indexOf(k) < 0; }); });
  var contoh = { app: 'KELINDAN', format: 'pertukaran', versiFormat: CC.FORMAT_PAKET, versiSkema: CC.VERSI_SKEMA, modul: tp.modul, templat: nama, sumber: 'AI eksternal: [nama alat]', dibuat: '[waktu ISO 8601]', koleksi: {}, catatan: [] };
  tp.koleksi.forEach(function (t) { contoh.koleksi[t] = []; });
  return 'Anda membantu menyiapkan data untuk aplikasi KELINDAN. Jawab HANYA dengan satu blok JSON, tanpa penjelasan lain.\n\n' +
    'Aturan:\n1. Ikuti struktur paket di bawah persis. Isi "sumber" dengan nama alat AI yang Anda pakai.\n' +
    '2. Setiap baris baru boleh diberi "ref" sementara (mis. "p1"), dan baris lain dalam paket yang sama boleh menunjuknya lewat kolom ID induk (mis. "projectId": "p1").\n' +
    '3. Bila baris sudah ada di KELINDAN (ada ID dari berkas ekspor), pertahankan ID itu.\n' +
    '4. Nilai yang tidak diketahui ditulis sebagai string kosong "". JANGAN menebak angka, tanggal, DOI, nama penulis, atau rujukan.\n' +
    '5. Tanggal ditulis YYYY-MM-DD.\n6. Bagian sumber yang tidak terbaca dicatat di larik "catatan".\n\n' +
    'Kolom yang dikenali per koleksi:\n' + Object.keys(kol).map(function (t) { return '- ' + t + ': ' + kol[t].join(', '); }).join('\n') +
    '\n\nKunci duplikat templat ini: ' + tp.kunci + '.\n\nStruktur paket:\n' + JSON.stringify(contoh, null, 2) + '\n\nData yang harus diolah:\n[tempel teks atau berkas Anda di sini]';
};
/* Normalisasi isi berkas → { meta, koleksi }. Berkas ekspor v1.3.0 (tanpa "format") tetap diterima. */
CC.bacaPaket = function (m) {
  if (!m || typeof m !== 'object' || !m.koleksi || typeof m.koleksi !== 'object' || Array.isArray(m.koleksi)) throw CC.galat('VALIDATION', 'Berkas bukan paket KELINDAN: kunci "koleksi" tidak ditemukan.');
  var lama = m.format !== 'pertukaran';
  if (Number(m.versiSkema) > CC.VERSI_SKEMA) throw CC.galat('VALIDATION', 'Paket berasal dari versi skema yang lebih baru (' + m.versiSkema + '). Perbarui aplikasi dulu.');
  return { meta: { format: lama ? 'ekspor lama (v1.3.0 atau sebelumnya)' : 'pertukaran v' + (m.versiFormat || 1), versiSkema: m.versiSkema || '', modul: m.modul || (lama ? 'umum' : ''), templat: m.templat || 'umum', sumber: String(m.sumber || (lama ? 'KELINDAN' : '')).slice(0, 200), dibuat: m.dibuat || m.diekspor || '', catatan: CC.u.arr(m.catatan).map(String).slice(0, 50) }, koleksi: m.koleksi };
};
CC.hakImpor = function (me, t, mode) {
  if (me.peran === 'principal') return '';
  if (mode === 'Replace') return 'Mode Replace hanya untuk Principal.';
  return t === 'inbox' && mode === 'Create' ? '' : 'Peran Anda tidak memiliki hak menulis koleksi ' + t + ' lewat impor.';
};
/* Inti: susun rencana impor. Hanya membaca. lewati = daftar kunci baris yang tidak dicentang. */
CC.rencanaImpor = function (me, paket, opsi) {
  opsi = opsi || {};
  var mode = CC.MODE_IMPOR.indexOf(opsi.mode) > -1 ? opsi.mode : 'Create', lewati = {}, tp = CC.TEMPLAT[opsi.templat] || CC.TEMPLAT.umum;
  CC.u.arr(opsi.lewati).forEach(function (k) { lewati[k] = 1; });
  var baris = [], catatan = [], kolomAsing = {}, idMap = {}, db = {}, dbIdx = {}, dbKunci = {}, rencana = {}, hariIni = CC.u.hariIni();
  var koleksi = paket.koleksi || {};
  Object.keys(koleksi).forEach(function (t) {
    if (CC.KOLEKSI_DATA.indexOf(t) < 0) catatan.push('Koleksi "' + t + '" tidak dikenal atau koleksi sistem; dilewati.');
    else if (tp.koleksi.indexOf(t) < 0) catatan.push('Koleksi "' + t + '" di luar templat ' + (opsi.templat || 'umum') + '; dilewati.');
    else if (!Array.isArray(koleksi[t])) catatan.push('Koleksi "' + t + '" bukan larik baris; dilewati.');
  });
  var ambilDb = function (t) {
    if (db[t]) return db[t];
    var s = CC.SKEMA[t], f = CC.KUNCI_ALAMI[t]; db[t] = CC.semua(t); dbIdx[t] = {}; dbKunci[t] = {};
    db[t].forEach(function (r) { dbIdx[t][r[s.pk]] = r; var k = f ? f(r) : ''; if (k && !dbKunci[t][k]) dbKunci[t][k] = r[s.pk]; });
    return db[t];
  };
  var petakan = function (ke, v) { if (v === '' || v === undefined || v === null) return v; var m = idMap[ke]; return m && m[String(v)] !== undefined ? m[String(v)] : v; };
  var nomor = {};
  var idBaru = function (t, pakai) {
    var s = CC.SKEMA[t];
    if (nomor[t] === undefined) { nomor[t] = 0; ambilDb(t).forEach(function (r) { var m = String(r[s.pk] || '').match(/(\d+)$/); if (m && String(r[s.pk]).indexOf(s.prefix) === 0) nomor[t] = Math.max(nomor[t], +m[1]); }); }
    var id; do { nomor[t]++; id = s.prefix + ('000' + nomor[t]).slice(-4); } while (dbIdx[t][id] || pakai[id]);
    return id;
  };
  var REL = {}; CC.RELASI.forEach(function (r) { (REL[r[0]] = REL[r[0]] || []).push(r); });
  CC.URUT_IMPOR.forEach(function (t) {
    if (!Array.isArray(koleksi[t]) || tp.koleksi.indexOf(t) < 0) return;
    var s = CC.SKEMA[t], f = CC.KUNCI_ALAMI[t], alias = (tp.alias || {})[t] || {}, dipakai = {}, kunciPaket = {}, asing = {};
    ambilDb(t); idMap[t] = idMap[t] || {}; rencana[t] = [];
    koleksi[t].forEach(function (mentah, i) {
      var b = { t: t, i: i, kunci: t + ':' + i, id: '', ref: '', status: '', alasan: '', kolom: [], label: '' };
      baris.push(b);
      if (!mentah || typeof mentah !== 'object' || Array.isArray(mentah)) { b.status = 'Galat'; b.alasan = 'Baris bukan objek JSON.'; return; }
      var row = {};
      Object.keys(mentah).forEach(function (k) {
        var kk = alias[k] || k;
        if (kk === 'ref' || kk === 'id') return;
        if (s.kolom.indexOf(kk) < 0) { asing[k] = 1; return; }
        row[kk] = mentah[k];
      });
      if (mentah.id !== undefined && row[s.pk] === undefined) row[s.pk] = mentah.id;
      b.ref = CC.teksNilai(mentah.ref);
      Object.keys(row).forEach(function (k) { row[k] = CC.nilaiKolom(s, k, row[k]); });
      if (t === 'papers' && row.doi) row.doi = CC.u.normDoi(row.doi);
      if (t === 'inbox' && me.peran !== 'principal') row.pemilikId = me.personId;
      (REL[t] || []).forEach(function (rl) { var k = rl[1]; if (row[k] === undefined || rl[2] === t) return; row[k] = rl[4] ? CC.u.arr(row[k]).map(function (v) { return petakan(rl[2], v); }) : petakan(rl[2], row[k]); });
      if (t === 'documents' && row.pemilikId && CC.SKEMA[row.pemilikJenis]) row.pemilikId = petakan(row.pemilikJenis, row.pemilikId);
      if (t === 'people' && row.cakupan) row.cakupan = CC.u.arr(row.cakupan).map(function (c) { return /^OFR/.test(c) ? petakan('offerings', c) : petakan('projects', petakan('offerings', c)); });
      var idPaket = row[s.pk] !== undefined ? String(row[s.pk]) : '';
      var kAlami = f ? f(row) : '';
      var cocok = (idPaket && dbIdx[t][idPaket]) ? idPaket : (kAlami && dbKunci[t][kAlami]) || '';
      b.label = CC.teksNilai(row.nama || row.title || row.namaBaku || row.judul || row.isi || row.posisi || row.kode || kAlami || idPaket).slice(0, 90);
      if ((idPaket && dipakai[idPaket]) || (kAlami && kunciPaket[kAlami]) || (b.ref && idMap[t]['ref:' + b.ref] !== undefined)) {
        var asal = (idPaket && dipakai[idPaket]) || (kAlami && kunciPaket[kAlami]) || '';
        b.status = 'Ganda'; b.alasan = 'Duplikat baris lain di paket' + (asal ? ' (' + asal + ')' : '') + '.'; b.id = cocok || idPaket; return;
      }
      var id = cocok || idPaket || idBaru(t, dipakai);
      b.id = id; dipakai[id] = b.kunci; if (kAlami) kunciPaket[kAlami] = b.kunci;
      if (idPaket) idMap[t][idPaket] = id;
      if (b.ref) { idMap[t][b.ref] = id; idMap[t]['ref:' + b.ref] = id; }
      if (!b.label) b.label = id;
      rencana[t].push({ b: b, row: row, lama: cocok ? dbIdx[t][cocok] : null });
    });
    if (Object.keys(asing).length) kolomAsing[t] = Object.keys(asing);
  });
  /* rujukan ke diri sendiri (tasks.dependsOn) dipetakan setelah semua ID koleksi itu diketahui */
  Object.keys(rencana).forEach(function (t) { (REL[t] || []).forEach(function (rl) { if (rl[2] !== t) return; rencana[t].forEach(function (x) { if (x.row[rl[1]] !== undefined) x.row[rl[1]] = rl[4] ? CC.u.arr(x.row[rl[1]]).map(function (v) { return petakan(t, v); }) : petakan(t, x.row[rl[1]]); }); }); });
  /* status menurut mode + validasi isi */
  var anak = function (t) { return (REL[t] || []).some(function (rl) { return rl[3] && !rl[4] && rl[2] !== t; }); };
  Object.keys(rencana).forEach(function (t) {
    var s = CC.SKEMA[t];
    rencana[t].forEach(function (x) {
      var b = x.b, hak = CC.hakImpor(me, t, mode);
      if (hak) { b.status = 'Galat'; b.alasan = hak; return; }
      if (x.lama) {
        var patch = {};
        if (t === 'assessments' && Array.isArray(x.row.butir)) {   // paket ekspor bawaan tidak membawa kunci jawaban: kunci lama dipertahankan
          var kunciLama = {}; CC.u.arr(x.lama.butir).forEach(function (bt) { if (bt && bt.kode) kunciLama[bt.kode] = bt.kunci; });
          x.row.butir = x.row.butir.map(function (bt) { return bt && bt.kunci === undefined && kunciLama[bt.kode] !== undefined ? Object.assign({}, bt, { kunci: kunciLama[bt.kode] }) : bt; });
        }
        Object.keys(x.row).forEach(function (k) { if (k === s.pk || k === 'dibuat' || k === 'diperbarui') return; if (CC.kosong(x.row[k])) return; if (CC.teksStabil(x.row[k]) !== CC.teksStabil(x.lama[k])) patch[k] = x.row[k]; });
        if (t === 'people') ['peran', 'aktif', 'username'].forEach(function (k) { if (patch[k] !== undefined) { delete patch[k]; b.alasan = 'Kolom akun (peran, aktif, username) diubah di Team Workspace, bukan lewat impor. '; } });
        x.patch = patch; b.kolom = Object.keys(patch);
        if (!b.kolom.length) { b.status = 'Sama'; b.alasan += 'Isi sama dengan data di KELINDAN.'; return; }
        if (mode === 'Create' || mode === 'Append') { b.status = 'Lewat'; b.alasan = 'Sudah ada di KELINDAN (beda di kolom ' + b.kolom.join(', ') + '). Pakai mode Update untuk mengubahnya.'; return; }
        b.status = 'Ubah'; x.gabung = Object.assign({}, x.lama, patch);
      } else {
        if (mode === 'Update') { b.status = 'Lewat'; b.alasan = 'Belum ada di KELINDAN; mode Update hanya mengubah baris lama.'; return; }
        if (mode === 'Append' && !anak(t)) { b.status = 'Lewat'; b.alasan = 'Mode Append hanya menambah baris anak pada induk yang sudah ada.'; return; }
        var baru = {}; s.kolom.forEach(function (k) { baru[k] = x.row[k] !== undefined ? x.row[k] : CC.nilaiKolom(s, k, ''); });
        baru[s.pk] = b.id;
        if (t === 'projects') { if (!baru.status) baru.status = 'Aktif'; if (!baru.modulAktif.length) baru.modulAktif = CC.MODUL[baru.jenis] || []; }
        if (t === 'tasks' && !baru.status) baru.status = 'Belum';
        if (t === 'people' && baru.peran === 'principal') { b.status = 'Galat'; b.alasan = 'Akun Principal tidak dapat dibuat lewat impor.'; return; }
        if (s.kolom.indexOf('dibuat') > -1 && !baru.dibuat) baru.dibuat = t === 'projects' ? hariIni : CC.u.stempel();
        b.status = 'Baru'; x.gabung = baru; b.kolom = Object.keys(x.row).filter(function (k) { return !CC.kosong(x.row[k]); });
      }
      if (lewati[b.kunci]) { b.status = 'Lewat'; b.alasan = 'Tidak dicentang.'; return; }
      var g = CC.validasi(t, t === 'tasks' && !x.gabung.taskId ? Object.assign({}, x.gabung, { taskId: '__baru__' }) : x.gabung);
      if (g) { b.status = 'Galat'; b.alasan = Object.keys(g).map(function (k) { return g[k]; }).join(' '); }
    });
  });
  /* cek relasi: rujukan harus ada di KELINDAN atau di baris paket yang ikut disimpan; diulang sampai stabil */
  var tulisId = function (t) { var o = {}; (rencana[t] || []).forEach(function (x) { if (x.b.status === 'Baru' || x.b.status === 'Ubah' || x.b.status === 'Sama' || (x.lama && x.b.status === 'Lewat')) o[x.b.id] = 1; }); return o; };
  var ubahLagi = true, putaran = 0;
  while (ubahLagi && putaran++ < 10) {
    ubahLagi = false; var ada = {};
    CC.KOLEKSI_DATA.forEach(function (t) { ada[t] = tulisId(t); });
    Object.keys(rencana).forEach(function (t) {
      rencana[t].forEach(function (x) {
        var b = x.b; if (b.status !== 'Baru' && b.status !== 'Ubah') return;
        var masalah = [];
        (REL[t] || []).forEach(function (rl) {
          var k = rl[1], ke = rl[2], v = x.gabung[k], nilai = rl[4] ? CC.u.arr(v) : [v];
          if (rl[3] && !rl[4] && !v) { masalah.push(k + ' wajib diisi'); return; }
          nilai.forEach(function (n) { if (n && !(ambilDb(ke) && dbIdx[ke][n]) && !ada[ke][n]) masalah.push(k + ' ' + n + ' tidak ada di KELINDAN maupun di paket'); });
          if (mode === 'Append' && b.status === 'Baru' && rl[3] && !rl[4] && v && !dbIdx[ke][v]) masalah.push('induk ' + k + ' ' + v + ' harus sudah ada di KELINDAN (mode Append)');
        });
        if (t === 'documents' && x.gabung.pemilikId && CC.SKEMA[x.gabung.pemilikJenis] && !(ambilDb(x.gabung.pemilikJenis) && dbIdx[x.gabung.pemilikJenis][x.gabung.pemilikId]) && !(ada[x.gabung.pemilikJenis] || {})[x.gabung.pemilikId]) masalah.push('pemilikId ' + x.gabung.pemilikId + ' tidak ada');
        if (masalah.length) { b.status = 'Galat'; b.alasan = 'Relasi yatim: ' + masalah.join('; ') + '.'; ubahLagi = true; }
      });
    });
  }
  /* dependensi tugas tidak boleh melingkar */
  if (rencana.tasks) {
    var semuaT = ambilDb('tasks').map(function (r) { return r; }), peta = {};
    semuaT.forEach(function (r) { peta[r.taskId] = r; });
    rencana.tasks.forEach(function (x) { if (x.b.status === 'Baru' || x.b.status === 'Ubah') peta[x.b.id] = x.gabung; });
    var daftarT = Object.keys(peta).map(function (k) { return peta[k]; });
    rencana.tasks.forEach(function (x) { if (x.b.status !== 'Baru' && x.b.status !== 'Ubah') return; var m = CC.cekDependensi(x.gabung, daftarT); if (m) { x.b.status = 'Galat'; x.b.alasan = m; } });
  }
  /* mode Replace: baris lama dalam lingkup induk yang ada di paket, tetapi tidak ada di paket, diganti */
  var hapus = [];
  if (mode === 'Replace') {
    if (me.peran !== 'principal') catatan.push('Mode Replace hanya untuk Principal.');
    else Object.keys(rencana).forEach(function (t) {
      var s = CC.SKEMA[t], rl = (REL[t] || []).filter(function (r) { return r[3] && !r[4] && r[2] !== t; })[0];
      if (!rl) { catatan.push('Koleksi ' + t + ' tidak punya induk wajib; Replace diperlakukan sebagai Create + Update.'); return; }
      var lingkup = {}, diPaket = {};
      rencana[t].forEach(function (x) { if (x.b.status !== 'Galat' && x.b.status !== 'Ganda') { if (x.gabung && x.gabung[rl[1]]) lingkup[x.gabung[rl[1]]] = 1; else if (x.lama) lingkup[x.lama[rl[1]]] = 1; } diPaket[x.b.id] = 1; });
      ambilDb(t).forEach(function (r) {
        if (!lingkup[r[rl[1]]] || diPaket[r[s.pk]]) return;
        var b = { t: t, i: -1, kunci: 'x:' + t + ':' + r[s.pk], id: r[s.pk], ref: '', status: 'Hapus', alasan: 'Ada di KELINDAN untuk ' + rl[1] + ' ' + r[rl[1]] + ' tetapi tidak ada di paket.', kolom: [], label: CC.teksNilai(r.nama || r.title || r.judul || r.isi || r[s.pk]).slice(0, 90) };
        baris.push(b);
        if (lewati[b.kunci]) { b.status = 'Lewat'; b.alasan = 'Tidak dicentang; baris lama dipertahankan.'; return; }
        hapus.push({ t: t, id: r[s.pk], b: b });
      });
    });
    /* baris yang masih dirujuk data lain (di luar yang ikut diganti) tidak dihapus */
    var akanHapus = {}; hapus.forEach(function (h) { akanHapus[h.t + ':' + h.id] = 1; });
    hapus = hapus.filter(function (h) {
      var dirujuk = '';
      CC.RELASI.forEach(function (rl) {
        if (dirujuk || rl[2] !== h.t) return;
        ambilDb(rl[0]).some(function (r) { var pk = CC.SKEMA[rl[0]].pk; if (akanHapus[rl[0] + ':' + r[pk]]) return false; var v = rl[4] ? CC.u.arr(r[rl[1]]) : [r[rl[1]]]; if (v.indexOf(h.id) > -1) { dirujuk = rl[0] + ' ' + r[pk]; return true; } return false; });
      });
      if (dirujuk) { h.b.status = 'Lewat'; h.b.alasan = 'Masih dirujuk oleh ' + dirujuk + '; tidak dihapus.'; return false; }
      return true;
    });
  }
  var ringkasan = {}, total = { Baru: 0, Ubah: 0, Sama: 0, Galat: 0, Ganda: 0, Lewat: 0, Hapus: 0 };
  baris.forEach(function (b) { var r = ringkasan[b.t] = ringkasan[b.t] || { Baru: 0, Ubah: 0, Sama: 0, Galat: 0, Ganda: 0, Lewat: 0, Hapus: 0 }; r[b.status]++; total[b.status]++; });
  var tulis = { insert: [], update: [], remove: hapus.map(function (h) { return { t: h.t, id: h.id }; }) };
  Object.keys(rencana).forEach(function (t) { rencana[t].forEach(function (x) {
    if (x.b.status === 'Baru') tulis.insert.push({ t: t, row: x.gabung });
    else if (x.b.status === 'Ubah') tulis.update.push({ t: t, id: x.b.id, patch: x.patch });
  }); });
  return { mode: mode, baris: baris, ringkasan: ringkasan, total: total, kolomAsing: kolomAsing, catatan: catatan, tulis: tulis };
};
CC.ringkasRencana = function (r, meta) {   // bentuk yang dikirim ke peramban (tanpa isi baris)
  return { meta: meta, mode: r.mode, ringkasan: r.ringkasan, total: r.total, kolomAsing: r.kolomAsing, catatan: r.catatan, baris: r.baris.slice(0, 3000), terpotong: r.baris.length > 3000 ? r.baris.length : 0 };
};
aksi('impor.periksa', { roles: SEMUA, fn: function (ctx, p) {
  var pk = CC.bacaPaket(p.paket);
  return CC.ringkasRencana(CC.rencanaImpor(ctx.me, pk, { mode: p.mode, templat: p.templat || pk.meta.templat, lewati: p.lewati }), pk.meta);
} });
CC.POLA_JEJAK = /^kelindan-impor-IMP\d+-.*\.json$/;
aksi('impor.terapkan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var pk = CC.bacaPaket(p.paket), mode = CC.MODE_IMPOR.indexOf(p.mode) > -1 ? p.mode : 'Create', templat = p.templat || pk.meta.templat;
  if (mode === 'Replace' && ctx.me.peran !== 'principal') throw CC.galat('FORBIDDEN', 'Mode Replace hanya untuk Principal.');
  if (!CC.env.cadangan) throw CC.galat('VALIDATION', 'Penyimpanan jurnal impor tidak tersedia.');
  var cad = null;
  if (mode === 'Replace') cad = CC.cadangkan(ctx.me, 'sebelum-impor');   // PRD Tabel modeImpor: cadangan dibuat lebih dulu
  var hasil = {};
  return CC.env.lock(function () {
    var r = CC.rencanaImpor(ctx.me, pk, { mode: mode, templat: templat, lewati: p.lewati });   // diulang di dalam kunci: data terbaru
    var n = r.tulis.insert.length + r.tulis.update.length + r.tulis.remove.length;
    if (!n) throw CC.galat('VALIDATION', 'Tidak ada baris yang akan disimpan. Periksa status pratinjau.');
    var imporId = CC.idBaru('import_log'), jejak = { app: 'KELINDAN', jenis: 'jejak-impor', imporId: imporId, versiSkema: CC.VERSI_SKEMA, dibuat: CC.u.stempel(), mode: mode, insert: [], update: [], remove: [] }, kini = CC.u.stempel();
    r.tulis.remove.forEach(function (h) { var lama = CC.env.db.get(h.t, h.id); if (!lama) return; jejak.remove.push({ t: h.t, row: CC.rapikan(h.t, lama) }); CC.hapusBaris(h.t, h.id, hasil); });
    r.tulis.update.forEach(function (u) {
      var lama = CC.ambil(u.t, u.id), s = CC.SKEMA[u.t], patch = Object.assign({}, u.patch), sebelum = {};
      if (s.kolom.indexOf('diperbarui') > -1) patch.diperbarui = kini;
      Object.keys(patch).forEach(function (k) { sebelum[k] = lama[k]; });
      CC.env.db.update(u.t, u.id, patch);
      jejak.update.push({ t: u.t, id: u.id, lama: sebelum, baru: CC.rapikan(u.t, Object.assign({}, lama, patch)) });
      var hb = hasil.ubah = hasil.ubah || {}; (hb[u.t] = hb[u.t] || []).push(CC.ambil(u.t, u.id));
    });
    r.tulis.insert.forEach(function (x) {
      var s = CC.SKEMA[x.t], row = Object.assign({}, x.row);
      if (s.kolom.indexOf('diperbarui') > -1) row.diperbarui = kini;
      CC.env.db.insert(x.t, [row]);
      jejak.insert.push({ t: x.t, row: CC.rapikan(x.t, row) });
      var hb = hasil.ubah = hasil.ubah || {}; (hb[x.t] = hb[x.t] || []).push(CC.ambil(x.t, row[s.pk]));
    });
    var nama = 'kelindan-impor-' + imporId + '-' + kini.replace(/[^\dT]/g, '').replace('T', '-').slice(0, 13) + '.json';
    var f = CC.env.cadangan.simpan(nama, JSON.stringify(jejak));
    var log = { imporId: imporId, waktu: kini, personId: ctx.me.personId, modul: pk.meta.modul || (CC.TEMPLAT[templat] || {}).modul || '', templat: templat, sumber: pk.meta.sumber, mode: mode,
      jumlahBaru: r.total.Baru, jumlahUbah: r.total.Ubah, jumlahLewat: r.total.Lewat + r.total.Sama + r.total.Ganda, jumlahGalat: r.total.Galat, jumlahHapus: jejak.remove.length,
      grupImpor: imporId, berkasJejak: f.id, cadangan: cad ? cad.nama : '', dibatalkanPada: '', dibatalkanOleh: '', catatan: r.catatan.concat(pk.meta.catatan).join(' | ').slice(0, 2000) };
    CC.env.db.insert('import_log', [log]);
    hasil.impor = CC.rapikan('import_log', log); hasil.ringkasan = CC.ringkasRencana(r, pk.meta); hasil.ringkasan.baris = [];
    hasil.cadangan = cad;
    return hasil;
  });
} });
aksi('impor.riwayat', { roles: SEMUA, fn: function (ctx) {
  var rows = CC.semua('import_log').filter(function (r) { return ctx.me.peran === 'principal' || r.personId === ctx.me.personId; });
  rows.sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
  return { baris: rows.slice(0, 200) };
} });
aksi('impor.batalkan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var log = CC.ambil('import_log', p.imporId);
  if (!log) throw CC.galat('VALIDATION', 'Riwayat impor tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && log.personId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Hanya Principal atau pengimpor yang dapat membatalkan impor ini.');
  if (log.dibatalkanPada) throw CC.galat('VALIDATION', 'Impor ini sudah dibatalkan pada ' + log.dibatalkanPada + '.');
  var j; try { j = JSON.parse(CC.env.cadangan.baca(log.berkasJejak)); } catch (e) { throw CC.galat('VALIDATION', 'Jurnal impor tidak terbaca, sehingga impor ini tidak dapat dibatalkan otomatis. Pulihkan dari cadangan bila perlu.'); }
  if (!j || j.imporId !== log.imporId) throw CC.galat('VALIDATION', 'Jurnal impor tidak cocok dengan riwayat.');
  var hasil = {};
  return CC.env.lock(function () {
    var beda = [], sama = function (t, a, b, kolom) { var s = CC.SKEMA[t]; return (kolom || s.kolom).every(function (k) { return CC.teksStabil(CC.nilaiKolom(s, k, a[k])) === CC.teksStabil(CC.nilaiKolom(s, k, b[k])); }); };
    j.insert.forEach(function (x) { var pk = CC.SKEMA[x.t].pk, kini = CC.ambil(x.t, x.row[pk]); if (kini && !sama(x.t, kini, x.row)) beda.push(x.t + ' ' + x.row[pk]); });
    j.update.forEach(function (u) { var kini = CC.ambil(u.t, u.id); if (!kini || !sama(u.t, kini, u.baru)) beda.push(u.t + ' ' + u.id); });
    j.remove.forEach(function (x) { var pk = CC.SKEMA[x.t].pk; if (CC.env.db.get(x.t, x.row[pk])) beda.push(x.t + ' ' + x.row[pk] + ' (sudah dibuat lagi)'); });
    if (beda.length) throw CC.galat('VALIDATION', 'Impor tidak dibatalkan karena ' + beda.length + ' baris hasil impor sudah diubah sesudahnya: ' + beda.slice(0, 8).join(', ') + (beda.length > 8 ? ', …' : '') + '. Ubah manual atau pulihkan dari cadangan.');
    j.insert.slice().reverse().forEach(function (x) { CC.hapusBaris(x.t, x.row[CC.SKEMA[x.t].pk], hasil); });
    j.update.forEach(function (u) { CC.env.db.update(u.t, u.id, u.lama); var hb = hasil.ubah = hasil.ubah || {}; (hb[u.t] = hb[u.t] || []).push(CC.ambil(u.t, u.id)); });
    j.remove.forEach(function (x) { CC.env.db.insert(x.t, [x.row]); var hb = hasil.ubah = hasil.ubah || {}; (hb[x.t] = hb[x.t] || []).push(CC.ambil(x.t, x.row[CC.SKEMA[x.t].pk])); });
    CC.env.db.update('import_log', log.imporId, { dibatalkanPada: CC.u.stempel(), dibatalkanOleh: ctx.me.personId });
    hasil.info = 'Impor ' + log.imporId + ' dibatalkan: ' + j.insert.length + ' baris baru dihapus, ' + j.update.length + ' baris dikembalikan, ' + j.remove.length + ' baris dipulihkan.';
    return hasil;
  });
} });

/* ---------------------------------------------------------------- EKSPOR STANDAR (paket pertukaran)
 * Disaring di server menurut peran. Bawaan TANPA data pribadi: nama/NIM dan hasil per mahasiswa,
 * kunci jawaban, telepon, surel. Hanya Principal yang dapat menyertakannya, dengan pilihan eksplisit. */
aksi('ekspor.paket', { roles: SEMUA, fn: function (ctx, p) {
  var pr = ctx.me.peran === 'principal', pribadi = !!p.pribadi, kunciJ = !!p.kunciJawaban, catatan = [];
  if ((pribadi || kunciJ) && !pr) throw CC.galat('FORBIDDEN', 'Data pribadi dan kunci jawaban hanya dapat diekspor Principal.');
  var d = {}; CC.KOLEKSI_DATA.forEach(function (t) { d[t] = CC.semua(t); }); d = CC.saringSnapshot(ctx.me, d);
  var pilih = CC.u.arr(p.koleksi).filter(function (t) { return CC.KOLEKSI_DATA.indexOf(t) > -1; }); if (!pilih.length) pilih = CC.KOLEKSI_DATA.slice();
  var proyek = p.projectId || '', k = {};
  pilih.forEach(function (t) {
    var rows = (d[t] || []).slice();
    if (proyek) {
      if (t === 'projects') rows = rows.filter(function (r) { return r.projectId === proyek; });
      else if (CC.SKEMA[t].kolom.indexOf('projectId') > -1) rows = rows.filter(function (r) { return r.projectId === proyek; });
      else if (t === 'documents') rows = rows.filter(function (r) { return r.pemilikJenis === 'projects' && r.pemilikId === proyek; });
      else if (t === 'papers') { var pp = {}; (d.project_papers || []).forEach(function (x) { if (x.projectId === proyek) pp[x.paperId] = 1; }); rows = rows.filter(function (r) { return pp[r.paperId]; }); }
      else rows = [];
    }
    if (t === 'assessment_results' && !pribadi) { if (rows.length) catatan.push('assessment_results (' + rows.length + ' baris nilai per mahasiswa) tidak disertakan.'); rows = []; }
    if (!pribadi && CC.KOLOM_PRIBADI[t]) rows = rows.map(function (r) { var o = Object.assign({}, r); CC.KOLOM_PRIBADI[t].forEach(function (c) { o[c] = CC.nilaiKolom(CC.SKEMA[t], c, ''); }); return o; });
    if (t === 'people' && !pribadi) rows = rows.map(function (r) { return Object.assign({}, r, { username: '' }); });
    if (t === 'assessments' && !kunciJ) rows = rows.map(function (r) { return Object.assign({}, r, { butir: CC.u.arr(r.butir).map(function (b) { var o = Object.assign({}, b); delete o.kunci; return o; }) }); });
    k[t] = rows;
  });
  if (!pribadi) catatan.push('Tanpa data pribadi: nama lengkap, surel, telepon, nama pengguna, NIM, dan nilai per mahasiswa dikosongkan atau tidak disertakan.');
  if (!kunciJ && pilih.indexOf('assessments') > -1) catatan.push('Kunci jawaban asesmen tidak disertakan.');
  if (pribadi) catatan.push('PERHATIAN: paket ini memuat data pribadi. Jangan unggah ke layanan AI publik.');
  return { app: 'KELINDAN', format: 'pertukaran', versiFormat: CC.FORMAT_PAKET, versiSkema: CC.VERSI_SKEMA, modul: p.modul || 'umum', templat: p.templat || 'umum', sumber: 'KELINDAN', dibuat: CC.u.stempel(), oleh: ctx.me.personId, lingkup: proyek ? { projectId: proyek } : {}, koleksi: k, catatan: catatan };
} });

/* ---------------------------------------------------------------- GERBANG MIGRASI (PRD 5.5)
 * Tiga syarat sebelum migrasi modul: cadangan penuh ada, uji pulih (dry-run) cadangan itu lulus,
 * dan pemeriksaan integritas tanpa galat. */
aksi('sistem.gerbang', { roles: P, fn: function () {
  var cad = CC.env.cadangan ? CC.env.cadangan.daftar() : [], log = CC.env.db.all('LogAudit');
  var uji = log.filter(function (r) { return r.aksi === 'sistem.cadangan.ujiPulih'; }).sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); })[0] || null;
  var it = CC.integritas();
  return { versiSkema: CC.VERSI_SKEMA, cadangan: cad[0] || null, ujiPulih: uji ? { waktu: uji.waktu, ringkasan: uji.ringkasan } : null, integritas: { galat: it.galat, peringatan: it.peringatan, diperiksa: it.diperiksa },
    lulus: !!(cad.length && uji && it.galat === 0) };
} });

/* ---------------------------------------------------------------- AUDIT TRAIL
 * Setiap aksi tulis dicatat SATU baris di LogAudit: siapa, kapan, aksi, dan baris apa yang berubah
 * (koleksi, ID, nama kolom). NILAI tidak disimpan: log tidak boleh membocorkan isi data atau sandi.
 * Pencatatan terjadi di dalam kunci yang sama dengan perubahan, jadi log dan data selalu sejalan. */
/* change_history (v1.4.0): untuk setiap perubahan isi, simpan nilai lama dan nilai baru per kolom.
 * Kolom data pribadi (nama dan NIM mahasiswa, telepon, surel, jawaban dan skor per mahasiswa) tidak
 * disimpan nilainya; yang tercatat hanya bahwa kolom itu berubah. Koleksi sistem tidak dicatat. */
CC.KOLOM_PRIBADI = { people: ['namaLengkap', 'email', 'hp'], assessment_results: ['nim', 'nama', 'jawaban', 'skor', 'total', 'maks', 'persen', 'catatan'], assessments: ['identitas'] };
CC.SAMAR = '[data pribadi]';
CC.pribadi = function (t, k) { return (CC.KOLOM_PRIBADI[t] || []).indexOf(k) > -1; };
CC.potong = function (v, n) { v = CC.teksNilai(v); return v.length > n ? v.slice(0, n) + '…' : v; };
CC._urutRiwayat = 0;
CC.idRiwayat = function () { CC._urutRiwayat = (CC._urutRiwayat + 1) % 1296; return 'RWY' + Date.now().toString(36).toUpperCase() + ('0' + CC._urutRiwayat.toString(36).toUpperCase()).slice(-2) + Math.floor(Math.random() * 1296).toString(36).toUpperCase(); };
CC.denganAudit = function (me, aksiNama, fn) {
  var dbA = CC.env.db, lockA = CC.env.lock, ops = [], riwayat = [], kini = function () { return CC.u.stempel(); };
  var sistem = function (t) { return !CC.SKEMA[t] || CC.SKEMA[t].sistem; };
  var catat = function (t, id, op, kolom) { if (sistem(t)) return; ops.push(t + ' ' + id + ' ' + op + (kolom && kolom.length ? ' [' + kolom.join(', ') + ']' : '')); };
  var rw = function (t, id, aksiR, kolom, lama, baru) { if (sistem(t)) return; riwayat.push({ riwayatId: CC.idRiwayat(), waktu: kini(), personId: me ? me.personId : '', aksiApp: aksiNama, koleksi: t, recordId: id, aksi: aksiR, kolom: kolom || '', nilaiLama: lama === undefined ? '' : lama, nilaiBaru: baru === undefined ? '' : baru }); };
  var nilaiAman = function (t, k, v) { return CC.pribadi(t, k) ? (CC.teksNilai(v) === '' ? '' : CC.SAMAR) : CC.potong(v, 1000); };
  var dbW = {
    all: function (t) { return dbA.all(t); }, get: function (t, id) { return dbA.get(t, id); },
    insert: function (t, rows) { var pk = (CC.SKEMA[t] || {}).pk; rows.forEach(function (r) { catat(t, r[pk], 'tambah'); rw(t, r[pk], 'tambah'); }); return dbA.insert(t, rows); },
    update: function (t, id, patch) {
      var lama = dbA.get(t, id) || {}, ubah = Object.keys(patch).filter(function (k) { return k !== 'diperbarui' && String(lama[k] === undefined ? '' : (typeof lama[k] === 'object' ? JSON.stringify(lama[k]) : lama[k])) !== String(typeof patch[k] === 'object' ? JSON.stringify(patch[k]) : patch[k]); });
      if (ubah.length) { catat(t, id, 'ubah', ubah); ubah.forEach(function (k) { rw(t, id, 'ubah', k, nilaiAman(t, k, lama[k]), nilaiAman(t, k, patch[k])); }); }
      return dbA.update(t, id, patch);
    },
    remove: function (t, id) {
      var lama = dbA.get(t, id);
      if (lama) { var o = {}; ((CC.SKEMA[t] || {}).kolom || []).forEach(function (k) { o[k] = CC.pribadi(t, k) ? (CC.teksNilai(lama[k]) === '' ? '' : CC.SAMAR) : lama[k]; }); rw(t, id, 'hapus', '', CC.potong(o, 2000), ''); }
      catat(t, id, 'hapus'); return dbA.remove(t, id);
    }
  };
  var tulisLog = function () {
    if (riwayat.length) { dbA.insert('change_history', riwayat); riwayat = []; }
    if (!ops.length) return;
    var teks = ops.slice(0, 40).join('; ') + (ops.length > 40 ? '; … +' + (ops.length - 40) + ' perubahan lain' : '');
    dbA.insert('LogAudit', [{ logId: 'LOG' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(), waktu: CC.u.stempel(), personId: me ? me.personId : '', nama: me ? me.nama : '', aksi: aksiNama, ringkasan: teks.slice(0, 4000), jumlah: ops.length }]);
    ops = [];
  };
  CC.env.db = dbW;
  CC.env.lock = function (f) { return lockA(function () { var r = f(); tulisLog(); return r; }); };
  try { return fn(); } finally { CC.env.db = dbA; CC.env.lock = lockA; }
};
aksi('riwayat.daftar', { roles: P, fn: function (ctx, p) {
  var id = String(p.recordId || '').trim(), kol = p.koleksi || '', dari = p.dari || '', sampai = p.sampai || '';
  var rows = CC.env.db.all('change_history').filter(function (r) {
    var tg = String(r.waktu).slice(0, 10);
    return (!id || r.recordId === id) && (!kol || r.koleksi === kol) && (!dari || tg >= dari) && (!sampai || tg <= sampai);
  });
  rows.sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
  return { total: rows.length, baris: rows.slice(0, Math.min(+p.maks || 300, 2000)).map(function (r) { return CC.rapikan('change_history', r); }) };
} });
aksi('sistem.audit', { roles: P, fn: function (ctx, p) {
  var dari = p.dari || '', sampai = p.sampai || '', orang = p.personId || '', q = String(p.cari || '').toLowerCase();
  var rows = CC.env.db.all('LogAudit').filter(function (r) {
    var tg = String(r.waktu).slice(0, 10);
    return (!dari || tg >= dari) && (!sampai || tg <= sampai) && (!orang || r.personId === orang) && (!q || (r.aksi + ' ' + r.ringkasan).toLowerCase().indexOf(q) > -1);
  });
  rows.sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
  return { total: rows.length, baris: rows.slice(0, Math.min(+p.maks || 500, 2000)) };
} });

/* ---------------------------------------------------------------- INTEGRITAS RELASI
 * Memeriksa kunci ganda/kosong dan setiap rujukan ID antar-koleksi. Hanya membaca, tidak memperbaiki:
 * perbaikan diputuskan manusia. */
CC.RELASI = [
  ['milestones', 'projectId', 'projects', 1], ['tasks', 'projectId', 'projects', 1], ['tasks', 'milestoneId', 'milestones'], ['tasks', 'assigneeId', 'people'],
  ['tasks', 'dependsOn', 'tasks', 0, 1], ['journal', 'projectId', 'projects', 1], ['checkpoints', 'projectId', 'projects', 1],
  ['project_papers', 'projectId', 'projects', 1], ['project_papers', 'paperId', 'papers', 1], ['concepts', 'projectIds', 'projects', 0, 1],
  ['concept_items', 'conceptId', 'concepts', 1], ['learning', 'conceptId', 'concepts', 1], ['offerings', 'courseId', 'courses', 1], ['offerings', 'projectId', 'projects'],
  ['submissions', 'taskId', 'tasks', 1], ['submissions', 'personId', 'people', 1], ['project_meta', 'projectId', 'projects', 1],
  ['assessments', 'offeringId', 'offerings', 1], ['assessment_results', 'asesmenId', 'assessments', 1], ['assessment_results', 'offeringId', 'offerings', 1]
];
CC.integritas = function () {
  var data = {}, idx = {}, masalah = [], diperiksa = 0;
  CC.KOLEKSI_DATA.forEach(function (t) { data[t] = CC.semua(t); var pk = CC.SKEMA[t].pk, m = idx[t] = {};
    data[t].forEach(function (r) { diperiksa++; var id = r[pk];
      if (!id) masalah.push({ tingkat: 'galat', koleksi: t, id: '', kolom: pk, nilai: '', pesan: 'Baris tanpa ID' });
      else if (m[id]) masalah.push({ tingkat: 'galat', koleksi: t, id: id, kolom: pk, nilai: id, pesan: 'ID ganda' });
      m[id] = 1; }); });
  CC.RELASI.forEach(function (rl) {
    var t = rl[0], k = rl[1], ke = rl[2], wajib = rl[3], daftar = rl[4], pk = CC.SKEMA[t].pk;
    data[t].forEach(function (r) {
      var nilai = daftar ? CC.u.arr(r[k]) : [r[k]];
      if (wajib && !daftar && !r[k]) { masalah.push({ tingkat: 'galat', koleksi: t, id: r[pk], kolom: k, nilai: '', pesan: 'Rujukan wajib kosong' }); return; }
      nilai.forEach(function (v) { if (v && !idx[ke][v]) masalah.push({ tingkat: 'galat', koleksi: t, id: r[pk], kolom: k, nilai: v, pesan: 'Merujuk ' + ke + ' yang tidak ada' }); });
    });
  });
  data.documents.forEach(function (d) { if (d.pemilikJenis && idx[d.pemilikJenis] && d.pemilikId && !idx[d.pemilikJenis][d.pemilikId]) masalah.push({ tingkat: 'galat', koleksi: 'documents', id: d.docId, kolom: 'pemilikId', nilai: d.pemilikId, pesan: 'Merujuk ' + d.pemilikJenis + ' yang tidak ada' }); });
  data.people.forEach(function (o) { CC.u.arr(o.cakupan).forEach(function (c) { if (!(idx.projects[c] || idx.offerings[c])) masalah.push({ tingkat: 'peringatan', koleksi: 'people', id: o.personId, kolom: 'cakupan', nilai: c, pesan: 'Cakupan merujuk proyek/offering yang tidak ada' }); }); });
  data.papers.forEach(function (x) { if (x.verification === 'terverifikasi' && (!x.verifiedAt || !x.verifiedSource || x.verifiedSource === CC.KOSONG)) masalah.push({ tingkat: 'peringatan', koleksi: 'papers', id: x.paperId, kolom: 'verifiedSource', nilai: x.verifiedSource, pesan: 'Terverifikasi tanpa tanggal atau sumber verifikasi' }); });
  var n = { galat: 0, peringatan: 0 }; masalah.forEach(function (m) { n[m.tingkat]++; });
  return { diperiksa: diperiksa, galat: n.galat, peringatan: n.peringatan, masalah: masalah.slice(0, 1000) };
};
aksi('sistem.integritas', { roles: P, fn: function () { return CC.integritas(); } });

/* ---------------------------------------------------------------- CADANGAN & PEMULIHAN
 * Cadangan = satu berkas JSON portabel berisi seluruh koleksi data + settings (bukan sandi: hash sandi
 * dan token tetap di Script Properties). Penyimpanan lewat CC.env.cadangan (Drive di server,
 * localStorage di demo). Pemulihan: pindai dulu (dry-run), lalu terapkan; sebelum menimpa, keadaan
 * saat ini otomatis dicadangkan sehingga pemulihan pun dapat dibatalkan. */
CC.KOLEKSI_CADANGAN = CC.KOLEKSI_DATA.concat(['settings']);
CC.isiCadangan = function (me, jenis) {
  var k = {}, n = 0; CC.KOLEKSI_CADANGAN.forEach(function (t) { k[t] = CC.env.db.all(t).filter(function (r) { return !r.__kosong; }).map(function (r) { var o = {}; CC.SKEMA[t].kolom.forEach(function (c) { o[c] = r[c] === undefined ? '' : r[c]; }); return o; }); n += k[t].length; });
  return { app: 'KELINDAN', jenis: 'cadangan', versiSkema: CC.VERSI_SKEMA, dibuat: CC.u.stempel(), oleh: me ? me.personId : 'pemicu', label: jenis || 'manual', baris: n, koleksi: k };
};
CC.cadangkan = function (me, jenis) {
  if (!CC.env.cadangan) throw CC.galat('VALIDATION', 'Penyimpanan cadangan tidak tersedia.');
  var isi = CC.isiCadangan(me, jenis), nama = 'kelindan-cadangan-' + isi.dibuat.replace(/[^\dT]/g, '').replace('T', '-').slice(0, 13) + '-' + (jenis || 'manual') + '.json';
  var f = CC.env.cadangan.simpan(nama, JSON.stringify(isi));
  return { id: f.id, nama: nama, baris: isi.baris, ukuran: f.ukuran, dibuat: isi.dibuat };
};
aksi('sistem.cadangan.daftar', { roles: P, fn: function () { return { berkas: CC.env.cadangan ? CC.env.cadangan.daftar() : [] }; } });
aksi('sistem.cadangan.buat', { roles: P, tulis: true, tanpaAudit: true, fn: function (ctx) { var r = CC.cadangkan(ctx.me, 'manual'); CC.catatSistem(ctx.me, 'sistem.cadangan.buat', 'Cadangan dibuat: ' + r.nama + ' (' + r.baris + ' baris)'); return r; } });
CC.catatSistem = function (me, aksiNama, teks) { CC.env.lock(function () { CC.env.db.insert('LogAudit', [{ logId: 'LOG' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(), waktu: CC.u.stempel(), personId: me ? me.personId : '', nama: me ? me.nama : 'sistem', aksi: aksiNama, ringkasan: teks, jumlah: 0 }]); }); };
aksi('sistem.cadangan.pulihkan', { roles: P, tulis: true, tanpaAudit: true, fn: function (ctx, p) {
  if (!p.id) throw CC.galat('VALIDATION', 'Pilih berkas cadangan.');
  var isi; try { isi = JSON.parse(CC.env.cadangan.baca(p.id)); } catch (e) { throw CC.galat('VALIDATION', 'Berkas cadangan tidak terbaca atau rusak.'); }
  if (!isi || isi.jenis !== 'cadangan' || !isi.koleksi) throw CC.galat('VALIDATION', 'Berkas ini bukan cadangan KELINDAN.');
  if (Number(isi.versiSkema) > CC.VERSI_SKEMA) throw CC.galat('VALIDATION', 'Cadangan berasal dari versi skema yang lebih baru (' + isi.versiSkema + '). Perbarui aplikasi dulu.');
  var lap = {}, tot = { tambah: 0, ubah: 0, hapus: 0, sama: 0 };
  CC.KOLEKSI_CADANGAN.forEach(function (t) {
    var s = CC.SKEMA[t], baru = {}, sekarang = {}, r = lap[t] = { tambah: 0, ubah: 0, hapus: 0, sama: 0 };
    (isi.koleksi[t] || []).forEach(function (x) { if (x[s.pk]) baru[x[s.pk]] = x; });
    CC.env.db.all(t).forEach(function (x) { if (!x.__kosong && x[s.pk]) sekarang[x[s.pk]] = x; });
    Object.keys(sekarang).forEach(function (id) { if (!baru[id]) r.hapus++; });
    Object.keys(baru).forEach(function (id) {
      if (!sekarang[id]) { r.tambah++; return; }
      var beda = s.kolom.some(function (c) { var a = baru[id][c], b = sekarang[id][c]; return String(a === undefined || a === null ? '' : (typeof a === 'object' ? JSON.stringify(a) : a)) !== String(b === undefined || b === null ? '' : (typeof b === 'object' ? JSON.stringify(b) : b)); });
      if (beda) r.ubah++; else r.sama++;
    });
    Object.keys(r).forEach(function (k) { tot[k] += r[k]; });
  });
  var hasil = { dryRun: !!p.dryRun, sumber: { dibuat: isi.dibuat, label: isi.label, baris: isi.baris }, laporan: lap, total: tot };
  if (p.dryRun) { CC.catatSistem(ctx.me, 'sistem.cadangan.ujiPulih', 'Uji pulih (dry-run) lulus: cadangan ' + isi.dibuat + ' (' + isi.label + ', ' + isi.baris + ' baris) terbaca utuh.'); return hasil; }
  hasil.cadanganPengaman = CC.cadangkan(ctx.me, 'sebelum-pulih');      // titik balik bila pemulihan keliru
  CC.env.lock(function () {
    CC.KOLEKSI_CADANGAN.forEach(function (t) {
      var s = CC.SKEMA[t], baru = {}; (isi.koleksi[t] || []).forEach(function (x) { if (x[s.pk]) baru[x[s.pk]] = x; });
      if (t === 'people') {   // jangan mengunci diri sendiri: akun yang memulihkan tetap ada, aktif, dan principal
        var aku = baru[ctx.me.personId] || CC.env.db.get(t, ctx.me.personId); baru[ctx.me.personId] = Object.assign({}, aku, { peran: 'principal', aktif: 'TRUE' });
      }
      CC.env.db.all(t).slice().forEach(function (x) { if (!x.__kosong && x[s.pk] && !baru[x[s.pk]]) CC.env.db.remove(t, x[s.pk]); });
      Object.keys(baru).forEach(function (id) { var row = {}; s.kolom.forEach(function (c) { row[c] = baru[id][c] === undefined ? '' : baru[id][c]; });
        if (CC.env.db.get(t, id)) CC.env.db.update(t, id, row); else CC.env.db.insert(t, [row]); });
    });
    CC.env.db.insert('LogAudit', [{ logId: 'LOG' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(), waktu: CC.u.stempel(), personId: ctx.me.personId, nama: ctx.me.nama, aksi: 'sistem.cadangan.pulihkan', ringkasan: 'Dipulihkan dari cadangan ' + isi.dibuat + ' (' + isi.label + '): +' + tot.tambah + ' ~' + tot.ubah + ' -' + tot.hapus + '. Cadangan pengaman: ' + hasil.cadanganPengaman.nama, jumlah: tot.tambah + tot.ubah + tot.hapus }]);
  });
  hasil.muatUlang = true;
  return hasil;
} });

/* ---------------------------------------------------------------- NOTIFIKASI (antrean, non-blocking) */
CC.NOTIF_EVENTS = {
  TUGAS_BARU: { label: 'Tugas baru ditugaskan', wa: true, email: true, subjek: 'Tugas baru: {tugas}', pesan: 'Halo {nama},\nAda tugas baru untuk Anda: *{tugas}*.\nTenggat: {tenggat}.\nBuka: {link}\n— {institusi}' },
  SUBMISSION_MASUK: { label: 'Asisten mengumpulkan hasil', wa: true, email: false, subjek: 'Submission dari {asisten}', pesan: 'Halo {nama},\n{asisten} mengumpulkan hasil tugas *{tugas}*. Silakan review di Team Workspace.\n{link}' },
  REVIEW_SELESAI: { label: 'Hasil review dikirim ke asisten', wa: true, email: true, subjek: 'Review tugas {tugas}: {status}', pesan: 'Halo {nama},\nTugas *{tugas}* sudah direview: *{status}*.\nCatatan: {umpanBalik}\n{link}' },
  TENGGAT_DEKAT: { label: 'Pengingat tenggat (≤ 2 hari)', wa: true, email: false, subjek: 'Pengingat tenggat', pesan: 'Halo {nama},\nPengingat: tugas *{tugas}* jatuh tempo {tenggat}.\n{link}' },
  DIGEST_MINGGUAN: { label: 'Ringkasan mingguan ke Principal', wa: false, email: true, subjek: 'Ringkasan mingguan KELINDAN', pesan: '{isi}' },
  UJI: { label: 'Pesan uji', wa: true, email: true, subjek: 'Uji notifikasi KELINDAN', pesan: 'Halo {nama}, ini pesan uji dari KELINDAN ({waktu}).' }
};
CC.isiTemplate = function (s, v) { return String(s || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== '' ? v[k] : m; }); };
CC.hp62 = function (hp) { hp = String(hp || '').replace(/[^\d]/g, ''); if (/^0/.test(hp)) hp = '62' + hp.slice(1); else if (/^8/.test(hp)) hp = '62' + hp; return hp; };
CC.notif = function (event, personId, vars, refId, paksa) {
  var m = CC.NOTIF_EVENTS[event]; if (!m) return 0;
  var set = {}; CC.semua('settings').forEach(function (x) { set[x.kunci] = x.nilai; });
  var waOn = set.NOTIF_WA_AKTIF === 'on', emOn = set.NOTIF_EMAIL_AKTIF === 'on';
  var mx = CC.u.obj(set.NOTIF_MATRIKS) || {}, ev = mx[event] || { wa: m.wa, email: m.email };
  var o = CC.ambil('people', personId); if (!o) return 0;
  var v = Object.assign({ nama: o.nama || 'Bapak/Ibu', institusi: set.INSTITUSI || 'KELINDAN', link: set.APP_URL || '' }, vars || {});
  var rows = [], kini = CC.u.stempel();
  if ((waOn || paksa) && ev.wa && o.hp) rows.push({ Kanal: 'WA', Tujuan: CC.hp62(o.hp), NamaPenerima: o.nama, Subjek: '', Pesan: CC.isiTemplate(m.pesan, v), Event: event, RefID: refId || '', Status: 'Antri', Percobaan: 0, Respon: '', DibuatPada: kini, DikirimPada: '' });
  if ((emOn || paksa) && ev.email && o.email) rows.push({ Kanal: 'EMAIL', Tujuan: o.email, NamaPenerima: o.nama, Subjek: CC.isiTemplate(m.subjek, v), Pesan: CC.isiTemplate(m.pesan, v), Event: event, RefID: refId || '', Status: 'Antri', Percobaan: 0, Respon: '', DibuatPada: kini, DikirimPada: '' });
  rows.forEach(function (r) { r.AntrianID = CC.idBaru('AntrianNotif'); CC.env.db.insert('AntrianNotif', [r]); });
  if (rows.length && CC.env.antreanBaru) CC.env.antreanBaru(rows.length);
  return rows.length;
};

/* ---------------------------------------------------------------- PINTU MASUK */
CC.handle = function (req) {
  var a = CC.A[req.action];
  if (!a) return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi "' + req.action + '" tidak dikenal.' } };
  try {
    var me = null;
    if (!a.publik) {
      var sesi = CC.env.auth.verifikasi(req.token);
      if (!sesi) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk lagi.' } };
      var orang = CC.ambil('people', sesi.personId);
      if (!orang || !CC.u.bool(orang.aktif)) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Akun tidak aktif.' } };
      me = orang;
      if (a.roles !== '*' && a.roles.indexOf(me.peran) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Peran Anda tidak memiliki akses ke aksi ini.' } };
    }
    var data = a.tulis && !a.tanpaAudit ? CC.denganAudit(me, req.action, function () { return a.fn({ me: me }, req.payload || {}); }) : a.fn({ me: me }, req.payload || {});
    if (a.tulis && data && typeof data === 'object') data._versi = CC.env.versiData();   // klien tidak perlu memuat ulang snapshot
    return { ok: true, data: data };
  } catch (e) {
    if (!e.code) { try { console.error(req.action + ': ' + (e.stack || e.message)); } catch (x) { } }
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan server: ' + e.message, fields: e.fields || null } };
  }
};
CC.aksiBaca = function () { return Object.keys(CC.A).filter(function (k) { return !CC.A[k].tulis; }); };
