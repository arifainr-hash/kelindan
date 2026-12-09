/* ============================================================================
 * KELINDAN · Teaching Ops v1.9.0 (PRD 2.3 Bab 9): halaman offering dengan 6 tab.
 * Rencana (RPS) dan yang terjadi di kelas disimpan terpisah. Rencana tidak pernah diubah;
 * perubahan RPS = versi baru. Berkas tidak ditimpa; unggahan bernama sama = versi berikutnya.
 * Semua hak akses tetap diperiksa server; tombol di sini hanya menyesuaikan tampilan.
 * ==========================================================================*/
var TAB_OFR = [{ v: 'overview', l: 'Overview' }, { v: 'rps', l: 'RPS: rencana vs aktual' }, { v: 'analitik', l: 'Learning Analytics' }, { v: 'materi', l: 'Materials' }, { v: 'asesmen', l: 'Assessment' }, { v: 'evaluasi', l: 'Evaluation' }];
function peranOfferingKu(oid) {
  if (Sesi.principal()) return 'Principal';
  var me = (Sesi.me || {}).personId, m = anggotaTarget('offering', oid).filter(function (x) { return x.personId === me; })[0];
  return m ? m.peranTim : (((Store.k._peran || {}).offering || {})[oid] || '');
}
function bolehTulisOffering(oid) { var r = peranOfferingKu(oid); return r === 'Principal' || r === 'Kontributor'; }
function versiRpsKu(oid) { return Store.all('rps_plan').reduce(function (m, r) { return r.offeringId === oid && Number(r.versiRps) > m ? Number(r.versiRps) : m; }, 0); }
function rencanaOffering(oid, versi) { var v = versi || versiRpsKu(oid); return urutkan(Store.all('rps_plan').filter(function (r) { return r.offeringId === oid && Number(r.versiRps) === v; }), function (r) { return Number(r.minggu); }); }
function aktualMinggu(oid, m) { return Store.all('meeting_actual').filter(function (a) { return a.offeringId === oid && Number(a.minggu) === Number(m); })[0] || null; }
function ringkasOffering(oid) {
  var rc = rencanaOffering(oid), n = { total: rc.length, jalan: 0, Sesuai: 0, Disesuaikan: 0, Mundur: 0, Menunggu: 0 };
  rc.forEach(function (r) { var a = aktualMinggu(oid, r.minggu), s = a ? a.status : 'Menunggu'; n[s] = (n[s] || 0) + 1; if (s === 'Sesuai' || s === 'Disesuaikan') n.jalan++; });
  n.adaptasi = Store.all('adaptation_log').filter(function (l) { return l.offeringId === oid; }).length;
  return n;
}
function pertemuanLamaBelumPindah(o) { return CC.u.arr(o.pertemuan).length && !versiRpsKu(o.offeringId); }
function namaOffering(o) { var c = Store.get('courses', o.courseId) || {}; return [c.nama || o.courseId, o.kelas, o.semester].filter(String).join(' · '); }
function pilStatusAjar(s) { var k = { Sesuai: 'selesai', Disesuaikan: 'menunggu', Mundur: 'kritis', Menunggu: 'belum' }[s] || 'belum'; return pil(k, s || 'Menunggu'); }
function bannerMigrasiAjar() {
  if (!Sesi.principal()) return '';
  var n = Store.all('offerings').filter(pertemuanLamaBelumPindah).length;
  if (!n) return '';
  return '<div class="catatan peringatan" style="margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>' + n + ' offering masih memakai daftar pertemuan versi lama.</b><br>Tinjau usulan pemindahan ke RPS (rencana) dan catatan aktual per minggu. Status lama tidak dipetakan tanpa persetujuan Anda; cadangan dibuat lebih dulu.</div><button class="btn utama" data-migrasi-ajar>Tinjau pemindahan</button></div>';
}

/* ------------------------------------------------ halaman offering */
function detailOffering(ctx) {
  var o = Store.get('offerings', ctx.arg[0]); if (!o) return '<div class="kartu"><div class="kosong">Offering tidak ditemukan. <a href="#/ajar">Kembali</a></div></div>';
  ctx._o = o; var c = Store.get('courses', o.courseId) || {}, pr = Sesi.principal(), tab = ctx.arg[1] || 'overview';
  if (!TAB_OFR.some(function (t) { return t.v === tab; })) tab = 'overview';
  ctx._tab = tab;
  var h = '<div class="remah"><a href="#/ajar">Teaching Ops</a><span>/</span><span>' + esc(c.kode || '') + '</span></div>' +
    '<div class="kartu"><div class="baris" style="flex-wrap:wrap"><span class="petak p1">' + ikon('teach') + '</span><div class="teks"><h2 style="font-size:22px;font-weight:600;margin:0">' + esc(c.nama || o.courseId) + '</h2><small>' + esc([c.kode, o.kelas, o.semester, o.projectId ? 'proyek ' + namaProyek(o.projectId) : ''].filter(String).join(' · ')) + ' · peran Anda: ' + esc(peranOfferingKu(o.offeringId) || 'lihat') + '</small></div>' + (pr ? '<button class="btn" data-ubah-of>' + ikon('ubah', 'k') + ' Ubah</button>' : '') + '</div></div>';
  h += '<div class="tab gulir-x" role="tablist" style="margin:16px 0 14px">' + TAB_OFR.map(function (t) { return '<a role="tab" class="btn' + (t.v === tab ? ' utama' : '') + '" style="text-decoration:none" href="#/ajar/' + o.offeringId + '/' + t.v + '"' + (t.v === tab ? ' aria-selected="true"' : '') + '>' + esc(t.l) + '</a>'; }).join('') + '</div>';
  if (tab === 'overview') h += ofrOverview(ctx, o, c);
  else if (tab === 'rps') h += ofrRps(ctx, o, c);
  else if (tab === 'analitik') h += '<div data-analitik><div class="kartu"><div class="kosong">' + ikon('grafik') + '<div>Menghitung analitik di server…</div></div></div></div>';
  else if (tab === 'materi') h += ofrMateri(ctx, o, c);
  else if (tab === 'asesmen') h += pr ? obeHTML(ctx, o) : ofrInstrumen(o);
  else h += ofrEvaluasi(ctx, o);
  return h;
}
function ofrOverview(ctx, o, c) {
  var r = ringkasOffering(o.offeringId), v = versiRpsKu(o.offeringId), pr = Sesi.principal();
  var h = pertemuanLamaBelumPindah(o) ? bannerMigrasiAjar() : '';
  if (!v) h += '<div class="kartu" style="margin-bottom:16px"><div class="kosong">' + ikon('timeline') + '<div>Offering ini belum punya RPS.' + (pr ? ' Klik <b>Impor RPS</b> di tab RPS untuk mengisi rencana per minggu.' : ' Rencana diisi oleh dosen pengampu.') + '</div></div></div>';
  var kpi = [['Minggu direncanakan', r.total, 'timeline', 'p3', v ? 'RPS versi ' + v : 'belum ada RPS'], ['Terlaksana', r.jalan, 'centang', 'p1', 'Sesuai ' + r.Sesuai + ' · Disesuaikan ' + r.Disesuaikan], ['Mundur', r.Mundur, 'jam', r.Mundur ? 'p4' : 'p2', 'Menunggu ' + r.Menunggu], ['Penyesuaian tercatat', r.adaptasi, 'ubah', 'p2', 'Adaptation Log']];
  h += '<div class="g4" style="margin-bottom:16px">' + kpi.map(function (k) { return '<div class="kartu rapat stat"><div><div class="lbl">' + k[0] + '</div><div class="angka">' + k[1] + '</div><small class="meta">' + esc(k[4]) + '</small></div><span class="petak ' + k[3] + '">' + ikon(k[2]) + '</span></div>'; }).join('') + '</div>';
  if (r.total) h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Status per minggu</h2><small class="meta">Hijau Sesuai, kuning Disesuaikan, merah Mundur, abu-abu Menunggu</small></div><div class="bar-status" role="img" aria-label="Sesuai ' + r.Sesuai + ', Disesuaikan ' + r.Disesuaikan + ', Mundur ' + r.Mundur + ', Menunggu ' + r.Menunggu + '">' + [['Sesuai', 'var(--ok)'], ['Disesuaikan', '#C9A86A'], ['Mundur', 'var(--bahaya)'], ['Menunggu', 'var(--garis-2)']].map(function (s) { return r[s[0]] ? '<i style="flex:' + r[s[0]] + ';background:' + s[1] + '" title="' + s[0] + ': ' + r[s[0]] + '"></i>' : ''; }).join('') + '</div>' +
    '<div class="chip-daftar">' + rencanaOffering(o.offeringId).map(function (p) { var a = aktualMinggu(o.offeringId, p.minggu); return '<a class="pil ' + kelasStatus({ Sesuai: 'selesai', Disesuaikan: 'menunggu', Mundur: 'kritis' }[a ? a.status : ''] || 'belum') + '" href="#/ajar/' + o.offeringId + '/materi/' + p.minggu + '" title="' + esc(p.materiRencana) + '">M' + p.minggu + '</a>'; }).join('') + '</div></div>';
  var versi = {}; Store.all('rps_plan').forEach(function (x) { if (x.offeringId === o.offeringId) versi[x.versiRps] = versi[x.versiRps] || x; });
  var vs = Object.keys(versi).map(Number).sort(function (a, b) { return b - a; });
  if (vs.length) h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Riwayat versi RPS</h2><small class="meta">Versi lama tidak diubah dan tetap dapat dilihat di tab RPS.</small></div><div class="daftar">' + vs.map(function (k) { var x = versi[k]; return '<div class="baris"><span class="pil ' + (k === v ? 's-aktif' : 'garis') + '">Versi ' + k + '</span><div class="teks"><b>' + esc(x.catatanVersi || CC.KOSONG) + '</b><small>' + esc(String(x.dibuat || '').slice(0, 10)) + ' · ' + esc(namaOrang(x.dibuatOleh)) + '</small></div></div>'; }).join('') + '</div></div>';
  h += '<div style="margin-top:4px">' + dokumenHTML('offerings', o.offeringId) + '</div>';
  if (capaian(c.subCpmk).length) h += '<div class="kartu" style="margin-top:18px"><div class="judul-bag"><h2>Capaian mata kuliah</h2></div>' + cpmkHTML(c) + '</div>';
  return h;
}
function ofrRps(ctx, o, c) {
  var oid = o.offeringId, v = versiRpsKu(oid), pr = Sesi.principal(), tulis = bolehTulisOffering(oid);
  if (!v) {
    var lama = CC.u.arr(o.pertemuan);
    var h0 = '<div class="judul-bag"><h2>RPS: rencana vs aktual</h2><div class="isi-kanan">' + (pr ? '<button class="btn utama" data-rps-impor>' + ikon('unggah', 'k') + ' Impor RPS</button>' : '') + '</div></div>';
    if (!lama.length) return h0 + '<div class="kartu"><div class="kosong">' + ikon('timeline') + '<div>Belum ada RPS untuk offering ini.' + (pr ? ' Tempel daftar rencana per minggu dari dokumen RPS, atau mulai dari 16 minggu kosong.' : '') + '</div></div></div>';
    return h0 + bannerMigrasiAjar() + '<div class="kartu"><div class="judul-bag"><h2>Daftar pertemuan versi lama</h2><small class="meta">Masih dapat ditandai sampai dipindahkan ke RPS.</small></div>' + tabelHTML([{ l: 'Ke', h: function (r) { return esc(r.p.ke || r.i + 1); }, pendek: true }, { l: 'Tanggal', h: function (r) { return r.p.tanggal ? tgl(r.p.tanggal) : nilai(''); } }, { l: 'Topik', h: function (r) { return '<span style="white-space:normal">' + nilai(r.p.topik) + '</span>'; } }, { l: 'Status', h: function (r) { return pil(r.p.status === 'Terlaksana' ? 'selesai' : 'belum', r.p.status || 'Belum'); } }, { l: 'Catatan', h: function (r) { return '<span style="white-space:normal">' + esc(r.p.catatan || '') + '</span>'; } }],
      lama.map(function (p, i) { return { p: p || {}, i: i }; }), { per: 100, klik: tulis ? function (r) { return 'lama-' + r.i; } : null }) + '</div>';
  }
  var lihat = Number(ctx.hst['versi_' + oid]) || v, rc = rencanaOffering(oid, lihat), kini = lihat === v;
  var opsiV = []; for (var i = v; i >= 1; i--) opsiV.push(i);
  var h = '<div class="judul-bag"><h2>RPS: rencana vs aktual</h2><label class="meta" for="fVersiRps">Versi</label><select id="fVersiRps" data-versi-rps class="saring">' + opsiV.map(function (x) { return '<option value="' + x + '"' + (x === lihat ? ' selected' : '') + '>' + x + (x === v ? ' (berlaku)' : '') + '</option>'; }).join('') + '</select><div class="isi-kanan">' + (pr ? '<button class="btn" data-rps-versi>' + ikon('lagi', 'k') + ' Versi baru RPS</button>' : '') + '</div></div>';
  h += '<div class="catatan" style="margin-bottom:14px">' + (kini ? 'Kolom rencana berasal dari RPS versi ' + v + ' dan tidak ditimpa. ' + (tulis ? 'Klik baris untuk mencatat yang terjadi di kelas.' : 'Anda dapat melihat, tetapi tidak mengisi catatan aktual.') : 'Anda melihat RPS versi ' + lihat + ' (lama). Catatan aktual ditampilkan per minggu yang sama.') + (rc[0] && rc[0].catatanVersi ? ' Catatan versi: ' + esc(rc[0].catatanVersi) + '.' : '') + '</div>';
  h += '<div class="kartu">' + tabelHTML([{ l: 'Mg', h: function (p) { return esc(p.minggu); }, pendek: true }, { l: 'Tanggal', h: function (p) { var a = aktualMinggu(oid, p.minggu); return (p.tanggalRencana ? tgl(p.tanggalRencana) : nilai('')) + (a && a.tanggal && a.tanggal !== p.tanggalRencana ? '<br><small class="meta">aktual ' + tgl(a.tanggal) + '</small>' : ''); } },
    { l: 'Rencana RPS', h: function (p) { return '<span style="white-space:normal">' + nilai(p.materiRencana) + '</span>' + (p.metode ? '<br><small class="meta">' + esc(p.metode) + '</small>' : ''); } }, { l: 'Sub-CPMK', h: function (p) { return esc(p.subCpmk || ''); } },
    { l: 'Aktual', h: function (p) { var a = aktualMinggu(oid, p.minggu); return a && a.materiAktual ? '<span style="white-space:normal">' + nilai(a.materiAktual) + '</span>' + (a.alasan ? '<br><small class="meta" style="white-space:normal">Alasan: ' + esc(a.alasan) + '</small>' : '') : '<span class="meta">Belum dicatat</span>'; } },
    { l: 'Status', h: function (p) { var a = aktualMinggu(oid, p.minggu); return pilStatusAjar(a ? a.status : 'Menunggu'); } }, { l: 'Pre / post', h: function (p) { var a = aktualMinggu(oid, p.minggu); return a && String(a.pre) !== '' ? esc(a.pre) + ' / ' + esc(a.post === '' ? '–' : a.post) : '–'; }, pendek: true }],
    rc, { per: 40, klik: tulis && kini ? function (p) { return 'm-' + p.minggu; } : null, kosong: 'Versi ini kosong.' }) + '</div>';
  return h;
}
function versiBerkas(oid, minggu, peran) {   // kelompokkan per nama; versi terbaru di depan
  var g = {}; Store.all('materials').filter(function (m) { return m.offeringId === oid && Number(m.minggu) === Number(minggu) && m.peran === peran; }).forEach(function (m) { var k = String(m.nama).toLowerCase().replace(/\s+/g, ' ').trim(); (g[k] = g[k] || []).push(m); });
  return Object.keys(g).map(function (k) { return g[k].sort(function (a, b) { return b.versi - a.versi; }); });
}
function daftarBerkasHTML(grup, kosong) {
  if (!grup.length) return '<div class="meta" style="margin-bottom:8px">' + esc(kosong) + '</div>';
  return '<div class="daftar" style="margin-bottom:8px">' + grup.map(function (vs) { var b = vs[0]; return '<div class="baris" style="align-items:flex-start">' + ikon(b.akses === 'Dosen' ? 'kunci' : 'doc', 'k') + '<div class="teks"><b style="white-space:normal">' + (b.tautan ? '<a href="' + esc(b.tautan) + '" target="_blank" rel="noopener">' + esc(b.nama) + '</a>' : esc(b.nama)) + '</b><small style="white-space:normal">Versi ' + b.versi + (b.akses === 'Dosen' ? ' · khusus dosen' : '') + (b.ket ? ' · ' + esc(b.ket) : '') + (vs.length > 1 ? ' · versi lama: ' + vs.slice(1).map(function (x) { return x.tautan ? '<a href="' + esc(x.tautan) + '" target="_blank" rel="noopener">v' + x.versi + '</a>' : 'v' + x.versi; }).join(', ') : '') + '</small></div></div>'; }).join('') + '</div>';
}
function ofrMateri(ctx, o) {
  var oid = o.offeringId, rc = rencanaOffering(oid), tulis = bolehTulisOffering(oid);
  if (!rc.length) return '<div class="kartu"><div class="kosong">' + ikon('doc') + '<div>Dokumentasi mingguan tersedia setelah RPS diisi.</div></div></div>';
  var pilih = Number(ctx.arg[2]) || (rc.filter(function (p) { var a = aktualMinggu(oid, p.minggu); return a && a.status !== 'Menunggu'; }).slice(-1)[0] || rc[0]).minggu;
  var p = rc.filter(function (x) { return Number(x.minggu) === pilih; })[0] || rc[0], a = aktualMinggu(oid, p.minggu);
  var asm = Store.all('assessments').filter(function (x) { return x.offeringId === oid && x.planId && Store.get('rps_plan', x.planId) && Number(Store.get('rps_plan', x.planId).minggu) === Number(p.minggu); });
  var kiri = '<div class="kartu rapat"><div class="daftar" style="max-height:62vh;overflow:auto">' + rc.map(function (x) { var ax = aktualMinggu(oid, x.minggu); return '<a class="baris" style="text-decoration:none;color:inherit;' + (Number(x.minggu) === Number(p.minggu) ? 'background:var(--aksen-lembut);border-radius:10px' : '') + '" href="#/ajar/' + oid + '/materi/' + x.minggu + '"><span class="pil garis">M' + x.minggu + '</span><div class="teks"><b style="white-space:normal">' + esc(x.materiRencana || CC.KOSONG) + '</b><small>' + esc(ax ? ax.status : 'Menunggu') + '</small></div></a>'; }).join('') + '</div></div>';
  var tb = function (peran) { return tulis ? '<button class="btn kecil" data-berkas="' + peran + '" data-minggu="' + p.minggu + '">' + ikon('unggah', 'k') + ' Tambah' + (peran === 'Aktual' ? ' versi aktual' : '') + '</button>' : ''; };
  var kanan = '<div class="kartu"><div class="baris-atas"><h3>Minggu ' + p.minggu + ' · ' + esc(p.materiRencana || CC.KOSONG) + '</h3>' + pilStatusAjar(a ? a.status : 'Menunggu') + '</div><p class="meta">Rencana ' + (p.tanggalRencana ? tgl(p.tanggalRencana) : CC.KOSONG) + (p.subCpmk ? ' · ' + esc(p.subCpmk) : '') + (p.metode ? ' · ' + esc(p.metode) : '') + '</p>' +
    '<div class="g2" style="margin-top:14px;gap:12px">' +
    '<div class="kartu rapat" style="background:var(--kanvas)"><h4 class="sub-h" style="margin-top:0">' + ikon('doc', 'k') + ' 1. Planned Materials</h4>' + daftarBerkasHTML(versiBerkas(oid, p.minggu, 'Rencana'), 'Belum ada berkas rencana.') + tb('Rencana') + '</div>' +
    '<div class="kartu rapat" style="background:var(--kanvas)"><h4 class="sub-h" style="margin-top:0">' + ikon('cek', 'k') + ' 2. Assessment</h4>' + (asm.length ? '<div class="daftar" style="margin-bottom:8px">' + asm.map(function (x) { return '<div class="baris">' + ikon('grafik', 'k') + '<div class="teks"><b>' + esc(x.judul) + '</b><small>' + esc([x.jenis, CC.u.arr(x.butir).length + ' butir'].filter(String).join(' · ')) + '</small></div></div>'; }).join('') + '</div>' : '') + daftarBerkasHTML(versiBerkas(oid, p.minggu, 'Asesmen'), 'Belum ada instrumen.') + tb('Asesmen') + '</div>' +
    '<div class="kartu rapat" style="background:var(--kanvas)"><h4 class="sub-h" style="margin-top:0">' + ikon('ubah', 'k') + ' 3. Aktualisasi pembelajaran</h4><dl class="isian" style="grid-template-columns:110px minmax(0,1fr)"><dt>Materi aktual</dt><dd>' + nilai(a && a.materiAktual) + '</dd><dt>Aktivitas</dt><dd>' + esc((a && a.aktivitas) || '–') + '</dd><dt>Perubahan</dt><dd>' + esc((a && a.perubahan) || '–') + '</dd><dt>Alasan</dt><dd>' + esc((a && a.alasan) || '–') + '</dd><dt>Tindak lanjut</dt><dd>' + esc((a && a.tindakLanjut) || '–') + '</dd></dl>' + (tulis ? '<button class="btn kecil" data-aktual="' + p.minggu + '">' + ikon('ubah', 'k') + ' Catat aktual</button>' : '') + '</div>' +
    '<div class="kartu rapat" style="background:var(--kanvas)"><h4 class="sub-h" style="margin-top:0">' + ikon('centang', 'k') + ' 4. Materi aktual</h4>' + daftarBerkasHTML(versiBerkas(oid, p.minggu, 'Aktual'), 'Belum ada. Versi rencana tetap tersimpan.') + tb('Aktual') + '</div>' +
    '</div><p class="meta" style="margin-top:12px">Berkas disimpan di Google Drive; KELINDAN menyimpan tautannya. Berkas lama tidak ditimpa: unggahan dengan nama sama disimpan sebagai versi berikutnya.' + (Sesi.principal() ? '' : ' Berkas khusus dosen (mis. kunci jawaban) tidak ditampilkan untuk Asdos.') + '</p></div>';
  return '<div class="g-today"><div class="kol">' + kanan + '</div><div class="kol kanan">' + kiri + '</div></div>';
}
function ofrInstrumen(o) {
  var asm = Store.all('assessments').filter(function (a) { return a.offeringId === o.offeringId; });
  return '<div class="catatan" style="margin-bottom:14px">Kunci jawaban dan nilai per mahasiswa hanya dapat dibuka dosen pengampu. Capaian kelas dan Sub-CPMK (agregat) tersedia di tab Learning Analytics.</div><div class="kartu">' +
    tabelHTML([{ l: 'Instrumen', h: function (a) { return '<b>' + esc(a.judul) + '</b><br><small class="meta">' + esc([a.jenis, a.tanggal ? tgl(a.tanggal) : ''].filter(String).join(' · ')) + '</small>'; } }, { l: 'Minggu', h: function (a) { var p = a.planId && Store.get('rps_plan', a.planId); return p ? 'M' + p.minggu : (a.pertemuan ? 'P' + a.pertemuan : '–'); }, pendek: true }, { l: 'Butir', h: function (a) { return CC.u.arr(a.butir).length; }, pendek: true }, { l: 'Sub-CPMK', h: function (a) { var s = {}; CC.u.arr(a.butir).forEach(function (b) { if (b.subCpmk) s[b.subCpmk] = 1; }); return esc(Object.keys(s).join(', ') || '–'); } }], asm, { per: 50, kosong: 'Belum ada instrumen asesmen.' }) + '</div>';
}
function ofrEvaluasi(ctx, o) {
  var oid = o.offeringId, al = urutkan(Store.all('adaptation_log').filter(function (l) { return l.offeringId === oid; }), function (l) { return Number(l.minggu) || 0; }), tulis = bolehTulisOffering(oid);
  var h = '<div class="judul-bag"><h2>Teaching Adaptation Log</h2><small class="meta">Mengevaluasi efektivitas desain pembelajaran, bukan hanya performa mahasiswa.</small><div class="isi-kanan">' + (tulis && versiRpsKu(oid) ? '<button class="btn utama" data-adaptasi-baru>' + ikon('plus', 'k') + ' Catat penyesuaian</button>' : '') + '</div></div>';
  var nB = al.filter(function (l) { return !l.bukti || l.bukti === CC.KOSONG || !l.dampak || l.dampak === CC.KOSONG; }).length;
  if (nB) h += '<div class="catatan peringatan" style="margin-bottom:14px">' + nB + ' entri belum lengkap bukti atau dampaknya. Isi dari data nyata (pre-test, post-test, tugas, observasi); kosongkan bila belum ada, jangan diperkirakan.</div>';
  return h + '<div class="kartu">' + tabelHTML([{ l: 'Mg', h: function (l) { return esc(l.minggu || '–'); }, pendek: true }, { l: 'Rencana', h: function (l) { return '<span style="white-space:normal">' + nilai(l.materiRencana) + '</span>'; } }, { l: 'Aktual', h: function (l) { return '<span style="white-space:normal">' + nilai(l.materiAktual) + '</span>'; } }, { l: 'Alasan', h: function (l) { return '<span style="white-space:normal">' + esc(l.alasan) + '</span>'; } },
    { l: 'Bukti', h: function (l) { return '<span style="white-space:normal">' + nilai(l.bukti) + '</span>'; } }, { l: 'Penyesuaian', h: function (l) { return l.penyesuaian ? '<span class="pil garis">' + esc(l.penyesuaian) + '</span>' : nilai(''); } }, { l: 'Dampak', h: function (l) { return '<span style="white-space:normal">' + nilai(l.dampak) + '</span>'; } }, { l: 'Tindak lanjut', h: function (l) { return '<span style="white-space:normal">' + esc(l.tindakLanjut || '–') + '</span>' + (CC.u.bool(l.otomatis) ? '<br><small class="meta">dibuat otomatis</small>' : ''); } }],
    al, { per: 50, klik: tulis ? function (l) { return 'log-' + l.logId; } : null, kosong: 'Belum ada penyesuaian tercatat. Entri dibuat otomatis saat status minggu Disesuaikan atau Mundur.' }) + '</div>';
}

/* ------------------------------------------------ Learning Analytics (dihitung server) */
function grafikPrePost(d) {
  var W = 640, H = 220, ki = 36, ba = 30, lebar = (W - ki - 10) / Math.max(d.length, 1);
  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Rerata pre-test dan post-test per minggu">';
  [0, 25, 50, 75, 100].forEach(function (v) { var y = H - ba - v / 100 * (H - ba - 14); s += '<line x1="' + ki + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--garis)"/><text x="' + (ki - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + v + '</text>'; });
  d.forEach(function (m, i) { var x = ki + i * lebar + lebar * .2, w = Math.min(26, lebar * .28); [[m.pre, 'var(--garis-2)'], [m.post, 'var(--aksen)']].forEach(function (q, j) { var hh = Math.max(0, Math.min(100, q[0])) / 100 * (H - ba - 14); s += '<rect x="' + (x + j * (w + 4)) + '" y="' + (H - ba - hh) + '" width="' + w + '" height="' + hh + '" rx="4" fill="' + q[1] + '" data-tip="Minggu ' + m.minggu + ' ' + (j ? 'post' : 'pre') + '-test: ' + q[0] + '"/>'; }); s += '<text x="' + (x + w + 2) + '" y="' + (H - 10) + '" text-anchor="middle">M' + m.minggu + '</text>'; });
  return s + '</svg><div class="legenda"><span class="meta"><i class="titik" style="background:var(--garis-2);border-radius:2px;margin-right:5px"></i>Pre-test</span><span class="meta"><i class="titik" style="background:var(--aksen);border-radius:2px;margin-right:5px"></i>Post-test</span></div>';
}
function fmtN(v, d) { return v === null || v === undefined || v === '' ? '–' : String(Math.round(v * Math.pow(10, d || 1)) / Math.pow(10, d || 1)).replace('.', ','); }
function analitikHTML(A, o) {
  var L1 = A.level1, st = A.ambangSetelan, d = L1.distribusi;
  var h = '';
  var kosongAmbang = ['AMBANG_KELAS', 'AMBANG_PENDAMPINGAN', 'AMBANG_PENGAYAAN'].filter(function (k) { return st[k] === null; });
  if (kosongAmbang.length) h += '<div class="catatan" style="margin-bottom:14px">Ambang ' + kosongAmbang.map(function (k) { return { AMBANG_KELAS: 'ketercapaian kelas (τ)', AMBANG_PENDAMPINGAN: 'Pendampingan', AMBANG_PENGAYAAN: 'Pengayaan' }[k]; }).join(', ') + ' belum ditetapkan, sehingga angka ditampilkan tanpa penilaian tercapai atau tidak.' + (Sesi.principal() ? ' Tetapkan di <a href="#/pengaturan">Pengaturan</a> bila prodi sudah punya ketentuan.' : '') + '</div>';
  if (!L1.nAsesmen) return h + '<div class="kartu"><div class="kosong">' + ikon('grafik') + '<div>Belum ada asesmen untuk dianalisis.</div></div></div>' + (A.prepost.length ? '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Pre-test dan post-test per minggu</h2></div>' + grafikPrePost(A.prepost) + '</div>' : '');
  var kpi = [['Mahasiswa', L1.nMahasiswa], ['Asesmen', L1.nAsesmen], ['Sub-CPMK diases', L1.subDiases], ['Sub-CPMK tercapai', L1.subTercapai === null ? CC.KOSONG : L1.subTercapai + ' dari ' + L1.subDiases]];
  h += '<h3 class="sub-h">Level 1 · Kelas</h3><div class="g4" style="margin-bottom:12px">' + kpi.map(function (k) { return '<div class="kartu rapat stat"><div><div class="lbl">' + k[0] + '</div><div class="angka" style="font-size:' + (String(k[1]).length > 8 ? '20px' : '') + '">' + esc(k[1]) + '</div></div></div>'; }).join('') + '</div>';
  if (d) h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Sebaran nilai kelas (%)</h2><small class="meta">n = ' + d.n + '; simpangan baku populasi</small></div><div class="g5">' + [['Median', d.median], ['Rerata', d.rerata], ['Simpangan baku', d.sd], ['Minimum', d.min], ['Maksimum', d.maks]].map(function (x) { return '<div><div class="lbl meta">' + x[0] + '</div><div style="font-size:22px;font-weight:700">' + fmtN(x[1]) + '</div></div>'; }).join('') + '</div></div>';
  h += '<h3 class="sub-h">Level 2 · Sub-CPMK</h3><div class="kartu" style="margin-bottom:16px">' + tabelHTML([{ l: 'Sub-CPMK', h: function (s) { return '<b>' + esc(s.kode) + '</b><br><small class="meta" style="white-space:normal">' + esc(String(s.deskripsi || '').slice(0, 110)) + '</small>'; } }, { l: 'Butir', k: 'butir', pendek: true }, { l: 'Capaian', h: function (s) { return s.capaian === null ? '–' : fmtN(s.capaian) + '%'; }, pendek: true }, { l: 'C(s)', h: function (s) { return s.tuntas === null ? '–' : fmtN(s.tuntas) + '%'; }, pendek: true }, { l: 'Status', h: function (s) { return s.tercapai === null ? '<span class="meta">belum dinilai</span>' : s.tercapai ? pil('selesai', 'Tercapai') : pil('kritis', 'Belum tercapai'); } }], A.level2, { per: 50 }) +
    '<small class="meta">C(s) = persentase mahasiswa yang skor pribadinya pada Sub-CPMK s mencapai ambang asesmen (' + fmtN(L1.ambang, 0) + '%). Sub-CPMK dinyatakan tercapai bila C(s) ≥ τ' + (st.AMBANG_KELAS === null ? ' (τ belum ditetapkan)' : ' = ' + fmtN(st.AMBANG_KELAS, 0) + '%') + '.</small></div>';
  if (A.prepost.length) h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Pre-test dan post-test per minggu</h2><small class="meta">Δ = post − pre, dari catatan aktual</small></div>' + grafikPrePost(A.prepost) + '<div class="chip-daftar" style="margin-top:8px">' + A.prepost.map(function (m) { return '<span class="pil garis">M' + m.minggu + ' Δ ' + (m.delta > 0 ? '+' : '') + fmtN(m.delta) + '</span>'; }).join('') + '</div></div>';
  if (A.level3) {
    var kat = {}; A.level3.forEach(function (m) { kat[m.kategori] = (kat[m.kategori] || 0) + 1; });
    var urut = ['Pendampingan', 'Perlu ditinjau', 'Penguatan', 'Sesuai target', 'Pengayaan', 'Belum dinilai'];
    h += '<h3 class="sub-h">Level 3 · Mahasiswa (hanya dosen)</h3><div class="kartu" style="margin-bottom:16px"><div class="chip-daftar" style="margin-bottom:10px">' + urut.filter(function (k) { return kat[k]; }).map(function (k) { return '<span class="pil ' + ({ Pendampingan: 's-kritis', 'Perlu ditinjau': 's-menunggu', Penguatan: 's-menunggu', Pengayaan: 's-aktif', 'Sesuai target': 's-aktif' }[k] || 'garis') + '">' + esc(k) + ': ' + kat[k] + '</span>'; }).join('') + '</div>' +
      tabelHTML([{ l: 'NIM', k: 'nim', pendek: true }, { l: 'Nama', k: 'nama' }, { l: 'Nilai', h: function (m) { return m.persen === null ? '–' : fmtN(m.persen) + '%'; }, pendek: true }, { l: 'Kategori', h: function (m) { return esc(m.kategori); } }, { l: 'Sub-CPMK di bawah ambang', h: function (m) { return m.bawah.map(function (k) { return '<span class="pil s-kritis">' + esc(k) + ' ' + fmtN(m.perSub[k], 0) + '%</span>'; }).join(' ') || '–'; } }], urutkan(A.level3, function (m) { return -m.bawah.length * 1000 + (m.persen || 0); }), { per: 50 }) +
      '<small class="meta">Penguatan: 1 sampai 2 Sub-CPMK di bawah ambang. Pendampingan: jumlah Sub-CPMK di bawah ambang ≥ ' + (st.AMBANG_PENDAMPINGAN === null ? CC.KOSONG : fmtN(st.AMBANG_PENDAMPINGAN, 0)) + '. Pengayaan: semua Sub-CPMK ≥ ' + (st.AMBANG_PENGAYAAN === null ? CC.KOSONG : fmtN(st.AMBANG_PENGAYAAN, 0) + '%') + '. "Perlu ditinjau" muncul bila tiga atau lebih Sub-CPMK di bawah ambang sementara ambang Pendampingan belum ditetapkan.</small></div>';
  }
  return h;
}

/* ------------------------------------------------ formulir */
function bukaAktual(o, minggu) {
  var oid = o.offeringId, p = rencanaOffering(oid).filter(function (x) { return Number(x.minggu) === Number(minggu); })[0]; if (!p) return;
  var a = aktualMinggu(oid, minggu) || { status: 'Menunggu', tanggal: p.tanggalRencana };
  var spes = [{ k: 'status', l: 'Status', tipe: 'select', opsi: CC.STATUS_PERTEMUAN }, { k: 'tanggal', l: 'Tanggal pelaksanaan', tipe: 'date' }, { k: 'materiAktual', l: 'Materi aktual', penuh: true }, { k: 'aktivitas', l: 'Aktivitas pembelajaran', penuh: true }, { k: 'pre', l: 'Rerata pre-test (0 sampai 100)', tipe: 'number' }, { k: 'post', l: 'Rerata post-test (0 sampai 100)', tipe: 'number' },
    { k: 'perubahan', l: 'Perubahan dari rencana', penuh: true }, { k: 'alasan', l: 'Alasan perubahan (wajib untuk Disesuaikan atau Mundur)', tipe: 'textarea', baris: 2 }, { k: 'tindakLanjut', l: 'Tindak lanjut', penuh: true }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 2 }];
  formModal({ judul: 'Minggu ' + minggu + ' · catatan aktual', lebar: true, spes: spes, row: a,
    atas: '<p class="meta" style="margin-top:0">Rencana RPS: <b>' + esc(p.materiRencana || CC.KOSONG) + '</b>' + (p.subCpmk ? ' (' + esc(p.subCpmk) + ')' : '') + '. Rencana tidak berubah; yang Anda isi adalah catatan yang terjadi di kelas. Isi pre/post hanya dari data nilai yang ada.</p>',
    simpan: function (d) { return T('pertemuan.simpanAktual', { offeringId: oid, minggu: Number(minggu), row: d }); } });
}
function bukaBerkas(o, minggu, peran) {
  var pr = Sesi.principal(), spes = [{ k: 'nama', l: 'Nama berkas', wajib: true, penuh: true, bantu: 'Nama yang sama dengan berkas sebelumnya disimpan sebagai versi berikutnya.' }, { k: 'tautan', l: 'Tautan Google Drive', penuh: true, ph: 'https://drive.google.com/…' }, { k: 'ket', l: 'Keterangan', penuh: true }].concat(peran === 'Asesmen' ? [{ k: 'akses', l: 'Akses', tipe: 'select', opsi: pr ? [{ v: 'Mahasiswa', l: 'Mahasiswa (soal, rubrik)' }, { v: 'Dosen', l: 'Dosen saja (kunci jawaban)' }] : [{ v: 'Mahasiswa', l: 'Mahasiswa' }] }] : []);
  formModal({ judul: { Rencana: 'Planned Materials', Asesmen: 'Instrumen asesmen', Aktual: 'Materi aktual' }[peran] + ' · minggu ' + minggu, spes: spes, row: { akses: 'Mahasiswa' },
    simpan: function (d) { return T('materi.unggahVersi', { offeringId: o.offeringId, minggu: Number(minggu), peran: peran, nama: d.nama, tautan: d.tautan, ket: d.ket, akses: d.akses || 'Mahasiswa' }); } });
}
function bukaAdaptasi(o, log) {
  var rc = rencanaOffering(o.offeringId), baru = !log;
  var spes = [{ k: 'minggu', l: 'Minggu', tipe: 'select', opsi: rc.map(function (p) { return { v: p.minggu, l: 'Minggu ' + p.minggu + ' · ' + String(p.materiRencana || '').slice(0, 50) }; }), penuh: true }, { k: 'materiRencana', l: 'Materi rencana', penuh: true, bantu: baru ? 'Kosongkan agar diisi dari RPS.' : '' }, { k: 'materiAktual', l: 'Materi aktual', penuh: true }, { k: 'alasan', l: 'Alasan perubahan', tipe: 'textarea', baris: 2, wajib: true },
    { k: 'bukti', l: 'Bukti (pre-test, post-test, tugas, observasi)', penuh: true }, { k: 'penyesuaian', l: 'Penyesuaian', tipe: 'select', opsi: [''].concat(CC.PENYESUAIAN) }, { k: 'dampak', l: 'Dampak', penuh: true }, { k: 'tindakLanjut', l: 'Keputusan berikutnya', penuh: true }];
  formModal({ judul: baru ? 'Catat penyesuaian' : 'Ubah entri Adaptation Log', lebar: true, spes: baru ? spes : spes.slice(1), row: log || { minggu: (rc.filter(function (p) { var a = aktualMinggu(o.offeringId, p.minggu); return a && a.status !== 'Menunggu'; }).slice(-1)[0] || rc[0] || {}).minggu },
    atas: log ? '<p class="meta" style="margin-top:0">Minggu ' + esc(log.minggu) + (CC.u.bool(log.otomatis) ? ' · entri ini dibuat otomatis dari catatan aktual' : '') + '</p>' : '',
    simpan: function (d) { var row = Object.assign({}, d); if (log) row.logId = log.logId; else { row.offeringId = o.offeringId; row.minggu = Number(d.minggu); } return T('adaptasi.simpan', { row: row }); } });
}
function teksKeBarisRps(t) {   // satu minggu per baris: minggu | tanggal (YYYY-MM-DD) | materi | Sub-CPMK | metode
  return String(t || '').split('\n').map(function (b) { return b.trim(); }).filter(String).map(function (b, i) { var p = b.split(/\s*[|\t]\s*/); return { minggu: Number(p[0]) || i + 1, tanggalRencana: p[1] || '', materiRencana: p[2] || '', subCpmk: p[3] || '', metode: p[4] || '' }; });
}
function bukaRps(o, versiBaru) {
  var rc = rencanaOffering(o.offeringId), c = Store.get('courses', o.courseId) || {}, awal = rc.length ? rc.map(function (p) { return [p.minggu, p.tanggalRencana, p.materiRencana, p.subCpmk, p.metode].join(' | '); }).join('\n') : Array.from({ length: 16 }, function (_, i) { return (i + 1) + ' |  |  |  | '; }).join('\n');
  var spes = [{ k: 'teks', l: 'Rencana per minggu', tipe: 'textarea', baris: 14, penuh: true, wajib: true, bantu: 'Satu minggu per baris: minggu | tanggal (YYYY-MM-DD) | materi | Sub-CPMK | metode. Boleh disalin dari tabel Word atau Excel (kolom dipisah tab).' }, { k: 'catatanVersi', l: versiBaru ? 'Alasan atau catatan versi baru' : 'Catatan versi (opsional)', penuh: true, wajib: !!versiBaru }];
  formModal({ judul: (versiBaru ? 'Versi baru RPS · ' : 'Impor RPS · ') + namaOffering(o), lebar: true, spes: spes, row: { teks: awal, catatanVersi: versiBaru ? '' : 'Versi awal' },
    atas: '<p class="meta" style="margin-top:0">' + (versiBaru ? 'Versi ' + versiRpsKu(o.offeringId) + ' tetap tersimpan dan tidak diubah. Catatan aktual yang sudah ada tetap melekat pada nomor minggunya.' : 'Rencana yang disimpan tidak dapat diubah langsung. Perubahan berikutnya dicatat sebagai versi baru.') + (capaian(c.subCpmk).length ? ' Kode Sub-CPMK mata kuliah: ' + esc(capaian(c.subCpmk).map(function (s) { return s.kode; }).join(', ')) + '.' : '') + '</p>',
    simpan: function (d) { var baris = teksKeBarisRps(d.teks); return T(versiBaru ? 'rps.versiBaru' : 'rps.impor', { offeringId: o.offeringId, baris: baris, catatanVersi: d.catatanVersi }); },
    pesan: versiBaru ? 'Versi baru RPS tersimpan ✓' : 'RPS tersimpan ✓' });
}
function bukaMigrasiAjar() {
  API.panggil('ajar.usulan', {}).then(function (u) {
    if (!u.offering.length) { toast('Tidak ada daftar pertemuan lama yang perlu dipindahkan.'); return; }
    var isi = '<p class="meta" style="margin-top:0">Setiap pertemuan lama menjadi satu minggu di RPS versi 1 (rencana). Status yang Anda setujui menjadi catatan aktual: Terlaksana diusulkan Sesuai, Diganti diusulkan Disesuaikan (catatan lama dipakai sebagai alasan), Belum tidak membuat catatan aktual. Materi aktual yang tidak diketahui ditulis ' + CC.KOSONG + '. Kolom lama tidak dihapus, hanya dibekukan. Cadangan dibuat lebih dulu.</p>' +
      u.offering.map(function (o, oi) { return '<h4 class="sub-h">' + esc(o.nama) + ' · ' + o.pertemuan.length + ' pertemuan' + (o.nAsesmen ? ', ' + o.nAsesmen + ' asesmen akan ditautkan ke minggunya' : '') + '</h4><div class="tblwrap" style="max-height:40vh;overflow:auto"><table class="tbl"><thead><tr><th>Ke</th><th>Topik lama</th><th>Status lama</th><th>Status baru</th><th>Materi aktual</th><th>Alasan</th></tr></thead><tbody>' +
        o.pertemuan.map(function (x, i) { return '<tr data-oi="' + oi + '" data-pi="' + i + '"><td>' + x.minggu + (x.ganda ? ' <span class="pil s-kritis">ganda</span>' : '') + '</td><td style="white-space:normal;max-width:220px">' + nilai(x.topik) + '</td><td>' + esc(x.statusLama) + (x.catatan ? '<br><small class="meta">' + esc(x.catatan) + '</small>' : '') + '</td><td><select class="saring" data-f="status">' + CC.STATUS_PERTEMUAN.map(function (s) { return '<option' + (s === x.usulStatus ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td><td><input class="saring" data-f="materiAktual" value="' + esc(x.usulMateriAktual) + '" aria-label="Materi aktual" style="width:150px"></td><td><input class="saring" data-f="alasan" value="' + esc(x.statusLama === 'Diganti' ? x.catatan : '') + '" aria-label="Alasan" style="width:160px"></td></tr>'; }).join('') + '</tbody></table></div>'; }).join('');
    var m = Modal.buka({ judul: 'Pindahkan daftar pertemuan ke RPS', lebar: true, isi: isi, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan pemindahan</button>' });
    m.el.querySelector('[data-simpan]').onclick = function () {
      var kirim = u.offering.map(function (o, oi) { return { offeringId: o.offeringId, pertemuan: o.pertemuan.map(function (x, i) { var tr = m.el.querySelector('[data-oi="' + oi + '"][data-pi="' + i + '"]'), f = function (k) { return tr.querySelector('[data-f=' + k + ']').value.trim(); }; return { i: x.i, status: f('status'), materiAktual: f('materiAktual'), alasan: f('alasan') }; }) }; });
      var tb = this; tb.classList.add('sibuk');
      T('ajar.migrasi', { offering: kirim }).then(function (h) { m.tutup(); var r = h.ringkas || {}; toast(r.offering + ' offering dipindahkan: ' + r.rencana + ' minggu rencana, ' + r.aktual + ' catatan aktual, ' + r.adaptasi + ' entri Adaptation Log. Cadangan: ' + r.cadangan); Store.periksa(true); }, function (e) { tb.classList.remove('sibuk'); toast(e.message, true); });
    };
  }, function (e) { toast(e.message, true); });
}
function editPertemuanLama(o, i) {   // daftar v1.3.0, hanya sebelum dipindahkan
  var pt = CC.u.arr(o.pertemuan), x = pt[i] || {}, pr = Sesi.principal(), c = Store.get('courses', o.courseId) || {};
  var spes = pr ? [{ k: 'ke', l: 'Pertemuan ke', tipe: 'number' }, { k: 'tanggal', l: 'Tanggal', tipe: 'date' }, { k: 'topik', l: 'Topik', penuh: true }, { k: 'subCpmk', l: 'Sub-CPMK', tipe: 'select', opsi: [''].concat(capaian(c.subCpmk).map(function (s) { return s.kode; }).filter(String)) }, { k: 'status', l: 'Status', tipe: 'select', opsi: ['Belum', 'Terlaksana', 'Diganti'] }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 3 }] : [{ k: 'status', l: 'Status', tipe: 'select', opsi: ['Belum', 'Terlaksana', 'Diganti'] }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 3 }];
  formModal({ judul: 'Pertemuan ' + (x.ke || i + 1) + ' (versi lama)', spes: spes, row: x, simpan: function (d) { return T('offering.pertemuan', { offeringId: o.offeringId, indeks: i, patch: d }); } });
}

function pasangOffering(ctx) {
  var el = ctx.el, o = ctx._o; if (!o) return; var q = function (s) { return el.querySelector(s); };
  if (q('[data-ubah-of]')) q('[data-ubah-of]').onclick = function () { editEnt('offerings', o, { permanen: true, selesai: function () { if (!Store.get('offerings', o.offeringId)) location.hash = '#/ajar'; } }); };
  el.querySelectorAll('[data-migrasi-ajar]').forEach(function (b) { b.onclick = bukaMigrasiAjar; });
  if (ctx._tab === 'overview') pasangDokumen(el, 'offerings', o.offeringId);
  if (ctx._tab === 'asesmen' && Sesi.principal()) pasangObe(el, ctx, o);
  if (q('[data-rps-impor]')) q('[data-rps-impor]').onclick = function () { bukaRps(o, false); };
  if (q('[data-rps-versi]')) q('[data-rps-versi]').onclick = function () { bukaRps(o, true); };
  if (q('[data-versi-rps]')) q('[data-versi-rps]').onchange = function (e) { ctx.hst['versi_' + o.offeringId] = e.target.value; Router.tampilkan(true); };
  if (q('[data-adaptasi-baru]')) q('[data-adaptasi-baru]').onclick = function () { bukaAdaptasi(o); };
  el.querySelectorAll('[data-aktual]').forEach(function (b) { b.onclick = function () { bukaAktual(o, b.getAttribute('data-aktual')); }; });
  el.querySelectorAll('[data-berkas]').forEach(function (b) { b.onclick = function () { bukaBerkas(o, b.getAttribute('data-minggu'), b.getAttribute('data-berkas')); }; });
  el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () {
    var id = r.getAttribute('data-id');
    if (/^m-/.test(id)) bukaAktual(o, id.slice(2));
    else if (/^log-/.test(id)) bukaAdaptasi(o, Store.get('adaptation_log', id.slice(4)));
    else if (/^lama-/.test(id)) editPertemuanLama(o, Number(id.slice(5)));
  }; });
  var wa = q('[data-analitik]');
  if (wa) API.panggil('ajar.analitik', { offeringId: o.offeringId }, { diam: true }).then(function (A) { if (ctx.basi()) return; wa.innerHTML = analitikHTML(A, o); }, function (e) { if (!ctx.basi()) wa.innerHTML = '<div class="kartu"><div class="kosong">' + esc(e.message) + '</div></div>'; });
}
