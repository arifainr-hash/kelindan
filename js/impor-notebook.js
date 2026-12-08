/* ============================================================================
 * KELINDAN · impor-notebook.js — pemetaan murni data lama → koleksi KELINDAN
 *  - Research Notebook skema 2 (dokumen riset, topik, asdos) → 17 koleksi terpisah berelasi ID
 *  - Daftar paper (mis. Peta & Tracking Paper) → papers (+ project_papers bila dipilih)
 *  - Ekspor KELINDAN atau Academic OS (JSON koleksi) → diteruskan apa adanya
 * Tidak ada nilai yang ditebak: kolom yang tidak ada di sumber dibiarkan kosong, dan hal yang
 * perlu dicek manusia dicatat di `catatan`. ID dibuat stabil sehingga impor aman diulang.
 * Dapat diuji di Node: global CC wajib ada; Store opsional (untuk mencocokkan paper yang sudah ada).
 * ==========================================================================*/
var ImporNotebook = (function () {
  function str(v) { return v === undefined || v === null ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }
  function tgl10(v) { var m = String(v || '').match(/^\d{4}-\d{2}-\d{2}/); return m ? m[0] : ''; }
  function idAman(s) { return String(s).replace(/[^A-Za-z0-9_.-]+/g, '-'); }
  function dataDok(x) { return x && x.data && typeof x.data === 'object' && !Array.isArray(x.data) ? Object.assign({ id: x.id }, x.data) : x; }
  function daftar(v) { return Array.isArray(v) ? v.map(dataDok) : (v && typeof v === 'object' ? Object.keys(v).map(function (k) { return dataDok(Object.assign({ id: k }, v[k])); }) : []); }

  /* ---------- deteksi format */
  function deteksi(m) {
    if (m && m.koleksi && typeof m.koleksi === 'object') return 'aos';
    var arr = Array.isArray(m) ? m.map(dataDok) : null;
    if (m && !arr && (m.riset || m.topik || m.asdos)) return 'notebook';
    if (m && !arr && (m.milestone || m.brief || m.paper || m.orang || m.kuis)) return 'notebook';
    var cek = arr || (m && (m.papers || m.paper || m.data)) || [];
    if (Array.isArray(cek) && cek.length) {
      var c = dataDok(cek[0]);
      if (c && (c.milestone || c.brief || c.kuis || c.orang)) return 'notebook';
      if (c && (c.doi !== undefined || c.title || c.judul)) return 'peta';
    }
    return 'tidak dikenal';
  }
  /* pisahkan dokumen notebook menjadi riset / topik / asdos */
  function kelompokkan(m) {
    var g = { riset: [], topik: [], asdos: [] };
    if (m.riset || m.topik || m.asdos) { g.riset = daftar(m.riset); g.topik = daftar(m.topik); g.asdos = daftar(m.asdos); return g; }
    (Array.isArray(m) ? m : [m]).map(dataDok).forEach(function (d) { if (d.orang || d.kelompok) g.asdos.push(d); else if (d.kuis || d.domain || d.kasus) g.topik.push(d); else g.riset.push(d); });
    return g;
  }

  /* ---------- konteks keluaran */
  function Wadah(opsi) {
    var k = {}; CC.KOLEKSI_DATA.forEach(function (t) { k[t] = []; });
    this.koleksi = k; this.catatan = []; this.opsi = opsi || {};
    this._doi = {}; this._judul = {}; this._konsep = {};
    var ada = (typeof Store !== 'undefined' && Store.siap) ? Store.all('papers') : (opsi.papersAda || []);
    var self = this;
    ada.forEach(function (p) { if (p.doi) self._doi[CC.u.normDoi(p.doi)] = p.paperId; else if (p.title) self._judul[CC.u.kunciJudul(p.title, p.year)] = p.paperId; });
    var kon = (typeof Store !== 'undefined' && Store.siap) ? Store.all('concepts') : (opsi.konsepAda || []);
    kon.forEach(function (c) { self._konsep[String(c.namaBaku).toLowerCase().trim()] = c; });
  }
  Wadah.prototype.tambah = function (t, row) { var s = CC.SKEMA[t], o = {}; s.kolom.forEach(function (c) { if (row[c] !== undefined) o[c] = row[c]; }); this.koleksi[t].push(o); return o; };
  Wadah.prototype.catat = function (s) { if (this.catatan.indexOf(s) < 0) this.catatan.push(s); };
  /* paper: dedupe DOI → judul+tahun, juga terhadap paper yang sudah ada di aplikasi */
  Wadah.prototype.paper = function (row, idUsulan) {
    var doi = CC.u.normDoi(row.doi), kj = CC.u.kunciJudul(row.title, row.year), id = doi ? this._doi[doi] : this._judul[kj];
    if (id) { var lama = this.koleksi.papers.filter(function (p) { return p.paperId === id; })[0]; if (lama) Object.keys(row).forEach(function (k) { if (str(lama[k]) === '' && str(row[k]) !== '') lama[k] = row[k]; }); return id; }
    id = idAman(idUsulan); row.paperId = id; row.doi = doi;
    if (doi) this._doi[doi] = id; else this._judul[kj] = id;
    this.tambah('papers', row); return id;
  };
  Wadah.prototype.konsep = function (row, pid) {
    var kunci = String(row.namaBaku || '').toLowerCase().trim(); if (!kunci) return null;
    var ada = this._konsep[kunci];
    if (ada) {   // gabungkan: tambah proyek, isi kolom yang kosong
      var di = this.koleksi.concepts.filter(function (c) { return c.conceptId === ada.conceptId; })[0];
      if (!di) di = this.tambah('concepts', { conceptId: ada.conceptId, namaBaku: ada.namaBaku, projectIds: CC.u.arr(ada.projectIds).slice() });
      Object.keys(row).forEach(function (k) { if (k !== 'projectIds' && str(di[k]) === '' && str(row[k]) !== '') di[k] = row[k]; });
      di.projectIds = CC.u.arr(di.projectIds); if (pid && di.projectIds.indexOf(pid) < 0) di.projectIds.push(pid);
      return di.conceptId;
    }
    row.conceptId = idAman(row.conceptId); row.projectIds = pid ? [pid] : CC.u.arr(row.projectIds);
    var o = this.tambah('concepts', row); this._konsep[kunci] = o; return o.conceptId;
  };

  /* ---------- pembantu nilai */
  var STATUS_T = { selesai: 'Selesai', berjalan: 'Berjalan', belum: 'Belum', menunggu: 'Menunggu', 'sedang dikerjakan': 'Berjalan', proses: 'Berjalan' };
  function statusTugas(t, w, konteks) {
    if (t.selesai === true) return 'Selesai';
    var s = STATUS_T[String(t.status || '').toLowerCase().trim()];
    if (!s && t.status) w.catat(konteks + ': status tugas "' + t.status + '" tidak dikenal, diimpor sebagai Belum.');
    return s || 'Belum';
  }
  function verifikasi(v, w, label) {
    v = String(v || '').toLowerCase();
    if (v === 'terverifikasi') return 'terverifikasi';
    if (v.indexOf('sebagian') > -1) return 'sebagian';
    return 'belum';
  }
  function pecahVolNoHal(s) {   // "11(3), Article 1333" → {volume:11, issue:3, pages:'Article 1333'}
    s = String(s || '').trim(); if (!s) return {};
    var m = s.match(/^(\d+)\s*(?:\(([^)]+)\))?\s*(?:,\s*(.+))?$/);
    return m ? { volume: m[1], issue: m[2] || '', pages: m[3] || '' } : { pages: s };
  }
  function tahunDariSitasi(s) { var m = String(s || '').match(/\((\d{4})[a-z]?\)/); return m ? m[1] : ''; }
  function teksKeputusan(k) { if (k.hal !== undefined) return str(k.hal) + (str(k.keputusan) ? '\nKeputusan: ' + str(k.keputusan) : ''); return str(k.keputusan || k.isi || k.teks); }

  /* ---------- riset */
  function riset(d, w) {
    var pid = idAman(d.id), upd = tgl10(d.updatedAt);
    w.tambah('projects', { projectId: pid, jenis: 'riset', nama: str(d.nama), singkatan: str(d.singkat || d.singkatan), status: str(d.status) || 'Aktif', prioritas: str(d.prioritas), tahap: str(d.tahap), tenggat: tgl10(d.tenggat), modulAktif: CC.MODUL.riset, hambatan: str(d.hambatan), folderDrive: str(d.folder), mitra: str(d.mitra), tujuan: str(d.tujuan), arsip: '', dibuat: tgl10(d.dibuat), diperbarui: upd });
    (d.milestone || []).forEach(function (m, i) {
      var mid = pid + '-' + idAman(m.id || ('m' + i));
      w.tambah('milestones', { milestoneId: mid, projectId: pid, nama: str(m.nama), target: tgl10(m.target), urutan: i + 1, diperbarui: upd });
      (m.tugas || []).forEach(function (t, j) {
        var st = statusTugas(t, w, pid + ' ' + (t.nama || ''));
        w.tambah('tasks', { taskId: pid + '-' + idAman(t.id || (m.id + '-' + j)), projectId: pid, milestoneId: mid, nama: str(t.nama), status: st, assigneeId: '', menungguPihak: st === 'Menunggu' ? (str(t.menunggu || t.menungguPihak) || CC.KOSONG) : '', dependsOn: CC.u.arr(t.dependsOn).map(function (x) { return pid + '-' + idAman(x); }), tenggat: tgl10(t.tenggat), selesaiPada: tgl10(t.selesaiPada || t.tanggalSelesai), catatan: str(t.catatan), dibuat: '', diperbarui: upd });
      });
    });
    /* checkpoint: brief aktif + riwayat; tidak ada yang ditimpa */
    var lihat = {};
    function ckp(b, tanggal, akhiran) {
      if (!b || !str(b.posisi).trim()) return;
      var kunci = tanggal + '|' + str(b.posisi) + '|' + str(b.lanjutkan); if (lihat[kunci]) return; lihat[kunci] = 1;
      w.tambah('checkpoints', { checkpointId: pid + '-CKP-' + akhiran, projectId: pid, tanggal: tanggal, posisi: str(b.posisi), lanjutkan: str(b.lanjutkan), belumTerjawab: str(b.belumTerjawab), berkasDibuka: str(b.fileDibuka || b.berkasDibuka), pemahaman: str(b.pemahaman), dibuat: tanggal });
    }
    if (d.brief) ckp(d.brief, tgl10(d.brief.diperbarui) || upd, 'kini');
    (d.briefRiwayat || []).forEach(function (r, i) { ckp(r.brief || r, tgl10(r.tanggal), 'r' + (i + 1)); });
    /* journal */
    (d.keputusan || []).forEach(function (k, i) { w.tambah('journal', { entryId: pid + '-K' + (i + 1), projectId: pid, jenis: 'keputusan', tanggal: tgl10(k.tanggal), isi: teksKeputusan(k), alasan: str(k.alasan) || CC.KOSONG, alternatif: str(k.alternatif), status: str(k.status), sumber: str(k.sumber), penulisId: '', dibuat: tgl10(k.tanggal) }); });
    (d.log || []).forEach(function (l, i) { w.tambah('journal', { entryId: pid + '-L' + (i + 1), projectId: pid, jenis: 'log', tanggal: tgl10(l.tanggal), isi: str(l.isi || l.teks), alasan: '', alternatif: '', status: '', sumber: str(l.sumber || l.untuk), penulisId: '', dibuat: tgl10(l.tanggal) }); });
    /* papers + project_papers */
    var kriteria = {}; ((d.sota && d.sota.kriteria) || []).forEach(function (k) { kriteria[k.id] = k.nama; });
    var nVerTanpa = 0;
    (d.paper || []).forEach(function (p, i) {
      var vnh = pecahVolNoHal(p.volNoHal), ver = verifikasi(p.verifikasi);
      if (ver === 'terverifikasi') nVerTanpa++;
      var paperId = w.paper({ doi: str(p.doi), url: str(p.url), citation: str(p.sitasi), authors: '', year: tahunDariSitasi(p.sitasi), title: str(p.judul), venue: str(p.jurnal), volume: str(vnh.volume), issue: str(vnh.issue), pages: str(vnh.pages), problem: '', method: str(p.metode), theory: str(p.teori), findings: str(p.temuan), gap: '', context: str(p.konteks), scope: str(p.lingkup), limitations: str(p.keterbatasan), tags: [], summary: '', figures: [], readStatus: str(p.baca), verification: ver, verifiedAt: '', verifiedSource: ver === 'terverifikasi' ? CC.KOSONG : '', arsip: '', dibuat: upd, diperbarui: upd }, pid + '-' + (p.id || ('p' + i)));
      var skor = {}; Object.keys(p.skor || {}).forEach(function (k) { skor[kriteria[k] || k] = p.skor[k]; });
      var ada = w.koleksi.project_papers.filter(function (x) { return x.projectId === pid && x.paperId === paperId; })[0];
      if (ada) { w.catat(pid + ': entri paper ganda "' + str(p.judul).slice(0, 60) + '" digabung ke satu tautan.'); return; }
      w.tambah('project_papers', { linkId: pid + '-' + idAman(p.id || ('p' + i)), projectId: pid, paperId: paperId, role: str(p.peran), rqLink: str(p.relevansiRQ), theme: str(p.tema), priority: str(p.prioritas), contributionToGap: str(p.kontribusiGap), differentiation: str(p.pembeda), relatedConcept: str(p.konsepTerkait), sotaScores: skor, inSota: String(p.sota || '').toLowerCase() === 'ya' ? 'TRUE' : '', diperbarui: upd });
    });
    if (nVerTanpa) w.catat(pid + ': ' + nVerTanpa + ' paper berstatus Terverifikasi tanpa tanggal dan sumber verifikasi di data lama. Status dipertahankan, sumber diisi ' + CC.KOSONG + ' dan perlu dilengkapi.');
    /* teori → konsep bersama */
    (d.teori || []).forEach(function (te, i) {
      w.konsep({ conceptId: pid + '-' + (te.id || ('te' + i)), namaBaku: str(te.konsep || te.nama), alias: [], jenis: str(te.jenis), bidang: '', penjelasan: str(te.penjelasan), kritik: str(te.kritik), relevansi: str(te.relevansi), rujukan: str(te.rujukan), penguasaan: Number(te.penguasaan) || 0, diperbarui: upd }, pid);
    });
    /* modul naratif → project_meta */
    ['fondasi', 'lokasi', 'publikasi', 'sota', 'mindmap', 'analisis'].forEach(function (kunci) {
      var v = d[kunci]; if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return;
      w.tambah('project_meta', { metaId: pid + '-' + kunci, projectId: pid, kunci: kunci, isi: v, diperbarui: upd });
    });
    if (str(d.klaster)) w.tambah('project_meta', { metaId: pid + '-klaster', projectId: pid, kunci: 'klaster', isi: { teks: str(d.klaster) }, diperbarui: upd });
  }

  /* ---------- topik → konsep + butir */
  function topik(t, w) {
    var upd = tgl10(t.updatedAt), bagian = [];
    if (str(t.pertanyaan)) bagian.push('Pertanyaan kunci: ' + str(t.pertanyaan));
    if (str(t.konsep)) bagian.push('Konsep:\n' + str(t.konsep));
    if (str(t.proses)) bagian.push('Proses:\n' + str(t.proses));
    var cid = w.konsep({ conceptId: t.id, namaBaku: str(t.nama), alias: [], jenis: 'topik' + (t.layer ? ' (layer ' + t.layer + ')' : ''), bidang: str(t.bidang), penjelasan: bagian.join('\n\n'), kritik: '', relevansi: '', rujukan: str(t.sumberLain), penguasaan: 0, diperbarui: upd }, null);
    if (!cid) return;
    var k = w.koleksi.concepts.filter(function (c) { return c.conceptId === cid; })[0];
    CC.u.arr(t.riset).forEach(function (r) { if (k.projectIds.indexOf(r) < 0) k.projectIds.push(r); });
    var urut = 0;
    (t.kuis || []).forEach(function (q) {
      var opsi = {}, huruf = 'ABCDE', ks = q.kunci;
      (q.opsi || []).slice(0, 5).forEach(function (o, i) { opsi[huruf.charAt(i)] = str(o); });
      var kunci = typeof ks === 'number' ? huruf.charAt(ks) : String(ks || '').trim().charAt(0).toUpperCase();
      if ((q.opsi || []).length > 5) w.catat(t.id + '/' + q.id + ': soal punya lebih dari 5 opsi, hanya A sampai E yang diimpor.');
      w.tambah('concept_items', { itemId: cid + '-' + q.id, conceptId: cid, jenis: 'kuis', isi: { soal: str(q.soal), opsi: opsi, kunci: kunci, bahas: str(q.bahas), bloom: str(q.bloom), sumber: str(q.sumber), domain: str(q.domain) }, urutan: ++urut });
    });
    (t.kasus || []).forEach(function (c) { w.tambah('concept_items', { itemId: cid + '-' + c.id, conceptId: cid, jenis: 'kasus', isi: { judul: str(c.judul), skenario: str(c.skenario), pertanyaan: str(c.pertanyaan), jawaban: str(c.jawaban), pembahasan: str(c.pembahasan), domain: CC.u.arr(c.domain) }, urutan: ++urut }); });
    (t.domain || []).forEach(function (d) { w.tambah('concept_items', { itemId: cid + '-' + d.id, conceptId: cid, jenis: 'domain', isi: { judul: str(d.nama), kompetensi: str(d.kompetensi), bukti: str(d.bukti), nilai: d.nilai === null || d.nilai === undefined ? '' : d.nilai }, urutan: ++urut }); });
    (t.materi || []).forEach(function (m) { w.tambah('concept_items', { itemId: cid + '-' + m.id, conceptId: cid, jenis: 'materi', isi: { judul: str(m.judul), jenis: str(m.jenis), url: str(m.url), catatan: str(m.catatan) }, urutan: ++urut }); });
    (t.belajar || []).forEach(function (b, i) { w.tambah('learning', { sessionId: cid + '-B' + (i + 1), conceptId: cid, tanggal: tgl10(b.tanggal), jenis: str(b.jenis) || 'sesi', skor: b.skor === undefined || b.skor === null ? '' : Number(b.skor), catatan: str(b.catatan || b.isi), penulisId: '' }); });
    if ((t.paper || []).length) w.catat(t.id + ': ' + t.paper.length + ' tautan paper di topik belum dipetakan (bentuk datanya belum dikenali).');
  }

  /* ---------- asdos → proyek tim + orang + tugas */
  function asdos(a, w) {
    var pid = idAman(a.id), upd = tgl10(a.updatedAt);
    w.tambah('projects', { projectId: pid, jenis: 'tim', nama: str(a.nama), singkatan: 'Asdos', status: 'Aktif', prioritas: '', tahap: '', tenggat: '', modulAktif: CC.MODUL.tim, hambatan: '', folderDrive: '', mitra: '', tujuan: str(a.ringkas), arsip: '', dibuat: tgl10(a.mulai), diperbarui: upd });
    (a.irama || []).forEach(function (r, i) { w.tambah('milestones', { milestoneId: pid + '-W' + (i + 1), projectId: pid, nama: 'Minggu ' + (i + 1) + ': ' + str(r.target), target: tgl10(r.tanggal), urutan: i + 1, diperbarui: upd }); });
    (a.orang || []).forEach(function (o) {
      var oid = pid + '-' + idAman(o.id);
      w.tambah('people', { personId: oid, nama: str(o.nama), namaLengkap: str(o.namaLengkap), username: '', email: str(o.email), hp: str(o.hp), peran: 'asisten', kelompok: str(o.kelompok), cakupan: [pid].concat(a.riset ? [a.riset] : []), aktif: 'TRUE', dibuat: tgl10(a.mulai) });
      (o.tugas || []).forEach(function (t) { w.tambah('tasks', { taskId: oid + '-' + idAman(t.id), projectId: pid, milestoneId: '', nama: str(t.nama), status: statusTugas(t, w, oid), assigneeId: oid, menungguPihak: '', dependsOn: [], tenggat: tgl10(t.tenggat), selesaiPada: tgl10(t.selesaiPada), catatan: str(o.peranSingkat || o.peran), dibuat: tgl10(a.mulai), diperbarui: upd }); });
    });
    if ((a.orang || []).length) w.catat(pid + ': ' + a.orang.length + ' asisten diimpor tanpa akun login. Isi nama pengguna dan kata sandi di Team Workspace bila mereka perlu masuk.');
    (a.keputusan || []).forEach(function (k, i) { w.tambah('journal', { entryId: pid + '-K' + (i + 1), projectId: pid, jenis: 'keputusan', tanggal: tgl10(k.tanggal), isi: teksKeputusan(k), alasan: str(k.alasan) || CC.KOSONG, alternatif: str(k.alternatif), status: str(k.status), sumber: str(k.sumber), penulisId: '', dibuat: tgl10(k.tanggal) }); });
    (a.log || []).forEach(function (l, i) { w.tambah('journal', { entryId: pid + '-L' + (i + 1), projectId: pid, jenis: 'log', tanggal: tgl10(l.tanggal), isi: str(l.isi), alasan: '', alternatif: '', status: '', sumber: str(l.untuk), penulisId: '', dibuat: tgl10(l.tanggal) }); });
    (a.dokumen || []).forEach(function (d, i) { w.tambah('documents', { docId: pid + '-D' + (i + 1), judul: str(d.nama), tautan: str(d.url), jenis: '', pemilikJenis: 'projects', pemilikId: pid, versi: '', statusReview: '', catatan: str(d.ket), dibuat: upd, diperbarui: upd }); });
    ['kelompok', 'deliverable', 'irama'].forEach(function (kunci) { if ((a[kunci] || []).length) w.tambah('project_meta', { metaId: pid + '-' + kunci, projectId: pid, kunci: kunci, isi: a[kunci], diperbarui: upd }); });
  }

  /* ---------- daftar paper (Peta) */
  function peta(m, w) {
    var arr = (Array.isArray(m) ? m : (m.papers || m.paper || m.data || [])).map(dataDok), pid = w.opsi.tautkanKe || '', tdk = 0;
    arr.forEach(function (p, i) {
      var ver = p.verified === true ? 'terverifikasi' : verifikasi(p.verification || p.verifikasi);
      if (ver === 'terverifikasi' && !(p.verifiedAt && p.verifiedSource)) tdk++;
      var paperId = w.paper({ doi: str(p.doi), url: str(p.url), citation: str(p.citation || p.sitasi), authors: str(Array.isArray(p.authors) ? p.authors.join('; ') : (p.authors || p.penulis)), year: str(p.year || p.tahun), title: str(p.title || p.judul), venue: str(p.venue || p.journal || p.jurnal), volume: str(p.volume), issue: str(p.issue), pages: str(p.pages), problem: str(p.problem), method: str(p.method || p.metode), theory: str(p.theory || p.teori), findings: str(p.findings || p.temuan), gap: str(p.gap), context: str(p.context || p.konteks), scope: str(p.scope), limitations: str(p.limitations || p.keterbatasan), tags: CC.u.arr(p.tags || p.topics), summary: str(p.summary || p.ringkasan), figures: [], readStatus: str(p.readStatus), verification: ver, verifiedAt: tgl10(p.verifiedAt), verifiedSource: str(p.verifiedSource) || (ver === 'terverifikasi' ? CC.KOSONG : ''), arsip: '', dibuat: w.opsi.hariIni || '', diperbarui: w.opsi.hariIni || '' }, 'PETA-' + (p.id || (i + 1)));
      if (pid) w.tambah('project_papers', { linkId: idAman(pid + '-' + paperId), projectId: pid, paperId: paperId, role: '', rqLink: '', theme: str(p.theme || p.tema || (Array.isArray(p.topics) ? p.topics[0] : '')), priority: '', contributionToGap: '', differentiation: '', relatedConcept: '', sotaScores: {}, inSota: '', diperbarui: w.opsi.hariIni || '' });
    });
    if (tdk) w.catat(tdk + ' paper bertanda terverifikasi tanpa tanggal dan sumber verifikasi; sumber diisi ' + CC.KOSONG + '.');
    if (!arr.length) w.catat('Tidak ada paper yang terbaca di berkas.');
  }

  function siapkan(mentah, format, opsi) {
    var fmt = !format || format === 'auto' ? deteksi(mentah) : format, w = new Wadah(opsi || {});
    if (fmt === 'aos') { Object.keys(mentah.koleksi).forEach(function (t) { if (w.koleksi[t]) w.koleksi[t] = mentah.koleksi[t]; else w.catat('Koleksi "' + t + '" tidak dikenal dan dilewati.'); }); }
    else if (fmt === 'notebook') {
      var g = kelompokkan(mentah);
      g.riset.forEach(function (d) { riset(d, w); }); g.topik.forEach(function (t) { topik(t, w); }); g.asdos.forEach(function (a) { asdos(a, w); });
      var nPaper = 0; g.riset.forEach(function (d) { nPaper += (d.paper || []).length; });
      w.rekon = g.riset.length + ' dokumen riset → ' + w.koleksi.projects.filter(function (p) { return p.jenis === 'riset'; }).length + ' proyek riset; ' + nPaper + ' entri paper di sumber → ' + w.koleksi.papers.length + ' paper unik baru + ' + w.koleksi.project_papers.length + ' tautan proyek; ' + g.topik.length + ' topik; ' + g.asdos.length + ' program asdos → ' + w.koleksi.people.length + ' orang.';
    }
    else if (fmt === 'peta') peta(mentah, w);
    else throw new Error('Format berkas tidak dikenali. Pilih format secara manual.');
    Object.keys(w.koleksi).forEach(function (t) { if (!w.koleksi[t].length) delete w.koleksi[t]; });
    return { format: { aos: 'Ekspor KELINDAN / Academic OS', notebook: 'Research Notebook skema 2', peta: 'Daftar paper' }[fmt] || fmt, koleksi: w.koleksi, catatan: w.catatan, rekon: w.rekon || '' };
  }
  return { siapkan: siapkan, deteksi: deteksi, _pecahVolNoHal: pecahVolNoHal };
})();
if (typeof module !== 'undefined') module.exports = ImporNotebook;
