/* ============================================================================
 * KELINDAN · Today (F-12) dan Inbox (F-13)
 * ==========================================================================*/
/* aktivitas per tanggal: journal, checkpoint, tugas selesai, sesi belajar */
function aktivitasPerHari(saringProyek) {
  var m = {};
  function tambah(t, jenis, teks) { if (!t) return; t = String(t).slice(0, 10); (m[t] = m[t] || []).push({ jenis: jenis, teks: teks }); }
  Store.all('journal').forEach(function (j) { if (!saringProyek || j.projectId === saringProyek) tambah(j.tanggal, j.jenis === 'keputusan' ? 'Keputusan' : 'Log', j.isi); });
  Store.all('checkpoints').forEach(function (c) { if (!saringProyek || c.projectId === saringProyek) tambah(c.tanggal, 'Checkpoint', c.posisi); });
  Store.all('tasks').forEach(function (t) { if (t.selesaiPada && (!saringProyek || t.projectId === saringProyek)) tambah(t.selesaiPada, 'Tugas selesai', t.nama); });
  if (!saringProyek) Store.all('learning').forEach(function (l) { var c = Store.get('concepts', l.conceptId); tambah(l.tanggal, 'Belajar', c ? c.namaBaku : l.conceptId); });
  return m;
}
function perluPerhatian() {
  var out = [], kini = hariIni();
  Store.all('projects').forEach(function (p) {
    if (CC.u.bool(p.arsip)) return; var s = Store.status(p);
    if (s.status === 'Kritis') out.push({ b: 3, i: 'awas', p: 'p4', t: p.nama, s: 'Kritis: tidak aktif ' + s.hari + ' hari, tenggat ' + tgl(p.tenggat), h: '#/proyek/' + p.projectId });
    else if (s.status === 'Dingin') out.push({ b: 2, i: 'salju', p: 'p3', t: p.nama, s: 'Dingin: aktivitas terakhir ' + s.hari + ' hari lalu', h: '#/proyek/' + p.projectId });
    else if (s.status === 'Menunggu') out.push({ b: 1, i: 'jam', p: 'p2', t: p.nama, s: 'Menunggu pihak lain', h: '#/proyek/' + p.projectId + '/tugas' });
  });
  Store.all('tasks').forEach(function (t) { if (t.status !== 'Selesai' && t.tenggat && t.tenggat < kini) out.push({ b: 2, i: 'bendera', p: 'p4', t: t.nama, s: 'Tugas lewat tenggat ' + tgl(t.tenggat) + ' · ' + namaProyek(t.projectId), h: '#/proyek/' + t.projectId + '/tugas' }); });
  if (Sesi.principal()) {
    var sub = Store.all('submissions').filter(function (s) { return s.status === 'Diajukan'; }).length;
    if (sub) out.push({ b: 2, i: 'kirim', p: 'p1', t: sub + ' submission menunggu review', s: 'Team Workspace', h: '#/tim' });
    var tv = Store.all('project_papers').filter(function (l) { if (!CC.u.bool(l.inSota)) return false; var p = Store.get('papers', l.paperId); return p && p.verification !== 'terverifikasi'; }).length;
    if (tv) out.push({ b: 1, i: 'library', p: 'p3', t: tv + ' paper SOTA belum terverifikasi', s: 'Research Library', h: '#/pustaka' });
  }
  var inb = Store.all('inbox').filter(function (i) { return i.status === 'baru'; }).length;
  if (inb) out.push({ b: 0, i: 'inbox', p: 'p2', t: inb + ' item Inbox belum diklasifikasi', s: 'Inbox', h: '#/inbox' });
  return urutkan(out, function (x) { return x.b; }, true);
}

/* Halaman.today pindah ke hal-planner.js (v1.11.0 Today & Planner). */

/* ------------------------------------------------ Inbox */
var JENIS_INBOX = { paper: ['library', 'p3'], tautan: ['tautan', 'p3'], tugas: ['cek', 'p2'], ide: ['lampu', 'p1'], catatan: ['doc', 'p1'] };
Halaman.inbox = {
  judul: 'Inbox',
  render: function (ctx) {
    var hst = ctx.hst, f = hst.status || 'baru', mode = hst.mode === 'jadwal' ? 'jadwal' : 'tangkap';
    var atas = tabPlanHTML('inbox') + '<div class="judul-bag">' + segmenHTML('mode', [{ v: 'tangkap', l: 'Tangkap cepat' }, { v: 'jadwal', l: 'Tempel jadwal' }], mode) + '</div>';
    if (mode === 'jadwal') return atas + tempelJadwalHTML(hst);
    var semua = Store.all('inbox'), item = urutkan(semua.filter(function (i) { return (i.status || 'baru') === f; }), function (i) { return i.dibuat || ''; }, true);
    var hitung = function (s) { return semua.filter(function (i) { return (i.status || 'baru') === s; }).length; };
    var h = atas + '<div class="kartu"><form id="fTangkap" class="baris" style="gap:10px;align-items:flex-start"><span class="petak p1">' + ikon('inbox') + '</span><div style="flex:1;min-width:0"><textarea name="isi" rows="2" placeholder="Tulis ide, tempel DOI atau tautan, atau catat tugas… (Ctrl+Enter untuk simpan)" style="width:100%;border:1px solid var(--garis-2);border-radius:12px;padding:10px 12px;font:inherit;resize:vertical"></textarea><small class="meta">Jenis ditebak otomatis. Klasifikasikan nanti ke tugas, journal, paper, konsep, atau dokumen.</small></div><button class="btn utama" type="submit">Simpan</button></form></div>';
    h += '<div class="judul-bag" style="margin-top:20px">' + segmenHTML('status', [{ v: 'baru', l: 'Baru (' + hitung('baru') + ')' }, { v: 'diklasifikasi', l: 'Diklasifikasi (' + hitung('diklasifikasi') + ')' }, { v: 'diarsipkan', l: 'Diarsipkan (' + hitung('diarsipkan') + ')' }], f) + '</div>';
    h += '<div class="kartu">' + (item.length ? '<div class="daftar">' + item.map(function (i) {
      var ij = JENIS_INBOX[i.jenis] || JENIS_INBOX.catatan, tj = String(i.tujuan || '').split(':');
      var link = tj[0] === 'tasks' ? (function () { var t = Store.get('tasks', tj[1]); return t ? '#/proyek/' + t.projectId + '/tugas' : ''; })() : tj[0] === 'papers' ? '#/pustaka/' + tj[1] : tj[0] === 'concepts' ? '#/pengetahuan/' + tj[1] : tj[0] === 'events' ? '#/kegiatan/' + tj[1] : tj[0] === 'journal' ? (function () { var j = Store.get('journal', tj[1]); return j ? '#/proyek/' + j.projectId + '/journal' : ''; })() : '';
      return '<div class="baris" style="align-items:flex-start"><span class="petak kecil ' + ij[1] + '">' + ikon(ij[0], 'k') + '</span><div class="teks"><div style="white-space:pre-wrap;word-break:break-word">' + esc(i.isi) + '</div><small>' + pil(i.jenis || 'catatan') + ' ' + esc(tgl(String(i.dibuat || '').slice(0, 10))) + (i.status === 'diklasifikasi' ? ' · dipindahkan ke ' + (link ? '<a href="' + link + '">' + esc(CC.SKEMA[tj[0]] ? CC.SKEMA[tj[0]].label : tj[0]) + '</a>' : esc(i.tujuan)) : '') + '</small></div>' +
        (f === 'baru' ? '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + (Sesi.principal() ? '<button class="btn kecil utama" data-klas="' + i.itemId + '">Klasifikasi</button><button class="btn kecil" data-jadi-keg="' + i.itemId + '" title="Simpan sebagai kegiatan di Development & Events">' + ikon('bendera', 'k') + ' Jadikan kegiatan</button>' : '') + '<button class="btn kecil" data-arsip="' + i.itemId + '" title="Arsipkan">' + ikon('arsip', 'k') + '</button></div>' : '') + '</div>';
    }).join('') + '</div>' : '<div class="kosong">' + ikon('inbox') + '<div>' + (f === 'baru' ? 'Inbox kosong. Semua sudah diklasifikasi.' : 'Belum ada item.') + '</div></div>') + '</div>';
    return h;
  },
  pasang: function (ctx) {
    var el = ctx.el, f = el.querySelector('#fTangkap');
    pasangSegmen(el, ctx.hst); pasangKe(el);
    if (!f) return pasangTempelJadwal(el, ctx.hst);
    function kirim(e) { if (e) e.preventDefault(); var isi = f.isi.value.trim(); if (!isi) { f.isi.focus(); return; } var b = f.querySelector('button'); b.classList.add('sibuk'); T('inbox.tangkap', { isi: isi }).then(function () { toast('Masuk Inbox ✓'); }, function (er) { b.classList.remove('sibuk'); toast(er.message, true); }); }
    f.addEventListener('submit', kirim);
    f.isi.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) kirim(e); });
    el.querySelectorAll('[data-arsip]').forEach(function (b) { b.onclick = function () { b.classList.add('sibuk'); T('inbox.klasifikasi', { itemId: b.getAttribute('data-arsip'), arsip: true }).then(function () { toast('Diarsipkan'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); }; });
    el.querySelectorAll('[data-klas]').forEach(function (b) { b.onclick = function () { klasifikasiInbox(Store.get('inbox', b.getAttribute('data-klas'))); }; });
    el.querySelectorAll('[data-jadi-keg]').forEach(function (b) { b.onclick = function () { var it = Store.get('inbox', b.getAttribute('data-jadi-keg')); kegiatanCepat({ judul: String(it.isi || '').split('\n')[0].slice(0, 200) }, it); }; });
  }
};
/* klasifikasi: pilih tujuan → formulir entitas terisi dari isi inbox → 1 panggilan memindahkan item */
function klasifikasiInbox(it) {
  var tujuan = { paper: 'papers', tugas: 'tasks', ide: 'journal', catatan: 'journal', tautan: 'documents' }[it.jenis] || 'journal';
  var m = Modal.buka({ judul: 'Klasifikasi item Inbox', lebar: true, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>Pindahkan</button>',
    isi: '<div class="catatan" style="white-space:pre-wrap">' + esc(it.isi) + '</div><div class="judul-bag" style="margin-top:14px"><b>Jadikan</b>' + segmenHTML('tujuan', [{ v: 'tasks', l: 'Tugas' }, { v: 'journal', l: 'Journal' }, { v: 'papers', l: 'Paper' }, { v: 'concepts', l: 'Konsep' }, { v: 'documents', l: 'Dokumen' }], tujuan) + '</div><div data-form></div>' });
  var wadah = m.el.querySelector('[data-form]'), spes;
  var doi = (it.isi.match(/\b(10\.\d{4,9}\/[^\s"<>]+)/) || [])[1] || '', url = (it.isi.match(/https?:\/\/\S+/) || [])[0] || '';
  function gambar() {
    var pidAwal = (Store.all('projects').filter(function (p) { return !CC.u.bool(p.arsip); })[0] || {}).projectId || '';
    var row = { tasks: { nama: it.isi.slice(0, 140), projectId: pidAwal, status: 'Belum' }, journal: { isi: it.isi, projectId: pidAwal, jenis: 'log', tanggal: hariIni() }, papers: { doi: doi, url: url, title: doi || url ? '' : it.isi.slice(0, 200), verification: 'belum' }, concepts: { namaBaku: it.isi.slice(0, 80) }, documents: { judul: it.isi.slice(0, 120), tautan: url } }[tujuan];
    spes = SPES[tujuan](row);
    if (tujuan === 'journal' || tujuan === 'papers') spes = [{ k: 'projectId', l: tujuan === 'papers' ? 'Tautkan ke proyek' : 'Proyek', tipe: 'select', opsi: opsiProyek(tujuan === 'papers'), wajib: tujuan === 'journal' }].concat(spes);
    if (tujuan === 'papers') spes = spes.filter(function (f) { return ['projectId', 'doi', 'year', 'title', 'authors', 'venue', 'citation', 'url', 'summary', 'verification', 'verifiedAt', 'verifiedSource'].indexOf(f.k) > -1; });
    if (tujuan === 'tasks') spes = spes.filter(function (f) { return f.k !== 'dependsOn'; });
    wadah.innerHTML = formHTML(spes, row);
  }
  gambar();
  m.el.querySelectorAll('[data-segmen] button').forEach(function (b) { b.onclick = function () { tujuan = b.getAttribute('data-v'); m.el.querySelectorAll('[data-segmen] button').forEach(function (x) { x.classList.toggle('on', x === b); }); gambar(); }; });
  var tombol = m.el.querySelector('[data-simpan]');
  tombol.onclick = function () {
    var form = wadah.querySelector('form'), d = bacaForm(form, spes), wajib = {};
    spes.forEach(function (f) { if (f.wajib && !String(d[f.k] || '').trim()) wajib[f.k] = 'Wajib diisi.'; });
    if (tandaiGalat(form, wajib)) return;
    var target = { t: tujuan, row: d };
    if (tujuan === 'papers') { target.projectId = d.projectId; delete d.projectId; }
    tombol.classList.add('sibuk');
    T('inbox.klasifikasi', { itemId: it.itemId, target: target }).then(function () { m.tutup(); toast('Dipindahkan ✓'); }, function (er) { tombol.classList.remove('sibuk'); tandaiGalat(form, er.fields); toast(er.message, true); });
  };
}
