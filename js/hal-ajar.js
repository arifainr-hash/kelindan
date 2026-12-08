/* ============================================================================
 * KELINDAN · Teaching Ops (F-17) dan Team Workspace (F-18)
 * ==========================================================================*/
function capaian(v) {   // terima [{kode, deskripsi, induk}] atau ["KODE: teks"]
  return CC.u.arr(v).map(function (x) { if (x && typeof x === 'object') return { kode: x.kode || x.id || '', deskripsi: x.deskripsi || x.teks || x.isi || '', induk: x.induk || x.cpl || x.cpmk || '' }; var m = String(x).match(/^\s*([^:|]+?)\s*[:|]\s*(.*)$/); return m ? { kode: m[1], deskripsi: m[2], induk: '' } : { kode: '', deskripsi: String(x), induk: '' }; });
}
function capaianKeTeks(v) { return capaian(v).map(function (c) { return [c.kode, c.deskripsi, c.induk].join(' | ').replace(/( \| )+$/, ''); }).join('\n'); }
function teksKeCapaian(t) { return String(t || '').split('\n').map(function (b) { return b.trim(); }).filter(String).map(function (b) { var p = b.split('|').map(function (x) { return x.trim(); }); return { kode: p[0] || '', deskripsi: p[1] || '', induk: p[2] || '' }; }); }
function cpmkHTML(c) {
  var cpl = capaian(c.cpl), cpmk = capaian(c.cpmk), sub = capaian(c.subCpmk);
  if (!cpl.length && !cpmk.length && !sub.length) return '<p class="meta">CPL, CPMK, dan Sub-CPMK belum diisi.</p>';
  function tbl(judul, a, lblInduk) { return a.length ? '<h4 style="margin:12px 0 6px">' + judul + '</h4>' + tabelHTML([{ l: 'Kode', k: 'kode', pendek: true }, { l: 'Deskripsi', h: function (r) { return '<span style="white-space:normal">' + nilai(r.deskripsi) + '</span>'; } }].concat(lblInduk ? [{ l: lblInduk, k: 'induk', pendek: true }] : []), a, { per: 100 }) : ''; }
  return tbl('CPL', cpl) + tbl('CPMK', cpmk, 'Mendukung CPL') + tbl('Sub-CPMK', sub, 'Mendukung CPMK');
}

Halaman.ajar = {
  judul: 'Teaching Ops',
  render: function (ctx) {
    if (ctx.arg[0]) return detailOffering(ctx);
    var pr = Sesi.principal(), cs = urutkan(Store.all('courses'), function (c) { return c.kode; }), tab = ctx.hst.tab || 'offering';
    var h = '<div class="judul-bag">' + segmenHTML('tab', [{ v: 'offering', l: 'Offering' }, { v: 'mk', l: 'Mata kuliah & CPL' }, { v: 'repo', l: 'Teaching Repository' }], tab) + '<div class="isi-kanan">' + (pr ? '<button class="btn" data-mk-baru>' + ikon('buku', 'k') + ' Mata kuliah</button><button class="btn utama" data-of-baru' + (cs.length ? '' : ' disabled title="Tambah mata kuliah dulu"') + '>' + ikon('plus', 'k') + ' Offering</button>' : '') + '</div></div>';
    if (tab === 'offering') {
      var of = urutkan(Store.all('offerings'), function (o) { return o.semester + (o.kelas || ''); }, true);
      h += of.length ? '<div class="g3">' + of.map(function (o) {
        var c = Store.get('courses', o.courseId) || {}, pt = CC.u.arr(o.pertemuan), sel = pt.filter(function (x) { return x && x.status === 'Terlaksana'; }).length, nx = pt.filter(function (x) { return x && x.status !== 'Terlaksana'; })[0];
        return '<a class="kartu klik" href="#/ajar/' + o.offeringId + '" style="text-decoration:none;color:inherit;display:grid;gap:10px"><div class="baris"><span class="petak p1">' + ikon('teach') + '</span><div class="teks"><b>' + esc(c.nama || o.courseId) + '</b><small>' + esc([c.kode, o.kelas, o.semester].filter(String).join(' · ')) + '</small></div>' + Grafik.cincin(persen(sel, pt.length), 46) + '</div><small class="meta">' + sel + '/' + pt.length + ' pertemuan terlaksana' + (nx ? ' · berikutnya P' + (nx.ke || '') + (nx.tanggal ? ' ' + tgl(nx.tanggal) : '') : '') + '</small></a>';
      }).join('') + '</div>' : '<div class="kartu"><div class="kosong">' + ikon('teach') + '<div>Belum ada offering' + (pr ? '. Tambahkan mata kuliah, lalu buat offering per semester dan kelas.' : ' yang ditugaskan kepada Anda.') + '</div></div></div>';
    } else if (tab === 'mk') {
      h += cs.length ? cs.map(function (c) { return '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><h2>' + esc(c.kode) + ' · ' + esc(c.nama) + '</h2><small class="meta">' + esc(c.sks || CC.KOSONG) + ' SKS</small><span class="isi-kanan">' + (pr ? '<button class="btn kecil" data-cpl="' + c.courseId + '">' + ikon('ubah', 'k') + ' CPL/CPMK</button><button class="btn kecil" data-mk="' + c.courseId + '">' + ikon('ubah', 'k') + '</button>' : '') + '</span></div>' + cpmkHTML(c) + '</div>'; }).join('') : '<div class="kartu"><div class="kosong">Belum ada mata kuliah.</div></div>';
    } else {
      var docs = Store.all('documents').filter(function (d) { return d.pemilikJenis === 'offerings' || d.pemilikJenis === 'courses'; });
      h += '<div class="kartu">' + tabelHTML([{ l: 'Dokumen', h: function (d) { return '<b>' + esc(d.judul) + '</b><br><small class="meta">' + esc(d.jenis) + '</small>'; } }, { l: 'Untuk', h: function (d) { if (d.pemilikJenis === 'courses') { var c = Store.get('courses', d.pemilikId); return esc(c ? c.nama : d.pemilikId); } var o = Store.get('offerings', d.pemilikId), c2 = o && Store.get('courses', o.courseId); return esc(c2 ? c2.nama + ' ' + (o.kelas || '') + ' ' + o.semester : d.pemilikId); } }, { l: 'Versi', k: 'versi' }, { l: 'Status', h: function (d) { return d.statusReview ? pil(d.statusReview) : ''; } }, { l: '', h: function (d) { return d.tautan ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(d.tautan) + '">' + ikon('tautan', 'k') + ' Buka</a>' : ''; } }], docs, { per: 50, kosong: 'Belum ada dokumen pengajaran. Tambahkan dari halaman offering.' }) + '</div>';
    }
    return h;
  },
  pasang: function (ctx) {
    if (ctx.arg[0]) return pasangOffering(ctx);
    var el = ctx.el; pasangSegmen(el, ctx.hst);
    var q = function (s) { return el.querySelector(s); };
    if (q('[data-mk-baru]')) q('[data-mk-baru]').onclick = function () { editEnt('courses', {}); };
    if (q('[data-of-baru]')) q('[data-of-baru]').onclick = function () { editEnt('offerings', {}, { selesai: function (h) { var id = h && h.ubah && h.ubah.offerings && h.ubah.offerings[0].offeringId; if (id) location.hash = '#/ajar/' + id; } }); };
    el.querySelectorAll('[data-mk]').forEach(function (b) { b.onclick = function () { editEnt('courses', Store.get('courses', b.getAttribute('data-mk')), { permanen: true }); }; });
    el.querySelectorAll('[data-cpl]').forEach(function (b) { b.onclick = function () { var c = Store.get('courses', b.getAttribute('data-cpl')); formModal({ judul: 'CPL, CPMK, Sub-CPMK · ' + c.kode, lebar: true, atas: '<p class="meta">Satu butir per baris dengan format: KODE | deskripsi | kode induk. Contoh: CPMK-1 | Mampu menghitung EOQ | CPL-3</p>', spes: [{ k: 'cpl', l: 'CPL', tipe: 'textarea', baris: 4, penuh: true }, { k: 'cpmk', l: 'CPMK', tipe: 'textarea', baris: 5, penuh: true }, { k: 'subCpmk', l: 'Sub-CPMK', tipe: 'textarea', baris: 6, penuh: true }], row: { cpl: capaianKeTeks(c.cpl), cpmk: capaianKeTeks(c.cpmk), subCpmk: capaianKeTeks(c.subCpmk) }, simpan: function (d) { return simpanEnt('courses', { courseId: c.courseId, cpl: teksKeCapaian(d.cpl), cpmk: teksKeCapaian(d.cpmk), subCpmk: teksKeCapaian(d.subCpmk) }); } }); }; });
  }
};
function detailOffering(ctx) {
  var o = Store.get('offerings', ctx.arg[0]); if (!o) return '<div class="kartu"><div class="kosong">Offering tidak ditemukan. <a href="#/ajar">Kembali</a></div></div>';
  ctx._o = o; var c = Store.get('courses', o.courseId) || {}, pt = CC.u.arr(o.pertemuan), pr = Sesi.principal(), sub = capaian(c.subCpmk);
  var h = '<a class="tautan-kecil" href="#/ajar">' + ikon('kiri', 'k') + ' Teaching Ops</a><div class="kartu" style="margin-top:10px"><div class="baris" style="flex-wrap:wrap"><span class="petak p1">' + ikon('teach') + '</span><div class="teks"><h2 style="font-size:22px;font-weight:600;margin:0">' + esc(c.nama || o.courseId) + '</h2><small>' + esc([c.kode, o.kelas, o.semester, o.projectId ? 'proyek ' + namaProyek(o.projectId) : ''].filter(String).join(' · ')) + '</small></div>' + (pr ? '<button class="btn" data-ubah-of>' + ikon('ubah', 'k') + ' Ubah</button><button class="btn" data-tambah-pt>' + ikon('plus', 'k') + ' Pertemuan</button>' + (pt.length ? '' : '<button class="btn utama" data-16>Buat 16 pertemuan kosong</button>') : '') + '</div></div>';
  var sel = pt.filter(function (x) { return x && x.status === 'Terlaksana'; }).length;
  h += '<div class="judul-bag" style="margin-top:18px"><h2>Pertemuan</h2><small class="meta">' + sel + '/' + pt.length + ' terlaksana</small><div class="isi-kanan"><div class="batang-kemajuan" style="width:160px"><i style="width:' + persen(sel, pt.length) + '%"></i></div></div></div>';
  h += '<div class="kartu">' + tabelHTML([{ l: 'Ke', h: function (r) { return esc(r.p.ke || r.i + 1); }, pendek: true }, { l: 'Tanggal', h: function (r) { return r.p.tanggal ? tgl(r.p.tanggal) : nilai(''); } }, { l: 'Topik', h: function (r) { return '<span style="white-space:normal">' + nilai(r.p.topik) + '</span>'; } }, { l: 'Sub-CPMK', h: function (r) { return esc(r.p.subCpmk || ''); } }, { l: 'Status', h: function (r) { return pil(r.p.status === 'Terlaksana' ? 'selesai' : 'belum', r.p.status || 'Belum'); } }, { l: 'Catatan', h: function (r) { return '<span style="white-space:normal">' + esc(r.p.catatan || '') + '</span>'; } }],
    pt.map(function (p, i) { return { p: p || {}, i: i }; }), { per: 100, klik: function (r) { return r.i; }, kosong: 'Belum ada pertemuan.' }) + '</div>';
  h += obeHTML(ctx, o);
  h += '<div style="margin-top:18px">' + dokumenHTML('offerings', o.offeringId) + '</div>';
  if (sub.length) h += '<div class="kartu" style="margin-top:18px"><div class="judul-bag"><h2>Capaian mata kuliah</h2></div>' + cpmkHTML(c) + '</div>';
  return h;
}
function pasangOffering(ctx) {
  var el = ctx.el, o = ctx._o; if (!o) return; var pr = Sesi.principal(), c = Store.get('courses', o.courseId) || {};
  var q = function (s) { return el.querySelector(s); };
  pasangDokumen(el, 'offerings', o.offeringId);
  pasangObe(el, ctx, o);
  if (q('[data-ubah-of]')) q('[data-ubah-of]').onclick = function () { editEnt('offerings', o, { permanen: true, selesai: function () { if (!Store.get('offerings', o.offeringId)) location.hash = '#/ajar'; } }); };
  if (q('[data-16]')) q('[data-16]').onclick = function () { var a = []; for (var i = 1; i <= 16; i++) a.push({ ke: i, tanggal: '', topik: '', subCpmk: '', status: 'Belum', catatan: '' }); simpanEnt('offerings', { offeringId: o.offeringId, pertemuan: a }).then(function () { toast('16 pertemuan dibuat. Isi topik dan tanggalnya.'); }); };
  function spesPt() { return pr ? [{ k: 'ke', l: 'Pertemuan ke', tipe: 'number' }, { k: 'tanggal', l: 'Tanggal', tipe: 'date' }, { k: 'topik', l: 'Topik', penuh: true }, { k: 'subCpmk', l: 'Sub-CPMK', tipe: 'select', opsi: [''].concat(capaian(c.subCpmk).map(function (s) { return s.kode; }).filter(String)) }, { k: 'status', l: 'Status', tipe: 'select', opsi: ['Belum', 'Terlaksana', 'Diganti'] }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 3 }] : [{ k: 'status', l: 'Status', tipe: 'select', opsi: ['Belum', 'Terlaksana', 'Diganti'] }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 3 }]; }
  if (q('[data-tambah-pt]')) q('[data-tambah-pt]').onclick = function () { var pt = CC.u.arr(o.pertemuan); formModal({ judul: 'Tambah pertemuan', spes: spesPt(), row: { ke: pt.length + 1, status: 'Belum' }, simpan: function (d) { return simpanEnt('offerings', { offeringId: o.offeringId, pertemuan: pt.concat([d]) }); } }); };
  el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () {
    var i = +r.getAttribute('data-id'), pt = CC.u.arr(o.pertemuan), x = pt[i] || {};
    formModal({ judul: 'Pertemuan ' + (x.ke || i + 1), spes: spesPt(), row: x, atas: pr ? '' : '<p class="meta"><b>' + esc(x.topik || CC.KOSONG) + '</b>' + (x.tanggal ? ' · ' + tgl(x.tanggal) : '') + '</p>',
      hapus: pr ? function () { return simpanEnt('offerings', { offeringId: o.offeringId, pertemuan: pt.filter(function (_, j) { return j !== i; }) }); } : null,
      simpan: function (d) { return T('offering.pertemuan', { offeringId: o.offeringId, indeks: i, patch: d }); } });
  }; });
}

/* ------------------------------------------------ Team Workspace */
Halaman.tim = {
  judul: 'Team Workspace',
  render: function (ctx) { return Sesi.principal() ? timPrincipal(ctx) : timAsisten(ctx); },
  pasang: function (ctx) {
    var el = ctx.el; pasangSegmen(el, ctx.hst); pasangStatusTugas(el);
    el.querySelectorAll('[data-orang]').forEach(function (b) { b.onclick = function () { editOrang(Store.get('people', b.getAttribute('data-orang'))); }; });
    var nb = el.querySelector('[data-orang-baru]'); if (nb) nb.onclick = function () { editOrang({ peran: 'asisten', aktif: 'TRUE' }); };
    var tb = el.querySelector('[data-tugas-baru]'); if (tb) tb.onclick = function () { editEnt('tasks', { projectId: (Store.all('projects').filter(function (p) { return p.jenis === 'tim'; })[0] || Store.all('projects')[0] || {}).projectId, status: 'Belum' }); };
    el.querySelectorAll('[data-review]').forEach(function (b) { b.onclick = function () { reviewSubmission(Store.get('submissions', b.getAttribute('data-review'))); }; });
    el.querySelectorAll('[data-ajukan]').forEach(function (b) { b.onclick = function () { var t = Store.get('tasks', b.getAttribute('data-ajukan')); formModal({ judul: 'Kumpulkan hasil: ' + t.nama, spes: [{ k: 'tautan', l: 'Tautan hasil (Drive / dokumen)', penuh: true, ph: 'https://…' }, { k: 'catatan', l: 'Catatan untuk Principal', tipe: 'textarea', baris: 3 }], simpan: function (d) { d.taskId = t.taskId; return T('submission.ajukan', d); }, pesan: 'Terkirim. Principal akan menerima notifikasi.' }); }; });
    el.querySelectorAll('[data-t]').forEach(function (r) { r.onclick = function () { editEnt('tasks', Store.get('tasks', r.getAttribute('data-t')), { permanen: true }); }; });
  }
};
function timPrincipal(ctx) {
  var tab = ctx.hst.tab || 'review', org = Store.all('people'), subs = urutkan(Store.all('submissions'), function (s) { return s.diajukan || ''; }, true), antre = subs.filter(function (s) { return s.status === 'Diajukan'; });
  var h = '<div class="judul-bag">' + segmenHTML('tab', [{ v: 'review', l: 'Review (' + antre.length + ')' }, { v: 'tugas', l: 'Penugasan' }, { v: 'orang', l: 'Anggota & akses' }, { v: 'riwayat', l: 'Riwayat submission' }], tab) + '<div class="isi-kanan"><button class="btn" data-tugas-baru>' + ikon('cek', 'k') + ' Tugaskan</button><button class="btn utama" data-orang-baru>' + ikon('plus', 'k') + ' Anggota</button></div></div>';
  if (tab === 'review') h += '<div class="kartu">' + (antre.length ? '<div class="daftar">' + antre.map(function (s) { var t = Store.get('tasks', s.taskId) || {}; return '<div class="baris"><span class="avatar" style="width:38px;height:38px">' + esc(inisial(namaOrang(s.personId))) + '</span><div class="teks"><b>' + esc(t.nama || s.taskId) + '</b><small>' + esc(namaOrang(s.personId)) + ' · ' + esc(namaProyek(t.projectId)) + ' · ' + tgl(String(s.diajukan).slice(0, 10)) + '</small></div>' + (s.tautan ? '<a class="btn kecil" href="' + esc(s.tautan) + '" target="_blank" rel="noopener">' + ikon('tautan', 'k') + ' Hasil</a>' : '') + '<button class="btn kecil utama" data-review="' + s.submissionId + '">Review</button></div>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('centang') + '<div>Tidak ada submission yang menunggu review.</div></div>') + '</div>';
  else if (tab === 'tugas') {
    var as = org.filter(function (o) { return o.peran !== 'principal' && CC.u.bool(o.aktif); });
    var minggu = rekapMinggu();
    h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Rekap tugas asisten per status</h2></div>' + Grafik.bertumpuk(as.map(function (o) { var n = {}; Store.all('tasks').forEach(function (t) { if (t.assigneeId === o.personId) n[t.status] = (n[t.status] || 0) + 1; }); return { l: o.nama, nilai: n }; }), SERI_STATUS, { label: 'Tugas per asisten' }) + '<small class="meta">' + esc(minggu) + '</small></div>';
    h += as.map(function (o) { var t = urutkan(Store.all('tasks').filter(function (x) { return x.assigneeId === o.personId; }), function (x) { return (x.status === 'Selesai' ? '1' : '0') + (x.tenggat || '9999'); }); return '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><span class="avatar" style="width:34px;height:34px">' + esc(inisial(o.nama)) + '</span><h2>' + esc(o.nama) + '</h2><small class="meta">' + esc(o.kelompok || '') + ' · ' + t.filter(function (x) { return x.status === 'Selesai'; }).length + '/' + t.length + ' selesai</small></div>' + (t.length ? '<div class="daftar">' + t.map(function (x) { return '<div class="baris klik" data-t="' + x.taskId + '"><div class="teks"><b>' + esc(x.nama) + '</b><small>' + esc(namaProyek(x.projectId)) + (x.menungguPihak ? ' · menunggu ' + esc(x.menungguPihak) : '') + '</small></div>' + (x.tenggat && x.status !== 'Selesai' ? labelTenggat(x.tenggat) : '') + pilihStatusHTML(x) + '</div>'; }).join('') + '</div>' : '<p class="meta">Belum ada tugas.</p>') + '</div>'; }).join('') || '<div class="kartu"><div class="kosong">Belum ada asisten aktif.</div></div>';
  } else if (tab === 'orang') h += '<div class="kartu">' + tabelHTML([{ l: 'Nama', h: function (o) { return '<b>' + esc(o.namaLengkap || o.nama) + '</b><br><small class="meta">' + esc(o.username || 'belum punya login') + '</small>'; } }, { l: 'Peran', h: function (o) { return esc(CC.PERAN[o.peran]); } }, { l: 'Kelompok', k: 'kelompok' }, { l: 'Kontak', h: function (o) { return esc([o.email, o.hp].filter(String).join(' · ')) || nilai(''); } }, { l: 'Cakupan', h: function (o) { return CC.u.arr(o.cakupan).map(function (x) { return '<span class="pil garis">' + esc(/^OFR/.test(x) ? x : namaProyek(x)) + '</span>'; }).join(' '); } }, { l: 'Status', h: function (o) { return pil(CC.u.bool(o.aktif) ? 'aktif' : 'arsip', CC.u.bool(o.aktif) ? 'Aktif' : 'Nonaktif'); } }], org, { per: 50, klik: function (o) { return o.personId; } }).replace(/data-id="/g, 'data-orang="') + '</div>';
  else h += '<div class="kartu">' + tabelHTML([{ l: 'Tugas', h: function (s) { var t = Store.get('tasks', s.taskId); return esc(t ? t.nama : s.taskId); } }, { l: 'Oleh', h: function (s) { return esc(namaOrang(s.personId)); } }, { l: 'Diajukan', h: function (s) { return tgl(String(s.diajukan).slice(0, 10)); } }, { l: 'Status', h: function (s) { return pil(s.status); } }, { l: 'Umpan balik', h: function (s) { return '<span style="white-space:normal">' + esc(s.umpanBalik) + '</span>'; } }], subs, { per: 50 }) + '</div>';
  return h;
}
var SERI_STATUS = [{ k: 'Selesai', l: 'Selesai', warna: 'var(--aksen)' }, { k: 'Berjalan', l: 'Berjalan', warna: 'var(--ink)' }, { k: 'Menunggu', l: 'Menunggu', warna: '#C9A86A' }, { k: 'Belum', l: 'Belum', warna: 'var(--garis-2)' }];
function rekapMinggu() { var awal = tambahHari(hariIni(), -((new Date().getDay() + 6) % 7)), n = Store.all('tasks').filter(function (t) { return t.selesaiPada && t.selesaiPada >= awal; }).length; return n + ' tugas selesai sejak Senin, ' + tgl(awal) + '.'; }
function timAsisten() {
  var me = Sesi.me, t = urutkan(Store.all('tasks').filter(function (x) { return x.assigneeId === me.personId; }), function (x) { return (x.status === 'Selesai' ? '1' : '0') + (x.tenggat || '9999'); }), subs = urutkan(Store.all('submissions'), function (s) { return s.diajukan || ''; }, true);
  var h = '<div class="g-today"><div class="kol"><div class="kartu"><div class="judul-bag"><h2>Tugas saya</h2><small class="meta">' + t.filter(function (x) { return x.status === 'Selesai'; }).length + '/' + t.length + ' selesai</small></div>' + (t.length ? '<div class="daftar">' + t.map(function (x) { var s = subs.filter(function (y) { return y.taskId === x.taskId; })[0]; return '<div class="baris" style="flex-wrap:wrap"><span class="petak kecil ' + (x.status === 'Selesai' ? 'p1' : 'p2') + '">' + ikon(x.status === 'Selesai' ? 'centang' : 'cek', 'k') + '</span><div class="teks"><b>' + esc(x.nama) + '</b><small>' + esc(namaProyek(x.projectId)) + (x.catatan ? ' · ' + esc(x.catatan) : '') + (s ? ' · submission ' + esc(s.status) : '') + '</small></div>' + (x.tenggat && x.status !== 'Selesai' ? labelTenggat(x.tenggat) : '') + (x.status !== 'Selesai' ? pilihStatusHTML(x) + '<button class="btn kecil utama" data-ajukan="' + x.taskId + '">' + ikon('kirim', 'k') + ' Kumpulkan</button>' : '') + '</div>'; }).join('') + '</div>' : '<div class="kosong">Belum ada tugas untuk Anda.</div>') + '</div></div>';
  h += '<div class="kol kanan"><div class="kartu"><div class="judul-bag"><h2>Hasil review</h2></div>' + (subs.length ? '<div class="daftar">' + subs.slice(0, 10).map(function (s) { var x = Store.get('tasks', s.taskId); return '<div class="baris" style="align-items:flex-start"><div class="teks"><b>' + esc(x ? x.nama : s.taskId) + '</b><small style="white-space:normal">' + (s.umpanBalik ? esc(s.umpanBalik) : 'Menunggu review') + '</small></div>' + pil(s.status) + '</div>'; }).join('') + '</div>' : '<p class="meta">Belum ada submission.</p>') + '</div></div></div>';
  return h;
}
function editOrang(o) {
  var baru = !o.personId;
  editEnt('people', o, { judul: baru ? 'Tambah anggota' : 'Ubah ' + o.nama, bolehHapus: false,
    bawah: '<div class="fld penuh" style="margin-top:12px"><label for="fSandi">' + (baru ? 'Kata sandi awal (min. 8, kosongkan bila belum perlu login)' : 'Setel ulang kata sandi (kosongkan bila tidak diubah)') + '</label><input id="fSandi" type="password" autocomplete="new-password"><small class="bantu">Sampaikan kata sandi secara pribadi. Kata sandi tidak disimpan di Sheets, hanya hash-nya di Script Properties.</small></div>'
  });
}
/* sandi dikirim bersama orang.simpan: bungkus simpanEnt agar membawa sandi bila diisi */
(function () { var asli = simpanEnt; simpanEnt = function (t, row, extra) { if (t === 'people') { var s = document.getElementById('fSandi'); if (s && s.value) extra = Object.assign({}, extra || {}, { sandi: s.value }); } return asli(t, row, extra); }; })();
function reviewSubmission(s) {
  var t = Store.get('tasks', s.taskId) || {};
  formModal({ judul: 'Review: ' + (t.nama || s.taskId), atas: '<p class="meta">' + esc(namaOrang(s.personId)) + ' · ' + tgl(String(s.diajukan).slice(0, 10)) + (s.tautan ? ' · <a href="' + esc(s.tautan) + '" target="_blank" rel="noopener">Buka hasil</a>' : '') + '</p>' + (s.catatan ? '<div class="catatan">' + esc(s.catatan) + '</div>' : ''),
    spes: [{ k: 'status', l: 'Keputusan', tipe: 'select', opsi: ['Disetujui', 'Perlu revisi'] }, { k: 'umpanBalik', l: 'Umpan balik', tipe: 'textarea', baris: 4 }], row: { status: 'Disetujui' },
    simpan: function (d) { d.submissionId = s.submissionId; return T('submission.review', d); }, pesan: 'Review terkirim ✓' });
}
