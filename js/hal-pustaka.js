/* ============================================================================
 * KELINDAN · Research Library v1.7.0 (PRD 2.3 Bab 8): mulai dari topik.
 * Pola "Peta & Tracking Paper Riset" dari demo V2: peta topik per status baca, sebaran tahun terbit,
 * subtopik berjenjang (pemisah ">"), lembar ekstraksi, Mind Map 6 sudut pandang, Paper Map
 * (hubungan berjenis dan beralasan), State of the Art, sintesis berversi, ide penelitian, impor CSV.
 * Semua aturan (status baca, hak akses per topik, duplikat) diputuskan server; tampilan hanya mencerminkan.
 * ==========================================================================*/
var WARNA_BACA = { 'To Read': '#C9CFCB', 'Reading': '#D9A441', 'Extracted': '#2A8C84', 'Synthesized': '#2E5E4E' };
var JENIS_TEPI = { 'Sitasi': '#2E5E4E', 'Fondasi ke lanjutan': '#C08A2E', 'Metode sama': '#7A5FB0', 'Variabel sama': '#2A8C84', 'Kata kunci sama': '#A3A3AD' };
var WARNA_P = { P1: '#144637', P2: '#2E5E4E', P3: '#6FA58C', P4: '#7A5FB0', P5: '#A3A3AD' };
var LENSA = [{ v: 'subtopik', l: 'Subtopik' }, { v: 'tagTeori', l: 'Teori' }, { v: 'kategoriMetode', l: 'Metode' }, { v: 'tagMasalah', l: 'Masalah' }, { v: 'tagTemuan', l: 'Temuan' }, { v: 'tagGap', l: 'Gap' }];
var TAB_TOPIK = [{ v: 'overview', l: 'Overview' }, { v: 'semua', l: 'Papers' }, { v: 'prioritas', l: 'Priority Papers' }, { v: 'ruang', l: 'Mind Map' }, { v: 'peta', l: 'Paper Map' }, { v: 'matriks', l: 'State of the Art' }, { v: 'sintesis', l: 'Synthesis & Ideas' }];
var Lib = { prio: '', baca: '', q: '', baru: false, tutup: {}, lensa: 'subtopik', simpul: '', simpulLabel: '', simpulIds: null, tampilPaper: true, fokus: '', tepi: { 'Sitasi': 1, 'Fondasi ke lanjutan': 1, 'Metode sama': 1, 'Variabel sama': 1, 'Kata kunci sama': 1 }, _idx: null, _p: null };

/* ---- indeks relasi (dibangun ulang hanya bila Store berubah) */
function petaLib() {
  if (Lib._idx === Store.idx && Lib._p) return Lib._p;
  var x = { pt: {}, tp: {}, tProyek: {}, tepi: [] };
  Store.all('relations').forEach(function (r) {
    if (r.dariJenis === 'papers' && r.keJenis === 'topics') { (x.pt[r.keId] = x.pt[r.keId] || {})[r.dariId] = r; (x.tp[r.dariId] = x.tp[r.dariId] || []).push(r); }
    else if (r.dariJenis === 'topics' && r.keJenis === 'projects') (x.tProyek[r.dariId] = x.tProyek[r.dariId] || []).push(r.keId);
    else if (r.dariJenis === 'papers' && r.keJenis === 'papers') x.tepi.push(r);
  });
  Lib._idx = Store.idx; Lib._p = x; return x;
}
function topikUrut() { return urutkan(Store.all('topics').filter(function (t) { return !CC.u.bool(t.arsip); }), function (t) { return (1000 + (Number(t.urutan) || 999)) + '|' + t.nama; }); }
function paperAktif() { return Store.all('papers').filter(function (p) { return !CC.u.bool(p.arsip); }); }
function paperTopik(tid) { var m = petaLib().pt[tid] || {}; return paperAktif().filter(function (p) { return m[p.paperId]; }); }
function peranDi(pid, tid) { var r = (petaLib().pt[tid] || {})[pid]; return r ? r.peran || '' : ''; }
function topikPaper(pid) { return (petaLib().tp[pid] || []).map(function (r) { return Store.get('topics', r.keId); }).filter(Boolean); }
function ada(v) { var s = String(v === undefined || v === null ? '' : v).trim(); return s !== '' && s !== CC.KOSONG; }
function jalur(s) { return String(s || '').split('>').map(function (x) { return x.trim(); }).filter(Boolean); }
function sitasi(p) { if (ada(p.citation)) return p.citation; var au = String(p.authors || '').replace(CC.KOSONG, ''), satu = au.split(';')[0].split(',')[0].trim(); return (satu || 'Tanpa penulis') + (au.indexOf(';') > -1 ? ' dkk.' : '') + ' (' + (p.year || 't.t.') + ')'; }
function labelPendek(p) { var s = sitasi(p); return s.length > 18 ? s.slice(0, 17) + '…' : s; }
function statusB(p) { return p.statusBaca || 'To Read'; }
function pilBaca(p) { return p.statusBaca ? pil('x', p.statusBaca).replace('s-x', 'st-' + p.statusBaca.toLowerCase().replace(' ', '-')) : '<span class="pil garis" data-tip="Data lama belum dipindahkan">Belum dipindah</span>'; }
function pilPrio(k) { return k ? '<span class="pil prio-' + k + '">' + k + '</span>' : '<span class="pil garis">P?</span>'; }
function labelPrio(k) { return k ? k + ' ' + CC.PERAN_PAPER[k] : 'Peran belum ditetapkan'; }
function batangBaca(ps, lebar) {
  var hit = function (s) { return ps.filter(function (p) { return statusB(p) === s; }).length; };
  return '<span class="batang-baca" style="width:' + (typeof lebar === 'string' ? lebar : (lebar || 72) + 'px') + '" role="img" aria-label="' + CC.STATUS_BACA.map(function (s) { return s + ' ' + hit(s); }).join(', ') + '">' + CC.STATUS_BACA.map(function (s) { var k = hit(s); return k ? '<i style="flex:' + k + ';background:' + WARNA_BACA[s] + '"></i>' : ''; }).join('') + '</span>';
}
function legendaBaca() { return '<div class="legenda" style="margin:0 0 10px">' + CC.STATUS_BACA.map(function (s) { return '<span class="meta"><i class="titik" style="border-radius:2px;margin-right:5px;background:' + WARNA_BACA[s] + '"></i>' + s + '</span>'; }).join('') + '</div>'; }
function tabHTML(opsi, aktif) { return '<div class="tab gulir-x" role="tablist" style="margin-bottom:14px">' + opsi.map(function (o) { return '<button role="tab" data-tab="' + o.v + '"' + (o.v === aktif ? ' class="on" aria-selected="true"' : '') + '>' + esc(o.l) + '</button>'; }).join('') + '</div>'; }
function bolehTulisSuatuTopik() { return Sesi.principal() || topikUrut().some(function (t) { return bolehTulisTopikKu(t.topicId); }); }

/* ------------------------------------------------ halaman */
Halaman.pustaka = {
  judul: 'Research Library',
  render: function (ctx) {
    var a = ctx.arg[0];
    if (a && Store.get('topics', a)) { ctx._tid = a; return halTopik(ctx, a); }
    if (a && Store.get('papers', a)) setTimeout(function () { if (!ctx.basi()) bukaPaper(a); }, 0);
    return (ctx.hst.lihat === 'semua' ? semuaPaperHTML(ctx) : berandaLib(ctx));
  },
  pasang: function (ctx) {
    var el = ctx.el; pasangSegmen(el, ctx.hst); pasangSaring(el, ctx.hst);
    el.querySelectorAll('[data-topik]').forEach(function (k) { var f = function () { location.hash = '#/pustaka/' + k.getAttribute('data-topik'); }; k.onclick = f; k.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
    el.querySelectorAll('[data-paper]').forEach(function (r) { r.onclick = function (e) { e.stopPropagation(); bukaPaper(r.getAttribute('data-paper'), ctx._tid); }; });
    var q = function (s) { return el.querySelector(s); };
    if (q('[data-impor]')) q('[data-impor]').onclick = function () { imporCSV(ctx._tid || ''); };
    if (q('[data-topik-baru]')) q('[data-topik-baru]').onclick = function () { editTopik({}); };
    if (q('[data-paper-baru]')) q('[data-paper-baru]').onclick = function () { lembarEkstraksi(null, ctx._tid); };
    if (q('[data-migrasi-lib]')) q('[data-migrasi-lib]').onclick = bukaMigrasiLibrary;
    if (ctx._tid) pasangTopik(ctx);
    else if (ctx.hst.lihat === 'semua') {
      pasangTabel(el, ctx.hst, 'pp');
      el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { bukaPaper(r.getAttribute('data-id')); }; });
      if (q('[data-xlsx]')) q('[data-xlsx]').onclick = function () { eksporMatrix(ctx.hst.proyek || '', ctx._d); };
    }
  }
};
function kepalaLib(sub, tombol) {
  return '<div class="judul-bag" style="align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:220px"><p class="meta" style="margin:0">' + sub + '</p></div><div class="isi-kanan">' + tombol + '</div></div>';
}
function tombolLib(tid) {
  var bisa = tid ? bolehTulisTopikKu(tid) : bolehTulisSuatuTopik();
  return (bisa ? '<button class="btn" data-impor>' + ikon('unggah', 'k') + ' Impor CSV</button><button class="btn' + (tid ? ' utama' : '') + '" data-paper-baru>' + ikon('plus', 'k') + ' Paper</button>' : '') + (Sesi.principal() && !tid ? '<button class="btn utama" data-topik-baru>' + ikon('plus', 'k') + ' Topik baru</button>' : '');
}

/* ---- beranda: semua topik */
function berandaLib(ctx) {
  var ps = paperAktif(), tp = topikUrut(), bertahun = ps.filter(function (p) { return Number(p.year) > 0; }), th = new Date().getFullYear();
  var h = bannerMigrasiLibrary();
  h += '<div class="judul-bag">' + segmenHTML('lihat', [{ v: '', l: 'Topik' }, { v: 'semua', l: 'Semua paper' }], ctx.hst.lihat || '') + '<div class="isi-kanan">' + tombolLib('') + '</div></div>';
  h += '<p class="meta" style="margin:-4px 0 14px">My Research Topics: apa yang diketahui literatur, dikelompokkan per topik dan subtopik.' + (Sesi.principal() ? '' : ' Anda melihat topik tempat Anda menjadi anggota dan topik yang terhubung ke proyek Anda.') + '</p>';
  var kpi = [['Total paper', ps.length, ''], ['To Read', ps.filter(function (p) { return statusB(p) === 'To Read'; }).length, ''], ['Reading', ps.filter(function (p) { return p.statusBaca === 'Reading'; }).length, ''], ['Extracted atau lebih', ps.filter(function (p) { return p.statusBaca === 'Extracted' || p.statusBaca === 'Synthesized'; }).length, 'termasuk yang sudah disintesis'], ['Terbit 2021 ke atas', bertahun.length ? Math.round(100 * bertahun.filter(function (p) { return Number(p.year) >= 2021; }).length / bertahun.length) + '%' : CC.KOSONG, 'dari ' + bertahun.length + ' paper bertahun']];
  h += '<div class="g5" style="margin-bottom:18px">' + kpi.map(function (k) { return '<div class="kartu rapat stat"><div><div class="lbl">' + k[0] + '</div><div class="angka">' + k[1] + '</div>' + (k[2] ? '<div class="meta" style="font-size:11.5px">' + k[2] + '</div>' : '') + '</div></div>'; }).join('') + '</div>';
  if (!tp.length) return h + '<div class="kartu"><div class="kosong">' + ikon('library') + '<div>Belum ada topik riset.' + (Sesi.principal() ? ' Buat topik pertama, atau jalankan pemindahan data Library lama bila tersedia.' : '') + '</div></div></div>';
  var maks = Math.max.apply(null, tp.map(function (t) { return paperTopik(t.topicId).length; }).concat([1]));
  h += '<div class="kartu"><div class="judul-bag"><h2>Peta topik</h2></div><p class="meta" style="margin-top:0">Jumlah paper per topik menurut status baca. Klik baris untuk membuka topik.</p>' + legendaBaca() + '<div class="daftar">' + tp.map(function (t) {
    var pt = paperTopik(t.topicId);
    return '<div class="baris klik" data-topik="' + t.topicId + '" tabindex="0"><div class="teks" style="flex:0 1 42%;min-width:0"><b>' + esc(t.kode + ' · ' + t.nama) + '</b></div><div style="flex:1 1 50%;min-width:0;display:flex;align-items:center;gap:8px">' + batangBaca(pt, Math.max(4, Math.round(pt.length / maks * 85)) + '%') + '<span class="meta">' + pt.length + '</span></div></div>';
  }).join('') + '</div></div>';
  var thMaks = Math.max(th, Math.max.apply(null, ps.map(function (p) { return Number(p.year) || 0; }))), kol = ['≤2020']; for (var y = 2021; y <= thMaks; y++) kol.push(String(y)); kol.push('Tanpa tahun');
  var sel = function (p) { var t = Number(p.year); return !(t > 0) ? 'Tanpa tahun' : t <= 2020 ? '≤2020' : String(t); };
  var mat = tp.map(function (t) { var r = {}; kol.forEach(function (k) { r[k] = 0; }); paperTopik(t.topicId).forEach(function (p) { r[sel(p)]++; }); return { t: t, r: r }; });
  var mx = Math.max.apply(null, mat.map(function (m) { return Math.max.apply(null, kol.map(function (k) { return m.r[k]; })); }).concat([1]));
  h += '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Sebaran tahun terbit per topik</h2></div><p class="meta" style="margin-top:0">Makin pekat sel, makin banyak paper. Kolom ≤2020 membantu memantau porsi rujukan yang lebih lama dari lima tahun terakhir.</p><div class="tblwrap"><table class="tbl panas"><thead><tr><th>Topik</th>' + kol.map(function (k) { return '<th class="num">' + k + '</th>'; }).join('') + '<th class="num">Jumlah</th></tr></thead><tbody>' +
    mat.map(function (m) { var tot = 0; return '<tr><td><b>' + esc(m.t.kode) + '</b></td>' + kol.map(function (k) { var v = m.r[k]; tot += v; return '<td class="num"' + (v ? ' style="background:rgba(46,94,78,' + (0.12 + 0.6 * v / mx).toFixed(2) + ');' + (v / mx > 0.6 ? 'color:#fff' : '') + '"' : ' style="color:var(--redup-2)"') + '>' + v + '</td>'; }).join('') + '<td class="num"><b>' + tot + '</b></td></tr>'; }).join('') + '</tbody></table></div></div>';
  var ide = Store.all('research_ideas');
  h += '<h2 style="font-size:16px;margin:22px 0 10px">Topik riset</h2><div class="g3">' + tp.map(function (t) {
    var pt = paperTopik(t.topicId), j = function (x) { return pt.filter(function (p) { return p.jenisStudi === x; }).length; };
    return '<div class="kartu klik" data-topik="' + t.topicId + '" tabindex="0" role="button" style="display:grid;gap:8px"><div class="baris"><div class="teks"><b style="white-space:normal">' + esc(t.nama) + '</b></div><span class="pil garis">' + esc(t.kode) + '</span></div><div class="angka-besar">' + pt.length + ' paper</div><small class="meta">' + j('Primary') + ' primary · ' + j('Review') + ' review · ' + j('Supporting') + ' supporting</small>' + batangBaca(pt, 160) +
      '<div class="chip-daftar"><span class="pil garis">' + pt.filter(function (p) { return statusB(p) === 'To Read'; }).length + ' belum dibaca</span><span class="pil garis">' + ide.filter(function (i) { return i.topicId === t.topicId; }).length + ' ide</span>' + (peranTopikKu(t.topicId) && !Sesi.principal() ? '<span class="pil">' + esc(peranTopikKu(t.topicId)) + '</span>' : '') + '</div></div>';
  }).join('') + '</div>';
  var tanpa = ps.filter(function (p) { return !(petaLib().tp[p.paperId] || []).length; }).length;
  if (tanpa && Sesi.principal()) h += '<p class="meta" style="margin-top:14px">' + tanpa + ' paper belum masuk topik mana pun. Lihat di segmen "Semua paper" dengan saringan topik "(tanpa topik)".</p>';
  return h;
}

/* ---- semua paper: daftar dan Literature Matrix (tampilan lama, kolom status baca baru) */
function semuaPaperHTML(ctx) {
  var hst = ctx.hst, v = hst.ver || '', rs = hst.baca || '', pid = hst.proyek || '', tid = hst.topikF || '', q = hst.q || '', tampil = hst.tampil || 'daftar', ar = hst.arsip === '1';
  var link = {}; Store.all('project_papers').forEach(function (l) { (link[l.paperId] = link[l.paperId] || []).push(l.projectId); });
  var tpp = petaLib().tp;
  var d = Store.all('papers').filter(function (p) { return (ar ? CC.u.bool(p.arsip) : !CC.u.bool(p.arsip)) && (!v || (p.verification || 'belum') === v) && (!rs || (rs === '-' ? !p.statusBaca : p.statusBaca === rs)) && (!pid || (link[p.paperId] || []).indexOf(pid) > -1) && (!tid || (tid === '-' ? !(tpp[p.paperId] || []).length : (tpp[p.paperId] || []).some(function (r) { return r.keId === tid; }))) && cocokTeks(q, [p.title, p.citation, p.authors, p.doi, p.venue, p.method, p.subtopik].concat(CC.u.arr(p.tags)).concat(CC.u.arr(p.kataKunci))); });
  var h = bannerMigrasiLibrary() + '<div class="judul-bag">' + segmenHTML('lihat', [{ v: '', l: 'Topik' }, { v: 'semua', l: 'Semua paper' }], 'semua') + '<div class="isi-kanan">' + tombolLib('') + '</div></div>';
  h += '<div class="judul-bag" style="flex-wrap:wrap;gap:8px">' + segmenHTML('tampil', [{ v: 'daftar', l: 'Daftar' }, { v: 'matrix', l: 'Literature Matrix' }], tampil) +
    saringHTML('topikF', [{ v: '', l: 'Semua topik' }, { v: '-', l: '(tanpa topik)' }].concat(topikUrut().map(function (t) { return { v: t.topicId, l: t.kode + ' · ' + t.nama }; })), tid, 'Topik') +
    saringHTML('proyek', [{ v: '', l: 'Semua proyek' }].concat(opsiProyek()), pid, 'Proyek') + saringHTML('ver', [{ v: '', l: 'Semua verifikasi' }].concat(CC.VERIFIKASI), v, 'Verifikasi') +
    saringHTML('baca', [{ v: '', l: 'Semua status baca' }].concat(CC.STATUS_BACA).concat([{ v: '-', l: '(belum dipindah)' }]), rs, 'Status baca') + saringHTML('arsip', [{ v: '', l: 'Aktif' }, { v: '1', l: 'Arsip' }], hst.arsip || '', 'Arsip') +
    '<input class="saring" data-cari-lokal="q" value="' + esc(q) + '" placeholder="Judul, penulis, DOI…" aria-label="Cari paper" style="width:170px"><button class="btn" data-xlsx>' + ikon('unduh', 'k') + ' Excel</button></div>';
  var kol = tampil === 'matrix' ? KOLOM_MATRIX.map(function (k) { return { l: k[1], k: k[0], h: function (p) { return k[0] === 'verification' ? pil(p.verification || 'belum') : '<div style="max-width:260px;white-space:normal">' + esc(Array.isArray(p[k[0]]) ? p[k[0]].join(', ') : p[k[0]]) + '</div>'; } }; })
    : [{ l: 'Paper', nilai: function (p) { return sitasi(p); }, h: function (p) { return '<b>' + esc(sitasi(p)) + '</b><br><span style="white-space:normal">' + esc(p.title) + '</span>'; } },
      { l: 'Tahun', k: 'year' }, { l: 'Topik', nilai: function (p) { return (tpp[p.paperId] || []).length; }, h: function (p) { return (tpp[p.paperId] || []).map(function (r) { var t = Store.get('topics', r.keId); return t ? '<span class="pil garis">' + esc(t.kode) + (r.peran ? ' · ' + r.peran : '') + '</span>' : ''; }).join(' '); } },
      { l: 'Proyek', nilai: function (p) { return (link[p.paperId] || []).length; }, h: function (p) { return (link[p.paperId] || []).map(function (x) { return '<span class="pil garis">' + esc(namaProyek(x)) + '</span>'; }).join(' '); } },
      { l: 'Status baca', nilai: function (p) { return CC.STATUS_BACA.indexOf(p.statusBaca); }, h: function (p) { return pilBaca(p); } }, { l: 'Verifikasi', nilai: function (p) { return p.verification; }, h: function (p) { return pil(p.verification || 'belum'); } }];
  ctx._d = d;
  return h + '<div class="kartu">' + tabelHTML(kol, urutTabel(d, kol, hst, 'pp'), { hal: hst.pp_hal, urut: hst.pp_urut, turun: hst.pp_turun, per: 30, klik: function (p) { return p.paperId; }, kosong: 'Tidak ada paper pada saringan ini.' }) + '</div>';
}

/* ---- satu topik: 7 tab */
function halTopik(ctx, tid) {
  var t = Store.get('topics', tid), tab = ctx.arg[1] || 'overview', ps = paperTopik(tid), pr = Sesi.principal();
  ctx.judul = t.kode; ctx._tab = tab;
  var h = '<div class="remah"><a href="#/pustaka">Research Library</a> / <span>' + esc(t.kode + ' · ' + t.nama) + '</span></div>';
  h += kepalaLib('<b style="font-size:20px;color:var(--ink)">' + esc(t.nama) + '</b><br>' + esc(t.kode) + ' · ' + ps.length + ' paper' + (peranTopikKu(tid) && !pr ? ' · Anda: ' + esc(peranTopikKu(tid)) : ''), (pr ? '<button class="btn" data-ubah-topik>' + ikon('ubah', 'k') + ' Ubah topik</button>' : '') + tombolLib(tid));
  h += tabHTML(TAB_TOPIK, tab);
  if (tab === 'overview') h += overviewHTML(t, ps);
  else if (tab === 'prioritas') {
    var pp = ps.filter(function (p) { var k = peranDi(p.paperId, tid); return k === 'P1' || k === 'P2'; }).sort(function (a, b) { return peranDi(a.paperId, tid).localeCompare(peranDi(b.paperId, tid)) || CC.STATUS_BACA.indexOf(statusB(a)) - CC.STATUS_BACA.indexOf(statusB(b)); });
    h += '<div class="catatan" style="margin-bottom:14px">Paper P1 (' + CC.PERAN_PAPER.P1 + ') dan P2 (' + CC.PERAN_PAPER.P2 + ') dibaca lebih dulu. Peran ditentukan oleh fungsi paper dalam topik ini, bukan tahun terbit atau jumlah sitasi.</div><div class="kartu">' + (pp.length ? '<div class="daftar">' + pp.map(function (p) { return barisPaper(p, tid); }).join('') + '</div>' : '<div class="kosong">Belum ada paper P1 atau P2 di topik ini.</div>') + '</div>';
  } else if (tab === 'semua') {
    h += '<p class="meta" style="margin:0 0 10px">Paper dikelompokkan menurut isian Subtopik di lembar ekstraksi. Tingkatnya bebas, dipisah tanda &gt; (contoh: Pengadaan &gt; Model biaya). Klik nama kelompok untuk membuka atau menutup, klik paper untuk membuka detailnya.</p>' +
      '<div class="judul-bag" style="flex-wrap:wrap;gap:8px"><input class="saring" id="fCari" type="search" placeholder="Cari judul, penulis, DOI, metode, temuan…" value="' + esc(Lib.q) + '" style="flex:1 1 220px;min-width:0;max-width:none" aria-label="Cari paper">' +
      '<select class="saring" id="fBaca" aria-label="Status baca"><option value="">Semua status baca</option>' + CC.STATUS_BACA.map(function (s) { return '<option' + (Lib.baca === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select class="saring" id="fPrio" aria-label="Peran paper"><option value="">Semua peran</option>' + Object.keys(CC.PERAN_PAPER).map(function (k) { return '<option value="' + k + '"' + (Lib.prio === k ? ' selected' : '') + '>' + k + ' ' + CC.PERAN_PAPER[k] + '</option>'; }).join('') + '<option value="-"' + (Lib.prio === '-' ? ' selected' : '') + '>Belum ditetapkan</option></select>' +
      '<label class="cek meta"><input type="checkbox" id="fBaru"' + (Lib.baru ? ' checked' : '') + '> Hanya 2021 ke atas</label><button class="btn kecil" id="bukaSemua">Buka semua</button><button class="btn kecil" id="tutupSemua">Tutup semua</button></div>' +
      legendaBaca() + '<div id="pohonPaper" class="pohon"></div>';
  } else if (tab === 'ruang') h += ruangHTML(t, ps);
  else if (tab === 'peta') h += petaHTML(t, ps);
  else if (tab === 'matriks') h += sotaHTML(ps);
  else if (tab === 'sintesis') h += sintesisHTML(t, ps);
  return h;
}
function pasangTopik(ctx) {
  var el = ctx.el, tid = ctx._tid, t = Store.get('topics', tid), ps = paperTopik(tid), q = function (s) { return el.querySelector(s); };
  el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { location.hash = '#/pustaka/' + tid + '/' + b.getAttribute('data-tab'); }; });
  if (q('[data-ubah-topik]')) q('[data-ubah-topik]').onclick = function () { editTopik(t); };
  el.querySelectorAll('[data-proyek]').forEach(function (k) { k.onclick = function () { location.hash = '#/proyek/' + k.getAttribute('data-proyek'); }; });
  el.querySelectorAll('[data-dom]').forEach(function (k) { k.onclick = function () { location.hash = '#/pengetahuan/b/' + k.getAttribute('data-dom'); }; });
  el.querySelectorAll('.isian textarea[data-topik-f]').forEach(function (f) { f.addEventListener('change', function () { var row = { topicId: tid }; row[f.getAttribute('data-topik-f')] = f.value; T('topik.simpan', { row: row }).then(function () { toast('Tersimpan ✓'); }, function (e) { toast(e.message, true); }); }); });
  if (q('[data-anggota-topik]')) q('[data-anggota-topik]').onclick = function () { tambahAnggota('topik', tid); };
  el.querySelectorAll('[data-lepas-t]').forEach(function (b) { b.onclick = function () { T('anggota.hapus', { memberId: b.getAttribute('data-lepas-t') }).catch(function (e) { toast(e.message, true); }); }; });
  if (ctx._tab === 'semua') pasangPohon(el, tid);
  if (ctx._tab === 'ruang') pasangRuang(el, t, ps);
  if (ctx._tab === 'peta') pasangPeta(el, t, ps);
  if (ctx._tab === 'sintesis') pasangSintesis(el, t, ps);
}
function overviewHTML(t, ps) {
  var pr = Sesi.principal(), tid = t.topicId, perBaca = CC.STATUS_BACA.map(function (s) { return ps.filter(function (p) { return statusB(p) === s; }).length; });
  var proyek = (petaLib().tProyek[tid] || []).map(function (id) { return Store.get('projects', id); }).filter(Boolean), dom = t.domainId ? Store.get('domains', t.domainId) : null, ang = anggotaTarget('topik', tid);
  return '<div class="dua-kolom"><div class="kol"><div class="kartu"><div class="judul-bag"><h2>Deskripsi topik</h2>' + (pr ? '<small class="meta isi-kanan">tersimpan otomatis</small>' : '') + '</div><dl class="isian">' +
    [['deskripsi', 'Deskripsi'], ['pertanyaanRiset', 'Pertanyaan riset'], ['gap', 'Research gap']].map(function (k) { return '<dt><label>' + k[1] + '</label></dt><dd><textarea rows="2" data-topik-f="' + k[0] + '"' + (pr ? '' : ' readonly') + ' placeholder="' + CC.KOSONG + '">' + esc(t[k[0]]) + '</textarea></dd>'; }).join('') + '</dl></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Alur membaca</h2></div><div class="alur">' + CC.STATUS_BACA.map(function (s, i) { return (i ? '<span class="panah-alur">›</span>' : '') + '<div class="simpul"><div class="meta">' + s + '</div><div class="angka-besar">' + perBaca[i] + '</div></div>'; }).join('') + '</div><p class="meta" style="margin-bottom:0">' + ps.filter(function (p) { return CC.u.bool(p.dikutip); }).length + ' paper sudah dikutip di naskah · ' + ps.filter(function (p) { return p.verification === 'terverifikasi'; }).length + ' metadata terverifikasi ke sumber asli · Extracted memerlukan masalah, metode, temuan, dan keterbatasan terisi; Synthesized memerlukan paper masuk dasar sintesis.</p></div></div>' +
    '<div class="kol"><div class="kartu"><div class="judul-bag"><h2>Peran paper</h2></div><div class="daftar">' + Object.keys(CC.PERAN_PAPER).map(function (k) { return '<div class="baris">' + pilPrio(k) + '<div class="teks"><b>' + CC.PERAN_PAPER[k] + '</b></div><span class="meta">' + ps.filter(function (p) { return peranDi(p.paperId, tid) === k; }).length + '</span></div>'; }).join('') + '<div class="baris">' + pilPrio('') + '<div class="teks"><b>Belum ditetapkan</b><small>misalnya hasil impor CSV atau pemindahan</small></div><span class="meta">' + ps.filter(function (p) { return !peranDi(p.paperId, tid); }).length + '</span></div></div><p class="meta" style="margin-bottom:0">Label P2 sampai P4 adalah usulan yang dapat disesuaikan.</p></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Terhubung ke</h2></div><div class="daftar">' + proyek.map(function (p) { return '<div class="baris klik" data-proyek="' + p.projectId + '">' + ikon('folder', 'k') + '<div class="teks"><b>' + esc(p.nama) + '</b><small>Projects</small></div></div>'; }).join('') + (dom ? '<div class="baris klik" data-dom="' + dom.domainId + '">' + ikon('hub', 'k') + '<div class="teks"><b>' + esc(dom.nama) + '</b><small>Knowledge Hub</small></div></div>' : '') + (!proyek.length && !dom ? '<p class="meta">Belum terhubung. Atur lewat "Ubah topik".</p>' : '') + '</div></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Anggota topik</h2></div><div class="daftar">' + (ang.length ? ang.map(function (m) { return '<div class="baris"><span class="avatar kecil">' + esc(inisial(namaOrang(m.personId))) + '</span><div class="teks"><b>' + esc(namaOrang(m.personId)) + '</b><small>' + esc(m.peranTim) + '</small></div>' + (pr ? '<button class="btn kecil bahaya" data-lepas-t="' + m.memberId + '">Lepas</button>' : '') + '</div>'; }).join('') : '<p class="meta">Belum ada Asdos di topik ini. Asdos yang proyeknya terhubung ke topik dapat melihat, tetapi tidak menulis.</p>') + '</div>' + (pr ? '<button class="btn kecil" data-anggota-topik style="margin-top:8px">' + ikon('plus', 'k') + ' Tambah anggota</button>' : '') + '</div></div></div>';
}
function barisPaper(p, tid) {
  var k = peranDi(p.paperId, tid);
  return '<div class="baris klik" data-paper="' + p.paperId + '" tabindex="0">' + pilPrio(k) + '<div class="teks"><b style="white-space:normal">' + esc(p.title) + '</b><small>' + esc(sitasi(p) + ' · ' + labelPrio(k)) + '</small></div>' + pilBaca(p) + '</div>';
}
function editTopik(t) {
  var row = Object.assign({}, t); row._proyek = t.topicId ? (petaLib().tProyek[t.topicId] || []) : [];
  var spes = SPES.topics().concat([{ k: '_proyek', l: 'Terhubung ke proyek', tipe: 'multi', penuh: true, opsi: opsiProyek() }]);
  formModal({ judul: t.topicId ? 'Ubah topik ' + t.kode : 'Topik riset baru', spes: spes, row: row, lebar: true,
    simpan: function (d) { var pj = d._proyek; delete d._proyek; if (t.topicId) d.topicId = t.topicId; return T('topik.simpan', { row: d, projectIds: pj }); },
    hapus: t.topicId ? function () { return T('ent.hapus', { t: 'topics', id: t.topicId }).then(function () { location.hash = '#/pustaka'; }); } : null, labelHapus: 'Arsipkan', tanyaHapus: 'Arsipkan topik ini? Paper dan sintesisnya tetap tersimpan.',
    selesai: function (h) { if (!t.topicId && h && h.topicId) location.hash = '#/pustaka/' + h.topicId; } });
}

/* ---- tab Papers: pohon subtopik */
function saringPaper(ps, tid) {
  var q = Lib.q.toLowerCase(), kunci = ['title', 'authors', 'venue', 'doi', 'subtopik', 'kodeRiset', 'method', 'kategoriMetode', 'variabel', 'findings', 'limitations', 'catatan', 'problem', 'theory', 'ide', 'citation', 'summary', 'tagTeori', 'tagMasalah', 'tagTemuan', 'tagGap', 'abstrak'];
  return ps.filter(function (p) {
    var k = peranDi(p.paperId, tid);
    if (Lib.baca && statusB(p) !== Lib.baca) return false;
    if (Lib.prio && (Lib.prio === '-' ? !!k : k !== Lib.prio)) return false;
    if (Lib.baru && !(Number(p.year) >= 2021)) return false;
    if (q && !kunci.some(function (x) { return String(p[x] || '').toLowerCase().indexOf(q) > -1; }) && CC.u.arr(p.kataKunci).join(' ').toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function bangunPohon(ps) {
  var akar = { key: '', label: '', anak: {}, paper: [] };
  ps.forEach(function (p) { var n = akar; jalur(p.subtopik).forEach(function (s) { var k = n.key + '>' + s.toLowerCase(); if (!n.anak[k]) n.anak[k] = { key: k, label: s, anak: {}, paper: [] }; n = n.anak[k]; }); n.paper.push(p); });
  return akar;
}
function semuaPaperDi(n) { var r = n.paper.slice(); Object.keys(n.anak).forEach(function (k) { r = r.concat(semuaPaperDi(n.anak[k])); }); return r; }
function cariSimpul(n, key) { if (n.key === key) return n; var ks = Object.keys(n.anak); for (var i = 0; i < ks.length; i++) { var r = cariSimpul(n.anak[ks[i]], key); if (r) return r; } return null; }
function pasangPohon(el, tid) {
  var wadah = el.querySelector('#pohonPaper'), semuaPs = paperTopik(tid), lengkap = bangunPohon(semuaPs);
  var urutP = function (a, b) { return ((peranDi(a.paperId, tid) || 'P9').localeCompare(peranDi(b.paperId, tid) || 'P9')) || ((Number(b.year) || 0) - (Number(a.year) || 0)) || String(a.title).localeCompare(String(b.title)); };
  var barisPohon = function (p) { var k = peranDi(p.paperId, tid), meta = [p.year, statusB(p), labelPrio(k), p.peringkat, p.verification === 'terverifikasi' ? 'Terverifikasi' : '', CC.u.bool(p.dikutip) ? 'Dikutip' : ''].filter(Boolean).join(' · ');
    return '<div class="pg-paper" data-paper="' + p.paperId + '" tabindex="0" role="button"><i class="titik" style="background:' + WARNA_BACA[statusB(p)] + '"></i><span class="pg-utama"><b>' + esc(sitasi(p)) + '</b> <span class="meta">' + esc(p.title) + '</span></span><span class="meta">' + esc(meta) + '</span></div>'; };
  function simpulHTML(n, d) {
    var isi = semuaPaperDi(n), buka = !Lib.tutup[tid + n.key], anak = Object.keys(n.anak).map(function (k) { return n.anak[k]; }).sort(function (a, b) { return a.label.localeCompare(b.label, 'id'); });
    var total = semuaPaperDi(cariSimpul(lengkap, n.key) || n).length;
    var h = '<div class="pg-simpul pg-l' + Math.min(d, 3) + '"><button type="button" class="pg-kepala" data-simpul="' + esc(n.key) + '" aria-expanded="' + buka + '"><span class="pg-caret">' + (buka ? '▾' : '▸') + '</span><span class="pg-lab">' + esc(n.label) + '</span>' + batangBaca(isi) + '<span class="meta">' + (isi.length !== total ? isi.length + ' cocok dari ' : '') + '<b>' + total + '</b> paper</span></button>';
    if (!buka) return h + '</div>';
    h += '<div class="pg-badan">' + anak.map(function (a) { return simpulHTML(a, d + 1); }).join('');
    if (n.paper.length) { if (anak.length) h += '<p class="meta" style="margin:6px 0">Langsung di ' + esc(n.label) + '</p>'; h += n.paper.slice().sort(urutP).map(barisPohon).join(''); }
    return h + '</div></div>';
  }
  function gambar() {
    var ps = saringPaper(semuaPs, tid), akar = bangunPohon(ps), anak = Object.keys(akar.anak).map(function (k) { return akar.anak[k]; }).sort(function (a, b) { return a.label.localeCompare(b.label, 'id'); });
    var h = '<p class="meta" style="margin:0 0 8px">Menampilkan ' + ps.length + ' dari ' + semuaPs.length + ' paper.</p>' + anak.map(function (a) { return simpulHTML(a, 1); }).join('');
    if (akar.paper.length) h += '<div class="pg-simpul pg-l1"><div class="pg-kepala" style="cursor:default"><span class="pg-caret"></span><span class="pg-lab">Belum dikelompokkan ke subtopik</span>' + batangBaca(akar.paper) + '<span class="meta"><b>' + akar.paper.length + '</b> paper</span></div><div class="pg-badan">' + akar.paper.slice().sort(urutP).map(barisPohon).join('') + '</div></div>';
    if (!ps.length) h = '<div class="kartu"><div class="kosong">' + ikon('library') + '<div>' + (semuaPs.length ? 'Tidak ada paper yang cocok dengan saringan.' : 'Belum ada paper di topik ini. Tambah paper atau impor CSV.') + '</div></div></div>';
    wadah.innerHTML = h;
    wadah.querySelectorAll('[data-simpul]').forEach(function (b) { b.onclick = function () { var k = tid + b.getAttribute('data-simpul'); Lib.tutup[k] = !Lib.tutup[k]; gambar(); }; });
    wadah.querySelectorAll('[data-paper]').forEach(function (r) { var f = function () { bukaPaper(r.getAttribute('data-paper'), tid); }; r.onclick = f; r.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
  }
  gambar();
  el.querySelector('#fCari').addEventListener('input', debounce(function () { Lib.q = this.value.trim(); gambar(); }, 150));
  el.querySelector('#fBaca').onchange = function () { Lib.baca = this.value; gambar(); };
  el.querySelector('#fPrio').onchange = function () { Lib.prio = this.value; gambar(); };
  el.querySelector('#fBaru').onchange = function () { Lib.baru = this.checked; gambar(); };
  el.querySelector('#bukaSemua').onclick = function () { Object.keys(Lib.tutup).forEach(function (k) { if (k.indexOf(tid) === 0) delete Lib.tutup[k]; }); gambar(); };
  el.querySelector('#tutupSemua').onclick = function () { (function jalan(n) { Object.keys(n.anak).forEach(function (k) { Lib.tutup[tid + k] = true; jalan(n.anak[k]); }); })(lengkap); gambar(); };
}

/* ---- tab Mind Map: ringkasan topik, peta cabang dari tag, kartu ringkasan paper */
function versiSintesis(tid) { return urutkan(Store.all('syntheses').filter(function (s) { return s.topicId === tid; }), function (s) { return Number(s.versi) || 0; }, true); }
function teksBerformat(t) {
  var h = '', ul = false;
  String(t || '').split(/\r?\n/).forEach(function (b) {
    var s = b.trim();
    if (!s) { if (ul) { h += '</ul>'; ul = false; } return; }
    if (s.indexOf('## ') === 0) { if (ul) { h += '</ul>'; ul = false; } h += '<h4 class="sin-h">' + esc(s.slice(3)) + '</h4>'; return; }
    if (s.indexOf('- ') === 0) { if (!ul) { h += '<ul class="sin-ul">'; ul = true; } h += '<li>' + esc(s.slice(2)) + '</li>'; return; }
    if (ul) { h += '</ul>'; ul = false; } h += '<p class="sin-p">' + esc(s) + '</p>';
  });
  return h + (ul ? '</ul>' : '');
}
function jalurLensa(p, lensa) { if (lensa === 'subtopik') { var s = jalur(p.subtopik); return s.length ? [s] : []; } return String(p[lensa] || '').split(',').map(jalur).filter(function (x) { return x.length; }); }
function bangunPeta(ps, lensa) {
  var akar = { key: 'root', nama: '', anak: [], ids: {} }, indeks = {};
  ps.forEach(function (p) {
    jalurLensa(p, lensa).forEach(function (j) {
      var n = akar, k = '';
      j.forEach(function (seg) { k += '>' + seg.toLowerCase(); var c = indeks[k]; if (!c) { c = indeks[k] = { key: k, nama: seg, anak: [], ids: {} }; n.anak.push(c); } c.ids[p.paperId] = 1; n = c; });
      if (Lib.tampilPaper && !n.anak.some(function (x) { return x.paper === p.paperId; })) n.anak.push({ key: n.key + '#' + p.paperId, nama: sitasi(p), paper: p.paperId, anak: [], ids: {} });
    });
  });
  (function urut(n) { n.anak.sort(function (a, b) { return (a.paper ? 1 : 0) - (b.paper ? 1 : 0) || Object.keys(b.ids).length - Object.keys(a.ids).length || a.nama.localeCompare(b.nama, 'id'); }); n.anak.forEach(urut); })(akar);
  return akar;
}
function ruangHTML(t, ps) {
  var sy = versiSintesis(t.topicId)[0];
  return '<div class="kartu"><div class="judul-bag"><h2>Ringkasan topik</h2><div class="isi-kanan"><button class="btn kecil" data-tab="sintesis">Ubah di Synthesis</button></div></div>' + (sy ? '<div class="sin">' + teksBerformat(sy.isi) + '</div><p class="meta">Versi ' + sy.versi + ' · ' + tgl(String(sy.dibuat).slice(0, 10)) + (sy.catatanDasar ? ' · Dasar: ' + esc(sy.catatanDasar) : '') + '</p>' : '<p class="meta">Belum ada ringkasan topik.</p>') + '</div>' +
    '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Mind map</h2></div><p class="meta" style="margin-top:0">Cabang tumbuh dari isian subtopik dan tag di lembar ekstraksi, sehingga peta ikut membesar setiap ada paper baru. Angka dalam kurung adalah jumlah paper. Klik cabang untuk menyaring ringkasan paper di bawahnya; klik nama paper untuk membuka detailnya.</p>' +
    '<div class="judul-bag" style="flex-wrap:wrap;gap:6px" role="group" aria-label="Sudut pandang mind map">' + LENSA.map(function (l) { return '<button class="btn kecil' + (Lib.lensa === l.v ? ' utama' : '') + '" data-lensa="' + l.v + '" aria-pressed="' + (Lib.lensa === l.v) + '">' + l.l + '</button>'; }).join('') + '<label class="cek meta"><input type="checkbox" id="mmPaper"' + (Lib.tampilPaper ? ' checked' : '') + '> Tampilkan paper</label></div>' +
    '<div class="peta-wrap" id="mmPeta" style="margin-top:8px"></div></div>' +
    '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Ringkasan paper</h2></div><p class="meta" style="margin-top:0">Ringkasan tiap paper dari lembar ekstraksi.</p><div id="mmSaring"></div><div id="mmKartu" class="mm-kartu"></div></div>';
}
function pasangRuang(el, t, ps) {
  function gambarPeta() {
    var akar = bangunPeta(ps, Lib.lensa), w = el.querySelector('#mmPeta');
    if (!akar.anak.length) { w.innerHTML = '<p class="meta" style="padding:14px">Belum ada paper di topik ini yang mengisi ' + (Lib.lensa === 'subtopik' ? 'subtopik' : 'tag') + ' untuk sudut pandang ini.</p>'; return; }
    var baris = 0, maxD = 0, pos = [];
    (function tata(n, d) { maxD = Math.max(maxD, d); if (!n.anak.length) { n.y = baris++; } else { n.anak.forEach(function (c) { tata(c, d + 1); }); n.y = (n.anak[0].y + n.anak[n.anak.length - 1].y) / 2; } n.d = d; pos.push(n); })(akar, 0);
    var rowH = 26, lebarTeks = function (n) { var lbl = n.d === 0 ? t.kode : (n.nama.length > 28 ? n.nama.slice(0, 27) + '…' : n.nama) + (n.paper ? '' : ' (' + Object.keys(n.ids).length + ')'); n.lbl = lbl; return lbl.length * (n.d === 0 ? 8.2 : 6.6) + (n.d === 0 ? 20 : 0); };
    var lebarD = []; pos.forEach(function (n) { lebarD[n.d] = Math.max(lebarD[n.d] || 0, lebarTeks(n)); });
    var xD = [16]; for (var i = 1; i <= maxD; i++) xD[i] = xD[i - 1] + lebarD[i - 1] + 48;
    var W = xD[maxD] + lebarD[maxD] + 30, H = baris * rowH + 20, X = function (n) { return xD[n.d]; }, Y = function (n) { return 14 + n.y * rowH; };
    var rOf = function (n) { return n.d === 0 ? 0 : n.paper ? 3.5 : 4 + Math.sqrt(Object.keys(n.ids).length) * 1.6; };
    var ujung = function (n) { return n.d === 0 ? X(n) + lebarTeks(n) : X(n) + rOf(n) + 5 + lebarTeks(n) + 4; };
    var s = '<svg class="mm" viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + Math.min(W, 980) + 'px;max-width:' + W + 'px" role="img" aria-label="Mind map ' + esc(t.nama) + '">';
    pos.forEach(function (n) { n.anak.forEach(function (c) { var x1 = ujung(n), y1 = Y(n), x2 = X(c) - rOf(c), y2 = Y(c), mx = (x1 + x2) / 2; var on = Lib.simpulIds && Object.keys(c.ids).some(function (id) { return Lib.simpulIds[id]; }); s += '<path class="mm-garis' + (on ? ' on' : '') + '" d="M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>'; }); });
    pos.forEach(function (n) {
      if (n.d === 0) { s += '<g class="mm-akar" data-mm="root" tabindex="0" role="button"><rect x="' + X(n) + '" y="' + (Y(n) - 13) + '" width="' + lebarTeks(n) + '" height="26" rx="8"/><text x="' + (X(n) + lebarTeks(n) / 2) + '" y="' + (Y(n) + 4.5) + '" text-anchor="middle">' + esc(n.lbl) + '</text></g>'; return; }
      var jml = Object.keys(n.ids).length, aktif = Lib.simpul === n.key, r = rOf(n), p = n.paper ? Store.get('papers', n.paper) : null;
      s += '<g class="mm-simpul" data-mm="' + esc(n.key) + '"' + (n.paper ? ' data-mmp="' + n.paper + '"' : ' data-ids="' + Object.keys(n.ids).join('|') + '" data-lbl="' + esc(n.nama) + '"') + ' tabindex="0" role="button"><circle cx="' + X(n) + '" cy="' + Y(n) + '" r="' + r + '" style="fill:' + (p ? WARNA_BACA[statusB(p)] : aktif ? '#2E5E4E' : '#fff') + ';stroke:' + (p ? 'none' : '#2E5E4E') + '"/>' +
        '<text x="' + (X(n) + r + 5) + '" y="' + (Y(n) + 4) + '" class="' + (p ? 'mm-p' : '') + (aktif ? ' aktif' : '') + '">' + esc(n.lbl) + '</text><title>' + esc(p ? p.title : n.nama + ': ' + jml + ' paper') + '</title></g>';
    });
    w.innerHTML = s + '</svg>';
    w.querySelectorAll('[data-mm]').forEach(function (g) { var f = function () {
      if (g.getAttribute('data-mmp')) { bukaPaper(g.getAttribute('data-mmp'), t.topicId); return; }
      var k = g.getAttribute('data-mm');
      if (k === 'root' || Lib.simpul === k) { Lib.simpul = ''; Lib.simpulIds = null; Lib.simpulLabel = ''; }
      else { Lib.simpul = k; Lib.simpulLabel = g.getAttribute('data-lbl'); Lib.simpulIds = {}; g.getAttribute('data-ids').split('|').forEach(function (i) { Lib.simpulIds[i] = 1; }); }
      gambarPeta(); gambarKartu();
    }; g.addEventListener('click', f); g.addEventListener('keydown', function (e) { if (e.key === 'Enter') f(); }); });
  }
  function kartuRingkasan(p) {
    var chips = LENSA.slice(1).map(function (l) { var tg = String(p[l.v] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); return tg.length ? '<div class="mm-chiprow"><span class="mm-chiplab">' + l.l + '</span>' + tg.map(function (x) { return '<span class="mm-chip">' + esc(jalur(x).join(' › ')) + '</span>'; }).join('') + '</div>' : ''; }).join('');
    return '<article class="mm-card"><div class="mm-chead"><i class="titik" style="background:' + WARNA_BACA[statusB(p)] + '"></i><b>' + esc(sitasi(p)) + '</b>' + (p.subtopik ? '<span class="mm-path">' + esc(jalur(p.subtopik).join(' › ')) + '</span>' : '') + pilPrio(peranDi(p.paperId, t.topicId)) + '</div><p class="meta" style="margin:4px 0 8px">' + esc(p.title) + '</p><p style="margin:0 0 10px;line-height:1.6">' + esc(p.summary) + '</p>' + (chips ? '<div class="mm-chips">' + chips + '</div>' : '') + '<button class="btn kecil" data-paper="' + p.paperId + '">Buka detail paper</button></article>';
  }
  function gambarKartu() {
    var daftar = ps.filter(function (p) { return !Lib.simpulIds || Lib.simpulIds[p.paperId]; }).sort(function (a, b) { return jalur(a.subtopik).join('>').localeCompare(jalur(b.subtopik).join('>'), 'id') || (Number(b.year) || 0) - (Number(a.year) || 0); });
    el.querySelector('#mmSaring').innerHTML = Lib.simpul ? '<p class="meta">Disaring oleh cabang <b>' + esc(Lib.simpulLabel) + '</b>. <button class="btn kecil" id="mmSemua">Tampilkan semua</button></p>' : '';
    var ber = daftar.filter(function (p) { return ada(p.summary); }), sisa = daftar.filter(function (p) { return !ada(p.summary); });
    var w = el.querySelector('#mmKartu');
    w.innerHTML = ber.map(kartuRingkasan).join('') + (sisa.length ? '<div class="mm-sisa"><p class="meta">' + sisa.length + ' paper belum punya ringkasan:</p><ul class="meta">' + sisa.map(function (p) { return '<li><a href="javascript:void 0" data-paper="' + p.paperId + '">' + esc(sitasi(p) + ' · ' + p.title) + '</a></li>'; }).join('') + '</ul></div>' : '') + (!daftar.length ? '<p class="meta">Tidak ada paper.</p>' : '');
    w.querySelectorAll('[data-paper]').forEach(function (b) { b.onclick = function () { bukaPaper(b.getAttribute('data-paper'), t.topicId); }; });
    var x = el.querySelector('#mmSemua'); if (x) x.onclick = function () { Lib.simpul = ''; Lib.simpulIds = null; gambarPeta(); gambarKartu(); };
  }
  el.querySelectorAll('[data-lensa]').forEach(function (b) { b.onclick = function () { Lib.lensa = b.getAttribute('data-lensa'); Lib.simpul = ''; Lib.simpulIds = null; Router.tampilkan(true); }; });
  el.querySelector('#mmPaper').onchange = function () { Lib.tampilPaper = this.checked; gambarPeta(); };
  gambarPeta(); gambarKartu();
}

/* ---- tab State of the Art */
function adaEkstraksi(p) { return ada(p.findings) || ada(p.limitations) || p.statusBaca === 'Extracted' || p.statusBaca === 'Synthesized'; }
function sotaHTML(ps) {
  var ek = urutkan(ps.filter(adaEkstraksi), function (p) { return Number(p.year) || 0; }, true);
  var hit = {}; ps.forEach(function (p) { var lihat = {}; String(p.kategoriMetode || '').split(',').map(function (x) { return jalur(x)[0]; }).filter(Boolean).forEach(function (m) { var k = m.toLowerCase(); if (lihat[k]) return; lihat[k] = 1; (hit[k] = hit[k] || { m: m, n: 0 }).n++; }); });
  var met = Object.keys(hit).map(function (k) { return hit[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 15), mx = met.length ? met[0].n : 1;
  var mas = ps.filter(function (p) { return ada(p.problem); });
  return '<div class="catatan" style="margin-bottom:14px">Paper yang temuan atau keterbatasannya sudah diisi, terbaru di atas. Klik baris untuk membuka detailnya. Sel ' + CC.KOSONG + ' berarti belum diekstraksi.</div>' +
    '<div class="kartu"><div class="tblwrap"><table class="tbl"><thead><tr><th>Sitasi</th><th class="num">Tahun</th><th>Kategori metode</th><th>Variabel</th><th>Temuan utama</th><th>Celah / keterbatasan</th><th>Status</th></tr></thead><tbody>' +
    (ek.length ? ek.map(function (p) { return '<tr class="klik" data-paper="' + p.paperId + '"><td><b>' + esc(sitasi(p)) + '</b><div class="meta" style="white-space:normal">' + esc(p.title) + '</div></td><td class="num">' + esc(p.year) + '</td><td style="white-space:normal">' + nilai(p.kategoriMetode || p.method) + '</td><td style="white-space:normal">' + nilai(p.variabel) + '</td><td style="white-space:normal">' + nilai(p.findings) + '</td><td style="white-space:normal">' + nilai(p.limitations) + '</td><td>' + pilBaca(p) + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="meta">Belum ada paper yang diekstraksi di topik ini.</td></tr>') + '</tbody></table></div></div>' +
    '<div class="g2" style="margin-top:16px"><div class="kartu"><div class="judul-bag"><h2>Masalah yang diangkat</h2></div><p class="meta" style="margin-top:0">Dari isian Masalah di tiap paper.</p>' + (mas.length ? '<ul class="daftar-masalah">' + mas.map(function (p) { return '<li class="klik" data-paper="' + p.paperId + '">' + esc(p.problem) + ' <span class="meta">· ' + esc(sitasi(p)) + '</span></li>'; }).join('') + '</ul>' : '<p class="meta">Belum ada paper dengan isian masalah.</p>') + '</div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Peta metode</h2></div><p class="meta" style="margin-top:0">Jumlah paper per kategori metode (15 teratas). Satu paper dapat masuk lebih dari satu kategori.</p>' + (met.length ? met.map(function (m) { return '<div class="mm-bar"><span>' + esc(m.m) + '</span><i style="width:' + Math.round(100 * m.n / mx) + '%"></i><b>' + m.n + '</b></div>'; }).join('') : '<p class="meta">Belum ada paper dengan kategori metode.</p>') + '</div></div>';
}

/* ---- tab Synthesis & Ideas */
function sintesisHTML(t, ps) {
  var tid = t.topicId, sy = versiSintesis(tid), boleh = bolehTulisTopikKu(tid), pr = Sesi.principal();
  var ide = urutkan(Store.all('research_ideas').filter(function (i) { return i.topicId === tid; }), function (i) { return i.diperbarui || i.dibuat || ''; }, true), ideP = ps.filter(function (p) { return ada(p.ide); });
  var dasarLama = sy[0] ? CC.u.arr(sy[0].dasar) : [];
  var calon = urutkan(ps, function (p) { return CC.STATUS_BACA.indexOf(statusB(p)) * -1 + '|' + sitasi(p); });
  return '<div class="dua-kolom"><div class="kol">' + (boleh ? '<div class="kartu"><div class="judul-bag"><h2>Tulis versi baru</h2></div><p class="meta" style="margin-top:0">Sintesis tidak ditimpa. Setiap simpanan menjadi versi baru agar perkembangan pemahaman dapat ditelusuri. Baris yang diawali ## menjadi judul, diawali - menjadi butir.</p>' +
    '<div class="fld penuh"><label for="sBaru">Isi sintesis</label><textarea id="sBaru" rows="8">' + esc(sy[0] ? sy[0].isi : '') + '</textarea></div>' +
    '<div class="fld penuh" style="margin-top:10px"><label>Paper dasar sintesis</label><small class="bantu">Paper Extracted yang dipilih naik menjadi Synthesized. Paper yang belum diekstraksi tetap tercatat sebagai dasar, tetapi statusnya tidak berubah.</small><div class="pilih-dasar">' + (calon.length ? calon.map(function (p) { return '<label><input type="checkbox" data-dasar="' + p.paperId + '"' + (dasarLama.indexOf(p.paperId) > -1 ? ' checked' : '') + '> <span><b>' + esc(sitasi(p)) + '</b> <span class="meta">' + esc(statusB(p)) + '</span></span></label>'; }).join('') : '<p class="meta">Belum ada paper di topik ini.</p>') + '</div></div>' +
    '<div class="fld penuh" style="margin-top:10px"><label for="sCat">Catatan dasar (opsional)</label><input id="sCat" placeholder="mis. 5 paper inti yang sudah diekstraksi" value="' + esc(sy[0] ? sy[0].catatanDasar : '') + '"></div>' +
    '<button class="btn utama" id="sSimpan" style="margin-top:12px">Simpan sebagai versi ' + ((sy[0] ? Number(sy[0].versi) : 0) + 1) + '</button></div>' : '') +
    '<div class="kartu"><div class="judul-bag"><h2>Riwayat versi</h2><small class="meta isi-kanan">' + sy.length + '</small></div><div class="daftar">' + (sy.length ? sy.map(function (s) { return '<details class="baris" style="display:block"><summary><span class="pil garis">v' + s.versi + '</span> <small class="meta">' + tgl(String(s.dibuat).slice(0, 10)) + ' · ' + esc(namaOrang(s.dibuatOleh)) + ' · ' + CC.u.arr(s.dasar).length + ' paper dasar' + (s.catatanDasar ? ' · ' + esc(s.catatanDasar) : '') + '</small></summary><div class="sin" style="margin-top:6px">' + teksBerformat(s.isi) + '</div></details>'; }).join('') : '<p class="meta">Belum ada sintesis.</p>') + '</div></div></div>' +
    '<div class="kol"><div class="kartu"><div class="judul-bag"><h2>Ide penelitian</h2>' + (boleh ? '<div class="isi-kanan"><button class="btn kecil utama" id="ideBaru">' + ikon('plus', 'k') + ' Ide</button></div>' : '') + '</div><p class="meta" style="margin-top:0">Ide untuk topik ini, ditambah ide yang dicatat dari tiap paper. Ide berstatus Jadi proposal dapat dijadikan proyek riset oleh principal.</p>' +
    '<h4 class="sub-h">Ide tercatat</h4><div class="daftar">' + (ide.length ? ide.map(function (i) { return '<div class="baris' + (boleh ? ' klik' : '') + '" data-ide="' + i.ideId + '" style="align-items:flex-start;flex-wrap:wrap"><div class="teks"><b style="white-space:normal">' + esc(i.judul) + '</b><small style="white-space:normal">' + esc(String(i.isi || '').slice(0, 160)) + (i.projectId ? ' · Proyek: ' + esc(namaProyek(i.projectId)) : '') + '</small></div>' + pil(i.status === 'Jadi proposal' ? 'selesai' : i.status === 'Ditinggalkan' ? 'arsip' : 'berjalan', i.status) + (pr && i.status === 'Jadi proposal' && !i.projectId ? '<button class="btn kecil" data-jadi-proyek="' + i.ideId + '">' + ikon('folder', 'k') + ' Jadikan proyek</button>' : '') + '</div>'; }).join('') : '<p class="meta">Belum ada ide untuk topik ini.</p>') + '</div>' +
    '<h4 class="sub-h">Dari paper</h4><div class="daftar">' + (ideP.length ? ideP.map(function (p) { return '<div class="baris klik" data-paper="' + p.paperId + '"><div class="teks"><b style="white-space:normal">' + esc(p.ide) + '</b><small>' + esc(sitasi(p)) + '</small></div></div>'; }).join('') : '<p class="meta">Belum ada paper dengan isian ide penelitian.</p>') + '</div></div></div></div>';
}
function pasangSintesis(el, t) {
  var tid = t.topicId, q = function (s) { return el.querySelector(s); };
  if (q('#sSimpan')) q('#sSimpan').onclick = function () {
    var isi = q('#sBaru').value.trim(); if (!isi) { toast('Isi sintesis wajib diisi.', true); return; }
    var dasar = [].map.call(el.querySelectorAll('[data-dasar]:checked'), function (c) { return c.getAttribute('data-dasar'); }), b = this; b.classList.add('sibuk');
    T('sintesis.simpanVersi', { topicId: tid, isi: isi, dasar: dasar, catatanDasar: q('#sCat').value.trim() }).then(function (h) {
      var pesan = 'Versi ' + h.versi + ' tersimpan.'; if (h.naik.length) pesan += ' ' + h.naik.length + ' paper naik ke Synthesized.'; if (h.belumEkstraksi.length) pesan += ' ' + h.belumEkstraksi.length + ' paper dasar belum Extracted.'; if (h.belumVerifikasi.length) pesan += ' ' + h.belumVerifikasi.length + ' paper dasar belum terverifikasi.';
      toast(pesan);
    }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
  if (q('#ideBaru')) q('#ideBaru').onclick = function () { editIde({ topicId: tid, status: 'Mentah' }); };
  if (bolehTulisTopikKu(tid)) el.querySelectorAll('[data-ide]').forEach(function (r) { r.onclick = function (e) { if (e.target.closest('button')) return; editIde(Store.get('research_ideas', r.getAttribute('data-ide'))); }; });
  el.querySelectorAll('[data-jadi-proyek]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var i = Store.get('research_ideas', b.getAttribute('data-jadi-proyek'));
    Modal.konfirmasi('Jadikan proyek riset?', 'Proyek riset baru "' + i.judul + '" dibuat dengan Anda sebagai penanggung jawab, lalu ditautkan ke topik ini. Ide tetap tersimpan.', 'Buat proyek').then(function (ya) { if (ya) T('ide.jadikanProyek', { ideId: i.ideId }).then(function (h) { toast('Proyek dibuat ✓'); location.hash = '#/proyek/' + h.projectId; }, function (er) { toast(er.message, true); }); }); }; });
}
function editIde(i) {
  var tid = i.topicId, ps = paperTopik(tid), row = Object.assign({}, i);
  var spes = SPES.research_ideas().concat([{ k: 'paperIds', l: 'Paper pemicu', tipe: 'multi', penuh: true, opsi: ps.map(function (p) { return { v: p.paperId, l: sitasi(p) + ' · ' + String(p.title).slice(0, 60) }; }) }]);
  formModal({ judul: i.ideId ? 'Ubah ide penelitian' : 'Ide penelitian baru', spes: spes, row: row, lebar: true, simpan: function (d) { d.topicId = tid; if (i.ideId) d.ideId = i.ideId; return T('ide.simpan', { row: d }); }, pesan: 'Ide tersimpan ✓' });
}

/* ---- Paper Map: sumbu x = tahun, pita y = peran P1–P5, garis = hubungan berjenis dan beralasan */
function petaHTML(t, ps) {
  var pp = ps.filter(function (p) { return peranDi(p.paperId, t.topicId) && Number(p.year) > 0; });
  return '<div class="judul-bag"><div class="legenda">' + Object.keys(JENIS_TEPI).map(function (j) { return '<label class="cek pil garis" style="cursor:pointer"><input type="checkbox" data-jt="' + j + '"' + (Lib.tepi[j] ? ' checked' : '') + '><i style="display:inline-block;width:14px;height:3px;background:' + JENIS_TEPI[j] + ';border-radius:2px"></i>' + j + '</label>'; }).join('') + '</div></div>' +
    '<div class="dua-kolom"><div class="peta-wrap" id="petaWrap"></div><div class="kartu" id="petaDetail"><h3>Klik sebuah paper</h3><p class="meta">Garis hanya dibuat bila hubungannya punya jenis dan alasan yang jelas. Kesamaan kata kunci saja tidak cukup; usulan kata kunci di bawah perlu disetujui satu per satu.</p><div class="chip-daftar" style="margin-top:10px">' + Object.keys(CC.PERAN_PAPER).map(function (k) { return '<span class="pil prio-' + k + '">' + k + ' ' + CC.PERAN_PAPER[k] + '</span>'; }).join('') + '</div></div></div>' +
    (pp.length < ps.length ? '<p class="meta">' + (ps.length - pp.length) + ' paper belum punya peran P1 sampai P5 atau tahun terbit, sehingga tidak tampil di Paper Map.</p>' : '') +
    (bolehTulisTopikKu(t.topicId) ? '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Usulan hubungan kata kunci</h2><div class="isi-kanan"><button class="btn" id="hitungJ">' + ikon('segar', 'k') + ' Hitung usulan</button></div></div><p class="meta" style="margin-top:0">Kemiripan Jaccard: J = |kata kunci bersama| / |gabungan kata kunci kedua paper|. Usulan tidak tersimpan sebelum Anda setujui dan beri alasan.</p><div id="usulJ"></div></div>' : '');
}
function pasangPeta(el, t, semuaPs) {
  var tid = t.topicId, ps = semuaPs.filter(function (p) { return peranDi(p.paperId, tid) && Number(p.year) > 0; });
  el.querySelectorAll('[data-jt]').forEach(function (c) { c.onchange = function () { Lib.tepi[c.getAttribute('data-jt')] = c.checked ? 1 : 0; Router.tampilkan(true); }; });
  var hj = el.querySelector('#hitungJ'); if (hj) hj.onclick = function () { usulanJaccard(el, tid); };
  var wrap = el.querySelector('#petaWrap');
  if (!ps.length) { wrap.innerHTML = '<p class="meta" style="padding:14px">Belum ada paper dengan peran dan tahun terbit di topik ini.</p>'; return; }
  var W = 760, H = 420, kiri = 70, kanan = 60, atas = 24, bawah = 46;
  var th = ps.map(function (p) { return Number(p.year); }), t0 = Math.min.apply(null, th), t1 = Math.max.apply(null, th); if (t0 === t1) { t0--; t1++; }
  var pos = {}, band = (H - atas - bawah) / 5, isi = {};
  ps.forEach(function (p) { var k = peranDi(p.paperId, tid), pi = Number(k.slice(1)) - 1, kunci = p.year + k, n = isi[kunci] = (isi[kunci] || 0) + 1; pos[p.paperId] = { x: kiri + (Number(p.year) - t0) / (t1 - t0) * (W - kiri - kanan) + (n > 1 ? ((n % 2 ? 1 : -1) * Math.ceil((n - 1) / 2) * 16) : 0), y: atas + (pi + .5) * band + (n > 1 ? ((n % 3) - 1) * 14 : 0) }; });
  var tepi = petaLib().tepi.filter(function (e) { return pos[e.dariId] && pos[e.keId] && Lib.tepi[e.jenis]; });
  var deg = {}; tepi.forEach(function (e) { deg[e.dariId] = (deg[e.dariId] || 0) + 1; deg[e.keId] = (deg[e.keId] || 0) + 1; });
  var s = '<svg class="peta" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Paper Map ' + esc(t.nama) + '"><defs><marker id="mp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9A9AA5"/></marker></defs>';
  s += '<g class="sumbu">'; var langkah = Math.max(1, Math.ceil((t1 - t0) / 14)); for (var y = t0; y <= t1; y += langkah) { var x = kiri + (y - t0) / (t1 - t0) * (W - kiri - kanan); s += '<line x1="' + x + '" x2="' + x + '" y1="' + atas + '" y2="' + (H - bawah + 6) + '" stroke="#F0F0EE"/><text x="' + x + '" y="' + (H - 20) + '" text-anchor="middle">' + y + '</text>'; } s += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">Tahun terbit</text>'; for (var b = 0; b < 5; b++) s += '<text x="8" y="' + (atas + (b + .5) * band + 4) + '">P' + (b + 1) + '</text>'; s += '</g>';
  tepi.forEach(function (e) { var a = pos[e.dariId], c = pos[e.keId], mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2 - 24; s += '<path class="tepi" data-a="' + e.dariId + '" data-b="' + e.keId + '" d="M' + a.x + ' ' + a.y + ' Q' + mx + ' ' + my + ' ' + c.x + ' ' + c.y + '" stroke="' + JENIS_TEPI[e.jenis] + '" marker-end="url(#mp)"><title>' + esc(e.jenis + ': ' + e.alasan) + '</title></path>'; });
  var akhirX = {}, atasLbl = {};   // label berdekatan dalam satu pita bergantian di atas dan di bawah simpul agar tidak bertumpuk
  ps.slice().sort(function (a, b) { return pos[a.paperId].x - pos[b.paperId].x; }).forEach(function (p) { var q = pos[p.paperId], k = Math.round(q.y); var dekat = Object.keys(akhirX).some(function (y) { return Math.abs(y - q.y) < 30 && q.x - akhirX[y].x < 130 && akhirX[y].atas === false; }); atasLbl[p.paperId] = dekat; akhirX[k] = { x: q.x, atas: dekat }; });
  ps.forEach(function (p) { var q = pos[p.paperId], r = 8 + Math.min(8, (deg[p.paperId] || 0) * 2); s += '<g class="node" data-n="' + p.paperId + '" tabindex="0" role="button" aria-label="' + esc(sitasi(p)) + '"><circle cx="' + q.x + '" cy="' + q.y + '" r="' + r + '" fill="' + WARNA_P[peranDi(p.paperId, tid)] + '"/><text x="' + Math.min(W - 52, Math.max(48, q.x)) + '" y="' + (atasLbl[p.paperId] ? q.y - r - 5 : q.y + r + 11) + '" text-anchor="middle">' + esc(labelPendek(p)) + '</text><title>' + esc(p.title) + '</title></g>'; });
  wrap.innerHTML = s + '</svg>';
  function pilih(id) {
    el.querySelectorAll('.node').forEach(function (n) { n.classList.toggle('on', n.getAttribute('data-n') === id); });
    el.querySelectorAll('.tepi').forEach(function (x) { x.classList.toggle('redup', x.getAttribute('data-a') !== id && x.getAttribute('data-b') !== id); });
    var p = Store.get('papers', id), k = peranDi(id, tid), rel = tepi.filter(function (e) { return e.dariId === id || e.keId === id; });
    var d = el.querySelector('#petaDetail');
    d.innerHTML = '<div class="chip-daftar">' + pilPrio(k) + pilBaca(p) + '</div><h3 style="margin-top:10px;overflow-wrap:anywhere">' + esc(p.title) + '</h3><p class="meta">' + esc([sitasi(p), p.venue, p.jenisStudi].filter(String).join(' · ')) + '</p>' +
      '<h4 class="sub-h">Mengapa terhubung</h4><div class="daftar">' + (rel.length ? rel.map(function (e) { var lain = Store.get('papers', e.dariId === id ? e.keId : e.dariId); return '<div class="baris" style="align-items:flex-start"><i style="width:12px;height:12px;border-radius:3px;background:' + JENIS_TEPI[e.jenis] + ';flex:none;margin-top:3px"></i><div class="teks"><b style="white-space:normal">' + esc(e.jenis + ' · ' + (lain ? sitasi(lain) : '')) + '</b><small style="white-space:normal">' + esc(e.alasan) + '</small></div></div>'; }).join('') : '<p class="meta">Tidak ada hubungan pada saringan ini.</p>') + '</div>' +
      '<button class="btn kecil utama" style="margin-top:10px" data-buka-p>Buka detail paper</button>';
    d.querySelector('[data-buka-p]').onclick = function () { bukaPaper(id, tid); };
  }
  el.querySelectorAll('.node').forEach(function (n) { n.addEventListener('click', function () { pilih(n.getAttribute('data-n')); }); n.addEventListener('keydown', function (e) { if (e.key === 'Enter') pilih(n.getAttribute('data-n')); }); });
  if (Lib.fokus && pos[Lib.fokus]) { pilih(Lib.fokus); Lib.fokus = ''; }
}
function usulanJaccard(el, tid) {
  var w = el.querySelector('#usulJ'); w.innerHTML = '<p class="meta">Menghitung…</p>';
  API.panggil('relasi.usulKataKunci', { topicId: tid }).then(function (u) {
    var j = function (x) { return String(x).replace('.', ','); };
    w.innerHTML = '<p class="meta">' + (u.ambang === null ? 'Ambang belum ditetapkan, sehingga semua pasangan dengan J lebih dari 0 ditampilkan. Ambang dapat diatur di Pengaturan.' : 'Ambang J ≥ ' + j(u.ambang) + '.') + ' ' + u.dihitung + ' paper berkata kunci dihitung' + (u.tanpaKataKunci ? ', ' + u.tanpaKataKunci + ' paper tanpa kata kunci dilewati' : '') + '.</p>' +
      (u.usulan.length ? '<div class="daftar">' + u.usulan.map(function (x, i) { var a = Store.get('papers', x.dariId), b = Store.get('papers', x.keId); return '<div class="baris" style="flex-wrap:wrap"><div class="teks" style="min-width:220px"><b style="white-space:normal">' + esc((a ? sitasi(a) : x.dariId) + ' ↔ ' + (b ? sitasi(b) : x.keId)) + '</b><small style="white-space:normal">J = ' + x.nSama + '/' + x.nGabung + ' = ' + j(x.j) + ' · sama: ' + esc(x.sama.join(', ')) + '</small></div><button class="btn kecil" data-setujui="' + i + '">Setujui…</button></div>'; }).join('') + '</div>' : '<p class="meta">Tidak ada usulan baru.</p>');
    w.querySelectorAll('[data-setujui]').forEach(function (bt) { bt.onclick = function () { var x = u.usulan[Number(bt.getAttribute('data-setujui'))];
      formModal({ judul: 'Simpan hubungan kata kunci', spes: [{ k: 'alasan', l: 'Alasan (wajib)', tipe: 'textarea', wajib: true, baris: 3 }], row: { alasan: 'Kata kunci sama: ' + x.sama.join(', ') + ' (J = ' + j(x.j) + ').' },
        simpan: function (d) { return T('relasi.simpan', { dariId: x.dariId, keId: x.keId, jenis: 'Kata kunci sama', alasan: d.alasan }); }, pesan: 'Hubungan tersimpan ✓', selesai: function () { usulanJaccard(el, tid); } }); }; });
  }, function (e) { w.innerHTML = ''; toast(e.message, true); });
}

/* ---- detail paper: tangga status baca, peran per topik, hubungan, tautan */
function bukaPaper(id, tidAsal) {
  var p = Store.get('papers', id); if (!p) return;
  var tp = petaLib().tp[id] || [], rel = petaLib().tepi.filter(function (e) { return e.dariId === id || e.keId === id; }), lk = Store.all('project_papers').filter(function (x) { return x.paperId === id; });
  var tulis = Sesi.principal() || tp.some(function (r) { return bolehTulisTopikKu(r.keId); }), me = (Sesi.me || {}).personId, tid = tidAsal || (tp[0] || {}).keId;
  var baris = function (l, v) { return ada(v) ? '<dt>' + l + '</dt><dd style="white-space:pre-wrap">' + esc(Array.isArray(v) ? v.join(', ') : v) + '</dd>' : ''; };
  var si = CC.STATUS_BACA.indexOf(p.statusBaca);
  var isi = '<p class="meta" style="margin-top:0"><b>' + esc(sitasi(p)) + '</b> · ' + esc([p.authors, p.year || 't.t.', p.jenisStudi, p.venue, p.peringkat].filter(String).join(' · ')) + '</p>' +
    '<div class="chip-daftar" style="margin:6px 0 10px">' + pilBaca(p) + (p.subtopik ? '<span class="pil garis">' + esc(jalur(p.subtopik).join(' › ')) + '</span>' : '') + pil(p.verification || 'belum', p.verification === 'terverifikasi' ? 'Metadata terverifikasi' : 'Metadata belum diverifikasi') + (CC.u.bool(p.dikutip) ? '<span class="pil s-selesai">Dikutip di naskah</span>' : '') + (p.doi ? '<a class="pil garis" href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI ' + esc(p.doi) + '</a>' : '') + (p.url ? '<a class="pil garis" href="' + esc(p.url) + '" target="_blank" rel="noopener">Tautan</a>' : '') + '</div>' +
    '<h4 class="sub-h">Status membaca</h4><div class="tangga" id="baca">' + CC.STATUS_BACA.map(function (s, i) { return '<button data-s="' + s + '" class="' + (s === p.statusBaca ? 'on' : i < si ? 'lewat' : '') + '"' + (tulis ? '' : ' disabled') + '>' + s + '</button>'; }).join('') + '</div>' + (!p.statusBaca ? '<p class="meta">Status lama: ' + nilai(p.readStatus) + '. Pilih status baru atau jalankan pemindahan data Library.</p>' : '') +
    '<h4 class="sub-h">Topik dan peran paper</h4><div class="daftar">' + (tp.length ? tp.map(function (r) { var t = Store.get('topics', r.keId); if (!t) return ''; var bisa = bolehTulisTopikKu(t.topicId); return '<div class="baris" style="flex-wrap:wrap"><div class="teks"><b>' + esc(t.kode + ' · ' + t.nama) + '</b></div>' + (bisa ? '<select class="saring" data-peran-t="' + t.topicId + '" aria-label="Peran di ' + esc(t.kode) + '"><option value="">P? belum ditetapkan</option>' + Object.keys(CC.PERAN_PAPER).map(function (k) { return '<option value="' + k + '"' + (r.peran === k ? ' selected' : '') + '>' + k + ' · ' + CC.PERAN_PAPER[k] + '</option>'; }).join('') + '</select><button class="btn kecil" data-lepas-topik="' + t.topicId + '" aria-label="Lepas dari topik">' + ikon('x', 'k') + '</button>' : pilPrio(r.peran)) + '</div>'; }).join('') : '<p class="meta">Belum masuk topik.</p>') + '</div>' + (tulis || Sesi.principal() ? '<button class="btn kecil" id="tTopik" style="margin-top:6px">' + ikon('plus', 'k') + ' Masukkan ke topik</button>' : '') +
    (ada(p.summary) ? '<h4 class="sub-h">Ringkasan</h4><p style="margin:0;line-height:1.6">' + esc(p.summary) + '</p>' : '') +
    '<h4 class="sub-h">Lembar ekstraksi</h4><dl class="isian">' + baris('Masalah', p.problem) + baris('Teori / konsep', p.theory) + baris('Metode dan data', p.method) + baris('Kategori metode', p.kategoriMetode) + baris('Variabel', p.variabel) + baris('Temuan utama', p.findings) + baris('Gap', p.gap) + baris('Keterbatasan', p.limitations) + baris('Ide penelitian', p.ide) + baris('Catatan', p.catatan) + baris('Kata kunci', p.kataKunci) + '</dl>' +
    (CC.u.arr(['problem', 'method', 'findings', 'limitations'].filter(function (k) { return !ada(p[k]); })).length ? '<p class="meta">Kolom inti yang belum terisi: ' + ['problem', 'method', 'findings', 'limitations'].filter(function (k) { return !ada(p[k]); }).map(function (k) { return { problem: 'masalah', method: 'metode', findings: 'temuan', limitations: 'keterbatasan' }[k]; }).join(', ') + '.</p>' : '') +
    '<h4 class="sub-h">Hubungan dengan paper lain</h4><div class="daftar">' + (rel.length ? rel.map(function (e) { var lain = Store.get('papers', e.dariId === id ? e.keId : e.dariId); return '<div class="baris" style="align-items:flex-start"><span class="pil garis">' + esc(e.jenis) + '</span><div class="teks"><b style="white-space:normal">' + esc(lain ? sitasi(lain) + ' · ' + lain.title : '') + '</b><small style="white-space:normal">' + esc(e.alasan) + '</small></div>' + (Sesi.principal() || e.dibuatOleh === me ? '<button class="btn kecil" data-hapus-rel="' + e.relId + '" aria-label="Hapus hubungan">' + ikon('x', 'k') + '</button>' : '') + '</div>'; }).join('') : '<p class="meta">Belum ada.</p>') + '</div>' + (tulis ? '<button class="btn kecil" id="tRel" style="margin-top:6px">' + ikon('plus', 'k') + ' Tambah hubungan</button>' : '') +
    '<h4 class="sub-h">Dipakai di proyek</h4><div class="daftar">' + (lk.length ? lk.map(function (x) { return '<a class="baris klik" href="#/proyek/' + x.projectId + '/literatur" style="text-decoration:none;color:inherit">' + ikon('folder', 'k') + '<div class="teks"><b>' + esc(namaProyek(x.projectId)) + '</b><small>' + esc([x.role, x.theme, CC.u.bool(x.inSota) ? 'SOTA' : ''].filter(String).join(' · ')) + '</small></div></a>'; }).join('') : '<p class="meta">Belum dipakai di proyek.</p>') + '</div>' +
    '<p class="meta" style="margin-top:12px">' + esc(p.paperId) + ' · Asal: ' + esc(p.asal || 'Input manual') + (p.kodeRiset ? ' · Kode di Research Notebook: ' + esc(p.kodeRiset) : '') + '</p>';
  var m = Modal.buka({ judul: p.title, lebar: true, isi: isi, tanpaFokus: true,
    kaki: (tid && peranDi(id, tid) ? '<button class="btn" data-ke-peta style="margin-right:auto">' + ikon('grafik', 'k') + ' Lihat di Paper Map</button>' : '') + (Sesi.principal() ? '<button class="btn" data-tautkan>' + ikon('tautan', 'k') + ' Tautkan ke proyek</button>' : '') + (tulis ? '<button class="btn" data-ubah>' + ikon('ubah', 'k') + ' Ubah lembar ekstraksi</button>' : '') + '<button class="btn utama" data-tutup>Tutup</button>' });
  var ulang = function () { m.tutup(); setTimeout(function () { bukaPaper(id, tidAsal); }, 30); };
  m.el.querySelectorAll('a[href^="#/"]').forEach(function (a) { a.addEventListener('click', function () { m.tutup(); }); });
  m.el.querySelectorAll('#baca [data-s]').forEach(function (b) { b.onclick = function () { if (b.classList.contains('on')) return; T('paper.statusBaca', { paperId: id, statusBaca: b.getAttribute('data-s') }).then(ulang, function (e) { toast(e.message, true); }); }; });
  m.el.querySelectorAll('[data-peran-t]').forEach(function (s) { s.onchange = function () { T('paper.topik', { paperId: id, topicId: s.getAttribute('data-peran-t'), peran: s.value }).then(function () { toast('Peran diperbarui ✓'); }, function (e) { toast(e.message, true); }); }; });
  m.el.querySelectorAll('[data-lepas-topik]').forEach(function (b) { b.onclick = function () { Modal.konfirmasi('Lepas dari topik?', 'Paper tetap ada di Library; hanya keterkaitannya dengan topik ini yang dilepas.', 'Lepas', true).then(function (ya) { if (ya) T('paper.topik', { paperId: id, topicId: b.getAttribute('data-lepas-topik'), lepas: true }).then(ulang, function (e) { toast(e.message, true); }); }); }; });
  m.el.querySelectorAll('[data-hapus-rel]').forEach(function (b) { b.onclick = function () { T('relasi.hapus', { relId: b.getAttribute('data-hapus-rel') }).then(ulang, function (e) { toast(e.message, true); }); }; });
  var x = m.el.querySelector('#tTopik'); if (x) x.onclick = function () {
    var sudah = {}; tp.forEach(function (r) { sudah[r.keId] = 1; });
    var calon = topikUrut().filter(function (t) { return !sudah[t.topicId] && bolehTulisTopikKu(t.topicId); }); if (!calon.length) { toast('Tidak ada topik lain yang dapat Anda isi.'); return; }
    formModal({ judul: 'Masukkan ke topik', spes: [{ k: 'topicId', l: 'Topik', tipe: 'select', opsi: calon.map(function (t) { return { v: t.topicId, l: t.kode + ' · ' + t.nama }; }) }, { k: 'peran', l: 'Peran paper di topik ini', tipe: 'select', opsi: [{ v: '', l: 'P? belum ditetapkan' }].concat(Object.keys(CC.PERAN_PAPER).map(function (k) { return { v: k, l: k + ' · ' + CC.PERAN_PAPER[k] }; })) }],
      simpan: function (d) { d.paperId = id; return T('paper.topik', d); }, selesai: ulang });
  };
  var tr = m.el.querySelector('#tRel'); if (tr) tr.onclick = function () {
    var calon = paperAktif().filter(function (o) { return o.paperId !== id; });
    var dekat = {}; tp.forEach(function (r) { Object.keys(petaLib().pt[r.keId] || {}).forEach(function (pid) { dekat[pid] = 1; }); });
    calon = urutkan(calon, function (o) { return (dekat[o.paperId] ? '0' : '1') + sitasi(o); });
    formModal({ judul: 'Tambah hubungan', spes: [{ k: 'keId', l: 'Paper lain', tipe: 'select', penuh: true, opsi: calon.map(function (o) { return { v: o.paperId, l: sitasi(o) + ' · ' + String(o.title).slice(0, 70) }; }) }, { k: 'jenis', l: 'Jenis hubungan', tipe: 'select', opsi: CC.JENIS_HUBUNGAN }, { k: 'alasan', l: 'Alasan (wajib)', tipe: 'textarea', wajib: true, baris: 2, bantu: 'Contoh: "Paper ini memperluas model biaya pada paper rujukan."' }],
      simpan: function (d) { d.dariId = id; return T('relasi.simpan', d); }, pesan: 'Hubungan tersimpan ✓', selesai: ulang });
  };
  var u = m.el.querySelector('[data-ubah]'); if (u) u.onclick = function () { m.tutup(); lembarEkstraksi(id, tid); };
  var pk = m.el.querySelector('[data-ke-peta]'); if (pk) pk.onclick = function () { m.tutup(); Lib.fokus = id; location.hash = '#/pustaka/' + tid + '/peta'; };
  var t = m.el.querySelector('[data-tautkan]'); if (t) t.onclick = function () { m.tutup(); formModal({ judul: 'Tautkan ke proyek', spes: [{ k: 'projectId', l: 'Proyek', tipe: 'select', opsi: opsiProyek(), penuh: true }].concat(SPES.project_papers()), simpan: function (d) { d.paperId = id; return T('paper.tautkan', d); }, pesan: 'Ditautkan ✓' }); };
  if (/^#\/pustaka\/PPR/.test(location.hash)) history.replaceState(null, '', '#/pustaka');
}
function detailPaper(id) { bukaPaper(id); }   // nama lama dipakai modul Projects

/* ---- lembar ekstraksi: satu formulir untuk paper baru maupun lama */
function lembarEkstraksi(id, tid) {
  var p = id ? Store.get('papers', id) : null, topik = topikUrut().filter(function (t) { return bolehTulisTopikKu(t.topicId); });
  if (!p && !topik.length) { toast(Sesi.principal() ? 'Buat topik riset lebih dulu.' : 'Anda belum menjadi kontributor di topik mana pun.', true); return; }
  var row = p ? Object.assign({}, p) : { topicId: tid && bolehTulisTopikKu(tid) ? tid : topik[0].topicId, year: '', jenisStudi: 'Primary', statusBaca: 'To Read', verification: 'belum', peran: '' };
  var G1 = [{ k: 'title', l: 'Judul', wajib: true, penuh: true }, { k: 'authors', l: 'Penulis', penuh: true, ph: 'Nama, A.; Nama, B.' }, { k: 'citation', l: 'Sitasi singkat', bantu: 'Kosongkan: dibentuk dari penulis dan tahun' }, { k: 'year', l: 'Tahun terbit', tipe: 'number' }, { k: 'venue', l: 'Jurnal / prosiding' }, { k: 'doi', l: 'DOI', ph: '10.xxxx/…', bantu: 'Dicek otomatis agar tidak ganda.' }, { k: 'url', l: 'Tautan lain (https)', penuh: true }, { k: 'volume', l: 'Volume' }, { k: 'issue', l: 'Nomor' }, { k: 'pages', l: 'Halaman' },
    { k: 'peringkat', l: 'Peringkat sumber', tipe: 'select', opsi: [{ v: '', l: 'Belum diisi' }].concat(CC.PERINGKAT.filter(String)) }, { k: 'verification', l: 'Verifikasi metadata ke sumber asli', tipe: 'select', opsi: CC.VERIFIKASI }, { k: 'verifiedAt', l: 'Tanggal verifikasi', tipe: 'date' }, { k: 'verifiedSource', l: 'Sumber verifikasi', ph: 'mis. halaman penerbit / Crossref' }];
  var G2 = (p ? [] : [{ k: 'topicId', l: 'Topik', tipe: 'select', wajib: true, opsi: topik.map(function (t) { return { v: t.topicId, l: t.kode + ' · ' + t.nama }; }) }, { k: 'peran', l: 'Peran paper di topik', tipe: 'select', opsi: [{ v: '', l: 'P? belum ditetapkan' }].concat(Object.keys(CC.PERAN_PAPER).map(function (k) { return { v: k, l: k + ' · ' + CC.PERAN_PAPER[k] }; })) }])
    .concat([{ k: 'subtopik', l: 'Subtopik (pakai > untuk sub-subtopik)', penuh: true, bantu: 'Pilih dari daftar agar pengelompokan konsisten.' }, { k: 'jenisStudi', l: 'Jenis studi', tipe: 'select', opsi: [''].concat(CC.JENIS_STUDI) }, { k: 'statusBaca', l: 'Status baca', tipe: 'select', opsi: (p && !p.statusBaca ? [{ v: '', l: '(belum dipindah, tetap)' }] : []).concat(CC.STATUS_BACA), bantu: 'Extracted perlu masalah, metode, temuan, dan keterbatasan terisi; Synthesized hanya lewat sintesis.' }, { k: 'dikutip', l: 'Sudah dikutip di naskah', tipe: 'cek' }, { k: 'kodeRiset', l: 'Kode paper di Research Notebook', ph: 'mis. R01:pp50' }]);
  var G3 = [{ k: 'summary', l: 'Ringkasan (4 sampai 6 kalimat, tampil di Mind Map)', tipe: 'textarea', baris: 3 }, { k: 'problem', l: 'Masalah yang diangkat', tipe: 'textarea', baris: 2 }, { k: 'theory', l: 'Teori / konsep yang dipakai', tipe: 'textarea', baris: 2 }, { k: 'method', l: 'Metode dan data', tipe: 'textarea', baris: 2 }, { k: 'kategoriMetode', l: 'Kategori metode (pisahkan koma)', penuh: true, ph: 'mis. DES, system dynamics, SLR' }, { k: 'variabel', l: 'Variabel', penuh: true },
    { k: 'tagTeori', l: 'Tag teori', penuh: true, bantu: 'Pisahkan dengan koma, pakai > untuk anak cabang. Nama cabang yang sama dengan paper lain membuat cabangnya menyatu.' }, { k: 'tagMasalah', l: 'Tag masalah', penuh: true }, { k: 'tagTemuan', l: 'Tag temuan', penuh: true }, { k: 'tagGap', l: 'Tag gap', penuh: true },
    { k: 'findings', l: 'Temuan utama', tipe: 'textarea', baris: 2 }, { k: 'gap', l: 'Research gap', tipe: 'textarea', baris: 2 }, { k: 'limitations', l: 'Keterbatasan', tipe: 'textarea', baris: 2 }, { k: 'ide', l: 'Ide penelitian yang muncul', tipe: 'textarea', baris: 2 }, { k: 'catatan', l: 'Catatan (relevansi, kutipan, halaman)', tipe: 'textarea', baris: 2 }, { k: 'kataKunci', l: 'Kata kunci (pisahkan koma)', tipe: 'daftar', penuh: true }, { k: 'abstrak', l: 'Abstrak', tipe: 'textarea', baris: 3 }];
  var isi = '<p class="meta" style="margin-top:0">Isi yang Anda ketahui saja. Kolom kosong tetap kosong, tidak diisi tebakan.</p><h4 class="sub-h">Identitas</h4>' + formHTML(G1, row) + '<h4 class="sub-h">Pemetaan</h4>' + formHTML(G2, row) + '<h4 class="sub-h">Ekstraksi</h4>' + formHTML(G3, row) + '<datalist id="dlSub"></datalist>';
  var pr = Sesi.principal();
  var m = Modal.buka({ judul: p ? 'Lembar ekstraksi · ' + sitasi(p) : 'Tambah paper', lebar: true, isi: isi,
    kaki: (p && pr ? '<button class="btn bahaya" data-arsip-p style="margin-right:auto">' + ikon('arsip', 'k') + (CC.u.bool(p.arsip) ? ' Buka arsip' : ' Arsipkan') + '</button>' : '') + '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
  var forms = m.el.querySelectorAll('form'), inp = m.el.querySelector('[name="subtopik"]'), dl = m.el.querySelector('#dlSub'), sel = m.el.querySelector('[name="topicId"]');
  inp.setAttribute('list', 'dlSub');
  function isiDaftar() { var set = {}, tt = sel ? sel.value : tid; (tt ? paperTopik(tt) : paperAktif()).forEach(function (x) { var s = jalur(x.subtopik); for (var i = 1; i <= s.length; i++) set[s.slice(0, i).join(' > ')] = 1; }); dl.innerHTML = Object.keys(set).sort().map(function (v) { return '<option value="' + esc(v) + '">'; }).join(''); }
  isiDaftar(); if (sel) sel.addEventListener('change', isiDaftar);
  [].forEach.call(forms, function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); }); });
  m.el.querySelector('[data-simpan]').onclick = function () {
    var d = Object.assign(bacaForm(forms[0], G1), bacaForm(forms[1], G2), bacaForm(forms[2], G3)), wajib = {};
    if (!d.title) wajib.title = 'Wajib diisi.';
    if (d.year !== '' && !(Number.isInteger(Number(d.year)) && d.year >= 1900 && d.year <= 2100)) wajib.year = 'Tahun 4 digit, 1900 sampai 2100.';
    if (d.url && !/^https?:\/\//i.test(d.url)) wajib.url = 'Harus diawali http:// atau https://';
    if (Object.keys(wajib).length) { [].forEach.call(forms, function (f) { tandaiGalat(f, wajib); }); toast('Periksa isian yang ditandai.', true); return; }
    d.subtopik = jalur(d.subtopik).join(' > ');
    var topik = null; if (!p) { topik = { topicId: d.topicId, peran: d.peran }; delete d.topicId; delete d.peran; } else d.paperId = p.paperId;
    if (p && (d.statusBaca === p.statusBaca || !d.statusBaca)) delete d.statusBaca;
    var b = this; b.classList.add('sibuk');
    T('paper.simpan', topik ? { row: d, topik: topik } : { row: d }).then(function (h) { m.tutup(); toast((h && h.info) || (p ? 'Lembar ekstraksi tersimpan ✓' : 'Paper tersimpan ✓')); },
      function (e) { b.classList.remove('sibuk'); [].forEach.call(forms, function (f) { tandaiGalat(f, e.fields); }); toast(e.message, true); });
  };
  var ar = m.el.querySelector('[data-arsip-p]'); if (ar) ar.onclick = function () { var jadi = !CC.u.bool(p.arsip); T('ent.hapus', { t: 'papers', id: p.paperId, pulihkan: !jadi }).then(function () { m.tutup(); toast(jadi ? 'Paper diarsipkan' : 'Paper aktif kembali'); }, function (e) { toast(e.message, true); }); };
}

/* ---- impor CSV (mis. ekspor Scopus) dengan pratinjau; duplikat DOI/judul diputuskan server */
var KOLOM_CSV = { title: ['title', 'article title', 'document title', 'judul'], authors: ['authors', 'author', 'penulis', 'author full names'], year: ['year', 'publication year', 'tahun'], venue: ['source title', 'journal', 'jurnal', 'publication title', 'venue', 'source'], doi: ['doi'], url: ['link', 'url', 'tautan'], abstrak: ['abstract', 'abstrak'], kataKunci: ['author keywords', 'keywords', 'kata kunci'] };
function uraiCSV(teks) {
  teks = String(teks || '').replace(/^﻿/, '');
  var pertama = (teks.split('\n', 1)[0] || ''), hitung = function (c) { return pertama.split(c).length; };
  var pisah = hitung('\t') > hitung(',') && hitung('\t') > hitung(';') ? '\t' : hitung(';') > hitung(',') ? ';' : ',';
  var out = [], baris = [], sel = '', kutip = false;
  for (var i = 0; i < teks.length; i++) {
    var c = teks[i];
    if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c; }
    else if (c === '"') kutip = true;
    else if (c === pisah) { baris.push(sel); sel = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; baris.push(sel); out.push(baris); baris = []; sel = ''; }
    else sel += c;
  }
  if (sel !== '' || baris.length) { baris.push(sel); out.push(baris); }
  return out.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
}
function bersihDOI(s) { return String(s || '').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim().toLowerCase(); }
function normJudul(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
function periksaCSV(teks) {
  var g = uraiCSV(teks), s = { baris: [], n: 0, dup: 0, galat: '' };
  if (g.length < 2) { s.galat = 'Belum ada data. Tempel isi CSV lengkap dengan baris judul kolom.'; return s; }
  var kepala = g[0].map(function (h) { return h.trim().toLowerCase(); }), idx = {};
  Object.keys(KOLOM_CSV).forEach(function (k) { for (var i = 0; i < KOLOM_CSV[k].length; i++) { var j = kepala.indexOf(KOLOM_CSV[k][i]); if (j > -1) { idx[k] = j; break; } } });
  if (idx.title === undefined) { s.galat = 'Kolom judul (Title atau Judul) tidak ditemukan pada baris pertama.'; return s; }
  var dois = {}, judul = {}; Store.all('papers').forEach(function (p) { var d = bersihDOI(p.doi); if (d) dois[d] = 1; judul[normJudul(p.title)] = 1; });
  g.slice(1).forEach(function (r) {
    var ambil = function (k) { return idx[k] === undefined ? '' : String(r[idx[k]] || '').trim(); }, j = ambil('title'); if (!j) return;
    s.n++; var doi = bersihDOI(ambil('doi')), nj = normJudul(j);
    if ((doi && dois[doi]) || judul[nj]) s.dup++;
    if (doi) dois[doi] = 1; judul[nj] = 1;
    s.baris.push({ title: j, authors: ambil('authors'), year: ambil('year'), venue: ambil('venue'), doi: ambil('doi'), url: ambil('url'), abstrak: ambil('abstrak').slice(0, 20000), kataKunci: ambil('kataKunci').split(';').map(function (x) { return x.trim(); }).filter(Boolean) });
  });
  return s;
}
function imporCSV(tid) {
  var topik = topikUrut().filter(function (t) { return bolehTulisTopikKu(t.topicId); }), hasil = null;
  if (!topik.length) { toast('Buat atau dapatkan akses ke topik riset lebih dulu.', true); return; }
  var isi = '<p class="meta" style="margin-top:0">Pilih berkas atau tempel isi CSV, misalnya ekspor Scopus. Kolom yang dibaca: Title, Authors, Year, Source title, DOI, Link, Abstract, Author Keywords (atau Judul, Penulis, Tahun, Jurnal). Pemisah koma, titik koma, atau tab dikenali otomatis. Paper hasil impor berperan P? (belum ditetapkan), berasal "Impor CSV", dan metadatanya belum terverifikasi. Paper yang DOI atau judulnya sudah ada tidak dibuat ulang, hanya ditautkan ke topik.</p>' +
    '<div class="form"><div class="fld penuh"><label for="csvFile">Berkas CSV</label><input type="file" id="csvFile" accept=".csv,.tsv,.txt,text/csv"></div>' +
    '<div class="fld penuh"><label for="csvTeks">Atau tempel isi CSV</label><textarea id="csvTeks" rows="6" style="font-family:Consolas,monospace;font-size:12.5px"></textarea></div>' +
    '<div class="fld"><label for="csvTopik">Masukkan ke topik</label><select id="csvTopik">' + topik.map(function (t) { return '<option value="' + t.topicId + '"' + (t.topicId === tid ? ' selected' : '') + '>' + esc(t.kode + ' · ' + t.nama) + '</option>'; }).join('') + '</select></div>' +
    '<div class="fld"><label for="csvStatus">Status awal</label><select id="csvStatus"><option>To Read</option><option>Reading</option></select><small class="bantu">Extracted memerlukan lembar ekstraksi terisi, jadi tidak tersedia untuk impor.</small></div></div><div id="csvPra"></div>';
  var m = Modal.buka({ judul: 'Impor CSV ke Research Library', lebar: true, isi: isi, kaki: '<button class="btn" data-tutup>Tutup</button><button class="btn" data-periksa>Periksa data</button><button class="btn utama" data-impor-ok>Impor</button>' });
  var ta = m.el.querySelector('#csvTeks');
  m.el.querySelector('#csvFile').onchange = function () { var f = this.files && this.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { ta.value = String(rd.result || ''); periksa(); }; rd.readAsText(f); };
  function periksa() {
    hasil = periksaCSV(ta.value); var w = m.el.querySelector('#csvPra');
    if (hasil.galat) { w.innerHTML = '<div class="catatan peringatan" style="margin-top:10px">' + esc(hasil.galat) + '</div>'; return; }
    w.innerHTML = '<p class="meta" style="margin-top:10px"><b>' + hasil.n + '</b> baris berjudul terbaca; <b>' + hasil.dup + '</b> tampaknya sudah ada di Library (akan ditautkan saja); <b>' + (hasil.n - hasil.dup) + '</b> paper baru.' + (hasil.n > 500 ? ' Maksimal 500 baris per impor; pecah berkasnya.' : '') + '</p>' + (hasil.baris.length ? '<ol class="meta">' + hasil.baris.slice(0, 5).map(function (r) { return '<li>' + esc(r.title) + (r.year ? ' (' + esc(r.year) + ')' : '') + '</li>'; }).join('') + '</ol>' : '');
  }
  m.el.querySelector('[data-periksa]').onclick = periksa;
  m.el.querySelector('[data-impor-ok]').onclick = function () {
    if (!hasil) periksa(); if (!hasil || hasil.galat || !hasil.baris.length) return;
    if (hasil.baris.length > 500) { toast('Maksimal 500 baris per impor.', true); return; }
    var b = this; b.classList.add('sibuk');
    T('paper.imporCsv', { topicId: m.el.querySelector('#csvTopik').value, statusAwal: m.el.querySelector('#csvStatus').value, baris: hasil.baris }).then(function (h) {
      m.tutup(); toast(h.baru + ' paper baru, ' + h.ganda + ' sudah ada (ditautkan ke topik)' + (h.galat.length ? ', ' + h.galat.length + ' baris dilewati' : '') + '. Tetapkan peran dan subtopiknya di lembar ekstraksi.');
    }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
}

/* ---- pemindahan data Library lama: tema Literature Matrix → topik, readStatus → status baca (ditinjau per baris) */
function bannerMigrasiLibrary() {
  if (!Sesi.principal() || setelan('MIGRASI_LIBRARY')) return '';
  var lama = Store.all('papers').filter(function (p) { return !p.statusBaca; }).length;
  if (!lama) return '';
  return '<div class="catatan peringatan" style="margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>' + lama + ' paper dari versi sebelumnya belum memakai status baca dan topik baru.</b><br>Tinjau usulan topik dari kolom Tema di Literature Matrix dan usulan status baca per paper. Status dan prioritas lama tidak dipetakan otomatis; cadangan dibuat lebih dulu.</div><button class="btn utama" data-migrasi-lib>Tinjau pemindahan</button></div>';
}
function bukaMigrasiLibrary() {
  API.panggil('library.usulan', {}).then(function (u) {
    var opsiT = u.topik.map(function (t) { return { v: t.topicId, l: t.kode + ' · ' + t.nama }; });
    var isi = '<p class="meta" style="margin-top:0">Langkah ini membuat topik dari tema lama, menautkan paper ke topik (peran P? belum ditetapkan), dan mengisi status baca yang Anda setujui. Kolom lama (status baca lama, tema, prioritas) tidak dihapus. Paper yang diusulkan Extracted tetapi kolom intinya belum lengkap otomatis diturunkan ke Reading.</p>' +
      '<h4 class="sub-h">1. Tema menjadi topik (' + u.tema.length + ')</h4>' + (u.tema.length ? '<div class="tblwrap" style="max-height:34vh;overflow:auto"><table class="tbl"><thead><tr><th>Tema lama</th><th>Paper</th><th>Tindakan</th><th>Nama topik</th><th>Kode</th><th>Gabung ke</th></tr></thead><tbody>' +
        u.tema.map(function (t, i) { return '<tr data-ti="' + i + '"><td>' + esc(t.teks) + '</td><td>' + t.nPaper + '</td><td><select class="saring" data-f="aksi"><option value="baru">Topik baru</option>' + (opsiT.length ? '<option value="gabung">Gabung</option>' : '') + '<option value="lewati">Lewati</option></select></td><td><input class="saring" data-f="nama" value="' + esc(t.teks) + '" aria-label="Nama topik" style="width:170px"></td><td><input class="saring" data-f="kode" value="' + esc(t.kodeUsul) + '" aria-label="Kode topik" style="width:80px"></td><td><select class="saring" data-f="topicId">' + opsiT.map(function (o) { return '<option value="' + o.v + '">' + esc(o.l) + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="meta">Tidak ada tema di Literature Matrix.</p>') +
      (u.tanpaTopik ? '<p class="meta">' + u.tanpaTopik + ' paper tidak bertema sehingga tidak masuk topik mana pun; Anda dapat memasukkannya kemudian lewat detail paper.</p>' : '') +
      '<h4 class="sub-h">2. Status baca (' + u.paper.length + ' paper)</h4><div class="tblwrap" style="max-height:38vh;overflow:auto"><table class="tbl"><thead><tr><th>Paper</th><th>Status lama</th><th>Status baru</th><th>Catatan</th></tr></thead><tbody>' +
      u.paper.map(function (x, i) { return '<tr data-pi="' + i + '"><td style="white-space:normal;max-width:320px">' + esc(x.judul) + '</td><td>' + nilai(x.lama) + '</td><td><select class="saring" data-f="statusBaca"><option value="">(tunda)</option>' + ['To Read', 'Reading', 'Extracted'].map(function (s) { return '<option' + (s === x.usul ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td><td style="white-space:normal"><small class="meta">' + esc(x.catatan) + (x.intiKurang && x.intiKurang.length ? (x.catatan ? '; ' : '') + 'kolom inti kosong: ' + x.intiKurang.join(', ') : '') + '</small></td></tr>'; }).join('') + '</tbody></table></div>';
    var m = Modal.buka({ judul: 'Pindahkan data Research Library', lebar: true, isi: isi, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan pemindahan</button>' });
    m.el.querySelector('[data-simpan]').onclick = function () {
      var tema = u.tema.map(function (t, i) { var tr = m.el.querySelector('[data-ti="' + i + '"]'), f = function (k) { var x = tr.querySelector('[data-f=' + k + ']'); return x ? x.value.trim() : ''; }; return { kunci: t.kunci, teks: t.teks, aksi: f('aksi'), nama: f('nama'), kode: f('kode'), topicId: f('topicId') }; });
      var paper = u.paper.map(function (x, i) { return { paperId: x.paperId, statusBaca: m.el.querySelector('[data-pi="' + i + '"] [data-f=statusBaca]').value }; }).filter(function (x) { return x.statusBaca; });
      var tb = this; tb.classList.add('sibuk');
      T('library.migrasi', { tema: tema, paper: paper }).then(function (h) { m.tutup(); var r = h.ringkas || {}; toast(r.topikBaru + ' topik dibuat, ' + r.tautan + ' tautan paper, ' + r.paper + ' status baca' + (r.diturunkan ? ' (' + r.diturunkan + ' diturunkan)' : '') + '. Cadangan: ' + r.cadangan); Store.periksa(true); }, function (e) { tb.classList.remove('sibuk'); toast(e.message, true); });
    };
  }, function (e) { toast(e.message, true); });
}
