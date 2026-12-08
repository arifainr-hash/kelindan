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
  render: function (ctx) { return ctx.arg[0] ? detailKonsep(ctx) : daftarKonsep(ctx); },
  pasang: function (ctx) { if (ctx.arg[0]) pasangKonsep(ctx); else pasangDaftarKonsep(ctx); }
};
function daftarKonsep(ctx) {
  var hst = ctx.hst, bid = hst.bidang || '', q = hst.q || '', semua = Store.all('concepts');
  var bidang = []; semua.forEach(function (c) { if (c.bidang && bidang.indexOf(c.bidang) < 0) bidang.push(c.bidang); }); bidang.sort();
  var d = urutkan(semua.filter(function (c) { return (!bid || c.bidang === bid) && cocokTeks(q, [c.namaBaku, c.bidang, c.jenis].concat(CC.u.arr(c.alias))); }), function (c) { return c.namaBaku; });
  /* learning track: penguasaan terendah, dipakai proyek aktif, jarang dipelajari */
  var terakhir = {}; Store.all('learning').forEach(function (l) { if (!terakhir[l.conceptId] || l.tanggal > terakhir[l.conceptId]) terakhir[l.conceptId] = l.tanggal; });
  var track = urutkan(semua.filter(function (c) { return (Number(c.penguasaan) || 0) < 4; }), function (c) { return (Number(c.penguasaan) || 0) * 1000 - CC.u.arr(c.projectIds).length * 10 + (terakhir[c.conceptId] ? 1 : 0); }).slice(0, 5);
  var nKuis = Store.all('concept_items').filter(function (i) { return i.jenis === 'kuis'; }).length;
  var h = '<div class="g-today"><div class="kol"><div class="judul-bag">' + saringHTML('bidang', [{ v: '', l: 'Semua bidang' }].concat(bidang), bid, 'Bidang') + '<input class="saring" data-cari-lokal="q" value="' + esc(q) + '" placeholder="Cari konsep atau alias…" aria-label="Cari konsep" style="width:200px"><div class="isi-kanan"><button class="btn utama" data-k-baru>' + ikon('plus', 'k') + ' Konsep</button></div></div>';
  h += d.length ? '<div class="g2">' + d.map(function (c) { var np = CC.u.arr(c.projectIds).length; return '<a class="kartu klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit;display:grid;gap:10px"><div class="baris"><span class="petak p2">' + ikon('hub') + '</span><div class="teks"><b>' + esc(c.namaBaku) + '</b><small>' + esc([c.bidang, c.jenis].filter(String).join(' · ') || CC.KOSONG) + '</small></div></div>' + levelHTML(c.penguasaan) + '<small class="meta">' + np + ' proyek · ' + butirKonsep(c.conceptId, 'kuis').length + ' soal kuis' + (CC.u.arr(c.alias).length ? ' · alias: ' + esc(CC.u.arr(c.alias).join(', ')) : '') + '</small></a>'; }).join('') + '</div>' : '<div class="kartu"><div class="kosong">' + ikon('hub') + '<div>Belum ada konsep.</div></div></div>';
  h += '</div><div class="kol kanan"><div class="kartu-gelap"><p class="meta" style="margin:0 0 6px">Kuis acak</p><h3>' + nKuis + ' soal dari ' + semua.length + ' konsep</h3><p class="meta">Soal pilihan ganda A sampai E, skor tercatat di riwayat belajar.</p><button class="btn utama" data-kuis-acak' + (nKuis ? '' : ' disabled') + '>Mulai kuis acak</button></div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Learning Track</h2></div>' + (track.length ? '<div class="daftar">' + track.map(function (c) { return '<a class="baris klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit"><span class="petak kecil p3">' + ikon('lampu', 'k') + '</span><div class="teks"><b>' + esc(c.namaBaku) + '</b><small>Penguasaan ' + (Number(c.penguasaan) || 0) + '/5 · ' + (terakhir[c.conceptId] ? 'terakhir ' + tgl(terakhir[c.conceptId]) : 'belum pernah dipelajari') + '</small></div></a>'; }).join('') + '</div>' : '<p class="meta">Semua konsep sudah dikuasai (≥ 4).</p>') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Personal Knowledge Timeline</h2></div>' + timelineHTML(null, 8) + '</div></div></div>';
  return h;
}
function pasangDaftarKonsep(ctx) {
  var el = ctx.el; pasangSaring(el, ctx.hst);
  el.querySelector('[data-k-baru]').onclick = function () { editEnt('concepts', { penguasaan: 0 }, { selesai: function (h) { var id = h && h.ubah && h.ubah.concepts && h.ubah.concepts[0].conceptId; if (id) location.hash = '#/pengetahuan/' + id; } }); };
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
  var tab = ctx.arg[1] || 'ringkas', tabs = [['ringkas', 'Ringkasan'], ['kuis', 'Kuis (' + butirKonsep(c.conceptId, 'kuis').length + ')'], ['kasus', 'Kasus (' + butirKonsep(c.conceptId, 'kasus').length + ')'], ['domain', 'Domain'], ['materi', 'Materi'], ['memori', 'Cross-Project Memory'], ['lini', 'Timeline']];
  var h = '<a class="tautan-kecil" href="#/pengetahuan">' + ikon('kiri', 'k') + ' Semua konsep</a><div class="kartu" style="margin-top:10px"><div class="baris" style="flex-wrap:wrap"><span class="petak p2">' + ikon('hub') + '</span><div class="teks"><h2 style="font-size:22px;font-weight:600;margin:0">' + esc(c.namaBaku) + '</h2><small>' + esc([c.jenis, c.bidang].filter(String).join(' · ')) + (CC.u.arr(c.alias).length ? ' · alias: ' + esc(CC.u.arr(c.alias).join(', ')) : '') + '</small></div><div style="width:160px">' + levelHTML(c.penguasaan) + '<small class="meta">Penguasaan ' + (Number(c.penguasaan) || 0) + '/5</small></div><button class="btn" data-ubah>' + ikon('ubah', 'k') + ' Ubah</button><button class="btn" data-sesi>' + ikon('lampu', 'k') + ' Catat sesi belajar</button></div></div>';
  h += '<div class="tab gulir-x">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>';
  if (tab === 'ringkas') h += '<div class="g2"><div class="kartu"><div class="judul-bag"><h2>Penjelasan</h2></div><div class="pra">' + nilai(c.penjelasan) + '</div></div><div class="kol" style="gap:16px">' + [['Kritik', c.kritik], ['Relevansi', c.relevansi], ['Rujukan', c.rujukan]].map(function (x) { return '<div class="kartu rapat"><small class="meta">' + x[0] + '</small><div class="pra">' + nilai(x[1]) + '</div></div>'; }).join('') + '</div></div>';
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
  el.querySelector('[data-ubah]').onclick = function () { editEnt('concepts', c, { permanen: true, tanyaHapus: 'Hapus konsep beserta soal, kasus, dan materinya?', selesai: function () { if (!Store.get('concepts', c.conceptId)) location.hash = '#/pengetahuan'; } }); };
  el.querySelector('[data-sesi]').onclick = function () { formModal({ judul: 'Catat sesi belajar', spes: [{ k: 'tanggal', l: 'Tanggal', tipe: 'date', bawaan: hariIni() }, { k: 'penguasaan', l: 'Penguasaan sekarang (0–5)', tipe: 'number', bawaan: c.penguasaan }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 3 }], simpan: function (d) { d.conceptId = c.conceptId; d.jenis = 'sesi'; return T('learning.catat', d); } }); };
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
