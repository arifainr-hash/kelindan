/* ============================================================================
 * KELINDAN · Knowledge Hub (F-11, F-15, F-16) dan Research Library (F-08 s.d. F-10)
 * ==========================================================================*/
function butirKonsep(cid, jenis) { return urutkan(Store.all('concept_items').filter(function (i) { return i.conceptId === cid && (!jenis || i.jenis === jenis); }), function (i) { return Number(i.urutan) || 0; }); }
function opsiKuis(isi) {   // terima {opsi:[..]} atau {opsi:{A:..}} atau {A:..,B:..}
  var o = isi.opsi || isi.pilihan || isi, out = [];
  if (Array.isArray(o)) o.forEach(function (t, i) { var m = String(t).match(/^([A-E])[\.\)]\s*(.*)$/); out.push({ h: m ? m[1] : 'ABCDE'.charAt(i), t: m ? m[2] : String(t) }); });
  else ['A', 'B', 'C', 'D', 'E'].forEach(function (h) { if (o[h] !== undefined) out.push({ h: h, t: String(o[h]) }); });
  return out;
}
function kunciKuis(isi) { var k = isi.kunci !== undefined && isi.kunci !== '' ? isi.kunci : (isi.jawaban || isi.benar || ''); return typeof k === 'number' ? 'ABCDE'.charAt(k) : String(k).trim().charAt(0).toUpperCase(); }

Halaman.pengetahuan = {
  judul: 'Knowledge Hub',
  render: function (ctx) { return ctx.arg[0] === 'bidang' ? halBidang(ctx) : ctx.arg[0] ? detailKonsep(ctx) : ctx.hst.tampil === 'semua' ? daftarKonsep(ctx) : daftarBidang(ctx); },
  pasang: function (ctx) { if (ctx.arg[0] === 'bidang') pasangBidang(ctx); else if (ctx.arg[0]) pasangKonsep(ctx); else if (ctx.hst.tampil === 'semua') pasangDaftarKonsep(ctx); else pasangDaftarBidang(ctx); }
};
function daftarKonsep(ctx) {
  var hst = ctx.hst, bid = hst.bidang || '', q = hst.q || '', st = hst.status || '', semua = Store.all('concepts');
  var bidang = bidangAktif().map(function (x) { return { v: x.domainId, l: x.nama }; }).concat([{ v: '__tanpa', l: '(tanpa bidang)' }]);
  var d = urutkan(semua.filter(function (c) { return (!bid || (bid === '__tanpa' ? !c.domainId : c.domainId === bid)) && (!st || statusK(c) === st) && cocokTeks(q, [c.namaBaku, c.bidang, c.jenis, c.jenisMateri].concat(CC.u.arr(c.alias))); }), function (c) { return c.namaBaku; });
  /* learning track: penguasaan terendah, dipakai proyek aktif, jarang dipelajari */
  var terakhir = {}; Store.all('learning').forEach(function (l) { if (!terakhir[l.conceptId] || l.tanggal > terakhir[l.conceptId]) terakhir[l.conceptId] = l.tanggal; });
  var track = urutkan(semua.filter(function (c) { return !CC.dikuasai(c) && CC.terbuka(c, semua); }), function (c) { return CC.idxStatus(c.status) * 1000 - CC.u.arr(c.projectIds).length * 10 + (terakhir[c.conceptId] ? 1 : 0); }).slice(0, 5);
  var nKuis = Store.all('concept_items').filter(function (i) { return i.jenis === 'kuis'; }).length;
  var h = '<div class="g-today"><div class="kol"><div class="judul-bag">' + segmenHTML('tampil', [{ v: 'bidang', l: 'Bidang' }, { v: 'semua', l: 'Semua konsep' }], 'semua') + saringHTML('bidang', [{ v: '', l: 'Semua bidang' }].concat(bidang), bid, 'Bidang') + saringHTML('status', [{ v: '', l: 'Semua status' }].concat(CC.STATUS_BELAJAR), st, 'Status') + '<input class="saring" data-cari-lokal="q" value="' + esc(q) + '" placeholder="Cari konsep atau alias…" aria-label="Cari konsep" style="width:200px">' + (Sesi.principal() ? '<div class="isi-kanan"><button class="btn utama" data-k-baru>' + ikon('plus', 'k') + ' Konsep</button></div>' : '') + '</div>';
  h += d.length ? '<div class="g2">' + d.map(function (c) { var np = CC.u.arr(c.projectIds).length; return '<a class="kartu klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit;display:grid;gap:10px"><div class="baris"><span class="petak p2">' + ikon('hub') + '</span><div class="teks"><b>' + esc(c.namaBaku) + '</b><small>' + esc([(Store.get('domains', c.domainId) || {}).nama || c.bidang, c.jenisMateri || c.jenis].filter(Boolean).join(' · ') || CC.KOSONG) + '</small></div>' + pilStatus(c) + '</div><div class="chip-daftar">' + pilLevel(c.level) + (c.estMenit ? '<span class="pil garis">' + fmtMenit(c.estMenit) + '</span>' : '') + '</div><small class="meta">' + np + ' proyek · ' + butirKonsep(c.conceptId, 'kuis').length + ' soal kuis' + (CC.u.arr(c.alias).length ? ' · alias: ' + esc(CC.u.arr(c.alias).join(', ')) : '') + '</small></a>'; }).join('') + '</div>' : '<div class="kartu"><div class="kosong">' + ikon('hub') + '<div>Belum ada konsep.</div></div></div>';
  h += '</div><div class="kol kanan"><div class="kartu-gelap"><p class="meta" style="margin:0 0 6px">Kuis acak</p><h3>' + nKuis + ' soal dari ' + semua.length + ' konsep</h3><p class="meta">Soal pilihan ganda A sampai E, skor tercatat di riwayat belajar.</p><button class="btn utama" data-kuis-acak' + (nKuis ? '' : ' disabled') + '>Mulai kuis acak</button></div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Learning Track</h2></div>' + (track.length ? '<div class="daftar">' + track.map(function (c) { return '<a class="baris klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit"><span class="petak kecil p3">' + ikon('lampu', 'k') + '</span><div class="teks"><b>' + esc(c.namaBaku) + '</b><small>' + statusK(c) + ' · ' + (terakhir[c.conceptId] ? 'terakhir ' + tgl(terakhir[c.conceptId]) : 'belum pernah dipelajari') + '</small></div></a>'; }).join('') + '</div>' : '<p class="meta">Tidak ada konsep terbuka yang belum dikuasai.</p>') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Personal Knowledge Timeline</h2></div>' + timelineHTML(null, 8) + '</div></div></div>';
  return h;
}
function pasangDaftarKonsep(ctx) {
  var el = ctx.el; pasangSaring(el, ctx.hst); pasangSegmen(el, ctx.hst);
  var kb = el.querySelector('[data-k-baru]'); if (kb) kb.onclick = function () { editKonsepBaru(ctx.hst.bidang && ctx.hst.bidang !== '__tanpa' ? ctx.hst.bidang : ''); };
  var k = el.querySelector('[data-kuis-acak]'); if (k) k.onclick = function () { mulaiKuis(Store.all('concept_items').filter(function (i) { return i.jenis === 'kuis'; })); };
}
/* F-16: lini masa paper dibaca, konsep dipelajari, keputusan diambil */
function timelineHTML(cid, batas) {
  var e = [], c = cid ? Store.get('concepts', cid) : null, nama = c ? [c.namaBaku].concat(CC.u.arr(c.alias)).map(function (x) { return String(x).toLowerCase(); }) : null;
  Store.all('learning').forEach(function (l) { if (!cid || l.conceptId === cid) { var k = Store.get('concepts', l.conceptId); e.push({ t: l.tanggal, i: 'lampu', p: 'p2', j: (l.jenis === 'kuis' ? 'Kuis ' : 'Belajar ') + (k ? k.namaBaku : ''), s: l.skor !== '' && l.skor !== undefined ? 'Skor ' + l.skor : (l.catatan || '') }); } });
  Store.all('journal').forEach(function (j) { if (j.jenis !== 'keputusan') return; if (nama && !nama.some(function (n) { return n && String(j.isi).toLowerCase().indexOf(n) > -1; })) return; e.push({ t: j.tanggal, i: 'bendera', p: 'p3', j: 'Keputusan · ' + namaProyek(j.projectId), s: j.isi }); });
  if (!cid) Store.all('papers').forEach(function (p) { if (p.readStatus === 'Sudah dibaca' && p.diperbarui) e.push({ t: String(p.diperbarui).slice(0, 10), i: 'library', p: 'p1', j: 'Paper dibaca', s: p.citation || p.title }); });
  e = urutkan(e.filter(function (x) { return x.t; }), function (x) { return x.t; }, true).slice(0, batas || 30);
  return e.length ? '<div class="daftar">' + e.map(function (x) { return '<div class="baris"><span class="petak kecil ' + x.p + '">' + ikon(x.i, 'k') + '</span><div class="teks"><b>' + esc(x.j) + '</b><small>' + tgl(x.t) + (x.s ? ' · ' + esc(x.s) : '') + '</small></div></div>'; }).join('') + '</div>' : '<p class="meta">Belum ada jejak belajar.</p>';
}
function detailKonsep(ctx) {
  var c = Store.get('concepts', ctx.arg[0]);
  if (!c) return '<div class="kartu"><div class="kosong">Konsep tidak ditemukan. <a href="#/pengetahuan">Kembali</a></div></div>';
  ctx._c = c; ctx.judul = 'Knowledge Hub';
  var tab = ctx.arg[1] || 'belajar', tabs = [['belajar', 'Status & bukti'], ['ringkas', 'Ringkasan'], ['kuis', 'Kuis (' + butirKonsep(c.conceptId, 'kuis').length + ')'], ['kasus', 'Kasus (' + butirKonsep(c.conceptId, 'kasus').length + ')'], ['domain', 'Domain'], ['materi', 'Materi'], ['memori', 'Cross-Project Memory'], ['lini', 'Timeline']];
  var dm = c.domainId ? Store.get('domains', c.domainId) : null;
  var h = '<div class="remah"><a href="#/pengetahuan">Knowledge Hub</a> / ' + (dm ? '<a href="#/pengetahuan/bidang/' + dm.domainId + '">' + esc(dm.nama) + '</a> / ' : '') + '<span>' + esc(c.namaBaku) + '</span></div><div class="kartu" style="margin-top:10px"><div class="baris" style="flex-wrap:wrap"><span class="petak p2">' + ikon('hub') + '</span><div class="teks"><h2 style="font-size:22px;font-weight:600;margin:0">' + esc(c.namaBaku) + '</h2><small>' + esc([dm ? dm.nama : c.bidang, c.jenisMateri || c.jenis].filter(Boolean).join(' · ')) + (CC.u.arr(c.alias).length ? ' · alias: ' + esc(CC.u.arr(c.alias).join(', ')) : '') + '</small></div><div class="chip-daftar">' + pilStatus(c) + pilLevel(c.level) + (c.estMenit ? '<span class="pil garis">' + fmtMenit(c.estMenit) + '</span>' : '') + '</div><button class="btn" data-ubah>' + ikon('ubah', 'k') + ' Ubah</button><button class="btn" data-sesi>' + ikon('lampu', 'k') + ' Catat sesi belajar</button></div></div>';
  h += '<div class="tab gulir-x">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>';
  if (tab === 'belajar') { var bj = belajarHTML(c); ctx._kand = bj.kand; h += bj.h; }
  else if (tab === 'ringkas') h += '<div class="g2"><div class="kartu"><div class="judul-bag"><h2>Penjelasan</h2></div><div class="pra">' + nilai(c.penjelasan) + '</div></div><div class="kol" style="gap:16px">' + [['Kritik', c.kritik], ['Relevansi', c.relevansi], ['Rujukan', c.rujukan]].map(function (x) { return '<div class="kartu rapat"><small class="meta">' + x[0] + '</small><div class="pra">' + nilai(x[1]) + '</div></div>'; }).join('') + '</div></div>';
  else if (tab === 'kuis') { var kz = butirKonsep(c.conceptId, 'kuis'); h += '<div class="judul-bag"><h2>' + kz.length + ' soal</h2><div class="isi-kanan"><button class="btn" data-item-baru="kuis">' + ikon('plus', 'k') + ' Soal</button><button class="btn utama" data-mulai' + (kz.length ? '' : ' disabled') + '>Mulai kuis</button></div></div><div class="kartu">' + (kz.length ? '<div class="daftar">' + kz.map(function (i, n) { var s = CC.u.obj(i.isi) || {}; return '<div class="baris klik" data-item="' + i.itemId + '"><span class="petak kecil p3">' + (n + 1) + '</span><div class="teks"><b>' + esc(s.soal || s.pertanyaan || CC.KOSONG) + '</b><small>Kunci ' + esc(kunciKuis(s) || CC.KOSONG) + (s.bloom ? ' · Bloom ' + esc(s.bloom) : '') + '</small></div></div>'; }).join('') + '</div>' : '<div class="kosong">Belum ada soal.</div>') + '</div>'; }
  else if (['kasus', 'domain', 'materi'].indexOf(tab) > -1) { var it = butirKonsep(c.conceptId, tab); h += '<div class="judul-bag"><h2>' + it.length + ' butir</h2><div class="isi-kanan"><button class="btn utama" data-item-baru="' + tab + '">' + ikon('plus', 'k') + ' Tambah</button></div></div>' + (it.length ? it.map(function (i) { var s = CC.u.obj(i.isi); return '<div class="kartu klik" data-item="' + i.itemId + '" style="margin-bottom:12px">' + (s && (s.judul || s.nama) ? '<h3>' + esc(s.judul || s.nama) + '</h3>' : '') + metaHTML(s && (s.judul || s.nama) ? Object.keys(s).filter(function (k) { return k !== 'judul' && k !== 'nama'; }).reduce(function (o, k) { o[k] = s[k]; return o; }, {}) : s) + '</div>'; }).join('') : '<div class="kartu"><div class="kosong">Belum ada.</div></div>'); }
  else if (tab === 'memori') h += memoriHTML(c);
  else if (tab === 'lini') h += '<div class="kartu">' + timelineHTML(c.conceptId, 50) + '</div>';
  return h;
}
/* F-15: proyek lain yang memakai konsep/paper yang sama */
function memoriHTML(c) {
  var pids = CC.u.arr(c.projectIds), nama = [c.namaBaku].concat(CC.u.arr(c.alias)).map(function (x) { return String(x).toLowerCase(); }).filter(String);
  var viaPaper = {}; Store.all('project_papers').forEach(function (l) { if (nama.some(function (n) { return String(l.relatedConcept || '').toLowerCase().indexOf(n) > -1; })) (viaPaper[l.projectId] = viaPaper[l.projectId] || []).push(l.paperId); });
  var semua = {}; pids.forEach(function (p) { semua[p] = 1; }); Object.keys(viaPaper).forEach(function (p) { semua[p] = 1; });
  var ids = Object.keys(semua);
  return '<div class="kartu"><div class="judul-bag"><h2>Dipakai di ' + ids.length + ' proyek</h2></div>' + (ids.length ? '<div class="daftar">' + ids.map(function (pid) { var p = Store.get('projects', pid), pp = viaPaper[pid] || []; return '<a class="baris klik" href="#/proyek/' + pid + '" style="text-decoration:none;color:inherit"><span class="petak kecil p1">' + ikon('folder', 'k') + '</span><div class="teks"><b>' + esc(p ? p.nama : pid) + '</b><small>' + (pids.indexOf(pid) > -1 ? 'Ditautkan langsung' : '') + (pp.length ? (pids.indexOf(pid) > -1 ? ' · ' : '') + pp.length + ' paper menyebut konsep ini: ' + esc(pp.map(function (x) { var q = Store.get('papers', x); return q ? q.citation || q.title : x; }).join('; ')) : '') + '</small></div>' + (p ? pil(Store.status(p).status) : '') + '</a>'; }).join('') + '</div>' : '<p class="meta">Konsep ini belum dipakai di proyek mana pun.</p>') + '</div>';
}
function pasangKonsep(ctx) {
  var el = ctx.el, c = ctx._c; if (!c) return;
  el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { location.hash = '#/pengetahuan/' + c.conceptId + '/' + b.getAttribute('data-tab'); }; });
  el.querySelector('[data-ubah]').onclick = function () { editEnt('concepts', c, { permanen: true, tanyaHapus: 'Hapus konsep beserta soal, kasus, dan materinya?', selesai: function () { if (!Store.get('concepts', c.conceptId)) location.hash = c.domainId ? '#/pengetahuan/bidang/' + c.domainId : '#/pengetahuan'; } }); };
  if ((ctx.arg[1] || 'belajar') === 'belajar') pasangBelajar(el, c, ctx._kand || []);
  el.querySelector('[data-sesi]').onclick = function () { formModal({ judul: 'Catat sesi belajar', atas: c.status === 'To Learn' ? '<p class="meta" style="margin-top:0">Sesi pertama mengubah status menjadi Learning.</p>' : '', spes: [{ k: 'tanggal', l: 'Tanggal', tipe: 'date', bawaan: hariIni() }, { k: 'catatan', l: 'Apa yang dipelajari', tipe: 'textarea', baris: 3 }], simpan: function (d) { d.conceptId = c.conceptId; d.jenis = 'sesi'; return T('learning.catat', d); } }); };
  var m = el.querySelector('[data-mulai]'); if (m) m.onclick = function () { mulaiKuis(butirKonsep(c.conceptId, 'kuis')); };
  el.querySelectorAll('[data-item-baru]').forEach(function (b) { b.onclick = function () { editItem({ conceptId: c.conceptId, jenis: b.getAttribute('data-item-baru'), urutan: butirKonsep(c.conceptId).length + 1 }); }; });
  el.querySelectorAll('[data-item]').forEach(function (b) { b.onclick = function () { editItem(Store.get('concept_items', b.getAttribute('data-item'))); }; });
}
function editItem(it) {
  var s = CC.u.obj(it.isi) || {}, kuis = it.jenis === 'kuis';
  var spes = kuis ? [{ k: 'soal', l: 'Soal', tipe: 'textarea', wajib: true, baris: 3 }].concat(['A', 'B', 'C', 'D', 'E'].map(function (h) { return { k: 'o' + h, l: 'Opsi ' + h }; })).concat([{ k: 'kunci', l: 'Kunci', tipe: 'select', opsi: ['A', 'B', 'C', 'D', 'E'] }, { k: 'bloom', l: 'Level Bloom', tipe: 'select', opsi: ['', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'] }, { k: 'bahas', l: 'Pembahasan', tipe: 'textarea', baris: 3 }])
    : [{ k: 'judul', l: 'Judul', penuh: true }, { k: 'teks', l: 'Isi', tipe: 'textarea', baris: 10, penuh: true }];
  var row = kuis ? { soal: s.soal || s.pertanyaan || '', kunci: kunciKuis(s) || 'A', bloom: s.bloom || '', bahas: s.bahas || s.pembahasan || '' } : { judul: s.judul || s.nama || '', teks: s.teks !== undefined ? s.teks : (Object.keys(s).filter(function (k) { return k !== 'judul' && k !== 'nama'; }).length ? JSON.stringify(Object.keys(s).filter(function (k) { return k !== 'judul' && k !== 'nama'; }).reduce(function (o, k) { o[k] = s[k]; return o; }, {}), null, 2) : '') };
  if (kuis) opsiKuis(s).forEach(function (o) { row['o' + o.h] = o.t; });
  formModal({ judul: (it.itemId ? 'Ubah ' : 'Tambah ') + (kuis ? 'soal kuis' : it.jenis), lebar: true, spes: spes, row: row,
    hapus: it.itemId ? function () { return hapusEnt('concept_items', it.itemId); } : null,
    simpan: function (d) {
      var isi;
      if (kuis) { isi = { soal: d.soal, opsi: {}, kunci: d.kunci, bloom: d.bloom, bahas: d.bahas }; ['A', 'B', 'C', 'D', 'E'].forEach(function (h) { if (d['o' + h]) isi.opsi[h] = d['o' + h]; }); }
      else { var t = String(d.teks || '').trim(); isi = { judul: d.judul }; if (/^[{\[]/.test(t)) { try { var j = JSON.parse(t); if (Array.isArray(j)) isi.daftar = j; else Object.keys(j).forEach(function (k) { isi[k] = j[k]; }); } catch (e) { isi.teks = d.teks; } } else isi.teks = d.teks; }
      return simpanEnt('concept_items', { itemId: it.itemId, conceptId: it.conceptId, jenis: it.jenis, urutan: it.urutan, isi: isi });
    } });
}
/* kuis acak: soal diacak, opsi A–E, skor per konsep dicatat ke learning (1 panggilan per konsep di akhir) */
function mulaiKuis(butir) {
  butir = butir.slice().sort(function () { return Math.random() - .5; }).slice(0, 10);
  if (!butir.length) return;
  var i = 0, hasil = {}, m = Modal.buka({ judul: 'Kuis', lebar: true, isi: '<div data-kuis></div>', kaki: '<span class="meta" data-prog style="margin-right:auto"></span><button class="btn" data-tutup>Berhenti</button><button class="btn utama" data-lanjut disabled>Berikutnya</button>' });
  var wadah = m.el.querySelector('[data-kuis]'), lanjut = m.el.querySelector('[data-lanjut]');
  function soal() {
    var it = butir[i], s = CC.u.obj(it.isi) || {}, k = kunciKuis(s), c = Store.get('concepts', it.conceptId);
    m.el.querySelector('[data-prog]').textContent = 'Soal ' + (i + 1) + ' dari ' + butir.length;
    lanjut.disabled = true; lanjut.textContent = i === butir.length - 1 ? 'Selesai' : 'Berikutnya';
    wadah.innerHTML = '<small class="meta">Urutan opsi diacak · ' + esc(c ? c.namaBaku : '') + (s.bloom ? ' · ' + esc(s.bloom) : '') + '</small><p style="font-size:16px;font-weight:600;white-space:pre-wrap">' + esc(s.soal || s.pertanyaan || CC.KOSONG) + '</p><div class="kuis-opsi">' + opsiKuis(s).sort(function () { return Math.random() - .5; }).map(function (o, ix) { return '<button data-h="' + o.h + '" data-tampil="' + 'ABCDE'.charAt(ix) + '"><b>' + 'ABCDE'.charAt(ix) + '</b><span>' + esc(o.t) + '</span></button>'; }).join('') + '</div><div data-bahas></div>';
    wadah.querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () {
      if (!lanjut.disabled) return; var benar = b.getAttribute('data-h') === k;
      wadah.querySelectorAll('[data-h]').forEach(function (x) { if (x.getAttribute('data-h') === k) x.classList.add('benar'); });
      if (!benar) b.classList.add('salah');
      var r = hasil[it.conceptId] = hasil[it.conceptId] || { b: 0, n: 0 }; r.n++; if (benar) r.b++;
      wadah.querySelector('[data-bahas]').innerHTML = '<div class="catatan ' + (benar ? 'ok' : 'peringatan') + '"><b>' + (benar ? 'Benar.' : 'Kurang tepat. Jawaban benar: ' + esc((wadah.querySelector('[data-h="' + k + '"]') || { getAttribute: function () { return CC.KOSONG; } }).getAttribute('data-tampil'))) + '</b>' + (s.bahas || s.pembahasan ? '<div style="margin-top:6px;white-space:pre-wrap">' + esc(s.bahas || s.pembahasan) + '</div>' : '') + '</div>';
      lanjut.disabled = false;
    }; });
  }
  lanjut.onclick = function () {
    if (i < butir.length - 1) { i++; soal(); return; }
    var tb = 0, tn = 0; Object.keys(hasil).forEach(function (cid) { tb += hasil[cid].b; tn += hasil[cid].n; });
    wadah.innerHTML = '<div class="kosong">' + ikon('centang') + '<div style="font-size:20px;font-weight:700">' + tb + ' / ' + tn + ' benar (' + persen(tb, tn) + '%)</div><div class="meta">Skor dicatat ke riwayat belajar tiap konsep.</div></div>';
    lanjut.hidden = true;
    Object.keys(hasil).reduce(function (p, cid) { return p.then(function () { return T('learning.catat', { conceptId: cid, jenis: 'kuis', skor: persen(hasil[cid].b, hasil[cid].n), catatan: hasil[cid].b + '/' + hasil[cid].n + ' benar' }); }); }, Promise.resolve()).catch(function (e) { toast(e.message, true); });
  };
  soal();
}

/* ---------------------------------------------------------------- Knowledge Hub v1.5.0 (PRD 2.3 Bab 7)
 * Beranda = kartu bidang (X/Y konsep dikuasai). Bidang = Overview, tab per jenis materi, Urutan Belajar,
 * Learning Progress. Konsep = tab "Status & bukti" + tab lama (kuis, kasus, domain, materi, memori, timeline). */
var WARNA_STATUS = ['#D7D7D3', '#E8C887', '#9FB3C8', '#6FA58C', '#144637'];
function konsepAktif() { return Store.all('concepts'); }
function bidangAktif() { return urutkan(Store.all('domains').filter(function (d) { return !CC.u.bool(d.arsip); }), function (d) { return (Number(d.urutan) || 999) + '|' + d.nama; }); }
function konsepBidang(did) { return konsepAktif().filter(function (c) { return c.domainId === did; }); }
function statusK(c) { return c.status || 'To Learn'; }
function pilStatus(c) { return c.status ? pil(c.status) : '<span class="pil garis" data-tip="Data lama belum dipindahkan ke status baru">Belum dipindah</span>'; }
function pilLevel(l) { return l ? '<span class="pil lv-' + esc(l) + '">' + esc(l) + '</span>' : ''; }
function fmtMenit(m) { m = Number(m) || 0; if (!m) return ''; return m >= 60 ? Math.floor(m / 60) + ' jam' + (m % 60 ? ' ' + (m % 60) + ' menit' : '') : m + ' menit'; }
function perluMigrasi() { return konsepAktif().filter(function (c) { return !c.status || (!c.domainId && String(c.bidang || '').trim() && String(c.bidang).trim() !== CC.KOSONG); }); }
function kartuBidangHTML(d) {
  var ks = konsepBidang(d.domainId), n = ks.filter(CC.dikuasai).length, ber = CC.konsepBerikut(konsepAktif(), d.domainId);
  var st = !ks.length ? 'Belum ada konsep' : n === ks.length ? 'Tuntas' : ks.some(function (c) { return CC.idxStatus(c.status) >= 1; }) ? 'Sedang dipelajari' : 'Belum dimulai';
  return '<a class="kartu klik kartu-bidang" href="#/pengetahuan/bidang/' + esc(d.domainId) + '"><div class="baris-atas"><h3>' + esc(d.nama) + '</h3>' + (d.kode ? '<span class="pil garis">' + esc(d.kode) + '</span>' : '') + '</div>' +
    '<div class="angka-besar">' + n + '/' + ks.length + '</div><div class="meta">Konsep dikuasai</div><div class="batang-kemajuan" style="margin:10px 0"><i style="width:' + persen(n, ks.length) + '%"></i></div>' +
    '<div class="chip-daftar">' + pil(st === 'Tuntas' ? 'Mastered' : st === 'Sedang dipelajari' ? 'Learning' : 'To Learn', st) + '</div>' +
    (ber ? '<small class="meta" style="display:block;margin-top:8px">Berikutnya: ' + esc(ber.namaBaku) + '</small>' : '') + '</a>';
}
function daftarBidang(ctx) {
  var bd = bidangAktif(), tanpa = konsepAktif().filter(function (c) { return !c.domainId; }), mg = perluMigrasi();
  var nKuis = Store.all('concept_items').filter(function (i) { return i.jenis === 'kuis'; }).length;
  var h = '<div class="g-today"><div class="kol"><div class="judul-bag">' + segmenHTML('tampil', [{ v: 'bidang', l: 'Bidang' }, { v: 'semua', l: 'Semua konsep' }], 'bidang') +
    '<p class="meta" style="margin:0">Pilih bidang yang ingin dipelajari. "Dikuasai" berarti status Understood ke atas.</p>' +
    (Sesi.principal() ? '<div class="isi-kanan"><button class="btn" data-k-baru>' + ikon('plus', 'k') + ' Konsep</button><button class="btn utama" data-b-baru>' + ikon('plus', 'k') + ' Bidang</button></div>' : '') + '</div>';
  if (mg.length && Sesi.principal()) h += '<div class="catatan peringatan" style="margin-bottom:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>' + mg.length + ' konsep lama belum dipindahkan ke struktur baru.</b><br>Bidang dan status belajar (To Learn sampai Mastered) diusulkan dari kolom bidang dan skor penguasaan lama. Anda meninjau usulannya dulu sebelum disimpan.</div><button class="btn utama" data-migrasi>Tinjau pemindahan</button></div>';
  h += bd.length || tanpa.length ? '<div class="grid-kartu">' + bd.map(kartuBidangHTML).join('') +
    (tanpa.length ? '<a class="kartu klik kartu-bidang" href="#/pengetahuan" data-tanpa><div class="baris-atas"><h3>Tanpa bidang</h3></div><div class="angka-besar">' + tanpa.length + '</div><div class="meta">Konsep belum masuk bidang mana pun</div><small class="meta" style="display:block;margin-top:10px">Buka "Semua konsep" lalu ubah bidangnya.</small></a>' : '') + '</div>'
    : '<div class="kartu"><div class="kosong">' + ikon('hub') + '<div>Belum ada bidang. Buat bidang pertama, lalu tambahkan konsep ke dalamnya.</div></div></div>';
  var berikut = bd.map(function (d) { var c = CC.konsepBerikut(konsepAktif(), d.domainId); return c ? { c: c, d: d } : null; }).filter(Boolean).slice(0, 6);
  h += '</div><div class="kol kanan"><div class="kartu-gelap"><p class="meta" style="margin:0 0 6px">Kuis acak</p><h3>' + nKuis + ' soal dari ' + konsepAktif().length + ' konsep</h3><p class="meta">Soal pilihan ganda A sampai E, skor tercatat di riwayat belajar.</p><button class="btn utama" data-kuis-acak' + (nKuis ? '' : ' disabled') + '>Mulai kuis acak</button></div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Konsep berikutnya</h2></div>' + (berikut.length ? '<div class="daftar">' + berikut.map(function (x) { return '<a class="baris klik" href="#/pengetahuan/' + x.c.conceptId + '" style="text-decoration:none;color:inherit"><span class="petak kecil p3">' + ikon('lampu', 'k') + '</span><div class="teks"><b>' + esc(x.c.namaBaku) + '</b><small>' + esc(x.d.nama) + ' · ' + statusK(x.c) + (x.c.estMenit ? ' · ' + fmtMenit(x.c.estMenit) : '') + '</small></div></a>'; }).join('') + '</div>' : '<p class="meta">Belum ada. Konsep disarankan bila belum dikuasai dan semua prasyaratnya sudah Understood.</p>') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Personal Knowledge Timeline</h2></div>' + timelineHTML(null, 8) + '</div></div></div>';
  return h;
}
function pasangDaftarBidang(ctx) {
  var el = ctx.el; pasangSegmen(el, ctx.hst);
  var kb = el.querySelector('[data-k-baru]'); if (kb) kb.onclick = function () { editKonsepBaru(''); };
  var bb = el.querySelector('[data-b-baru]'); if (bb) bb.onclick = function () { editEnt('domains', {}, { selesai: function (h) { var d = h && h.ubah && h.ubah.domains && h.ubah.domains[0]; if (d) location.hash = '#/pengetahuan/bidang/' + d.domainId; } }); };
  var mg = el.querySelector('[data-migrasi]'); if (mg) mg.onclick = bukaMigrasiKnowledge;
  var tp = el.querySelector('[data-tanpa]'); if (tp) tp.onclick = function (e) { e.preventDefault(); ctx.hst.tampil = 'semua'; ctx.hst.bidang = '__tanpa'; Router.tampilkan(true); };
  var k = el.querySelector('[data-kuis-acak]'); if (k) k.onclick = function () { mulaiKuis(Store.all('concept_items').filter(function (i) { return i.jenis === 'kuis'; })); };
}
function editKonsepBaru(did, extra) {
  editEnt('concepts', Object.assign({ domainId: did || '', jenisMateri: 'Teori', level: 'Basic' }, extra || {}), { selesai: function (h) { var c = h && h.ubah && h.ubah.concepts && h.ubah.concepts[0]; if (c) location.hash = '#/pengetahuan/' + c.conceptId; } });
}
var TAB_BIDANG = [['overview', 'Overview']].concat(CC.JENIS_MATERI.map(function (j) { return [j, j]; })).concat([['lainnya', 'Lainnya'], ['urutan', 'Urutan Belajar'], ['progress', 'Learning Progress']]);
function halBidang(ctx) {
  var d = Store.get('domains', ctx.arg[1]);
  if (!d) return '<div class="kartu"><div class="kosong">Bidang tidak ditemukan. <a href="#/pengetahuan">Kembali</a></div></div>';
  ctx._d = d;
  var ks = konsepBidang(d.domainId), semua = konsepAktif(), tab = ctx.arg[2] || 'overview', lain = ks.filter(function (c) { return CC.JENIS_MATERI.indexOf(c.jenisMateri) < 0; });
  var nProj = {}; ks.forEach(function (c) { CC.u.arr(c.projectIds).forEach(function (p) { nProj[p] = 1; }); });
  var h = '<div class="remah"><a href="#/pengetahuan">Knowledge Hub</a> / <span>' + esc(d.nama) + '</span></div>' +
    '<div class="judul-bag"><div><h2 style="font-size:26px;margin:0">' + esc(d.nama) + '</h2><p class="meta" style="margin:4px 0 0">Learning Workspace · ' + ks.length + ' konsep · ' + ks.filter(CC.dikuasai).length + ' dikuasai · ' + Object.keys(nProj).length + ' proyek terkait</p></div>' +
    (Sesi.principal() ? '<div class="isi-kanan"><button class="btn" data-b-ubah>' + ikon('ubah', 'k') + ' Ubah bidang</button><button class="btn utama" data-k-baru>' + ikon('plus', 'k') + ' Konsep</button></div>' : '') + '</div>';
  h += '<div class="tab gulir-x">' + TAB_BIDANG.filter(function (t) { return t[0] !== 'lainnya' || lain.length; }).map(function (t) { var n = CC.JENIS_MATERI.indexOf(t[0]) > -1 ? ' (' + ks.filter(function (c) { return c.jenisMateri === t[0]; }).length + ')' : t[0] === 'lainnya' ? ' (' + lain.length + ')' : ''; return '<button data-tab="' + esc(t[0]) + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + esc(t[1]) + n + '</button>'; }).join('') + '</div>';
  if (tab === 'overview') {
    var per = CC.STATUS_BELAJAR.map(function (s) { return ks.filter(function (c) { return statusK(c) === s; }).length; }), ber = CC.konsepBerikut(semua, d.domainId), perluB = ks.filter(function (c) { return CC.u.bool(c.perluBukti); });
    h += '<div class="g2"><div class="kol" style="gap:16px"><div class="kartu"><div class="judul-bag"><h2>Tujuan belajar</h2></div><div class="pra">' + nilai(d.tujuan) + '</div></div>' +
      '<div class="kartu"><div class="judul-bag"><h2>Sebaran status</h2></div><div class="bar-status">' + CC.STATUS_BELAJAR.map(function (s, i) { return per[i] ? '<i data-tip="' + s + ': ' + per[i] + '" style="flex:' + per[i] + ';background:' + WARNA_STATUS[i] + '"></i>' : ''; }).join('') + '</div><div class="chip-daftar">' + CC.STATUS_BELAJAR.map(function (s, i) { return pil(s, s + ': ' + per[i]); }).join('') + '</div></div>' +
      '<div class="kartu"><div class="judul-bag"><h2>Kelompok pembelajaran</h2></div><div class="daftar">' + CC.JENIS_MATERI.map(function (j) { var x = ks.filter(function (c) { return c.jenisMateri === j; }); return '<a class="baris klik" href="#/pengetahuan/bidang/' + esc(d.domainId) + '/' + encodeURIComponent(j) + '" style="text-decoration:none;color:inherit"><div class="teks"><b>' + j + '</b><small>' + (x.length ? esc(x.map(function (c) { return c.namaBaku; }).join(' · ')) : 'Belum ada') + '</small></div><span class="meta">' + x.filter(CC.dikuasai).length + '/' + x.length + '</span></a>'; }).join('') + '</div></div></div>' +
      '<div class="kol" style="gap:16px"><div class="kartu-gelap"><p class="meta" style="margin:0 0 6px">Konsep berikutnya (prasyarat terpenuhi)</p><h3>' + (ber ? esc(ber.namaBaku) : 'Semua konsep yang terbuka sudah dikuasai') + '</h3>' + (ber ? '<div class="chip-daftar" style="margin:8px 0 12px">' + pilLevel(ber.level) + (ber.estMenit ? '<span class="pil garis">' + fmtMenit(ber.estMenit) + '</span>' : '') + pil(statusK(ber)) + '</div><a class="btn utama" href="#/pengetahuan/' + ber.conceptId + '">Buka konsep</a>' : '') + '</div>' +
      '<div class="kartu"><div class="judul-bag"><h2>Proyek terkait</h2></div>' + (Object.keys(nProj).length ? '<div class="daftar">' + Object.keys(nProj).map(function (pid) { var p = Store.get('projects', pid); return p ? '<a class="baris klik" href="#/proyek/' + pid + '" style="text-decoration:none;color:inherit"><span class="petak kecil p1">' + ikon('folder', 'k') + '</span><div class="teks"><b>' + esc(p.nama) + '</b><small>' + esc(p.status || '') + ' · ' + ks.filter(function (c) { return CC.u.arr(c.projectIds).indexOf(pid) > -1; }).length + ' konsep</small></div></a>' : ''; }).join('') + '</div>' : '<p class="meta">Belum ada konsep bidang ini yang ditautkan ke proyek.</p>') + '</div>' +
      (perluB.length ? '<div class="kartu"><div class="judul-bag"><h2>Bukti perlu dilengkapi</h2></div><p class="meta" style="margin-top:0">Status ini berasal dari skor penguasaan lama dan belum punya bukti penerapan.</p><div class="daftar">' + perluB.map(function (c) { return '<a class="baris klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit"><div class="teks"><b>' + esc(c.namaBaku) + '</b><small>' + esc(c.status) + '</small></div>' + ikon('kanan', 'k') + '</a>'; }).join('') + '</div></div>' : '') + '</div></div>';
  } else if (tab === 'urutan') {
    var ur = CC.urutanBelajar(semua, d.domainId);
    h += '<div class="catatan" style="margin-bottom:14px">Urutan dihitung dari prasyarat, lalu urutan pilihan Anda. Konsep terkunci bila prasyaratnya belum mencapai Understood. Anda dapat menggeser urutan, selama konsep tidak berada sebelum prasyaratnya.</div>' +
      (ur.length ? '<div class="urutan">' + ur.map(function (c, i) {
        var buka = CC.terbuka(c, semua), pr = CC.u.arr(c.prasyarat).map(function (id) { var p = Store.get('concepts', id); return p ? p.namaBaku : ''; }).filter(Boolean);
        return '<div class="lgkh' + (buka ? '' : ' kunci') + (CC.dikuasai(c) ? ' tuntas' : '') + '"><a class="no" href="#/pengetahuan/' + c.conceptId + '" aria-label="Buka ' + esc(c.namaBaku) + '">' + (CC.dikuasai(c) ? '✓' : i + 1) + '</a><a href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit;min-width:0"><b>' + esc((c.level ? c.level + ' · ' : '') + c.namaBaku) + '</b><small>' + esc([c.jenisMateri, pr.length ? 'prasyarat: ' + pr.join(', ') : '', fmtMenit(c.estMenit)].filter(String).join(' · ')) + '</small></a>' +
          '<div class="chip-daftar">' + (buka ? '' : '<span class="pil garis">' + ikon('kunci', 'k') + ' Terkunci</span>') + pilStatus(c) + (Sesi.principal() ? '<button class="btn bulat kecil" data-geser="-1" data-id="' + c.conceptId + '" aria-label="Naikkan" ' + (i === 0 ? 'disabled' : '') + '>↑</button><button class="btn bulat kecil" data-geser="1" data-id="' + c.conceptId + '" aria-label="Turunkan" ' + (i === ur.length - 1 ? 'disabled' : '') + '>↓</button>' : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="kartu"><div class="kosong">Belum ada konsep di bidang ini.</div></div>');
  } else if (tab === 'progress') {
    var urp = CC.urutanBelajar(semua, d.domainId), ids = {}; ks.forEach(function (c) { ids[c.conceptId] = 1; });
    var log = urutkan(Store.all('learning').filter(function (l) { return ids[l.conceptId] && (l.jenis === 'status' || l.jenis === 'kuis' || l.jenis === 'sesi'); }), function (l) { return l.tanggal + l.sessionId; }, true).slice(0, 12);
    h += '<div class="kartu">' + tabelHTML([{ l: 'Konsep', h: function (c) { return '<b>' + esc(c.namaBaku) + '</b>'; } }, { l: 'Level', h: function (c) { return pilLevel(c.level) || nilai(''); } }, { l: 'Status', h: pilStatus }, { l: 'Self-assessment', h: function (c) { return c.selfAssess ? c.selfAssess + '/5' : nilai(''); } }, { l: 'Bukti', h: function (c) { return String(CC.u.arr(c.bukti).length); } }, { l: 'Proyek', h: function (c) { return String(CC.u.arr(c.projectIds).length); } }], urp, { per: 100, klik: function (c) { return c.conceptId; }, kosong: 'Belum ada konsep.' }) + '</div>' +
      '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Riwayat belajar terbaru</h2></div>' + (log.length ? '<div class="daftar">' + log.map(function (l) { var c = Store.get('concepts', l.conceptId); return '<div class="baris"><span class="petak kecil ' + (l.jenis === 'status' ? 'p1' : 'p2') + '">' + ikon(l.jenis === 'status' ? 'bendera' : 'lampu', 'k') + '</span><div class="teks"><b>' + esc(c ? c.namaBaku : l.conceptId) + '</b><small>' + tgl(l.tanggal) + ' · ' + esc(l.jenis === 'status' ? 'Status ' + l.catatan : l.jenis === 'kuis' ? 'Kuis, skor ' + l.skor : 'Sesi belajar' + (l.catatan ? ': ' + l.catatan : '')) + '</small></div></div>'; }).join('') + '</div>' : '<p class="meta">Belum ada riwayat. Riwayat terisi saat Anda mencatat sesi, mengerjakan kuis, atau mengubah status.</p>') + '</div>';
  } else {
    var x = tab === 'lainnya' ? lain : ks.filter(function (c) { return c.jenisMateri === tab; });
    h += x.length ? '<div class="grid-kartu">' + CC.urutanBelajar(x, d.domainId).map(function (c) { return kartuKonsepHTML(c, semua); }).join('') + '</div>' : '<div class="kartu"><div class="kosong">' + ikon('hub') + '<div>Belum ada materi ' + esc(tab === 'lainnya' ? 'tanpa jenis' : tab) + ' di bidang ini.</div></div></div>';
  }
  return h;
}
function kartuKonsepHTML(c, semua) {
  return '<a class="kartu klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit;display:grid;gap:8px;align-content:start"><div class="baris-atas"><h3>' + esc(c.namaBaku) + '</h3>' + pilStatus(c) + '</div>' +
    '<p class="meta klip3" style="margin:0">' + esc(c.penjelasan && c.penjelasan !== CC.KOSONG ? c.penjelasan : c.relevansi || '') + '</p><div class="chip-daftar">' + pilLevel(c.level) + (c.estMenit ? '<span class="pil garis">' + fmtMenit(c.estMenit) + '</span>' : '') + (CC.terbuka(c, semua) ? '' : '<span class="pil garis">' + ikon('kunci', 'k') + ' Terkunci</span>') + (CC.u.bool(c.perluBukti) ? '<span class="pil s-menunggu">Bukti perlu dilengkapi</span>' : '') + '</div></a>';
}
function pasangBidang(ctx) {
  var el = ctx.el, d = ctx._d; if (!d) return;
  el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { location.hash = '#/pengetahuan/bidang/' + d.domainId + '/' + encodeURIComponent(b.getAttribute('data-tab')); }; });
  var u = el.querySelector('[data-b-ubah]'); if (u) u.onclick = function () { editEnt('domains', d, { tanyaHapus: 'Hapus bidang ini? Bidang hanya bisa dihapus bila sudah tidak berisi konsep.', selesai: function () { if (!Store.get('domains', d.domainId)) location.hash = '#/pengetahuan'; } }); };
  var k = el.querySelector('[data-k-baru]'); if (k) k.onclick = function () { var t = decodeURIComponent(ctx.arg[2] || ''); editKonsepBaru(d.domainId, CC.JENIS_MATERI.indexOf(t) > -1 ? { jenisMateri: t } : {}); };
  el.querySelectorAll('[data-geser]').forEach(function (b) { b.onclick = function () { b.classList.add('sibuk'); T('konsep.geser', { conceptId: b.getAttribute('data-id'), arah: Number(b.getAttribute('data-geser')) }).then(function () { }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); }; });
  el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { location.hash = '#/pengetahuan/' + r.getAttribute('data-id'); }; });
}
/* tab "Status & bukti" pada halaman konsep */
function belajarHTML(c) {
  var semua = konsepAktif(), i = CC.idxStatus(c.status), pr = CC.u.arr(c.prasyarat).map(function (id) { return Store.get('concepts', id); }).filter(Boolean);
  var dibutuhkan = semua.filter(function (x) { return CC.u.arr(x.prasyarat).indexOf(c.conceptId) > -1; }), bukti = CC.u.arr(c.bukti);
  var kand = Sesi.principal() ? CC.kandidatBukti(c, { tasks: Store.all('tasks'), journal: Store.all('journal'), checkpoints: Store.all('checkpoints') }) : [];
  var amb = (Store.all('settings').filter(function (s) { return s.kunci === 'AMBANG_UNDERSTOOD'; })[0] || {}).nilai;
  var h = '<div class="g2"><div class="kol" style="gap:16px"><div class="kartu"><div class="judul-bag"><h2>Learning status</h2></div>' +
    (c.status ? '' : '<p class="catatan peringatan" style="margin-top:0">Konsep ini masih memakai skor penguasaan lama (' + (Number(c.penguasaan) || 0) + '/5). Pilih status di bawah, atau pindahkan semua sekaligus dari beranda Knowledge Hub.</p>') +
    '<div class="tangga" role="group" aria-label="Status belajar">' + CC.STATUS_BELAJAR.map(function (s, k) { return '<button type="button" data-st="' + s + '" class="' + (c.status && k === i ? 'on' : c.status && k < i ? 'lewat' : '') + '"' + (Sesi.principal() ? '' : ' disabled') + '>' + s + '</button>'; }).join('') + '</div>' +
    '<ul class="meta syarat"><li><b>Learning</b>: ada sesi belajar (otomatis saat sesi atau kuis pertama dicatat).</li><li><b>Understood</b>: penjelasan dengan kata sendiri sudah diisi' + (amb ? ', atau skor kuis konsep minimal ' + esc(amb) + '%' : '') + '.</li><li><b>Applied</b>: minimal satu bukti penerapan.</li><li><b>Mastered</b>: minimal dua bukti dari jenis berbeda.</li><li>Status boleh diturunkan kapan saja bila perlu dipelajari ulang.</li></ul>' +
    '<div class="judul-bag" style="margin-top:12px"><h2 style="font-size:15px">Self-assessment</h2></div><div class="tangga" role="group" aria-label="Self-assessment">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-sa="' + n + '" class="' + (Number(c.selfAssess) === n ? 'on' : '') + '"' + (Sesi.principal() ? '' : ' disabled') + '>' + n + '</button>'; }).join('') + '</div><small class="meta">Penilaian diri 1 sampai 5. Tidak menggantikan bukti.</small></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Prasyarat</h2></div>' + (pr.length ? '<div class="daftar">' + pr.map(function (p) { return '<a class="baris klik" href="#/pengetahuan/' + p.conceptId + '" style="text-decoration:none;color:inherit"><div class="teks"><b>' + esc(p.namaBaku) + '</b></div>' + pilStatus(p) + '</a>'; }).join('') + '</div>' : '<p class="meta">Tidak ada prasyarat.</p>') +
    (dibutuhkan.length ? '<p class="meta" style="margin:12px 0 6px">Menjadi prasyarat bagi:</p><div class="chip-daftar">' + dibutuhkan.map(function (x) { return '<a class="pil garis" href="#/pengetahuan/' + x.conceptId + '">' + esc(x.namaBaku) + '</a>'; }).join('') + '</div>' : '') + '</div></div>' +
    '<div class="kol" style="gap:16px"><div class="kartu"><div class="judul-bag"><h2>Bukti penguasaan (' + bukti.length + ')</h2>' + (Sesi.principal() ? '<div class="isi-kanan"><button class="btn" data-bukti-baru>' + ikon('plus', 'k') + ' Bukti</button></div>' : '') + '</div>' +
    (CC.u.bool(c.perluBukti) ? '<p class="catatan peringatan" style="margin-top:0">Status ' + esc(c.status) + ' berasal dari skor penguasaan lama. Lengkapi buktinya.</p>' : '') +
    (bukti.length ? '<div class="daftar">' + bukti.map(function (b) { return '<div class="baris"><span class="petak kecil p1">' + ikon('centang', 'k') + '</span><div class="teks"><b>' + esc(b.jenis) + '</b><small>' + esc(b.ket) + (b.tanggal ? ' · ' + tgl(b.tanggal) : '') + '</small></div>' + (Sesi.principal() ? '<button class="btn bulat kecil" data-bukti-hapus="' + esc(b.id) + '" aria-label="Hapus bukti">' + ikon('x', 'k') + '</button>' : '') + '</div>'; }).join('') + '</div>' : '<p class="meta">Belum ada bukti.</p>') + '</div>' +
    (kand.length ? '<div class="kartu"><div class="judul-bag"><h2>Kandidat bukti (' + kand.length + ')</h2></div><p class="meta" style="margin-top:0">Ditemukan di proyek tertaut karena menyebut nama konsep ini. Status tidak berubah sebelum Anda mengonfirmasi.</p><div class="daftar">' + kand.map(function (k, n) { return '<div class="baris"><span class="petak kecil p3">' + ikon(k.jenis === 'Tugas' ? 'cek' : 'doc', 'k') + '</span><div class="teks"><b>' + esc(k.jenis) + ' · ' + esc(namaProyek(k.projectId)) + '</b><small>' + esc(k.ket) + (k.tanggal ? ' · ' + tgl(k.tanggal) : '') + '</small></div><button class="btn kecil" data-kand-ok="' + n + '">Konfirmasi</button><button class="btn kecil" data-kand-x="' + n + '">Abaikan</button></div>'; }).join('') + '</div></div>' : '') +
    '<div class="kartu"><div class="judul-bag"><h2>Detail belajar</h2></div><div class="g2" style="gap:10px"><div><small class="meta">Bidang</small><div>' + (c.domainId && Store.get('domains', c.domainId) ? '<a href="#/pengetahuan/bidang/' + c.domainId + '">' + esc(Store.get('domains', c.domainId).nama) + '</a>' : nilai('')) + '</div></div><div><small class="meta">Jenis materi</small><div>' + nilai(c.jenisMateri) + '</div></div><div><small class="meta">Level</small><div>' + (pilLevel(c.level) || nilai('')) + '</div></div><div><small class="meta">Estimasi waktu</small><div>' + (c.estMenit ? fmtMenit(c.estMenit) : nilai('')) + '</div></div></div></div></div></div>';
  return { h: h, kand: kand };
}
function pasangBelajar(el, c, kand) {
  el.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () {
    var s = b.getAttribute('data-st'); if (s === c.status) return;
    b.classList.add('sibuk');
    T('konsep.status', { conceptId: c.conceptId, status: s }).then(function () { toast('Status: ' + s); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  }; });
  el.querySelectorAll('[data-sa]').forEach(function (b) { b.onclick = function () { T('ent.simpan', { t: 'concepts', row: { conceptId: c.conceptId, selfAssess: Number(b.getAttribute('data-sa')) } }).then(function () { toast('Self-assessment tersimpan'); }, function (e) { toast(e.message, true); }); }; });
  var bb = el.querySelector('[data-bukti-baru]'); if (bb) bb.onclick = function () { formModal({ judul: 'Tambah bukti', spes: [{ k: 'jenis', l: 'Jenis bukti', tipe: 'select', opsi: CC.JENIS_BUKTI }, { k: 'tanggal', l: 'Tanggal', tipe: 'date', bawaan: hariIni() }, { k: 'ket', l: 'Keterangan atau tautan', tipe: 'textarea', baris: 3, wajib: true }], simpan: function (d) { return T('konsep.bukti', { conceptId: c.conceptId, tambah: d }); }, pesan: 'Bukti tersimpan ✓' }); };
  el.querySelectorAll('[data-bukti-hapus]').forEach(function (b) { b.onclick = function () { Modal.konfirmasi('Hapus bukti', 'Hapus bukti ini dari konsep?', 'Hapus', true).then(function (ya) { if (ya) T('konsep.bukti', { conceptId: c.conceptId, hapus: b.getAttribute('data-bukti-hapus') }).then(function () { toast('Bukti dihapus'); }, function (e) { toast(e.message, true); }); }); }; });
  el.querySelectorAll('[data-kand-ok]').forEach(function (b) { b.onclick = function () { var k = kand[+b.getAttribute('data-kand-ok')]; T('konsep.bukti', { conceptId: c.conceptId, tambah: { jenis: k.jenis, ket: k.ket + ' (' + namaProyek(k.projectId) + ')', ref: k.ref, tanggal: k.tanggal } }).then(function () { toast('Bukti dikonfirmasi ✓'); }, function (e) { toast(e.message, true); }); }; });
  el.querySelectorAll('[data-kand-x]').forEach(function (b) { b.onclick = function () { T('konsep.bukti', { conceptId: c.conceptId, abaikan: kand[+b.getAttribute('data-kand-x')].ref }).then(function () { toast('Diabaikan'); }, function (e) { toast(e.message, true); }); }; });
}
/* migrasi data konsep lama: usulan → tinjau → simpan (cadangan otomatis di server) */
function bukaMigrasiKnowledge() {
  API.panggil('knowledge.usulan', {}).then(function (u) {
    if (!u.konsep.length) { toast('Semua konsep sudah memakai struktur baru.'); return; }
    var opsiAda = [{ v: '', l: '(bidang baru)' }].concat(u.bidangAda.map(function (d) { return { v: d.domainId, l: d.nama }; }));
    var isi = '<p class="meta" style="margin-top:0">Langkah ini memindahkan data konsep lama ke struktur Knowledge Hub. Kolom lama (bidang, jenis, skor penguasaan) tidak dihapus. Sebelum menyimpan, sistem membuat cadangan penuh, sehingga hasilnya dapat dikembalikan dari menu Cadangan.</p>' +
      (u.bidang.length ? '<h4 style="margin:12px 0 6px">1. Bidang (' + u.bidang.length + ')</h4><p class="meta" style="margin:0 0 8px">Teks bidang lama dijadikan bidang baru. Ubah namanya bila perlu, misalnya "MRO" menjadi "Aviation & MRO".</p><div class="tblwrap"><table class="tbl"><thead><tr><th>Bidang lama</th><th>Konsep</th><th>Gabung ke</th><th>Nama bidang</th><th>Kode</th></tr></thead><tbody>' +
        u.bidang.map(function (b, i) { return '<tr data-bi="' + i + '"><td>' + esc(b.teks) + '</td><td>' + b.jumlah + '</td><td><select class="saring" data-f="domainId">' + opsiAda.map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === b.domainId ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select></td><td><input class="saring" data-f="nama" value="' + esc(b.nama) + '" aria-label="Nama bidang" style="width:190px"></td><td><input class="saring" data-f="kode" value="' + esc(b.kode) + '" aria-label="Kode" style="width:80px"></td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      '<h4 style="margin:16px 0 6px">' + (u.bidang.length ? '2' : '1') + '. Status dan jenis materi (' + u.konsep.length + ' konsep)</h4><p class="meta" style="margin:0 0 8px">Usulan dari skor penguasaan: 0 = To Learn, 1 dan 2 = Learning, 3 = Understood, 4 = Applied, 5 = Mastered. Applied dan Mastered tanpa bukti diberi tanda "bukti perlu dilengkapi".</p>' +
      '<div class="tblwrap" style="max-height:46vh;overflow:auto"><table class="tbl"><thead><tr><th>Konsep</th><th>Bidang lama</th><th>Penguasaan</th><th>Status</th><th>Jenis materi</th></tr></thead><tbody>' +
      u.konsep.map(function (k, i) { return '<tr data-ki="' + i + '"><td><b>' + esc(k.namaBaku) + '</b>' + (k.jenis ? '<br><small class="meta">' + esc(k.jenis) + '</small>' : '') + '</td><td>' + nilai(k.bidang) + '</td><td>' + (k.penguasaan === '' ? nilai('') : k.penguasaan + '/5') + '</td><td><select class="saring" data-f="status"' + (k.sudahBerstatus ? ' disabled' : '') + '>' + CC.STATUS_BELAJAR.map(function (s) { return '<option' + (s === k.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td><td><select class="saring" data-f="jenisMateri"><option value="">(belum)</option>' + CC.JENIS_MATERI.map(function (s) { return '<option' + (s === k.jenisMateri ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table></div>';
    var m = Modal.buka({ judul: 'Pindahkan data konsep lama', lebar: true, isi: isi, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan pemindahan</button>' });
    m.el.querySelector('[data-simpan]').onclick = function () {
      var bidang = u.bidang.map(function (b, i) { var tr = m.el.querySelector('[data-bi="' + i + '"]'); return { teks: b.teks, domainId: tr.querySelector('[data-f=domainId]').value, nama: tr.querySelector('[data-f=nama]').value.trim(), kode: tr.querySelector('[data-f=kode]').value.trim() }; });
      var kosong = bidang.filter(function (b) { return !b.domainId && !b.nama; }); if (kosong.length) { toast('Isi nama bidang untuk "' + kosong[0].teks + '".', true); return; }
      var konsep = u.konsep.map(function (k, i) { var tr = m.el.querySelector('[data-ki="' + i + '"]'); return { conceptId: k.conceptId, status: tr.querySelector('[data-f=status]').value, jenisMateri: tr.querySelector('[data-f=jenisMateri]').value }; });
      var tb = this; tb.classList.add('sibuk');
      T('knowledge.migrasi', { bidang: bidang, konsep: konsep }).then(function (h) { m.tutup(); var r = h.ringkas || {}; toast(r.bidangBaru + ' bidang dibuat, ' + r.konsep + ' konsep dipindahkan. Cadangan: ' + r.cadangan); }, function (e) { tb.classList.remove('sibuk'); toast(e.message, true); });
    };
  }, function (e) { toast(e.message, true); });
}

/* ------------------------------------------------ Research Library */
Halaman.pustaka = {
  judul: 'Research Library',
  render: function (ctx) {
    var hst = ctx.hst, v = hst.ver || '', rs = hst.baca || '', pid = hst.proyek || '', q = hst.q || '', tampil = hst.tampil || 'daftar', ar = hst.arsip === '1';
    var link = {}; Store.all('project_papers').forEach(function (l) { (link[l.paperId] = link[l.paperId] || []).push(l.projectId); });
    var d = Store.all('papers').filter(function (p) { return (ar ? CC.u.bool(p.arsip) : !CC.u.bool(p.arsip)) && (!v || (p.verification || 'belum') === v) && (!rs || p.readStatus === rs) && (!pid || (link[p.paperId] || []).indexOf(pid) > -1) && cocokTeks(q, [p.title, p.citation, p.authors, p.doi, p.venue, p.method].concat(CC.u.arr(p.tags))); });
    var h = '<div class="judul-bag">' + segmenHTML('tampil', [{ v: 'daftar', l: 'Daftar' }, { v: 'matrix', l: 'Literature Matrix' }], tampil) + saringHTML('proyek', [{ v: '', l: 'Semua proyek' }].concat(opsiProyek()), pid, 'Proyek') + saringHTML('ver', [{ v: '', l: 'Semua verifikasi' }].concat(CC.VERIFIKASI), v, 'Verifikasi') + saringHTML('baca', ['', 'Belum dibaca', 'Sedang dibaca', 'Sudah dibaca'].map(function (x) { return { v: x, l: x || 'Semua status baca' }; }), rs, 'Status baca') + saringHTML('arsip', [{ v: '', l: 'Aktif' }, { v: '1', l: 'Arsip' }], hst.arsip, 'Arsip') +
      '<input class="saring" data-cari-lokal="q" value="' + esc(q) + '" placeholder="Judul, penulis, DOI…" aria-label="Cari paper" style="width:170px"><div class="isi-kanan"><button class="btn" data-xlsx>' + ikon('unduh', 'k') + ' Excel</button>' + (Sesi.principal() ? '<button class="btn utama" data-baru>' + ikon('plus', 'k') + ' Paper</button>' : '') + '</div></div>';
    var kol = tampil === 'matrix' ? KOLOM_MATRIX.map(function (k) { return { l: k[1], k: k[0], h: function (p) { return k[0] === 'verification' ? pil(p.verification || 'belum') : '<div style="max-width:260px;white-space:normal">' + esc(Array.isArray(p[k[0]]) ? p[k[0]].join(', ') : p[k[0]]) + '</div>'; } }; })
      : [{ l: 'Paper', nilai: function (p) { return p.citation || p.title; }, h: function (p) { return '<b>' + esc(p.citation || CC.KOSONG) + '</b><br><span style="white-space:normal">' + esc(p.title) + '</span>'; } },
        { l: 'Tahun', k: 'year' }, { l: 'Venue', k: 'venue' },
        { l: 'Proyek', nilai: function (p) { return (link[p.paperId] || []).length; }, h: function (p) { return (link[p.paperId] || []).map(function (x) { return '<span class="pil garis">' + esc(namaProyek(x)) + '</span>'; }).join(' '); } },
        { l: 'Baca', k: 'readStatus' }, { l: 'Verifikasi', nilai: function (p) { return p.verification; }, h: function (p) { return pil(p.verification || 'belum'); } }];
    ctx._d = d; ctx._kol = kol;
    var jml = { belum: 0, sebagian: 0, terverifikasi: 0 }; Store.all('papers').forEach(function (p) { if (!CC.u.bool(p.arsip)) jml[p.verification || 'belum'] = (jml[p.verification || 'belum'] || 0) + 1; });
    h += '<div class="g3" style="margin-bottom:16px">' + [['Terverifikasi', jml.terverifikasi, 'centang', 'p1'], ['Sebagian', jml.sebagian, 'jam', 'p2'], ['Belum diverifikasi', jml.belum, 'awas', 'p4']].map(function (x) { return '<div class="kartu rapat stat"><div><div class="lbl">' + x[0] + '</div><div class="angka">' + x[1] + '</div></div><span class="petak ' + x[3] + '">' + ikon(x[2]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="kartu">' + tabelHTML(kol, urutTabel(d, kol, hst, 'pp'), { hal: hst.pp_hal, urut: hst.pp_urut, turun: hst.pp_turun, per: 30, klik: function (p) { return p.paperId; }, kosong: 'Tidak ada paper pada saringan ini.' }) + '</div>';
    if (ctx.arg[0]) setTimeout(function () { if (!ctx.basi()) detailPaper(ctx.arg[0]); }, 0);
    return h;
  },
  pasang: function (ctx) {
    var el = ctx.el; pasangSegmen(el, ctx.hst); pasangSaring(el, ctx.hst); pasangTabel(el, ctx.hst, 'pp');
    el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { detailPaper(r.getAttribute('data-id')); }; });
    var b = el.querySelector('[data-baru]'); if (b) b.onclick = function () { editEnt('papers', { verification: 'belum' }, { judul: 'Paper baru', atas: '<p class="meta">Isi yang Anda ketahui saja. Kolom kosong tetap kosong, tidak diisi tebakan.</p>' }); };
    el.querySelector('[data-xlsx]').onclick = function () { eksporMatrix(ctx.hst.proyek || '', ctx._d); };
  }
};
var KOLOM_MATRIX = [['citation', 'Sitasi'], ['title', 'Judul'], ['year', 'Tahun'], ['venue', 'Venue'], ['doi', 'DOI'], ['problem', 'Masalah'], ['method', 'Metode'], ['theory', 'Teori'], ['findings', 'Temuan'], ['gap', 'Gap'], ['limitations', 'Keterbatasan'], ['context', 'Konteks'], ['scope', 'Lingkup'], ['tags', 'Tag'], ['verification', 'Verifikasi']];
function detailPaper(id) {
  var p = Store.get('papers', id); if (!p) return;
  var l = Store.all('project_papers').filter(function (x) { return x.paperId === id; });
  var m = Modal.buka({ judul: p.citation || 'Detail paper', lebar: true,
    kaki: (Sesi.principal() ? '<button class="btn" data-tautkan style="margin-right:auto">' + ikon('tautan', 'k') + ' Tautkan ke proyek</button><button class="btn utama" data-ubah>' + ikon('ubah', 'k') + ' Ubah</button>' : '') + '<button class="btn" data-tutup>Tutup</button>',
    isi: '<h3 style="margin:0 0 6px">' + esc(p.title) + '</h3><p class="meta">' + esc([p.authors, p.year, p.venue, [p.volume && 'Vol. ' + p.volume, p.issue && 'No. ' + p.issue, p.pages].filter(Boolean).join(', ')].filter(String).join(' · ')) + '</p>' +
      '<p>' + pil(p.verification || 'belum') + (p.verification === 'terverifikasi' ? ' <small class="meta">' + tgl(p.verifiedAt) + ' · ' + esc(p.verifiedSource) + '</small>' : '') + (p.readStatus ? ' ' + pil(p.readStatus === 'Sudah dibaca' ? 'selesai' : 'berjalan', p.readStatus) : '') + (p.doi ? ' <a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">doi:' + esc(p.doi) + '</a>' : '') + (p.url ? ' <a href="' + esc(p.url) + '" target="_blank" rel="noopener">Tautan</a>' : '') + '</p>' +
      '<div class="g2">' + [['Masalah', p.problem], ['Metode', p.method], ['Teori', p.theory], ['Temuan', p.findings], ['Gap', p.gap], ['Keterbatasan', p.limitations], ['Konteks', p.context], ['Lingkup', p.scope]].map(function (x) { return '<div><small class="meta">' + x[0] + '</small><div class="pra">' + nilai(x[1]) + '</div></div>'; }).join('') + '</div>' +
      (p.summary ? '<div style="margin-top:12px"><small class="meta">Ringkasan</small><div class="pra">' + esc(p.summary) + '</div></div>' : '') +
      '<h4 style="margin:16px 0 6px">Dipakai di proyek (Cross-Project Memory)</h4>' + (l.length ? '<div class="daftar">' + l.map(function (x) { return '<a class="baris klik" href="#/proyek/' + x.projectId + '/literatur" style="text-decoration:none;color:inherit"><span class="petak kecil p1">' + ikon('folder', 'k') + '</span><div class="teks"><b>' + esc(namaProyek(x.projectId)) + '</b><small>' + esc([x.role, x.theme, CC.u.bool(x.inSota) ? 'SOTA' : ''].filter(String).join(' · ')) + '</small></div></a>'; }).join('') + '</div>' : '<p class="meta">Belum ditautkan ke proyek.</p>') });
  m.el.querySelectorAll('a[href^="#/"]').forEach(function (a) { a.addEventListener('click', function () { m.tutup(); }); });
  var u = m.el.querySelector('[data-ubah]'); if (u) u.onclick = function () { m.tutup(); editEnt('papers', p, { tanyaHapus: 'Paper diarsipkan, tidak dihapus.' }); };
  var t = m.el.querySelector('[data-tautkan]'); if (t) t.onclick = function () { m.tutup(); formModal({ judul: 'Tautkan ke proyek', spes: [{ k: 'projectId', l: 'Proyek', tipe: 'select', opsi: opsiProyek(), penuh: true }].concat(SPES.project_papers()), simpan: function (d) { d.paperId = p.paperId; return T('paper.tautkan', d); }, pesan: 'Ditautkan ✓' }); };
  if (/^#\/pustaka\//.test(location.hash)) history.replaceState(null, '', '#/pustaka');
}
/* Literature Matrix: papers + project_papers → Excel */
function eksporMatrix(pid, daftar) {
  var l = Store.all('project_papers').filter(function (x) { return !pid || x.projectId === pid; });
  var papers = daftar || Store.all('papers').filter(function (p) { return !pid || l.some(function (x) { return x.paperId === p.paperId; }); });
  var kp = KOLOM_MATRIX.map(function (k) { return k[1]; }).concat(['Proyek', 'Peran', 'Tema', 'Kaitan RQ', 'Kontribusi pada gap', 'Pembeda', 'Konsep terkait', 'SOTA']);
  var baris = [];
  papers.forEach(function (p) {
    var dasar = KOLOM_MATRIX.map(function (k) { var v = p[k[0]]; return Array.isArray(v) ? v.join(', ') : v; });
    var lp = l.filter(function (x) { return x.paperId === p.paperId; });
    if (!lp.length) baris.push(dasar.concat(['', '', '', '', '', '', '', '']));
    lp.forEach(function (x) { baris.push(dasar.concat([namaProyek(x.projectId), x.role, x.theme, x.rqLink, x.contributionToGap, x.differentiation, x.relatedConcept, CC.u.bool(x.inSota) ? 'Ya' : 'Tidak'])); });
  });
  Ekspor.unduh('Literature_Matrix' + (pid ? '_' + namaProyek(pid) : '') + '.xlsx', Ekspor.xlsx([{ nama: 'Literature Matrix', kolom: kolomIndeks(kp), baris: baris }]));
}

function kolomIndeks(label) { return label.map(function (l, i) { return { l: l, v: function (r) { return r[i]; } }; }); }
