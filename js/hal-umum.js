var Halaman = window.Halaman || {}, HST = window.HST || {};
/* ============================================================================
 * KELINDAN · hal-umum.js — spesifikasi formulir per koleksi & helper simpan bersama
 * ==========================================================================*/
function opsiProyek(kosong) { return (kosong ? [{ v: '', l: '(tanpa proyek)' }] : []).concat(urutkan(Store.all('projects').filter(function (p) { return !CC.u.bool(p.arsip); }), function (p) { return p.nama; }).map(function (p) { return { v: p.projectId, l: (p.singkatan ? p.singkatan + ' · ' : '') + p.nama }; })); }
function opsiOrang(kosong, peran) { return (kosong ? [{ v: '', l: '(belum ditugaskan)' }] : []).concat(Store.all('people').filter(function (p) { return CC.u.bool(p.aktif) && (!peran || peran.indexOf(p.peran) > -1); }).map(function (p) { return { v: p.personId, l: p.nama + ' · ' + CC.PERAN[p.peran] }; })); }
function opsiMilestone(pid) { return [{ v: '', l: '(tanpa milestone)' }].concat(urutkan(Store.all('milestones').filter(function (m) { return m.projectId === pid; }), function (m) { return Number(m.urutan) || 0; }).map(function (m) { return { v: m.milestoneId, l: m.nama }; })); }
function opsiTugas(pid, kecuali) { return tugasProyek(pid).filter(function (t) { return t.taskId !== kecuali; }).map(function (t) { return { v: t.taskId, l: t.nama }; }); }
/* ---- peran pengguna di proyek dan topik (cerminan aturan server; server tetap memutuskan) */
function setelan(k) { return (Store.all('settings').filter(function (s) { return s.kunci === k; })[0] || {}).nilai || ''; }
function timTermigrasi() { return !!setelan('MIGRASI_PROYEK'); }
function anggotaTarget(jenis, id) { return Store.all('memberships').filter(function (m) { return m.targetJenis === jenis && m.targetId === id; }); }
function peranProyekKu(pid) {
  if (Sesi.principal()) return 'Principal';
  var me = (Sesi.me || {}).personId, p = Store.get('projects', pid); if (!p || !me) return '';
  if (p.pjId === me) return 'Penanggung jawab';
  var m = anggotaTarget('proyek', pid).filter(function (x) { return x.personId === me; })[0]; if (m) return m.peranTim;
  return ((Store.k._peran || {}).proyek || {})[pid] || '';
}
function bolehTulisProyekKu(pid) { return ['Principal', 'Penanggung jawab', 'Kontributor'].indexOf(peranProyekKu(pid)) > -1; }
function peranTopikKu(tid) {
  if (Sesi.principal()) return 'Principal';
  var me = (Sesi.me || {}).personId, m = anggotaTarget('topik', tid).filter(function (x) { return x.personId === me; })[0];
  return m ? m.peranTim : (((Store.k._peran || {}).topik || {})[tid] || '');
}
function bolehTulisTopikKu(tid) { var r = peranTopikKu(tid); return r === 'Principal' || r === 'Kontributor'; }
function penugasanTugas(tid) {
  var a = Store.all('task_assignments').filter(function (x) { return x.taskId === tid; }), t = Store.get('tasks', tid);
  if (!a.length && t && t.assigneeId) a = [{ taskId: tid, personId: t.assigneeId, peran: 'Owner' }];   // data lama sebelum pemindahan
  return a;
}
function tugasKu(t) { var me = (Sesi.me || {}).personId; return t.assigneeId === me || Store.all('task_assignments').some(function (a) { return a.taskId === t.taskId && a.personId === me; }); }
function tugasSaya(personId) { var ids = {}; Store.all('task_assignments').forEach(function (a) { if (a.personId === personId) ids[a.taskId] = a.peran; }); return Store.all('tasks').filter(function (t) { return ids[t.taskId] || t.assigneeId === personId; }); }
function opsiAnggotaProyek(pid) {   // orang yang boleh ditugaskan: principal melihat semua; Asdos hanya anggota proyek
  var ids = {}; if (pid) { var p = Store.get('projects', pid); if (p && p.pjId) ids[p.pjId] = 1; anggotaTarget('proyek', pid).forEach(function (m) { ids[m.personId] = 1; }); }
  return Store.all('people').filter(function (o) { return CC.u.bool(o.aktif) && (Sesi.principal() || ids[o.personId]); }).map(function (o) { return { v: o.personId, l: o.nama + (ids[o.personId] ? '' : ' (bukan anggota)') }; });
}
function opsiKonsep() { return urutkan(Store.all('concepts'), function (c) { return c.namaBaku; }).map(function (c) { return { v: c.conceptId, l: c.namaBaku }; }); }

var SPES = {
  projects: function () { return [
    { k: 'nama', l: 'Nama proyek', wajib: true, penuh: true },
    { k: 'singkatan', l: 'Singkatan', ph: 'mis. R07' },
    { k: 'jenis', l: 'Jenis', tipe: 'select', opsi: CC.JENIS_PROYEK.map(function (j) { return { v: j, l: j.charAt(0).toUpperCase() + j.slice(1) }; }) },
    { k: 'pjId', l: 'Penanggung jawab', tipe: 'select', opsi: [{ v: '', l: '(belum)' }].concat(opsiOrang(false)) },
    { k: 'statusKerja', l: 'Status kerja', tipe: 'select', opsi: CC.STATUS_KERJA, bantu: 'Diisi manusia. Kesehatan proyek (Melambat, Dingin, Kritis) tetap dihitung otomatis.' },
    { k: 'prioritas', l: 'Prioritas', tipe: 'select', opsi: ['', 'Tinggi', 'Sedang', 'Rendah'] },
    { k: 'tahap', l: 'Tahap' },
    { k: 'tenggat', l: 'Tenggat', tipe: 'date' },
    { k: 'output', l: 'Output yang diharapkan', penuh: true },
    { k: 'mitra', l: 'Mitra / pemberi kerja' },
    { k: 'tujuan', l: 'Tujuan', tipe: 'textarea', baris: 2 },
    { k: 'hambatan', l: 'Hambatan saat ini', tipe: 'textarea', baris: 2 },
    { k: 'risiko', l: 'Risiko', tipe: 'textarea', baris: 2 },
    { k: 'folderDrive', l: 'Tautan folder Drive', penuh: true, ph: 'https://drive.google.com/…' }
  ]; },
  milestones: function () { return [
    { k: 'nama', l: 'Nama milestone', wajib: true, penuh: true },
    { k: 'target', l: 'Target selesai', tipe: 'date' },
    { k: 'urutan', l: 'Urutan', tipe: 'number' }
  ]; },
  tasks: function (row) { var pid = row.projectId, ag = opsiAnggotaProyek(pid); return [
    { k: 'nama', l: 'Nama tugas', wajib: true, penuh: true },
    { k: 'projectId', l: 'Proyek', tipe: 'select', opsi: opsiProyek().filter(function (o) { return Sesi.principal() || bolehTulisProyekKu(o.v); }), wajib: true },
    { k: 'milestoneId', l: 'Milestone', tipe: 'select', opsi: opsiMilestone(pid) },
    { k: 'status', l: 'Status', tipe: 'select', opsi: CC.STATUS_TUGAS },
    { k: 'menungguPihak', l: 'Menunggu pihak', ph: 'Wajib bila status Menunggu' },
    { k: '_owner', l: 'Owner (penanggung jawab tugas)', tipe: 'select', opsi: [{ v: '', l: '(belum ditugaskan)' }].concat(ag), bantu: 'Satu orang. Owner menerima notifikasi dan mengumpulkan hasil.' },
    { k: '_support', l: 'Support', tipe: 'multi', opsi: ag },
    { k: '_reviewer', l: 'Reviewer', tipe: 'multi', opsi: ag },
    { k: 'prioritas', l: 'Prioritas', tipe: 'select', opsi: [''].concat(CC.PRIORITAS) },
    { k: 'estimasiMenit', l: 'Estimasi (menit)', tipe: 'number', bantu: 'Dipakai mesin agenda bila tugas tidak punya langkah.' },
    { k: 'tenggat', l: 'Tenggat', tipe: 'date' },
    { k: 'jenisKerja', l: 'Jenis kerja', tipe: 'select', opsi: [{ v: '', l: '(belum)' }, { v: 'Deep', l: 'Deep (hanya di zona utama)' }, { v: 'Ringan', l: 'Ringan' }] },
    { k: 'langkah', l: 'Langkah konkret', tipe: 'textarea', baris: 3, penuh: true, ph: 'Membaca 5 paper | 90\nMengisi matriks literatur | 60\n[x] Menetapkan kriteria inklusi | 30', bantu: 'Satu langkah per baris: nama | menit. Awali [x] untuk langkah yang sudah selesai. Langkah tanpa menit membuat tugas belum dapat dijadwalkan.' },
    { k: 'dependsOn', l: 'Bergantung pada tugas', tipe: 'multi', opsi: opsiTugas(pid, row.taskId), penuh: true, bantu: 'Hanya tugas di proyek yang sama. Tahan Ctrl/Cmd untuk memilih beberapa.' },
    { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 2 }
  ]; },
  journal: function () { return [
    { k: 'jenis', l: 'Jenis', tipe: 'select', opsi: [{ v: 'log', l: 'Log' }, { v: 'keputusan', l: 'Keputusan' }] },
    { k: 'tanggal', l: 'Tanggal', tipe: 'date', bawaan: hariIni() },
    { k: 'isi', l: 'Isi', tipe: 'textarea', wajib: true, baris: 3 },
    { k: 'alasan', l: 'Alasan (keputusan)', tipe: 'textarea', baris: 2, bantu: 'Bila kosong, keputusan disimpan dengan alasan ' + CC.KOSONG + ' sebagai penanda.' },
    { k: 'alternatif', l: 'Alternatif yang ditimbang', tipe: 'textarea', baris: 2 },
    { k: 'sumber', l: 'Sumber / rujukan', penuh: true }
  ]; },
  checkpoints: function () { return [
    { k: 'posisi', l: 'Posisi saya sekarang', tipe: 'textarea', wajib: true, baris: 2 },
    { k: 'lanjutkan', l: 'Lanjutkan dari', tipe: 'textarea', baris: 2 },
    { k: 'belumTerjawab', l: 'Pertanyaan belum terjawab', tipe: 'textarea', baris: 2 },
    { k: 'berkasDibuka', l: 'Berkas yang sedang dibuka', tipe: 'textarea', baris: 2 },
    { k: 'pemahaman', l: 'Pemahaman terakhir', tipe: 'textarea', baris: 2 }
  ]; },
  papers: function () { return [
    { k: 'doi', l: 'DOI', ph: '10.xxxx/…', bantu: 'Dicek otomatis agar tidak ganda.' },
    { k: 'year', l: 'Tahun', tipe: 'number' },
    { k: 'title', l: 'Judul', wajib: true, penuh: true },
    { k: 'authors', l: 'Penulis', penuh: true },
    { k: 'venue', l: 'Jurnal / venue' },
    { k: 'citation', l: 'Sitasi singkat', ph: 'Penulis (tahun)' },
    { k: 'volume', l: 'Volume' }, { k: 'issue', l: 'Nomor' }, { k: 'pages', l: 'Halaman' },
    { k: 'url', l: 'URL', penuh: true },
    { k: 'problem', l: 'Masalah', tipe: 'textarea', baris: 2 },
    { k: 'method', l: 'Metode', tipe: 'textarea', baris: 2 },
    { k: 'theory', l: 'Teori', tipe: 'textarea', baris: 2 },
    { k: 'findings', l: 'Temuan', tipe: 'textarea', baris: 2 },
    { k: 'gap', l: 'Gap', tipe: 'textarea', baris: 2 },
    { k: 'limitations', l: 'Keterbatasan', tipe: 'textarea', baris: 2 },
    { k: 'context', l: 'Konteks' }, { k: 'scope', l: 'Lingkup' },
    { k: 'tags', l: 'Tag (pisahkan koma)', tipe: 'daftar', penuh: true },
    { k: 'summary', l: 'Ringkasan', tipe: 'textarea', baris: 3 },
    { k: 'statusBaca', l: 'Status baca', tipe: 'select', opsi: CC.STATUS_BACA, bantu: 'Extracted perlu masalah, metode, temuan, dan keterbatasan terisi.' },
    { k: 'jenisStudi', l: 'Jenis studi', tipe: 'select', opsi: [''].concat(CC.JENIS_STUDI) },
    { k: 'kataKunci', l: 'Kata kunci (pisahkan koma)', tipe: 'daftar', penuh: true },
    { k: 'verification', l: 'Verifikasi', tipe: 'select', opsi: CC.VERIFIKASI },
    { k: 'verifiedAt', l: 'Tanggal verifikasi', tipe: 'date' },
    { k: 'verifiedSource', l: 'Sumber verifikasi', ph: 'mis. halaman penerbit / Crossref' }
  ]; },
  project_papers: function () { return [
    { k: 'role', l: 'Peran paper', tipe: 'select', opsi: ['', 'Teori utama', 'Metode', 'Pembanding', 'Konteks', 'Data', 'Lainnya'] },
    { k: 'priority', l: 'Prioritas', tipe: 'select', opsi: ['', 'Tinggi', 'Sedang', 'Rendah'] },
    { k: 'theme', l: 'Tema' }, { k: 'rqLink', l: 'Kaitan dengan RQ' },
    { k: 'contributionToGap', l: 'Kontribusi pada gap', tipe: 'textarea', baris: 2 },
    { k: 'differentiation', l: 'Pembeda dengan riset ini', tipe: 'textarea', baris: 2 },
    { k: 'relatedConcept', l: 'Konsep terkait' },
    { k: 'inSota', l: 'Masuk tabel SOTA', tipe: 'cek' }
  ]; },
  domains: function () { return [
    { k: 'nama', l: 'Nama bidang', wajib: true, ph: 'mis. Aviation & MRO' },
    { k: 'kode', l: 'Kode singkat', ph: 'mis. MRO' },
    { k: 'tujuan', l: 'Tujuan belajar', tipe: 'textarea', baris: 3 },
    { k: 'deskripsi', l: 'Deskripsi', tipe: 'textarea', baris: 2 }
  ]; },
  concepts: function (row) { return [
    { k: 'namaBaku', l: 'Nama baku', wajib: true },
    { k: 'alias', l: 'Alias (pisahkan koma)', tipe: 'daftar' },
    { k: 'domainId', l: 'Bidang', tipe: 'select', opsi: [{ v: '', l: '(tanpa bidang)' }].concat(bidangAktif().map(function (d) { return { v: d.domainId, l: d.nama }; })) },
    { k: 'jenisMateri', l: 'Jenis materi', tipe: 'select', opsi: [{ v: '', l: '(belum)' }].concat(CC.JENIS_MATERI) },
    { k: 'level', l: 'Level', tipe: 'select', opsi: [{ v: '', l: '(belum)' }].concat(CC.LEVEL) },
    { k: 'estMenit', l: 'Estimasi waktu belajar (menit)', tipe: 'number' },
    { k: 'prasyarat', l: 'Prasyarat (konsep yang harus Understood lebih dulu)', tipe: 'multi', opsi: opsiKonsep().filter(function (o) { return !row || o.v !== row.conceptId; }) },
    { k: 'projectIds', l: 'Dipakai di proyek', tipe: 'multi', opsi: opsiProyek() },
    { k: 'penjelasan', l: 'Penjelasan', tipe: 'textarea', baris: 4 },
    { k: 'kritik', l: 'Kritik', tipe: 'textarea', baris: 2 },
    { k: 'relevansi', l: 'Relevansi', tipe: 'textarea', baris: 2 },
    { k: 'rujukan', l: 'Rujukan', tipe: 'textarea', baris: 2 }
  ]; },
  courses: function () { return [
    { k: 'kode', l: 'Kode', wajib: true }, { k: 'nama', l: 'Nama mata kuliah', wajib: true }, { k: 'sks', l: 'SKS', tipe: 'number' }
  ]; },
  offerings: function () { return [
    { k: 'courseId', l: 'Mata kuliah', tipe: 'select', opsi: Store.all('courses').map(function (c) { return { v: c.courseId, l: c.kode + ' · ' + c.nama }; }), wajib: true },
    { k: 'semester', l: 'Semester', wajib: true, ph: 'mis. Genap 2026/2027' },
    { k: 'kelas', l: 'Kelas' },
    { k: 'projectId', l: 'Proyek pengajaran', tipe: 'select', opsi: opsiProyek(true) }
  ]; },
  people: function () { return [
    { k: 'nama', l: 'Nama panggilan', wajib: true }, { k: 'namaLengkap', l: 'Nama lengkap' },
    { k: 'username', l: 'Nama pengguna (login)' },
    { k: 'peran', l: 'Peran', tipe: 'select', opsi: Object.keys(CC.PERAN).map(function (k) { return { v: k, l: CC.PERAN[k] }; }) },
    { k: 'email', l: 'Email', tipe: 'email' }, { k: 'hp', l: 'Nomor WhatsApp', ph: '08…' },
    { k: 'kelompok', l: 'Kelompok' },
    { k: 'cakupan', l: 'Cakupan akses (proyek / offering)' + (timTermigrasi() ? ' · tidak dipakai lagi, atur di Keanggotaan' : ''), tipe: 'multi', penuh: true, opsi: opsiProyek().concat(Store.all('offerings').map(function (o) { var c = Store.get('courses', o.courseId); return { v: o.offeringId, l: 'Offering · ' + (c ? c.nama : o.courseId) + ' ' + (o.kelas || '') + ' ' + o.semester }; })) },
    { k: 'aktif', l: 'Status akun', tipe: 'cek', label2: 'Aktif' }
  ]; },
  topics: function () { return [
    { k: 'kode', l: 'Kode singkat', wajib: true, ph: 'mis. KEK', bantu: 'Huruf, angka, - atau _. Unik.' },
    { k: 'nama', l: 'Nama topik', wajib: true },
    { k: 'pertanyaanRiset', l: 'Pertanyaan riset', tipe: 'textarea', baris: 2 },
    { k: 'gap', l: 'Research gap', tipe: 'textarea', baris: 2 },
    { k: 'deskripsi', l: 'Deskripsi', tipe: 'textarea', baris: 2 },
    { k: 'domainId', l: 'Bidang di Knowledge Hub', tipe: 'select', opsi: [{ v: '', l: '(tanpa bidang)' }].concat(Store.all('domains').map(function (d) { return { v: d.domainId, l: d.nama }; })) },
    { k: 'urutan', l: 'Urutan', tipe: 'number' }
  ]; },
  research_ideas: function () { return [
    { k: 'judul', l: 'Judul ide', wajib: true, penuh: true },
    { k: 'isi', l: 'Uraian (masalah, pendekatan, kebaruan)', tipe: 'textarea', baris: 4 },
    { k: 'status', l: 'Status ide', tipe: 'select', opsi: CC.STATUS_IDE },
    { k: 'sumber', l: 'Sumber ide', ph: 'mis. diskusi, seminar, paper tertentu' }
  ]; },
  documents: function () { return [
    { k: 'judul', l: 'Judul', wajib: true, penuh: true },
    { k: 'tautan', l: 'Tautan (Drive / web)', penuh: true },
    { k: 'jenis', l: 'Jenis', ph: 'RPS, modul, laporan, …' },
    { k: 'versi', l: 'Versi' },
    { k: 'statusReview', l: 'Status review', tipe: 'select', opsi: ['', 'Draf', 'Direview', 'Final'] },
    { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 2 }
  ]; }
};

/* simpan satu baris lewat aksi yang tepat (aturan khusus tetap di server) */
function simpanEnt(t, row, extra) {
  if (t === 'tasks') {   // Owner/Support/Reviewer dikirim sebagai penugasan; kolom bantu tidak disimpan
    var pen = null;
    if (row._owner !== undefined) {
      pen = []; if (row._owner) pen.push({ personId: row._owner, peran: 'Owner' });
      CC.u.arr(row._support).forEach(function (id) { if (id !== row._owner) pen.push({ personId: id, peran: 'Support' }); });
      CC.u.arr(row._reviewer).forEach(function (id) { if (id !== row._owner) pen.push({ personId: id, peran: 'Reviewer' }); });
    }
    row = Object.assign({}, row); delete row._owner; delete row._support; delete row._reviewer;
    return T('task.simpan', pen ? { row: row, penugasan: pen } : { row: row });
  }
  if (t === 'papers') return T('paper.simpan', Object.assign({ row: row }, extra || {}));
  if (t === 'people') return T('orang.simpan', Object.assign({ row: row }, extra || {}));
  if (t === 'checkpoints') return T('checkpoint.simpan', { row: row });
  if (t === 'topics') { row = Object.assign({}, row); var pj = row._proyek; delete row._proyek; return T('topik.simpan', pj !== undefined ? { row: row, projectIds: CC.u.arr(pj) } : { row: row }); }
  if (t === 'research_ideas') return T('ide.simpan', { row: row });
  return T('ent.simpan', { t: t, row: row });
}
function hapusEnt(t, id, permanen) {
  if (CC.SAMPAH_KOLEKSI.indexOf(t) > -1 && t !== 'projects') return T('ent.sampah', { t: t, id: id });   // Sampah 30 hari, dipulihkan principal
  return T('ent.hapus', { t: t, id: id, permanen: !!permanen });
}

/* buka formulir sunting/tambah untuk koleksi apa pun */
function editEnt(t, row, o) {
  o = o || {}; row = Object.assign({}, row || {});
  var pk = CC.SKEMA[t].pk, baru = !row[pk];
  if (t === 'tasks') { row.langkah = CC.teksLangkah(row.langkah); var pn = penugasanTugas(row.taskId); row._owner = (pn.filter(function (a) { return a.peran === 'Owner'; })[0] || {}).personId || ''; row._support = pn.filter(function (a) { return a.peran === 'Support'; }).map(function (a) { return a.personId; }); row._reviewer = pn.filter(function (a) { return a.peran === 'Reviewer'; }).map(function (a) { return a.personId; }); }
  var spes = SPES[t](row);
  return formModal({
    judul: o.judul || ((baru ? 'Tambah ' : 'Ubah ') + CC.SKEMA[t].label.toLowerCase()), spes: spes, row: row, lebar: spes.length > 8,
    atas: o.atas, bawah: o.bawah,
    simpan: function (d) {
      var kirim = Object.assign({}, o.tetap || {}, d); if (!baru) kirim[pk] = row[pk];
      if (o.ubahData) o.ubahData(kirim);
      return simpanEnt(t, kirim, o.extra);
    },
    hapus: !baru && o.bolehHapus !== false ? function () { return hapusEnt(t, row[pk], o.permanen); } : null,
    labelHapus: o.labelHapus || ((t === 'projects' || t === 'papers' || t === 'topics') ? 'Arsipkan' : 'Hapus'),
    tanyaHapus: o.tanyaHapus || (CC.SAMPAH_KOLEKSI.indexOf(t) > -1 && t !== 'projects' ? 'Pindahkan ke Sampah? Principal dapat memulihkannya selama ' + (setelan('RETENSI_SAMPAH') || CC.RETENSI_SAMPAH) + ' hari.' : undefined), selesai: o.selesai, pesan: o.pesan,
    siap: function (m, form) {
      if (t === 'tasks') {   // ganti proyek → muat ulang milestone & dependensi
        var sp = form.querySelector('[name=projectId]');
        sp.addEventListener('change', function () {
          form.querySelector('[name=milestoneId]').innerHTML = opsiMilestone(sp.value).map(function (x) { return '<option value="' + esc(x.v) + '">' + esc(x.l) + '</option>'; }).join('');
          form.querySelector('[name=dependsOn]').innerHTML = opsiTugas(sp.value, row.taskId).map(function (x) { return '<option value="' + esc(x.v) + '">' + esc(x.l) + '</option>'; }).join('');
          var ag = opsiAnggotaProyek(sp.value), isi = function (n, kosong) { var s = form.querySelector('[name=' + n + ']'); if (s) s.innerHTML = (kosong ? '<option value="">(belum ditugaskan)</option>' : '') + ag.map(function (x) { return '<option value="' + esc(x.v) + '">' + esc(x.l) + '</option>'; }).join(''); };
          isi('_owner', true); isi('_support'); isi('_reviewer');
        });
      }
      if (o.siap) o.siap(m, form);
    }
  });
}

/* ubah status tugas cepat (semua peran untuk tugas sendiri) */
function ubahStatusTugas(t, status) {
  if (status === 'Menunggu') {
    return formModal({ judul: 'Tandai menunggu', spes: [{ k: 'menungguPihak', l: 'Menunggu siapa / apa?', wajib: true, penuh: true }], row: t, simpan: function (d) { return T('task.status', { taskId: t.taskId, status: 'Menunggu', menungguPihak: d.menungguPihak }); } });
  }
  return T('task.status', { taskId: t.taskId, status: status }).then(function () { toast('Status: ' + status); }, function (e) { toast(e.message, true); });
}
function pilihStatusHTML(t) {
  return '<select class="saring" data-status-tugas="' + esc(t.taskId) + '" aria-label="Status tugas">' + CC.STATUS_TUGAS.map(function (s) { return '<option' + (s === t.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>';
}
function pasangStatusTugas(el) {
  el.querySelectorAll('[data-status-tugas]').forEach(function (s) {
    s.addEventListener('click', function (e) { e.stopPropagation(); });
    s.addEventListener('change', function () { var t = Store.get('tasks', s.getAttribute('data-status-tugas')); if (t) ubahStatusTugas(t, s.value); });
  });
}
/* dependensi: apakah tugas siap dikerjakan */
function tugasTerblokir(t) { return CC.u.arr(t.dependsOn).some(function (id) { var d = Store.get('tasks', id); return d && d.status !== 'Selesai'; }); }
function tugasBerikut(pid) {
  var t = urutkan(tugasProyek(pid).filter(function (x) { return x.status !== 'Selesai'; }), function (x) { var m = Store.get('milestones', x.milestoneId); return (m ? ('000' + (Number(m.urutan) || 0)).slice(-3) : '999') + (x.tenggat || '9999'); });
  return t.filter(function (x) { return !tugasTerblokir(x); })[0] || t[0] || null;
}
/* render isi project_meta (teks atau struktur hasil impor) */
function metaHTML(isi) {
  if (isi === null || isi === undefined || isi === '') return nilai('');
  if (typeof isi === 'string') return '<div class="pra">' + esc(isi) + '</div>';
  if (isi.teks !== undefined && Object.keys(isi).length === 1) return '<div class="pra">' + nilai(isi.teks) + '</div>';
  if (Array.isArray(isi)) {
    if (!isi.length) return nilai('');
    if (typeof isi[0] === 'object' && isi[0] !== null) {
      var kol = []; isi.forEach(function (r) { Object.keys(r).forEach(function (k) { if (kol.indexOf(k) < 0) kol.push(k); }); });
      return tabelHTML(kol.map(function (k) { return { l: k, h: function (r) { var v = r[k]; return typeof v === 'object' && v !== null ? esc(JSON.stringify(v)) : esc(v); } }; }), isi, { per: 100 });
    }
    return '<ul>' + isi.map(function (x) { return '<li>' + esc(typeof x === 'object' ? JSON.stringify(x) : x) + '</li>'; }).join('') + '</ul>';
  }
  return '<div class="daftar">' + Object.keys(isi).map(function (k) { var v = isi[k]; return '<div class="baris"><div class="teks"><small>' + esc(k) + '</small>' + (typeof v === 'object' && v !== null ? metaHTML(v) : '<div>' + nilai(v) + '</div>') + '</div></div>'; }).join('') + '</div>';
}
function metaTeks(isi) { if (isi && typeof isi === 'object' && isi.teks !== undefined && Object.keys(isi).length === 1) return isi.teks; return isi === null || isi === undefined ? '' : (typeof isi === 'string' ? isi : JSON.stringify(isi, null, 2)); }
function simpanMeta(pid, kunci, teks) {
  var m = meta(pid, kunci), isi = teks; var s = String(teks || '').trim();
  if (/^[\[{]/.test(s)) { try { isi = JSON.parse(s); } catch (e) { isi = { teks: teks }; } } else isi = { teks: teks };
  return simpanEnt('project_meta', { metaId: m ? m.metaId : undefined, projectId: pid, kunci: kunci, isi: isi });
}
function suntingMeta(pid, kunci, judul) {
  var m = meta(pid, kunci);
  formModal({ judul: judul, lebar: true, spes: [{ k: 'teks', l: 'Isi', tipe: 'textarea', baris: 14, penuh: true, bantu: kunci === 'mindmap' ? 'Satu gagasan per baris. Beri indentasi dua spasi untuk cabang.' : 'Teks bebas. Data terstruktur hasil impor tampil sebagai JSON dan tetap bisa disunting.' }], row: { teks: metaTeks(m && m.isi) }, simpan: function (d) { return simpanMeta(pid, kunci, d.teks); } });
}
/* mind map dari teks berindentasi atau struktur bersarang */
function mindmapHTML(isi, akar) {
  function dariTeks(t) {
    var root = { n: akar || 'Pusat', c: [] }, tumpuk = [{ lv: -1, node: root }];
    String(t || '').split('\n').forEach(function (b) { if (!b.trim()) return; var lv = b.match(/^\s*/)[0].replace(/\t/g, '  ').length / 2, node = { n: b.trim().replace(/^[-*•]\s*/, ''), c: [] }; while (tumpuk.length > 1 && tumpuk[tumpuk.length - 1].lv >= lv) tumpuk.pop(); tumpuk[tumpuk.length - 1].node.c.push(node); tumpuk.push({ lv: lv, node: node }); });
    return root;
  }
  function dariObj(o, nama) {
    if (o === null || o === undefined) return { n: nama, c: [] };
    if (typeof o !== 'object') return { n: nama ? nama + ': ' + o : String(o), c: [] };
    if (o.nama || o.label || o.judul || o.text) return { n: o.nama || o.label || o.judul || o.text, c: CC.u.arr(o.anak || o.children || o.cabang).map(function (x) { return dariObj(x); }) };
    return { n: nama || akar || 'Pusat', c: (Array.isArray(o) ? o.map(function (x) { return dariObj(x); }) : Object.keys(o).map(function (k) { return dariObj(o[k], k); })) };
  }
  var root = typeof isi === 'string' ? dariTeks(isi) : (isi && isi.teks !== undefined ? dariTeks(isi.teks) : dariObj(isi));
  function li(n) { return '<li><span>' + esc(n.n) + '</span>' + (n.c.length ? '<ul>' + n.c.map(li).join('') + '</ul>' : '') + '</li>'; }
  return root.c.length ? '<div class="mindmap"><ul>' + li(root) + '</ul></div>' : '<div class="kosong">Mind map masih kosong.</div>';
}
/* salin teks ke papan klip dengan cadangan */
function salin(teks) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(teks).then(function () { toast('Disalin ✓'); }, function () { cadangan(); });
  cadangan();
  function cadangan() { var m = Modal.buka({ judul: 'Salin teks', isi: '<textarea style="width:100%;min-height:220px" readonly>' + esc(teks) + '</textarea><p class="meta">Tekan Ctrl+C (Cmd+C di Mac).</p>' }); var ta = m.el.querySelector('textarea'); ta.focus(); ta.select(); }
}
/* pasang klik untuk paginasi & urut tabel: o = {hst, kunci} */
function pasangTabel(el, hst, kunci) {
  el.querySelectorAll('[data-hal]').forEach(function (b) { b.onclick = function () { hst[kunci + '_hal'] = +b.getAttribute('data-hal'); Router.tampilkan(true); }; });
  el.querySelectorAll('th[data-urut]').forEach(function (th) { th.onclick = function () { var i = +th.getAttribute('data-urut'); if (hst[kunci + '_urut'] === i) hst[kunci + '_turun'] = !hst[kunci + '_turun']; else { hst[kunci + '_urut'] = i; hst[kunci + '_turun'] = false; } Router.tampilkan(true); }; });
}
function urutTabel(baris, kolom, hst, kunci) {
  var i = hst[kunci + '_urut']; if (i === undefined || !kolom[i]) return baris;
  var k = kolom[i]; return urutkan(baris, function (r) { var v = k.nilai ? k.nilai(r) : r[k.k]; return typeof v === 'number' ? v : String(v || '').toLowerCase(); }, hst[kunci + '_turun']);
}
function segmenHTML(nama, opsi, aktif) { return '<div class="segmen" data-segmen="' + nama + '">' + opsi.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<button type="button" data-v="' + esc(v) + '"' + (String(v) === String(aktif) ? ' class="on"' : '') + '>' + esc(l) + '</button>'; }).join('') + '</div>'; }
function pasangSegmen(el, hst) { el.querySelectorAll('[data-segmen]').forEach(function (s) { var n = s.getAttribute('data-segmen'); s.querySelectorAll('button').forEach(function (b) { b.onclick = function () { hst[n] = b.getAttribute('data-v'); Object.keys(hst).forEach(function (k) { if (/_hal$/.test(k)) hst[k] = 0; }); Router.tampilkan(true); }; }); }); }
function saringHTML(nama, opsi, aktif, label) { return '<select class="saring" data-saring="' + nama + '" aria-label="' + esc(label || nama) + '">' + opsi.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<option value="' + esc(v) + '"' + (String(v) === String(aktif || '') ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'; }
function pasangSaring(el, hst) {
  el.querySelectorAll('[data-saring]').forEach(function (s) { s.onchange = function () { hst[s.getAttribute('data-saring')] = s.value; Object.keys(hst).forEach(function (k) { if (/_hal$/.test(k)) hst[k] = 0; }); Router.tampilkan(true); }; });
  el.querySelectorAll('[data-cari-lokal]').forEach(function (i) { i.oninput = debounce(function () { hst[i.getAttribute('data-cari-lokal')] = i.value; Object.keys(hst).forEach(function (k) { if (/_hal$/.test(k)) hst[k] = 0; }); Router.tampilkan(true); var j = document.querySelector('[data-cari-lokal="' + i.getAttribute('data-cari-lokal') + '"]'); if (j) { j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }, 160); });
}
function cocokTeks(q, arr) { q = String(q || '').trim().toLowerCase(); if (!q) return true; return arr.some(function (s) { return String(s || '').toLowerCase().indexOf(q) > -1; }); }
function salam() { var j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
function tglPanjang(iso) { var d = new Date(iso + 'T00:00:00'); return ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getDay()] + ', ' + d.getDate() + ' ' + BULAN_P[d.getMonth()] + ' ' + d.getFullYear(); }
function sisaHari(iso) { if (!iso) return null; return CC.u.hari(hariIni(), String(iso).slice(0, 10)); }
function labelTenggat(iso) { var d = sisaHari(iso); if (d === null) return ''; if (d < 0) return '<span class="pil s-kritis">Lewat ' + (-d) + ' hari</span>'; if (d === 0) return '<span class="pil s-menunggu">Hari ini</span>'; if (d <= 2) return '<span class="pil s-menunggu">' + d + ' hari lagi</span>'; return '<span class="meta">' + tgl(iso) + '</span>'; }
