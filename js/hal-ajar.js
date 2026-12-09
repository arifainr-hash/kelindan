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
      h += bannerMigrasiAjar();
      var of = urutkan(Store.all('offerings'), function (o) { return o.semester + (o.kelas || ''); }, true);
      h += of.length ? '<div class="g3">' + of.map(function (o) {
        var c = Store.get('courses', o.courseId) || {}, v = versiRpsKu(o.offeringId), ket;
        if (v) { var r = ringkasOffering(o.offeringId), nx = rencanaOffering(o.offeringId).filter(function (p) { var a = aktualMinggu(o.offeringId, p.minggu); return !a || a.status === 'Menunggu' || a.status === 'Mundur'; })[0]; var sel = r.jalan, tot = r.total;
          ket = sel + '/' + tot + ' minggu terlaksana · RPS versi ' + v + (r.adaptasi ? ' · ' + r.adaptasi + ' penyesuaian' : '') + (nx ? ' · berikutnya M' + nx.minggu + (nx.tanggalRencana ? ' ' + tgl(nx.tanggalRencana) : '') : ''); }
        else { var pt = CC.u.arr(o.pertemuan), sel = pt.filter(function (x) { return x && x.status === 'Terlaksana'; }).length, tot = pt.length; ket = pt.length ? sel + '/' + tot + ' pertemuan terlaksana · daftar versi lama' : 'Belum ada RPS'; }
        return '<a class="kartu klik" href="#/ajar/' + o.offeringId + '" style="text-decoration:none;color:inherit;display:grid;gap:10px"><div class="baris"><span class="petak p1">' + ikon('teach') + '</span><div class="teks"><b>' + esc(c.nama || o.courseId) + '</b><small>' + esc([c.kode, o.kelas, o.semester].filter(String).join(' · ')) + '</small></div>' + Grafik.cincin(persen(sel, tot), 46) + '</div><small class="meta">' + esc(ket) + '</small></a>';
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
    el.querySelectorAll('[data-migrasi-ajar]').forEach(function (b) { b.onclick = bukaMigrasiAjar; });
    if (q('[data-mk-baru]')) q('[data-mk-baru]').onclick = function () { editEnt('courses', {}); };
    if (q('[data-of-baru]')) q('[data-of-baru]').onclick = function () { editEnt('offerings', {}, { selesai: function (h) { var id = h && h.ubah && h.ubah.offerings && h.ubah.offerings[0].offeringId; if (id) location.hash = '#/ajar/' + id; } }); };
    el.querySelectorAll('[data-mk]').forEach(function (b) { b.onclick = function () { editEnt('courses', Store.get('courses', b.getAttribute('data-mk')), { permanen: true }); }; });
    el.querySelectorAll('[data-cpl]').forEach(function (b) { b.onclick = function () { var c = Store.get('courses', b.getAttribute('data-cpl')); formModal({ judul: 'CPL, CPMK, Sub-CPMK · ' + c.kode, lebar: true, atas: '<p class="meta">Satu butir per baris dengan format: KODE | deskripsi | kode induk. Contoh: CPMK-1 | Mampu menghitung EOQ | CPL-3</p>', spes: [{ k: 'cpl', l: 'CPL', tipe: 'textarea', baris: 4, penuh: true }, { k: 'cpmk', l: 'CPMK', tipe: 'textarea', baris: 5, penuh: true }, { k: 'subCpmk', l: 'Sub-CPMK', tipe: 'textarea', baris: 6, penuh: true }], row: { cpl: capaianKeTeks(c.cpl), cpmk: capaianKeTeks(c.cpmk), subCpmk: capaianKeTeks(c.subCpmk) }, simpan: function (d) { return simpanEnt('courses', { courseId: c.courseId, cpl: teksKeCapaian(d.cpl), cpmk: teksKeCapaian(d.cpmk), subCpmk: teksKeCapaian(d.subCpmk) }); } }); }; });
  }
};
/* detailOffering dan pasangOffering: lihat hal-ajar-ops.js (v1.9.0, RPS rencana vs aktual) */

/* ------------------------------------------------ Team Workspace */
Halaman.tim = {
  judul: 'Team Workspace',
  render: function (ctx) { return Sesi.principal() ? timPrincipal(ctx) : timAsisten(ctx); },
  pasang: function (ctx) {
    var el = ctx.el; pasangSegmen(el, ctx.hst); pasangStatusTugas(el);
    el.querySelectorAll('[data-orang]').forEach(function (b) { b.onclick = function (e) { if (e.target.closest('[data-akses]')) return; editOrang(Store.get('people', b.getAttribute('data-orang'))); }; });
    el.querySelectorAll('[data-akses]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); aturKeanggotaan(b.getAttribute('data-akses')); }; });
    var nb = el.querySelector('[data-orang-baru]'); if (nb) nb.onclick = function () { editOrang({ peran: 'asisten', aktif: 'TRUE' }); };
    var tb = el.querySelector('[data-tugas-baru]'); if (tb) tb.onclick = function () { editEnt('tasks', { projectId: (Store.all('projects').filter(function (p) { return p.jenis === 'tim'; })[0] || Store.all('projects')[0] || {}).projectId, status: 'Belum' }); };
    el.querySelectorAll('[data-review]').forEach(function (b) { b.onclick = function () { reviewSubmission(Store.get('submissions', b.getAttribute('data-review'))); }; });
    el.querySelectorAll('[data-ajukan]').forEach(function (b) { b.onclick = function () { var t = Store.get('tasks', b.getAttribute('data-ajukan')); formModal({ judul: 'Kumpulkan hasil: ' + t.nama, spes: [{ k: 'tautan', l: 'Tautan hasil (Drive / dokumen)', penuh: true, ph: 'https://…' }, { k: 'catatan', l: 'Catatan untuk Principal', tipe: 'textarea', baris: 3 }], simpan: function (d) { d.taskId = t.taskId; return T('submission.ajukan', d); }, pesan: 'Terkirim. Principal akan menerima notifikasi.' }); }; });
    el.querySelectorAll('[data-t]').forEach(function (r) { r.onclick = function (e) { if (e.target.closest('select,button,a')) return; var t = Store.get('tasks', r.getAttribute('data-t')); if (t && bolehTulisProyekKu(t.projectId)) editEnt('tasks', t); }; });
  }
};
function timPrincipal(ctx) {
  var tab = ctx.hst.tab || 'review', org = Store.all('people'), subs = urutkan(Store.all('submissions'), function (s) { return s.diajukan || ''; }, true), antre = subs.filter(function (s) { return s.status === 'Diajukan'; });
  var h = '<div class="judul-bag">' + segmenHTML('tab', [{ v: 'review', l: 'Review (' + antre.length + ')' }, { v: 'tugas', l: 'Penugasan' }, { v: 'orang', l: 'Anggota & akses' }, { v: 'riwayat', l: 'Riwayat submission' }], tab) + '<div class="isi-kanan"><button class="btn" data-tugas-baru>' + ikon('cek', 'k') + ' Tugaskan</button><button class="btn utama" data-orang-baru>' + ikon('plus', 'k') + ' Anggota</button></div></div>';
  if (tab === 'review') h += '<div class="kartu">' + (antre.length ? '<div class="daftar">' + antre.map(function (s) { var t = Store.get('tasks', s.taskId) || {}; return '<div class="baris"><span class="avatar" style="width:38px;height:38px">' + esc(inisial(namaOrang(s.personId))) + '</span><div class="teks"><b>' + esc(t.nama || s.taskId) + '</b><small>' + esc(namaOrang(s.personId)) + ' · ' + esc(namaProyek(t.projectId)) + ' · ' + tgl(String(s.diajukan).slice(0, 10)) + '</small></div>' + (s.tautan ? '<a class="btn kecil" href="' + esc(s.tautan) + '" target="_blank" rel="noopener">' + ikon('tautan', 'k') + ' Hasil</a>' : '') + '<button class="btn kecil utama" data-review="' + s.submissionId + '">Review</button></div>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('centang') + '<div>Tidak ada submission yang menunggu review.</div></div>') + '</div>';
  else if (tab === 'tugas') {
    var as = org.filter(function (o) { return o.peran !== 'principal' && CC.u.bool(o.aktif); });
    var minggu = rekapMinggu();
    h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Rekap tugas asisten per status</h2></div>' + Grafik.bertumpuk(as.map(function (o) { var n = {}; tugasSaya(o.personId).forEach(function (t) { n[t.status] = (n[t.status] || 0) + 1; }); return { l: o.nama, nilai: n }; }), SERI_STATUS, { label: 'Tugas per asisten' }) + '<small class="meta">' + esc(minggu) + '</small></div>';
    h += as.map(function (o) { var t = urutkan(tugasSaya(o.personId), function (x) { return (x.status === 'Selesai' ? '1' : '0') + (x.tenggat || '9999'); }); return '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><span class="avatar" style="width:34px;height:34px">' + esc(inisial(o.nama)) + '</span><h2>' + esc(o.nama) + '</h2><small class="meta">' + esc(o.kelompok || '') + ' · ' + t.filter(function (x) { return x.status === 'Selesai'; }).length + '/' + t.length + ' selesai</small></div>' + (t.length ? '<div class="daftar">' + t.map(function (x) { return '<div class="baris klik" data-t="' + x.taskId + '"><div class="teks"><b>' + esc(x.nama) + '</b><small>' + esc(namaProyek(x.projectId)) + (x.menungguPihak ? ' · menunggu ' + esc(x.menungguPihak) : '') + '</small></div>' + (x.tenggat && x.status !== 'Selesai' ? labelTenggat(x.tenggat) : '') + pilihStatusHTML(x) + '</div>'; }).join('') + '</div>' : '<p class="meta">Belum ada tugas.</p>') + '</div>'; }).join('') || '<div class="kartu"><div class="kosong">Belum ada asisten aktif.</div></div>';
  } else if (tab === 'orang') h += '<div class="kartu">' + tabelHTML([{ l: 'Nama', h: function (o) { return '<b>' + esc(o.namaLengkap || o.nama) + '</b><br><small class="meta">' + esc(o.username || 'belum punya login') + '</small>'; } }, { l: 'Peran', h: function (o) { return esc(CC.PERAN[o.peran]); } }, { l: 'Kelompok', k: 'kelompok' }, { l: 'Kontak', h: function (o) { return esc([o.email, o.hp].filter(String).join(' · ')) || nilai(''); } }, { l: timTermigrasi() ? 'Keanggotaan' : 'Cakupan (lama)', h: function (o) { if (o.peran === 'principal') return '<span class="meta">Semua</span>'; var m = Store.all('memberships').filter(function (x) { return x.personId === o.personId; }), pj = Store.all('projects').filter(function (p) { return p.pjId === o.personId; }); return (timTermigrasi() ? pj.map(function (p) { return '<span class="pil">PJ · ' + esc(namaProyek(p.projectId)) + '</span>'; }).concat(m.map(function (x) { var tp = x.targetJenis === 'topik' ? Store.get('topics', x.targetId) : null, ofx = x.targetJenis === 'offering' ? Store.get('offerings', x.targetId) : null; return '<span class="pil garis">' + esc((x.targetJenis === 'proyek' ? namaProyek(x.targetId) : tp ? 'Topik ' + tp.kode : ofx ? 'Offering ' + ((Store.get('courses', ofx.courseId) || {}).kode || '') + ' ' + (ofx.kelas || '') : x.targetId) + ' · ' + x.peranTim) + '</span>'; })).join(' ') : CC.u.arr(o.cakupan).map(function (x) { return '<span class="pil garis">' + esc(/^OFR/.test(x) ? x : namaProyek(x)) + '</span>'; }).join(' ')) + ' <button class="btn kecil" data-akses="' + o.personId + '">Atur</button>'; } }, { l: 'Status', h: function (o) { return pil(CC.u.bool(o.aktif) ? 'aktif' : 'arsip', CC.u.bool(o.aktif) ? 'Aktif' : 'Nonaktif'); } }], org, { per: 50, klik: function (o) { return o.personId; } }).replace(/data-id="/g, 'data-orang="') + '</div>';
  else h += '<div class="kartu">' + tabelHTML([{ l: 'Tugas', h: function (s) { var t = Store.get('tasks', s.taskId); return esc(t ? t.nama : s.taskId); } }, { l: 'Oleh', h: function (s) { return esc(namaOrang(s.personId)); } }, { l: 'Diajukan', h: function (s) { return tgl(String(s.diajukan).slice(0, 10)); } }, { l: 'Status', h: function (s) { return pil(s.status); } }, { l: 'Umpan balik', h: function (s) { return '<span style="white-space:normal">' + esc(s.umpanBalik) + '</span>'; } }], subs, { per: 50 }) + '</div>';
  return h;
}
var SERI_STATUS = [{ k: 'Selesai', l: 'Selesai', warna: 'var(--aksen)' }, { k: 'Berjalan', l: 'Berjalan', warna: 'var(--ink)' }, { k: 'Menunggu', l: 'Menunggu', warna: '#C9A86A' }, { k: 'Belum', l: 'Belum', warna: 'var(--garis-2)' }];
function rekapMinggu() { var awal = tambahHari(hariIni(), -((new Date().getDay() + 6) % 7)), n = Store.all('tasks').filter(function (t) { return t.selesaiPada && t.selesaiPada >= awal; }).length; return n + ' tugas selesai sejak Senin, ' + tgl(awal) + '.'; }
function timAsisten() {
  var me = Sesi.me, t = urutkan(tugasSaya(me.personId), function (x) { return (x.status === 'Selesai' ? '1' : '0') + (x.tenggat || '9999'); }), subs = urutkan(Store.all('submissions'), function (s) { return s.diajukan || ''; }, true);
  var h = '<div class="g-today"><div class="kol"><div class="kartu"><div class="judul-bag"><h2>Tugas saya</h2><small class="meta">' + t.filter(function (x) { return x.status === 'Selesai'; }).length + '/' + t.length + ' selesai</small></div>' + (t.length ? '<div class="daftar">' + t.map(function (x) { var s = subs.filter(function (y) { return y.taskId === x.taskId; })[0]; return '<div class="baris" style="flex-wrap:wrap"><span class="petak kecil ' + (x.status === 'Selesai' ? 'p1' : 'p2') + '">' + ikon(x.status === 'Selesai' ? 'centang' : 'cek', 'k') + '</span><div class="teks"><b>' + esc(x.nama) + '</b><small>' + esc(namaProyek(x.projectId)) + (x.catatan ? ' · ' + esc(x.catatan) : '') + (s ? ' · submission ' + esc(s.status) : '') + '</small></div>' + (x.tenggat && x.status !== 'Selesai' ? labelTenggat(x.tenggat) : '') + (x.status !== 'Selesai' ? pilihStatusHTML(x) + '<button class="btn kecil utama" data-ajukan="' + x.taskId + '">' + ikon('kirim', 'k') + ' Kumpulkan</button>' : '') + '</div>'; }).join('') + '</div>' : '<div class="kosong">Belum ada tugas untuk Anda.</div>') + '</div></div>';
  h += '<div class="kol kanan"><div class="kartu"><div class="judul-bag"><h2>Hasil review</h2></div>' + (subs.length ? '<div class="daftar">' + subs.slice(0, 10).map(function (s) { var x = Store.get('tasks', s.taskId); return '<div class="baris" style="align-items:flex-start"><div class="teks"><b>' + esc(x ? x.nama : s.taskId) + '</b><small style="white-space:normal">' + (s.umpanBalik ? esc(s.umpanBalik) : 'Menunggu review') + '</small></div>' + pil(s.status) + '</div>'; }).join('') + '</div>' : '<p class="meta">Belum ada submission.</p>') + '</div></div></div>';
  return h;
}
/* keanggotaan per orang: proyek dan topik Library (peran Kontributor / Peninjau); berlaku penuh setelah pemindahan data */
function aturKeanggotaan(personId) {
  var o = Store.get('people', personId); if (!o) return;
  function isi() {
    var m = Store.all('memberships').filter(function (x) { return x.personId === personId; });
    return (timTermigrasi() ? '' : '<div class="catatan peringatan" style="margin-bottom:10px">Pemindahan data Projects belum dijalankan, sehingga cakupan lama masih berlaku bersamaan dengan keanggotaan di bawah. Jalankan "Tinjau pemindahan" di halaman Projects.</div>') +
      '<div class="daftar">' + (m.length ? m.map(function (x) { var tp = x.targetJenis === 'topik' ? Store.get('topics', x.targetId) : null, ofx = x.targetJenis === 'offering' ? Store.get('offerings', x.targetId) : null; return '<div class="baris"><div class="teks"><b>' + esc(x.targetJenis === 'proyek' ? namaProyek(x.targetId) : tp ? tp.kode + ' · ' + tp.nama : ofx ? namaOffering(ofx) : x.targetId) + '</b><small>' + esc((x.targetJenis === 'topik' ? 'Topik Library' : x.targetJenis === 'proyek' ? 'Proyek' : 'Offering') + ' · ' + x.peranTim) + '</small></div><button class="btn kecil bahaya" data-lepas-m="' + x.memberId + '">Lepas</button></div>'; }).join('') : '<p class="meta">Belum ada keanggotaan.</p>') + '</div>' +
      '<h4 class="sub-h">Tambah</h4>' + formHTML([{ k: 'target', l: 'Proyek, topik, atau offering', tipe: 'select', penuh: true, opsi: opsiProyek().map(function (x) { return { v: 'proyek|' + x.v, l: 'Proyek · ' + x.l }; }).concat(Store.all('topics').filter(function (t) { return !CC.u.bool(t.arsip); }).map(function (t) { return { v: 'topik|' + t.topicId, l: 'Topik · ' + t.kode + ' ' + t.nama }; })).concat(Store.all('offerings').map(function (o) { return { v: 'offering|' + o.offeringId, l: 'Offering · ' + namaOffering(o) }; })) }, { k: 'peranTim', l: 'Peran tim', tipe: 'select', opsi: CC.PERAN_TIM }], { peranTim: 'Kontributor' }) + '<button class="btn utama" data-tambah-m style="margin-top:8px">' + ikon('plus', 'k') + ' Tambahkan</button>';
  }
  var M = Modal.buka({ judul: 'Keanggotaan ' + o.nama, isi: isi(), siap: function (m) { M = m; pasang(); } });
  function segarkan() { M.badan.innerHTML = isi(); pasang(); }
  function pasang() {
    M.el.querySelectorAll('[data-lepas-m]').forEach(function (b) { b.onclick = function () { T('anggota.hapus', { memberId: b.getAttribute('data-lepas-m') }).then(segarkan, function (e) { toast(e.message, true); }); }; });
    var t = M.el.querySelector('[data-tambah-m]'); if (t) t.onclick = function () { var d = bacaForm(M.badan, [{ k: 'target' }, { k: 'peranTim' }]), x = String(d.target || '').split('|'); if (!x[1]) return; T('anggota.simpan', { personId: personId, targetJenis: x[0], targetId: x[1], peranTim: d.peranTim }).then(function () { toast('Tersimpan ✓'); segarkan(); }, function (e) { toast(e.message, true); }); };
  }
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
