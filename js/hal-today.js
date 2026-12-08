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

Halaman.today = {
  judul: 'Today',
  render: function (ctx) {
    var me = Sesi.me, kini = hariIni(), pr = Sesi.principal();
    var proyekAktif = urutkan(Store.all('projects').filter(function (p) { return !CC.u.bool(p.arsip); }), function (p) { return Store.status(p).tAkhir || ''; }, true);
    /* 7 hari terakhir */
    var akt = aktivitasPerHari(), minggu = [];
    for (var i = 6; i >= 0; i--) { var d = tambahHari(kini, -i), n = (akt[d] || []).length; minggu.push({ l: HARI[new Date(d + 'T00:00:00').getDay()], v: n, sorot: i === 0, tip: tgl(d) + ': ' + n + ' aktivitas' }); }
    var totMinggu = minggu.reduce(function (a, b) { return a + b.v; }, 0);
    /* agenda hari ini */
    var agenda = [];
    Store.all('tasks').forEach(function (t) { if (t.status !== 'Selesai' && t.tenggat && t.tenggat <= kini && (pr || t.assigneeId === me.personId)) agenda.push({ i: 'cek', p: t.tenggat < kini ? 'p4' : 'p2', t: t.nama, s: namaProyek(t.projectId) + (t.tenggat < kini ? ' · lewat ' + tgl(t.tenggat) : ' · tenggat hari ini'), h: '#/proyek/' + t.projectId + '/tugas', task: t }); });
    Store.all('milestones').forEach(function (m) { if (m.target === kini) agenda.push({ i: 'bendera', p: 'p1', t: m.nama, s: 'Target milestone · ' + namaProyek(m.projectId), h: '#/proyek/' + m.projectId + '/tugas' }); });
    Store.all('offerings').forEach(function (o) { CC.u.arr(o.pertemuan).forEach(function (pt, ix) { if (pt && pt.tanggal === kini) { var c = Store.get('courses', o.courseId); agenda.push({ i: 'teach', p: 'p3', t: 'Pertemuan ' + (pt.ke || ix + 1) + ': ' + (pt.topik || CC.KOSONG), s: (c ? c.nama : '') + ' ' + (o.kelas || ''), h: '#/ajar/' + o.offeringId }); } }); });
    /* checkpoint terbaru */
    var ckp = urutkan(Store.all('checkpoints'), function (c) { return (c.tanggal || '') + (c.dibuat || ''); }, true)[0];
    var pCkp = ckp && Store.get('projects', ckp.projectId);
    /* kalender: tenggat tugas & milestone bulan ini */
    var dt = new Date(), tandai = {};
    Store.all('tasks').forEach(function (t) { if (t.tenggat && t.status !== 'Selesai') (tandai[t.tenggat] = tandai[t.tenggat] || []).push(t.nama); });
    Store.all('milestones').forEach(function (m) { if (m.target) (tandai[m.target] = tandai[m.target] || []).push('Milestone: ' + m.nama); });
    /* tugas asisten */
    var tugasAs = Store.all('tasks').filter(function (t) { var o = Store.get('people', t.assigneeId); return o && o.peran !== 'principal' && t.status !== 'Selesai'; });
    var perhatian = perluPerhatian();

    var h = '<div class="g-today"><div class="kol">';
    h += '<div><p class="meta" style="margin:0">' + esc(tglPanjang(kini)) + '</p><h2 style="font-size:26px;font-weight:600;margin:4px 0 0">' + salam() + ', ' + esc(me.nama) + '</h2></div>';
    /* kartu ringkas */
    var aktif = proyekAktif.filter(function (p) { return Store.status(p).status === 'Aktif'; }).length;
    var tBuka = Store.all('tasks').filter(function (t) { return t.status !== 'Selesai' && (pr || t.assigneeId === me.personId); }).length;
    h += '<div class="g4">' + [['Proyek aktif', aktif + '/' + proyekAktif.length, 'folder', 'p1', '#/proyek'], ['Tugas terbuka', tBuka, 'cek', 'p2', pr ? '#/proyek' : '#/tim'], ['Aktivitas 7 hari', totMinggu, 'grafik', 'p3', '#/laporan'], ['Inbox baru', Store.all('inbox').filter(function (x) { return x.status === 'baru'; }).length, 'inbox', 'p4', '#/inbox']].map(function (k) {
      return '<a class="kartu klik rapat stat" href="' + k[4] + '" style="text-decoration:none;color:inherit"><div><div class="lbl">' + k[0] + '</div><div class="angka">' + k[1] + '</div></div><span class="petak ' + k[3] + '">' + ikon(k[2]) + '</span></a>';
    }).join('') + '</div>';
    /* perlu perhatian */
    h += '<div class="kartu"><div class="judul-bag"><h2>Perlu perhatian</h2><span class="isi-kanan meta">' + perhatian.length + ' butir</span></div>' +
      (perhatian.length ? '<div class="daftar">' + perhatian.slice(0, 6).map(function (x) { return '<a class="baris klik" href="' + x.h + '" style="text-decoration:none;color:inherit"><span class="petak kecil ' + x.p + '">' + ikon(x.i, 'k') + '</span><div class="teks"><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div>' + ikon('kanan', 'k') + '</a>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('centang') + '<div>Tidak ada yang mendesak. Semua proyek dalam kondisi baik.</div></div>') + '</div>';
    /* aktivitas mingguan + agenda */
    h += '<div class="g2"><div class="kartu"><div class="judul-bag"><h2>Aktivitas mingguan</h2><span class="isi-kanan meta">' + totMinggu + ' aktivitas</span></div>' + Grafik.batang(minggu, { h: 210, label: 'Aktivitas 7 hari terakhir' }) + '</div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Agenda hari ini</h2></div>' + (agenda.length ? '<div class="daftar">' + agenda.slice(0, 7).map(function (a) { return '<div class="baris klik" data-h="' + a.h + '"><span class="petak kecil ' + a.p + '">' + ikon(a.i, 'k') + '</span><div class="teks"><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></div>' + (a.task ? pilihStatusHTML(a.task) : '') + '</div>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('today') + '<div>Tidak ada tenggat atau pertemuan hari ini.</div></div>') + '</div></div>';
    /* proyek aktif */
    h += '<div class="kartu"><div class="judul-bag"><h2>Proyek berjalan</h2><a class="isi-kanan tautan-kecil" href="#/proyek">Lihat semua</a></div>' + (proyekAktif.length ? '<div class="daftar">' + proyekAktif.slice(0, 6).map(function (p) {
      var s = Store.status(p), ij = IKON_JENIS[p.jenis] || ['folder', 'p3'], nx = tugasBerikut(p.projectId);
      return '<a class="baris klik" href="#/proyek/' + p.projectId + '" style="text-decoration:none;color:inherit"><span class="petak ' + ij[1] + '">' + ikon(ij[0]) + '</span><div class="teks"><b>' + esc(p.nama) + '</b><small>' + (nx ? 'Berikutnya: ' + esc(nx.nama) : 'Belum ada tugas terbuka') + '</small></div>' + pil(s.status) + Grafik.cincin(persenSelesai(p.projectId), 46) + '</a>';
    }).join('') + '</div>' : '<div class="kosong">' + ikon('folder') + '<div>Belum ada proyek.</div>' + (pr ? '<button class="btn utama" data-proyek-baru>' + ikon('plus', 'k') + ' Proyek baru</button>' : '') + '</div>') + '</div>';
    h += '</div><div class="kol kanan">';
    /* lanjutkan dari checkpoint */
    h += '<div class="kartu-gelap"><div class="hiasan"><i></i><i></i><i></i></div><p class="meta" style="margin:0 0 6px">Lanjutkan dari checkpoint</p>' +
      (ckp ? '<h3>' + esc(pCkp ? pCkp.nama : ckp.projectId) + '</h3><p class="meta">' + tgl(ckp.tanggal) + '</p><div style="margin:14px 0;font-size:14px;line-height:1.55"><b>Posisi:</b> ' + nilai(ckp.posisi) + '<br><b>Lanjutkan:</b> ' + nilai(ckp.lanjutkan) + '</div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn utama" href="#/proyek/' + ckp.projectId + '/brief">Buka Re-entry Brief</a>' + (pr ? '<button class="btn" data-ckp="' + ckp.projectId + '">Checkpoint baru</button>' : '') + '</div>'
        : '<h3>Belum ada checkpoint</h3><p class="meta">Simpan checkpoint saat berhenti bekerja agar mudah kembali.</p>') + '</div>';
    /* kalender */
    h += '<div class="kartu"><div class="judul-bag"><h2>' + BULAN_P[dt.getMonth()] + ' ' + dt.getFullYear() + '</h2></div>' + kalenderHTML(dt.getFullYear(), dt.getMonth(), tandai, kini) + '</div>';
    /* tugas asisten / tugas saya */
    var daftarT = pr ? tugasAs : Store.all('tasks').filter(function (t) { return t.assigneeId === me.personId && t.status !== 'Selesai'; });
    h += '<div class="kartu"><div class="judul-bag"><h2>' + (pr ? 'Tugas asisten' : 'Tugas saya') + '</h2><a class="isi-kanan tautan-kecil" href="#/tim">Team Workspace</a></div>' + (daftarT.length ? '<div class="daftar">' + urutkan(daftarT, function (t) { return t.tenggat || '9999'; }).slice(0, 6).map(function (t) {
      return '<div class="baris"><span class="avatar" style="width:34px;height:34px;font-size:12px">' + esc(inisial(namaOrang(t.assigneeId))) + '</span><div class="teks"><b>' + esc(t.nama) + '</b><small>' + esc(namaOrang(t.assigneeId)) + ' · ' + esc(namaProyek(t.projectId)) + '</small></div>' + pil(t.status) + '</div>';
    }).join('') + '</div>' : '<div class="kosong">Tidak ada tugas terbuka.</div>') + '</div>';
    h += '</div></div>';
    return h;
  },
  pasang: function (ctx) {
    var el = ctx.el;
    pasangStatusTugas(el);
    el.querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () { location.hash = b.getAttribute('data-h'); }; });
    el.querySelectorAll('[data-ckp]').forEach(function (b) { b.onclick = function () { editEnt('checkpoints', { projectId: b.getAttribute('data-ckp') }, { judul: 'Checkpoint baru', tetap: { projectId: b.getAttribute('data-ckp') } }); }; });
    el.querySelectorAll('[data-proyek-baru]').forEach(function (b) { b.onclick = function () { editEnt('projects', { jenis: 'riset' }, { selesai: function (h) { var id = h && h.ubah && h.ubah.projects && h.ubah.projects[0].projectId; if (id) location.hash = '#/proyek/' + id; } }); }; });
    el.querySelectorAll('.kal [data-tgl]').forEach(function (d) { d.style.cursor = 'pointer'; d.onclick = function () { Modal.buka({ judul: tgl(d.getAttribute('data-tgl')), isi: '<ul>' + d.getAttribute('data-tip').split(' · ').map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' }); }; });
  }
};

/* ------------------------------------------------ Inbox */
var JENIS_INBOX = { paper: ['library', 'p3'], tautan: ['tautan', 'p3'], tugas: ['cek', 'p2'], ide: ['lampu', 'p1'], catatan: ['doc', 'p1'] };
Halaman.inbox = {
  judul: 'Inbox',
  render: function (ctx) {
    var hst = ctx.hst, f = hst.status || 'baru';
    var semua = Store.all('inbox'), item = urutkan(semua.filter(function (i) { return (i.status || 'baru') === f; }), function (i) { return i.dibuat || ''; }, true);
    var hitung = function (s) { return semua.filter(function (i) { return (i.status || 'baru') === s; }).length; };
    var h = '<div class="kartu"><form id="fTangkap" class="baris" style="gap:10px;align-items:flex-start"><span class="petak p1">' + ikon('inbox') + '</span><div style="flex:1;min-width:0"><textarea name="isi" rows="2" placeholder="Tulis ide, tempel DOI atau tautan, atau catat tugas… (Ctrl+Enter untuk simpan)" style="width:100%;border:1px solid var(--garis-2);border-radius:12px;padding:10px 12px;font:inherit;resize:vertical"></textarea><small class="meta">Jenis ditebak otomatis. Klasifikasikan nanti ke tugas, journal, paper, konsep, atau dokumen.</small></div><button class="btn utama" type="submit">Simpan</button></form></div>';
    h += '<div class="judul-bag" style="margin-top:20px">' + segmenHTML('status', [{ v: 'baru', l: 'Baru (' + hitung('baru') + ')' }, { v: 'diklasifikasi', l: 'Diklasifikasi (' + hitung('diklasifikasi') + ')' }, { v: 'diarsipkan', l: 'Diarsipkan (' + hitung('diarsipkan') + ')' }], f) + '</div>';
    h += '<div class="kartu">' + (item.length ? '<div class="daftar">' + item.map(function (i) {
      var ij = JENIS_INBOX[i.jenis] || JENIS_INBOX.catatan, tj = String(i.tujuan || '').split(':');
      var link = tj[0] === 'tasks' ? (function () { var t = Store.get('tasks', tj[1]); return t ? '#/proyek/' + t.projectId + '/tugas' : ''; })() : tj[0] === 'papers' ? '#/pustaka/' + tj[1] : tj[0] === 'concepts' ? '#/pengetahuan/' + tj[1] : tj[0] === 'journal' ? (function () { var j = Store.get('journal', tj[1]); return j ? '#/proyek/' + j.projectId + '/journal' : ''; })() : '';
      return '<div class="baris" style="align-items:flex-start"><span class="petak kecil ' + ij[1] + '">' + ikon(ij[0], 'k') + '</span><div class="teks"><div style="white-space:pre-wrap;word-break:break-word">' + esc(i.isi) + '</div><small>' + pil(i.jenis || 'catatan') + ' ' + esc(tgl(String(i.dibuat || '').slice(0, 10))) + (i.status === 'diklasifikasi' ? ' · dipindahkan ke ' + (link ? '<a href="' + link + '">' + esc(CC.SKEMA[tj[0]] ? CC.SKEMA[tj[0]].label : tj[0]) + '</a>' : esc(i.tujuan)) : '') + '</small></div>' +
        (f === 'baru' ? '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + (Sesi.principal() ? '<button class="btn kecil utama" data-klas="' + i.itemId + '">Klasifikasi</button>' : '') + '<button class="btn kecil" data-arsip="' + i.itemId + '" title="Arsipkan">' + ikon('arsip', 'k') + '</button></div>' : '') + '</div>';
    }).join('') + '</div>' : '<div class="kosong">' + ikon('inbox') + '<div>' + (f === 'baru' ? 'Inbox kosong. Semua sudah diklasifikasi.' : 'Belum ada item.') + '</div></div>') + '</div>';
    return h;
  },
  pasang: function (ctx) {
    var el = ctx.el, f = el.querySelector('#fTangkap');
    pasangSegmen(el, ctx.hst);
    function kirim(e) { if (e) e.preventDefault(); var isi = f.isi.value.trim(); if (!isi) { f.isi.focus(); return; } var b = f.querySelector('button'); b.classList.add('sibuk'); T('inbox.tangkap', { isi: isi }).then(function () { toast('Masuk Inbox ✓'); }, function (er) { b.classList.remove('sibuk'); toast(er.message, true); }); }
    f.addEventListener('submit', kirim);
    f.isi.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) kirim(e); });
    el.querySelectorAll('[data-arsip]').forEach(function (b) { b.onclick = function () { b.classList.add('sibuk'); T('inbox.klasifikasi', { itemId: b.getAttribute('data-arsip'), arsip: true }).then(function () { toast('Diarsipkan'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); }; });
    el.querySelectorAll('[data-klas]').forEach(function (b) { b.onclick = function () { klasifikasiInbox(Store.get('inbox', b.getAttribute('data-klas'))); }; });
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
