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
    t('learning', { sessionId: 'LRN0001', conceptId: 'KON0001', tanggal: h(-5), jenis: 'kuis', skor: 50, catatan: 'contoh', penulisId: 'PSN0001' });
  }
  function reset() { localStorage.removeItem('aos_demo_cadangan'); localStorage.removeItem(KUNCI); localStorage.removeItem(VERSI); localStorage.removeItem(SANDI); db = null; }
  return { kirim: kirim, reset: reset };
})();
