/* ============================================================================
 * KELINDAN · demo.js — mode demo tanpa server.
 * Menjalankan logika yang SAMA dengan backend (logika.js) di browser, dengan DB di localStorage
 * dan latensi buatan ±120 ms. Data contoh diberi label jelas sebagai data fiktif untuk mencoba
 * aplikasi; bukan data riset sungguhan dan bukan rujukan yang boleh dikutip.
 * Dimuat otomatis bila config.js belum berisi URL /exec, atau dengan ?demo di alamat.
 * ==========================================================================*/
var Demo = (function () {
  var KUNCI = 'aos_demo_db_s' + CC.VERSI_SKEMA, VERSI = 'aos_demo_versi', SANDI = 'aos_demo_sandi', LATENSI = 120;
  var db = null, versi = '', pend = false;
  function muat() {
    try { db = JSON.parse(localStorage.getItem(KUNCI) || 'null'); versi = localStorage.getItem(VERSI) || ''; } catch (e) { db = null; }
    if (!db) { db = {}; Object.keys(CC.SKEMA).forEach(function (t) { db[t] = []; }); isiContoh(); simpan(true); }
    Object.keys(CC.SKEMA).forEach(function (t) { if (!db[t]) db[t] = []; });
  }
  function simpan(naik) { if (naik) versi = Math.random().toString(36).slice(2, 10); try { localStorage.setItem(KUNCI, JSON.stringify(db)); localStorage.setItem(VERSI, versi); } catch (e) { } }
  var DBX = {
    all: function (t) { return db[t]; },
    get: function (t, id) { var pk = CC.SKEMA[t].pk; return db[t].filter(function (r) { return r[pk] === id; })[0] || null; },
    insert: function (t, rows) { rows.forEach(function (r) { db[t].push(r); }); pend = true; },
    update: function (t, id, patch) { var r = DBX.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada.'); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); pend = true; },
    remove: function (t, id) { var pk = CC.SKEMA[t].pk; db[t] = db[t].filter(function (r) { return r[pk] !== id; }); pend = true; }
  };
  function sandiPeta() { try { return JSON.parse(localStorage.getItem(SANDI) || '{}'); } catch (e) { return {}; } }
  var AUTHX = {
    buatToken: function (o) { return btoa(JSON.stringify({ u: o.personId, r: o.peran, i: Date.now() })); },
    verifikasi: function (t) { try { var p = JSON.parse(atob(t)); return { personId: p.u, peran: p.r }; } catch (e) { return null; } },
    cekSandi: function (pid, s) { var m = sandiPeta(); return m[pid] !== undefined && m[pid] === s; },
    setSandi: function (pid, s) { var m = sandiPeta(); m[pid] = s; localStorage.setItem(SANDI, JSON.stringify(m)); },
    cabut: function () { }
  };
  var rahasia = {};
  function pasang() {
    CC.env = {
      db: DBX, now: function () { return new Date(); },
      lock: function (fn) { var cad = JSON.stringify(db); try { var r = fn(); if (pend) { simpan(true); pend = false; } return r; } catch (e) { db = JSON.parse(cad); pend = false; throw e; } },
      versiData: function () { return versi; },
      auth: AUTHX,
      rahasia: { simpan: function (o) { Object.keys(o || {}).forEach(function (k) { if (o[k] === '__HAPUS__') delete rahasia[k]; else if (o[k]) rahasia[k] = o[k]; }); }, status: function () { var v = rahasia.FONNTE_TOKEN || ''; return { FONNTE_TOKEN: { ada: !!v, tersamar: v ? v.slice(0, 4) + '••••••' + v.slice(-3) : '' } }; } },
      antreanBaru: function () { }, kurasNotif: function () { return 0; },
      cadangan: {   // demo: cadangan disimpan di localStorage browser ini (maks. 10 berkas)
        _m: function () { try { return JSON.parse(localStorage.getItem('aos_demo_cadangan') || '{}'); } catch (e) { return {}; } },
        simpan: function (nama, isi) { var m = this._m(), id = 'DEMO-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); m[id] = { nama: nama, isi: isi, dibuat: new Date().toISOString() };
          var jenis = /^kelindan-impor-/.test(nama) ? /^kelindan-impor-/ : /^kelindan-cadangan-/, maks = /^kelindan-impor-/.test(nama) ? 30 : 10;   // jurnal impor dan cadangan dibatasi terpisah
          var ids = Object.keys(m).filter(function (k) { return jenis.test(m[k].nama); }).sort(function (a, b) { return m[b].dibuat.localeCompare(m[a].dibuat); }); ids.slice(maks).forEach(function (k) { delete m[k]; });
          try { localStorage.setItem('aos_demo_cadangan', JSON.stringify(m)); } catch (e) { throw CC.galat('VALIDATION', 'Penyimpanan browser penuh.'); } return { id: id, ukuran: isi.length }; },
        daftar: function () { var m = this._m(); return Object.keys(m).filter(function (id) { return /^kelindan-cadangan-/.test(m[id].nama); }).map(function (id) { return { id: id, nama: m[id].nama, ukuran: m[id].isi.length, dibuat: m[id].dibuat, url: '' }; }).sort(function (a, b) { return b.dibuat.localeCompare(a.dibuat); }); },
        baca: function (id) { var m = this._m(); if (!m[id]) throw CC.galat('VALIDATION', 'Berkas cadangan tidak ditemukan.'); return m[id].isi; }
      }
    };
  }
  function jalankan(req) { var r = CC.handle(req); return JSON.parse(JSON.stringify(r)); }
  function kirim(req) {
    if (!db) { muat(); pasang(); }
    var t0 = Date.now();
    return new Promise(function (ok) {
      setTimeout(function () {
        var res;
        req = JSON.parse(JSON.stringify(req));
        if (req.action === 'batch') res = { ok: true, data: ((req.payload || {}).calls || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return jalankan({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
        else {
          var ses = req.payload && req.payload._sesudah; if (ses) delete req.payload._sesudah;
          res = jalankan(req);
          if (res.ok && ses) { var tk = (res.data && res.data.token) || req.token; res.sesudah = ses.map(function (c) { return jalankan({ action: c[0], token: tk, payload: c[1] || {} }); }); }
        }
        res.ms = Date.now() - t0; res.v = 'demo';
        ok(res);
      }, LATENSI);
    });
  }
  /* ---------- data contoh (fiktif, berlabel) */
  function isiContoh() {
    var kini = CC.u.hariIni(new Date()), h = function (n) { var d = new Date(); d.setDate(d.getDate() + n); return CC.u.hariIni(d); };
    function t(tb, row) { var o = {}; CC.SKEMA[tb].kolom.forEach(function (k) { o[k] = row[k] !== undefined ? row[k] : ''; }); db[tb].push(o); }
    t('settings', { kunci: 'NAMA_PRINCIPAL', nilai: 'Principal Demo' }); t('settings', { kunci: 'INSTITUSI', nilai: 'Institusi Contoh' }); t('settings', { kunci: 'TEMA', nilai: 'sage' });
    t('settings', { kunci: 'NOTIF_WA_AKTIF', nilai: 'off' }); t('settings', { kunci: 'NOTIF_EMAIL_AKTIF', nilai: 'off' });
    t('people', { personId: 'PSN0001', nama: 'Principal Demo', namaLengkap: 'Principal Demo', username: 'principal', peran: 'principal', aktif: 'TRUE', dibuat: kini });
    t('people', { personId: 'PSN0002', nama: 'Asisten Contoh', namaLengkap: 'Asisten Contoh', username: 'asisten', peran: 'asisten', kelompok: 'Kelompok A', cakupan: ['PRJ0003'], aktif: 'TRUE', dibuat: kini });
    AUTHX.setSandi('PSN0001', 'demo12345'); AUTHX.setSandi('PSN0002', 'demo12345');
    t('projects', { projectId: 'PRJ0001', jenis: 'riset', nama: 'Contoh riset A (data fiktif)', singkatan: 'DEMO-A', status: 'Aktif', prioritas: 'Tinggi', tahap: '2', tenggat: h(25), modulAktif: CC.MODUL.riset, tujuan: 'Proyek contoh untuk mencoba alur riset: tugas, journal, paper, SOTA.', dibuat: h(-60), diperbarui: h(-2) });
    t('projects', { projectId: 'PRJ0002', jenis: 'riset', nama: 'Contoh riset B yang lama tidak disentuh', singkatan: 'DEMO-B', status: 'Aktif', tenggat: h(20), modulAktif: CC.MODUL.riset, dibuat: h(-120), diperbarui: h(-40) });
    t('projects', { projectId: 'PRJ0003', jenis: 'tim', nama: 'Contoh program asisten', singkatan: 'DEMO-TIM', status: 'Aktif', modulAktif: CC.MODUL.tim, dibuat: h(-30), diperbarui: h(-1) });
    t('projects', { projectId: 'PRJ0004', jenis: 'pengajaran', nama: 'Contoh mata kuliah semester ini', singkatan: 'DEMO-MK', status: 'Aktif', modulAktif: CC.MODUL.pengajaran, dibuat: h(-50), diperbarui: h(-10) });
    t('milestones', { milestoneId: 'MS0001', projectId: 'PRJ0001', nama: 'M1 · Kajian pustaka', target: h(-5), urutan: 1 });
    t('milestones', { milestoneId: 'MS0002', projectId: 'PRJ0001', nama: 'M2 · Analisis gap', target: h(14), urutan: 2 });
    t('tasks', { taskId: 'TSK0001', projectId: 'PRJ0001', milestoneId: 'MS0001', nama: 'Kumpulkan rujukan awal', status: 'Selesai', selesaiPada: h(-6), diperbarui: h(-6) });
    t('tasks', { taskId: 'TSK0002', projectId: 'PRJ0001', milestoneId: 'MS0001', nama: 'Ekstraksi paper ke matriks', status: 'Selesai', dependsOn: ['TSK0001'], selesaiPada: h(-2), diperbarui: h(-2) });
    t('tasks', { taskId: 'TSK0003', projectId: 'PRJ0001', milestoneId: 'MS0002', nama: 'Tetapkan dimensi gap', status: 'Berjalan', dependsOn: ['TSK0002'], tenggat: kini, diperbarui: h(-1) });
    t('tasks', { taskId: 'TSK0004', projectId: 'PRJ0001', milestoneId: 'MS0002', nama: 'Rumuskan pertanyaan riset', status: 'Belum', dependsOn: ['TSK0003'], tenggat: h(10) });
    t('tasks', { taskId: 'TSK0005', projectId: 'PRJ0002', nama: 'Lanjutkan draf bab 2', status: 'Belum', tenggat: h(-3), diperbarui: h(-40) });
    t('tasks', { taskId: 'TSK0006', projectId: 'PRJ0003', nama: 'Tulis satu halaman masalah kelompok', status: 'Berjalan', assigneeId: 'PSN0002', tenggat: h(2), diperbarui: h(-1) });
    t('tasks', { taskId: 'TSK0007', projectId: 'PRJ0003', nama: 'Ringkas satu artikel', status: 'Belum', assigneeId: 'PSN0002', tenggat: h(9) });
    t('checkpoints', { checkpointId: 'CKP0001', projectId: 'PRJ0001', tanggal: h(-2), posisi: 'Matriks ekstraksi selesai; mulai menetapkan dimensi gap.', lanjutkan: 'Bandingkan tiga paper pembanding di tab SOTA.', belumTerjawab: 'Kriteria SOTA mana yang paling relevan?', berkasDibuka: 'Matriks_ekstraksi_contoh.xlsx', dibuat: h(-2) });
    t('journal', { entryId: 'JRN0001', projectId: 'PRJ0001', jenis: 'keputusan', tanggal: h(-3), isi: 'Contoh keputusan: memakai matriks lima dimensi.', alasan: 'Contoh alasan untuk demo.', alternatif: 'Tiga dimensi', penulisId: 'PSN0001', dibuat: h(-3) });
    t('journal', { entryId: 'JRN0002', projectId: 'PRJ0001', jenis: 'log', tanggal: h(-1), isi: 'Contoh log harian: membaca dua paper tentang Earned Value Management.', penulisId: 'PSN0001', dibuat: h(-1) });
    t('journal', { entryId: 'JRN0003', projectId: 'PRJ0001', jenis: 'keputusan', tanggal: h(-8), isi: 'Contoh keputusan tanpa alasan tercatat.', alasan: CC.KOSONG, penulisId: 'PSN0001', dibuat: h(-8) });
    ['A', 'B', 'C'].forEach(function (x, i) {
      t('papers', { paperId: 'PPR000' + (i + 1), title: 'Paper contoh ' + x + ' (fiktif, hanya untuk demo)', citation: 'Contoh ' + x + ' (demo)', venue: 'Jurnal contoh', readStatus: i ? 'Belum dibaca' : 'Sudah dibaca', verification: i === 0 ? 'terverifikasi' : 'belum', verifiedAt: i === 0 ? h(-4) : '', verifiedSource: i === 0 ? 'Contoh sumber verifikasi' : '', method: 'Metode contoh ' + x, dibuat: h(-10), diperbarui: h(-4) });
      t('project_papers', { linkId: 'PP000' + (i + 1), projectId: 'PRJ0001', paperId: 'PPR000' + (i + 1), role: 'Pembanding', theme: 'Tema ' + (i < 2 ? '1' : '2'), inSota: i < 2 ? 'TRUE' : '', sotaScores: { 'Kriteria 1': 'Ya', 'Kriteria 2': i ? 'Tidak' : 'Sebagian' } });
    });
    t('concepts', { conceptId: 'KON0001', namaBaku: 'Konsep contoh', alias: ['Alias contoh'], jenis: 'Konsep', bidang: 'Bidang contoh', penjelasan: 'Penjelasan contoh untuk mencoba Knowledge Hub.', penguasaan: 2, projectIds: ['PRJ0001'] });
    // Knowledge Hub v1.5.0: dua bidang contoh (fiktif). KON0001 sengaja dibiarkan berformat lama untuk mencoba "Tinjau pemindahan".
    t('domains', { domainId: 'BDG0001', kode: 'MP', nama: 'Manajemen Proyek (contoh)', tujuan: 'Contoh tujuan belajar: mampu menyusun jadwal dan mengendalikan biaya proyek.', urutan: 1 });
    t('domains', { domainId: 'BDG0002', kode: 'MR', nama: 'Metode Riset (contoh)', tujuan: 'Contoh tujuan belajar: mampu menyusun kajian pustaka sistematis.', urutan: 2 });
    [['KON0002', 'BDG0001', 'Work Breakdown Structure', 'Teori', 'Basic', 60, 'Mastered', [], [{ id: 'B1', jenis: 'Proyek', ket: 'Contoh bukti: WBS proyek contoh', tanggal: h(-20) }, { id: 'B2', jenis: 'Mengajar', ket: 'Contoh bukti: materi kuliah contoh', tanggal: h(-12) }]],
     ['KON0003', 'BDG0001', 'Critical Path Method', 'Metode', 'Intermediate', 120, 'Applied', ['KON0002'], [{ id: 'B3', jenis: 'Proyek', ket: 'Contoh bukti: jadwal CPM proyek contoh', tanggal: h(-6) }]],
     ['KON0004', 'BDG0001', 'Earned Value Management', 'Metode', 'Intermediate', 120, 'Understood', ['KON0003'], []],
     ['KON0005', 'BDG0001', 'Crashing dan time-cost trade-off', 'Topik', 'Advanced', 90, 'Learning', ['KON0003'], []],
     ['KON0006', 'BDG0001', 'Studi kasus keterlambatan proyek', 'Studi Kasus', 'Advanced', 90, 'To Learn', ['KON0004', 'KON0005'], []],
     ['KON0007', 'BDG0002', 'Systematic Literature Review', 'Metode', 'Basic', 90, 'Understood', [], []],
     ['KON0008', 'BDG0002', 'PRISMA flow', 'Metode', 'Intermediate', 60, 'Learning', ['KON0007'], []],
     ['KON0009', 'BDG0002', 'Bibliometric analysis', 'Metode', 'Advanced', 120, 'To Learn', ['KON0007'], []]].forEach(function (k, i) {
      t('concepts', { conceptId: k[0], domainId: k[1], namaBaku: k[2], jenisMateri: k[3], level: k[4], estMenit: k[5], status: k[6], prasyarat: k[7], bukti: k[8], urutan: i + 1, penjelasan: 'Penjelasan contoh untuk ' + k[2] + ' (data demo).', projectIds: i < 4 ? ['PRJ0001'] : [], selfAssess: k[6] === 'To Learn' ? '' : 2 + (i % 3) });
    });
    t('learning', { sessionId: 'LRN0002', conceptId: 'KON0004', tanggal: h(-3), jenis: 'status', skor: '', catatan: 'Learning → Understood', penulisId: 'PSN0001' });
    t('learning', { sessionId: 'LRN0003', conceptId: 'KON0005', tanggal: h(-1), jenis: 'sesi', skor: '', catatan: 'Contoh sesi belajar', penulisId: 'PSN0001' });
    t('concept_items', { itemId: 'KIT0001', conceptId: 'KON0001', jenis: 'kuis', urutan: 1, isi: { soal: 'Soal contoh: pilih opsi yang ditandai benar.', opsi: { A: 'Opsi benar (contoh)', B: 'Opsi lain', C: 'Opsi lain', D: 'Opsi lain' }, kunci: 'A', bloom: 'C2', bahas: 'Pembahasan contoh.' } });
    t('courses', { courseId: 'CRS0001', kode: 'MK-DEMO', nama: 'Mata kuliah contoh', sks: 3, cpl: [{ kode: 'CPL-1', deskripsi: 'Contoh CPL' }], cpmk: [{ kode: 'CPMK-1', deskripsi: 'Contoh CPMK', induk: 'CPL-1' }], subCpmk: [{ kode: 'Sub-CPMK-1', deskripsi: 'Contoh Sub-CPMK', induk: 'CPMK-1' }, { kode: 'Sub-CPMK-2', deskripsi: 'Contoh Sub-CPMK kedua', induk: 'CPMK-1' }] });
    t('offerings', { offeringId: 'OFR0001', courseId: 'CRS0001', semester: 'Semester contoh', kelas: 'A', projectId: 'PRJ0004', pertemuan: [{ ke: 1, tanggal: h(-7), topik: 'Topik contoh 1', status: 'Terlaksana' }, { ke: 2, tanggal: kini, topik: 'Topik contoh 2', status: 'Belum' }, { ke: 3, tanggal: h(7), topik: '', status: 'Belum' }] });
    // asesmen contoh: jawaban FIKTIF hasil pembangkit acak tetap (bukan data mahasiswa)
    (function () {
      var kunci = 'ABCDABCDAB', butir = kunci.split('').map(function (k, i) { return { kode: 'S' + (i + 1), kolom: String(i + 1), tipe: 'pg', kunci: k, maks: 1, subCpmk: i < 5 ? 'Sub-CPMK-1' : 'Sub-CPMK-2', bloom: ['C1', 'C2', 'C2', 'C3', 'C3', 'C3', 'C4', 'C4', 'C2', 'C5'][i] }; });
      t('assessments', { asesmenId: 'ASM0001', offeringId: 'OFR0001', judul: 'Kuis contoh (data fiktif)', jenis: 'Kuis', tanggal: h(-7), pertemuan: 1, sumber: 'contoh', ambang: 60, butir: butir, identitas: { nim: 'NIM', nama: 'Nama', waktu: 'Cap waktu' }, n: 12, catatan: 'Data contoh untuk mencoba dasbor OBE.' });
      var acak = 7; function r() { acak = (acak * 9301 + 49297) % 233280; return acak / 233280; }
      for (var m = 1; m <= 12; m++) {
        var kemampuan = 0.2 + 0.8 * (m / 12), j = {};
        butir.forEach(function (b, i) { j[b.kode] = r() < kemampuan - (i >= 5 ? 0.1 : 0) ? b.kunci : 'ABCD'.replace(b.kunci, '').charAt(Math.floor(r() * 3)); });
        var nl = CC.obe.nilai(butir, j), no = ('0' + m).slice(-2);
        t('assessment_results', { hasilId: 'ASM0001-0' + no, asesmenId: 'ASM0001', offeringId: 'OFR0001', nim: 'DEMO-' + no, nama: 'Mahasiswa contoh ' + no, waktu: h(-7) + ' 10:' + no, jawaban: j, skor: nl.skor, total: nl.total, maks: nl.maks, persen: nl.persen, catatan: '' });
      }
    })();
    t('submissions', { submissionId: 'SUB0001', taskId: 'TSK0006', personId: 'PSN0002', tautan: '', catatan: 'Contoh submission untuk dicoba review.', status: 'Diajukan', diajukan: new Date().toISOString() });
    t('inbox', { itemId: 'INB0001', isi: 'Contoh ide: bandingkan dua pendekatan simulasi?', jenis: 'ide', status: 'baru', pemilikId: 'PSN0001', dibuat: new Date().toISOString() });
    t('inbox', { itemId: 'INB0002', isi: 'Kerjakan rekap nilai minggu depan', jenis: 'tugas', status: 'baru', pemilikId: 'PSN0001', dibuat: new Date().toISOString() });
    // v1.7.0 Projects & Team: PJ, status kerja, keanggotaan. PRJ0002, cakupan PSN0002, dan tugas ber-assigneeId sengaja dibiarkan berformat lama untuk mencoba "Tinjau pemindahan".
    [['PRJ0001', 'PSN0001', 'Aktif'], ['PRJ0003', 'PSN0002', 'Aktif'], ['PRJ0004', 'PSN0001', 'Aktif']].forEach(function (x) { var p = DBX.get('projects', x[0]); p.pjId = x[1]; p.statusKerja = x[2]; });
    DBX.get('projects', 'PRJ0001').output = 'Contoh luaran: satu naskah jurnal (data demo).';
    t('memberships', { memberId: 'MBR0001', personId: 'PSN0002', targetJenis: 'proyek', targetId: 'PRJ0001', peranTim: 'Kontributor', dibuat: h(-20), dibuatOleh: 'PSN0001' });
    t('memberships', { memberId: 'MBR0002', personId: 'PSN0002', targetJenis: 'topik', targetId: 'TPK0002', peranTim: 'Kontributor', dibuat: h(-15), dibuatOleh: 'PSN0001' });
    t('task_assignments', { assignmentId: 'TAS0001', taskId: 'TSK0003', personId: 'PSN0001', peran: 'Owner', dibuat: h(-5) });
    t('task_assignments', { assignmentId: 'TAS0002', taskId: 'TSK0003', personId: 'PSN0002', peran: 'Support', dibuat: h(-5) });
    t('task_assignments', { assignmentId: 'TAS0003', taskId: 'TSK0004', personId: 'PSN0002', peran: 'Owner', dibuat: h(-5) });
    // v1.7.0 Research Library: dua topik, paper FIKTIF (judul, penulis, dan jurnal rekaan, tanpa DOI; bukan rujukan yang boleh dikutip).
    t('topics', { topicId: 'TPK0001', kode: 'BIAYA', nama: 'Pengendalian biaya proyek (contoh)', deskripsi: 'Topik contoh untuk mencoba Research Library.', pertanyaanRiset: 'Contoh: indikator apa yang paling awal memberi tanda pembengkakan biaya?', gap: 'Contoh gap: belum ada pembanding lintas jenis proyek.', domainId: 'BDG0001', urutan: 1, dibuatOleh: 'PSN0001', dibuat: h(-40) });
    t('topics', { topicId: 'TPK0002', kode: 'SLR', nama: 'Kajian pustaka sistematis (contoh)', deskripsi: 'Topik contoh kedua.', domainId: 'BDG0002', urutan: 2, dibuatOleh: 'PSN0001', dibuat: h(-30) });
    var rel = 0; function r(dj, di, kj, ki, o) { rel++; t('relations', Object.assign({ relId: 'REL' + ('000' + rel).slice(-4), dariJenis: dj, dariId: di, keJenis: kj, keId: ki, dibuatOleh: 'PSN0001', dibuat: h(-10) }, o || {})); }
    r('topics', 'TPK0001', 'projects', 'PRJ0001');
    [['PPR0001', 'Extracted', 'P1', 2019, 'Indikator kinerja > Earned value', 'Primary', 'earned value; indeks kinerja biaya; proyek konstruksi'],
     ['PPR0002', 'Reading', 'P3', 2022, 'Indikator kinerja > Earned value', 'Primary', 'earned value; peramalan biaya'],
     ['PPR0004', 'Synthesized', 'P2', 2021, 'Indikator kinerja > Peramalan', 'Primary', 'peramalan biaya; indeks kinerja biaya; simulasi'],
     ['PPR0005', 'Synthesized', 'P2', 2023, 'Indikator kinerja > Peramalan', 'Primary', 'peramalan biaya; pembelajaran mesin'],
     ['PPR0006', 'Extracted', 'P1', 2020, 'Kerangka pengendalian', 'Review', 'tinjauan pustaka; pengendalian biaya; earned value'],
     ['PPR0007', 'To Read', 'P4', 2025, 'Kerangka pengendalian > Digital', 'Primary', 'kembaran digital; pengendalian biaya'],
     ['PPR0008', 'To Read', '', 2024, '', 'Supporting', 'risiko; kontinjensi']].forEach(function (x, i) {
      var p = DBX.get('papers', x[0]), inti = x[1] === 'Extracted' || x[1] === 'Synthesized';
      if (!p) { t('papers', { paperId: x[0], title: 'Judul paper contoh ' + x[0].slice(-1) + ' tentang ' + x[4].split('>').pop().trim().toLowerCase() + ' (fiktif)', authors: 'Penulis Contoh ' + 'DEFGH'.charAt(i - 2) + '; Rekan Contoh', venue: 'Jurnal Contoh Manajemen Proyek', verification: 'belum', asal: 'Data demo', dibuat: h(-30 + i) }); p = DBX.get('papers', x[0]); }
      p.statusBaca = x[1]; p.year = x[3]; p.subtopik = x[4].replace('Indikator kinerja > Peramalan', 'Indikator kinerja > Peramalan').trim(); p.jenisStudi = x[5]; p.kataKunci = x[6].split('; ');
      p.citation = p.citation || ''; if (!p.authors) p.authors = 'Penulis Contoh ' + 'ABC'.charAt(i) + '; Rekan Contoh';
      p.kategoriMetode = ['Studi kasus', 'Survei', 'Simulasi Monte Carlo', 'Pembelajaran mesin', 'SLR', 'Studi kasus', 'Survei'][i];
      p.tagTeori = ['Earned value', 'Earned value', 'Earned value > Peramalan', 'Earned value > Peramalan', 'Teori kontrol', 'Teori kontrol > Kembaran digital', ''][i];
      p.tagMasalah = i < 4 ? 'Pembengkakan biaya' : i === 4 ? 'Pembengkakan biaya, Keterlambatan' : '';
      if (inti) { p.problem = 'Contoh masalah paper ' + x[0] + ' (data demo).'; p.method = 'Contoh metode: ' + p.kategoriMetode.toLowerCase() + '.'; p.findings = 'Contoh temuan utama paper ' + x[0] + '.'; p.limitations = 'Contoh keterbatasan: satu jenis proyek saja.';
        p.summary = 'Ringkasan contoh untuk ' + x[0] + '. Kalimat ini hanya pengisi agar kartu Mind Map dapat dicoba. Bukan isi paper sungguhan.'; p.tagTemuan = i % 2 ? 'Akurasi peramalan' : 'Indikator dini'; p.tagGap = 'Lintas jenis proyek'; }
      if (i === 0) { p.dikutip = 'TRUE'; p.ide = 'Contoh ide: uji indikator dini pada proyek bandara.'; }
      r('papers', x[0], 'topics', 'TPK0001', { peran: x[2] });
    });
    DBX.get('papers', 'PPR0003').title = 'Paper contoh C (fiktif, format lama untuk mencoba pemindahan)';
    [['PPR0009', 'Reading', 'P1', 2021, 'Protokol'], ['PPR0010', 'To Read', 'P3', 2024, 'Protokol > PRISMA']].forEach(function (x, i) {
      t('papers', { paperId: x[0], title: 'Judul paper contoh tentang ' + x[4].split('>').pop().trim().toLowerCase() + ' (fiktif)', authors: 'Penulis Contoh ' + 'JK'.charAt(i), year: x[3], venue: 'Jurnal Contoh Metodologi', statusBaca: x[1], subtopik: x[4], jenisStudi: 'Review', verification: 'belum', kataKunci: ['tinjauan sistematis', 'protokol'], asal: 'Data demo', dibuat: h(-20) });
      r('papers', x[0], 'topics', 'TPK0002', { peran: x[2] });
    });
    r('papers', 'PPR0002', 'papers', 'PPR0001', { jenis: 'Fondasi ke lanjutan', alasan: 'Contoh alasan: paper ini memperluas indikator pada paper fondasi.' });
    r('papers', 'PPR0004', 'papers', 'PPR0001', { jenis: 'Sitasi', alasan: 'Contoh alasan: mengutip model dasar dari paper fondasi.' });
    r('papers', 'PPR0005', 'papers', 'PPR0004', { jenis: 'Metode sama', alasan: 'Contoh alasan: keduanya memodelkan peramalan biaya dengan data historis.' });
    r('papers', 'PPR0006', 'papers', 'PPR0001', { jenis: 'Kata kunci sama', alasan: 'Kata kunci sama: earned value (contoh).' });
    t('syntheses', { sintesisId: 'SIN0001', topicId: 'TPK0001', versi: 1, isi: '## Gambaran umum (contoh)\nSintesis contoh untuk data demo, bukan kesimpulan riset sungguhan.\n- Dua paper contoh memakai peramalan biaya.\n- Satu paper contoh berupa tinjauan pustaka.', dasar: ['PPR0004', 'PPR0005'], catatanDasar: 'dua paper inti (contoh)', dibuatOleh: 'PSN0001', dibuat: h(-4) });
    t('research_ideas', { ideId: 'IDE0001', topicId: 'TPK0001', judul: 'Contoh ide: indikator dini pembengkakan biaya lintas jenis proyek', isi: 'Uraian ide contoh (data demo).', status: 'Jadi proposal', paperIds: ['PPR0001', 'PPR0004'], sumber: 'Ide sendiri', dibuatOleh: 'PSN0001', dibuat: h(-3) });
    t('research_ideas', { ideId: 'IDE0002', topicId: 'TPK0001', judul: 'Contoh ide: kembaran digital untuk pengendalian biaya', status: 'Mentah', sumber: 'Diskusi', dibuatOleh: 'PSN0001', dibuat: h(-1) });
    t('learning', { sessionId: 'LRN0001', conceptId: 'KON0001', tanggal: h(-5), jenis: 'kuis', skor: 50, catatan: 'contoh', penulisId: 'PSN0001' });

    // v1.9.0 Teaching Ops: OFR0001 memakai RPS berversi; OFR0002 sengaja dibiarkan berformat lama untuk mencoba "Tinjau pemindahan".
    // Semua materi, nilai pre/post, dan catatan di bawah adalah CONTOH FIKTIF untuk mencoba aplikasi, bukan data perkuliahan.
    DBX.get('offerings', 'OFR0001').pertemuan = [];
    t('offerings', { offeringId: 'OFR0002', courseId: 'CRS0001', semester: 'Semester contoh', kelas: 'B', pertemuan: [{ ke: 1, tanggal: h(-14), topik: 'Topik contoh 1', status: 'Terlaksana' }, { ke: 2, tanggal: h(-7), topik: 'Topik contoh 2', status: 'Diganti', catatan: 'Contoh: kelas diganti kuliah tamu' }, { ke: 3, tanggal: kini, topik: 'Topik contoh 3', status: 'Belum' }] });
    t('memberships', { memberId: 'MBR0003', personId: 'PSN0002', targetJenis: 'offering', targetId: 'OFR0001', peranTim: 'Kontributor', dibuat: h(-40), dibuatOleh: 'PSN0001' });
    var mgTgl = function (m) { return h(-35 + (m - 1) * 7); }, pid = function (n) { return 'RPS' + ('000' + n).slice(-4); };
    for (var m = 1; m <= 16; m++) {
      t('rps_plan', { planId: pid(m), offeringId: 'OFR0001', versiRps: 1, minggu: m, tanggalRencana: mgTgl(m), materiRencana: 'Materi contoh minggu ' + m, subCpmk: m <= 8 ? 'Sub-CPMK-1' : 'Sub-CPMK-2', metode: m % 4 === 0 ? 'Studi kasus (contoh)' : 'Ceramah dan diskusi (contoh)', catatanVersi: 'Versi awal (contoh)', dibuat: h(-50), dibuatOleh: 'PSN0001' });
      t('rps_plan', { planId: pid(16 + m), offeringId: 'OFR0001', versiRps: 2, minggu: m, tanggalRencana: mgTgl(m), materiRencana: m === 6 ? 'Materi contoh minggu 5 (lanjutan)' : m === 7 ? 'Materi contoh minggu 6' : 'Materi contoh minggu ' + m, subCpmk: m <= 8 ? 'Sub-CPMK-1' : 'Sub-CPMK-2', metode: m % 4 === 0 ? 'Studi kasus (contoh)' : 'Ceramah dan diskusi (contoh)', catatanVersi: 'Contoh: materi minggu 5 dilanjutkan karena kelas mundur', dibuat: h(-6), dibuatOleh: 'PSN0001' });
    }
    [[1, 'Sesuai', 'Materi contoh minggu 1', 35, 68, ''], [2, 'Sesuai', 'Materi contoh minggu 2', 40, 71, ''], [3, 'Disesuaikan', 'Materi contoh minggu 3, latihan soal ditambah', 30, 55, 'Contoh: hasil pre-test rendah sehingga contoh soal ditambah'], [4, 'Sesuai', 'Materi contoh minggu 4', 45, 74, ''], [5, 'Mundur', 'Materi contoh minggu 5 (separuh)', '', '', 'Contoh: perkuliahan dipotong kegiatan kampus'], [6, 'Sesuai', 'Materi contoh minggu 5 (lanjutan)', 42, 70, '']].forEach(function (x) {
      var aid = 'AKT' + ('000' + x[0]).slice(-4), plan = pid(x[0] < 5 ? x[0] : 16 + x[0]);
      t('meeting_actual', { actualId: aid, offeringId: 'OFR0001', planId: plan, minggu: x[0], tanggal: mgTgl(x[0]), materiAktual: x[2], status: x[1], aktivitas: 'Diskusi kelompok (contoh)', pre: x[3], post: x[4], perubahan: x[5] ? 'Contoh perubahan' : '', alasan: x[5], tindakLanjut: x[1] === 'Mundur' ? 'Contoh: lanjutkan di minggu 6' : '', catatan: 'Nilai pre/post contoh (fiktif)', asal: 'Data demo', diisiOleh: x[0] % 2 ? 'PSN0001' : 'PSN0002', dibuat: mgTgl(x[0]) });
      if (x[5]) t('adaptation_log', { logId: 'ADP000' + (x[0] === 3 ? 1 : 2), offeringId: 'OFR0001', planId: plan, actualId: aid, minggu: x[0], tanggal: mgTgl(x[0]), materiRencana: 'Materi contoh minggu ' + x[0], materiAktual: x[2], penyesuaian: x[1] === 'Mundur' ? 'Penggeseran' : 'Pengulangan', alasan: x[5], bukti: x[3] !== '' ? 'Pre-test ' + x[3] + ', post-test ' + x[4] + ' (contoh)' : CC.KOSONG, dampak: x[1] === 'Mundur' ? '' : 'Contoh dampak: post-test naik pada minggu berikutnya', tindakLanjut: x[1] === 'Mundur' ? 'Contoh: RPS versi 2' : '', otomatis: 'TRUE', dibuat: mgTgl(x[0]), dibuatOleh: 'PSN0001' });
    });
    [[1, 'Rencana', 'Slide minggu 1 (contoh)', 1, 'Mahasiswa'], [1, 'Rencana', 'Slide minggu 1 (contoh)', 2, 'Mahasiswa'], [1, 'Asesmen', 'Soal kuis 1 (contoh)', 1, 'Mahasiswa'], [1, 'Asesmen', 'Kunci kuis 1 (contoh)', 1, 'Dosen'], [1, 'Aktual', 'Slide minggu 1 yang dipakai (contoh)', 1, 'Mahasiswa'], [3, 'Rencana', 'Slide minggu 3 (contoh)', 1, 'Mahasiswa'], [3, 'Aktual', 'Latihan soal tambahan (contoh)', 1, 'Mahasiswa']].forEach(function (x, i) {
      t('materials', { materialId: 'MAT' + ('000' + (i + 1)).slice(-4), offeringId: 'OFR0001', planId: pid(x[0]), actualId: 'AKT000' + x[0], minggu: x[0], peran: x[1], nama: x[2], tautan: '', versi: x[3], akses: x[4], ket: 'Berkas contoh tanpa tautan', dibuat: mgTgl(x[0]), dibuatOleh: 'PSN0001' });
    });
    DBX.get('assessments', 'ASM0001').planId = pid(1);
    // v1.9.0 Development & Events: kegiatan CONTOH (nama dan penyelenggara rekaan) di semua status.
    [['EVT0001', 'Webinar contoh logistik hijau', 'Webinar', 12, 'Menunggu keputusan', '', ['Logistik hijau']], ['EVT0002', 'Workshop contoh analisis data rantai pasok', 'Workshop', 20, 'Terdaftar', '', ['Analisis data', 'Python']],
     ['EVT0003', 'Seminar contoh transportasi multimoda', 'Seminar', -9, 'Diikuti', '', ['Transportasi multimoda']], ['EVT0004', 'Pelatihan contoh penulisan artikel jurnal', 'Pelatihan', -40, 'Diarsipkan', '', ['Penulisan ilmiah']],
     ['EVT0005', 'Konferensi contoh manajemen proyek', 'Konferensi', 30, 'Ditolak', 'Contoh: bentrok jadwal mengajar', ['Manajemen proyek']], ['EVT0006', 'Kunjungan industri contoh ke gudang', 'Kunjungan industri', 5, 'Dibatalkan', 'Contoh: diundur penyelenggara', ['Pergudangan']]].forEach(function (x) {
      var arsip = x[4] === 'Diarsipkan' || x[4] === 'Diikuti';
      t('events', { eventId: x[0], judul: x[1], jenis: x[2], tanggal: h(x[3]), mulai: '09.00', selesai: '12.00', penyelenggara: 'Penyelenggara contoh', lokasi: x[2] === 'Webinar' ? 'Online' : 'Offline', tautan: '', deadlineDaftar: x[4] === 'Menunggu keputusan' ? h(x[3] - 3) : '', tema: '', status: x[4], alasanStatus: x[5], kompetensi: x[6],
        dokumen: arsip ? [{ slot: 'Sertifikat', nama: 'Sertifikat contoh', tautan: '', versi: 1, ditambah: h(x[3]) }, { slot: 'Materi presentasi', nama: 'Materi contoh', tautan: '', versi: 1, ditambah: h(x[3]) }] : [],
        catatanBelajar: arsip ? { pokok: 'Contoh pokok pembahasan (data demo).', halBaru: 'Contoh hal baru yang dipelajari.', ide: x[0] === 'EVT0003' ? 'Contoh ide: bandingkan waktu tempuh antarmoda.' : '' } : {}, sumber: 'Data demo', dibuat: h(-50), dibuatOleh: 'PSN0001' });
    });
    r('events', 'EVT0003', 'projects', 'PRJ0001', { jenis: 'Kegiatan', alasan: 'Contoh tautan kegiatan ke proyek' });
    t('inbox', { itemId: 'INB0003', isi: 'Contoh undangan: webinar rantai dingin bulan depan dari asosiasi contoh', jenis: 'catatan', status: 'baru', pemilikId: 'PSN0001', dibuat: new Date().toISOString() });
    // v1.11.0 Today & Planner: agenda, kegiatan berulang, dan tugas dengan estimasi/langkah. Semua CONTOH (data fiktif).
    var pt = { TSK0003: { assigneeId: 'PSN0001', estimasiMenit: 120, jenisKerja: 'Deep', prioritas: 'Tinggi' },
      TSK0004: { assigneeId: 'PSN0001', jenisKerja: 'Ringan', prioritas: 'Sedang', langkah: [{ t: 'Draf tiga pertanyaan riset', menit: 60, ok: false }, { t: 'Diskusikan dengan rekan', menit: 30, ok: false }, { t: 'Baca ulang matriks gap', menit: 30, ok: true }] },
      TSK0005: { assigneeId: 'PSN0001', estimasiMenit: 180, jenisKerja: 'Deep', prioritas: 'Sedang' } };
    db.tasks.forEach(function (x) { if (pt[x.taskId]) Object.assign(x, pt[x.taskId]); });
    t('tasks', { taskId: 'TSK0008', projectId: 'PRJ0004', nama: 'Siapkan kuis minggu depan (contoh tanpa estimasi)', status: 'Belum', assigneeId: 'PSN0001', prioritas: 'Rendah', tenggat: h(6), dibuat: h(-3) });
    [['AGD0001', 0, '09.00', '10.30', 'Contoh rapat koordinasi prodi', 'Institusi', 'Fixed', 'manual', 'Planned', '', ''],
     ['AGD0002', 0, '13.00', '14.40', 'Contoh kuliah Sistem Logistik kelas A', 'Pengajaran', 'Fixed', 'impor', 'Planned', '', ''],
     ['AGD0003', -1, '08.30', '10.00', 'Ekstraksi paper ke matriks: sesi lanjutan', 'Riset', 'Flexible', 'usulan', 'Completed', 'tasks', 'TSK0002'],
     ['AGD0004', -1, '14.00', '15.00', 'Contoh bimbingan skripsi', 'Tim', 'Fixed', 'inbox', 'Completed', '', ''],
     ['AGD0005', -2, '10.00', '11.00', 'Contoh telepon mitra soal PKS', 'Kerja Sama', 'Fixed', 'inbox', 'Rescheduled', '', ''],
     ['AGD0006', 1, '10.00', '11.30', 'Contoh rapat AMI dengan unit penjaminan mutu', 'Kerja Sama', 'Fixed', 'inbox', 'Planned', '', ''],
     ['AGD0007', 20, '09.00', '12.00', 'Workshop contoh analisis data rantai pasok', 'Learning', 'Fixed', 'kegiatan', 'Planned', 'events', 'EVT0002']].forEach(function (x) {
      t('agenda', { agendaId: x[0], pemilikId: 'PSN0001', tanggal: h(x[1]), mulai: x[2], selesai: x[3], judul: x[4], kategori: x[5], jenis: x[6], asal: x[7], status: x[8], dikunci: x[6] === 'Fixed' ? 'TRUE' : '', sumberJenis: x[9], sumberId: x[10], sumberLangkah: '', sumberTeks: x[7] === 'inbox' ? 'Contoh teks tempelan' : '', dibuat: h(-3) });
    });
    t('routines', { routineId: 'RTN0001', pemilikId: 'PSN0001', judul: 'Contoh olahraga', kategori: 'Personal', hari: [5], mulai: '15.00', selesai: '16.00', mulaiBerlaku: h(-30), sampai: '', aktif: 'TRUE', sumberTeks: 'setiap Jumat 15.00-16.00 olahraga', dibuat: h(-30) });
  }
  function reset() { localStorage.removeItem('aos_demo_cadangan'); localStorage.removeItem(KUNCI); localStorage.removeItem(VERSI); localStorage.removeItem(SANDI); db = null; }
  return { kirim: kirim, reset: reset };
})();
