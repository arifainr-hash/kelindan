/* ============================================================================
 * KELINDAN · logika.js  (Logika.gs di backend: isi IDENTIK)
 * Logika bisnis murni: skema koleksi, aturan PRD, RBAC, dan registry aksi.
 * Tidak menyentuh SpreadsheetApp/DOM. Semua I/O lewat CC.env (adaptor):
 *   server  → Kode.gs (Google Sheets)   ·   peramban → demo.js (memori lokal)
 * ==========================================================================*/
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.VERSI_SKEMA = 10;   // v1.4.0: + import_log, change_history · v1.5.0: + domains, kolom belajar · v1.6.0: Projects & Team · v1.7.0: Research Library · v1.9.0: Teaching Ops, Development & Events · v1.11.0: Today & Planner, External AI Workflow

/* ---------------------------------------------------------------- SKEMA
 * Satu koleksi = satu sheet (PRD Tabel 5). pk = kunci primer.
 * json  = kolom berisi larik/objek (disimpan sebagai teks JSON di sel).
 * angka = kolom numerik. prefix = awalan ID baru.                          */
CC.SKEMA = {
  projects: { pk: 'projectId', prefix: 'PRJ', label: 'Proyek', json: ['modulAktif'],
    kolom: ['projectId', 'jenis', 'nama', 'singkatan', 'status', 'prioritas', 'tahap', 'tenggat', 'modulAktif', 'hambatan', 'folderDrive', 'mitra', 'tujuan', 'arsip', 'dibuat', 'diperbarui',
      'pjId', 'statusKerja', 'output', 'risiko', 'dibuatOleh', 'dihapusPada', 'dihapusOleh', 'grupHapus'] },
  milestones: { pk: 'milestoneId', prefix: 'MS', label: 'Milestone', angka: ['urutan'],
    kolom: ['milestoneId', 'projectId', 'nama', 'target', 'urutan', 'diperbarui', 'dihapusPada', 'dihapusOleh', 'grupHapus'] },
  tasks: { pk: 'taskId', prefix: 'TSK', label: 'Tugas', json: ['dependsOn', 'langkah'], angka: ['estimasiMenit'],
    kolom: ['taskId', 'projectId', 'milestoneId', 'nama', 'status', 'assigneeId', 'menungguPihak', 'dependsOn', 'tenggat', 'selesaiPada', 'catatan', 'dibuat', 'diperbarui',
      'prioritas', 'estimasiMenit', 'dibuatOleh', 'dihapusPada', 'dihapusOleh', 'grupHapus', 'jenisKerja', 'langkah'] },
  task_assignments: { pk: 'assignmentId', prefix: 'TAS', label: 'Penugasan tugas',
    kolom: ['assignmentId', 'taskId', 'personId', 'peran', 'dibuat'] },
  memberships: { pk: 'memberId', prefix: 'MBR', label: 'Keanggotaan tim',
    kolom: ['memberId', 'personId', 'targetJenis', 'targetId', 'peranTim', 'dibuat', 'dibuatOleh'] },
  journal: { pk: 'entryId', prefix: 'JRN', label: 'Journal',
    kolom: ['entryId', 'projectId', 'jenis', 'tanggal', 'isi', 'alasan', 'alternatif', 'status', 'sumber', 'penulisId', 'dibuat', 'dihapusPada', 'dihapusOleh', 'grupHapus'] },
  checkpoints: { pk: 'checkpointId', prefix: 'CKP', label: 'Checkpoint',
    kolom: ['checkpointId', 'projectId', 'tanggal', 'posisi', 'lanjutkan', 'belumTerjawab', 'berkasDibuka', 'pemahaman', 'dibuat', 'dihapusPada', 'dihapusOleh', 'grupHapus'] },
  papers: { pk: 'paperId', prefix: 'PPR', label: 'Paper', json: ['tags', 'figures', 'kataKunci'],
    kolom: ['paperId', 'doi', 'url', 'citation', 'authors', 'year', 'title', 'venue', 'volume', 'issue', 'pages', 'problem', 'method', 'theory', 'findings', 'gap', 'context', 'scope', 'limitations', 'tags', 'summary', 'figures', 'readStatus', 'verification', 'verifiedAt', 'verifiedSource', 'arsip', 'dibuat', 'diperbarui',
      'statusBaca', 'jenisStudi', 'kataKunci', 'subtopik', 'peringkat', 'abstrak', 'dikutip', 'kodeRiset', 'kategoriMetode', 'variabel', 'tagTeori', 'tagMasalah', 'tagTemuan', 'tagGap', 'ide', 'catatan', 'asal', 'dibuatOleh'] },
  topics: { pk: 'topicId', prefix: 'TPK', label: 'Topik riset', angka: ['urutan'],
    kolom: ['topicId', 'kode', 'nama', 'deskripsi', 'pertanyaanRiset', 'gap', 'domainId', 'urutan', 'arsip', 'dibuatOleh', 'dibuat', 'diperbarui'] },
  syntheses: { pk: 'sintesisId', prefix: 'SIN', label: 'Sintesis topik', json: ['dasar'], angka: ['versi'],
    kolom: ['sintesisId', 'topicId', 'versi', 'isi', 'dasar', 'catatanDasar', 'dibuatOleh', 'dibuat'] },
  research_ideas: { pk: 'ideId', prefix: 'IDE', label: 'Ide penelitian', json: ['paperIds'],
    kolom: ['ideId', 'topicId', 'judul', 'isi', 'status', 'paperIds', 'projectId', 'sumber', 'dibuatOleh', 'dibuat', 'diperbarui'] },
  relations: { pk: 'relId', prefix: 'REL', label: 'Hubungan',
    kolom: ['relId', 'dariJenis', 'dariId', 'keJenis', 'keId', 'jenis', 'alasan', 'peran', 'dibuatOleh', 'dibuat'] },
  project_papers: { pk: 'linkId', prefix: 'PP', label: 'Tautan paper', json: ['sotaScores'],
    kolom: ['linkId', 'projectId', 'paperId', 'role', 'rqLink', 'theme', 'priority', 'contributionToGap', 'differentiation', 'relatedConcept', 'sotaScores', 'inSota', 'diperbarui'] },
  domains: { pk: 'domainId', prefix: 'BDG', label: 'Bidang', angka: ['urutan'],
    kolom: ['domainId', 'kode', 'nama', 'tujuan', 'deskripsi', 'urutan', 'arsip', 'dibuat', 'diperbarui'] },
  concepts: { pk: 'conceptId', prefix: 'KON', label: 'Konsep', json: ['alias', 'projectIds', 'prasyarat', 'bukti', 'abaikan'], angka: ['penguasaan', 'estMenit', 'selfAssess', 'urutan'],
    kolom: ['conceptId', 'namaBaku', 'alias', 'jenis', 'bidang', 'penjelasan', 'kritik', 'relevansi', 'rujukan', 'penguasaan', 'projectIds', 'diperbarui',
      'domainId', 'jenisMateri', 'level', 'prasyarat', 'estMenit', 'status', 'selfAssess', 'bukti', 'abaikan', 'urutan', 'perluBukti'] },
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
    kolom: ['asesmenId', 'offeringId', 'planId', 'judul', 'jenis', 'tanggal', 'pertemuan', 'sumber', 'ambang', 'butir', 'identitas', 'n', 'catatan', 'dibuat', 'diperbarui'] },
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
  rps_plan: { pk: 'planId', prefix: 'RPS', label: 'Rencana RPS per minggu', angka: ['versiRps', 'minggu'],
    kolom: ['planId', 'offeringId', 'versiRps', 'minggu', 'tanggalRencana', 'materiRencana', 'subCpmk', 'metode', 'catatanVersi', 'dibuat', 'dibuatOleh'] },
  meeting_actual: { pk: 'actualId', prefix: 'AKT', label: 'Pertemuan aktual', angka: ['minggu'],
    kolom: ['actualId', 'offeringId', 'planId', 'minggu', 'tanggal', 'materiAktual', 'status', 'aktivitas', 'pre', 'post', 'perubahan', 'alasan', 'tindakLanjut', 'catatan', 'asal', 'diisiOleh', 'dibuat', 'diperbarui'] },
  materials: { pk: 'materialId', prefix: 'MAT', label: 'Materi pertemuan', angka: ['minggu', 'versi'],
    kolom: ['materialId', 'offeringId', 'planId', 'actualId', 'minggu', 'peran', 'nama', 'tautan', 'versi', 'akses', 'ket', 'dibuat', 'dibuatOleh'] },
  adaptation_log: { pk: 'logId', prefix: 'ADP', label: 'Teaching Adaptation Log', angka: ['minggu'],
    kolom: ['logId', 'offeringId', 'planId', 'actualId', 'minggu', 'tanggal', 'materiRencana', 'materiAktual', 'penyesuaian', 'alasan', 'bukti', 'dampak', 'tindakLanjut', 'otomatis', 'dibuat', 'dibuatOleh', 'diperbarui'] },
  events: { pk: 'eventId', prefix: 'EVT', label: 'Kegiatan pengembangan', json: ['kompetensi', 'dokumen', 'catatanBelajar'],
    kolom: ['eventId', 'judul', 'jenis', 'tanggal', 'mulai', 'selesai', 'penyelenggara', 'lokasi', 'tautan', 'deadlineDaftar', 'tema', 'status', 'alasanStatus', 'kompetensi', 'dokumen', 'catatanBelajar', 'sumber', 'sumberInbox', 'dibuat', 'dibuatOleh', 'diperbarui'] },
  agenda: { pk: 'agendaId', prefix: 'AGD', label: 'Agenda', bool: ['dikunci'],
    kolom: ['agendaId', 'pemilikId', 'tanggal', 'mulai', 'selesai', 'judul', 'kategori', 'sumberJenis', 'sumberId', 'sumberLangkah', 'jenis', 'status', 'asal', 'dikunci', 'sumberTeks', 'routineId', 'catatan', 'dibuat', 'diperbarui'] },
  routines: { pk: 'routineId', prefix: 'RTN', label: 'Kegiatan berulang', json: ['hari'],
    kolom: ['routineId', 'pemilikId', 'judul', 'kategori', 'hari', 'mulai', 'selesai', 'mulaiBerlaku', 'sampai', 'aktif', 'sumberTeks', 'dibuat', 'diperbarui'] },
  weekly_reviews: { pk: 'reviewId', prefix: 'WRV', label: 'Weekly Review', json: ['jawaban', 'ringkasan'],
    kolom: ['reviewId', 'pemilikId', 'mingguMulai', 'jawaban', 'ringkasan', 'dibuat', 'diperbarui'] },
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
CC.KOLEKSI_DATA = ['projects', 'milestones', 'tasks', 'task_assignments', 'memberships', 'journal', 'checkpoints', 'papers', 'project_papers', 'topics', 'syntheses', 'research_ideas', 'relations', 'rps_plan', 'meeting_actual', 'materials', 'adaptation_log', 'events', 'agenda', 'routines', 'weekly_reviews', 'domains', 'concepts', 'concept_items', 'learning', 'inbox', 'courses', 'offerings', 'assessments', 'assessment_results', 'people', 'documents', 'submissions', 'project_meta'];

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
CC.STATUS_BELAJAR = ['To Learn', 'Learning', 'Understood', 'Applied', 'Mastered'];   // PRD 2.3 Tabel statusBelajar
CC.JENIS_MATERI = ['Teori', 'Topik', 'Metode', 'Studi Kasus'];
CC.LEVEL = ['Basic', 'Intermediate', 'Advanced'];
CC.JENIS_BUKTI = ['Penjelasan', 'Kuis', 'Tugas', 'Journal', 'Proyek', 'Mengajar', 'Tulisan', 'Sertifikat'];
CC.KOSONG = '[.........]';
CC.PERAN = { principal: 'Principal', asisten: 'Asisten', kolaborator: 'Kolaborator' };
/* v1.6.0 Projects & Team (PRD 2.3 Bab 6) */
CC.STATUS_KERJA = ['Aktif', 'Ditahan', 'Selesai', 'Dibatalkan'];   // ditetapkan manusia; status kesehatan tetap dihitung
CC.PERAN_TIM = ['Kontributor', 'Peninjau'];                          // penanggung jawab dicatat di projects.pjId
CC.PERAN_TUGAS = ['Owner', 'Support', 'Reviewer'];
CC.PRIORITAS = ['Tinggi', 'Sedang', 'Rendah'];
CC.SAMPAH_KOLEKSI = ['projects', 'milestones', 'tasks', 'journal', 'checkpoints'];   // soft delete berkelompok
CC.RETENSI_SAMPAH = 30;   // hari; diputuskan pengguna 8 Desember 2026 (A2)
/* v1.7.0 Research Library (PRD 2.3 Bab 8) */
CC.STATUS_BACA = ['To Read', 'Reading', 'Extracted', 'Synthesized'];
CC.PERAN_PAPER = { P1: 'Foundational', P2: 'Core Study', P3: 'Supporting', P4: 'Emerging', P5: 'Background' };   // P2-P4: usulan, perlu konfirmasi (B3)
CC.JENIS_STUDI = ['Primary', 'Review', 'Supporting'];
CC.PERINGKAT = ['Q1', 'Q2', 'Q3', 'Q4', 'SINTA 1', 'SINTA 2', 'SINTA 3', 'SINTA 4', 'SINTA 5', 'SINTA 6', 'Prosiding terindeks', 'Buku', 'Laporan atau regulasi', 'Lainnya'];
CC.JENIS_HUBUNGAN = ['Sitasi', 'Kata kunci sama', 'Fondasi ke lanjutan', 'Metode sama', 'Variabel sama'];
CC.STATUS_IDE = ['Mentah', 'Dikembangkan', 'Jadi proposal', 'Ditinggalkan'];
CC.KOLOM_INTI_EKSTRAKSI = [['problem', 'masalah'], ['method', 'metode'], ['findings', 'temuan'], ['limitations', 'keterbatasan']];
/* v1.8.0 Teaching Ops (PRD 2.3 Bab 9) */
CC.STATUS_PERTEMUAN = ['Menunggu', 'Sesuai', 'Disesuaikan', 'Mundur'];   // Tabel statusPertemuan
CC.PERAN_MATERI = ['Rencana', 'Asesmen', 'Aktual'];                         // tiga dari empat bagian dokumentasi; bagian 3 = isian aktual
CC.AKSES_MATERI = ['Mahasiswa', 'Dosen'];                                   // Dosen = kunci jawaban dan sejenisnya, tidak dikirim ke Asdos
CC.PENYESUAIAN = ['Pengurangan', 'Pengulangan', 'Pengayaan', 'Penggeseran', 'Lainnya'];
/* v1.9.0 Development & Events (PRD 2.3 Bab 10) */
CC.JENIS_KEGIATAN = ['Seminar', 'Konferensi', 'Webinar', 'Workshop', 'Pelatihan', 'Pelatihan internal', 'Guest lecture', 'Sertifikasi', 'Short course', 'Kunjungan industri', 'Pertukaran akademik', 'International academic event', 'Lainnya'];
CC.STATUS_KEGIATAN = ['Menunggu keputusan', 'Terdaftar', 'Diikuti', 'Diarsipkan', 'Ditolak', 'Dibatalkan'];
CC.SLOT_DOKUMEN = ['Undangan dan poster', 'Rundown', 'Materi presentasi', 'Rekaman video', 'Sertifikat', 'Foto kegiatan'];
CC.CATATAN_BELAJAR = ['pokok', 'halBaru', 'referensi', 'ide', 'tindakLanjut'];
CC.TRANSISI_KEGIATAN = { 'Menunggu keputusan': ['Terdaftar', 'Ditolak'], 'Terdaftar': ['Diikuti', 'Dibatalkan', 'Menunggu keputusan'], 'Diikuti': ['Diarsipkan', 'Terdaftar'], 'Diarsipkan': ['Diikuti'], 'Ditolak': ['Menunggu keputusan'], 'Dibatalkan': ['Menunggu keputusan'] };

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
CC.KOLOM_OBJEK = { isi: 1, sotaScores: 1, identitas: 1, jawaban: 1, skor: 1, catatanBelajar: 1 };   // kolom JSON berbentuk objek (bukan daftar)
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
  if (p.statusKerja && p.statusKerja !== 'Aktif') return CC._st(p.statusKerja, { tAkhir: '', hari: null });   // Ditahan/Selesai/Dibatalkan: tidak dibaca sebagai terbengkalai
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
  if (t === 'concepts') { wajib('namaBaku', 'Nama baku'); var pg = Number(r.penguasaan || 0); if (isNaN(pg) || pg < 0 || pg > 5) g.penguasaan = 'Penguasaan 0 sampai 5.';
    if (r.status && CC.STATUS_BELAJAR.indexOf(r.status) < 0) g.status = 'Status belajar hanya: ' + CC.STATUS_BELAJAR.join(', ') + '.';
    if (r.level && CC.LEVEL.indexOf(r.level) < 0) g.level = 'Level hanya: ' + CC.LEVEL.join(', ') + '.';
    if (r.jenisMateri && CC.JENIS_MATERI.indexOf(r.jenisMateri) < 0) g.jenisMateri = 'Jenis materi hanya: ' + CC.JENIS_MATERI.join(', ') + '.';
    if (r.estMenit !== '' && r.estMenit !== undefined && r.estMenit !== null && (isNaN(Number(r.estMenit)) || Number(r.estMenit) < 0)) g.estMenit = 'Estimasi waktu dalam menit, tidak negatif.';
    if (r.selfAssess !== '' && r.selfAssess !== undefined && r.selfAssess !== null && [1, 2, 3, 4, 5].indexOf(Number(r.selfAssess)) < 0) g.selfAssess = 'Self-assessment 1 sampai 5.';
    if (r.conceptId && CC.u.arr(r.prasyarat).indexOf(r.conceptId) > -1) g.prasyarat = 'Konsep tidak boleh menjadi prasyarat dirinya sendiri.'; }
  if (t === 'domains') { wajib('nama', 'Nama bidang'); }
  if (t === 'projects' && r.statusKerja && CC.STATUS_KERJA.indexOf(r.statusKerja) < 0) g.statusKerja = 'Status kerja hanya: ' + CC.STATUS_KERJA.join(', ') + '.';
  if (t === 'tasks') { if (r.prioritas && CC.PRIORITAS.indexOf(r.prioritas) < 0) g.prioritas = 'Prioritas hanya: ' + CC.PRIORITAS.join(', ') + '.';
    if (r.estimasiMenit !== '' && r.estimasiMenit !== undefined && r.estimasiMenit !== null && (isNaN(Number(r.estimasiMenit)) || Number(r.estimasiMenit) < 0)) g.estimasiMenit = 'Estimasi dalam menit, tidak negatif.'; }
  if (t === 'memberships') { wajib('personId', 'Orang'); wajib('targetId', 'Tujuan');
    if (['proyek', 'offering', 'topik'].indexOf(r.targetJenis) < 0) g.targetJenis = 'Jenis keanggotaan tidak dikenal.';
    if (CC.PERAN_TIM.indexOf(r.peranTim) < 0) g.peranTim = 'Peran tim hanya: ' + CC.PERAN_TIM.join(', ') + '.'; }
  if (t === 'topics') { wajib('nama', 'Nama topik'); wajib('kode', 'Kode topik');
    if (r.kode && !/^[A-Za-z0-9_-]{1,32}$/.test(r.kode)) g.kode = 'Kode hanya huruf, angka, - atau _ (maks. 32).'; }
  if (t === 'research_ideas') { wajib('judul', 'Judul ide'); if (r.status && CC.STATUS_IDE.indexOf(r.status) < 0) g.status = 'Status ide hanya: ' + CC.STATUS_IDE.join(', ') + '.'; }
  if (t === 'papers') {
    if (r.statusBaca && CC.STATUS_BACA.indexOf(r.statusBaca) < 0) g.statusBaca = 'Status baca hanya: ' + CC.STATUS_BACA.join(', ') + '.';
    if (r.jenisStudi && CC.JENIS_STUDI.indexOf(r.jenisStudi) < 0) g.jenisStudi = 'Jenis studi hanya: ' + CC.JENIS_STUDI.join(', ') + '.';
    if (r.year !== '' && r.year !== undefined && r.year !== null && !/^\d{4}$/.test(String(r.year).trim())) g.year = 'Tahun empat angka (1900 sampai 2100).';
    else if (r.year && (Number(r.year) < 1900 || Number(r.year) > 2100)) g.year = 'Tahun 1900 sampai 2100.';
    if (r.url && !/^https?:\/\//i.test(String(r.url).trim())) g.url = 'Tautan harus diawali https://'; }
  if (t === 'courses') { wajib('kode', 'Kode'); wajib('nama', 'Nama mata kuliah'); }
  if (t === 'offerings') { wajib('courseId', 'Mata kuliah'); wajib('semester', 'Semester'); }
  if (t === 'people') { wajib('nama', 'Nama'); if (!CC.PERAN[r.peran]) g.peran = 'Peran tidak dikenal.';
    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) g.email = 'Format email tidak valid.'; }
  if (t === 'documents') { wajib('judul', 'Judul'); }
  if (t === 'inbox') { wajib('isi', 'Isi'); }
  var jamOk = function (k) { if (r[k] && !/^([01]?\d|2[0-3])[.:][0-5]\d$/.test(String(r[k]))) g[k] = 'Format jam hh.mm, mis. 08.30.'; };
  if (t === 'rps_plan') { wajib('offeringId', 'Offering'); if (!(Number(r.minggu) >= 1 && Number(r.minggu) <= 32)) g.minggu = 'Minggu 1 sampai 32.'; tanggal('tanggalRencana'); }
  if (t === 'meeting_actual') { wajib('offeringId', 'Offering'); tanggal('tanggal'); if (CC.STATUS_PERTEMUAN.indexOf(r.status) < 0) g.status = 'Status pertemuan hanya: ' + CC.STATUS_PERTEMUAN.join(', ') + '.';
    if ((r.status === 'Disesuaikan' || r.status === 'Mundur') && !String(r.alasan || '').trim()) g.alasan = 'Alasan wajib untuk status ' + r.status + '.';
    ['pre', 'post'].forEach(function (k) { if (String(r[k] || '').trim() !== '' && !(Number(r[k]) >= 0 && Number(r[k]) <= 100)) g[k] = 'Nilai 0 sampai 100.'; }); }
  if (t === 'materials') { wajib('nama', 'Nama berkas'); wajib('offeringId', 'Offering'); if (CC.PERAN_MATERI.indexOf(r.peran) < 0) g.peran = 'Bagian materi tidak dikenal.'; if (r.akses && CC.AKSES_MATERI.indexOf(r.akses) < 0) g.akses = 'Akses hanya Mahasiswa atau Dosen.';
    if (r.tautan && !/^https?:\/\//i.test(r.tautan)) g.tautan = 'Tautan harus diawali http:// atau https://'; }
  if (t === 'adaptation_log') { wajib('offeringId', 'Offering'); wajib('alasan', 'Alasan perubahan'); tanggal('tanggal'); }
  if (t === 'events') { wajib('judul', 'Nama kegiatan'); wajib('tanggal', 'Tanggal'); tanggal('tanggal'); tanggal('deadlineDaftar'); jamOk('mulai'); jamOk('selesai');
    if (r.jenis && CC.JENIS_KEGIATAN.indexOf(r.jenis) < 0) g.jenis = 'Jenis kegiatan tidak dikenal.'; if (r.status && CC.STATUS_KEGIATAN.indexOf(r.status) < 0) g.status = 'Status kegiatan tidak dikenal.';
    if (r.tautan && !/^https?:\/\//i.test(r.tautan)) g.tautan = 'Tautan harus diawali http:// atau https://'; }
  if (t === 'agenda') { wajib('judul', 'Judul'); wajib('pemilikId', 'Pemilik'); wajib('tanggal', 'Tanggal'); wajib('mulai', 'Jam mulai'); wajib('selesai', 'Jam selesai'); tanggal('tanggal'); jamOk('mulai'); jamOk('selesai');
    if (!g.mulai && !g.selesai && r.mulai && r.selesai && CC.pl.menit(r.selesai) <= CC.pl.menit(r.mulai)) g.selesai = 'Jam selesai harus setelah jam mulai.';
    if (r.status && CC.STATUS_AGENDA.indexOf(r.status) < 0) g.status = 'Status agenda hanya: ' + CC.STATUS_AGENDA.join(', ') + '.'; if (r.jenis && CC.JENIS_AGENDA.indexOf(r.jenis) < 0) g.jenis = 'Jenis agenda hanya Fixed, Flexible, atau Optional.';
    if (r.asal && CC.ASAL_AGENDA.indexOf(r.asal) < 0) g.asal = 'Asal agenda tidak dikenal.'; if (r.kategori && CC.KATEGORI_AGENDA.indexOf(r.kategori) < 0) g.kategori = 'Kategori tidak dikenal.'; }
  if (t === 'routines') { wajib('judul', 'Judul'); wajib('pemilikId', 'Pemilik'); jamOk('mulai'); jamOk('selesai'); tanggal('mulaiBerlaku'); tanggal('sampai');
    if (!CC.u.arr(r.hari).length || CC.u.arr(r.hari).some(function (w) { return !(Number(w) >= 0 && Number(w) <= 6); })) g.hari = 'Hari 0 (Minggu) sampai 6 (Sabtu).'; }
  if (t === 'weekly_reviews') { wajib('pemilikId', 'Pemilik'); wajib('mingguMulai', 'Minggu'); tanggal('mingguMulai'); }
  if (t === 'tasks' && r.jenisKerja && CC.JENIS_KERJA.indexOf(r.jenisKerja) < 0) g.jenisKerja = 'Jenis kerja hanya Deep atau Ringan.';
  return Object.keys(g).length ? g : null;
};

/* ---------------------------------------------------------------- RBAC (PRD Tabel 3, PRD 2.3 Tabel akses)
 * Hak Asdos/kolaborator dihitung dari keanggotaan (memberships), penanggung jawab proyek (pjId), dan penugasan
 * tugas. Sebelum pemindahan data Projects & Team dijalankan, kolom lama people.cakupan masih dibaca. */
CC.timTermigrasi = function () { return CC.semua('settings').some(function (x) { return x.kunci === 'MIGRASI_PROYEK' && String(x.nilai || '').trim(); }); };
CC.cakupan = function (me, data) {
  var pr = {}, of = {}, tp = {}, id = me.personId, tugasku = {};
  var legacy = data._legacy !== undefined ? data._legacy : !CC.timTermigrasi();
  if (legacy) CC.u.arr(me.cakupan).forEach(function (c) { if (/^OFR/.test(c)) of[c] = 'Kontributor'; else pr[c] = 'Kontributor'; });
  (data.memberships || []).forEach(function (m) { if (m.personId !== id) return; var o = m.targetJenis === 'offering' ? of : m.targetJenis === 'topik' ? tp : pr; o[m.targetId] = m.peranTim || 'Kontributor'; });
  (data.projects || []).forEach(function (p) { if (p.pjId && p.pjId === id) pr[p.projectId] = 'Penanggung jawab'; });
  (data.task_assignments || []).forEach(function (a) { if (a.personId === id) tugasku[a.taskId] = 1; });
  (data.tasks || []).forEach(function (t) { if ((t.assigneeId === id || tugasku[t.taskId]) && !pr[t.projectId]) pr[t.projectId] = 'Penugasan'; });
  (data.offerings || []).forEach(function (o) { if (of[o.offeringId] && o.projectId && !pr[o.projectId]) pr[o.projectId] = 'Penugasan'; });
  (data.relations || []).forEach(function (r) { if (r.dariJenis === 'topics' && r.keJenis === 'projects' && pr[r.keId] && !tp[r.dariId]) tp[r.dariId] = 'Lihat'; });
  return { proyek: pr, offering: of, topik: tp, tugasku: tugasku };
};
CC.dataAkses = function () { var d = {}; ['memberships', 'projects', 'tasks', 'task_assignments', 'offerings', 'relations'].forEach(function (t) { d[t] = CC.aktif(t); }); return d; };
CC.peranProyek = function (me, projectId) { return me.peran === 'principal' ? 'Principal' : (CC.cakupan(me, CC.dataAkses()).proyek[projectId] || ''); };
CC.peranTopik = function (me, topicId) { return me.peran === 'principal' ? 'Principal' : (CC.cakupan(me, CC.dataAkses()).topik[topicId] || ''); };
CC.bolehTulisProyek = function (peran) { return ['Principal', 'Penanggung jawab', 'Kontributor'].indexOf(peran) > -1; };   // membuat dan mengedit tugas
CC.bolehTulisTopik = function (peran) { return ['Principal', 'Kontributor'].indexOf(peran) > -1; };
CC.aktif = function (t) { return CC.semua(t).filter(function (r) { return !r.dihapusPada; }); };
/* baris di Sampah dipisah dari koleksi utama: principal melihat semua, Asdos hanya yang ia hapus */
CC.pisahSampah = function (me, data) {
  var s = [];
  CC.SAMPAH_KOLEKSI.forEach(function (t) {
    if (!data[t]) return;
    data[t] = data[t].filter(function (r) { if (!r.dihapusPada) return true; if (me.peran === 'principal' || r.dihapusOleh === me.personId) s.push({ t: t, row: r }); return false; });
  });
  data.__sampah = s; return data;
};
CC.saringSnapshot = function (me, data) {
  data = CC.pisahSampah(me, data);
  if (me.peran === 'principal') return data;
  var c = CC.cakupan(me, data), out = { __sampah: data.__sampah }, id = me.personId;
  var diProyek = function (r) { return !!c.proyek[r.projectId]; };
  var anggota = function (pid) { var x = c.proyek[pid]; return !!x && x !== 'Penugasan'; };
  out.projects = data.projects.filter(function (p) { return c.proyek[p.projectId] && !CC.u.bool(p.arsip); });
  out.milestones = data.milestones.filter(diProyek);
  out.tasks = data.tasks.filter(function (t) { return t.assigneeId === id || c.tugasku[t.taskId] || anggota(t.projectId) || (me.peran === 'kolaborator' && diProyek(t)); });
  var adaT = {}; out.tasks.forEach(function (t) { adaT[t.taskId] = 1; });
  out.task_assignments = (data.task_assignments || []).filter(function (a) { return adaT[a.taskId]; });
  out.memberships = (data.memberships || []).filter(function (m) { return m.personId === id || (m.targetJenis === 'proyek' && c.proyek[m.targetId]) || (m.targetJenis === 'offering' && c.offering[m.targetId]) || (m.targetJenis === 'topik' && c.topik[m.targetId]); });
  out.topics = (data.topics || []).filter(function (t) { return c.topik[t.topicId] && !CC.u.bool(t.arsip); });
  var pp = data.project_papers.filter(diProyek), adaPaper = {};
  pp.forEach(function (x) { adaPaper[x.paperId] = 1; });
  (data.relations || []).forEach(function (r) { if (r.dariJenis === 'papers' && r.keJenis === 'topics' && c.topik[r.keId]) adaPaper[r.dariId] = 1; });
  out.project_papers = pp;
  out.papers = data.papers.filter(function (p) { return adaPaper[p.paperId]; });
  var lihat = { papers: adaPaper, topics: c.topik, projects: c.proyek };
  out.relations = (data.relations || []).filter(function (r) { return lihat[r.dariJenis] && lihat[r.keJenis] && lihat[r.dariJenis][r.dariId] && lihat[r.keJenis][r.keId]; });
  out.syntheses = (data.syntheses || []).filter(function (x) { return c.topik[x.topicId]; });
  out.research_ideas = (data.research_ideas || []).filter(function (x) { return c.topik[x.topicId]; });
  out.offerings = data.offerings.filter(function (o) { return c.offering[o.offeringId]; });
  var adaCourse = {}; out.offerings.forEach(function (o) { adaCourse[o.courseId] = 1; });
  out.courses = data.courses.filter(function (x) { return adaCourse[x.courseId]; });
  /* v1.9.0 (PRD Tabel aksesAjar): Asdos menerima instrumen tanpa kunci jawaban dan tanpa nilai per mahasiswa; analitik agregat lewat ajar.analitik */
  out.assessments = (data.assessments || []).filter(function (a) { return c.offering[a.offeringId]; }).map(function (a) { return Object.assign({}, a, { identitas: [], butir: CC.u.arr(a.butir).map(function (b) { var o = Object.assign({}, b); delete o.kunci; return o; }) }); });
  out.assessment_results = [];
  ['rps_plan', 'meeting_actual', 'adaptation_log'].forEach(function (k) { out[k] = (data[k] || []).filter(function (r) { return c.offering[r.offeringId]; }); });
  out.materials = (data.materials || []).filter(function (r) { return c.offering[r.offeringId] && r.akses !== 'Dosen'; });
  out.events = [];
  ['agenda', 'routines', 'weekly_reviews'].forEach(function (k) { out[k] = (data[k] || []).filter(function (r) { return r.pemilikId === id; }); });   // PRD 13.7: agenda Asdos hanya untuk pemilik dan principal
  out.documents = data.documents.filter(function (d) { return (d.pemilikJenis === 'projects' && c.proyek[d.pemilikId]) || (d.pemilikJenis === 'offerings' && c.offering[d.pemilikId]) || d.pemilikId === id; });
  out.submissions = data.submissions.filter(function (s) { return s.personId === id; });
  out.inbox = data.inbox.filter(function (i) { return i.pemilikId === id; });
  // email & HP hanya untuk akses: tidak ditampilkan ke peran lain (Tabel 5)
  out.people = data.people.filter(function (p) { return CC.u.bool(p.aktif) || p.personId === id; }).map(function (p) {
    return p.personId === id ? p : { personId: p.personId, nama: p.nama, peran: p.peran, kelompok: p.kelompok, aktif: p.aktif };
  });
  ['journal', 'checkpoints', 'domains', 'concepts', 'concept_items', 'learning', 'project_meta'].forEach(function (k) { out[k] = []; });
  out._peran = { proyek: c.proyek, topik: c.topik, offering: c.offering };   // dipakai antarmuka untuk menampilkan tombol yang sesuai; hak tetap diperiksa server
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
  else d.settings = CC.semua('settings').filter(function (s) { return s.kunci === 'PLANNER:' + ctx.me.personId; });   // kapasitas milik sendiri
  var hi = CC.u.hariIni(), sn = CC.pl.senin(hi), dari = CC.pl.tambahHari(sn, -28), sampai = CC.pl.tambahHari(sn, 34);   // PRD 13.7: snapshot membawa agenda ±4 minggu
  d.agenda = (d.agenda || []).filter(function (a) { return a.tanggal >= dari && a.tanggal <= sampai; });
  return { koleksi: d, versi: CC.env.versiData(), hariIni: hi, jendelaAgenda: [dari, sampai] };
} });
aksi('data.versi', { roles: SEMUA, fn: function () { return { versi: CC.env.versiData() }; } });

/* ---- simpan generik (Principal). Koleksi dengan aturan khusus memakai aksi sendiri. */
var KHUSUS = { tasks: 'task.simpan', papers: 'paper.simpan', people: 'orang.simpan', topics: 'topik.simpan', memberships: 'anggota.simpan', task_assignments: 'task.simpan', relations: 'relasi.simpan', syntheses: 'sintesis.simpanVersi', research_ideas: 'ide.simpan', settings: 'setelan.simpan', assessments: 'asesmen.simpan', assessment_results: 'asesmen.simpan', rps_plan: 'rps.versiBaru', meeting_actual: 'pertemuan.simpanAktual', materials: 'materi.unggahVersi', adaptation_log: 'adaptasi.simpan', events: 'kegiatan.simpan', agenda: 'agenda.simpan', routines: 'rutin.simpan', weekly_reviews: 'review.simpan', AntrianNotif: '-', LogAudit: '-', import_log: '-', change_history: '-' };
aksi('ent.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var t = p.t, s = CC.SKEMA[t];
  if (!s || KHUSUS[t]) throw CC.galat('VALIDATION', 'Koleksi ini disimpan lewat aksi khusus.');
  var row = p.row || {}, lama = row[s.pk] ? CC.ambil(t, row[s.pk]) : null, gabung = {};
  ['dihapusPada', 'dihapusOleh', 'grupHapus'].forEach(function (k) { delete row[k]; });
  if (lama && lama.dihapusPada) throw CC.galat('VALIDATION', 'Data ini ada di Sampah. Pulihkan dulu.');
  Object.keys(lama || {}).forEach(function (k) { gabung[k] = lama[k]; });
  Object.keys(row).forEach(function (k) { gabung[k] = row[k]; });
  if (!lama && t === 'projects') { gabung.dibuat = CC.u.hariIni(); if (!gabung.modulAktif || !gabung.modulAktif.length) row.modulAktif = gabung.modulAktif = CC.MODUL[gabung.jenis] || CC.MODUL.riset; if (!row.status) row.status = 'Aktif';
    if (!gabung.statusKerja) row.statusKerja = gabung.statusKerja = 'Aktif'; if (!gabung.pjId) row.pjId = gabung.pjId = ctx.me.personId; row.dibuatOleh = ctx.me.personId; }
  if (t === 'projects' && gabung.pjId && !CC.ambil('people', gabung.pjId)) throw CC.galat('VALIDATION', 'Penanggung jawab tidak ditemukan.', { pjId: 'Tidak ditemukan.' });
  var g = CC.validasi(t, gabung); if (g) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', g);
  if (t === 'checkpoints' && lama) throw CC.galat('VALIDATION', 'Checkpoint lama disimpan sebagai riwayat dan tidak ditimpa. Buat checkpoint baru.');
  if (t === 'journal' && gabung.jenis === 'keputusan' && !String(gabung.alasan || '').trim()) row.alasan = CC.KOSONG;   // PRD Tabel 5
  if (t === 'concepts') {
    if (!lama && !gabung.status) row.status = gabung.status = 'To Learn';
    var mp = CC.cekPrasyarat(gabung, CC.semua('concepts')); if (mp) throw CC.galat('VALIDATION', mp, { prasyarat: mp });
    var ms = lama && gabung.status !== lama.status ? CC.cekNaikStatus(lama, gabung.status, gabung) : ''; if (ms) throw CC.galat('VALIDATION', ms, { status: ms });
  }
  if (t === 'domains' && !lama && row.urutan === undefined) row.urutan = CC.semua('domains').length + 1;
  var hasil = {};
  return CC.env.lock(function () {
    var r = CC.simpanBaris(t, row, hasil);
    if (t === 'concepts' && lama && lama.status !== r.status) CC.catatStatus(ctx.me, r.conceptId, lama.status, r.status, '', hasil);
    return hasil;
  });
} });
aksi('ent.hapus', { roles: P, tulis: true, fn: function (ctx, p) {
  var t = p.t, s = CC.SKEMA[t]; if (!s || s.sistem) throw CC.galat('VALIDATION', 'Koleksi tidak dikenal.');
  var hasil = {};
  return CC.env.lock(function () {
    if ((t === 'projects' || t === 'papers' || t === 'topics') && !p.permanen) { CC.simpanBaris(t, (function () { var o = {}; o[s.pk] = p.id; o.arsip = p.pulihkan ? '' : 'TRUE'; return o; })(), hasil); return hasil; }   // Tabel 8: diarsipkan
    if (t === 'topics' && CC.semua('syntheses').concat(CC.semua('research_ideas')).some(function (x) { return x.topicId === p.id; })) throw CC.galat('VALIDATION', 'Topik ini memiliki sintesis atau ide penelitian. Arsipkan saja agar riwayatnya tetap tersimpan.');
    if (['projects', 'tasks', 'milestones', 'papers', 'topics', 'journal', 'checkpoints'].indexOf(t) > -1) { CC.musnahkan(t, p.id, hasil); return hasil; }   // v1.6.0: pembersihan rujukan di satu tempat
    if (t === 'concepts') { CC.semua('concept_items').forEach(function (r) { if (r.conceptId === p.id) CC.hapusBaris('concept_items', r.itemId, hasil); });
      CC.semua('concepts').forEach(function (r) { var d = CC.u.arr(r.prasyarat); if (d.indexOf(p.id) > -1) CC.simpanBaris('concepts', { conceptId: r.conceptId, prasyarat: d.filter(function (x) { return x !== p.id; }) }, hasil); }); }
    if (t === 'domains') { var isiB = CC.semua('concepts').filter(function (r) { return r.domainId === p.id; }).length; if (isiB) throw CC.galat('VALIDATION', 'Bidang ini masih berisi ' + isiB + ' konsep. Pindahkan konsepnya ke bidang lain dulu, atau arsipkan bidang ini.'); }
    if (t === 'rps_plan') throw CC.galat('VALIDATION', 'Rencana RPS tidak dihapus agar riwayatnya tetap utuh. Buat versi baru bila rencana berubah.');
    if (t === 'materials') throw CC.galat('VALIDATION', 'Berkas materi tidak dihapus agar versi lamanya tetap tersedia. Unggah versi baru bila perlu.');
    if (t === 'events') CC.hapusRelasi('events', p.id, hasil);
    if (t === 'meeting_actual') CC.semua('adaptation_log').forEach(function (l) { if (l.actualId === p.id) CC.simpanBaris('adaptation_log', { logId: l.logId, actualId: '' }, hasil); });
    if (t === 'offerings') { CC.semua('assessments').forEach(function (a) { if (a.offeringId === p.id) CC.hapusAsesmen(a.asesmenId, hasil); });
      ['rps_plan', 'meeting_actual', 'materials', 'adaptation_log'].forEach(function (k) { var pk = CC.SKEMA[k].pk; CC.semua(k).forEach(function (r) { if (r.offeringId === p.id) CC.hapusBaris(k, r[pk], hasil); }); }); }
    if (t === 'assessments') { CC.hapusAsesmen(p.id, hasil); return hasil; }
    CC.hapusBaris(t, p.id, hasil);
    return hasil;
  });
} });

/* ---- tugas (dependensi, status Menunggu, penugasan + notifikasi) */
aksi('task.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var me = ctx.me, row = p.row || {}, lama = row.taskId ? CC.ambil('tasks', row.taskId) : null, g = {};
  ['dihapusPada', 'dihapusOleh', 'grupHapus', 'dibuatOleh'].forEach(function (k) { delete row[k]; });
  if (lama && lama.dihapusPada) throw CC.galat('VALIDATION', 'Tugas ini ada di Sampah. Pulihkan dulu.');
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (!g.status) g.status = row.status = 'Belum';
  if (me.peran !== 'principal') {   // PRD 2.3 Tabel akses: hanya di proyek tempat ia penanggung jawab atau kontributor
    if (lama && !CC.bolehTulisProyek(CC.peranProyek(me, lama.projectId))) throw CC.galat('FORBIDDEN', 'Anda bukan penanggung jawab atau kontributor proyek tugas ini.');
    if (!CC.bolehTulisProyek(CC.peranProyek(me, g.projectId))) throw CC.galat('FORBIDDEN', 'Anda hanya dapat membuat atau mengedit tugas di proyek tempat Anda menjadi penanggung jawab atau kontributor.');
  }
  var pr = g.projectId ? CC.ambil('projects', g.projectId) : null; if (g.projectId && (!pr || pr.dihapusPada)) throw CC.galat('VALIDATION', 'Proyek tidak ditemukan.', { projectId: 'Tidak ditemukan.' });
  if (!g.taskId) g.taskId = '__baru__';
  var v = CC.validasi('tasks', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  /* penugasan Owner/Support/Reviewer; tasks.assigneeId tetap diisi Owner agar fitur lama (notifikasi, submission) tetap berjalan */
  if (typeof row.langkah === 'string') g.langkah = row.langkah = CC.uraiLangkah(row.langkah);   // v1.11.0: langkah konkret dengan estimasi (PRD 11.5)
  if (Array.isArray(row.langkah)) { if (row.langkah.length > 30) throw CC.galat('VALIDATION', 'Maksimal 30 langkah per tugas.', { langkah: 'Maksimal 30.' }); if (row.langkah.some(function (l) { return l.menit !== '' && !(Number(l.menit) > 0 && Number(l.menit) <= 1440); })) throw CC.galat('VALIDATION', 'Menit langkah 1 sampai 1440, atau kosong.', { langkah: 'Periksa menit.' }); }
  var asg = p.penugasan !== undefined ? CC.u.arr(p.penugasan) : (row.assigneeId !== undefined ? null : undefined);
  if (asg === null) { asg = lama ? CC.penugasan(lama).filter(function (a) { return a.peran !== 'Owner'; }) : []; if (row.assigneeId) asg.unshift({ personId: row.assigneeId, peran: 'Owner' }); }
  if (asg) {
    var lihat = {};
    asg = asg.filter(function (a) { return a && a.personId; }).map(function (a) { return { personId: a.personId, peran: a.peran || 'Owner' }; });
    asg.forEach(function (a) {
      if (CC.PERAN_TUGAS.indexOf(a.peran) < 0) throw CC.galat('VALIDATION', 'Peran penugasan hanya Owner, Support, atau Reviewer.');
      var o = CC.ambil('people', a.personId); if (!o || !CC.u.bool(o.aktif)) throw CC.galat('VALIDATION', 'Orang yang ditugaskan tidak ditemukan atau tidak aktif.');
      if (me.peran !== 'principal' && o.peran !== 'principal' && a.personId !== me.personId && !CC.cakupan(o, CC.dataAkses()).proyek[g.projectId]) throw CC.galat('FORBIDDEN', o.nama + ' bukan anggota proyek ini.');
      var k = a.personId + '|' + a.peran; if (lihat[k]) throw CC.galat('VALIDATION', 'Penugasan ganda.'); lihat[k] = 1;
    });
    if (asg.filter(function (a) { return a.peran === 'Owner'; }).length > 1) throw CC.galat('VALIDATION', 'Owner tugas hanya satu orang.', { owner: 'Pilih satu Owner.' });
    row.assigneeId = (asg.filter(function (a) { return a.peran === 'Owner'; })[0] || {}).personId || '';
  }
  var hasil = {};
  return CC.env.lock(function () {
    var e = CC.cekDependensi(g, CC.aktif('tasks')); if (e) throw CC.galat('VALIDATION', e, { dependsOn: e });
    if (g.status === 'Selesai' && !g.selesaiPada) row.selesaiPada = CC.u.hariIni();
    if (g.status !== 'Selesai') row.selesaiPada = '';
    if (!lama) row.dibuatOleh = me.personId;
    var r = CC.simpanBaris('tasks', row, hasil);
    if (asg) {
      var adaA = CC.semua('task_assignments').filter(function (a) { return a.taskId === r.taskId; }), mau = {};
      asg.forEach(function (a) { mau[a.personId + '|' + a.peran] = a; });
      adaA.forEach(function (a) { var k = a.personId + '|' + a.peran; if (!mau[k]) CC.hapusBaris('task_assignments', a.assignmentId, hasil); else delete mau[k]; });
      Object.keys(mau).forEach(function (k) { var a = mau[k]; CC.simpanBaris('task_assignments', { taskId: r.taskId, personId: a.personId, peran: a.peran, dibuat: CC.u.stempel() }, hasil);
        if (a.personId !== me.personId && a.peran !== 'Reviewer') CC.notif('TUGAS_BARU', a.personId, { tugas: r.nama, tenggat: r.tenggat || CC.KOSONG }, r.taskId); });
    }
    return hasil;
  });
} });
CC.bolehStatusTugas = function (me, t) {
  if (me.peran === 'principal' || t.assigneeId === me.personId) return true;
  if (CC.semua('task_assignments').some(function (a) { return a.taskId === t.taskId && a.personId === me.personId && a.peran !== 'Reviewer'; })) return true;
  return CC.bolehTulisProyek(CC.peranProyek(me, t.projectId));
};
aksi('task.status', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = CC.ambil('tasks', p.taskId); if (!t || t.dihapusPada) throw CC.galat('NOT_FOUND', 'Tugas tidak ditemukan.');
  if (!CC.bolehStatusTugas(ctx.me, t)) throw CC.galat('FORBIDDEN', 'Anda hanya dapat mengubah tugas yang ditugaskan kepada Anda atau tugas di proyek tempat Anda menjadi anggota.');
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
aksi('paper.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var me = ctx.me, row = p.row || {}, lama = row.paperId ? CC.ambil('papers', row.paperId) : null, g = {}, topik = p.topik && p.topik.topicId ? p.topik : null;
  if (me.peran !== 'principal') {   // Asdos: hanya di topik tempat ia kontributor; tautan proyek dan arsip oleh principal
    if (lama) CC.cekPaperTulis(me, lama.paperId); else if (!topik) throw CC.galat('FORBIDDEN', 'Pilih topik tempat Anda menjadi kontributor.');
    if (topik) CC.cekTopik(me, topik.topicId);
    delete p.tautan; delete row.arsip;
  } else if (topik && !CC.ambil('topics', topik.topicId)) throw CC.galat('VALIDATION', 'Topik tidak ditemukan.');
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (row.doi !== undefined) row.doi = g.doi = CC.u.normDoi(row.doi);
  if (row.kataKunci !== undefined) row.kataKunci = g.kataKunci = CC.u.arr(row.kataKunci).map(function (k) { return String(k).trim(); }).filter(String).slice(0, 40);
  if (row.year !== undefined) row.year = g.year = String(row.year === null ? '' : row.year).trim();
  if (!g.verification) g.verification = row.verification = 'belum';
  if (!lama && !g.statusBaca) g.statusBaca = row.statusBaca = 'To Read';
  var v = CC.validasi('papers', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  if (row.statusBaca !== undefined && (!lama || lama.statusBaca !== g.statusBaca)) { var e = CC.cekStatusBaca(lama ? Object.assign({}, g, { statusBaca: lama.statusBaca }) : Object.assign({}, g, { statusBaca: 'To Read', paperId: g.paperId || '' }), g.statusBaca); if (e) throw CC.galat('VALIDATION', e, { statusBaca: e }); }
  var hasil = {};
  return CC.env.lock(function () {
    var ganda = CC.cariPaperGanda(g, CC.semua('papers')), paperId;
    if (ganda && !lama) { paperId = ganda.paperId; hasil.info = 'Paper dengan DOI/judul yang sama sudah ada (' + paperId + '). Paper lama ditautkan, tidak dibuat rekaman baru.'; hasil.paperId = paperId; }
    else if (ganda && lama) throw CC.galat('VALIDATION', 'DOI ini sudah dipakai paper ' + ganda.paperId + '.', { doi: 'DOI ganda.' });
    else { if (!lama) { row.dibuatOleh = me.personId; if (!row.asal) row.asal = 'Input manual'; } paperId = CC.simpanBaris('papers', row, hasil).paperId; }
    if (p.tautan && p.tautan.projectId) CC.tautkanPaper(Object.assign({}, p.tautan, { paperId: paperId }), hasil);
    if (topik) CC.tautTopik(paperId, topik.topicId, topik.peran, me, hasil);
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
    var c = CC.ambil('concepts', p.conceptId);   // PRD Tabel statusBelajar: sesi pertama = Learning
    if (c && c.status === 'To Learn' && (p.jenis || 'sesi') !== 'status') { CC.simpanBaris('concepts', { conceptId: c.conceptId, status: 'Learning' }, hasil); CC.catatStatus(ctx.me, c.conceptId, 'To Learn', 'Learning', 'otomatis dari ' + (p.jenis === 'kuis' ? 'kuis' : 'sesi belajar'), hasil); }
    return hasil;
  });
} });

/* ---------------------------------------------------------------- KNOWLEDGE HUB (v1.5.0, PRD 2.3 Bab 7)
 * Bidang (domains) → konsep berlevel, berprasyarat, berstatus, berbukti. "Dikuasai" = Understood ke atas
 * (usulan B1). Naik ke Applied wajib ada bukti; Mastered wajib dua bukti dari jenis berbeda (usulan B2).
 * Status boleh turun kapan saja. Setiap perubahan status dicatat di learning (jenis 'status'). */
CC.idxStatus = function (s) { var i = CC.STATUS_BELAJAR.indexOf(s); return i < 0 ? 0 : i; };
CC.dikuasai = function (c) { return !!c && CC.idxStatus(c.status) >= 2; };
CC.statusDariPenguasaan = function (pg) { pg = Number(pg) || 0; return pg >= 5 ? 'Mastered' : pg >= 4 ? 'Applied' : pg >= 3 ? 'Understood' : pg >= 1 ? 'Learning' : 'To Learn'; };   // PRD Tabel migrasiStatus
CC.jenisMateriDari = function (jenis) {
  var j = String(jenis || '').toLowerCase().trim();
  return /^(teori|theory)/.test(j) ? 'Teori' : /^(topik|topic)/.test(j) ? 'Topik' : /(metode|method)/.test(j) ? 'Metode' : /(studi kasus|kasus|case)/.test(j) ? 'Studi Kasus' : '';
};
CC.ambangUnderstood = function () {   // pengaturan Kelas C; kosong = belum ditetapkan pengguna
  var s = CC.semua('settings').filter(function (x) { return x.kunci === 'AMBANG_UNDERSTOOD'; })[0], v = s ? Number(s.nilai) : NaN;
  return isNaN(v) || v <= 0 ? null : v;
};
/* syarat naik status; dicek kumulatif dari status lama sampai status baru. '' = boleh */
CC.cekNaikStatus = function (lama, statusBaru, kini) {
  kini = kini || lama;
  var a = CC.idxStatus(lama.status), b = CC.idxStatus(statusBaru), bukti = CC.u.arr(kini.bukti);
  if (CC.STATUS_BELAJAR.indexOf(statusBaru) < 0) return 'Status belajar tidak dikenal.';
  if (b <= a) return '';
  if (b >= 2 && a < 2) {
    var jelas = String(kini.penjelasan || '').trim(), amb = CC.ambangUnderstood(), kuis = false;
    if (amb !== null) kuis = CC.semua('learning').some(function (l) { return l.conceptId === lama.conceptId && l.jenis === 'kuis' && Number(l.skor) >= amb; });
    if ((!jelas || jelas === CC.KOSONG) && !kuis) return 'Understood memerlukan penjelasan dengan kata sendiri (isi kolom Penjelasan)' + (amb !== null ? ' atau skor kuis konsep minimal ' + amb + '%' : '') + '.';
  }
  if (b >= 3 && !bukti.length) return 'Applied memerlukan minimal satu bukti penerapan (tugas, journal, output proyek, catatan mengajar, atau tulisan). Tambahkan bukti dulu.';
  if (b >= 4) { var jn = {}; bukti.forEach(function (x) { if (x && x.jenis) jn[x.jenis] = 1; }); if (bukti.length < 2 || Object.keys(jn).length < 2) return 'Mastered memerlukan minimal dua bukti dari jenis berbeda (misalnya Proyek dan Mengajar).'; }
  return '';
};
/* prasyarat tidak boleh melingkar */
CC.cekPrasyarat = function (c, semua) {
  var peta = {}; semua.forEach(function (x) { peta[x.conceptId] = x; });
  if (c.conceptId) peta[c.conceptId] = c;
  var pr = CC.u.arr(c.prasyarat);
  if (c.conceptId && pr.indexOf(c.conceptId) > -1) return 'Konsep tidak boleh menjadi prasyarat dirinya sendiri.';
  for (var i = 0; i < pr.length; i++) if (!peta[pr[i]]) return 'Prasyarat ' + pr[i] + ' tidak ditemukan.';
  if (!c.conceptId) return '';
  var lihat = {}, tumpuk = pr.slice();
  while (tumpuk.length) { var id = tumpuk.pop(); if (id === c.conceptId) return 'Prasyarat melingkar: ' + (c.namaBaku || c.conceptId) + ' akhirnya menjadi prasyarat dirinya sendiri.'; if (lihat[id] || !peta[id]) continue; lihat[id] = 1; tumpuk = tumpuk.concat(CC.u.arr(peta[id].prasyarat)); }
  return '';
};
/* urutan belajar: kedalaman prasyarat di bidang yang sama, lalu urutan pilihan pengguna, lalu nama */
CC.urutanBelajar = function (semua, domainId) {
  var ks = semua.filter(function (c) { return c.domainId === domainId; }), peta = {}, memo = {};
  ks.forEach(function (c) { peta[c.conceptId] = c; });
  var dalam = function (c, jejak) {
    if (memo[c.conceptId] !== undefined) return memo[c.conceptId];
    if (jejak[c.conceptId]) return 0; jejak[c.conceptId] = 1;
    var d = 0; CC.u.arr(c.prasyarat).forEach(function (id) { if (peta[id]) d = Math.max(d, 1 + dalam(peta[id], jejak)); });
    return (memo[c.conceptId] = d);
  };
  ks.forEach(function (c) { dalam(c, {}); });
  return ks.sort(function (a, b) { return memo[a.conceptId] - memo[b.conceptId] || (Number(a.urutan) || 9999) - (Number(b.urutan) || 9999) || String(a.namaBaku).localeCompare(String(b.namaBaku)); });
};
CC.terbuka = function (c, semua) { var peta = {}; semua.forEach(function (x) { peta[x.conceptId] = x; }); return CC.u.arr(c.prasyarat).every(function (id) { return !peta[id] || CC.dikuasai(peta[id]); }); };
CC.konsepBerikut = function (semua, domainId) { return CC.urutanBelajar(semua, domainId).filter(function (c) { return !CC.dikuasai(c) && CC.terbuka(c, semua); })[0] || null; };
/* kandidat bukti: tugas selesai, journal, atau checkpoint di proyek tertaut yang menyebut nama/alias konsep.
 * Hanya usulan: status tidak naik sebelum pengguna mengonfirmasi (PRD 7.5). */
CC.kandidatBukti = function (c, data) {
  var pids = {}; CC.u.arr(c.projectIds).forEach(function (p) { pids[p] = 1; });
  var nama = [c.namaBaku].concat(CC.u.arr(c.alias)).map(function (x) { return String(x || '').toLowerCase().trim(); }).filter(function (x) { return x.length >= 4 && x !== CC.KOSONG; });
  var sudah = {}; CC.u.arr(c.bukti).forEach(function (b) { if (b && b.ref) sudah[b.ref] = 1; }); CC.u.arr(c.abaikan).forEach(function (r) { sudah[r] = 1; });
  var sebut = function (teks) { teks = String(teks || '').toLowerCase(); return nama.some(function (n) { return teks.indexOf(n) > -1; }); };
  var out = [];
  (data.tasks || []).forEach(function (t) { var ref = 'tasks:' + t.taskId; if (pids[t.projectId] && t.status === 'Selesai' && !sudah[ref] && sebut(t.nama + ' ' + t.catatan)) out.push({ ref: ref, jenis: 'Tugas', ket: t.nama, tanggal: String(t.selesaiPada || t.diperbarui || '').slice(0, 10), projectId: t.projectId }); });
  (data.journal || []).forEach(function (j) { var ref = 'journal:' + j.entryId; if (pids[j.projectId] && !sudah[ref] && sebut(j.isi + ' ' + j.alasan)) out.push({ ref: ref, jenis: 'Journal', ket: CC.potong(j.isi, 140), tanggal: j.tanggal, projectId: j.projectId }); });
  (data.checkpoints || []).forEach(function (k) { var ref = 'checkpoints:' + k.checkpointId; if (pids[k.projectId] && !sudah[ref] && sebut(k.posisi + ' ' + k.pemahaman)) out.push({ ref: ref, jenis: 'Proyek', ket: CC.potong(k.posisi, 140), tanggal: k.tanggal, projectId: k.projectId }); });
  return out.sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); }).slice(0, 20);
};
CC.catatStatus = function (me, conceptId, dari, ke, catatan, hasil) {
  CC.simpanBaris('learning', { conceptId: conceptId, tanggal: CC.u.hariIni(), jenis: 'status', skor: '', catatan: (dari || 'To Learn') + ' → ' + ke + (catatan ? ' · ' + catatan : ''), penulisId: me ? me.personId : '' }, hasil);
};
aksi('konsep.status', { roles: P, tulis: true, fn: function (ctx, p) {
  var c = CC.ambil('concepts', p.conceptId); if (!c) throw CC.galat('NOT_FOUND', 'Konsep tidak ditemukan.');
  if (CC.STATUS_BELAJAR.indexOf(p.status) < 0) throw CC.galat('VALIDATION', 'Status belajar tidak dikenal.');
  if (p.status === c.status) return {};
  var m = CC.cekNaikStatus(c, p.status); if (m) throw CC.galat('VALIDATION', m, { status: m });
  var hasil = {};
  return CC.env.lock(function () {
    var patch = { conceptId: c.conceptId, status: p.status };
    if (CC.idxStatus(p.status) < 3 || CC.u.arr(c.bukti).length) patch.perluBukti = '';
    CC.simpanBaris('concepts', patch, hasil);
    CC.catatStatus(ctx.me, c.conceptId, c.status, p.status, String(p.catatan || '').slice(0, 300), hasil);
    return hasil;
  });
} });
aksi('konsep.bukti', { roles: P, tulis: true, fn: function (ctx, p) {
  var c = CC.ambil('concepts', p.conceptId); if (!c) throw CC.galat('NOT_FOUND', 'Konsep tidak ditemukan.');
  var bukti = CC.u.arr(c.bukti).slice(), abaikan = CC.u.arr(c.abaikan).slice(), patch = { conceptId: c.conceptId };
  if (p.tambah) {
    var b = p.tambah, ket = String(b.ket || '').trim();
    if (CC.JENIS_BUKTI.indexOf(b.jenis) < 0) throw CC.galat('VALIDATION', 'Jenis bukti tidak dikenal.', { jenis: 'Pilih jenis bukti.' });
    if (!ket) throw CC.galat('VALIDATION', 'Isi keterangan atau tautan bukti.', { ket: 'Wajib diisi.' });
    if (b.ref && bukti.some(function (x) { return x && x.ref === b.ref; })) throw CC.galat('VALIDATION', 'Bukti ini sudah tercatat.');
    bukti.push({ id: 'B' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(), jenis: b.jenis, ket: ket.slice(0, 500), ref: String(b.ref || '').slice(0, 80), tanggal: CC.u.isoTanggal(b.tanggal) ? b.tanggal : CC.u.hariIni(), oleh: ctx.me.personId });
    patch.bukti = bukti; patch.perluBukti = '';
  } else if (p.hapus) {
    var sisa = bukti.filter(function (x) { return x && x.id !== p.hapus; });
    if (sisa.length === bukti.length) throw CC.galat('NOT_FOUND', 'Bukti tidak ditemukan.');
    var turun = CC.idxStatus(c.status) >= 4 ? CC.cekNaikStatus({ status: 'Applied', conceptId: c.conceptId }, 'Mastered', { bukti: sisa }) : (CC.idxStatus(c.status) >= 3 && !sisa.length ? 'x' : '');
    if (turun) throw CC.galat('VALIDATION', 'Bukti ini masih menjadi syarat status ' + c.status + '. Turunkan statusnya dulu bila bukti memang perlu dihapus.');
    patch.bukti = sisa;
  } else if (p.abaikan) {
    if (abaikan.indexOf(p.abaikan) < 0) abaikan.push(String(p.abaikan).slice(0, 80));
    patch.abaikan = abaikan;
  } else throw CC.galat('VALIDATION', 'Tidak ada perubahan bukti.');
  var hasil = {};
  return CC.env.lock(function () { CC.simpanBaris('concepts', patch, hasil); return hasil; });
} });
aksi('konsep.geser', { roles: P, tulis: true, fn: function (ctx, p) {
  var c = CC.ambil('concepts', p.conceptId); if (!c || !c.domainId) throw CC.galat('NOT_FOUND', 'Konsep tidak ditemukan di bidang mana pun.');
  var arah = Number(p.arah) < 0 ? -1 : 1, hasil = {};
  return CC.env.lock(function () {
    var ur = CC.urutanBelajar(CC.semua('concepts'), c.domainId), i = -1;
    ur.forEach(function (x, k) { if (x.conceptId === c.conceptId) i = k; });
    var j = i + arah; if (i < 0 || j < 0 || j >= ur.length) return hasil;
    var a = ur[i], b = ur[j];
    if (arah < 0 && CC.u.arr(a.prasyarat).indexOf(b.conceptId) > -1) throw CC.galat('VALIDATION', 'Tidak dapat dinaikkan: ' + b.namaBaku + ' adalah prasyarat konsep ini.');
    if (arah > 0 && CC.u.arr(b.prasyarat).indexOf(a.conceptId) > -1) throw CC.galat('VALIDATION', 'Tidak dapat diturunkan: konsep ini adalah prasyarat ' + b.namaBaku + '.');
    var n = ur.map(function (x, k) { return k + 1; }); var t = n[i]; n[i] = n[j]; n[j] = t;
    ur.forEach(function (x, k) { if (Number(x.urutan) !== n[k]) CC.simpanBaris('concepts', { conceptId: x.conceptId, urutan: n[k] }, hasil); });
    return hasil;
  });
} });
/* Migrasi data konsep lama (PRD 2.3 Bab 5.5 dan Tabel migrasiStatus): usulan dulu, pengguna menyetujui per baris. */
CC.usulanMigrasiKnowledge = function () {
  var dom = CC.semua('domains'), kenal = {}, bidang = {}, konsep = [];
  dom.forEach(function (d) { [d.kode, d.nama].forEach(function (k) { if (CC.normTeks(k)) kenal[CC.normTeks(k)] = d.domainId; }); });
  CC.semua('concepts').forEach(function (c) {
    var perluDom = !c.domainId && CC.normTeks(c.bidang), perluStatus = !c.status;
    if (!perluDom && !perluStatus) return;
    var tb = String(c.bidang || '').trim();
    if (perluDom) { var k = CC.normTeks(tb); bidang[k] = bidang[k] || { teks: tb, jumlah: 0, domainId: kenal[k] || '', nama: tb, kode: tb.length <= 8 ? tb.toUpperCase() : '' }; bidang[k].jumlah++; }
    var st = c.status || CC.statusDariPenguasaan(c.penguasaan), jm = c.jenisMateri || CC.jenisMateriDari(c.jenis);
    konsep.push({ conceptId: c.conceptId, namaBaku: c.namaBaku, bidang: tb, jenis: c.jenis, penguasaan: c.penguasaan === '' || c.penguasaan === undefined ? '' : Number(c.penguasaan), status: st, jenisMateri: jm, adaBukti: CC.u.arr(c.bukti).length > 0, sudahBerstatus: !!c.status });
  });
  return { bidang: Object.keys(bidang).sort().map(function (k) { return bidang[k]; }), konsep: konsep, bidangAda: dom.map(function (d) { return { domainId: d.domainId, nama: d.nama, kode: d.kode }; }) };
};
aksi('knowledge.usulan', { roles: P, fn: function () { return CC.usulanMigrasiKnowledge(); } });
aksi('knowledge.migrasi', { roles: P, tulis: true, fn: function (ctx, p) {
  var bidangP = CC.u.arr(p.bidang), konsepP = CC.u.arr(p.konsep);
  if (!konsepP.length) throw CC.galat('VALIDATION', 'Tidak ada konsep yang dipindahkan.');
  var g = [];
  bidangP.forEach(function (b) { if (!b.domainId && !String(b.nama || '').trim()) g.push('Nama bidang untuk "' + b.teks + '" wajib diisi.'); });
  konsepP.forEach(function (k) { if (CC.STATUS_BELAJAR.indexOf(k.status) < 0) g.push('Status ' + k.conceptId + ' tidak dikenal.'); if (k.jenisMateri && CC.JENIS_MATERI.indexOf(k.jenisMateri) < 0) g.push('Jenis materi ' + k.conceptId + ' tidak dikenal.'); });
  if (g.length) throw CC.galat('VALIDATION', g.slice(0, 5).join(' '));
  var cad = CC.cadangkan(ctx.me, 'sebelum-migrasi-knowledge');   // PRD 5.5: cadangan penuh sebelum migrasi modul
  var hasil = {}, nB = 0, nK = 0, nTanda = 0;
  CC.env.lock(function () {
    var peta = {}, ada = {}; CC.semua('domains').forEach(function (d) { ada[d.domainId] = d; });
    bidangP.forEach(function (b) {
      var k = CC.normTeks(b.teks); if (!k) return;
      if (b.domainId && ada[b.domainId]) { peta[k] = b.domainId; return; }
      var d = CC.simpanBaris('domains', { nama: String(b.nama).trim().slice(0, 120), kode: String(b.kode || '').trim().slice(0, 12), tujuan: String(b.tujuan || '').slice(0, 1000), urutan: CC.semua('domains').length + 1 }, hasil);
      peta[k] = d.domainId; nB++;
    });
    konsepP.forEach(function (k) {
      var c = CC.ambil('concepts', k.conceptId); if (!c) return;
      var patch = { conceptId: c.conceptId };
      if (!c.domainId && peta[CC.normTeks(c.bidang)]) patch.domainId = peta[CC.normTeks(c.bidang)];
      if (!c.status) { patch.status = k.status; if (CC.idxStatus(k.status) >= 3 && !CC.u.arr(c.bukti).length) { patch.perluBukti = 'TRUE'; nTanda++; } }
      if (!c.jenisMateri && k.jenisMateri) patch.jenisMateri = k.jenisMateri;
      if (Object.keys(patch).length > 1) { CC.simpanBaris('concepts', patch, hasil); nK++; }
    });
  });
  hasil.ringkas = { bidangBaru: nB, konsep: nK, perluBukti: nTanda, cadangan: cad.nama };
  return hasil;
} });

/* ---------------------------------------------------------------- PROJECTS & TEAM (v1.6.0, PRD 2.3 Bab 6)
 * Status kerja ditetapkan manusia; status kesehatan tetap dihitung (CC.statusProyek). Arsip ≠ hapus:
 * hapus = soft delete berkelompok ke Sampah (grupHapus), pulih dan hapus permanen hanya principal.
 * Semua hak diperiksa di sini (server), bukan hanya dengan menyembunyikan tombol (keputusan A5). */
CC.penugasan = function (t, semuaAsg) {
  var a = (semuaAsg || CC.semua('task_assignments')).filter(function (x) { return x.taskId === t.taskId; });
  if (!a.length && t.assigneeId) a = [{ taskId: t.taskId, personId: t.assigneeId, peran: 'Owner' }];   // data lama sebelum pemindahan
  return a;
};
CC.grupBaru = function () { return 'GRP' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 46656).toString(36).toUpperCase(); };
CC.cekHapusTugas = function (me, t) {   // '' = boleh. Hak ini terpisah dari hak menghapus proyek.
  if (me.peran === 'principal') return '';
  if (t.dibuatOleh !== me.personId) return 'Asdos hanya dapat menghapus tugas yang ia buat sendiri.';
  if (!CC.bolehTulisProyek(CC.peranProyek(me, t.projectId))) return 'Anda bukan penanggung jawab atau kontributor proyek ini.';
  if (CC.semua('submissions').some(function (s) { return s.taskId === t.taskId; })) return 'Tugas ini sudah memiliki submission, sehingga tidak dapat dihapus Asdos.';
  if (CC.aktif('tasks').some(function (x) { return CC.u.arr(x.dependsOn).indexOf(t.taskId) > -1; })) return 'Tugas ini menjadi prasyarat tugas lain.';
  return '';
};
aksi('proyek.arsip', { roles: P, tulis: true, fn: function (ctx, p) {
  var x = CC.ambil('projects', p.projectId); if (!x || x.dihapusPada) throw CC.galat('NOT_FOUND', 'Proyek tidak ditemukan.');
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('projects', { projectId: x.projectId, arsip: p.arsip ? 'TRUE' : '' }, hasil); return hasil; });
} });
aksi('ent.sampah', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = p.t, me = ctx.me;
  if (CC.SAMPAH_KOLEKSI.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Koleksi ini tidak memakai Sampah.');
  var x = CC.ambil(t, p.id); if (!x) throw CC.galat('NOT_FOUND', 'Data tidak ditemukan.');
  if (x.dihapusPada) throw CC.galat('VALIDATION', 'Data ini sudah ada di Sampah.');
  if (t === 'projects') { if (me.peran !== 'principal' && x.pjId !== me.personId) throw CC.galat('FORBIDDEN', 'Hanya principal atau penanggung jawab proyek ini yang dapat memindahkannya ke Sampah.'); }
  else if (t === 'tasks') { var e = CC.cekHapusTugas(me, x); if (e) throw CC.galat('FORBIDDEN', e); }
  else if (me.peran !== 'principal') throw CC.galat('FORBIDDEN', 'Hanya principal yang dapat memindahkan data ini ke Sampah.');
  var grup = CC.grupBaru(), kini = CC.u.stempel(), hasil = { grupHapus: grup, jumlah: 0 };
  return CC.env.lock(function () {
    var tandai = function (tb, id) { var o = {}; o[CC.SKEMA[tb].pk] = id; o.dihapusPada = kini; o.dihapusOleh = me.personId; o.grupHapus = grup; CC.simpanBaris(tb, o, hasil); hasil.jumlah++; };
    tandai(t, p.id);
    if (t === 'projects') ['milestones', 'tasks', 'journal', 'checkpoints'].forEach(function (a) { CC.semua(a).forEach(function (r) { if (r.projectId === p.id && !r.dihapusPada) tandai(a, r[CC.SKEMA[a].pk]); }); });
    return hasil;
  });
} });
aksi('ent.pulihkan', { roles: P, tulis: true, fn: function (ctx, p) {
  var x = CC.ambil(p.t, p.id); if (!x || !x.dihapusPada) throw CC.galat('NOT_FOUND', 'Data ini tidak ada di Sampah.');
  if (p.t !== 'projects' && x.projectId) { var pr = CC.ambil('projects', x.projectId); if (pr && pr.dihapusPada) throw CC.galat('VALIDATION', 'Proyek induknya masih di Sampah. Pulihkan proyeknya dulu.'); }
  var hasil = { jumlah: 0 };
  return CC.env.lock(function () {
    CC.SAMPAH_KOLEKSI.forEach(function (tb) { var pk = CC.SKEMA[tb].pk; CC.semua(tb).forEach(function (r) {
      if (!r.dihapusPada || (x.grupHapus ? r.grupHapus !== x.grupHapus : r[pk] !== p.id)) return;
      var o = {}; o[pk] = r[pk]; o.dihapusPada = ''; o.dihapusOleh = ''; o.grupHapus = ''; CC.simpanBaris(tb, o, hasil); hasil.jumlah++;
    }); });
    return hasil;
  });
} });
/* hapus permanen satu baris beserta semua rujukan ke baris itu (tidak ada relasi menggantung) */
CC.hapusRelasi = function (t, id, hasil) { CC.semua('relations').forEach(function (r) { if ((r.dariJenis === t && r.dariId === id) || (r.keJenis === t && r.keId === id)) CC.hapusBaris('relations', r.relId, hasil); }); };
CC.musnahkan = function (t, id, hasil) {
  if (!CC.env.db.get(t, id)) return;
  if (t === 'projects') {
    ['milestones', 'tasks', 'journal', 'checkpoints', 'project_papers', 'project_meta'].forEach(function (a) { CC.semua(a).forEach(function (r) { if (r.projectId === id) CC.musnahkan(a, r[CC.SKEMA[a].pk], hasil); }); });
    CC.semua('memberships').forEach(function (m) { if (m.targetJenis === 'proyek' && m.targetId === id) CC.hapusBaris('memberships', m.memberId, hasil); });
    CC.semua('concepts').forEach(function (c) { var d = CC.u.arr(c.projectIds); if (d.indexOf(id) > -1) CC.simpanBaris('concepts', { conceptId: c.conceptId, projectIds: d.filter(function (x) { return x !== id; }) }, hasil); });
    CC.semua('offerings').forEach(function (o) { if (o.projectId === id) CC.simpanBaris('offerings', { offeringId: o.offeringId, projectId: '' }, hasil); });
    CC.semua('research_ideas').forEach(function (i) { if (i.projectId === id) CC.simpanBaris('research_ideas', { ideId: i.ideId, projectId: '' }, hasil); });
    CC.semua('documents').forEach(function (d) { if (d.pemilikJenis === 'projects' && d.pemilikId === id) CC.hapusBaris('documents', d.docId, hasil); });
  }
  if (t === 'tasks') {
    CC.semua('task_assignments').forEach(function (a) { if (a.taskId === id) CC.hapusBaris('task_assignments', a.assignmentId, hasil); });
    CC.semua('submissions').forEach(function (s) { if (s.taskId === id) CC.hapusBaris('submissions', s.submissionId, hasil); });
    CC.semua('tasks').forEach(function (r) { var d = CC.u.arr(r.dependsOn); if (r.taskId !== id && d.indexOf(id) > -1) CC.simpanBaris('tasks', { taskId: r.taskId, dependsOn: d.filter(function (x) { return x !== id; }) }, hasil); });
  }
  if (t === 'milestones') CC.semua('tasks').forEach(function (r) { if (r.milestoneId === id) CC.simpanBaris('tasks', { taskId: r.taskId, milestoneId: '' }, hasil); });
  if (t === 'papers') {
    CC.semua('project_papers').forEach(function (r) { if (r.paperId === id) CC.hapusBaris('project_papers', r.linkId, hasil); });
    CC.semua('research_ideas').forEach(function (i) { var d = CC.u.arr(i.paperIds); if (d.indexOf(id) > -1) CC.simpanBaris('research_ideas', { ideId: i.ideId, paperIds: d.filter(function (x) { return x !== id; }) }, hasil); });
  }
  if (t === 'topics') CC.semua('memberships').forEach(function (m) { if (m.targetJenis === 'topik' && m.targetId === id) CC.hapusBaris('memberships', m.memberId, hasil); });
  CC.hapusRelasi(t, id, hasil);
  CC.hapusBaris(t, id, hasil);
};
CC.musnahkanGrup = function (grup, hasil) {
  var n = 0;
  CC.SAMPAH_KOLEKSI.forEach(function (tb) { var pk = CC.SKEMA[tb].pk; CC.semua(tb).forEach(function (r) { if (grup && r.grupHapus === grup && r.dihapusPada && CC.env.db.get(tb, r[pk])) { CC.musnahkan(tb, r[pk], hasil); n++; } }); });
  return n;
};
aksi('ent.musnahkan', { roles: P, tulis: true, fn: function (ctx, p) {
  var x = CC.ambil(p.t, p.id); if (!x || !x.dihapusPada) throw CC.galat('VALIDATION', 'Hanya data di Sampah yang dapat dihapus permanen.');
  var hasil = {}; return CC.env.lock(function () { hasil.jumlah = x.grupHapus ? CC.musnahkanGrup(x.grupHapus, hasil) : (CC.musnahkan(p.t, p.id, hasil), 1); return hasil; });
} });
CC.retensiSampah = function () { var s = CC.semua('settings').filter(function (x) { return x.kunci === 'RETENSI_SAMPAH'; })[0], n = s ? Number(s.nilai) : NaN; return n > 0 ? n : CC.RETENSI_SAMPAH; };
CC.bersihkanSampah = function (hasil) {   // dipanggil pemicu harian: hapus permanen kelompok yang melewati masa retensi
  var hari = CC.retensiSampah(), kini = CC.u.hariIni(), grup = {};
  CC.SAMPAH_KOLEKSI.forEach(function (tb) { CC.semua(tb).forEach(function (r) { if (r.dihapusPada && r.grupHapus) { var d = CC.u.hari(String(r.dihapusPada).slice(0, 10), kini); if (d !== null && d >= hari) grup[r.grupHapus] = 1; } }); });
  Object.keys(grup).forEach(function (g) { CC.musnahkanGrup(g, hasil || {}); });
  return Object.keys(grup).length;
};
aksi('sampah.bersihkan', { roles: P, tulis: true, fn: function () { var hasil = {}; return CC.env.lock(function () { hasil.kelompok = CC.bersihkanSampah(hasil); return hasil; }); } });

/* ---- keanggotaan tim (proyek, offering, topik riset) */
aksi('anggota.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = { personId: p.personId, targetJenis: p.targetJenis || 'proyek', targetId: p.targetId, peranTim: p.peranTim || 'Kontributor' };
  var v = CC.validasi('memberships', row); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var o = CC.ambil('people', row.personId); if (!o) throw CC.galat('NOT_FOUND', 'Orang tidak ditemukan.');
  if (o.peran === 'principal') throw CC.galat('VALIDATION', 'Principal sudah memiliki akses penuh; tidak perlu dijadikan anggota.');
  var tb = { proyek: 'projects', offering: 'offerings', topik: 'topics' }[row.targetJenis], tg = CC.ambil(tb, row.targetId);
  if (!tg || tg.dihapusPada) throw CC.galat('NOT_FOUND', 'Tujuan keanggotaan tidak ditemukan.');
  var hasil = {};
  return CC.env.lock(function () {
    var ada = CC.semua('memberships').filter(function (m) { return m.personId === row.personId && m.targetJenis === row.targetJenis && m.targetId === row.targetId; })[0];
    if (ada) row.memberId = ada.memberId; else { row.dibuat = CC.u.stempel(); row.dibuatOleh = ctx.me.personId; }
    CC.simpanBaris('memberships', row, hasil); return hasil;
  });
} });
aksi('anggota.hapus', { roles: P, tulis: true, fn: function (ctx, p) {
  if (!CC.ambil('memberships', p.memberId)) throw CC.galat('NOT_FOUND', 'Keanggotaan tidak ditemukan.');
  var hasil = {}; return CC.env.lock(function () { CC.hapusBaris('memberships', p.memberId, hasil); return hasil; });
} });

/* ---- pemindahan data Projects & Team (PRD 13.3): status kerja, penanggung jawab, cakupan → memberships, assignee → task_assignments */
CC.principalUtama = function () { var x = CC.semua('people').filter(function (o) { return o.peran === 'principal' && CC.u.bool(o.aktif); })[0]; return x ? x.personId : ''; };
aksi('proyek.usulan', { roles: P, fn: function () {
  var pu = CC.principalUtama(), tbl = { proyek: 'projects', offering: 'offerings' }, mb = CC.semua('memberships'), asg = CC.semua('task_assignments'), anggota = [];
  var proyek = CC.aktif('projects').map(function (p) {
    var arsip = CC.u.bool(p.arsip);
    return { projectId: p.projectId, nama: p.nama, arsip: arsip, statusKerja: p.statusKerja, usulStatus: p.statusKerja || (arsip ? '' : 'Aktif'), perluKonfirmasi: !p.statusKerja && arsip, pjId: p.pjId, usulPj: p.pjId || pu };
  });
  CC.semua('people').forEach(function (o) { CC.u.arr(o.cakupan).forEach(function (c) {
    var jenis = /^OFR/.test(c) ? 'offering' : 'proyek', tg = CC.ambil(tbl[jenis], c);
    anggota.push({ personId: o.personId, nama: o.nama, targetJenis: jenis, targetId: c, namaTarget: tg ? (tg.nama || tg.semester || c) : '', yatim: !tg, sudahAda: mb.some(function (m) { return m.personId === o.personId && m.targetJenis === jenis && m.targetId === c; }) });
  }); });
  var tugas = CC.semua('tasks').filter(function (t) { return t.assigneeId && !asg.some(function (a) { return a.taskId === t.taskId; }); }).length;
  return { termigrasi: CC.timTermigrasi(), proyek: proyek, anggota: anggota, tugas: tugas };
} });
aksi('proyek.migrasi', { roles: P, tulis: true, fn: function (ctx, p) {
  var daftar = CC.u.arr(p.proyek), g = [];
  daftar.forEach(function (x) { if (x.statusKerja && CC.STATUS_KERJA.indexOf(x.statusKerja) < 0) g.push('Status kerja ' + x.projectId + ' tidak dikenal.'); if (x.pjId && !CC.ambil('people', x.pjId)) g.push('Penanggung jawab ' + x.projectId + ' tidak ditemukan.'); });
  if (g.length) throw CC.galat('VALIDATION', g.slice(0, 5).join(' '));
  var cad = CC.cadangkan(ctx.me, 'sebelum-migrasi-proyek');   // PRD 5.5
  var hasil = {}, n = { proyek: 0, anggota: 0, tugas: 0, lewat: 0 };
  CC.env.lock(function () {
    daftar.forEach(function (x) {
      var pr = CC.ambil('projects', x.projectId); if (!pr) return;
      var patch = { projectId: pr.projectId };
      if (!pr.statusKerja && x.statusKerja) patch.statusKerja = x.statusKerja;
      if (!pr.pjId && x.pjId) patch.pjId = x.pjId;
      if (Object.keys(patch).length > 1) { CC.simpanBaris('projects', patch, hasil); n.proyek++; }
    });
    var mb = CC.semua('memberships'), tbl = { proyek: 'projects', offering: 'offerings' };
    CC.semua('people').forEach(function (o) { if (o.peran === 'principal') return; CC.u.arr(o.cakupan).forEach(function (c) {
      var jenis = /^OFR/.test(c) ? 'offering' : 'proyek';
      if (!CC.ambil(tbl[jenis], c)) { n.lewat++; return; }   // id yatim dilaporkan, tidak dibuat
      if (mb.some(function (m) { return m.personId === o.personId && m.targetJenis === jenis && m.targetId === c; })) return;
      mb.push(CC.simpanBaris('memberships', { personId: o.personId, targetJenis: jenis, targetId: c, peranTim: 'Kontributor', dibuat: CC.u.stempel(), dibuatOleh: ctx.me.personId }, hasil)); n.anggota++;
    }); });
    var asg = CC.semua('task_assignments');
    CC.semua('tasks').forEach(function (t) { if (t.assigneeId && !asg.some(function (a) { return a.taskId === t.taskId; })) { CC.simpanBaris('task_assignments', { taskId: t.taskId, personId: t.assigneeId, peran: 'Owner', dibuat: CC.u.stempel() }, hasil); n.tugas++; } });
    CC.simpanBaris('settings', { kunci: 'MIGRASI_PROYEK', nilai: CC.u.hariIni(), keterangan: 'Pemindahan data Projects & Team (v1.6.0) sudah dijalankan; people.cakupan tidak dibaca lagi.' }, hasil);
  });
  hasil.ringkas = { proyek: n.proyek, anggota: n.anggota, tugas: n.tugas, yatim: n.lewat, cadangan: cad.nama };
  return hasil;
} });

/* ---------------------------------------------------------------- RESEARCH LIBRARY (v1.7.0, PRD 2.3 Bab 8)
 * Dimulai dari topik. Peran paper P1-P5 disimpan per pasangan paper-topik (relations.peran), status baca
 * To Read → Reading → Extracted → Synthesized dengan syarat, hubungan antarpaper wajib berjenis dan beralasan,
 * sintesis tidak pernah ditimpa (versi baru), usulan kata kunci baru tersimpan setelah disetujui. */
CC.adaIsi = function (v) { var s = CC.teksNilai(v).trim(); return s !== '' && s !== CC.KOSONG; };
CC.intiKurang = function (p) { return CC.KOLOM_INTI_EKSTRAKSI.filter(function (k) { return !CC.adaIsi(p[k[0]]); }).map(function (k) { return k[1]; }); };
CC.relasiPaperTopik = function (paperId, topicId) { return CC.semua('relations').filter(function (r) { return r.dariJenis === 'papers' && r.keJenis === 'topics' && (!paperId || r.dariId === paperId) && (!topicId || r.keId === topicId); }); };
CC.paperDiTopik = function (topicId) { var ids = {}; CC.relasiPaperTopik('', topicId).forEach(function (r) { ids[r.dariId] = 1; }); return ids; };
CC.dalamSintesis = function (paperId) { return CC.semua('syntheses').some(function (s) { return CC.u.arr(s.dasar).indexOf(paperId) > -1; }); };
CC.cekStatusBaca = function (p, baru) {   // '' = boleh; syarat dicek kumulatif hanya saat status naik
  var a = CC.STATUS_BACA.indexOf(p.statusBaca || 'To Read'), b = CC.STATUS_BACA.indexOf(baru);
  if (b < 0) return 'Status baca tidak dikenal.';
  if (b <= a) return '';
  if (b >= 2) { var k = CC.intiKurang(p); if (k.length) return 'Extracted memerlukan kolom inti lembar ekstraksi terisi. Belum diisi: ' + k.join(', ') + '.'; }
  if (b >= 3 && !CC.dalamSintesis(p.paperId)) return 'Synthesized berarti paper sudah dirujuk dalam salah satu versi sintesis topik. Pilih paper ini sebagai dasar sintesis dulu.';
  return '';
};
CC.kunciJudulSaja = function (j) { return String(j || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); };
CC.normKataKunci = function (v) { var o = {}; CC.u.arr(v).forEach(function (k) { k = String(k).toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, ' ').trim(); if (k) o[k] = 1; }); return o; };
CC.jaccard = function (a, b) {   // J(a,b) = n(Ka ∩ Kb) / n(Ka ∪ Kb)   (PRD 2.3 persamaan eqJaccard)
  var sama = Object.keys(a).filter(function (k) { return b[k]; }), gab = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { gab[k] = 1; });
  var n = Object.keys(gab).length; return { j: n ? sama.length / n : 0, sama: sama, nSama: sama.length, nGabung: n };
};
CC.ambangKataKunci = function () { var s = CC.semua('settings').filter(function (x) { return x.kunci === 'AMBANG_KATA_KUNCI'; })[0], v = s ? String(s.nilai).replace(',', '.').trim() : ''; return v !== '' && !isNaN(Number(v)) ? Number(v) : null; };
CC.cekTopik = function (me, topicId) {
  var t = CC.ambil('topics', topicId); if (!t) throw CC.galat('NOT_FOUND', 'Topik tidak ditemukan.');
  if (!CC.bolehTulisTopik(CC.peranTopik(me, topicId))) throw CC.galat('FORBIDDEN', 'Anda hanya dapat menulis di topik tempat Anda menjadi kontributor.');
  return t;
};
CC.cekPaperTulis = function (me, paperId) {   // Asdos: paper harus berada di topik tempat ia kontributor
  if (me.peran === 'principal') return;
  var ok = CC.relasiPaperTopik(paperId).some(function (r) { return CC.bolehTulisTopik(CC.peranTopik(me, r.keId)); });
  if (!ok) throw CC.galat('FORBIDDEN', 'Paper ini tidak berada di topik tempat Anda menjadi kontributor.');
};
CC.tautTopik = function (paperId, topicId, peran, me, hasil) {   // relasi paper–topik; peran undefined = tidak diubah
  if (peran && !CC.PERAN_PAPER[peran]) throw CC.galat('VALIDATION', 'Peran paper hanya P1 sampai P5.');
  var ada = CC.relasiPaperTopik(paperId, topicId)[0];
  if (ada) { if (peran !== undefined && ada.peran !== peran) CC.simpanBaris('relations', { relId: ada.relId, peran: peran || '' }, hasil); return; }
  CC.simpanBaris('relations', { dariJenis: 'papers', dariId: paperId, keJenis: 'topics', keId: topicId, jenis: 'topik', alasan: '', peran: peran || '', dibuatOleh: me.personId, dibuat: CC.u.stempel() }, hasil);
};
CC.tautProyekTopik = function (topicId, projectId, me, hasil) {
  if (CC.semua('relations').some(function (r) { return r.dariJenis === 'topics' && r.dariId === topicId && r.keJenis === 'projects' && r.keId === projectId; })) return;
  CC.simpanBaris('relations', { dariJenis: 'topics', dariId: topicId, keJenis: 'projects', keId: projectId, jenis: 'proyek', alasan: '', peran: '', dibuatOleh: me.personId, dibuat: CC.u.stempel() }, hasil);
};
aksi('topik.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}, lama = row.topicId ? CC.ambil('topics', row.topicId) : null, g = {};
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (row.kode !== undefined) row.kode = g.kode = String(row.kode || '').trim().toUpperCase();
  var v = CC.validasi('topics', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  if (CC.semua('topics').some(function (t) { return t.topicId !== g.topicId && String(t.kode).toUpperCase() === g.kode; })) throw CC.galat('VALIDATION', 'Kode ' + g.kode + ' sudah dipakai topik lain.', { kode: 'Kode sudah dipakai.' });
  if (g.domainId && !CC.ambil('domains', g.domainId)) throw CC.galat('VALIDATION', 'Bidang tidak ditemukan.', { domainId: 'Tidak ditemukan.' });
  var hasil = {};
  return CC.env.lock(function () {
    if (!lama) { row.urutan = row.urutan || CC.semua('topics').length + 1; row.dibuatOleh = ctx.me.personId; }
    var t = CC.simpanBaris('topics', row, hasil);
    if (p.projectIds !== undefined) {
      var mau = {}; CC.u.arr(p.projectIds).forEach(function (id) { if (CC.ambil('projects', id)) mau[id] = 1; });
      CC.semua('relations').forEach(function (r) { if (r.dariJenis === 'topics' && r.dariId === t.topicId && r.keJenis === 'projects') { if (!mau[r.keId]) CC.hapusBaris('relations', r.relId, hasil); else delete mau[r.keId]; } });
      Object.keys(mau).forEach(function (id) { CC.tautProyekTopik(t.topicId, id, ctx.me, hasil); });
    }
    hasil.topicId = t.topicId; return hasil;
  });
} });
aksi('paper.statusBaca', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var x = CC.ambil('papers', p.paperId); if (!x) throw CC.galat('NOT_FOUND', 'Paper tidak ditemukan.');
  CC.cekPaperTulis(ctx.me, x.paperId);
  var e = CC.cekStatusBaca(x, p.statusBaca); if (e) throw CC.galat('VALIDATION', e, { statusBaca: e });
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('papers', { paperId: x.paperId, statusBaca: p.statusBaca }, hasil); return hasil; });
} });
aksi('paper.topik', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var x = CC.ambil('papers', p.paperId); if (!x) throw CC.galat('NOT_FOUND', 'Paper tidak ditemukan.');
  CC.cekTopik(ctx.me, p.topicId);
  var hasil = {};
  return CC.env.lock(function () {
    if (p.lepas) { CC.relasiPaperTopik(x.paperId, p.topicId).forEach(function (r) { CC.hapusBaris('relations', r.relId, hasil); }); return hasil; }
    CC.tautTopik(x.paperId, p.topicId, p.peran, ctx.me, hasil); return hasil;
  });
} });
aksi('relasi.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var a = CC.ambil('papers', p.dariId), b = CC.ambil('papers', p.keId), alasan = String(p.alasan || '').trim();
  if (!a || !b) throw CC.galat('VALIDATION', 'Kedua paper wajib dipilih.');
  if (a.paperId === b.paperId) throw CC.galat('VALIDATION', 'Paper tidak dapat dihubungkan dengan dirinya sendiri.');
  if (CC.JENIS_HUBUNGAN.indexOf(p.jenis) < 0) throw CC.galat('VALIDATION', 'Jenis hubungan wajib dipilih.', { jenis: 'Wajib.' });
  if (!alasan || alasan === CC.KOSONG) throw CC.galat('VALIDATION', 'Alasan hubungan wajib diisi. Garis tanpa alasan tidak disimpan.', { alasan: 'Wajib.' });
  CC.cekPaperTulis(ctx.me, a.paperId);
  if (CC.semua('relations').some(function (r) { return r.dariJenis === 'papers' && r.keJenis === 'papers' && r.jenis === p.jenis && ((r.dariId === a.paperId && r.keId === b.paperId) || (r.dariId === b.paperId && r.keId === a.paperId)); })) throw CC.galat('VALIDATION', 'Hubungan berjenis sama antara dua paper ini sudah ada.');
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('relations', { dariJenis: 'papers', dariId: a.paperId, keJenis: 'papers', keId: b.paperId, jenis: p.jenis, alasan: alasan.slice(0, 1000), peran: '', dibuatOleh: ctx.me.personId, dibuat: CC.u.stempel() }, hasil); return hasil; });
} });
aksi('relasi.hapus', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var r = CC.ambil('relations', p.relId); if (!r) throw CC.galat('NOT_FOUND', 'Hubungan tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && r.dibuatOleh !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Hanya principal atau pembuat hubungan yang dapat menghapusnya.');
  var hasil = {}; return CC.env.lock(function () { CC.hapusBaris('relations', r.relId, hasil); return hasil; });
} });
aksi('relasi.usulKataKunci', { roles: SEMUA, fn: function (ctx, p) {
  var t = CC.ambil('topics', p.topicId); if (!t) throw CC.galat('NOT_FOUND', 'Topik tidak ditemukan.');
  if (!CC.peranTopik(ctx.me, t.topicId)) throw CC.galat('FORBIDDEN', 'Topik ini tidak ditugaskan kepada Anda.');
  var ids = CC.paperDiTopik(t.topicId), ps = CC.semua('papers').filter(function (x) { return ids[x.paperId] && !CC.u.bool(x.arsip); }), ambang = CC.ambangKataKunci(), out = [];
  var ada = {}; CC.semua('relations').forEach(function (r) { if (r.dariJenis === 'papers' && r.keJenis === 'papers' && r.jenis === 'Kata kunci sama') { ada[r.dariId + '|' + r.keId] = ada[r.keId + '|' + r.dariId] = 1; } });
  var kk = ps.map(function (x) { return { p: x, k: CC.normKataKunci(x.kataKunci) }; }).filter(function (x) { return Object.keys(x.k).length; });
  for (var i = 0; i < kk.length; i++) for (var j = i + 1; j < kk.length; j++) {
    var a = kk[i], b = kk[j]; if (ada[a.p.paperId + '|' + b.p.paperId]) continue;
    var r = CC.jaccard(a.k, b.k); if (!r.nSama || (ambang !== null && r.j < ambang)) continue;
    out.push({ dariId: a.p.paperId, keId: b.p.paperId, j: Math.round(r.j * 1000) / 1000, nSama: r.nSama, nGabung: r.nGabung, sama: r.sama });
  }
  out.sort(function (x, y) { return y.j - x.j; });
  return { ambang: ambang, dihitung: kk.length, tanpaKataKunci: ps.length - kk.length, usulan: out.slice(0, 200) };
} });
aksi('sintesis.simpanVersi', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = CC.cekTopik(ctx.me, p.topicId), isi = String(p.isi || '').trim();
  if (!isi) throw CC.galat('VALIDATION', 'Isi sintesis wajib diisi.', { isi: 'Wajib.' });
  var diT = CC.paperDiTopik(t.topicId), dasar = CC.u.arr(p.dasar).filter(function (id, i, a) { return a.indexOf(id) === i; });
  var asing = dasar.filter(function (id) { return !diT[id]; }); if (asing.length) throw CC.galat('VALIDATION', 'Paper dasar harus berada di topik ini: ' + asing.join(', ') + '.');
  var hasil = { naik: [], belumEkstraksi: [], belumVerifikasi: [] };
  return CC.env.lock(function () {
    var v = CC.semua('syntheses').filter(function (s) { return s.topicId === t.topicId; }).reduce(function (m, s) { return Math.max(m, Number(s.versi) || 0); }, 0) + 1;
    var s = CC.simpanBaris('syntheses', { topicId: t.topicId, versi: v, isi: isi.slice(0, 40000), dasar: dasar, catatanDasar: String(p.catatanDasar || '').slice(0, 500), dibuatOleh: ctx.me.personId, dibuat: CC.u.stempel() }, hasil);
    dasar.forEach(function (id) {   // PRD Tabel statusBaca: Synthesized = sudah dirujuk dalam versi sintesis
      var x = CC.ambil('papers', id); if (!x) return;
      if (x.verification !== 'terverifikasi') hasil.belumVerifikasi.push(id);
      if (x.statusBaca === 'Extracted') { CC.simpanBaris('papers', { paperId: id, statusBaca: 'Synthesized' }, hasil); hasil.naik.push(id); }
      else if (x.statusBaca !== 'Synthesized') hasil.belumEkstraksi.push(id);
    });
    hasil.sintesisId = s.sintesisId; hasil.versi = v; return hasil;
  });
} });
aksi('ide.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}, lama = row.ideId ? CC.ambil('research_ideas', row.ideId) : null, g = {};
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  if (!g.status) g.status = row.status = 'Mentah';
  CC.cekTopik(ctx.me, g.topicId);
  var v = CC.validasi('research_ideas', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  if (row.paperIds !== undefined) { var diT = CC.paperDiTopik(g.topicId); row.paperIds = CC.u.arr(row.paperIds).filter(function (id) { return diT[id]; }); }
  delete row.projectId;   // tautan proyek hanya lewat ide.jadikanProyek
  var hasil = {};
  return CC.env.lock(function () { if (!lama) { row.dibuatOleh = ctx.me.personId; row.sumber = row.sumber || 'Ide sendiri'; } CC.simpanBaris('research_ideas', row, hasil); return hasil; });
} });
aksi('ide.jadikanProyek', { roles: P, tulis: true, fn: function (ctx, p) {
  var i = CC.ambil('research_ideas', p.ideId); if (!i) throw CC.galat('NOT_FOUND', 'Ide tidak ditemukan.');
  if (i.status !== 'Jadi proposal') throw CC.galat('VALIDATION', 'Hanya ide berstatus Jadi proposal yang dapat dijadikan proyek.');
  if (i.projectId && CC.ambil('projects', i.projectId)) throw CC.galat('VALIDATION', 'Ide ini sudah menjadi proyek ' + i.projectId + '.');
  var hasil = {};
  return CC.env.lock(function () {
    var pr = CC.simpanBaris('projects', { jenis: 'riset', nama: String(i.judul).slice(0, 200), tujuan: i.isi || '', status: 'Aktif', statusKerja: 'Aktif', pjId: ctx.me.personId, dibuatOleh: ctx.me.personId, modulAktif: CC.MODUL.riset, dibuat: CC.u.hariIni() }, hasil);
    CC.simpanBaris('research_ideas', { ideId: i.ideId, projectId: pr.projectId }, hasil);
    if (i.topicId) CC.tautProyekTopik(i.topicId, pr.projectId, ctx.me, hasil);
    hasil.projectId = pr.projectId; return hasil;
  });
} });
aksi('paper.imporCsv', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = CC.cekTopik(ctx.me, p.topicId), st = p.statusAwal || 'To Read', baris = CC.u.arr(p.baris);
  if (['To Read', 'Reading'].indexOf(st) < 0) throw CC.galat('VALIDATION', 'Status awal impor hanya To Read atau Reading. Extracted memerlukan lembar ekstraksi terisi.');
  if (!baris.length) throw CC.galat('VALIDATION', 'Tidak ada baris untuk diimpor.');
  if (baris.length > 500) throw CC.galat('VALIDATION', 'Maksimal 500 baris per impor. Pecah berkasnya.');
  var hasil = { baru: 0, ganda: 0, galat: [] };
  return CC.env.lock(function () {
    var doi = {}, judul = {};
    CC.semua('papers').forEach(function (x) { var d = CC.u.normDoi(x.doi); if (d) doi[d] = x.paperId; var j = CC.kunciJudulSaja(x.title); if (j) judul[j] = x.paperId; });
    baris.forEach(function (r, i) {
      var title = String(r.title || '').trim().slice(0, 500); if (!title) { hasil.galat.push('Baris ' + (i + 2) + ': judul kosong.'); return; }
      var d = CC.u.normDoi(r.doi), j = CC.kunciJudulSaja(title), sama = (d && doi[d]) || judul[j];
      if (sama) { hasil.ganda++; CC.tautTopik(sama, t.topicId, undefined, ctx.me, hasil); return; }   // paper lama cukup ditautkan ke topik
      var th = parseInt(r.year, 10), url = String(r.url || '').trim();
      var row = { title: title, authors: String(r.authors || '').slice(0, 2000), year: th >= 1900 && th <= 2100 ? String(th) : '', venue: String(r.venue || '').slice(0, 300), doi: d, url: /^https?:\/\//i.test(url) ? url : '',
        abstrak: String(r.abstrak || '').slice(0, 20000), kataKunci: CC.u.arr(r.kataKunci).map(String).slice(0, 40), statusBaca: st, verification: 'belum', asal: 'Impor CSV', jenisStudi: '', dibuatOleh: ctx.me.personId };
      var x = CC.simpanBaris('papers', row, hasil); if (d) doi[d] = x.paperId; judul[j] = x.paperId;
      CC.tautTopik(x.paperId, t.topicId, '', ctx.me, hasil); hasil.baru++;
    });
    return hasil;
  });
} });

/* ---- pemindahan data Library lama (PRD 13.3, Tabel petaLit): readStatus → statusBaca dan theme → topik, disetujui per baris */
CC.usulStatusBaca = function (x) {
  var r = String(x.readStatus || '').toLowerCase();
  if (/sudah|selesai/.test(r)) return CC.intiKurang(x).length ? { s: 'Reading', catatan: 'Sudah dibaca, tetapi kolom inti ekstraksi belum lengkap' } : { s: 'Extracted', catatan: 'Sudah dibaca dan kolom inti terisi' };
  if (/sedang/.test(r)) return { s: 'Reading', catatan: '' };
  return { s: 'To Read', catatan: r ? '' : 'Status lama kosong' };
};
CC.kodeUsul = function (teks, dipakai) {
  var k = String(teks || '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 6) || 'TPK', c = k, n = 2;
  while (dipakai[c]) c = k + (n++); dipakai[c] = 1; return c;
};
aksi('library.usulan', { roles: P, fn: function () {
  var dipakai = {}; CC.semua('topics').forEach(function (t) { dipakai[String(t.kode).toUpperCase()] = 1; });
  var adaTopik = {}; CC.relasiPaperTopik().forEach(function (r) { adaTopik[r.dariId] = 1; });
  var tema = {}, tanpa = 0;
  CC.semua('project_papers').forEach(function (l) {
    var k = CC.normTeks(l.theme); if (!k) return;
    var x = tema[k] = tema[k] || { kunci: k, teks: String(l.theme).trim(), paper: {}, proyek: {} };
    x.paper[l.paperId] = 1; x.proyek[l.projectId] = 1;
  });
  var paper = CC.semua('papers').filter(function (x) { return !x.statusBaca; }).map(function (x) { var u = CC.usulStatusBaca(x); return { paperId: x.paperId, judul: x.title, lama: x.readStatus || '', usul: u.s, catatan: u.catatan, intiKurang: CC.intiKurang(x) }; });
  CC.semua('papers').forEach(function (x) { if (!adaTopik[x.paperId] && !CC.semua('project_papers').some(function (l) { return l.paperId === x.paperId && CC.normTeks(l.theme); })) tanpa++; });
  return { termigrasi: CC.semua('settings').some(function (x) { return x.kunci === 'MIGRASI_LIBRARY' && x.nilai; }),
    tema: Object.keys(tema).map(function (k) { var x = tema[k]; return { kunci: k, teks: x.teks, nPaper: Object.keys(x.paper).length, proyek: Object.keys(x.proyek), kodeUsul: CC.kodeUsul(x.teks, dipakai) }; }),
    paper: paper, tanpaTopik: tanpa, topik: CC.semua('topics').map(function (t) { return { topicId: t.topicId, kode: t.kode, nama: t.nama }; }) };
} });
aksi('library.migrasi', { roles: P, tulis: true, fn: function (ctx, p) {
  var temaP = CC.u.arr(p.tema), paperP = CC.u.arr(p.paper), g = [], kodeDipakai = {};
  CC.semua('topics').forEach(function (t) { kodeDipakai[String(t.kode).toUpperCase()] = t.topicId; });
  temaP.forEach(function (t) {
    if (t.aksi === 'baru') { var kd = String(t.kode || '').trim().toUpperCase();
      if (!String(t.nama || '').trim()) g.push('Nama topik untuk tema "' + t.teks + '" wajib diisi.');
      if (!/^[A-Z0-9_-]{1,32}$/.test(kd)) g.push('Kode topik "' + kd + '" tidak valid.'); else if (kodeDipakai[kd]) g.push('Kode ' + kd + ' sudah dipakai.'); else kodeDipakai[kd] = 'baru'; }
    if (t.aksi === 'gabung' && !CC.ambil('topics', t.topicId)) g.push('Topik tujuan untuk tema "' + t.teks + '" tidak ditemukan.');
  });
  paperP.forEach(function (x) { if (CC.STATUS_BACA.indexOf(x.statusBaca) < 0) g.push('Status baca ' + x.paperId + ' tidak dikenal.'); });
  if (g.length) throw CC.galat('VALIDATION', g.slice(0, 5).join(' '));
  var cad = CC.cadangkan(ctx.me, 'sebelum-migrasi-library');   // PRD 5.5
  var hasil = {}, n = { topik: 0, tautan: 0, paper: 0, turun: 0 };
  CC.env.lock(function () {
    var peta = {};
    temaP.forEach(function (t) {
      if (t.aksi === 'gabung') peta[t.kunci] = t.topicId;
      else if (t.aksi === 'baru') { var tp = CC.simpanBaris('topics', { kode: String(t.kode).trim().toUpperCase(), nama: String(t.nama).trim().slice(0, 200), pertanyaanRiset: '', urutan: CC.semua('topics').length + 1, dibuatOleh: ctx.me.personId }, hasil); peta[t.kunci] = tp.topicId; n.topik++; }
    });
    CC.semua('project_papers').forEach(function (l) {
      var tid = peta[CC.normTeks(l.theme)]; if (!tid || !CC.ambil('papers', l.paperId)) return;
      if (!CC.relasiPaperTopik(l.paperId, tid).length) { CC.tautTopik(l.paperId, tid, '', ctx.me, hasil); n.tautan++; }   // peran dikosongkan (P?): skala lama tidak dipetakan otomatis
      if (CC.ambil('projects', l.projectId)) CC.tautProyekTopik(tid, l.projectId, ctx.me, hasil);
    });
    paperP.forEach(function (x) {
      var pp = CC.ambil('papers', x.paperId); if (!pp || pp.statusBaca) return;
      var s = x.statusBaca; if (CC.STATUS_BACA.indexOf(s) >= 2 && CC.intiKurang(pp).length) { s = 'Reading'; n.turun++; }
      if (s === 'Synthesized' && !CC.dalamSintesis(pp.paperId)) { s = 'Extracted'; n.turun++; }
      CC.simpanBaris('papers', { paperId: pp.paperId, statusBaca: s }, hasil); n.paper++;
    });
    CC.simpanBaris('settings', { kunci: 'MIGRASI_LIBRARY', nilai: CC.u.hariIni(), keterangan: 'Pemindahan data Research Library (v1.7.0) sudah dijalankan.' }, hasil);
  });
  hasil.ringkas = { topikBaru: n.topik, tautan: n.tautan, paper: n.paper, diturunkan: n.turun, cadangan: cad.nama };
  return hasil;
} });

/* ---- Team Workspace: submission & review (F-18) */
aksi('submission.ajukan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var t = CC.ambil('tasks', p.taskId); if (!t) throw CC.galat('NOT_FOUND', 'Tugas tidak ditemukan.');
  if (ctx.me.peran !== 'principal' && t.assigneeId !== ctx.me.personId && !CC.semua('task_assignments').some(function (a) { return a.taskId === t.taskId && a.personId === ctx.me.personId; })) throw CC.galat('FORBIDDEN', 'Anda hanya dapat mengumpulkan tugas sendiri.');
  if (!String(p.tautan || '').trim() && !String(p.catatan || '').trim()) throw CC.galat('VALIDATION', 'Isi tautan hasil atau catatan.', { tautan: 'Isi tautan atau catatan.' });
  var hasil = {};
  return CC.env.lock(function () {
    var s = CC.simpanBaris('submissions', { taskId: t.taskId, personId: ctx.me.peran === 'principal' ? (t.assigneeId || ctx.me.personId) : ctx.me.personId, tautan: p.tautan || '', catatan: p.catatan || '', status: 'Diajukan', diajukan: CC.u.stempel() }, hasil);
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
  CC.cekOffering(ctx.me, o.offeringId, true);   // v1.9.0: keanggotaan offering, bukan cakupan lama
  if (CC.versiRps(o.offeringId)) throw CC.galat('VALIDATION', 'Daftar pertemuan lama sudah dipindahkan ke RPS Planned vs Actual dan tidak diubah lagi.');
  var daftar = CC.u.arr(o.pertemuan).slice(), i = Number(p.indeks);
  if (!(i >= 0 && i < daftar.length)) throw CC.galat('VALIDATION', 'Pertemuan tidak ditemukan.');
  var izin = ctx.me.peran === 'principal' ? null : ['status', 'catatan'];
  Object.keys(p.patch || {}).forEach(function (k) { if (!izin || izin.indexOf(k) > -1) daftar[i][k] = p.patch[k]; });
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('offerings', { offeringId: o.offeringId, pertemuan: daftar }, hasil); return hasil; });
} });

/* ================================================================ v1.8.0 TEACHING OPS (PRD 2.3 Bab 9)
 * Rencana (rps_plan) dan yang terjadi di kelas (meeting_actual) disimpan terpisah. Rencana tidak pernah diubah:
 * perubahan RPS = versi baru. Berkas tidak ditimpa: unggahan bernama sama = versi berikutnya.
 * Asdos (keanggotaan offering Kontributor) boleh mengisi aktual, materi, dan Adaptation Log; tidak boleh mengubah rencana,
 * membaca kunci jawaban, atau membaca data individu mahasiswa. Semua diperiksa di server (keputusan A5, B7). */
CC.nilaiSetelan = function (k) { var s = CC.semua('settings').filter(function (x) { return x.kunci === k; })[0]; var v = s ? String(s.nilai || '').trim() : ''; return v === '' ? null : Number(String(v).replace(',', '.')); };
CC.peranOffering = function (me, oid) {
  if (me.peran === 'principal') return 'Principal';
  return CC.cakupan(me, CC.dataAkses()).offering[oid] || '';
};
CC.cekOffering = function (me, oid, tulis) {
  var o = CC.ambil('offerings', oid); if (!o) throw CC.galat('NOT_FOUND', 'Offering tidak ditemukan.');
  var r = CC.peranOffering(me, oid);
  if (!r) throw CC.galat('FORBIDDEN', 'Offering ini tidak ditugaskan kepada Anda.');
  if (tulis && r === 'Peninjau') throw CC.galat('FORBIDDEN', 'Peninjau hanya dapat melihat offering ini.');
  return o;
};
CC.versiRps = function (oid) { var v = 0; CC.semua('rps_plan').forEach(function (r) { if (r.offeringId === oid && Number(r.versiRps) > v) v = Number(r.versiRps); }); return v; };
CC.rpsAktif = function (oid) { var v = CC.versiRps(oid); return CC.semua('rps_plan').filter(function (r) { return r.offeringId === oid && Number(r.versiRps) === v; }).sort(function (a, b) { return a.minggu - b.minggu; }); };
CC.aktualMinggu = function (oid, m) { return CC.semua('meeting_actual').filter(function (a) { return a.offeringId === oid && Number(a.minggu) === Number(m); })[0] || null; };
CC.rencanaMinggu = function (oid, m) { return CC.rpsAktif(oid).filter(function (r) { return Number(r.minggu) === Number(m); })[0] || null; };
CC.bacaBarisRps = function (baris) {
  baris = CC.u.arr(baris); var g = [], lihat = {};
  if (!baris.length) g.push('Isi minimal satu minggu.');
  if (baris.length > 32) g.push('Maksimal 32 minggu.');
  var out = baris.map(function (b, i) {
    var m = Number(b.minggu || i + 1), r = { minggu: m, tanggalRencana: String(b.tanggalRencana || '').trim().slice(0, 10), materiRencana: String(b.materiRencana || '').trim().slice(0, 2000), subCpmk: String(b.subCpmk || '').trim().slice(0, 200), metode: String(b.metode || '').trim().slice(0, 300) };
    if (!(m >= 1 && m <= 32 && Math.floor(m) === m)) g.push('Minggu baris ' + (i + 1) + ' harus 1 sampai 32.');
    else if (lihat[m]) g.push('Minggu ' + m + ' ganda.'); lihat[m] = 1;
    if (r.tanggalRencana && !CC.u.isoTanggal(r.tanggalRencana)) g.push('Tanggal minggu ' + m + ' harus YYYY-MM-DD.');
    return r;
  });
  if (g.length) throw CC.galat('VALIDATION', g.slice(0, 5).join(' '));
  return out;
};
CC.simpanRps = function (oid, baris, versi, catatan, me, hasil) {
  var kini = CC.u.stempel();
  baris.forEach(function (b) { CC.simpanBaris('rps_plan', { offeringId: oid, versiRps: versi, minggu: b.minggu, tanggalRencana: b.tanggalRencana, materiRencana: b.materiRencana, subCpmk: b.subCpmk, metode: b.metode, catatanVersi: catatan || '', dibuat: kini, dibuatOleh: me.personId }, hasil); });
};
aksi('rps.impor', { roles: P, tulis: true, fn: function (ctx, p) {
  var o = CC.cekOffering(ctx.me, p.offeringId, true);
  if (CC.versiRps(o.offeringId)) throw CC.galat('VALIDATION', 'Offering ini sudah punya RPS. Perubahan dicatat sebagai versi baru agar rencana lama tetap tersimpan.');
  var b = CC.bacaBarisRps(p.baris), hasil = {};
  return CC.env.lock(function () { CC.simpanRps(o.offeringId, b, 1, p.catatanVersi || 'Versi awal', ctx.me, hasil); hasil.versi = 1; return hasil; });
} });
aksi('rps.versiBaru', { roles: P, tulis: true, fn: function (ctx, p) {
  var o = CC.cekOffering(ctx.me, p.offeringId, true), v = CC.versiRps(o.offeringId);
  if (!v) throw CC.galat('VALIDATION', 'Offering ini belum punya RPS. Gunakan impor RPS lebih dulu.');
  if (!String(p.catatanVersi || '').trim()) throw CC.galat('VALIDATION', 'Tuliskan alasan atau catatan versi baru.', { catatanVersi: 'Wajib diisi.' });
  var b = CC.bacaBarisRps(p.baris), hasil = {};
  return CC.env.lock(function () { CC.simpanRps(o.offeringId, b, v + 1, String(p.catatanVersi).trim().slice(0, 500), ctx.me, hasil); hasil.versi = v + 1; return hasil; });
} });
CC.KOLOM_AKTUAL = ['tanggal', 'materiAktual', 'status', 'aktivitas', 'pre', 'post', 'perubahan', 'alasan', 'tindakLanjut', 'catatan'];
aksi('pertemuan.simpanAktual', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var o = CC.cekOffering(ctx.me, p.offeringId, true), m = Number(p.minggu), rc = CC.rencanaMinggu(o.offeringId, m);
  if (!rc) throw CC.galat('VALIDATION', 'Minggu ' + (p.minggu || '') + ' tidak ada di RPS yang berlaku.');
  var lama = CC.aktualMinggu(o.offeringId, m), row = {}, g = {};
  Object.keys(p.row || {}).forEach(function (k) { if (CC.KOLOM_AKTUAL.indexOf(k) > -1) row[k] = typeof p.row[k] === 'string' ? p.row[k].trim().slice(0, 4000) : p.row[k]; });   // kolom rencana tidak dapat diubah lewat aksi ini
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  g.offeringId = o.offeringId; if (!g.status) g.status = row.status = 'Menunggu';
  var v = CC.validasi('meeting_actual', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var hasil = {};
  return CC.env.lock(function () {
    if (lama) row.actualId = lama.actualId; else { row.offeringId = o.offeringId; row.minggu = m; row.asal = 'Input'; }
    row.planId = rc.planId; row.diisiOleh = ctx.me.personId;
    var a = CC.simpanBaris('meeting_actual', row, hasil);
    if ((g.status === 'Disesuaikan' || g.status === 'Mundur') && !CC.semua('adaptation_log').some(function (l) { return l.actualId === a.actualId; })) {
      var bukti = String(g.pre || '') !== '' || String(g.post || '') !== '' ? 'Pre-test ' + (g.pre === '' || g.pre === undefined ? CC.KOSONG : g.pre) + ', post-test ' + (g.post === '' || g.post === undefined ? CC.KOSONG : g.post) : CC.KOSONG;
      CC.simpanBaris('adaptation_log', { offeringId: o.offeringId, planId: rc.planId, actualId: a.actualId, minggu: m, tanggal: g.tanggal || rc.tanggalRencana || '', materiRencana: rc.materiRencana, materiAktual: g.materiAktual || '', penyesuaian: g.status === 'Mundur' ? 'Penggeseran' : '', alasan: g.alasan, bukti: bukti, dampak: '', tindakLanjut: g.tindakLanjut || '', otomatis: 'TRUE', dibuatOleh: ctx.me.personId }, hasil);
      hasil.info = 'Tersimpan. Entri Adaptation Log dibuat otomatis; lengkapi bukti dan dampaknya di tab Evaluation.';
    }
    hasil.actualId = a.actualId; return hasil;
  });
} });
aksi('materi.unggahVersi', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var o = CC.cekOffering(ctx.me, p.offeringId, true), m = Number(p.minggu), rc = CC.rencanaMinggu(o.offeringId, m);
  if (!rc) throw CC.galat('VALIDATION', 'Minggu ' + (p.minggu || '') + ' tidak ada di RPS yang berlaku.');
  var akses = p.peran === 'Asesmen' ? (p.akses || 'Mahasiswa') : 'Mahasiswa';
  if (akses === 'Dosen' && ctx.me.peran !== 'principal') throw CC.galat('FORBIDDEN', 'Berkas khusus dosen (mis. kunci jawaban) hanya dapat diunggah principal.');
  var row = { offeringId: o.offeringId, minggu: m, peran: p.peran, nama: String(p.nama || '').trim().slice(0, 300), tautan: String(p.tautan || '').trim(), akses: akses, ket: String(p.ket || '').trim().slice(0, 1000) };
  var v = CC.validasi('materials', row); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var ak = CC.aktualMinggu(o.offeringId, m), sama = CC.semua('materials').filter(function (x) { return x.offeringId === o.offeringId && Number(x.minggu) === m && x.peran === row.peran && CC.normTeks(x.nama) === CC.normTeks(row.nama); });
  var hasil = {};
  return CC.env.lock(function () {
    row.planId = rc.planId; row.actualId = ak ? ak.actualId : ''; row.versi = sama.length + 1; row.dibuatOleh = ctx.me.personId;
    CC.simpanBaris('materials', row, hasil);
    if (sama.length) hasil.info = 'Tersimpan sebagai versi ' + row.versi + '. Versi sebelumnya tetap tersedia.';
    return hasil;
  });
} });
aksi('adaptasi.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var row = p.row || {}, lama = row.logId ? CC.ambil('adaptation_log', row.logId) : null, oid = lama ? lama.offeringId : row.offeringId;
  CC.cekOffering(ctx.me, oid, true);
  var izin = ['minggu', 'tanggal', 'materiRencana', 'materiAktual', 'penyesuaian', 'alasan', 'bukti', 'dampak', 'tindakLanjut'], bersih = {}, g = {};
  izin.forEach(function (k) { if (row[k] !== undefined) bersih[k] = typeof row[k] === 'string' ? row[k].trim().slice(0, 4000) : row[k]; });
  if (bersih.penyesuaian && CC.PENYESUAIAN.indexOf(bersih.penyesuaian) < 0) throw CC.galat('VALIDATION', 'Jenis penyesuaian tidak dikenal.', { penyesuaian: 'Tidak dikenal.' });
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(bersih).forEach(function (k) { g[k] = bersih[k]; }); g.offeringId = oid;
  var v = CC.validasi('adaptation_log', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  var hasil = {};
  return CC.env.lock(function () {
    if (lama) bersih.logId = lama.logId;
    else { bersih.offeringId = oid; bersih.dibuatOleh = ctx.me.personId; bersih.otomatis = '';
      var rc = bersih.minggu ? CC.rencanaMinggu(oid, bersih.minggu) : null, ak = bersih.minggu ? CC.aktualMinggu(oid, bersih.minggu) : null;
      bersih.planId = rc ? rc.planId : ''; bersih.actualId = ak ? ak.actualId : '';
      if (rc && !bersih.materiRencana) bersih.materiRencana = rc.materiRencana; }
    CC.simpanBaris('adaptation_log', bersih, hasil); return hasil;
  });
} });
/* Teaching Learning Analytics tiga level (Tabel levelAnalitik). Dihitung di server agar Asdos hanya menerima agregat. */
CC.statDistribusi = function (a) {
  a = a.filter(function (v) { return v !== null && v !== undefined && !isNaN(v); }).slice().sort(function (x, y) { return x - y; });
  if (!a.length) return null;
  var n = a.length, med = n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2, rt = CC.obe.rata(a);
  return { n: n, rerata: CC.obe.r(rt, 1), median: CC.obe.r(med, 1), min: a[0], maks: a[n - 1], sd: CC.obe.r(Math.sqrt(CC.obe.varPop(a)), 1) };   // simpangan baku populasi
};
aksi('ajar.analitik', { roles: SEMUA, fn: function (ctx, p) {
  var o = CC.cekOffering(ctx.me, p.offeringId, false), pr = ctx.me.peran === 'principal';
  var asm = CC.semua('assessments').filter(function (a) { return a.offeringId === o.offeringId && (!p.asesmenIds || CC.u.arr(p.asesmenIds).indexOf(a.asesmenId) > -1); });
  var hs = CC.semua('assessment_results').filter(function (h) { return h.offeringId === o.offeringId; });
  var an = CC.obe.analisis(asm, hs, CC.ambil('courses', o.courseId), {});
  var tau = CC.nilaiSetelan('AMBANG_KELAS'), K = CC.nilaiSetelan('AMBANG_PENDAMPINGAN'), Pg = CC.nilaiSetelan('AMBANG_PENGAYAAN');
  var diases = an.perSub.filter(function (s) { return s.butir; });
  var lv2 = diases.map(function (s) { return { kode: s.kode, deskripsi: s.deskripsi, diRps: s.diRps, butir: s.butir, n: s.n, capaian: s.capaian, tuntas: s.tuntas, tercapai: tau === null || s.tuntas === null ? null : s.tuntas >= tau }; });
  var lv1 = { nMahasiswa: an.nMahasiswa, nAsesmen: an.nAsesmen, ambang: an.ambang, tau: tau, subDiases: diases.length, subTercapai: tau === null ? null : lv2.filter(function (s) { return s.tercapai; }).length,
    distribusi: CC.statDistribusi(an.mahasiswa.map(function (m) { return m.persen; })), pgTanpaKunci: an.pgTanpaKunci };
  var prepost = CC.semua('meeting_actual').filter(function (a) { return a.offeringId === o.offeringId && String(a.pre) !== '' && String(a.post) !== ''; }).sort(function (a, b) { return a.minggu - b.minggu; })
    .map(function (a) { return { minggu: a.minggu, pre: Number(a.pre), post: Number(a.post), delta: CC.obe.r(Number(a.post) - Number(a.pre), 1) }; });
  var out = { level1: lv1, level2: lv2, prepost: prepost, ambangSetelan: { AMBANG_KELAS: tau, AMBANG_PENDAMPINGAN: K, AMBANG_PENGAYAAN: Pg }, level3: null };
  if (pr) out.level3 = an.mahasiswa.map(function (m) {   // Tabel kategoriMhs; ambang yang belum ditetapkan tidak dipakai untuk menilai
    var nb = m.bawah.length, nilaiS = Object.keys(m.perSub).map(function (k) { return m.perSub[k]; }), kat;
    if (!nilaiS.length) kat = 'Belum dinilai';
    else if (nb === 0) kat = Pg !== null && nilaiS.every(function (v) { return v >= Pg; }) ? 'Pengayaan' : 'Sesuai target';
    else if (K !== null && nb >= K) kat = 'Pendampingan';
    else if (nb <= 2) kat = 'Penguatan';
    else kat = 'Perlu ditinjau';   // tiga Sub-CPMK atau lebih di bawah ambang, sedangkan ambang pendampingan belum ditetapkan
    return { nim: m.nim, nama: m.nama, persen: m.persen, bawah: m.bawah, perSub: m.perSub, kategori: kat };
  });
  return out;
} });
/* Pemindahan offerings.pertemuan (v1.3.0) → rps_plan v1 + meeting_actual (Tabel peta), ditinjau per baris. */
CC.ajarTermigrasi = function () { return CC.semua('settings').some(function (x) { return x.kunci === 'MIGRASI_AJAR' && String(x.nilai || '').trim(); }); };
CC.usulStatusLama = function (s) { return s === 'Terlaksana' ? 'Sesuai' : s === 'Diganti' ? 'Disesuaikan' : 'Menunggu'; };
aksi('ajar.usulan', { roles: P, fn: function () {
  var out = { termigrasi: CC.ajarTermigrasi(), offering: [] };
  CC.semua('offerings').forEach(function (o) {
    var pt = CC.u.arr(o.pertemuan); if (!pt.length || CC.versiRps(o.offeringId)) return;
    var c = CC.ambil('courses', o.courseId) || {}, lihat = {};
    out.offering.push({ offeringId: o.offeringId, nama: [c.nama || o.courseId, o.kelas, o.semester].filter(String).join(' · '), nAsesmen: CC.semua('assessments').filter(function (a) { return a.offeringId === o.offeringId; }).length,
      pertemuan: pt.map(function (x, i) { x = x || {}; var m = Number(x.ke) || i + 1, ganda = !!lihat[m]; lihat[m] = 1;
        return { i: i, minggu: m, ganda: ganda, tanggal: x.tanggal || '', topik: x.topik || '', subCpmk: x.subCpmk || '', statusLama: x.status || 'Belum', catatan: x.catatan || '', usulStatus: CC.usulStatusLama(x.status), usulMateriAktual: x.status === 'Terlaksana' ? (x.topik || '') : '' }; }) });
  });
  return out;
} });
aksi('ajar.migrasi', { roles: P, tulis: true, fn: function (ctx, p) {
  var daftar = CC.u.arr(p.offering), g = [];
  daftar.forEach(function (x) {
    var o = CC.ambil('offerings', x.offeringId); if (!o) { g.push('Offering ' + x.offeringId + ' tidak ditemukan.'); return; }
    if (CC.versiRps(o.offeringId)) { g.push('Offering ' + o.offeringId + ' sudah punya RPS.'); return; }
    var pt = CC.u.arr(o.pertemuan), lihat = {};
    pt.forEach(function (q, i) { var m = Number((q || {}).ke) || i + 1; if (lihat[m]) g.push('Offering ' + o.offeringId + ': pertemuan ke-' + m + ' ganda. Perbaiki nomor pertemuannya dulu.'); lihat[m] = 1; if (m > 32) g.push('Offering ' + o.offeringId + ': pertemuan ke-' + m + ' melebihi 32.'); });
    CC.u.arr(x.pertemuan).forEach(function (q) { if (CC.STATUS_PERTEMUAN.indexOf(q.status) < 0) g.push('Status pertemuan tidak dikenal.'); if ((q.status === 'Disesuaikan' || q.status === 'Mundur') && !String(q.alasan || '').trim()) g.push('Offering ' + o.offeringId + ' minggu ' + (Number((pt[q.i] || {}).ke) || q.i + 1) + ': alasan wajib untuk status ' + q.status + '.'); });
  });
  if (g.length) throw CC.galat('VALIDATION', g.slice(0, 5).join(' '));
  var cad = CC.cadangkan(ctx.me, 'sebelum-migrasi-ajar');   // PRD 5.5
  var hasil = {}, n = { offering: 0, rencana: 0, aktual: 0, adaptasi: 0, asesmen: 0 };
  CC.env.lock(function () {
    var kini = CC.u.stempel();
    daftar.forEach(function (x) {
      var o = CC.ambil('offerings', x.offeringId), pt = CC.u.arr(o.pertemuan), pilih = {}, rencanaM = {};
      CC.u.arr(x.pertemuan).forEach(function (q) { pilih[q.i] = q; });
      pt.forEach(function (q, i) {
        q = q || {}; var m = Number(q.ke) || i + 1;
        var rc = CC.simpanBaris('rps_plan', { offeringId: o.offeringId, versiRps: 1, minggu: m, tanggalRencana: CC.u.isoTanggal(String(q.tanggal || '').slice(0, 10)) ? String(q.tanggal).slice(0, 10) : '', materiRencana: q.topik || '', subCpmk: q.subCpmk || '', metode: '', catatanVersi: 'Dipindahkan dari daftar pertemuan v1.3.0', dibuat: kini, dibuatOleh: ctx.me.personId }, hasil);
        rencanaM[m] = rc.planId; n.rencana++;
        var s = pilih[i] || { status: CC.usulStatusLama(q.status), materiAktual: q.status === 'Terlaksana' ? q.topik || '' : '', alasan: q.catatan || '' };
        if (s.status === 'Menunggu') return;
        var a = CC.simpanBaris('meeting_actual', { offeringId: o.offeringId, planId: rc.planId, minggu: m, tanggal: rc.tanggalRencana, materiAktual: String(s.materiAktual || '').trim() || (s.status === 'Sesuai' ? q.topik || '' : CC.KOSONG), status: s.status, alasan: String(s.alasan || '').trim(), catatan: q.catatan || '', asal: 'Pemindahan v1.3.0', diisiOleh: ctx.me.personId }, hasil); n.aktual++;
        if (s.status === 'Disesuaikan' || s.status === 'Mundur') { CC.simpanBaris('adaptation_log', { offeringId: o.offeringId, planId: rc.planId, actualId: a.actualId, minggu: m, tanggal: rc.tanggalRencana, materiRencana: q.topik || '', materiAktual: a.materiAktual, penyesuaian: s.status === 'Mundur' ? 'Penggeseran' : '', alasan: a.alasan, bukti: CC.KOSONG, dampak: '', tindakLanjut: '', otomatis: 'TRUE', dibuatOleh: ctx.me.personId }, hasil); n.adaptasi++; }
      });
      CC.semua('assessments').forEach(function (as) { if (as.offeringId === o.offeringId && !as.planId && rencanaM[Number(as.pertemuan)]) { CC.simpanBaris('assessments', { asesmenId: as.asesmenId, planId: rencanaM[Number(as.pertemuan)] }, hasil); n.asesmen++; } });
      n.offering++;
    });
    CC.simpanBaris('settings', { kunci: 'MIGRASI_AJAR', nilai: CC.u.hariIni(), keterangan: 'Pemindahan pertemuan Teaching Ops (v1.9.0) sudah dijalankan. Kolom pertemuan lama dibekukan.' }, hasil);
  });
  hasil.ringkas = { offering: n.offering, rencana: n.rencana, aktual: n.aktual, adaptasi: n.adaptasi, asesmen: n.asesmen, cadangan: cad.nama };
  return hasil;
} });

/* ================================================================ v1.9.0 DEVELOPMENT & EVENTS (PRD 2.3 Bab 10)
 * Inbox hanya pintu masuk. Kegiatan baru selalu Menunggu keputusan. Ditolak dan Dibatalkan tetap disimpan,
 * tidak masuk arsip. Blok agenda My Schedule dibuat pada tahap Today & Planner (v1.10.0). Hanya principal. */
CC.tebakJenisKegiatan = function (t) { t = String(t || '').toLowerCase(); var p = [['webinar', 'Webinar'], ['seminar', 'Seminar'], ['pelatihan internal', 'Pelatihan internal'], ['pelatihan', 'Pelatihan'], ['training', 'Pelatihan'], ['workshop', 'Workshop'], ['lokakarya', 'Workshop'], ['konferensi', 'Konferensi'], ['conference', 'Konferensi'], ['short course', 'Short course'], ['kursus', 'Short course'], ['guest lecture', 'Guest lecture'], ['kuliah tamu', 'Guest lecture'], ['sertifikasi', 'Sertifikasi'], ['kunjungan industri', 'Kunjungan industri'], ['pertukaran', 'Pertukaran akademik']]; for (var i = 0; i < p.length; i++) if (t.indexOf(p[i][0]) > -1) return p[i][1]; return 'Lainnya'; };
CC.normJam = function (s) { s = String(s || '').trim().replace(':', '.'); var m = s.match(/^(\d{1,2})\.(\d{2})$/); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? ('0' + m[1]).slice(-2) + '.' + m[2] : ''; };
CC.kegiatanGanda = function (judul, tanggal, kecuali) { var k = CC.normTeks(judul); return CC.semua('events').filter(function (e) { return e.eventId !== kecuali && CC.normTeks(e.judul) === k && String(e.tanggal) === String(tanggal); })[0] || null; };
CC.KOLOM_KEGIATAN = ['judul', 'jenis', 'tanggal', 'mulai', 'selesai', 'penyelenggara', 'lokasi', 'tautan', 'deadlineDaftar', 'tema', 'kompetensi'];
CC.rapikanKegiatan = function (row) {
  var o = {};
  CC.KOLOM_KEGIATAN.forEach(function (k) { if (row[k] === undefined) return; o[k] = k === 'kompetensi' ? CC.u.arr(typeof row[k] === 'string' ? row[k].split(',') : row[k]).map(function (x) { return String(x).trim().slice(0, 80); }).filter(String).slice(0, 20) : String(row[k] === null ? '' : row[k]).trim().slice(0, k === 'judul' ? 300 : 1000); });
  ['mulai', 'selesai'].forEach(function (k) { if (o[k] !== undefined && o[k] !== '') o[k] = CC.normJam(o[k]) || o[k]; });
  return o;
};
aksi('kegiatan.simpan', { roles: P, tulis: true, fn: function (ctx, p) {
  var row = CC.rapikanKegiatan(p.row || {}), id = (p.row || {}).eventId, lama = id ? CC.ambil('events', id) : null, g = {};
  if (id && !lama) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  if (!lama) { if (!row.jenis) row.jenis = CC.tebakJenisKegiatan(row.judul); row.status = 'Menunggu keputusan'; }
  Object.keys(lama || {}).forEach(function (k) { g[k] = lama[k]; }); Object.keys(row).forEach(function (k) { g[k] = row[k]; });
  var v = CC.validasi('events', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  if (CC.kegiatanGanda(g.judul, g.tanggal, id)) throw CC.galat('VALIDATION', 'Kegiatan dengan nama dan tanggal yang sama sudah ada.', { judul: 'Sudah ada.' });
  var hasil = {};
  return CC.env.lock(function () {
    if (lama) row.eventId = lama.eventId; else { row.dibuatOleh = ctx.me.personId; row.sumber = String((p.row || {}).sumber || 'Input manual').slice(0, 300); row.dokumen = []; row.catatanBelajar = {}; }
    hasil.eventId = CC.simpanBaris('events', row, hasil).eventId;
    if (lama && lama.status === 'Terdaftar') CC.sinkronAgendaKegiatan(Object.assign({}, lama, row), ctx.me.personId, hasil);
    return hasil;
  });
} });
aksi('kegiatan.status', { roles: P, tulis: true, fn: function (ctx, p) {
  var e = CC.ambil('events', p.eventId); if (!e) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  var ke = p.status, boleh = CC.TRANSISI_KEGIATAN[e.status] || [];
  if (CC.STATUS_KEGIATAN.indexOf(ke) < 0) throw CC.galat('VALIDATION', 'Status kegiatan tidak dikenal.');
  if (boleh.indexOf(ke) < 0) throw CC.galat('VALIDATION', 'Dari ' + e.status + ' hanya dapat pindah ke: ' + boleh.join(', ') + '.');
  var hasil = {}, row = { eventId: e.eventId, status: ke };
  if (ke === 'Ditolak' || ke === 'Dibatalkan') row.alasanStatus = String(p.alasan || '').trim().slice(0, 500); else row.alasanStatus = '';
  return CC.env.lock(function () { CC.simpanBaris('events', row, hasil); CC.sinkronAgendaKegiatan(Object.assign({}, e, row), ctx.me.personId, hasil); return hasil; });   // v1.11.0: blok agenda mengikuti status
} });
aksi('kegiatan.dokumen', { roles: P, tulis: true, fn: function (ctx, p) {
  var e = CC.ambil('events', p.eventId); if (!e) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  if (CC.SLOT_DOKUMEN.indexOf(p.slot) < 0) throw CC.galat('VALIDATION', 'Slot dokumen tidak dikenal.');
  var nama = String(p.nama || '').trim().slice(0, 300), tautan = String(p.tautan || '').trim();
  if (!nama) throw CC.galat('VALIDATION', 'Nama berkas wajib diisi.', { nama: 'Wajib diisi.' });
  if (tautan && !/^https?:\/\//i.test(tautan)) throw CC.galat('VALIDATION', 'Tautan harus diawali http:// atau https://', { tautan: 'Tidak valid.' });
  var dok = CC.u.arr(e.dokumen).slice(), versi = dok.filter(function (d) { return d.slot === p.slot && CC.normTeks(d.nama) === CC.normTeks(nama); }).length + 1;
  dok.push({ slot: p.slot, nama: nama, tautan: tautan, versi: versi, ditambah: CC.u.stempel() });   // berkas lama tidak ditimpa
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('events', { eventId: e.eventId, dokumen: dok }, hasil); if (versi > 1) hasil.info = 'Tersimpan sebagai versi ' + versi + '.'; return hasil; });
} });
aksi('kegiatan.catatan', { roles: P, tulis: true, fn: function (ctx, p) {
  var e = CC.ambil('events', p.eventId); if (!e) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  var c = Object.assign({}, CC.u.obj(e.catatanBelajar) || {});
  Object.keys(p.catatan || {}).forEach(function (k) { if (CC.CATATAN_BELAJAR.indexOf(k) > -1) c[k] = String(p.catatan[k] || '').trim().slice(0, 6000); });
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('events', { eventId: e.eventId, catatanBelajar: c }, hasil); return hasil; });
} });
CC.bacaJsonKegiatan = function (o) {   // Tabel skemaJSON; mengembalikan { row, catatan[], sah }
  o = o || {}; var cat = [], jenis = String(o.jenis || '').trim(), cocok = CC.JENIS_KEGIATAN.filter(function (j) { return j.toLowerCase() === jenis.toLowerCase(); })[0];
  var r = { judul: String(o.nama || o.judul || '').trim().slice(0, 300), jenis: cocok || 'Lainnya', penyelenggara: String(o.penyelenggara || '').trim().slice(0, 300), tanggal: String(o.tanggal || '').trim(),
    mulai: String(o.waktu_mulai || o.mulai || '').trim(), selesai: String(o.waktu_selesai || o.selesai || '').trim(), lokasi: String(o.lokasi || '').trim().slice(0, 300), tautan: String(o.tautan || '').trim(), tema: String(o.tema || '').trim().slice(0, 300),
    deadlineDaftar: String(o.deadline_pendaftaran || o.deadlineDaftar || '').trim(), kompetensi: (Array.isArray(o.kompetensi) ? o.kompetensi : String(o.kompetensi || '').split(',')).map(function (s) { return String(s).trim().slice(0, 80); }).filter(String).slice(0, 20),
    sumber: 'Impor JSON' + (String(o.dokumen_sumber || '').trim() ? ' · ' + String(o.dokumen_sumber).trim().slice(0, 200) : '') };
  if (!r.judul) cat.push('nama kosong');
  if (!CC.u.isoTanggal(r.tanggal)) cat.push('tanggal tidak valid');
  if (r.deadlineDaftar && !CC.u.isoTanggal(r.deadlineDaftar)) { cat.push('batas daftar diabaikan'); r.deadlineDaftar = ''; }
  var m = CC.normJam(r.mulai), s = CC.normJam(r.selesai);
  if ((r.mulai && !m) || (r.selesai && !s)) { cat.push('jam diabaikan'); r.mulai = r.selesai = ''; } else { r.mulai = m; r.selesai = s; }
  if (r.tautan && !/^https?:\/\//i.test(r.tautan)) { cat.push('tautan diabaikan'); r.tautan = ''; }
  if (jenis && !cocok) cat.push('jenis "' + jenis.slice(0, 40) + '" menjadi Lainnya');
  if (!r.penyelenggara) cat.push('penyelenggara kosong');
  var sah = !!r.judul && CC.u.isoTanggal(r.tanggal);
  if (sah && CC.kegiatanGanda(r.judul, r.tanggal)) { cat.push('sudah ada'); sah = false; }
  return { row: r, catatan: cat, sah: sah };
};
aksi('kegiatan.periksaJson', { roles: P, fn: function (ctx, p) {
  var b = CC.u.arr(p.baris); if (b.length > 50) throw CC.galat('VALIDATION', 'Satu impor dibatasi 50 kegiatan.');
  var lihat = {};
  return { baris: b.map(function (o) { var x = CC.bacaJsonKegiatan(o), k = CC.normTeks(x.row.judul) + '|' + x.row.tanggal; if (x.sah && lihat[k]) { x.catatan.push('ganda dalam berkas'); x.sah = false; } lihat[k] = 1; return x; }) };
} });
aksi('kegiatan.imporJson', { roles: P, tulis: true, fn: function (ctx, p) {
  var b = CC.u.arr(p.baris); if (b.length > 50) throw CC.galat('VALIDATION', 'Satu impor dibatasi 50 kegiatan.');
  var hasil = {}, baru = 0, lewat = [], lihat = {};
  return CC.env.lock(function () {
    b.forEach(function (o, i) {
      var x = CC.bacaJsonKegiatan(o), k = CC.normTeks(x.row.judul) + '|' + x.row.tanggal;
      if (!x.sah || lihat[k]) { lewat.push({ baris: i + 1, alasan: x.catatan.join(', ') || 'ganda dalam berkas' }); return; }
      lihat[k] = 1; var r = x.row; r.status = 'Menunggu keputusan'; r.dokumen = []; r.catatanBelajar = {}; r.dibuatOleh = ctx.me.personId;
      CC.simpanBaris('events', r, hasil); baru++;
    });
    hasil.baru = baru; hasil.lewat = lewat; return hasil;
  });
} });
CC.JENIS_TAUT_KEGIATAN = { concepts: 'Knowledge Hub', papers: 'Research Library', projects: 'Projects' };
aksi('kegiatan.tautkan', { roles: P, tulis: true, fn: function (ctx, p) {
  var e = CC.ambil('events', p.eventId); if (!e) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  if (!CC.JENIS_TAUT_KEGIATAN[p.keJenis] || !CC.ambil(p.keJenis, p.keId)) throw CC.galat('VALIDATION', 'Data yang ditautkan tidak ditemukan.');
  var ada = CC.semua('relations').filter(function (r) { return r.dariJenis === 'events' && r.dariId === e.eventId && r.keJenis === p.keJenis && r.keId === p.keId; }), hasil = {};
  return CC.env.lock(function () {
    if (p.lepas) ada.forEach(function (r) { CC.hapusBaris('relations', r.relId, hasil); });
    else if (!ada.length) CC.simpanBaris('relations', { dariJenis: 'events', dariId: e.eventId, keJenis: p.keJenis, keId: p.keId, jenis: 'Kegiatan', alasan: 'Ditautkan dari halaman kegiatan', dibuatOleh: ctx.me.personId, dibuat: CC.u.stempel() }, hasil);
    return hasil;
  });
} });
aksi('kegiatan.tindakLanjut', { roles: P, tulis: true, fn: function (ctx, p) {
  var e = CC.ambil('events', p.eventId); if (!e) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  var pr = CC.ambil('projects', p.projectId); if (!pr || pr.dihapusPada) throw CC.galat('VALIDATION', 'Proyek tidak ditemukan.', { projectId: 'Pilih proyek.' });
  var nama = String(p.judul || '').trim().slice(0, 300); if (!nama) throw CC.galat('VALIDATION', 'Judul tugas wajib diisi.', { judul: 'Wajib diisi.' });
  var hasil = {};
  return CC.env.lock(function () {
    var t = CC.simpanBaris('tasks', { projectId: pr.projectId, nama: nama, status: 'Belum', catatan: 'Tindak lanjut kegiatan: ' + e.judul, dibuatOleh: ctx.me.personId }, hasil);
    CC.simpanBaris('task_assignments', { taskId: t.taskId, personId: ctx.me.personId, peran: 'Owner', dibuat: CC.u.stempel() }, hasil);
    if (!CC.semua('relations').some(function (r) { return r.dariJenis === 'events' && r.dariId === e.eventId && r.keJenis === 'projects' && r.keId === pr.projectId; }))
      CC.simpanBaris('relations', { dariJenis: 'events', dariId: e.eventId, keJenis: 'projects', keId: pr.projectId, jenis: 'Kegiatan', alasan: 'Tindak lanjut: ' + nama, dibuatOleh: ctx.me.personId, dibuat: CC.u.stempel() }, hasil);
    hasil.taskId = t.taskId; return hasil;
  });
} });
aksi('kegiatan.dariInbox', { roles: P, tulis: true, fn: function (ctx, p) {
  var it = CC.ambil('inbox', p.itemId); if (!it) throw CC.galat('NOT_FOUND', 'Butir Inbox tidak ditemukan.');
  var row = CC.rapikanKegiatan({ judul: p.judul || it.isi, tanggal: p.tanggal, penyelenggara: p.penyelenggara || '' }), g = Object.assign({ status: 'Menunggu keputusan' }, row);
  row.jenis = CC.tebakJenisKegiatan(row.judul);
  var v = CC.validasi('events', g); if (v) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', v);
  if (CC.kegiatanGanda(row.judul, row.tanggal)) throw CC.galat('VALIDATION', 'Kegiatan dengan nama dan tanggal yang sama sudah ada.', { judul: 'Sudah ada.' });
  var hasil = {};
  return CC.env.lock(function () {
    row.status = 'Menunggu keputusan'; row.sumber = 'Inbox'; row.sumberInbox = it.itemId; row.dokumen = []; row.catatanBelajar = {}; row.dibuatOleh = ctx.me.personId;
    hasil.eventId = CC.simpanBaris('events', row, hasil).eventId;
    CC.simpanBaris('inbox', { itemId: it.itemId, status: 'diklasifikasi', tujuan: 'events:' + hasil.eventId, diklasifikasiPada: CC.u.stempel() }, hasil);
    return hasil;
  });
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
CC.SETTING_BOLEH = ['NAMA_PRINCIPAL', 'INSTITUSI', 'TEMA', 'MINGGU_MULAI', 'NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF', 'NOTIF_MATRIKS', 'APP_URL', 'DIGEST_EMAIL', 'RETENSI_SAMPAH', 'AMBANG_KATA_KUNCI', 'AMBANG_UNDERSTOOD', 'AMBANG_KELAS', 'AMBANG_PENDAMPINGAN', 'AMBANG_PENGAYAAN'];
aksi('setelan.rahasia', { roles: P, fn: function () { return CC.env.rahasia.status(); } });
aksi('notif.uji', { roles: P, tulis: true, fn: function (ctx, p) {
  var hasil = {}; return CC.env.lock(function () { CC.notif('UJI', ctx.me.personId, { waktu: CC.u.stempel() }, 'UJI', true); hasil.pesan = 'Pesan uji masuk antrean.'; return hasil; });
} });
aksi('notif.kuras', { roles: SEMUA, fn: function () { return { terkirim: CC.env.kurasNotif ? CC.env.kurasNotif() : 0 }; } });

/* ================================================================ v1.10.0 TODAY & PLANNER (PRD 2.3 Bab 11)
 * Mesin agenda berupa aturan tetap (tanpa AI) yang berjalan sama di server, mode demo, dan uji Node.
 * Usulan tidak disimpan sampai pengguna menerimanya (agenda.terapkan). Agenda Fixed tidak pernah digeser mesin,
 * jam kosong tidak dipaksa terisi, dan blok usulan tidak saling tumpang tindih maupun menimpa agenda yang ada.
 * Semua angka di CC.PLANNER_BAWAAN adalah nilai awal untuk dicoba (keputusan kelompok C), dapat diubah per orang. */
CC.pl = {
  menit: function (s) { var j = CC.normJam(s); if (!j) return NaN; return Number(j.slice(0, 2)) * 60 + Number(j.slice(3, 5)); },
  jam: function (m) { m = Math.max(0, Math.min(1439, Math.round(m))); return ('0' + Math.floor(m / 60)).slice(-2) + '.' + ('0' + (m % 60)).slice(-2); },
  tambahHari: function (iso, n) { var d = new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5); return d.toISOString().slice(0, 10); },
  hariKe: function (iso) { return new Date(Date.parse(iso + 'T00:00:00Z')).getUTCDay(); },   // 0 Minggu … 6 Sabtu
  senin: function (iso) { var w = CC.pl.hariKe(iso); return CC.pl.tambahHari(iso, w === 0 ? -6 : 1 - w); },
  durasi: function (a) { var x = CC.pl.menit(a.mulai), y = CC.pl.menit(a.selesai); return isNaN(x) || isNaN(y) || y <= x ? 0 : y - x; },
  aktif: function (a) { return a.status !== 'Dibatalkan' && a.status !== 'Rescheduled'; },   // blok yang menempati waktu
  /* setelan per orang: baris settings 'PLANNER:<personId>' berisi JSON, digabung di atas nilai awal */
  setelan: function (json) {
    var b = JSON.parse(JSON.stringify(CC.PLANNER_BAWAAN)), o = CC.u.obj(json) || {};
    Object.keys(o).forEach(function (k) { if (b.hasOwnProperty(k) && o[k] !== undefined && o[k] !== null) b[k] = o[k]; });
    return b;
  },
  zona: function (iso, set) {   // { utama:[m0,m1]|null, ringan:[[m0,m1],..], batasRingan }
    var j0 = CC.pl.menit(set.jendela[0]), j1 = CC.pl.menit(set.jendela[1]), k = (set.kapasitas || {})[String(CC.pl.hariKe(iso))] || {}, u = null;
    if (k.utama && k.utama.length === 2) { var a = Math.max(j0, CC.pl.menit(k.utama[0])), b = Math.min(j1, CC.pl.menit(k.utama[1])); if (b > a) u = [a, b]; }
    var r = u ? [[j0, u[0]], [u[1], j1]].filter(function (x) { return x[1] > x[0]; }) : [[j0, j1]];
    return { utama: u, ringan: r, batasRingan: u ? Number(set.batasRingan) || 0 : Number(set.batasSabtu) || 0, jendela: [j0, j1] };
  },
  potong: function (rentang, blok) {   // menit rentang [a,b] yang terpakai blok
    return blok.reduce(function (s, x) { var a = Math.max(rentang[0], x[0]), b = Math.min(rentang[1], x[1]); return s + (b > a ? b - a : 0); }, 0);
  },
  /* agenda + kegiatan berulang (dikembangkan per tanggal; tanggal yang sudah punya baris agenda dari rutin itu tidak digandakan) */
  rentang: function (agenda, routines, pemilikId, dari, sampai) {
    var out = (agenda || []).filter(function (a) { return a.pemilikId === pemilikId && a.tanggal >= dari && a.tanggal <= sampai; }), ada = {};
    out.forEach(function (a) { if (a.routineId) ada[a.routineId + '|' + a.tanggal] = 1; });
    (routines || []).forEach(function (r) {
      if (r.pemilikId !== pemilikId || !CC.u.bool(r.aktif === '' ? true : r.aktif)) return;
      var hari = CC.u.arr(r.hari).map(Number), mulai = String(r.mulaiBerlaku || '').slice(0, 10) || dari;
      for (var t = dari; t <= sampai; t = CC.pl.tambahHari(t, 1)) {
        if (hari.indexOf(CC.pl.hariKe(t)) < 0 || t < mulai || (r.sampai && t > r.sampai) || ada[r.routineId + '|' + t]) continue;
        out.push({ agendaId: 'R|' + r.routineId + '|' + t, routineId: r.routineId, pemilikId: pemilikId, tanggal: t, mulai: r.mulai, selesai: r.selesai, judul: r.judul, kategori: r.kategori || 'Lainnya', jenis: 'Fixed', status: 'Planned', asal: 'rutin', dikunci: true, virtual: true, sumberTeks: r.sumberTeks || '' });
      }
    });
    return out.sort(function (a, b) { return (a.tanggal + a.mulai).localeCompare(b.tanggal + b.mulai); });
  },
  terkunci: function (a) { return a.jenis === 'Fixed' || CC.u.bool(a.dikunci) || a.asal === 'rutin'; },
  /* Persamaan eqKap: C_h = ΣJ − ΣT − β·ΣJ, dihitung terpisah untuk zona utama dan zona ringan. T = kegiatan terkunci.
   * Zona ringan dibatasi batas rekomendasi harian (batasRingan; hari tanpa zona utama memakai batasSabtu). */
  kapasitasHari: function (iso, blokHari, set, mulaiMenit) {
    var z = CC.pl.zona(iso, set), beta = (Number(set.beta) || 0) / 100, m0 = mulaiMenit || 0;
    var kunci = blokHari.filter(function (a) { return CC.pl.aktif(a) && CC.pl.terkunci(a); }).map(function (a) { return [CC.pl.menit(a.mulai), CC.pl.menit(a.selesai)]; });
    var hitung = function (r) { var a = Math.max(r[0], m0); if (r[1] <= a) return 0; var J = r[1] - a, T = CC.pl.potong([a, r[1]], kunci); return Math.max(0, J - T - beta * J); };
    var cu = z.utama ? hitung(z.utama) : 0, cr = z.ringan.reduce(function (s, r) { return s + hitung(r); }, 0);
    return { utama: cu, ringan: Math.min(cr, z.batasRingan), total: cu + Math.min(cr, z.batasRingan) };
  },
  /* kapasitas kotor untuk indikator beban (tanpa mengurangi kegiatan terkunci; lihat catatan rilis v1.11.0) */
  kapasitasKotor: function (iso, set) {
    var z = CC.pl.zona(iso, set), beta = (Number(set.beta) || 0) / 100, J = z.utama ? z.utama[1] - z.utama[0] : 0, R = z.ringan.reduce(function (s, r) { return s + r[1] - r[0]; }, 0);
    return J - beta * J + Math.min(R, z.batasRingan);
  },
  kategoriBeban: function (L, set) { var a = Number((set.ambangBeban || [])[0]), b = Number((set.ambangBeban || [])[1]); if (L === null || isNaN(a) || isNaN(b)) return ''; return L > 100 ? 'Berlebih' : L >= b ? 'Padat' : L >= a ? 'Wajar' : 'Ringan'; },
  NILAI_P: { Tinggi: 1, Sedang: 0.5, Rendah: 0.2 },
  /* sisa pekerjaan per kandidat. Langkah selesai (ok) tidak dihitung; menit blok Completed mengurangi sisa. */
  kandidatTugas: function (data, pemilikId, hariIni) {
    var asg = data.task_assignments || [], proyek = {}, out = [], tanpa = [];
    (data.projects || []).forEach(function (p) { proyek[p.projectId] = p; });
    var blokTugas = {}; (data.agenda || []).forEach(function (a) { if (a.sumberJenis === 'tasks' && a.sumberId) (blokTugas[a.sumberId] = blokTugas[a.sumberId] || []).push(a); });
    (data.tasks || []).forEach(function (t) {
      if (t.status === 'Selesai' || t.status === 'Menunggu' || t.dihapusPada) return;
      var p = proyek[t.projectId]; if (!p || p.dihapusPada || CC.u.bool(p.arsip) || (p.statusKerja && p.statusKerja !== 'Aktif')) return;
      var owner = (CC.penugasan(t, asg).filter(function (a) { return a.peran === 'Owner'; })[0] || {}).personId || t.assigneeId;
      if (owner !== pemilikId) return;
      var bl = blokTugas[t.taskId] || [], langkah = CC.u.arr(t.langkah), bagian = [];
      var menitBlok = function (k, st) { return bl.filter(function (a) { return String(a.sumberLangkah === undefined ? '' : a.sumberLangkah) === String(k) && st.indexOf(a.status) > -1; }).reduce(function (s, a) { return s + CC.pl.durasi(a); }, 0); };
      if (langkah.length) {
        var kurang = false;
        langkah.forEach(function (l, k) { if (!l || CC.u.bool(l.ok)) return; var m = Number(l.menit); if (!(m > 0)) { kurang = true; return; } bagian.push({ k: k, judul: t.nama + ': ' + (l.t || 'langkah ' + (k + 1)), menit: m }); });
        if (kurang) { tanpa.push({ taskId: t.taskId, nama: t.nama, projectId: t.projectId, alasan: 'Ada langkah tanpa estimasi menit.' }); return; }
      } else {
        var e = Number(t.estimasiMenit); if (!(e > 0)) { tanpa.push({ taskId: t.taskId, nama: t.nama, projectId: t.projectId, alasan: 'Belum ada estimasi atau langkah.' }); return; }
        bagian.push({ k: '', judul: t.nama, menit: e });
      }
      var R = 0, belum = 0;
      bagian.forEach(function (b) { b.sisa = Math.max(0, b.menit - menitBlok(b.k, ['Completed'])); R += b.sisa; b.belum = Math.max(0, b.sisa - menitBlok(b.k, ['Planned', 'In Progress'])); belum += b.belum; });
      if (R <= 0) return;
      out.push({ taskId: t.taskId, nama: t.nama, projectId: t.projectId, tenggat: CC.u.isoTanggal(t.tenggat) ? t.tenggat : '', prioritas: t.prioritas || p.prioritas || '', deep: t.jenisKerja === 'Deep',
        kategori: CC.pl.kategoriTugas(t, p), dependsOn: CC.u.arr(t.dependsOn), dibuat: String(t.dibuat || '').slice(0, 10), bagian: bagian, R: R, belum: belum, proyek: p });
    });
    return { kandidat: out, perluEstimasi: tanpa };
  },
  kategoriTugas: function (t, p) { var k = CC.pl.tebakKategori(t.nama, CC.PLANNER_BAWAAN.kataKunci); if (k !== 'Lainnya') return k; return { riset: 'Riset', pengajaran: 'Pengajaran', tim: 'Tim', 'pengembangan diri': 'Learning' }[p.jenis] || 'Lainnya'; },
  tebakKategori: function (judul, kk) {
    var s = ' ' + String(judul || '').toLowerCase() + ' ';
    var keys = Object.keys(kk || {});
    for (var i = 0; i < keys.length; i++) { var d = CC.u.arr(kk[keys[i]]); for (var j = 0; j < d.length; j++) { var w = String(d[j]).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (w && new RegExp('(^|[^a-z0-9])' + w + '([^a-z0-9]|$)').test(s)) return keys[i]; } }
    return 'Lainnya';
  },
  /* kondisi proyek Kᵢ: Terlambat (tenggat proyek lewat) = 1; Melambat, Dingin, atau Kritis = 0,5; lainnya 0 */
  nilaiK: function (p, data, hariIni) {
    if (p.tenggat && CC.u.isoTanggal(p.tenggat) && p.tenggat < hariIni) return 1;
    var s = CC.statusProyek(p, data, hariIni).status; return s === 'Melambat' || s === 'Dingin' || s === 'Kritis' ? 0.5 : 0;
  },
  /* C(t, d): jumlah kapasitas bersih dari hari ini sampai tanggal d */
  kapasitasSampai: function (ctx, d) {
    if (!d || d < ctx.hariIni) return 0;
    var c = 0; for (var t = ctx.hariIni; t <= d; t = CC.pl.tambahHari(t, 1)) c += ctx.kapHari(t); return c;
  },
  konteks: function (data, pemilikId, hariIni, set, kiniMenit) {
    var cache = {}, ag = data.agenda || [], rt = data.routines || [];
    return { data: data, pemilikId: pemilikId, hariIni: hariIni, set: set, kini: kiniMenit || 0,
      blokHari: function (t) { return CC.pl.rentang(ag, rt, pemilikId, t, t); },
      kapHari: function (t) { if (cache[t] === undefined) cache[t] = CC.pl.kapasitasHari(t, CC.pl.rentang(ag, rt, pemilikId, t, t), set, t === hariIni ? kiniMenit : 0).total; return cache[t]; } };
  },
  /* Persamaan eqSkor dan eqU, eqBA */
  skor: function (ctx, kand) {
    var w = ctx.set.bobot || {}, maxB = 0, tunggu = {};
    (ctx.data.tasks || []).forEach(function (t) { if (t.status === 'Selesai' || t.dihapusPada) return; CC.u.arr(t.dependsOn).forEach(function (d) { tunggu[d] = (tunggu[d] || 0) + 1; }); });
    kand.forEach(function (k) { k.b = tunggu[k.taskId] || 0; if (k.b > maxB) maxB = k.b; });
    kand.forEach(function (k) {
      var C = k.tenggat ? CC.pl.kapasitasSampai(ctx, k.tenggat) : null;
      k.U = C === null ? 0 : (C <= k.R ? 1 : k.R / C);
      k.P = CC.pl.NILAI_P[k.prioritas] || 0;
      k.K = CC.pl.nilaiK(k.proyek, ctx.data, ctx.hariIni);
      k.B = maxB ? k.b / maxB : 0;
      var umur = k.dibuat && CC.u.isoTanggal(k.dibuat) ? Math.max(0, CC.u.hari(k.dibuat, ctx.hariIni)) : 0;
      k.A = Math.min(1, umur / 30);
      k.S = (Number(w.U) || 0) * k.U + (Number(w.P) || 0) * k.P + (Number(w.K) || 0) * k.K + (Number(w.B) || 0) * k.B + (Number(w.A) || 0) * k.A;
    });
    return kand.sort(function (a, b) { return b.S - a.S || String(a.tenggat || '9999').localeCompare(String(b.tenggat || '9999')) || String(a.taskId).localeCompare(String(b.taskId)); });
  },
  /* Persamaan eqRisiko: Σ R_j (d_j ≤ d_i) > C(t, d_i) */
  risiko: function (ctx, kand) {
    return kand.filter(function (k) { return k.tenggat; }).map(function (k) {
      var beban = kand.filter(function (j) { return j.tenggat && j.tenggat <= k.tenggat; }).reduce(function (s, j) { return s + j.R; }, 0), C = CC.pl.kapasitasSampai(ctx, k.tenggat);
      return { taskId: k.taskId, nama: k.nama, tenggat: k.tenggat, beban: beban, kapasitas: Math.round(C), berisiko: beban > C };
    }).filter(function (x) { return x.berisiko; });
  },
  /* Persamaan eqBeban untuk minggu yang dimulai Senin sn */
  beban: function (ctx, sn, kand, usulan) {
    var hari = []; for (var i = 0; i < 7; i++) hari.push(CC.pl.tambahHari(sn, i));
    var ag = CC.pl.rentang(ctx.data.agenda, ctx.data.routines, ctx.pemilikId, hari[0], hari[6]).concat(usulan || []).filter(CC.pl.aktif);
    var F = 0, X = 0, C = 0, terjadwal = {};
    ag.forEach(function (a) { var d = CC.pl.durasi(a); if (CC.pl.terkunci(a)) F += d; else if (a.jenis !== 'Optional') X += d; if (a.sumberJenis === 'tasks') terjadwal[a.sumberId] = (terjadwal[a.sumberId] || 0) + d; });
    var Q = (kand || []).filter(function (k) { return k.tenggat >= hari[0] && k.tenggat <= hari[6]; }).reduce(function (s, k) { var u = (usulan || []).filter(function (a) { return a.sumberId === k.taskId; }).reduce(function (x, a) { return x + CC.pl.durasi(a); }, 0); return s + Math.max(0, k.belum - u); }, 0);
    hari.forEach(function (t) { C += CC.pl.kapasitasKotor(t, ctx.set); });
    var L = C > 0 ? (F + X + Q) / C * 100 : (F + X + Q > 0 ? Infinity : null);
    return { F: F, X: X, Q: Q, C: Math.round(C), L: L === null || L === Infinity ? L : Math.round(L * 10) / 10, kategori: L === Infinity ? 'Berlebih' : CC.pl.kategoriBeban(L, ctx.set) };
  },
  /* celah pertama ≥ durasi di [dari, sampai) */
  celah: function (blok, dari, sampai, durasi) {
    var t = dari, urut = blok.slice().sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i <= urut.length; i++) {
      var b = urut[i];
      if (b && b[1] <= t) continue;
      var s = b ? Math.min(Math.max(b[0], t), sampai) : sampai;
      if (s - t >= durasi) return t;
      if (!b) return -1;
      t = Math.max(t, b[1]); if (t >= sampai) return -1;
    }
    return -1;
  },
  /* Mesin agenda: Fixed dikunci lebih dulu → kandidat Flexible urut Sᵢ, langkah satu tugas berurutan, prasyarat lebih dulu
   * → blok maks blokMaks menit di jendela paling awal yang cukup (zona utama didahulukan; Deep hanya zona utama;
   * zona ringan dibatasi batas harian) → Optional hanya bila beban belum Padat. Hasil = usulan, tidak disimpan. */
  susun: function (data, pemilikId, hariIni, hari, set, kiniMenit, opsi) {
    opsi = opsi || {};
    var ctx = CC.pl.konteks(data, pemilikId, hariIni, set, kiniMenit), kd = CC.pl.kandidatTugas(data, pemilikId, hariIni), kand = CC.pl.skor(ctx, kd.kandidat);
    var hariPakai = hari.filter(function (t) { return t >= hariIni; }), terpakai = {}, ringanPakai = {}, usulan = [], catatan = [], blokMaks = Math.max(15, Number(set.blokMaks) || 90);
    hariPakai.forEach(function (t) { terpakai[t] = CC.pl.rentang(data.agenda, data.routines, pemilikId, t, t).filter(CC.pl.aktif).map(function (a) { return [CC.pl.menit(a.mulai), CC.pl.menit(a.selesai)]; }); ringanPakai[t] = 0; });
    var akhir = {};   // taskId → posisi akhir blok terakhir {t, m}
    var terjadwalPenuh = {};
    kand.forEach(function (k) { if (k.belum <= 0) terjadwalPenuh[k.taskId] = 1; });
    var tempatkan = function (k, judul, menit, jenis, sumberJenis, sumberId, sumberLangkah, mulaiDari, batasTgl) {
      var sisa = menit, pos = mulaiDari || { t: '', m: 0 };
      while (sisa > 0) {
        var dur = Math.min(blokMaks, sisa), ok = false;
        for (var i = 0; i < hariPakai.length && !ok; i++) {
          var t = hariPakai[i]; if (t < pos.t || (batasTgl && t > batasTgl)) continue;
          var z = CC.pl.zona(t, set), awal = Math.max(t === pos.t ? pos.m : 0, t === hariIni ? kiniMenit || 0 : 0), m0 = -1, ringan = false;
          if (z.utama) m0 = CC.pl.celah(terpakai[t], Math.max(z.utama[0], awal), z.utama[1], dur);
          if (m0 < 0 && !k.deep && ringanPakai[t] + dur <= z.batasRingan) {
            for (var r = 0; r < z.ringan.length && m0 < 0; r++) m0 = CC.pl.celah(terpakai[t], Math.max(z.ringan[r][0], awal), z.ringan[r][1], dur);
            ringan = m0 >= 0;
          }
          if (m0 < 0) continue;
          terpakai[t].push([m0, m0 + dur]); if (ringan) ringanPakai[t] += dur;
          usulan.push({ agendaId: '', pemilikId: pemilikId, tanggal: t, mulai: CC.pl.jam(m0), selesai: CC.pl.jam(m0 + dur), judul: judul, kategori: k.kategori, sumberJenis: sumberJenis, sumberId: sumberId, sumberLangkah: sumberLangkah, jenis: jenis, status: 'Planned', asal: 'usulan', dikunci: false, skor: k.S === undefined ? '' : Math.round(k.S * 100) / 100 });
          pos = { t: t, m: m0 + dur }; sisa -= dur; ok = true;
        }
        if (!ok) return { pos: pos, tuntas: false, sisa: sisa };
      }
      return { pos: pos, tuntas: true, sisa: 0 };
    };
    /* Flexible */
    var selesaiDitempat = {};
    var urut = kand.slice(), putar = 0;
    while (urut.length && putar++ < 200) {
      var lanjut = [];
      urut.forEach(function (k) {
        var pra = k.dependsOn.filter(function (d) { var x = (data.tasks || []).filter(function (t) { return t.taskId === d; })[0]; return x && x.status !== 'Selesai'; });
        var belumPra = pra.filter(function (d) { return kand.some(function (j) { return j.taskId === d; }) && !selesaiDitempat[d] && !terjadwalPenuh[d]; });
        if (belumPra.length) { lanjut.push(k); return; }
        var mulai = { t: '', m: 0 };
        pra.forEach(function (d) { var a = akhir[d]; if (a && (a.t > mulai.t || (a.t === mulai.t && a.m > mulai.m))) mulai = a; });
        var gagal = false, lewat = k.tenggat && k.tenggat < hariIni;   // tugas yang sudah lewat tenggat dijadwalkan secepatnya, tanpa batas tanggal
        if (lewat) catatan.push({ sumberId: k.taskId, judul: k.nama, alasan: 'Sudah lewat tenggat ' + k.tenggat + '; diusulkan secepatnya. Pertimbangkan menegosiasi tenggat baru.' });
        k.bagian.forEach(function (b) {
          if (gagal || b.belum <= 0) return;
          var h = tempatkan(k, b.judul, b.belum, 'Flexible', 'tasks', k.taskId, b.k, mulai, lewat ? '' : k.tenggat || '');
          mulai = h.pos; if (!h.tuntas) { gagal = true; catatan.push({ sumberId: k.taskId, judul: k.nama, alasan: 'Sisa ' + h.sisa + ' menit tidak muat ' + (k.tenggat && !lewat ? 'sebelum tenggat ' + k.tenggat : 'di minggu ini') + '.' }); }
        });
        akhir[k.taskId] = mulai; selesaiDitempat[k.taskId] = !gagal;
        if (gagal) selesaiDitempat[k.taskId] = true;   // tetap dianggap diproses agar tugas lanjutan dapat dinilai
      });
      if (lanjut.length === urut.length) { lanjut.forEach(function (k) { catatan.push({ sumberId: k.taskId, judul: k.nama, alasan: 'Menunggu prasyarat yang belum terjadwal.' }); }); break; }
      urut = lanjut;
    }
    /* Optional: hanya bila beban minggu belum Padat */
    var sn = CC.pl.senin(hari[0]), bb = CC.pl.beban(ctx, sn, kand, usulan), optional = [];
    if (opsi.optional !== false && (bb.kategori === 'Ringan' || bb.kategori === 'Wajar')) {
      (opsi.kandidatOptional || []).forEach(function (o) { var h = tempatkan({ deep: false, kategori: o.kategori || 'Learning' }, o.judul, o.menit, 'Optional', o.sumberJenis, o.sumberId, '', null, ''); if (h.sisa < o.menit) optional.push(o.sumberId); });
    } else if (opsi.kandidatOptional && opsi.kandidatOptional.length) catatan.push({ sumberId: '', judul: 'Agenda Optional', alasan: bb.kategori ? 'Tidak ditawarkan karena beban minggu ini ' + bb.kategori + '.' : 'Tidak ditawarkan karena ambang beban belum diisi.' });
    return { usulan: usulan, catatan: catatan, perluEstimasi: kd.perluEstimasi, kandidat: kand, beban: CC.pl.beban(ctx, sn, kand, usulan), risiko: CC.pl.risiko(ctx, kand) };
  },
  /* kandidat Optional: konsep berikut per bidang (yang punya estimasi menit) */
  kandidatBelajar: function (data) {
    var out = [];
    (data.domains || []).filter(function (d) { return !CC.u.bool(d.arsip); }).sort(function (a, b) { return (Number(a.urutan) || 999) - (Number(b.urutan) || 999); }).forEach(function (d) {
      var c = CC.konsepBerikut(data.concepts || [], d.domainId); if (c && Number(c.estMenit) > 0) out.push({ judul: 'Belajar: ' + c.namaBaku, menit: Number(c.estMenit), sumberJenis: 'concepts', sumberId: c.conceptId, kategori: 'Learning' });
    });
    return out;
  }
};
/* teks langkah: satu langkah per baris, "nama | menit"; awali "[x]" untuk langkah yang sudah selesai */
CC.uraiLangkah = function (teks) {
  return String(teks || '').split(/\r?\n/).map(function (b) { return b.trim(); }).filter(String).map(function (b) {
    var ok = /^(\[x\]|✓)\s*/i.test(b); b = b.replace(/^(\[x\]|\[ \]|✓)\s*/i, '');
    var m = b.match(/^(.*?)\s*\|\s*(\d+)\s*(?:menit|mnt|m)?\s*$/i);
    return { t: (m ? m[1] : b).trim().slice(0, 300), menit: m ? Number(m[2]) : '', ok: ok };
  });
};
CC.teksLangkah = function (arr) { return CC.u.arr(arr).map(function (l) { return (CC.u.bool(l.ok) ? '[x] ' : '') + l.t + (l.menit !== '' && l.menit !== undefined ? ' | ' + l.menit : ''); }).join('\n'); };
CC.STATUS_AGENDA = ['Planned', 'In Progress', 'Completed', 'Rescheduled', 'Dibatalkan'];
CC.JENIS_AGENDA = ['Fixed', 'Flexible', 'Optional'];
CC.ASAL_AGENDA = ['usulan', 'manual', 'inbox', 'rutin', 'impor', 'kegiatan'];
CC.KATEGORI_AGENDA = ['Riset', 'Pengajaran', 'Tim', 'Learning', 'Kerja Sama', 'Institusi', 'Personal', 'Lainnya'];
CC.JENIS_KERJA = ['Deep', 'Ringan'];
CC.PLANNER_BAWAAN = {   // PRD Tabel kapasitas dan Bab 11.2 sampai 11.6; nilai awal untuk dicoba
  jendela: ['06.00', '20.00'],
  kapasitas: { '1': { utama: ['08.30', '16.30'], catatan: 'WFH, beban terbanyak pagi sampai siang' }, '2': { utama: ['08.30', '16.30'] }, '3': { utama: ['08.30', '16.30'] }, '4': { utama: ['08.30', '16.30'] }, '5': { utama: ['08.30', '16.30'] }, '6': { utama: null, catatan: 'Santai, sedikit usulan ringan' }, '0': { utama: ['08.30', '16.30'], catatan: 'Boleh lebih penuh; Weekly Review sore hari' } },
  batasSabtu: 120, batasRingan: 60, durasiBawaan: 60, blokMaks: 90, beta: 15, porsiRiset: '', ambangBeban: [60, 85], maksBaris: 50,
  bobot: { U: 0.40, P: 0.25, K: 0.15, B: 0.10, A: 0.10 },
  kataKunci: { 'Kerja Sama': ['mou', 'pks', 'ia', 'kerja sama', 'kerjasama', 'mitra', 'ami', 'akreditasi', 'kunjungan'], 'Pengajaran': ['mengajar', 'kuliah', 'kelas', 'uts', 'uas', 'kuis', 'rps'], 'Tim': ['bimbingan', 'asdos', 'koordinasi tim', 'koordinasi'], 'Learning': ['pelatihan', 'workshop', 'webinar', 'kursus', 'seminar', 'training'], 'Riset': ['riset', 'penelitian', 'paper', 'artikel', 'menulis', 'analisis data'], 'Institusi': ['rapat pimpinan', 'senat', 'administrasi', 'laporan'], 'Personal': ['review agenda', 'weekly review', 'olahraga', 'keluarga'] }
};
CC.setelanPlannerKu = function (personId) { var s = CC.semua('settings').filter(function (x) { return x.kunci === 'PLANNER:' + personId; })[0]; return CC.pl.setelan(s ? s.nilai : ''); };
CC.periksaSetelanPlanner = function (o) {
  var g = [], jam = function (v) { return !!CC.normJam(v); };
  if (!o.jendela || !jam(o.jendela[0]) || !jam(o.jendela[1]) || CC.pl.menit(o.jendela[1]) <= CC.pl.menit(o.jendela[0])) g.push('Jendela jadwal tidak valid.');
  Object.keys(o.kapasitas || {}).forEach(function (w) { var k = o.kapasitas[w] || {}; if (k.utama && (!jam(k.utama[0]) || !jam(k.utama[1]) || CC.pl.menit(k.utama[1]) <= CC.pl.menit(k.utama[0]))) g.push('Zona utama hari ' + w + ' tidak valid.'); });
  [['batasSabtu', 0, 840], ['batasRingan', 0, 840], ['durasiBawaan', 5, 480], ['blokMaks', 15, 480], ['beta', 0, 90], ['maksBaris', 1, 500]].forEach(function (x) { var v = Number(o[x[0]]); if (!(v >= x[1] && v <= x[2])) g.push(x[0] + ' harus ' + x[1] + ' sampai ' + x[2] + '.'); });
  var a = o.ambangBeban || []; if (a.length !== 2 || !(Number(a[0]) > 0 && Number(a[1]) > Number(a[0]) && Number(a[1]) <= 100)) g.push('Ambang beban: a > 0, b > a, b ≤ 100.');
  if (o.porsiRiset !== '' && !(Number(o.porsiRiset) >= 0 && Number(o.porsiRiset) <= 100)) g.push('Porsi riset 0 sampai 100 atau kosong.');
  var w = o.bobot || {}, jml = ['U', 'P', 'K', 'B', 'A'].reduce(function (s, k) { var v = Number(w[k]); if (!(v >= 0)) g.push('Bobot ' + k + ' tidak valid.'); return s + (v || 0); }, 0);
  if (Math.abs(jml - 1) > 0.001) g.push('Jumlah bobot harus 1,00 (sekarang ' + Math.round(jml * 100) / 100 + ').');
  return g;
};
aksi('kapasitas.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var o = CC.pl.setelan(JSON.stringify(p.setelan || {})), g = CC.periksaSetelanPlanner(o);
  if (g.length) throw CC.galat('VALIDATION', g.join(' '));
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('settings', { kunci: 'PLANNER:' + ctx.me.personId, nilai: JSON.stringify(o), keterangan: 'Kapasitas dan aturan agenda ' + ctx.me.nama }, hasil); return hasil; });
} });
/* blok yang menempati waktu di tanggal t milik orang itu (termasuk kegiatan berulang) */
CC.blokTerpakai = function (pemilikId, t, kecuali) {
  return CC.pl.rentang(CC.semua('agenda'), CC.semua('routines'), pemilikId, t, t).filter(function (a) { return CC.pl.aktif(a) && a.agendaId !== kecuali; });
};
CC.bentrokAgenda = function (row, blok) {
  var x = CC.pl.menit(row.mulai), y = CC.pl.menit(row.selesai);
  return blok.filter(function (a) { return a.tanggal === row.tanggal && CC.pl.menit(a.mulai) < y && CC.pl.menit(a.selesai) > x; });
};
CC.rapikanAgenda = function (r, set) {
  var o = { tanggal: String(r.tanggal || '').trim(), mulai: CC.normJam(r.mulai), selesai: CC.normJam(r.selesai), judul: String(r.judul || '').trim().slice(0, 300),
    kategori: CC.KATEGORI_AGENDA.indexOf(r.kategori) > -1 ? r.kategori : CC.pl.tebakKategori(r.judul, (set || CC.PLANNER_BAWAAN).kataKunci), jenis: CC.JENIS_AGENDA.indexOf(r.jenis) > -1 ? r.jenis : 'Fixed',
    status: CC.STATUS_AGENDA.indexOf(r.status) > -1 ? r.status : 'Planned', catatan: String(r.catatan || '').slice(0, 2000) };
  ['sumberJenis', 'sumberId', 'sumberLangkah', 'sumberTeks', 'routineId'].forEach(function (k) { if (r[k] !== undefined) o[k] = String(r[k]).slice(0, k === 'sumberTeks' ? 1000 : 100); });
  return o;
};
CC.cekAgenda = function (o, set) {
  var g = {};
  if (!CC.u.isoTanggal(o.tanggal)) g.tanggal = 'Tanggal YYYY-MM-DD.';
  if (!o.mulai) g.mulai = 'Jam mulai HH.MM.'; if (!o.selesai) g.selesai = 'Jam selesai HH.MM.';
  if (o.mulai && o.selesai && CC.pl.menit(o.selesai) <= CC.pl.menit(o.mulai)) g.selesai = 'Jam selesai harus setelah jam mulai.';
  var j0 = CC.pl.menit(set.jendela[0]), j1 = CC.pl.menit(set.jendela[1]);
  if (o.mulai && o.selesai && (CC.pl.menit(o.mulai) < j0 || CC.pl.menit(o.selesai) > j1)) g.mulai = 'Di luar jendela jadwal ' + set.jendela[0] + '–' + set.jendela[1] + '.';
  if (!o.judul) g.judul = 'Judul wajib diisi.';
  return Object.keys(g).length ? g : null;
};
/* simpan satu agenda milik sendiri (manual atau ubah). Bentrok ditolak kecuali izinBentrok. */
aksi('agenda.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var r = p.row || {}, set = CC.setelanPlannerKu(ctx.me.personId), lama = r.agendaId ? CC.ambil('agenda', r.agendaId) : null;
  if (r.agendaId && !lama) throw CC.galat('NOT_FOUND', 'Agenda tidak ditemukan.');
  if (lama && lama.pemilikId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Agenda ini milik orang lain.');
  var o = CC.rapikanAgenda(Object.assign({}, lama || {}, r), set), g = CC.cekAgenda(o, set); if (g) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', g);
  if (CC.STATUS_AGENDA.indexOf(o.status) < 0) o.status = 'Planned';
  var b = CC.bentrokAgenda(o, CC.blokTerpakai(ctx.me.personId, o.tanggal, lama ? lama.agendaId : ''));
  if (b.length && !p.izinBentrok) throw CC.galat('CONFLICT', 'Bentrok dengan: ' + b.map(function (x) { return x.mulai + '–' + x.selesai + ' ' + x.judul; }).join('; ') + '.', { mulai: 'Bentrok.' });
  var hasil = {};
  return CC.env.lock(function () {
    if (lama) o.agendaId = lama.agendaId; else { o.pemilikId = ctx.me.personId; o.asal = 'manual'; o.dikunci = o.jenis === 'Fixed'; }
    hasil.agendaId = CC.simpanBaris('agenda', o, hasil).agendaId; return hasil;
  });
} });
CC.wujudkanRutin = function (me, id, hasil) {   // 'R|RTN0001|2026-12-09' → baris agenda nyata
  var x = String(id).split('|'), r = CC.ambil('routines', x[1]);
  if (!r || r.pemilikId !== me.personId || !CC.u.isoTanggal(x[2])) throw CC.galat('NOT_FOUND', 'Kegiatan berulang tidak ditemukan.');
  var ada = CC.semua('agenda').filter(function (a) { return a.routineId === r.routineId && a.tanggal === x[2]; })[0];
  if (ada) return ada;
  return CC.simpanBaris('agenda', { pemilikId: me.personId, tanggal: x[2], mulai: r.mulai, selesai: r.selesai, judul: r.judul, kategori: r.kategori, jenis: 'Fixed', status: 'Planned', asal: 'rutin', dikunci: true, routineId: r.routineId, sumberTeks: r.sumberTeks || '' }, hasil);
};
aksi('agenda.status', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  if (CC.STATUS_AGENDA.indexOf(p.status) < 0) throw CC.galat('VALIDATION', 'Status agenda tidak dikenal.');
  var hasil = {};
  return CC.env.lock(function () {
    var a = /^R\|/.test(String(p.agendaId)) ? CC.wujudkanRutin(ctx.me, p.agendaId, hasil) : CC.ambil('agenda', p.agendaId);
    if (!a) throw CC.galat('NOT_FOUND', 'Agenda tidak ditemukan.');
    if (a.pemilikId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Agenda ini milik orang lain.');
    CC.simpanBaris('agenda', { agendaId: a.agendaId, status: p.status }, hasil); hasil.agendaId = a.agendaId; return hasil;
  });
} });
aksi('agenda.hapus', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var a = CC.ambil('agenda', p.agendaId); if (!a) throw CC.galat('NOT_FOUND', 'Agenda tidak ditemukan.');
  if (a.pemilikId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Agenda ini milik orang lain.');
  if (a.sumberJenis === 'events' || a.asal === 'rutin') throw CC.galat('VALIDATION', 'Blok kegiatan dan kegiatan berulang tidak dihapus. Ubah statusnya menjadi Dibatalkan.');
  var hasil = {}; return CC.env.lock(function () { CC.hapusBaris('agenda', a.agendaId, hasil); return hasil; });
} });
/* terima usulan mesin agenda: diperiksa ulang di server (sumber milik sendiri, tidak bentrok, di dalam jendela) */
aksi('agenda.terapkan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var me = ctx.me, set = CC.setelanPlannerKu(me.personId), blok = CC.u.arr(p.blok).slice(0, 200), galat = [], simpan = [], dipakai = [];
  blok.forEach(function (r, i) {
    var o = CC.rapikanAgenda(Object.assign({}, r, { jenis: r.jenis === 'Optional' ? 'Optional' : 'Flexible', status: 'Planned' }), set), g = CC.cekAgenda(o, set);
    if (g) { galat.push('Blok ' + (i + 1) + ': ' + Object.keys(g).map(function (k) { return g[k]; }).join(' ')); return; }
    if (o.sumberJenis === 'tasks') { var t = CC.ambil('tasks', o.sumberId); if (!t || t.dihapusPada) { galat.push('Blok ' + (i + 1) + ': tugas tidak ditemukan.'); return; } var own = (CC.penugasan(t, CC.semua('task_assignments')).filter(function (a) { return a.peran === 'Owner'; })[0] || {}).personId || t.assigneeId; if (own !== me.personId) { galat.push('Blok ' + (i + 1) + ': Anda bukan Owner tugas ini.'); return; } }
    else if (o.sumberJenis === 'concepts') { if (me.peran !== 'principal' || !CC.ambil('concepts', o.sumberId)) { galat.push('Blok ' + (i + 1) + ': konsep tidak ditemukan.'); return; } }
    else { galat.push('Blok ' + (i + 1) + ': sumber usulan tidak dikenal.'); return; }
    var b = CC.bentrokAgenda(o, CC.blokTerpakai(me.personId, o.tanggal).concat(dipakai));
    if (b.length) { galat.push('Blok ' + (i + 1) + ' (' + o.tanggal + ' ' + o.mulai + '): bentrok dengan ' + b.map(function (x) { return x.judul; }).join(', ') + '.'); return; }
    o.pemilikId = me.personId; o.asal = 'usulan'; o.dikunci = false; dipakai.push(o); simpan.push(o);
  });
  if (galat.length) throw CC.galat('VALIDATION', galat.join(' '));
  var hasil = {}; return CC.env.lock(function () { simpan.forEach(function (o) { CC.simpanBaris('agenda', o, hasil); }); hasil.jumlah = simpan.length; return hasil; });
} });
aksi('rutin.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var r = p.row || {}, lama = r.routineId ? CC.ambil('routines', r.routineId) : null;
  if (r.routineId && !lama) throw CC.galat('NOT_FOUND', 'Kegiatan berulang tidak ditemukan.');
  if (lama && lama.pemilikId !== ctx.me.personId) throw CC.galat('FORBIDDEN', 'Kegiatan berulang ini milik orang lain.');
  var g = Object.assign({}, lama || {}, r), set = CC.setelanPlannerKu(ctx.me.personId);
  var o = { judul: String(g.judul || '').trim().slice(0, 300), kategori: CC.KATEGORI_AGENDA.indexOf(g.kategori) > -1 ? g.kategori : CC.pl.tebakKategori(g.judul, set.kataKunci), hari: CC.u.arr(g.hari).map(Number).filter(function (w) { return w >= 0 && w <= 6; }),
    mulai: CC.normJam(g.mulai), selesai: CC.normJam(g.selesai), mulaiBerlaku: CC.u.isoTanggal(g.mulaiBerlaku) ? g.mulaiBerlaku : CC.u.hariIni(), sampai: CC.u.isoTanggal(g.sampai) ? g.sampai : '', aktif: g.aktif === undefined || g.aktif === '' ? true : CC.u.bool(g.aktif), sumberTeks: String(g.sumberTeks || '').slice(0, 1000) };
  var e = {}; if (!o.judul) e.judul = 'Wajib diisi.'; if (!o.hari.length) e.hari = 'Pilih minimal satu hari.'; if (!o.mulai || !o.selesai || CC.pl.menit(o.selesai) <= CC.pl.menit(o.mulai)) e.mulai = 'Jam mulai dan selesai HH.MM, selesai setelah mulai.';
  if (Object.keys(e).length) throw CC.galat('VALIDATION', 'Periksa isian yang ditandai.', e);
  var hasil = {}; return CC.env.lock(function () { if (lama) o.routineId = lama.routineId; else o.pemilikId = ctx.me.personId; hasil.routineId = CC.simpanBaris('routines', o, hasil).routineId; return hasil; });
} });
/* blok agenda kegiatan pengembangan (PRD 10: blok agenda hanya untuk Terdaftar ke atas; Ditolak/Dibatalkan → blok Dibatalkan, tidak dihapus) */
CC.sinkronAgendaKegiatan = function (e, pemilikId, hasil) {
  var blok = CC.semua('agenda').filter(function (a) { return a.sumberJenis === 'events' && a.sumberId === e.eventId; }), aktif = blok.filter(CC.pl.aktif)[0];
  var waktuOk = CC.u.isoTanggal(e.tanggal) && CC.normJam(e.mulai) && CC.normJam(e.selesai) && CC.pl.menit(e.selesai) > CC.pl.menit(e.mulai);
  if (e.status === 'Terdaftar' && waktuOk) {
    var o = { tanggal: e.tanggal, mulai: CC.normJam(e.mulai), selesai: CC.normJam(e.selesai), judul: e.judul };
    if (aktif) { if (aktif.tanggal !== o.tanggal || aktif.mulai !== o.mulai || aktif.selesai !== o.selesai || aktif.judul !== o.judul) CC.simpanBaris('agenda', Object.assign({ agendaId: aktif.agendaId }, o), hasil); }
    else CC.simpanBaris('agenda', Object.assign(o, { pemilikId: pemilikId, kategori: 'Learning', jenis: 'Fixed', status: 'Planned', asal: 'kegiatan', dikunci: true, sumberJenis: 'events', sumberId: e.eventId }), hasil);
  } else if (e.status === 'Diikuti' && aktif) CC.simpanBaris('agenda', { agendaId: aktif.agendaId, status: 'Completed' }, hasil);
  else if (['Menunggu keputusan', 'Ditolak', 'Dibatalkan'].indexOf(e.status) > -1 && aktif) CC.simpanBaris('agenda', { agendaId: aktif.agendaId, status: 'Dibatalkan' }, hasil);
};
/* naik dari v1.9.0: kegiatan Terdaftar (hari ini ke depan) yang belum punya blok agenda. Dibuat hanya setelah principal menyetujui. */
CC.kegiatanTanpaBlok = function (hariIni) {
  var ada = {}; CC.semua('agenda').forEach(function (a) { if (a.sumberJenis === 'events' && CC.pl.aktif(a)) ada[a.sumberId] = 1; });
  return CC.semua('events').filter(function (e) { return e.status === 'Terdaftar' && !ada[e.eventId] && CC.u.isoTanggal(e.tanggal) && e.tanggal >= hariIni && CC.normJam(e.mulai) && CC.normJam(e.selesai) && CC.pl.menit(e.selesai) > CC.pl.menit(e.mulai); });
};
aksi('agenda.sinkronKegiatan', { roles: P, tulis: true, fn: function (ctx) {
  var hasil = {}, n = 0;
  return CC.env.lock(function () { CC.kegiatanTanpaBlok(CC.u.hariIni()).forEach(function (e) { CC.sinkronAgendaKegiatan(e, ctx.me.personId, hasil); n++; }); hasil.jumlah = n; return hasil; });
} });
/* ---- input jadwal cepat lewat Inbox (PRD 11.4): aturan tetap, bukan AI */
CC.NAMA_HARI = { minggu: 0, ahad: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6 };
CC.NAMA_BULAN = { jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2, apr: 3, april: 3, mei: 4, jun: 5, juni: 5, jul: 6, juli: 6, agu: 7, agt: 7, agustus: 7, sep: 8, sept: 8, september: 8, okt: 9, oktober: 9, nov: 10, november: 10, des: 11, desember: 11 };
CC.pl.bacaTeks = function (teks, acuan, set) {
  set = set || CC.PLANNER_BAWAAN; var hasil = [], tglKonteks = null, durB = Number(set.durasiBawaan) || 60, j0 = CC.pl.menit(set.jendela[0]), j1 = CC.pl.menit(set.jendela[1]);
  var namaHari = '(minggu|ahad|senin|selasa|rabu|kamis|jum\'?at|sabtu)';
  var rxHari = new RegExp('(^|[^a-z])' + namaHari + '(?=$|[^a-z])', 'i'), rxRel = /(^|[^a-z])(hari ini|besok|lusa)(?=$|[^a-z])/i;
  var rxTglAngka = /(^|[^\d])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=$|[^\d])/;
  var rxTglNama = new RegExp('(^|[^\\d])(\\d{1,2})\\s+(' + Object.keys(CC.NAMA_BULAN).sort(function (a, b) { return b.length - a.length; }).join('|') + ')(?=$|[^a-z])(?:\\s+(\\d{4}))?', 'i');
  var rxRentang = /(?:(?:jam|pukul|pkl\.?)\s*)?(\d{1,2})(?:[.:](\d{2}))?\s*(?:-|–|s\.?\s?d\.?|sampai|hingga)\s*(\d{1,2})(?:[.:](\d{2}))?(?=$|[^\d])/i;
  var rxTunggal = /(?:(?:jam|pukul|pkl\.?)\s*(\d{1,2})(?:[.:](\d{2}))?(?=$|[^\d]))|(?:(^|[^\d/])(\d{1,2})[.:](\d{2})(?=$|[^\d]))/i;
  var rxBerulang = new RegExp('(?:setiap|tiap)\\s+' + namaHari + '(?=$|[^a-z])', 'i');
  var kunciHari = function (s) { s = s.toLowerCase().replace("'", ''); return CC.NAMA_HARI[s]; };
  var tglDariHari = function (nm) { var w = kunciHari(nm), d = CC.pl.hariKe(acuan); return CC.pl.tambahHari(acuan, (w - d + 7) % 7); };
  var tglDari = function (d, bl, th) {
    var y = th ? (+th < 100 ? 2000 + +th : +th) : Number(acuan.slice(0, 4)), x = new Date(Date.UTC(y, bl, +d));
    if (x.getUTCMonth() !== bl) return null;
    var iso = x.toISOString().slice(0, 10);
    if (!th && CC.u.hari(acuan, iso) < -60) iso = new Date(Date.UTC(y + 1, bl, +d)).toISOString().slice(0, 10);
    return iso;
  };
  String(teks || '').split(/\r?\n/).forEach(function (asli, no) {
    var s = ' ' + asli.trim() + ' ', m; if (!asli.trim()) return;
    var r = { baris: no + 1, teks: asli.trim(), tanggal: '', mulai: '', selesai: '', judul: '', kategori: '', berulang: null, catatan: [], tanpaJam: false }, tgl = null;
    if ((m = s.match(rxBerulang))) { r.berulang = kunciHari(m[1]); s = s.replace(m[0], ' '); }
    if ((m = s.match(rxTglAngka))) { tgl = tglDari(m[2], +m[3] - 1, m[4]); s = s.replace(m[0], m[1] + ' '); if (!tgl) r.catatan.push('tanggal tidak valid'); }
    else if ((m = s.match(rxTglNama))) { tgl = tglDari(m[2], CC.NAMA_BULAN[m[3].toLowerCase()], m[4]); s = s.replace(m[0], m[1] + ' '); }
    else if ((m = s.match(rxRel))) { tgl = CC.pl.tambahHari(acuan, { 'hari ini': 0, besok: 1, lusa: 2 }[m[2].toLowerCase()]); s = s.replace(m[0], m[1] + ' '); }
    if (r.berulang === null && (m = s.match(rxHari))) { var dn = tglDariHari(m[2]); if (!tgl) tgl = dn; else if (tgl !== dn) r.catatan.push('nama hari tidak cocok dengan tanggal'); s = s.replace(m[0], m[1] + ' '); }
    var m0 = null, m1 = null;
    if ((m = s.match(rxRentang)) && +m[1] <= 24 && +m[3] <= 24 && +(m[2] || 0) < 60 && +(m[4] || 0) < 60) { m0 = +m[1] * 60 + +(m[2] || 0); m1 = +m[3] * 60 + +(m[4] || 0); s = s.replace(m[0], ' '); }
    else if ((m = s.match(rxTunggal))) { var hh = +(m[1] || m[4]), mm = +(m[2] || m[5] || 0); if (hh <= 23 && mm < 60) { m0 = hh * 60 + mm; m1 = m0 + durB; r.catatan.push('durasi bawaan ' + durB + ' menit, perlu cek'); s = s.replace(m[0], (m[3] || '') + ' '); } }
    if (m0 !== null && m0 >= 60 && m0 < 360) { m0 += 720; m1 += m1 < 720 ? 720 : 0; r.catatan.push('jam dibaca siang, perlu cek'); }
    if (m0 !== null && m1 <= m0 && m1 + 720 > m0 && m1 < 720) m1 += 720;
    if (m0 !== null && m1 <= m0) { m1 = m0 + durB; r.catatan.push('jam selesai tidak valid, perlu cek'); }
    var judul = s.replace(/(^|\s)(jam|pukul|pkl\.?)(?=\s|$)/ig, ' ').replace(/^[\s,.;:\-–]+|[\s,.;:\-–]+$/g, '').replace(/\s{2,}/g, ' ').trim();
    if (m0 === null && !judul && tgl) { tglKonteks = tgl; return; }   // baris yang hanya berisi tanggal
    if (m0 === null && !judul) return;
    r.judul = judul ? judul.charAt(0).toUpperCase() + judul.slice(1) : CC.KOSONG;
    r.kategori = CC.pl.tebakKategori(judul, set.kataKunci);
    if (r.berulang === null) { r.tanggal = tgl || tglKonteks || acuan; if (!tgl && !tglKonteks) r.catatan.push('tanpa tanggal: dianggap hari ini'); }
    if (m0 === null) { r.tanpaJam = true; r.catatan.push('tanpa jam: menjadi item Inbox'); }
    else { r.mulai = CC.pl.jam(m0); r.selesai = CC.pl.jam(Math.min(m1, 1439)); if (m0 < j0 || m1 > j1) r.catatan.push('di luar jendela ' + set.jendela[0] + '–' + set.jendela[1]); }
    r.kegiatan = r.berulang === null && !r.tanpaJam && CC.tebakJenisKegiatan(judul) !== 'Lainnya';
    hasil.push(r);
  });
  return hasil;
};
/* bentrok antarbaris dan terhadap agenda yang ada; dipakai pratinjau dan server */
CC.pl.tandaiBentrok = function (rows, blokAda) {
  rows.forEach(function (r, i) {
    r.bentrok = '';
    if (!r.tanggal || !r.mulai || r.tanpaJam) return;
    var x = CC.pl.menit(r.mulai), y = CC.pl.menit(r.selesai), nama = [];
    (blokAda || []).forEach(function (a) { if (a.tanggal === r.tanggal && CC.pl.aktif(a) && CC.pl.menit(a.mulai) < y && CC.pl.menit(a.selesai) > x) nama.push(a.judul); });
    rows.slice(0, i).forEach(function (q) { if (q.tanggal === r.tanggal && q.mulai && !q.tanpaJam && CC.pl.menit(q.mulai) < y && CC.pl.menit(q.selesai) > x) nama.push('baris ' + q.baris); });
    if (nama.length) r.bentrok = 'bentrok: ' + nama.join(', ');
  });
  return rows;
};
aksi('agenda.bacaTeks', { roles: SEMUA, fn: function (ctx, p) {
  var set = CC.setelanPlannerKu(ctx.me.personId), acuan = CC.u.isoTanggal(p.acuan) ? p.acuan : CC.u.hariIni();
  var rows = CC.pl.bacaTeks(p.teks, acuan, set);
  if (rows.length > Number(set.maksBaris)) throw CC.galat('VALIDATION', 'Maksimal ' + set.maksBaris + ' baris per tempel.');
  var tgl = rows.map(function (r) { return r.tanggal; }).filter(Boolean).sort(), ada = tgl.length ? CC.pl.rentang(CC.semua('agenda'), CC.semua('routines'), ctx.me.personId, tgl[0], tgl[tgl.length - 1]) : [];
  return { baris: CC.pl.tandaiBentrok(rows, ada) };
} });
/* simpan hasil tempel yang sudah disetujui. Baris bentrok hanya disimpan bila dicentang ulang (konfirmasi). */
aksi('agenda.simpanBanyak', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var me = ctx.me, set = CC.setelanPlannerKu(me.personId), rows = CC.u.arr(p.baris), pr = me.peran === 'principal';
  if (rows.length > Number(set.maksBaris)) throw CC.galat('VALIDATION', 'Maksimal ' + set.maksBaris + ' baris per tempel.');
  var galat = [], rencana = [], tgl = [];
  rows.forEach(function (r) { if (r.tanggal) tgl.push(r.tanggal); }); tgl.sort();
  var ada = tgl.length ? CC.pl.rentang(CC.semua('agenda'), CC.semua('routines'), me.personId, tgl[0], tgl[tgl.length - 1]) : [];
  var cek = CC.pl.tandaiBentrok(rows.map(function (r) { return { baris: r.baris, tanggal: r.berulang === null || r.berulang === undefined || r.berulang === '' ? r.tanggal : '', mulai: CC.normJam(r.mulai), selesai: CC.normJam(r.selesai), tanpaJam: !!r.tanpaJam, judul: r.judul }; }), ada);
  rows.forEach(function (r, i) {
    var label = 'Baris ' + (r.baris || i + 1), judul = String(r.judul || '').trim();
    if (!judul) { galat.push(label + ': judul kosong.'); return; }
    if (r.tanpaJam) { rencana.push({ t: 'inbox', r: r }); return; }
    if (r.berulang !== null && r.berulang !== undefined && r.berulang !== '') { rencana.push({ t: 'rutin', r: r }); return; }
    var o = CC.rapikanAgenda({ tanggal: r.tanggal, mulai: r.mulai, selesai: r.selesai, judul: judul, kategori: r.kategori, jenis: 'Fixed', sumberTeks: r.teks || '' }, set), g = CC.cekAgenda(o, set);
    if (g) { galat.push(label + ': ' + Object.keys(g).map(function (k) { return g[k]; }).join(' ')); return; }
    if (cek[i].bentrok && !r.konfirmasiBentrok) { galat.push(label + ': ' + cek[i].bentrok + '. Centang konfirmasi bila tetap ingin disimpan.'); return; }
    rencana.push({ t: 'agenda', r: r, o: o, kegiatan: pr && CC.tebakJenisKegiatan(judul) !== 'Lainnya' ? (r.terdaftar ? 'Terdaftar' : 'Menunggu keputusan') : '' });
  });
  if (galat.length) throw CC.galat('VALIDATION', galat.join(' '));
  var hasil = {}, n = { agenda: 0, rutin: 0, inbox: 0, kegiatan: 0, menunggu: 0 };
  return CC.env.lock(function () {
    rencana.forEach(function (x) {
      if (x.t === 'inbox') { CC.simpanBaris('inbox', { isi: (x.r.tanggal ? x.r.tanggal + ': ' : '') + String(x.r.judul).trim(), jenis: 'catatan', status: 'baru', pemilikId: me.personId }, hasil); n.inbox++; return; }
      if (x.t === 'rutin') { CC.simpanBaris('routines', { pemilikId: me.personId, judul: String(x.r.judul).trim().slice(0, 300), kategori: CC.KATEGORI_AGENDA.indexOf(x.r.kategori) > -1 ? x.r.kategori : 'Lainnya', hari: [Number(x.r.berulang)], mulai: CC.normJam(x.r.mulai), selesai: CC.normJam(x.r.selesai), mulaiBerlaku: CC.u.hariIni(), sampai: '', aktif: true, sumberTeks: x.r.teks || '' }, hasil); n.rutin++; return; }
      if (x.kegiatan) {   // pola kegiatan pengembangan: hanya yang dikonfirmasi menjadi Terdaftar dengan blok agenda
        var ev = CC.semua('events').filter(function (e) { return CC.normTeks(e.judul) === CC.normTeks(x.o.judul) && e.tanggal === x.o.tanggal; })[0];
        if (!ev) { var row = { judul: x.o.judul, jenis: CC.tebakJenisKegiatan(x.o.judul), tanggal: x.o.tanggal, mulai: x.o.mulai, selesai: x.o.selesai, status: x.kegiatan, sumber: 'Inbox · tempel jadwal', dokumen: [], catatanBelajar: {}, dibuatOleh: me.personId }; ev = CC.simpanBaris('events', row, hasil); n.kegiatan++; }
        if (x.kegiatan !== 'Terdaftar') { n.menunggu++; return; }
        x.o.sumberJenis = 'events'; x.o.sumberId = ev.eventId;
      }
      CC.simpanBaris('agenda', Object.assign(x.o, { pemilikId: me.personId, asal: 'inbox', dikunci: true, status: 'Planned' }), hasil); n.agenda++;
    });
    hasil.ringkas = n; return hasil;
  });
} });
/* ---- Weekly Review (PRD 11.7): disusun saat halaman dibuka, bukan oleh pemicu terjadwal */
CC.ringkasMingguan = function (me, sn, data, riwayat, hariIni) {
  var hari = []; for (var i = 0; i < 7; i++) hari.push(CC.pl.tambahHari(sn, i));
  var akhir = hari[6], dalam = function (t) { t = String(t || '').slice(0, 10); return t >= sn && t <= akhir; }, pr = me.peran === 'principal';
  var ag = (data.agenda || []).filter(function (a) { return a.pemilikId === me.personId && dalam(a.tanggal) && a.status !== 'Dibatalkan'; });
  var plan = ag.reduce(function (s, a) { return s + CC.pl.durasi(a); }, 0), done = ag.filter(function (a) { return a.status === 'Completed'; }), mDone = done.reduce(function (s, a) { return s + CC.pl.durasi(a); }, 0);
  var porsi = {}; done.forEach(function (a) { porsi[a.kategori || 'Lainnya'] = (porsi[a.kategori || 'Lainnya'] || 0) + CC.pl.durasi(a); });
  var asg = data.task_assignments || [], milikku = function (t) { return pr || ((CC.penugasan(t, asg).filter(function (a) { return a.peran === 'Owner'; })[0] || {}).personId || t.assigneeId) === me.personId; };
  var tugas = (data.tasks || []).filter(function (t) { return !t.dihapusPada && milikku(t); });
  var selesai = tugas.filter(function (t) { return t.status === 'Selesai' && dalam(t.selesaiPada); });
  var lewat = tugas.filter(function (t) { return t.status !== 'Selesai' && CC.u.isoTanggal(t.tenggat) && dalam(t.tenggat) && t.tenggat < hariIni; });
  var tunda = (data.agenda || []).filter(function (a) { return a.pemilikId === me.personId && dalam(a.tanggal) && (a.status === 'Rescheduled' || a.status === 'Dibatalkan'); });
  var gerak = {}; selesai.forEach(function (t) { gerak[t.projectId] = 1; });
  (data.journal || []).forEach(function (j) { if (dalam(j.tanggal)) gerak[j.projectId] = 1; }); (data.checkpoints || []).forEach(function (c) { if (dalam(c.tanggal)) gerak[c.projectId] = 1; });
  (data.tasks || []).forEach(function (t) { if (t.status === 'Selesai' && dalam(t.selesaiPada)) gerak[t.projectId] = 1; });
  var diam = (data.projects || []).filter(function (p) { return !p.dihapusPada && !CC.u.bool(p.arsip) && (!p.statusKerja || p.statusKerja === 'Aktif') && !gerak[p.projectId]; }).map(function (p) { return { projectId: p.projectId, nama: p.nama }; });
  var naik = function (kol, urut) { var o = {}; (riwayat || []).forEach(function (r) { if (r.kolom === kol && dalam(r.waktu) && urut.indexOf(r.nilaiBaru) > urut.indexOf(r.nilaiLama)) o[r.recordId] = 1; }); return Object.keys(o).length; };
  var konsep = pr ? naik('status', CC.STATUS_BELAJAR) : null, paper = naik('statusBaca', CC.STATUS_BACA);
  var porsiPersen = function (k) { return mDone ? Math.round((porsi[k] || 0) / mDone * 1000) / 10 : null; };
  return { mingguMulai: sn, mingguAkhir: akhir, menitRencana: plan, menitSelesai: mDone, realisasi: plan ? Math.round(mDone / plan * 1000) / 10 : null, porsi: porsi,
    porsiRiset: porsiPersen('Riset'), porsiInstitusi: porsiPersen('Institusi'), tugasSelesai: selesai.length, blokTertunda: tunda.length, tugasLewat: lewat.length,
    proyekDiam: diam, konsepNaik: konsep, paperDiproses: paper };
};
aksi('review.mingguan', { roles: SEMUA, fn: function (ctx, p) {
  var hi = CC.u.hariIni(), sn = CC.pl.senin(CC.u.isoTanggal(p.mingguMulai) ? p.mingguMulai : hi), d = {};
  CC.KOLEKSI_DATA.forEach(function (t) { d[t] = CC.semua(t); }); d = CC.saringSnapshot(ctx.me, d);
  var akhir = CC.pl.tambahHari(sn, 6), koleksi = { concepts: 1, papers: 1 }, lihat = {};
  (d.papers || []).forEach(function (x) { lihat[x.paperId] = 1; }); (d.concepts || []).forEach(function (x) { lihat[x.conceptId] = 1; });
  var riwayat = CC.env.db.all('change_history').filter(function (r) { var w = String(r.waktu || '').slice(0, 10); return koleksi[r.koleksi] && w >= sn && w <= akhir && lihat[r.recordId]; });
  var simpanan = CC.semua('weekly_reviews').filter(function (w) { return w.pemilikId === ctx.me.personId && w.mingguMulai === sn; })[0] || null;
  return { ringkas: CC.ringkasMingguan(ctx.me, sn, d, riwayat, hi), simpanan: simpanan, pertanyaan: CC.PERTANYAAN_REVIEW };
} });
CC.PERTANYAAN_REVIEW = ['Apakah waktu riset minggu ini cukup?', 'Proyek mana yang tidak bergerak, dan mengapa?', 'Apakah waktu administratif berlebih?', 'Apakah target belajar tercapai?', 'Apa yang diubah minggu depan?'];
aksi('review.simpan', { roles: SEMUA, tulis: true, fn: function (ctx, p) {
  var sn = CC.pl.senin(CC.u.isoTanggal(p.mingguMulai) ? p.mingguMulai : CC.u.hariIni()), jawab = CC.u.arr(p.jawaban).slice(0, 5).map(function (x) { return String(x || '').slice(0, 4000); });
  var lama = CC.semua('weekly_reviews').filter(function (w) { return w.pemilikId === ctx.me.personId && w.mingguMulai === sn; })[0];
  var hasil = {}; return CC.env.lock(function () { CC.simpanBaris('weekly_reviews', { reviewId: lama ? lama.reviewId : undefined, pemilikId: ctx.me.personId, mingguMulai: sn, jawaban: jawab, ringkasan: CC.u.obj(p.ringkasan) || {} }, hasil); return hasil; });
} });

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
CC.URUT_IMPOR = ['people', 'projects', 'courses', 'papers', 'domains', 'topics', 'concepts', 'milestones', 'offerings', 'rps_plan', 'tasks', 'task_assignments', 'memberships', 'syntheses', 'research_ideas', 'relations', 'journal', 'checkpoints', 'project_papers', 'concept_items', 'learning', 'inbox', 'documents', 'assessments', 'assessment_results', 'submissions', 'project_meta', 'meeting_actual', 'materials', 'adaptation_log', 'events', 'routines', 'agenda', 'weekly_reviews'];   // v1.11.0: koleksi Teaching Ops, Events, dan Planner ikut diproses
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
  domains: function (r) { return CC.normTeks(r.kode) ? 'kode:' + CC.normTeks(r.kode) : (CC.normTeks(r.nama) ? 'nama:' + CC.normTeks(r.nama) : ''); },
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
  project_meta: function (r) { return r.projectId && r.kunci ? r.projectId + '|' + r.kunci : ''; },
  task_assignments: function (r) { return r.taskId && r.personId ? r.taskId + '|' + r.personId + '|' + r.peran : ''; },
  memberships: function (r) { return r.personId && r.targetId ? r.personId + '|' + r.targetJenis + '|' + r.targetId : ''; },
  topics: function (r) { return CC.normTeks(r.kode) ? 'kode:' + CC.normTeks(r.kode) : ''; },
  syntheses: function (r) { return r.topicId && r.versi ? r.topicId + '|' + r.versi : ''; },
  research_ideas: function (r) { return r.topicId && CC.normTeks(r.judul) ? r.topicId + '|' + CC.normTeks(r.judul) : ''; },
  rps_plan: function (r) { return r.offeringId && r.minggu ? r.offeringId + '|' + (r.versiRps || '') + '|' + r.minggu : ''; },
  meeting_actual: function (r) { return r.offeringId && r.minggu ? r.offeringId + '|' + r.minggu : ''; },
  materials: function (r) { return r.offeringId && CC.normTeks(r.nama) ? [r.offeringId, r.minggu, r.peran, CC.normTeks(r.nama), r.versi || 1].join('|') : ''; },
  adaptation_log: function (r) { return r.offeringId && CC.normTeks(r.alasan) ? [r.offeringId, r.minggu, CC.normTeks(r.alasan)].join('|') : ''; },
  events: function (r) { return CC.normTeks(r.judul) && r.tanggal ? CC.normTeks(r.judul) + '|' + r.tanggal : ''; },
  agenda: function (r) { return r.tanggal && CC.normJam(r.mulai) && CC.normTeks(r.judul) ? [r.pemilikId, r.tanggal, CC.normJam(r.mulai), CC.normTeks(r.judul)].join('|') : ''; },
  routines: function (r) { return CC.normTeks(r.judul) && CC.normJam(r.mulai) ? [r.pemilikId, CC.normTeks(r.judul), CC.u.arr(r.hari).join(','), CC.normJam(r.mulai)].join('|') : ''; },
  weekly_reviews: function (r) { return r.pemilikId && r.mingguMulai ? r.pemilikId + '|' + r.mingguMulai : ''; },
  relations: function (r) { return r.dariId && r.keId ? [r.dariJenis, r.dariId, r.keJenis, r.keId, r.jenis].join('|') : ''; }
};
/* Templat impor tahap 1. Templat modul lain (RPS, konsep-bidang, kegiatan, jadwal) ditambahkan pada tahapnya. */
CC.TEMPLAT = {
  umum: { label: 'Paket KELINDAN (semua koleksi)', modul: 'umum', koleksi: CC.KOLEKSI_DATA,
    kunci: 'ID, atau kunci alami tiap koleksi', alias: {} },
  'paper-ekstraksi': { label: 'Paper beserta hasil ekstraksi', modul: 'library', koleksi: ['papers', 'project_papers'],
    kunci: 'DOI, atau judul + tahun yang dinormalkan',
    alias: { papers: { judul: 'title', penulis: 'authors', tahun: 'year', jurnal: 'venue', sitasi: 'citation', masalah: 'problem', metode: 'method', teori: 'theory', temuan: 'findings', konteks: 'context', keterbatasan: 'limitations', ringkasan: 'summary', doiUrl: 'url', tautan: 'url', abstract: 'abstrak', keywords: 'kataKunci' } } },
  'proyek-proposal': { label: 'Proyek beserta milestone dan tugas', modul: 'projects', koleksi: ['projects', 'milestones', 'tasks'],
    kunci: 'proyek: nama; milestone dan tugas: proyek + nama',
    alias: { projects: { judul: 'nama', penanggungJawab: 'pjId', luaran: 'output' }, tasks: { judul: 'nama', estimasi: 'estimasiMenit' }, milestones: { judul: 'nama' } } },
  'konsep-bidang': { label: 'Bidang dan daftar konsep Knowledge Hub', modul: 'knowledge', koleksi: ['domains', 'concepts'],
    kunci: 'bidang: kode atau nama; konsep: nama baku. Prasyarat ditulis sebagai ref konsep lain dalam paket yang sama',
    alias: { domains: { judul: 'nama', bidang: 'nama' }, concepts: { judul: 'namaBaku', nama: 'namaBaku', ringkasan: 'penjelasan', estimasiMenit: 'estMenit', bidangId: 'domainId' } } },
  'rps-16-pertemuan': { label: 'Rencana RPS per minggu (Teaching Ops)', modul: 'teaching', koleksi: ['rps_plan'],
    kunci: 'offering + versi RPS + minggu. Rencana yang sudah ada tidak diubah; versi kosong = versi baru',
    alias: { rps_plan: { pertemuan: 'minggu', ke: 'minggu', tanggal: 'tanggalRencana', topik: 'materiRencana', materi: 'materiRencana', subcpmk: 'subCpmk', versi: 'versiRps' } } },
  kegiatan: { label: 'Kegiatan pengembangan diri (Development & Events)', modul: 'events', koleksi: ['events'],
    kunci: 'nama kegiatan + tanggal. Kegiatan baru selalu berstatus Menunggu keputusan',
    alias: { events: { nama: 'judul', waktu_mulai: 'mulai', waktu_selesai: 'selesai', deadline_pendaftaran: 'deadlineDaftar' } } },
  'jadwal-mingguan': { label: 'Jadwal mingguan (Today & Planner)', modul: 'planner', koleksi: ['agenda'],
    kunci: 'tanggal + jam mulai + judul (per pemilik). Agenda yang bentrok ditandai Galat dan tidak disimpan',
    alias: { agenda: { nama: 'judul', kegiatan: 'judul', jam_mulai: 'mulai', jam_selesai: 'selesai', waktu_mulai: 'mulai', waktu_selesai: 'selesai' } } }
};
/* v1.11.0 External AI Workflow (PRD 2.3 Bab 12): KELINDAN tidak memanggil layanan AI dan tidak menyimpan kunci API.
 * Pengguna menyalin prompt, menjalankannya sendiri di AI eksternal, lalu mengimpor hasilnya lewat Import Center. */
CC.PROMPT_KHUSUS = {
  'rps-16-pertemuan': 'Masukan: berkas RPS (PDF atau Word).\n- Buat satu baris rps_plan untuk setiap minggu yang tertulis di RPS (biasanya 1 sampai 16), urut menurut minggu.\n- offeringId: {offeringId}. versiRps: kosongkan ("") agar KELINDAN membuat versi baru.\n- materiRencana: pokok bahasan minggu itu persis seperti di RPS. subCpmk: kode Sub-CPMK persis seperti di RPS (mis. "Sub-CPMK-2"); bila lebih dari satu, pisahkan dengan koma.\n- metode: metode atau bentuk pembelajaran yang tertulis. tanggalRencana: hanya bila RPS menuliskan tanggal.\n- Minggu UTS dan UAS tetap ditulis sebagai baris bila RPS mencantumkannya.',
  'konsep-bidang': 'Masukan: silabus, buku, atau catatan belajar.\n- domains: satu baris untuk bidang, dengan "ref": "b1", nama, dan kode singkat bila ada di sumber.\n- concepts: satu baris per konsep, "ref": "k1", "k2", dan seterusnya; domainId: "b1"; namaBaku; jenisMateri salah satu dari Teori, Topik, Metode, Studi Kasus; level salah satu dari Basic, Intermediate, Advanced bila sumber menunjukkannya; penjelasan ringkas dari sumber.\n- prasyarat: larik ref konsep lain di paket yang sama (mis. ["k1"]) hanya bila sumber menyebut urutan atau ketergantungan.\n- estMenit: hanya bila sumber menyebut durasi. Jangan isi kolom status.',
  'paper-ekstraksi': 'Masukan: berkas paper atau ekspor bibliografi.\n- papers: satu baris per paper. title, authors, year, venue, doi, url persis seperti di sumber.\n- abstrak, problem (masalah), method (metode), findings (temuan), limitations (keterbatasan), context, theory, gap: isi hanya dari teks paper; tulis "" bila tidak dibahas.\n- Jangan membuat DOI, tahun, atau nama penulis yang tidak tertulis.',
  'proyek-proposal': 'Masukan: berkas proposal.\n- projects: satu baris, "ref": "p1", nama, jenis salah satu dari riset, pengajaran, konsultansi, pengembangan diri, tim; tujuan; output (luaran); tenggat hanya bila tertulis.\n- milestones: projectId "p1", "ref": "m1" dan seterusnya, nama, target (tanggal) hanya bila tertulis.\n- tasks: projectId "p1", milestoneId ref milestone, nama berupa langkah konkret (bukan "kerjakan proyek"), estimasiMenit hanya bila proposal menyebut durasi.',
  'jadwal-mingguan': 'Masukan: teks jadwal, undangan rapat, atau tangkapan layar kalender.\n- agenda: satu baris per kegiatan yang tanggal dan jamnya pasti. tanggal YYYY-MM-DD; mulai dan selesai HH.MM (24 jam); judul ditulis apa adanya; singkatan unit (mis. DPMPI) tidak diperluas.\n- kategori salah satu dari Riset, Pengajaran, Tim, Learning, Kerja Sama, Institusi, Personal, Lainnya. jenis: "Fixed".\n- Undangan tanpa jam pasti tidak dimasukkan ke agenda; catat di larik "catatan".',
  kegiatan: 'Masukan: poster atau undangan kegiatan.\n- events: judul, jenis (Seminar, Konferensi, Webinar, Workshop, Pelatihan, Pelatihan internal, Guest lecture, Sertifikasi, Short course, Kunjungan industri, Pertukaran akademik, International academic event, Lainnya), tanggal, mulai dan selesai HH.MM, penyelenggara, lokasi, tautan pendaftaran, deadlineDaftar, tema.\n- Jangan isi kolom status; KELINDAN selalu memulai dari Menunggu keputusan.'
};
CC.KEBUTUHAN_AI = [   // PRD Tabel promptAI
  { id: 'rps', l: 'RPS 16 pertemuan', masukan: 'Berkas RPS (PDF atau Word)', templat: 'rps-16-pertemuan', isian: 'offeringId' },
  { id: 'konsep', l: 'Konsep bidang', masukan: 'Silabus, buku, atau catatan belajar', templat: 'konsep-bidang' },
  { id: 'paper', l: 'Paper dan ekstraksi', masukan: 'Berkas paper atau ekspor bibliografi', templat: 'paper-ekstraksi' },
  { id: 'proyek', l: 'Proyek dari proposal', masukan: 'Berkas proposal', templat: 'proyek-proposal' },
  { id: 'jadwal', l: 'Jadwal mingguan', masukan: 'Teks jadwal atau undangan rapat', templat: 'jadwal-mingguan' },
  { id: 'kegiatan', l: 'Kegiatan', masukan: 'Poster atau undangan', templat: 'kegiatan' },
  { id: 'revisi', l: 'Revisi data yang sudah ada', masukan: 'Paket ekspor dari KELINDAN', templat: 'umum', revisi: true }
];
CC.promptRevisi = function (tugas) {
  return 'Anda membantu merevisi data aplikasi KELINDAN. Saya melampirkan satu paket ekspor KELINDAN (JSON). Jawab HANYA dengan satu blok JSON, tanpa penjelasan lain.\n\n' +
    'Aturan:\n1. Kembalikan paket dengan struktur yang sama persis: app, format, versiFormat, versiSkema, modul, templat, koleksi. Isi "sumber" dengan nama alat AI yang Anda pakai dan "dibuat" dengan waktu sekarang (ISO 8601).\n' +
    '2. Pertahankan setiap ID dan nama koleksi. Jangan menambah atau menghapus baris kecuali saya minta.\n' +
    '3. Ubah hanya kolom yang perlu direvisi. Kolom yang tidak berubah boleh dibiarkan seperti semula.\n' +
    '4. Nilai yang tidak diketahui ditulis "". JANGAN menebak angka, tanggal, DOI, nama penulis, atau rujukan.\n' +
    '5. Catat setiap perubahan penting di larik "catatan" (mis. "TSK0003: estimasi diisi dari jadwal proposal").\n' +
    'Hasil Anda akan saya impor dengan mode Update; baris yang tidak berubah akan dilewati.\n\nYang perlu direvisi:\n' + (String(tugas || '').trim() || '[tulis permintaan revisi Anda di sini]') + '\n\nPaket ekspor:\n[tempel isi berkas ekspor di sini]';
};
CC.promptTemplat = function (nama, isian) {
  var tp = CC.TEMPLAT[nama] || CC.TEMPLAT.umum, kol = {};
  tp.koleksi.forEach(function (t) { kol[t] = CC.SKEMA[t].kolom.filter(function (k) { return ['dibuat', 'diperbarui', 'dihapusPada', 'dihapusOleh', 'grupHapus', 'dibuatOleh', 'pemilikId', 'asal', 'dikunci', 'sumberJenis', 'sumberId', 'sumberLangkah', 'routineId', 'status', 'statusBaca', 'readStatus', 'verification', 'verifiedAt', 'verifiedSource'].indexOf(k) < 0; }); });
  var contoh = { app: 'KELINDAN', format: 'pertukaran', versiFormat: CC.FORMAT_PAKET, versiSkema: CC.VERSI_SKEMA, modul: tp.modul, templat: nama, sumber: 'AI eksternal: [nama alat]', dibuat: '[waktu ISO 8601]', koleksi: {}, catatan: [] };
  tp.koleksi.forEach(function (t) { contoh.koleksi[t] = []; });
  return 'Anda membantu menyiapkan data untuk aplikasi KELINDAN. Jawab HANYA dengan satu blok JSON, tanpa penjelasan lain.\n\n' +
    'Aturan:\n1. Ikuti struktur paket di bawah persis. Isi "sumber" dengan nama alat AI yang Anda pakai.\n' +
    '2. Setiap baris baru boleh diberi "ref" sementara (mis. "p1"), dan baris lain dalam paket yang sama boleh menunjuknya lewat kolom ID induk (mis. "projectId": "p1").\n' +
    '3. Bila baris sudah ada di KELINDAN (ada ID dari berkas ekspor), pertahankan ID itu.\n' +
    '4. Nilai yang tidak diketahui ditulis sebagai string kosong "". JANGAN menebak angka, tanggal, DOI, nama penulis, atau rujukan.\n' +
    '5. Tanggal ditulis YYYY-MM-DD.\n6. Bagian sumber yang tidak terbaca dicatat di larik "catatan".\n\n' +
    (CC.PROMPT_KHUSUS[nama] ? 'Petunjuk khusus:\n' + CC.PROMPT_KHUSUS[nama].replace(/\{(\w+)\}/g, function (m, k) { return (isian || {})[k] ? '"' + isian[k] + '"' : '[isi ID ' + k + ' dari KELINDAN]'; }) + '\n\n' : '') +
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
  return (t === 'inbox' || t === 'agenda') && mode === 'Create' ? '' : 'Peran Anda tidak memiliki hak menulis koleksi ' + t + ' lewat impor.';   // agenda: hanya milik sendiri (pemilikId dipaksa)
};
/* Inti: susun rencana impor. Hanya membaca. lewati = daftar kunci baris yang tidak dicentang. */
CC.rencanaImpor = function (me, paket, opsi) {
  opsi = opsi || {};
  var mode = CC.MODE_IMPOR.indexOf(opsi.mode) > -1 ? opsi.mode : 'Create', lewati = {}, tp = CC.TEMPLAT[opsi.templat] || CC.TEMPLAT.umum;
  CC.u.arr(opsi.lewati).forEach(function (k) { lewati[k] = 1; });
  var baris = [], catatan = [], kolomAsing = {}, idMap = {}, db = {}, dbIdx = {}, dbKunci = {}, rencana = {}, hariIni = CC.u.hariIni(), agendaPaket = [];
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
      if ((t === 'agenda' || t === 'routines') && (me.peran !== 'principal' || !row.pemilikId)) row.pemilikId = me.personId;
      if (t === 'agenda') { if (row.mulai) row.mulai = CC.normJam(row.mulai) || row.mulai; if (row.selesai) row.selesai = CC.normJam(row.selesai) || row.selesai; }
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
        if (t === 'rps_plan') { b.status = 'Lewat'; b.alasan = 'Rencana RPS yang sudah ada tidak diubah. Buat versi baru (kosongkan versiRps).'; return; }
        if (t === 'events' && patch.status !== undefined) { delete patch.status; b.alasan = 'Status kegiatan diubah di halaman kegiatan, bukan lewat impor. '; }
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
        if (t === 'concepts' && !baru.status) baru.status = 'To Learn';
        if (t === 'rps_plan' && !baru.versiRps) baru.versiRps = (ambilDb('rps_plan') || []).reduce(function (m, r) { return r.offeringId === baru.offeringId && Number(r.versiRps) > m ? Number(r.versiRps) : m; }, 0) + 1;
        if (t === 'agenda') { baru.asal = 'impor'; if (!baru.jenis) baru.jenis = 'Fixed'; baru.status = 'Planned'; baru.dikunci = baru.jenis === 'Fixed'; if (!baru.kategori) baru.kategori = CC.pl.tebakKategori(baru.judul, CC.PLANNER_BAWAAN.kataKunci); baru.sumberJenis = ''; baru.sumberId = ''; }
        if (t === 'routines' && (baru.aktif === '' || baru.aktif === undefined)) baru.aktif = true;
        if (t === 'events') { baru.status = 'Menunggu keputusan'; if (!baru.jenis) baru.jenis = CC.tebakJenisKegiatan(baru.judul); if (!baru.sumber) baru.sumber = 'Import Center'; }
        if (t === 'people' && baru.peran === 'principal') { b.status = 'Galat'; b.alasan = 'Akun Principal tidak dapat dibuat lewat impor.'; return; }
        if (s.kolom.indexOf('dibuat') > -1 && !baru.dibuat) baru.dibuat = t === 'projects' ? hariIni : CC.u.stempel();
        b.status = 'Baru'; x.gabung = baru; b.kolom = Object.keys(x.row).filter(function (k) { return !CC.kosong(x.row[k]); });
      }
      if (lewati[b.kunci]) { b.status = 'Lewat'; b.alasan = 'Tidak dicentang.'; return; }
      var g = CC.validasi(t, t === 'tasks' && !x.gabung.taskId ? Object.assign({}, x.gabung, { taskId: '__baru__' }) : x.gabung);
      if (g) { b.status = 'Galat'; b.alasan = Object.keys(g).map(function (k) { return g[k]; }).join(' '); }
      if (!g && t === 'agenda' && b.status === 'Baru') {   // PRD 11.4: bentrok ditandai dan tidak disimpan
        var gb = x.gabung, ada = CC.pl.rentang(ambilDb('agenda'), CC.semua('routines'), gb.pemilikId, gb.tanggal, gb.tanggal).filter(CC.pl.aktif).concat(agendaPaket.filter(function (a) { return a.pemilikId === gb.pemilikId; }));
        var bt = CC.bentrokAgenda(gb, ada);
        if (bt.length) { b.status = 'Galat'; b.alasan = 'Bentrok dengan ' + bt.map(function (a) { return a.mulai + '–' + a.selesai + ' ' + a.judul; }).join('; ') + '.'; }
        else agendaPaket.push(gb);
      }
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
  /* prasyarat konsep tidak boleh melingkar */
  if (rencana.concepts) {
    var petaK = {}; ambilDb('concepts').forEach(function (r) { petaK[r.conceptId] = r; });
    rencana.concepts.forEach(function (x) { if (x.b.status === 'Baru' || x.b.status === 'Ubah') petaK[x.b.id] = Object.assign({}, x.gabung, { conceptId: x.b.id }); });
    var daftarK = Object.keys(petaK).map(function (k) { return petaK[k]; });
    rencana.concepts.forEach(function (x) { if (x.b.status !== 'Baru' && x.b.status !== 'Ubah') return; var m = CC.cekPrasyarat(petaK[x.b.id], daftarK); if (m) { x.b.status = 'Galat'; x.b.alasan = m; } });
  }
  /* mode Replace: baris lama dalam lingkup induk yang ada di paket, tetapi tidak ada di paket, diganti */
  var hapus = [];
  if (mode === 'Replace') {
    if (me.peran !== 'principal') catatan.push('Mode Replace hanya untuk Principal.');
    else Object.keys(rencana).forEach(function (t) {
      var s = CC.SKEMA[t], rl = (REL[t] || []).filter(function (r) { return r[3] && !r[4] && r[2] !== t; })[0];
      if (t === 'rps_plan' || t === 'materials') { catatan.push('Koleksi ' + t + ' tidak pernah dihapus lewat Replace; diperlakukan sebagai Create.'); return; }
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
    } else if (p.offeringId) {   // v1.11.0: lingkup satu offering (RPS dan Teaching Ops) untuk revisi di AI eksternal
      var o = (d.offerings || []).filter(function (x) { return x.offeringId === p.offeringId; })[0];
      if (t === 'offerings') rows = rows.filter(function (r) { return r.offeringId === p.offeringId; });
      else if (t === 'courses') rows = rows.filter(function (r) { return o && r.courseId === o.courseId; });
      else if (CC.SKEMA[t].kolom.indexOf('offeringId') > -1) rows = rows.filter(function (r) { return r.offeringId === p.offeringId; });
      else rows = [];
    } else if (p.topicId) {
      var tp = {}; (d.relations || []).forEach(function (x) { if (x.dariJenis === 'papers' && x.keJenis === 'topics' && x.keId === p.topicId) tp[x.dariId] = 1; });
      if (t === 'topics') rows = rows.filter(function (r) { return r.topicId === p.topicId; });
      else if (t === 'papers') rows = rows.filter(function (r) { return tp[r.paperId]; });
      else if (t === 'relations') rows = rows.filter(function (r) { return r.dariJenis === 'papers' && r.keJenis === 'topics' && r.keId === p.topicId; });
      else if (t === 'syntheses' || t === 'research_ideas') rows = rows.filter(function (r) { return r.topicId === p.topicId; });
      else rows = [];
    } else if (p.domainId) {
      var kd = {}; (d.concepts || []).forEach(function (x) { if (x.domainId === p.domainId) kd[x.conceptId] = 1; });
      if (t === 'domains') rows = rows.filter(function (r) { return r.domainId === p.domainId; });
      else if (t === 'concepts') rows = rows.filter(function (r) { return kd[r.conceptId]; });
      else if (t === 'concept_items') rows = rows.filter(function (r) { return kd[r.conceptId]; });
      else rows = [];
    }
    if (t === 'assessment_results' && !pribadi) { if (rows.length) catatan.push('assessment_results (' + rows.length + ' baris nilai per mahasiswa) tidak disertakan.'); rows = []; }
    if (!pribadi && CC.KOLOM_PRIBADI[t]) rows = rows.map(function (r) { var o = Object.assign({}, r); CC.KOLOM_PRIBADI[t].forEach(function (c) { o[c] = CC.nilaiKolom(CC.SKEMA[t], c, ''); }); return o; });
    if (t === 'people' && !pribadi) rows = rows.map(function (r) { return Object.assign({}, r, { username: '' }); });
    if (t === 'materials' && !kunciJ) { var nD = rows.filter(function (r) { return r.akses === 'Dosen'; }).length; if (nD) catatan.push('materials (' + nD + ' berkas khusus dosen) tidak disertakan.'); rows = rows.filter(function (r) { return r.akses !== 'Dosen'; }); }
    if (t === 'assessments' && !kunciJ) rows = rows.map(function (r) { return Object.assign({}, r, { butir: CC.u.arr(r.butir).map(function (b) { var o = Object.assign({}, b); delete o.kunci; return o; }) }); });
    k[t] = rows;
  });
  if (!pribadi) catatan.push('Tanpa data pribadi: nama lengkap, surel, telepon, nama pengguna, NIM, dan nilai per mahasiswa dikosongkan atau tidak disertakan.');
  if (!kunciJ && pilih.indexOf('assessments') > -1) catatan.push('Kunci jawaban asesmen tidak disertakan.');
  if (pribadi) catatan.push('PERHATIAN: paket ini memuat data pribadi. Jangan unggah ke layanan AI publik.');
  return { app: 'KELINDAN', format: 'pertukaran', versiFormat: CC.FORMAT_PAKET, versiSkema: CC.VERSI_SKEMA, modul: p.modul || 'umum', templat: p.templat || 'umum', sumber: 'KELINDAN', dibuat: CC.u.stempel(), oleh: ctx.me.personId, lingkup: proyek ? { projectId: proyek } : p.offeringId ? { offeringId: p.offeringId } : p.topicId ? { topicId: p.topicId } : p.domainId ? { domainId: p.domainId } : {}, koleksi: k, catatan: catatan };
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
  ['project_papers', 'projectId', 'projects', 1], ['project_papers', 'paperId', 'papers', 1], ['concepts', 'projectIds', 'projects', 0, 1], ['concepts', 'domainId', 'domains'], ['concepts', 'prasyarat', 'concepts', 0, 1],
  ['concept_items', 'conceptId', 'concepts', 1], ['learning', 'conceptId', 'concepts', 1], ['offerings', 'courseId', 'courses', 1], ['offerings', 'projectId', 'projects'],
  ['submissions', 'taskId', 'tasks', 1], ['submissions', 'personId', 'people', 1], ['project_meta', 'projectId', 'projects', 1],
  ['assessments', 'offeringId', 'offerings', 1], ['assessment_results', 'asesmenId', 'assessments', 1], ['assessment_results', 'offeringId', 'offerings', 1],
  ['projects', 'pjId', 'people'], ['task_assignments', 'taskId', 'tasks', 1], ['task_assignments', 'personId', 'people', 1], ['memberships', 'personId', 'people', 1],
  ['topics', 'domainId', 'domains'], ['syntheses', 'topicId', 'topics', 1], ['syntheses', 'dasar', 'papers', 0, 1], ['research_ideas', 'topicId', 'topics', 1], ['research_ideas', 'projectId', 'projects'], ['research_ideas', 'paperIds', 'papers', 0, 1],
  ['rps_plan', 'offeringId', 'offerings', 1], ['meeting_actual', 'offeringId', 'offerings', 1], ['meeting_actual', 'planId', 'rps_plan'], ['materials', 'offeringId', 'offerings', 1], ['materials', 'planId', 'rps_plan'], ['materials', 'actualId', 'meeting_actual'],
  ['adaptation_log', 'offeringId', 'offerings', 1], ['adaptation_log', 'planId', 'rps_plan'], ['adaptation_log', 'actualId', 'meeting_actual'], ['assessments', 'planId', 'rps_plan'],
  ['agenda', 'pemilikId', 'people', 1], ['agenda', 'routineId', 'routines'], ['routines', 'pemilikId', 'people', 1], ['weekly_reviews', 'pemilikId', 'people', 1]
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
  var jenisTarget = { proyek: 'projects', offering: 'offerings', topik: 'topics' };
  data.memberships.forEach(function (m) { var tb = jenisTarget[m.targetJenis]; if (!tb || !idx[tb][m.targetId]) masalah.push({ tingkat: 'galat', koleksi: 'memberships', id: m.memberId, kolom: 'targetId', nilai: m.targetId, pesan: 'Keanggotaan merujuk ' + (tb || m.targetJenis) + ' yang tidak ada' }); });
  data.relations.forEach(function (r) { [['dariJenis', 'dariId'], ['keJenis', 'keId']].forEach(function (u) { var tb = r[u[0]]; if (!idx[tb] || !idx[tb][r[u[1]]]) masalah.push({ tingkat: 'galat', koleksi: 'relations', id: r.relId, kolom: u[1], nilai: r[u[1]], pesan: 'Hubungan merujuk ' + tb + ' yang tidak ada' }); });
    if (r.dariJenis === 'papers' && r.keJenis === 'papers' && !String(r.alasan || '').trim()) masalah.push({ tingkat: 'peringatan', koleksi: 'relations', id: r.relId, kolom: 'alasan', nilai: '', pesan: 'Hubungan antarpaper tanpa alasan' }); });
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
