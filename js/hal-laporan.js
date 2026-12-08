/* ============================================================================
 * KELINDAN · AI Intelligence (F-19, berbasis aturan), Laporan (F-21), Pengaturan (F-02)
 * ==========================================================================*/
Halaman.ai = {
  judul: 'AI Intelligence',
  render: function () {
    var saran = [], kini = hariIni();
    Store.all('projects').forEach(function (p) {
      if (CC.u.bool(p.arsip)) return; var s = Store.status(p), c = checkpointTerakhir(p.projectId), nx = tugasBerikut(p.projectId);
      if (s.status === 'Kritis' || s.status === 'Dingin') saran.push({ b: s.status === 'Kritis' ? 3 : 2, i: 'awas', p: 'p4', t: p.nama + ' ' + s.status.toLowerCase(), s: 'Tidak ada aktivitas ' + s.hari + ' hari.' + (nx ? ' Mulai lagi dari: ' + nx.nama + '.' : ' Belum ada tugas terbuka; tambahkan langkah berikutnya.'), h: '#/proyek/' + p.projectId + '/brief' });
      if (!c && tugasProyek(p.projectId).length) saran.push({ b: 1, i: 'pin', p: 'p2', t: p.nama + ' belum punya checkpoint', s: 'Simpan checkpoint agar Re-entry Brief bisa disusun.', h: '#/proyek/' + p.projectId + '/brief' });
      if (c && s.tAkhir && c.tanggal < s.tAkhir && CC.u.hari(c.tanggal, kini) > 14) saran.push({ b: 1, i: 'jam', p: 'p2', t: 'Checkpoint ' + (p.singkatan || p.nama) + ' sudah usang', s: 'Checkpoint terakhir ' + tgl(c.tanggal) + ', sementara ada aktivitas sesudahnya.', h: '#/proyek/' + p.projectId + '/brief' });
    });
    Store.all('tasks').forEach(function (t) { if (t.status !== 'Selesai' && tugasTerblokir(t) && t.status === 'Berjalan') saran.push({ b: 2, i: 'kunci', p: 'p3', t: 'Tugas berjalan padahal prasyarat belum selesai', s: t.nama + ' · ' + namaProyek(t.projectId), h: '#/proyek/' + t.projectId + '/tugas' }); });
    Store.all('project_papers').forEach(function (l) { var p = Store.get('papers', l.paperId); if (CC.u.bool(l.inSota) && p && p.verification !== 'terverifikasi') saran.push({ b: 2, i: 'library', p: 'p3', t: 'Paper SOTA belum terverifikasi', s: (p.citation || p.title) + ' · ' + namaProyek(l.projectId), h: '#/pustaka/' + p.paperId }); });
    /* saran tautan konsep: nama/alias konsep muncul di journal atau tema paper proyek, tetapi belum ditautkan */
    Store.all('concepts').forEach(function (c) {
      var nama = [c.namaBaku].concat(CC.u.arr(c.alias)).map(function (x) { return String(x).toLowerCase().trim(); }).filter(function (x) { return x.length >= 4; }), sudah = CC.u.arr(c.projectIds), calon = {};
      Store.all('journal').forEach(function (j) { if (sudah.indexOf(j.projectId) < 0 && nama.some(function (n) { return String(j.isi).toLowerCase().indexOf(n) > -1; })) calon[j.projectId] = 1; });
      Store.all('project_papers').forEach(function (l) { if (sudah.indexOf(l.projectId) < 0 && nama.some(function (n) { return (String(l.relatedConcept) + ' ' + String(l.theme)).toLowerCase().indexOf(n) > -1; })) calon[l.projectId] = 1; });
      Object.keys(calon).forEach(function (pid) { if (Store.get('projects', pid)) saran.push({ b: 0, i: 'hub', p: 'p1', t: 'Tautkan konsep "' + c.namaBaku + '" ke ' + namaProyek(pid) + '?', s: 'Nama konsep disebut di journal atau tema paper proyek ini.', h: '#/pengetahuan/' + c.conceptId, tautkan: { c: c.conceptId, p: pid } }); });
    });
    saran = urutkan(saran, function (x) { return x.b; }, true);
    var inb = Store.all('inbox').filter(function (i) { return i.status === 'baru'; });
    var h = '<div class="catatan"><b>Analisis berbasis aturan, bukan model AI.</b> Saran di bawah dihitung dari data Anda dengan aturan tetap (status proyek, dependensi, verifikasi, kecocokan nama konsep). Tidak ada data yang dikirim ke layanan AI.</div>';
    h += '<div class="g-today" style="margin-top:16px"><div class="kol"><div class="kartu"><div class="judul-bag"><h2>Saran tindakan</h2><span class="isi-kanan meta">' + saran.length + '</span></div>' + (saran.length ? '<div class="daftar">' + saran.slice(0, 40).map(function (x, i) { return '<div class="baris klik" data-h="' + x.h + '"><span class="petak kecil ' + x.p + '">' + ikon(x.i, 'k') + '</span><div class="teks"><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div>' + (x.tautkan ? '<button class="btn kecil" data-tautkan="' + x.tautkan.c + '|' + x.tautkan.p + '">Tautkan</button>' : ikon('kanan', 'k')) + '</div>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('centang') + '<div>Tidak ada saran saat ini.</div></div>') + '</div></div>';
    h += '<div class="kol kanan"><div class="kartu"><div class="judul-bag"><h2>Ringkasan checkpoint</h2></div><div class="daftar">' + Store.all('projects').filter(function (p) { return !CC.u.bool(p.arsip) && checkpointTerakhir(p.projectId); }).slice(0, 8).map(function (p) { return '<div class="baris klik" data-brief="' + p.projectId + '"><span class="petak kecil p1">' + ikon('doc', 'k') + '</span><div class="teks"><b>' + esc(p.nama) + '</b><small>Salin Re-entry Brief</small></div></div>'; }).join('') + '</div></div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Klasifikasi Inbox</h2></div>' + (inb.length ? '<div class="daftar">' + inb.slice(0, 8).map(function (i) { return '<div class="baris"><div class="teks"><b>' + esc(String(i.isi).slice(0, 80)) + '</b><small>Tebakan aturan: ' + esc(CC.tebakJenisInbox(i.isi)) + '</small></div></div>'; }).join('') + '</div><a class="btn" href="#/inbox" style="margin-top:10px">Klasifikasikan di Inbox</a>' : '<p class="meta">Inbox kosong.</p>') + '</div></div></div>';
    return h;
  },
  pasang: function (ctx) {
    ctx.el.querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () { location.hash = b.getAttribute('data-h'); }; });
    ctx.el.querySelectorAll('[data-brief]').forEach(function (b) { b.onclick = function () { salin(teksBrief(Store.get('projects', b.getAttribute('data-brief')))); }; });
    ctx.el.querySelectorAll('[data-tautkan]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var x = b.getAttribute('data-tautkan').split('|'), c = Store.get('concepts', x[0]); b.classList.add('sibuk'); simpanEnt('concepts', { conceptId: c.conceptId, projectIds: CC.u.arr(c.projectIds).concat([x[1]]) }).then(function () { toast('Konsep ditautkan ✓'); }, function (er) { b.classList.remove('sibuk'); toast(er.message, true); }); }; });
  }
};

/* ------------------------------------------------ Laporan (PRD Tabel 12) */
function rentangOK(t, f) { t = String(t || '').slice(0, 10); return (!f.dari || t >= f.dari) && (!f.sampai || t <= f.sampai); }
function senin(iso) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return CC.u.hariIni(d); }
var WARNA = ['var(--aksen)', 'var(--ink)', '#C9A86A', '#8FA9C4', '#B7C9BE', '#D9A3A3', 'var(--garis-2)'];
var LAPORAN = [
  { id: 'aktivitas', l: 'Aktivitas mingguan', f: ['proyek', 'rentang'], xlsx: true, pdf: true, r: function (f) {
    var akt = aktivitasPerHari(f.proyek), m = {};
    Object.keys(akt).forEach(function (t) { if (rentangOK(t, f)) { var w = senin(t); m[w] = (m[w] || 0) + akt[t].length; } });
    var mg = Object.keys(m).sort().slice(-16);
    return { html: Grafik.batang(mg.map(function (w) { return { l: tgl(w).slice(0, 6), v: m[w], tip: 'Minggu ' + tgl(w) + ': ' + m[w] }; }), { w: 640, h: 230, label: 'Aktivitas per minggu' }) + tabelHTML([{ l: 'Minggu mulai', h: function (w) { return tgl(w); } }, { l: 'Jumlah aktivitas', h: function (w) { return m[w]; } }], mg.slice().reverse(), { per: 100 }), xlsx: [{ nama: 'Aktivitas', kolom: kolomIndeks(['Minggu mulai', 'Jumlah aktivitas']), baris: mg.map(function (w) { return [w, m[w]]; }) }] };
  } },
  { id: 'milestone', l: 'Kemajuan milestone per proyek', f: ['jenis', 'status'], xlsx: true, pdf: true, r: function (f) {
    var ps = Store.all('projects').filter(function (p) { var s = Store.status(p).status; return s !== 'Arsip' && (!f.jenis || p.jenis === f.jenis) && (!f.status || s === f.status); }), baris = [];
    var html = ps.map(function (p) { var ms = urutkan(Store.all('milestones').filter(function (m) { return m.projectId === p.projectId; }), function (m) { return Number(m.urutan) || 0; });
      return '<div class="kartu rapat" style="margin-bottom:12px"><div class="baris">' + Grafik.cincin(persenSelesai(p.projectId), 50) + '<div class="teks"><b>' + esc(p.nama) + '</b><small>' + esc(p.jenis) + ' · ' + Store.status(p).status + '</small></div></div>' + ms.map(function (m) { var t = tugasProyek(p.projectId).filter(function (x) { return x.milestoneId === m.milestoneId; }), x = persen(t.filter(function (y) { return y.status === 'Selesai'; }).length, t.length); baris.push([p.nama, m.nama, m.target, t.length, t.filter(function (y) { return y.status === 'Selesai'; }).length, x]); return '<div style="display:grid;grid-template-columns:minmax(0,1fr) 140px 44px;gap:10px;align-items:center;margin-top:8px"><small>' + esc(m.nama) + '</small><div class="batang-kemajuan"><i style="width:' + x + '%"></i></div><small>' + x + '%</small></div>'; }).join('') + '</div>'; }).join('');
    return { html: html || '<div class="kosong">Tidak ada data.</div>', xlsx: [{ nama: 'Milestone', kolom: kolomIndeks(['Proyek', 'Milestone', 'Target', 'Jumlah tugas', 'Selesai', 'Persen']), baris: baris }] };
  } },
  { id: 'paperTema', l: 'Paper per tema dan tahun terbit', f: ['proyek', 'tema', 'verifikasi'], xlsx: true, pdf: true, r: function (f) {
    var l = Store.all('project_papers').filter(function (x) { var p = Store.get('papers', x.paperId); return p && (!f.proyek || x.projectId === f.proyek) && (!f.tema || x.theme === f.tema) && (!f.verifikasi || (p.verification || 'belum') === f.verifikasi); });
    var th = {}, tema = {}, baris = [];
    l.forEach(function (x) { var p = Store.get('papers', x.paperId), y = p.year || CC.KOSONG, t = x.theme || '(tanpa tema)'; th[y] = th[y] || {}; th[y][t] = (th[y][t] || 0) + 1; tema[t] = (tema[t] || 0) + 1; baris.push([namaProyek(x.projectId), t, y, p.citation || p.title, p.verification || 'belum']); });
    var seri = Object.keys(tema).sort(function (a, b) { return tema[b] - tema[a]; }).slice(0, 6).map(function (t, i) { return { k: t, l: t.slice(0, 18), warna: WARNA[i] }; });
    return { html: Grafik.bertumpuk(Object.keys(th).sort().map(function (y) { return { l: y, nilai: th[y] }; }), seri, { label: 'Paper per tahun dan tema' }) + (Object.keys(tema).length > 6 ? '<small class="meta">Grafik menampilkan 6 tema terbanyak; tabel Excel memuat semuanya.</small>' : ''), xlsx: [{ nama: 'Paper per tema', kolom: kolomIndeks(['Proyek', 'Tema', 'Tahun', 'Paper', 'Verifikasi']), baris: baris }] };
  } },
  { id: 'verifikasi', l: 'Status verifikasi paper', f: ['proyek'], xlsx: true, r: function (f) {
    var ids = f.proyek ? Store.all('project_papers').filter(function (x) { return x.projectId === f.proyek; }).map(function (x) { return x.paperId; }) : null;
    var ps = Store.all('papers').filter(function (p) { return !CC.u.bool(p.arsip) && (!ids || ids.indexOf(p.paperId) > -1); }), n = {};
    ps.forEach(function (p) { n[p.verification || 'belum'] = (n[p.verification || 'belum'] || 0) + 1; });
    return { html: Grafik.batang(CC.VERIFIKASI.map(function (v) { return { l: v, v: n[v] || 0 }; }), { w: 420, label: 'Status verifikasi' }), xlsx: [{ nama: 'Verifikasi', kolom: kolomIndeks(['Sitasi', 'Judul', 'DOI', 'Verifikasi', 'Tanggal', 'Sumber']), baris: ps.map(function (p) { return [p.citation, p.title, p.doi, p.verification || 'belum', p.verifiedAt, p.verifiedSource]; }) }] };
  } },
  { id: 'kematangan', l: 'Kematangan pengetahuan', f: ['bidang'], pdf: true, r: function (f) {
    var cs = Store.all('concepts').filter(function (c) { return !f.bidang || c.bidang === f.bidang; }), bd = {};
    cs.forEach(function (c) { var b = c.bidang || '(tanpa bidang)', lv = Math.max(0, Math.min(5, Math.round(Number(c.penguasaan) || 0))); bd[b] = bd[b] || {}; bd[b]['L' + lv] = (bd[b]['L' + lv] || 0) + 1; });
    var seri = [0, 1, 2, 3, 4, 5].map(function (i) { return { k: 'L' + i, l: 'Level ' + i, warna: ['#E7E9E8', '#D9A3A3', '#C9A86A', '#8FA9C4', '#B7C9BE', 'var(--aksen)'][i] }; });
    return { html: Grafik.bertumpuk(Object.keys(bd).sort().map(function (b) { return { l: b, nilai: bd[b] }; }), seri, { w: 680, label: 'Konsep per level penguasaan' }) };
  } },
  { id: 'kuis', l: 'Riwayat skor kuis', f: ['konsep', 'rentang'], xlsx: true, r: function (f) {
    var l = urutkan(Store.all('learning').filter(function (x) { return x.jenis === 'kuis' && x.skor !== '' && (!f.konsep || x.conceptId === f.konsep) && rentangOK(x.tanggal, f); }), function (x) { return x.tanggal; });
    return { html: Grafik.garis(l.map(function (x) { return { l: tgl(x.tanggal).slice(0, 6), v: Number(x.skor) || 0 }; }), { maks: 100, label: 'Skor kuis' }) + (l.length ? '' : '<div class="kosong">Belum ada riwayat kuis.</div>'), xlsx: [{ nama: 'Skor kuis', kolom: kolomIndeks(['Tanggal', 'Konsep', 'Skor', 'Catatan']), baris: l.map(function (x) { var c = Store.get('concepts', x.conceptId); return [x.tanggal, c ? c.namaBaku : x.conceptId, Number(x.skor), x.catatan]; }) }] };
  } },
  { id: 'asisten', l: 'Rekap kerja asisten per minggu', f: ['asisten', 'rentang'], xlsx: true, pdf: true, r: function (f) {
    var ts = Store.all('tasks').filter(function (t) { var o = Store.get('people', t.assigneeId); return o && o.peran !== 'principal' && (!f.asisten || t.assigneeId === f.asisten); });
    var mg = {}; ts.forEach(function (t) { var tg = t.selesaiPada || String(t.diperbarui || t.dibuat || '').slice(0, 10); if (!tg || !rentangOK(tg, f)) return; var w = senin(tg); mg[w] = mg[w] || {}; mg[w][t.status] = (mg[w][t.status] || 0) + 1; });
    var baris = ts.map(function (t) { return [namaOrang(t.assigneeId), t.nama, namaProyek(t.projectId), t.status, t.tenggat, t.selesaiPada]; });
    return { html: Grafik.bertumpuk(Object.keys(mg).sort().slice(-12).map(function (w) { return { l: tgl(w).slice(0, 6), nilai: mg[w] }; }), SERI_STATUS, { label: 'Tugas asisten per minggu' }) + '<small class="meta">Minggu dihitung dari tanggal selesai, atau tanggal terakhir diperbarui bila belum selesai.</small>' + tabelHTML(kolomIndeks(['Asisten', 'Tugas', 'Proyek', 'Status', 'Tenggat', 'Selesai']).map(function (k, i) { return { l: k.l, h: function (r) { return esc(r[i]); } }; }), baris, { per: 50 }), xlsx: [{ nama: 'Rekap asisten', kolom: kolomIndeks(['Asisten', 'Tugas', 'Proyek', 'Status', 'Tenggat', 'Selesai']), baris: baris }] };
  } },
  { id: 'matrix', l: 'Literature Matrix', f: ['proyek'], xlsx: true, r: function (f) {
    var ids = f.proyek ? Store.all('project_papers').filter(function (x) { return x.projectId === f.proyek; }).map(function (x) { return x.paperId; }) : null, ps = Store.all('papers').filter(function (p) { return !ids || ids.indexOf(p.paperId) > -1; });
    return { html: tabelHTML(KOLOM_MATRIX.slice(0, 11).map(function (k) { return { l: k[1], h: function (p) { return '<div style="max-width:240px;white-space:normal">' + esc(p[k[0]]) + '</div>'; } }; }), ps, { per: 25 }), unduh: function () { eksporMatrix(f.proyek || ''); } };
  } },
  { id: 'journal', l: 'Journal (log dan keputusan)', f: ['proyek', 'jenisJ', 'rentang'], xlsx: true, pdf: true, r: function (f) {
    var j = urutkan(Store.all('journal').filter(function (x) { return (!f.proyek || x.projectId === f.proyek) && (!f.jenisJ || x.jenis === f.jenisJ) && rentangOK(x.tanggal, f); }), function (x) { return x.tanggal; }, true);
    var baris = j.map(function (x) { return [x.tanggal, namaProyek(x.projectId), x.jenis, x.isi, x.alasan, x.alternatif, x.sumber]; }), lbl = ['Tanggal', 'Proyek', 'Jenis', 'Isi', 'Alasan', 'Alternatif', 'Sumber'];
    return { html: tabelHTML(lbl.map(function (l, i) { return { l: l, h: function (r) { return '<div style="max-width:320px;white-space:normal">' + (r[i] === CC.KOSONG ? '<span class="placeholder">' + CC.KOSONG + '</span>' : esc(r[i])) + '</div>'; } }; }), baris, { per: 50 }), xlsx: [{ nama: 'Journal', kolom: kolomIndeks(lbl), baris: baris }] };
  } }
];
function filterHTML(f, nilaiF) {
  var o = {
    proyek: function () { return saringHTML('proyek', [{ v: '', l: 'Semua proyek' }].concat(opsiProyek()), nilaiF.proyek, 'Proyek'); },
    jenis: function () { return saringHTML('jenis', [{ v: '', l: 'Semua jenis' }].concat(CC.JENIS_PROYEK), nilaiF.jenis, 'Jenis'); },
    status: function () { return saringHTML('status', ['', 'Aktif', 'Melambat', 'Menunggu', 'Dingin', 'Kritis'].map(function (x) { return { v: x, l: x || 'Semua status' }; }), nilaiF.status, 'Status'); },
    tema: function () { var t = []; Store.all('project_papers').forEach(function (x) { if (x.theme && t.indexOf(x.theme) < 0) t.push(x.theme); }); return saringHTML('tema', [{ v: '', l: 'Semua tema' }].concat(t.sort()), nilaiF.tema, 'Tema'); },
    verifikasi: function () { return saringHTML('verifikasi', [{ v: '', l: 'Semua verifikasi' }].concat(CC.VERIFIKASI), nilaiF.verifikasi, 'Verifikasi'); },
    bidang: function () { var b = []; Store.all('concepts').forEach(function (c) { if (c.bidang && b.indexOf(c.bidang) < 0) b.push(c.bidang); }); return saringHTML('bidang', [{ v: '', l: 'Semua bidang' }].concat(b.sort()), nilaiF.bidang, 'Bidang'); },
    konsep: function () { return saringHTML('konsep', [{ v: '', l: 'Semua konsep' }].concat(opsiKonsep()), nilaiF.konsep, 'Konsep'); },
    asisten: function () { return saringHTML('asisten', [{ v: '', l: 'Semua asisten' }].concat(opsiOrang(false, ['asisten', 'kolaborator'])), nilaiF.asisten, 'Asisten'); },
    jenisJ: function () { return saringHTML('jenisJ', [{ v: '', l: 'Log & keputusan' }, { v: 'log', l: 'Log' }, { v: 'keputusan', l: 'Keputusan' }], nilaiF.jenisJ, 'Jenis'); },
    rentang: function () { return '<input type="date" class="saring" data-tgl="dari" value="' + esc(nilaiF.dari || '') + '" aria-label="Dari tanggal"><span class="meta">s.d.</span><input type="date" class="saring" data-tgl="sampai" value="' + esc(nilaiF.sampai || '') + '" aria-label="Sampai tanggal">'; }
  };
  return f.map(function (k) { return o[k] ? o[k]() : ''; }).join('');
}

Halaman.laporan = {
  judul: 'Reports & Settings',
  render: function (ctx) {
    var hst = ctx.hst, bag = ctx.arg[0] === 'pengaturan' ? 'pengaturan' : (hst.bag || 'laporan');
    var h = '<div class="judul-bag">' + segmenHTML('bag', [{ v: 'laporan', l: 'Laporan' }, { v: 'pengaturan', l: 'Pengaturan' }], bag) + '</div>';
    if (bag === 'pengaturan') return h + halPengaturan(ctx);
    var daftar = Sesi.principal() ? LAPORAN : LAPORAN.filter(function (l) { return ['aktivitas', 'milestone', 'asisten'].indexOf(l.id) > -1; });
    var lp = daftar.filter(function (l) { return l.id === hst.lap; })[0] || daftar[0], f = hst.f = hst.f || {};
    var hasil = lp.r(f); ctx._lap = lp; ctx._hasil = hasil;
    h += '<div class="g-today" style="grid-template-columns:260px minmax(0,1fr)"><div class="kartu rapat"><div class="daftar">' + daftar.map(function (l) { return '<div class="baris klik" data-lap="' + l.id + '" style="padding:10px 8px' + (l.id === lp.id ? ';background:var(--kanvas)' : '') + '"><span class="petak kecil ' + (l.id === lp.id ? 'p1' : 'p3') + '">' + ikon(l.xlsx && !l.pdf ? 'tabel' : 'grafik', 'k') + '</span><div class="teks"><b style="white-space:normal">' + esc(l.l) + '</b></div></div>'; }).join('') + '</div></div>';
    h += '<div class="kartu" data-cetak-area><div class="judul-bag"><h2>' + esc(lp.l) + '</h2><div class="isi-kanan tidak-cetak">' + (lp.xlsx ? '<button class="btn" data-xlsx>' + ikon('unduh', 'k') + ' Excel</button>' : '') + (lp.pdf ? '<button class="btn" data-pdf>' + ikon('cetak', 'k') + ' PDF</button>' : '') + '</div></div><div class="judul-bag tidak-cetak" style="gap:8px">' + filterHTML(lp.f, f) + '</div>' + hasil.html + '</div></div>';
    return h;
  },
  pasang: function (ctx) {
    var el = ctx.el, hst = ctx.hst;
    pasangSegmen(el, hst);
    if (ctx.arg[0] === 'pengaturan' || hst.bag === 'pengaturan') return pasangPengaturan(ctx);
    el.querySelectorAll('[data-lap]').forEach(function (b) { b.onclick = function () { hst.lap = b.getAttribute('data-lap'); Router.tampilkan(true); }; });
    el.querySelectorAll('[data-saring]').forEach(function (s) { s.onchange = function () { hst.f[s.getAttribute('data-saring')] = s.value; Router.tampilkan(true); }; });
    el.querySelectorAll('[data-tgl]').forEach(function (s) { s.onchange = function () { hst.f[s.getAttribute('data-tgl')] = s.value; Router.tampilkan(true); }; });
    var lp = ctx._lap, hs = ctx._hasil;
    var x = el.querySelector('[data-xlsx]'); if (x) x.onclick = function () { if (hs.unduh) return hs.unduh(); Ekspor.unduh(lp.l.replace(/\W+/g, '_') + '.xlsx', Ekspor.xlsx(hs.xlsx)); };
    var p = el.querySelector('[data-pdf]'); if (p) p.onclick = function () { var a = el.querySelector('[data-cetak-area]').cloneNode(true); a.querySelectorAll('.tidak-cetak').forEach(function (n) { n.remove(); }); Ekspor.cetak(lp.l, '<h1>' + esc(lp.l) + '</h1><p class="meta">KELINDAN · dicetak ' + tglPanjang(hariIni()) + '</p>' + a.innerHTML); };
  }
};
Halaman.pengaturan = { judul: 'Pengaturan', render: function (ctx) { ctx.arg = ['pengaturan']; return Halaman.laporan.render(ctx); }, pasang: function (ctx) { ctx.arg = ['pengaturan']; Halaman.laporan.pasang(ctx); } };

/* ------------------------------------------------ Pengaturan */
function halPengaturan(ctx) {
  var pr = Sesi.principal(), set = {}, tema = localStorage.getItem('aos_tema') || ((Sesi.boot || {}).setelan || {}).TEMA || 'sage';
  Store.all('settings').forEach(function (s) { set[s.kunci] = s.nilai; });
  var h = '<div class="g2"><div class="kol">';
  h += '<div class="kartu"><div class="judul-bag"><h2>Tampilan</h2></div><p class="meta">Tema berlaku di perangkat ini.' + (pr ? ' Tombol "Jadikan bawaan" menyimpannya untuk semua pengguna.' : '') + '</p>' + segmenHTML('tema', [{ v: 'sage', l: 'Hijau hutan + sage' }, { v: 'lime', l: 'Lime + lavender' }], tema) + (pr ? ' <button class="btn kecil" data-tema-bawaan>Jadikan bawaan</button>' : '') + (pasangPWA ? '<div style="margin-top:14px"><button class="btn" data-pwa>' + ikon('hp', 'k') + ' Pasang sebagai aplikasi</button></div>' : '') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Akun</h2></div><div class="daftar"><div class="baris"><div class="teks"><b>' + esc(Sesi.me.nama) + '</b><small>' + esc(CC.PERAN[Sesi.me.peran]) + ' · ' + esc(Sesi.me.username) + '</small></div><button class="btn" data-sandi>' + ikon('kunci', 'k') + ' Ganti kata sandi</button></div></div></div>';
  if (pr) {
    h += '<div class="kartu"><div class="judul-bag"><h2>Profil</h2></div>' + formHTML([{ k: 'NAMA_PRINCIPAL', l: 'Nama Principal' }, { k: 'INSTITUSI', l: 'Institusi' }, { k: 'APP_URL', l: 'Alamat aplikasi (GitHub Pages)', penuh: true, ph: 'https://username.github.io/academic-os/' }, { k: 'MINGGU_MULAI', l: 'Awal minggu laporan', tipe: 'select', opsi: [{ v: 'senin', l: 'Senin' }, { v: 'minggu', l: 'Minggu' }] }], set).replace('<form', '<form data-f-profil') + '<button class="btn utama" data-simpan-profil style="margin-top:10px">Simpan profil</button></div>';
    h += '<div class="kartu" data-rahasia><div class="judul-bag"><h2>Notifikasi WhatsApp & email</h2></div><div class="kosong" style="padding:12px">Memuat status…</div></div>';
  }
  h += '</div><div class="kol">';
  if (pr) {
    h += '<div class="kartu" data-k-cadangan><div class="judul-bag"><h2>Cadangan & integritas data</h2></div><p class="meta">' + (MODE_DEMO ? 'Mode demo: cadangan disimpan di browser ini (maks. 10).' : 'Cadangan otomatis setiap hari pukul 07.00 ke folder <b>Cadangan</b> di Google Drive, disimpan 30 hari. Cadangan manual dan cadangan pengaman tidak dibuang otomatis.') + ' Berkas berisi seluruh koleksi dalam JSON; sandi dan token tidak ikut.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn utama" data-cadangkan>' + ikon('unduh', 'k') + ' Cadangkan sekarang</button><button class="btn" data-integritas>' + ikon('cek', 'k') + ' Periksa integritas</button></div>' +
      '<div data-hasil-integritas style="margin-top:12px"></div><div data-daftar-cadangan style="margin-top:12px"><div class="kosong" style="padding:12px">Memuat daftar cadangan…</div></div></div>';
    h += '<div class="kartu" data-k-audit><div class="judul-bag"><h2>Log aktivitas</h2></div><p class="meta">Siapa mengubah apa dan kapan. Yang dicatat hanya koleksi, ID, dan nama kolom; isi data tidak disalin ke log.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="saring" data-cari-audit placeholder="Cari aksi, ID, atau kolom…" style="flex:1;min-width:160px;max-width:none" aria-label="Cari log aktivitas"><button class="btn" data-muat-audit>' + ikon('search', 'k') + ' Tampilkan</button><button class="btn" data-xlsx-audit disabled>' + ikon('unduh', 'k') + ' Excel</button></div><div data-hasil-audit style="margin-top:12px"></div></div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Ekspor data</h2></div><p class="meta">Seluruh koleksi yang dapat Anda lihat.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-ekspor="json">' + ikon('unduh', 'k') + ' JSON</button><button class="btn" data-ekspor="xlsx">' + ikon('unduh', 'k') + ' Excel (semua sheet)</button><button class="btn" data-ekspor="csv">' + ikon('unduh', 'k') + ' CSV per koleksi</button><button class="btn" data-ekspor="md">' + ikon('unduh', 'k') + ' Markdown</button></div></div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Impor data</h2></div><p class="meta">Impor berjalan dua langkah: <b>pindai</b> (dry-run, tidak menulis) lalu <b>terapkan</b>. Aman diulang: baris dengan ID sama diperbarui, tidak digandakan.</p>' +
      '<div class="form" style="grid-template-columns:1fr"><div class="fld"><label for="fBerkas">Berkas JSON</label><input id="fBerkas" type="file" accept=".json,application/json"></div>' +
      '<div class="fld"><label for="fFormat">Format</label><select id="fFormat"><option value="auto">Deteksi otomatis</option><option value="aos">Ekspor KELINDAN atau Academic OS (JSON koleksi)</option><option value="notebook">Research Notebook skema 2 (riset, topik, asdos)</option><option value="peta">Daftar paper (mis. Peta & Tracking Paper)</option></select></div>' +
      '<div class="fld" data-k-tautan><label for="fTautPeta">Tautkan paper impor ke proyek (opsional)</label><select id="fTautPeta">' + opsiProyek(true).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join('') + '</select></div>' +
      '<label class="cek"><input type="checkbox" id="fIsiKosong" checked> Jangan timpa kolom yang sudah berisi (hanya isi yang kosong)</label></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" data-pindai>' + ikon('search', 'k') + ' Pindai</button><button class="btn utama" data-terapkan disabled>Terapkan impor</button></div><div data-lap-impor style="margin-top:12px"></div></div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Kamus data</h2></div><p class="meta">Satu sheet per koleksi, relasi lewat ID.</p><div class="tblwrap"><table class="tbl"><thead><tr><th>Koleksi (sheet)</th><th>Kunci</th><th>Baris</th><th>Kolom</th></tr></thead><tbody>' + CC.KOLEKSI_DATA.map(function (t) { var s = CC.SKEMA[t]; return '<tr><td><b>' + t + '</b><br><small class="meta">' + esc(s.label) + '</small></td><td>' + s.pk + '</td><td>' + Store.all(t).length + '</td><td style="white-space:normal;font-size:12.5px">' + s.kolom.join(', ') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  h += '<div class="kartu"><div class="judul-bag"><h2>Tentang</h2></div><p class="meta">KELINDAN v' + esc(CFG.VERSI || '1.0.0') + (MODE_DEMO ? ' · mode demo' : '') + ' · data versi ' + esc(String(Store.versi).slice(0, 12)) + '</p>' + (MODE_DEMO ? '<button class="btn" data-reset-demo>' + ikon('segar', 'k') + ' Kembalikan data demo ke awal</button>' : '') + '</div></div></div>';
  return h;
}
function pasangPengaturan(ctx) {
  var el = ctx.el, q = function (s) { return el.querySelector(s); }, pr = Sesi.principal();
  el.querySelectorAll('[data-segmen="tema"] button').forEach(function (b) { b.onclick = function () { localStorage.setItem('aos_tema', b.getAttribute('data-v')); App.terapkanTema(b.getAttribute('data-v')); Router.tampilkan(true); }; });
  if (q('[data-tema-bawaan]')) q('[data-tema-bawaan]').onclick = function () { T('setelan.simpan', { nilai: { TEMA: localStorage.getItem('aos_tema') || 'sage' } }).then(function () { toast('Tema bawaan disimpan ✓'); }); };
  if (q('[data-pwa]')) q('[data-pwa]').onclick = function () { pasangPWA.prompt(); pasangPWA = null; };
  q('[data-sandi]').onclick = function () { formModal({ judul: 'Ganti kata sandi', spes: [{ k: 'lama', l: 'Kata sandi lama', tipe: 'password', wajib: true, penuh: true }, { k: 'baru', l: 'Kata sandi baru (min. 8)', tipe: 'password', wajib: true, penuh: true }], simpan: function (d) { return API.panggil('auth.gantiSandi', d); }, pesan: 'Kata sandi diganti. Silakan masuk lagi.', selesai: function () { Sesi.hapus(); App.layarMasuk(); } }); };
  if (q('[data-reset-demo]')) q('[data-reset-demo]').onclick = function () { Modal.konfirmasi('Kembalikan data demo?', 'Semua perubahan di mode demo pada browser ini dihapus dan data contoh dimuat ulang.', 'Kembalikan').then(function (y) { if (!y) return; Demo.reset(); Sesi.hapus(); location.reload(); }); };
  if (!pr) return;
  q('[data-simpan-profil]').onclick = function () { var f = q('[data-f-profil]'), d = bacaForm(f, [{ k: 'NAMA_PRINCIPAL' }, { k: 'INSTITUSI' }, { k: 'APP_URL' }, { k: 'MINGGU_MULAI' }]); var b = this; b.classList.add('sibuk'); T('setelan.simpan', { nilai: d }).then(function () { toast('Profil disimpan ✓'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); };
  /* status rahasia dibaca dari server (token tersamar) */
  API.panggil('setelan.rahasia', {}, { diam: true }).then(function (r) { if (!ctx.basi()) gambarNotif(el, r); }).catch(function (e) { var k = q('[data-rahasia]'); if (k) k.querySelector('.kosong').textContent = e.message; });
  pasangCadangan(el, ctx);
  el.querySelectorAll('[data-ekspor]').forEach(function (b) { b.onclick = function () { eksporSemua(b.getAttribute('data-ekspor')); }; });
  var dataImpor = null;
  q('[data-pindai]').onclick = function () {
    var f = q('#fBerkas').files[0]; if (!f) { toast('Pilih berkas JSON dulu.', true); return; }
    var b = this; b.classList.add('sibuk');
    f.text().then(function (teks) {
      var mentah = JSON.parse(teks), fmt = q('#fFormat').value;
      dataImpor = ImporNotebook.siapkan(mentah, fmt, { tautkanKe: q('#fTautPeta').value, hariIni: hariIni() });
      return API.panggil('migrasi.impor', { koleksi: dataImpor.koleksi, dryRun: true, kebijakan: q('#fIsiKosong').checked ? 'isiKosong' : '' });
    }).then(function (r) { b.classList.remove('sibuk'); q('[data-lap-impor]').innerHTML = laporanImporHTML(dataImpor, r.laporan, true); q('[data-terapkan]').disabled = false; },
      function (e) { b.classList.remove('sibuk'); dataImpor = null; q('[data-lap-impor]').innerHTML = '<div class="catatan peringatan">' + esc(e.message || 'Berkas tidak dapat dibaca sebagai JSON.') + '</div>'; });
  };
  q('[data-terapkan]').onclick = function () {
    if (!dataImpor) return; var b = this;
    Modal.konfirmasi('Terapkan impor', 'Tulis data hasil pindai ke Google Sheets? Baris dengan ID sama diperbarui, tidak digandakan.', 'Terapkan').then(function (ya) {
      if (!ya) return; b.classList.add('sibuk');
      API.panggil('migrasi.impor', { koleksi: dataImpor.koleksi, dryRun: false, kebijakan: q('#fIsiKosong').checked ? 'isiKosong' : '' }).then(function (r) {
        q('[data-lap-impor]').innerHTML = laporanImporHTML(dataImpor, r.laporan, false); b.classList.remove('sibuk'); b.disabled = true; dataImpor = null;
        return Store.periksa(true);
      }).then(function () { toast('Impor selesai ✓'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
    });
  };
}
function laporanImporHTML(d, lap, kering) {
  var t = Object.keys(lap || {});
  return '<div class="catatan ' + (kering ? '' : 'ok') + '"><b>' + (kering ? 'Hasil pindai (belum ditulis)' : 'Impor selesai') + '</b> · format: ' + esc(d.format) + '</div>' +
    (d.catatan.length ? '<div class="catatan peringatan" style="margin-top:8px"><b>Perlu dicek manual:</b><ul style="margin:6px 0 0;padding-left:18px">' + d.catatan.slice(0, 30).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + (d.catatan.length > 30 ? '<li>… dan ' + (d.catatan.length - 30) + ' catatan lain</li>' : '') + '</ul></div>' : '') +
    '<div class="tblwrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Koleksi</th><th>Di berkas</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' + t.map(function (k) { var r = lap[k]; return '<tr><td>' + k + '</td><td>' + ((d.koleksi[k] || []).length) + '</td><td>' + (r.tambah || 0) + '</td><td>' + (r.ubah || 0) + '</td><td>' + (r.lewat || 0) + (r.galat ? ' · ' + esc(r.galat) : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    (d.rekon ? '<p class="meta" style="margin-top:8px">Rekonsiliasi sumber: ' + esc(d.rekon) + '</p>' : '');
}
function gambarNotif(el, r) {
  var k = el.querySelector('[data-rahasia]'); if (!k) return;
  var set = {}; Store.all('settings').forEach(function (s) { set[s.kunci] = s.nilai; });
  var mtx = CC.u.obj(set.NOTIF_MATRIKS) || {};
  var ev = Object.keys(CC.NOTIF_EVENTS).filter(function (e) { return e !== 'UJI'; });
  k.innerHTML = '<div class="judul-bag"><h2>Notifikasi WhatsApp & email</h2></div><p class="meta">Pesan masuk antrean dan dikirim pemicu tiap menit, jadi aplikasi tidak menunggu pengiriman.</p>' +
    '<div class="form"><label class="cek"><input type="checkbox" data-sw="NOTIF_WA_AKTIF"' + (set.NOTIF_WA_AKTIF === 'on' ? ' checked' : '') + '> WhatsApp (Fonnte) aktif</label><label class="cek"><input type="checkbox" data-sw="NOTIF_EMAIL_AKTIF"' + (set.NOTIF_EMAIL_AKTIF === 'on' ? ' checked' : '') + '> Email aktif</label><label class="cek"><input type="checkbox" data-sw="DIGEST_EMAIL"' + (set.DIGEST_EMAIL === 'on' ? ' checked' : '') + '> Ringkasan mingguan ke email Principal (Senin 06.00)</label></div>' +
    '<div class="tblwrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Kejadian</th><th>WA</th><th>Email</th></tr></thead><tbody>' + ev.map(function (e) { var d = CC.NOTIF_EVENTS[e], m = mtx[e] || { wa: d.wa, email: d.email }; return '<tr><td>' + esc(d.label) + '</td><td><input type="checkbox" data-m="' + e + '|wa"' + (m.wa ? ' checked' : '') + ' aria-label="WA ' + esc(d.label) + '"></td><td><input type="checkbox" data-m="' + e + '|email"' + (m.email ? ' checked' : '') + ' aria-label="Email ' + esc(d.label) + '"></td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="fld penuh" style="margin-top:12px"><label for="fFonnte">Token Fonnte</label><input id="fFonnte" type="password" autocomplete="off" placeholder="' + esc(r.FONNTE_TOKEN && r.FONNTE_TOKEN.ada ? r.FONNTE_TOKEN.tersamar + ' (kosongkan bila tidak diubah)' : 'Belum diisi') + '"><small class="bantu">Disimpan di Script Properties, tidak di Sheets. Ketik __HAPUS__ untuk menghapus.</small></div>' +
    '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn utama" data-simpan-notif>Simpan pengaturan notifikasi</button><button class="btn" data-uji>' + ikon('kirim', 'k') + ' Kirim pesan uji ke saya</button></div>';
  k.querySelector('[data-simpan-notif]').onclick = function () {
    var b = this, nilaiS = {}, m = {}; k.querySelectorAll('[data-sw]').forEach(function (c) { nilaiS[c.getAttribute('data-sw')] = c.checked ? 'on' : 'off'; });
    k.querySelectorAll('[data-m]').forEach(function (c) { var x = c.getAttribute('data-m').split('|'); m[x[0]] = m[x[0]] || {}; m[x[0]][x[1]] = c.checked; }); nilaiS.NOTIF_MATRIKS = JSON.stringify(m);
    var tok = k.querySelector('#fFonnte').value.trim(); b.classList.add('sibuk');
    T('setelan.simpan', { nilai: nilaiS, rahasia: tok ? { FONNTE_TOKEN: tok } : null }).then(function () { toast('Pengaturan notifikasi disimpan ✓'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
  k.querySelector('[data-uji]').onclick = function () { var b = this; b.classList.add('sibuk'); T('notif.uji', {}).then(function (h) { b.classList.remove('sibuk'); toast((h && h.pesan) || 'Pesan uji masuk antrean.'); kurasNotif(); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); };
}
function eksporSemua(fmt) {
  var tg = hariIni(), k = {}; CC.KOLEKSI_DATA.forEach(function (t) { k[t] = Store.all(t); });
  if (fmt === 'json') return Ekspor.unduh('kelindan_' + tg + '.json', JSON.stringify({ app: 'KELINDAN', versiSkema: CC.VERSI_SKEMA, diekspor: new Date().toISOString(), koleksi: k }, null, 1), 'application/json');
  if (fmt === 'xlsx') return Ekspor.unduh('kelindan_' + tg + '.xlsx', Ekspor.xlsx(CC.KOLEKSI_DATA.map(function (t) { return { nama: t.slice(0, 31), kolom: CC.SKEMA[t].kolom.map(function (c) { return { l: c, v: function (r) { var v = r[c]; return typeof v === 'object' && v !== null ? JSON.stringify(v) : v; } }; }), baris: k[t] }; })));
  if (fmt === 'csv') { CC.KOLEKSI_DATA.forEach(function (t, i) { if (k[t].length) setTimeout(function () { Ekspor.unduh(t + '_' + tg + '.csv', '﻿' + Ekspor.csv(CC.SKEMA[t].kolom, k[t]), 'text/csv'); }, i * 250); }); return; }
  var md = '# KELINDAN · ekspor ' + tg + '\n';
  Store.all('projects').forEach(function (p) {
    md += '\n## ' + p.nama + ' (' + p.projectId + ')\n\n- Jenis: ' + p.jenis + '\n- Status: ' + Store.status(p).status + '\n- Tenggat: ' + (p.tenggat || CC.KOSONG) + '\n';
    var c = checkpointTerakhir(p.projectId); if (c) md += '\n### Checkpoint ' + c.tanggal + '\n\n- Posisi: ' + c.posisi + '\n- Lanjutkan: ' + (c.lanjutkan || CC.KOSONG) + '\n- Belum terjawab: ' + (c.belumTerjawab || CC.KOSONG) + '\n';
    var t = tugasProyek(p.projectId); if (t.length) md += '\n### Tugas\n\n' + t.map(function (x) { return '- [' + (x.status === 'Selesai' ? 'x' : ' ') + '] ' + x.nama + ' (' + x.status + ')'; }).join('\n') + '\n';
    var j = Store.all('journal').filter(function (x) { return x.projectId === p.projectId; }); if (j.length) md += '\n### Journal\n\n' + j.map(function (x) { return '- ' + x.tanggal + ' · ' + x.jenis + ': ' + String(x.isi).replace(/\n/g, ' ') + (x.jenis === 'keputusan' ? ' (alasan: ' + (x.alasan || CC.KOSONG) + ')' : ''); }).join('\n') + '\n';
  });
  Ekspor.unduh('kelindan_' + tg + '.md', md, 'text/markdown');
}


/* ------------------------------------------------ cadangan, pemulihan, integritas, log aktivitas (v1.2) */
function waktuTampil(iso) { var d = new Date(iso); return isNaN(d) ? esc(iso) : esc(d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })); }
function ukuranTampil(b) { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function pasangCadangan(el, ctx) {
  var q = function (s) { return el.querySelector(s); }; if (!q('[data-k-cadangan]')) return;
  var daftar = q('[data-daftar-cadangan]'), lapIntg = q('[data-hasil-integritas]');
  function muatDaftar() {
    API.panggil('sistem.cadangan.daftar', {}, { diam: true }).then(function (r) {
      if (ctx.basi()) return;
      var b = r.berkas || [];
      daftar.innerHTML = !b.length ? '<div class="kosong" style="padding:12px">Belum ada cadangan. Klik "Cadangkan sekarang".</div>' :
        '<div class="daftar">' + b.slice(0, 12).map(function (f) {
          var lbl = /-harian\.json$/.test(f.nama) ? 'Harian' : /sebelum-pulih/.test(f.nama) ? 'Pengaman' : 'Manual';
          return '<div class="baris"><div class="teks"><b>' + waktuTampil(f.dibuat) + '</b><small>' + lbl + ' · ' + ukuranTampil(f.ukuran) + '</small></div><button class="btn kecil" data-pindai-pulih="' + esc(f.id) + '">Pindai pulih</button></div>';
        }).join('') + '</div><div data-lap-pulih style="margin-top:10px"></div>';
      daftar.querySelectorAll('[data-pindai-pulih]').forEach(function (bt) { bt.onclick = function () { pindai(bt.getAttribute('data-pindai-pulih'), bt); }; });
    }).catch(function (e) { daftar.innerHTML = '<div class="catatan peringatan">' + esc(e.message) + '</div>'; });
  }
  function tabelPulih(r) {
    var ks = Object.keys(r.laporan).filter(function (t) { var x = r.laporan[t]; return x.tambah || x.ubah || x.hapus; });
    return '<p class="meta">Cadangan ' + waktuTampil(r.sumber.dibuat) + ' (' + r.sumber.baris + ' baris). Bila dipulihkan: <b>+' + r.total.tambah + '</b> ditambah, <b>' + r.total.ubah + '</b> diubah, <b>' + r.total.hapus + '</b> dihapus, ' + r.total.sama + ' tetap.</p>' +
      (ks.length ? tabelHTML([{ l: 'Koleksi', h: function (t) { return esc((CC.SKEMA[t] || {}).label || t); } }, { l: 'Tambah', h: function (t) { return r.laporan[t].tambah; } }, { l: 'Ubah', h: function (t) { return r.laporan[t].ubah; } }, { l: 'Hapus', h: function (t) { return r.laporan[t].hapus; } }], ks, { per: 50 }) : '<div class="catatan ok">Data saat ini sama dengan cadangan.</div>');
  }
  function pindai(id, bt) {
    var wadah = daftar.querySelector('[data-lap-pulih]'); bt.classList.add('sibuk');
    API.panggil('sistem.cadangan.pulihkan', { id: id, dryRun: true }).then(function (r) {
      bt.classList.remove('sibuk');
      var ada = r.total.tambah + r.total.ubah + r.total.hapus;
      wadah.innerHTML = '<div class="kartu" style="background:var(--kanvas)">' + tabelPulih(r) + (ada ? '<button class="btn bahaya" data-pulihkan style="margin-top:10px">Pulihkan dari cadangan ini</button>' : '') + '</div>';
      var bp = wadah.querySelector('[data-pulihkan]');
      if (bp) bp.onclick = function () {
        Modal.konfirmasi('Pulihkan dari cadangan?', 'Seluruh data akan disamakan dengan cadangan ' + new Date(r.sumber.dibuat).toLocaleString('id-ID') + '. Sebelum itu, keadaan sekarang otomatis dicadangkan sehingga pemulihan ini bisa dibatalkan dengan memulihkan cadangan "Pengaman".', 'Pulihkan', true).then(function (y) {
          if (!y) return; bp.classList.add('sibuk');
          API.panggil('sistem.cadangan.pulihkan', { id: id }).then(function (h) {
            toast('Data dipulihkan. Cadangan pengaman: ' + h.cadanganPengaman.nama);
            Store.periksa(true); muatDaftar();
          }).catch(function (e) { bp.classList.remove('sibuk'); toast(e.message, true); });
        });
      };
    }).catch(function (e) { bt.classList.remove('sibuk'); toast(e.message, true); });
  }
  q('[data-cadangkan]').onclick = function () {
    var b = this; b.classList.add('sibuk');
    API.panggil('sistem.cadangan.buat', {}).then(function (r) { b.classList.remove('sibuk'); toast('Cadangan dibuat: ' + r.baris + ' baris ✓'); muatDaftar(); })
      .catch(function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
  q('[data-integritas]').onclick = function () {
    var b = this; b.classList.add('sibuk');
    API.panggil('sistem.integritas', {}).then(function (r) {
      b.classList.remove('sibuk');
      lapIntg.innerHTML = (r.galat || r.peringatan ? '<div class="catatan ' + (r.galat ? 'peringatan' : '') + '">' + r.diperiksa + ' baris diperiksa: <b>' + r.galat + ' galat</b>, ' + r.peringatan + ' peringatan.</div>' : '<div class="catatan ok">' + r.diperiksa + ' baris diperiksa. Tidak ada rujukan yang putus atau ID ganda.</div>') +
        (r.masalah.length ? tabelHTML([{ l: 'Tingkat', h: function (m) { return '<span class="pil ' + (m.tingkat === 'galat' ? 's-kritis' : 's-menunggu') + '">' + esc(m.tingkat) + '</span>'; }, pendek: true }, { l: 'Koleksi', k: 'koleksi' }, { l: 'ID', k: 'id' }, { l: 'Kolom', k: 'kolom' }, { l: 'Nilai', h: function (m) { return esc(typeof m.nilai === 'object' ? JSON.stringify(m.nilai) : m.nilai); } }, { l: 'Masalah', k: 'pesan' }], r.masalah, { per: 20 }) : '');
    }).catch(function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
  var logTerakhir = [];
  q('[data-muat-audit]').onclick = function () {
    var b = this; b.classList.add('sibuk');
    API.panggil('sistem.audit', { cari: q('[data-cari-audit]').value.trim(), maks: 500 }).then(function (r) {
      b.classList.remove('sibuk'); logTerakhir = r.baris; q('[data-xlsx-audit]').disabled = !r.baris.length;
      q('[data-hasil-audit]').innerHTML = '<p class="meta">' + r.total + ' entri' + (r.total > r.baris.length ? ', ditampilkan ' + r.baris.length + ' terbaru' : '') + '.</p>' +
        tabelHTML([{ l: 'Waktu', h: function (x) { return waktuTampil(x.waktu); }, pendek: true }, { l: 'Oleh', k: 'nama' }, { l: 'Aksi', k: 'aksi' }, { l: 'Perubahan', h: function (x) { return '<small>' + esc(x.ringkasan) + '</small>'; } }], r.baris, { per: 25, kosong: 'Belum ada aktivitas tercatat.' });
    }).catch(function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
  q('[data-cari-audit]').addEventListener('keydown', function (e) { if (e.key === 'Enter') q('[data-muat-audit]').click(); });
  q('[data-xlsx-audit]').onclick = function () { Ekspor.unduh('kelindan_log-aktivitas_' + hariIni() + '.xlsx', Ekspor.xlsx([{ nama: 'Log aktivitas', kolom: [{ l: 'Waktu', k: 'waktu' }, { l: 'ID orang', k: 'personId' }, { l: 'Nama', k: 'nama' }, { l: 'Aksi', k: 'aksi' }, { l: 'Perubahan', k: 'ringkasan' }, { l: 'Jumlah', k: 'jumlah' }], baris: logTerakhir }])); };
  muatDaftar();
}
