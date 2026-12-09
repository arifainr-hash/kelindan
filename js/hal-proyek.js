/* ============================================================================
 * KELINDAN · Projects (F-03 s.d. F-07, F-14) — daftar & detail per modul aktif
 * ==========================================================================*/
var LABEL_MODUL = { brief: 'Re-entry Brief', fondasi: 'Fondasi', teori: 'Teori', literatur: 'Literatur', sota: 'SOTA', tugas: 'Tugas', journal: 'Journal', publikasi: 'Publikasi', lokasi: 'Lokasi', mindmap: 'Mind Map', cpmk: 'CPL & CPMK', dokumen: 'Dokumen', anggota: 'Anggota' };
var SEMUA_MODUL = Object.keys(LABEL_MODUL);

Halaman.proyek = {
  judul: 'Projects',
  render: function (ctx) { return ctx.arg[0] ? detailProyek(ctx) : daftarProyek(ctx); },
  pasang: function (ctx) { if (ctx.arg[0]) pasangDetailProyek(ctx); else pasangDaftarProyek(ctx); }
};

function daftarProyek(ctx) {
  var hst = ctx.hst, jenis = hst.jenis || '', st = hst.st || '', tampil = hst.tampil || 'kartu', q = hst.q || '';
  var semua = Store.all('projects'), arsip = st === 'Arsip';
  var daftar = semua.filter(function (p) {
    var s = Store.status(p).status;
    return (arsip ? s === 'Arsip' : s !== 'Arsip') && (!jenis || p.jenis === jenis) && (!st || arsip || s === st) && cocokTeks(q, [p.nama, p.singkatan, p.projectId, p.mitra]);
  });
  daftar = urutkan(daftar, function (p) { return { Kritis: 0, Dingin: 1, Menunggu: 2, Melambat: 3, Aktif: 4, Arsip: 5 }[Store.status(p).status] + (p.nama || ''); });
  var h = '<div class="judul-bag">' + segmenHTML('jenis', [{ v: '', l: 'Semua' }].concat(CC.JENIS_PROYEK.map(function (j) { return { v: j, l: j.charAt(0).toUpperCase() + j.slice(1) }; })), jenis) +
    '<div class="isi-kanan">' + saringHTML('st', [{ v: '', l: 'Semua status' }, 'Aktif', 'Melambat', 'Menunggu', 'Dingin', 'Kritis', 'Arsip'], st, 'Status') +
    '<input class="saring" data-cari-lokal="q" value="' + esc(q) + '" placeholder="Saring nama…" aria-label="Saring proyek" style="width:150px">' +
    segmenHTML('tampil', [{ v: 'kartu', l: 'Kartu' }, { v: 'tabel', l: 'Tabel' }], tampil) +
    (Sesi.principal() ? '<button class="btn utama" data-baru>' + ikon('plus', 'k') + ' Proyek baru</button>' : '') + '</div></div>';
  if (!daftar.length) return h + '<div class="kartu"><div class="kosong">' + ikon('folder') + '<div>Tidak ada proyek pada saringan ini.</div></div></div>';
  if (tampil === 'tabel') {
    var kol = [
      { l: 'Proyek', k: 'nama', h: function (p) { return '<b>' + esc(p.nama) + '</b><br><small class="meta">' + esc(p.singkatan || p.projectId) + '</small>'; } },
      { l: 'Jenis', k: 'jenis' }, { l: 'Status', nilai: function (p) { return Store.status(p).status; }, h: function (p) { return pil(Store.status(p).status); } },
      { l: 'Aktivitas terakhir', nilai: function (p) { return Store.status(p).tAkhir; }, h: function (p) { var s = Store.status(p); return s.tAkhir ? tgl(s.tAkhir) + ' <small class="meta">(' + s.hari + ' hr)</small>' : nilai(''); } },
      { l: 'Kemajuan', nilai: function (p) { return persenSelesai(p.projectId); }, h: function (p) { var x = persenSelesai(p.projectId); return '<div class="batang-kemajuan" style="width:90px"><i style="width:' + x + '%"></i></div> ' + x + '%'; } },
      { l: 'Tenggat', k: 'tenggat', h: function (p) { return p.tenggat ? labelTenggat(p.tenggat) : nilai(''); } }
    ];
    return h + '<div class="kartu">' + tabelHTML(kol, urutTabel(daftar, kol, hst, 'p'), { hal: hst.p_hal, urut: hst.p_urut, turun: hst.p_turun, klik: function (p) { return p.projectId; } }) + '</div>';
  }
  return h + '<div class="g3">' + daftar.map(function (p) {
    var s = Store.status(p), ij = IKON_JENIS[p.jenis] || ['folder', 'p3'], nx = tugasBerikut(p.projectId), x = persenSelesai(p.projectId);
    return '<a class="kartu klik" href="#/proyek/' + p.projectId + '" style="text-decoration:none;color:inherit;display:grid;gap:12px">' +
      '<div class="baris"><span class="petak ' + ij[1] + '">' + ikon(ij[0]) + '</span><div class="teks"><b>' + esc(p.nama) + '</b><small>' + esc((p.singkatan ? p.singkatan + ' · ' : '') + p.jenis) + '</small></div>' + Grafik.cincin(x, 46) + '</div>' +
      '<div class="baris" style="gap:8px;flex-wrap:wrap">' + pil(s.status) + (p.tenggat ? labelTenggat(p.tenggat) : '') + (s.tAkhir ? '<small class="meta">Aktivitas ' + tgl(s.tAkhir) + '</small>' : '') + '</div>' +
      '<small class="meta" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (nx ? 'Berikutnya: ' + esc(nx.nama) : 'Belum ada tugas terbuka') + '</small></a>';
  }).join('') + '</div>';
}
function pasangDaftarProyek(ctx) {
  var el = ctx.el; pasangSegmen(el, ctx.hst); pasangSaring(el, ctx.hst); pasangTabel(el, ctx.hst, 'p');
  el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { location.hash = '#/proyek/' + r.getAttribute('data-id'); }; });
  var b = el.querySelector('[data-baru]'); if (b) b.onclick = function () { editEnt('projects', { jenis: 'riset' }, { selesai: function (h) { var id = h && h.ubah && h.ubah.projects && h.ubah.projects[0].projectId; if (id) location.hash = '#/proyek/' + id; } }); };
}

/* ------------------------------------------------ detail */
function detailProyek(ctx) {
  var p = Store.get('projects', ctx.arg[0]);
  if (!p) return '<div class="kartu"><div class="kosong">Proyek tidak ditemukan atau Anda tidak memiliki akses. <a href="#/proyek">Kembali</a></div></div>';
  ctx.judul = p.singkatan || 'Projects';
  var modul = CC.u.arr(p.modulAktif); if (!modul.length) modul = CC.MODUL[p.jenis] || CC.MODUL.riset;
  if (!Sesi.principal()) modul = modul.filter(function (m) { return ['brief', 'tugas', 'literatur', 'dokumen', 'anggota', 'journal'].indexOf(m) > -1; });
  var tab = ctx.arg[1] && modul.indexOf(ctx.arg[1]) > -1 ? ctx.arg[1] : modul[0];
  var s = Store.status(p), ij = IKON_JENIS[p.jenis] || ['folder', 'p3'], pr = Sesi.principal();
  var h = '<a class="tautan-kecil" href="#/proyek">' + ikon('kiri', 'k') + ' Semua proyek</a>';
  h += '<div class="kartu" style="margin-top:10px"><div class="baris" style="flex-wrap:wrap;align-items:flex-start"><span class="petak ' + ij[1] + '">' + ikon(ij[0]) + '</span><div class="teks" style="min-width:220px"><h2 style="font-size:22px;font-weight:600;margin:0">' + esc(p.nama) + '</h2><div class="meta" style="margin-top:4px">' + esc((p.singkatan ? p.singkatan + ' · ' : '') + p.jenis + (p.tahap ? ' · tahap ' + p.tahap : '') + (p.prioritas ? ' · prioritas ' + p.prioritas : '')) + '</div>' +
    '<div class="baris" style="gap:8px;margin-top:8px;flex-wrap:wrap">' + pil(s.status) + '<small class="meta">' + (s.tAkhir ? 'Aktivitas terakhir ' + tgl(s.tAkhir) + ' (' + s.hari + ' hari)' : 'Belum ada aktivitas') + '</small>' + (p.tenggat ? ' · Tenggat ' + labelTenggat(p.tenggat) : '') + (p.folderDrive ? ' <a class="tautan-kecil" href="' + esc(p.folderDrive) + '" target="_blank" rel="noopener">' + ikon('tautan', 'k') + ' Folder Drive</a>' : '') + '</div></div>' +
    Grafik.cincin(persenSelesai(p.projectId), 58) +
    (pr ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto"><button class="btn" data-ckp>' + ikon('pin', 'k') + ' Checkpoint</button><button class="btn" data-ubah>' + ikon('ubah', 'k') + ' Ubah</button><button class="btn" data-modul>' + ikon('grid', 'k') + ' Modul</button>' + (CC.u.bool(p.arsip) ? '<button class="btn" data-pulih>Pulihkan</button>' : '') + '</div>' : '') + '</div></div>';
  h += '<div class="tab gulir-x" role="tablist">' + modul.map(function (m) { return '<button role="tab" data-tab="' + m + '"' + (m === tab ? ' class="on" aria-selected="true"' : '') + '>' + esc(LABEL_MODUL[m] || m) + '</button>'; }).join('') + '</div>';
  var f = MODUL_RENDER[tab]; h += '<div data-isi-modul>' + (f ? f.r(p, ctx) : '<div class="kartu"><div class="kosong">Modul belum tersedia.</div></div>') + '</div>';
  ctx._p = p; ctx._tab = tab;
  return h;
}
function pasangDetailProyek(ctx) {
  var el = ctx.el, p = ctx._p; if (!p) return;
  el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { location.hash = '#/proyek/' + p.projectId + '/' + b.getAttribute('data-tab'); }; });
  var q = function (s) { return el.querySelector(s); };
  if (q('[data-ckp]')) q('[data-ckp]').onclick = function () { checkpointBaru(p.projectId); };
  if (q('[data-ubah]')) q('[data-ubah]').onclick = function () { editEnt('projects', p, { tanyaHapus: 'Proyek diarsipkan, tidak dihapus. Data tetap tersimpan dan bisa dipulihkan.', selesai: function () { } }); };
  if (q('[data-pulih]')) q('[data-pulih]').onclick = function () { T('ent.hapus', { t: 'projects', id: p.projectId, pulihkan: true }).then(function () { toast('Dipulihkan ✓'); }); };
  if (q('[data-modul]')) q('[data-modul]').onclick = function () {
    var aktif = CC.u.arr(p.modulAktif);
    formModal({ judul: 'Modul aktif proyek', spes: SEMUA_MODUL.map(function (m) { return { k: m, l: LABEL_MODUL[m], tipe: 'cek', label2: 'Tampilkan' }; }), row: SEMUA_MODUL.reduce(function (o, m) { o[m] = aktif.indexOf(m) > -1 ? 'TRUE' : ''; return o; }, {}),
      simpan: function (d) { var pilih = SEMUA_MODUL.filter(function (m) { return d[m] === 'TRUE'; }); if (!pilih.length) return Promise.reject(new ApiError('VALIDATION', 'Pilih minimal satu modul.')); return simpanEnt('projects', { projectId: p.projectId, modulAktif: pilih }); } });
  };
  var f = MODUL_RENDER[ctx._tab]; if (f && f.p) f.p(p, el.querySelector('[data-isi-modul]'), ctx);
}
function checkpointBaru(pid) {
  var lama = checkpointTerakhir(pid);
  editEnt('checkpoints', { projectId: pid, lanjutkan: lama ? lama.lanjutkan : '', belumTerjawab: lama ? lama.belumTerjawab : '', berkasDibuka: lama ? lama.berkasDibuka : '' }, { judul: 'Checkpoint baru', tetap: { projectId: pid }, atas: '<p class="meta">Checkpoint lama tetap tersimpan sebagai riwayat.</p>' });
}

/* ------------------------------------------------ modul */
var MODUL_RENDER = {
  brief: { r: function (p) {
    var c = checkpointTerakhir(p.projectId), riwayat = urutkan(Store.all('checkpoints').filter(function (x) { return x.projectId === p.projectId; }), function (x) { return (x.tanggal || '') + (x.dibuat || ''); }, true);
    var nx = tugasBerikut(p.projectId), kp = urutkan(Store.all('journal').filter(function (j) { return j.projectId === p.projectId && j.jenis === 'keputusan'; }), function (j) { return j.tanggal || ''; }, true).slice(0, 3);
    var h = '<div class="g-today"><div class="kol"><div class="kartu"><div class="judul-bag"><h2>Re-entry Brief</h2><span class="isi-kanan">' + (c ? '<small class="meta">Checkpoint ' + tgl(c.tanggal) + '</small> <button class="btn kecil" data-salin-brief>' + ikon('doc', 'k') + ' Salin</button>' : '') + '</span></div>';
    h += c ? '<div class="blok-tiga">' + [['Posisi saya', c.posisi, 'pin', 'p1'], ['Lanjutkan dari', c.lanjutkan, 'panah', 'p2'], ['Belum terjawab', c.belumTerjawab, 'tanya', 'p3']].map(function (b) { return '<div class="kotak"><h4><span class="petak kecil ' + b[3] + '">' + ikon(b[2], 'k') + '</span>' + b[0] + '</h4><div class="pra">' + nilai(b[1]) + '</div></div>'; }).join('') + '</div>' +
      '<div class="g2" style="margin-top:16px"><div><small class="meta">Berkas yang dibuka</small><div class="pra">' + nilai(c.berkasDibuka) + '</div></div><div><small class="meta">Pemahaman terakhir</small><div class="pra">' + nilai(c.pemahaman) + '</div></div></div>'
      : '<div class="kosong">' + ikon('pin') + '<div>Belum ada checkpoint untuk proyek ini.</div>' + (Sesi.principal() ? '<button class="btn utama" data-ckp2>Buat checkpoint pertama</button>' : '') + '</div>';
    h += '</div><div class="kartu"><div class="judul-bag"><h2>Langkah berikutnya</h2></div>' + (nx ? '<div class="baris"><span class="petak kecil p2">' + ikon('cek', 'k') + '</span><div class="teks"><b>' + esc(nx.nama) + '</b><small>' + (tugasTerblokir(nx) ? 'Masih menunggu tugas prasyarat' : 'Siap dikerjakan') + (nx.tenggat ? ' · tenggat ' + tgl(nx.tenggat) : '') + '</small></div>' + pilihStatusHTML(nx) + '</div>' : '<p class="meta">Semua tugas selesai atau belum ada tugas.</p>') + '</div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Keputusan terakhir</h2></div>' + (kp.length ? '<div class="daftar">' + kp.map(function (j) { return '<div class="baris" style="align-items:flex-start"><span class="petak kecil p3">' + ikon('bendera', 'k') + '</span><div class="teks"><div>' + esc(j.isi) + '</div><small>' + tgl(j.tanggal) + ' · alasan: ' + (j.alasan === CC.KOSONG ? '<span class="placeholder">' + CC.KOSONG + '</span>' : esc(j.alasan)) + '</small></div></div>'; }).join('') + '</div>' : '<p class="meta">Belum ada keputusan tercatat.</p>') + '</div></div>';
    h += '<div class="kol kanan"><div class="kartu"><div class="judul-bag"><h2>Tentang proyek</h2></div><div class="daftar">' + [['Tujuan', p.tujuan], ['Hambatan', p.hambatan], ['Mitra', p.mitra], ['Tahap', p.tahap]].map(function (x) { return '<div class="baris"><div class="teks"><small>' + x[0] + '</small><div class="pra">' + nilai(x[1]) + '</div></div></div>'; }).join('') + '</div></div>';
    h += '<div class="kartu"><div class="judul-bag"><h2>Riwayat checkpoint</h2><span class="isi-kanan meta">' + riwayat.length + '</span></div>' + (riwayat.length ? '<div class="daftar">' + riwayat.slice(0, 12).map(function (x) { return '<div class="baris klik" data-riwayat="' + x.checkpointId + '"><span class="petak kecil p1">' + ikon('jam', 'k') + '</span><div class="teks"><b>' + tgl(x.tanggal) + '</b><small>' + esc(x.posisi) + '</small></div></div>'; }).join('') + '</div>' : '<p class="meta">Belum ada.</p>') + '</div></div></div>';
    return h;
  }, p: function (p, el) {
    pasangStatusTugas(el);
    var b = el.querySelector('[data-ckp2]'); if (b) b.onclick = function () { checkpointBaru(p.projectId); };
    var sb = el.querySelector('[data-salin-brief]'); if (sb) sb.onclick = function () { salin(teksBrief(p)); };
    el.querySelectorAll('[data-riwayat]').forEach(function (r) { r.onclick = function () { var c = Store.get('checkpoints', r.getAttribute('data-riwayat')); Modal.buka({ judul: 'Checkpoint ' + tgl(c.tanggal), lebar: true, isi: '<div class="daftar">' + [['Posisi', c.posisi], ['Lanjutkan dari', c.lanjutkan], ['Belum terjawab', c.belumTerjawab], ['Berkas dibuka', c.berkasDibuka], ['Pemahaman', c.pemahaman]].map(function (x) { return '<div class="baris"><div class="teks"><small>' + x[0] + '</small><div class="pra">' + nilai(x[1]) + '</div></div></div>'; }).join('') + '</div>' }); }; });
  } },
  tugas: { r: function (p, ctx) {
    var hst = ctx.hst, fs = hst.fstatus || '', pr = Sesi.principal();
    var ms = urutkan(Store.all('milestones').filter(function (m) { return m.projectId === p.projectId; }), function (m) { return Number(m.urutan) || 0; });
    var tugas = tugasProyek(p.projectId).filter(function (t) { return !fs || t.status === fs; });
    var grup = ms.map(function (m) { return { m: m, t: tugas.filter(function (t) { return t.milestoneId === m.milestoneId; }) }; });
    var lepas = tugas.filter(function (t) { return !t.milestoneId || !Store.get('milestones', t.milestoneId); });
    if (lepas.length || !grup.length) grup.push({ m: null, t: lepas });
    var h = '<div class="judul-bag">' + segmenHTML('fstatus', [{ v: '', l: 'Semua' }].concat(CC.STATUS_TUGAS), fs) + '<div class="isi-kanan">' + (pr ? '<button class="btn" data-ms-baru>' + ikon('bendera', 'k') + ' Milestone</button><button class="btn utama" data-t-baru>' + ikon('plus', 'k') + ' Tugas</button>' : '') + '</div></div>';
    h += grup.map(function (g) {
      var sel = g.t.filter(function (t) { return t.status === 'Selesai'; }).length, semuaT = g.m ? tugasProyek(p.projectId).filter(function (t) { return t.milestoneId === g.m.milestoneId; }) : [];
      return '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><h2>' + (g.m ? esc(g.m.nama) : 'Tanpa milestone') + '</h2>' + (g.m ? '<small class="meta">' + (g.m.target ? 'Target ' + tgl(g.m.target) + ' · ' : '') + persen(semuaT.filter(function (t) { return t.status === 'Selesai'; }).length, semuaT.length) + '% selesai</small>' : '') + '<span class="isi-kanan">' + (g.m && pr ? '<button class="btn kecil" data-ms="' + g.m.milestoneId + '">' + ikon('ubah', 'k') + '</button>' : '') + '</span></div>' +
        (g.t.length ? '<div class="daftar">' + g.t.map(function (t) {
          var blok = tugasTerblokir(t), dep = CC.u.arr(t.dependsOn).map(function (id) { var d = Store.get('tasks', id); return d ? d.nama : id; });
          return '<div class="baris' + (pr ? ' klik' : '') + '" data-t="' + t.taskId + '"><span class="petak kecil ' + (t.status === 'Selesai' ? 'p1' : blok ? 'p4' : 'p2') + '">' + ikon(t.status === 'Selesai' ? 'centang' : blok ? 'kunci' : 'cek', 'k') + '</span><div class="teks"><b' + (t.status === 'Selesai' ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + esc(t.nama) + '</b><small>' + [t.assigneeId ? esc(namaOrang(t.assigneeId)) : '', t.status === 'Menunggu' ? 'menunggu ' + esc(t.menungguPihak) : '', dep.length ? 'setelah: ' + esc(dep.join(', ')) : '', t.selesaiPada ? 'selesai ' + tgl(t.selesaiPada) : ''].filter(String).join(' · ') + '</small></div>' + (t.tenggat && t.status !== 'Selesai' ? labelTenggat(t.tenggat) : '') + pilihStatusHTML(t) + '</div>';
        }).join('') + '</div>' : '<p class="meta">Belum ada tugas.</p>') + '</div>';
    }).join('');
    return h;
  }, p: function (p, el, ctx) {
    pasangSegmen(el, ctx.hst); pasangStatusTugas(el);
    var b = el.querySelector('[data-t-baru]'); if (b) b.onclick = function () { editEnt('tasks', { projectId: p.projectId, status: 'Belum' }); };
    var m = el.querySelector('[data-ms-baru]'); if (m) m.onclick = function () { editEnt('milestones', { projectId: p.projectId, urutan: Store.all('milestones').filter(function (x) { return x.projectId === p.projectId; }).length + 1 }, { tetap: { projectId: p.projectId } }); };
    el.querySelectorAll('[data-ms]').forEach(function (x) { x.onclick = function () { editEnt('milestones', Store.get('milestones', x.getAttribute('data-ms')), { tanyaHapus: 'Hapus milestone? Tugas di dalamnya tetap ada tanpa milestone.' }); }; });
    if (Sesi.principal()) el.querySelectorAll('[data-t]').forEach(function (r) { r.onclick = function () { editEnt('tasks', Store.get('tasks', r.getAttribute('data-t')), { permanen: true, tanyaHapus: 'Hapus tugas ini? Tugas lain yang bergantung padanya akan dilepas.' }); }; });
  } },
  journal: { r: function (p, ctx) {
    var hst = ctx.hst, fj = hst.fjenis || '';
    var e = urutkan(Store.all('journal').filter(function (j) { return j.projectId === p.projectId && (!fj || j.jenis === fj); }), function (j) { return (j.tanggal || '') + (j.dibuat || ''); }, true);
    var h = '<div class="judul-bag">' + segmenHTML('fjenis', [{ v: '', l: 'Semua' }, { v: 'log', l: 'Log' }, { v: 'keputusan', l: 'Keputusan' }], fj) + '<div class="isi-kanan">' + (Sesi.principal() ? '<button class="btn" data-j-baru="keputusan">' + ikon('bendera', 'k') + ' Keputusan</button><button class="btn utama" data-j-baru="log">' + ikon('plus', 'k') + ' Log</button>' : '') + '</div></div>';
    h += '<div class="kartu">' + (e.length ? '<div class="daftar">' + e.map(function (j) {
      return '<div class="baris' + (Sesi.principal() ? ' klik' : '') + '" data-j="' + j.entryId + '" style="align-items:flex-start"><span class="petak kecil ' + (j.jenis === 'keputusan' ? 'p3' : 'p1') + '">' + ikon(j.jenis === 'keputusan' ? 'bendera' : 'doc', 'k') + '</span><div class="teks"><div style="white-space:pre-wrap">' + esc(j.isi) + '</div>' + (j.jenis === 'keputusan' ? '<small style="white-space:normal">Alasan: ' + (j.alasan === CC.KOSONG || !j.alasan ? '<span class="placeholder">' + CC.KOSONG + '</span>' : esc(j.alasan)) + (j.alternatif ? ' · Alternatif: ' + esc(j.alternatif) : '') + '</small>' : '') + '<small>' + tgl(j.tanggal) + (j.penulisId ? ' · ' + esc(namaOrang(j.penulisId)) : '') + (j.sumber ? ' · ' + esc(j.sumber) : '') + '</small></div>' + pil(j.jenis === 'keputusan' ? 'Keputusan' : 'Log') + '</div>';
    }).join('') + '</div>' : '<div class="kosong">' + ikon('doc') + '<div>Belum ada catatan.</div></div>') + '</div>';
    return h;
  }, p: function (p, el, ctx) {
    pasangSegmen(el, ctx.hst);
    el.querySelectorAll('[data-j-baru]').forEach(function (b) { b.onclick = function () { editEnt('journal', { projectId: p.projectId, jenis: b.getAttribute('data-j-baru'), tanggal: hariIni() }, { tetap: { projectId: p.projectId, penulisId: Sesi.me.personId } }); }; });
    if (Sesi.principal()) el.querySelectorAll('[data-j]').forEach(function (r) { r.onclick = function () { editEnt('journal', Store.get('journal', r.getAttribute('data-j'))); }; });
  } },
  literatur: { r: function (p, ctx) {
    var tautan = Store.all('project_papers').filter(function (l) { return l.projectId === p.projectId; }), hst = ctx.hst;
    var baris = tautan.map(function (l) { return { l: l, p: Store.get('papers', l.paperId) || {} }; });
    var kol = [
      { l: 'Paper', nilai: function (x) { return x.p.citation || x.p.title; }, h: function (x) { return '<b>' + esc(x.p.citation || CC.KOSONG) + '</b><br><small class="meta">' + esc(x.p.title) + '</small>'; } },
      { l: 'Peran', nilai: function (x) { return x.l.role; }, h: function (x) { return nilai(x.l.role); } },
      { l: 'Tema', nilai: function (x) { return x.l.theme; }, h: function (x) { return esc(x.l.theme); } },
      { l: 'Kontribusi pada gap', h: function (x) { return esc(x.l.contributionToGap); } },
      { l: 'Verifikasi', nilai: function (x) { return x.p.verification; }, h: function (x) { return pil(x.p.verification || 'belum'); } }
    ];
    return '<div class="judul-bag"><h2>' + tautan.length + ' paper tertaut</h2><div class="isi-kanan"><button class="btn" data-xlsx>' + ikon('unduh', 'k') + ' Literature Matrix</button>' + (Sesi.principal() ? '<button class="btn" data-tautkan>' + ikon('tautan', 'k') + ' Tautkan paper</button><button class="btn utama" data-paper-baru>' + ikon('plus', 'k') + ' Paper baru</button>' : '') + '</div></div><div class="kartu">' +
      tabelHTML(kol, urutTabel(baris, kol, hst, 'lit'), { hal: hst.lit_hal, urut: hst.lit_urut, turun: hst.lit_turun, klik: function (x) { return x.l.linkId; }, kosong: 'Belum ada paper yang ditautkan.' }) + '</div>';
  }, p: function (p, el, ctx) {
    pasangTabel(el, ctx.hst, 'lit');
    el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { var l = Store.get('project_papers', r.getAttribute('data-id')); if (Sesi.principal()) editTautan(l); else location.hash = '#/pustaka/' + l.paperId; }; });
    var b = el.querySelector('[data-paper-baru]'); if (b) b.onclick = function () { editEnt('papers', { verification: 'belum' }, { extra: { tautan: { projectId: p.projectId } }, judul: 'Paper baru untuk ' + (p.singkatan || p.nama) }); };
    var t = el.querySelector('[data-tautkan]'); if (t) t.onclick = function () { tautkanPaper(p.projectId); };
    el.querySelector('[data-xlsx]').onclick = function () { eksporMatrix(p.projectId); };
  } },
  sota: { r: function (p) {
    var l = Store.all('project_papers').filter(function (x) { return x.projectId === p.projectId && CC.u.bool(x.inSota); });
    var kriteria = []; l.forEach(function (x) { Object.keys(CC.u.obj(x.sotaScores) || {}).forEach(function (k) { if (kriteria.indexOf(k) < 0) kriteria.push(k); }); });
    var kol = [{ l: 'Paper', h: function (x) { var pp = Store.get('papers', x.paperId) || {}; return '<b>' + esc(pp.citation || pp.title || x.paperId) + '</b>' + (pp.verification !== 'terverifikasi' ? '<br>' + pil('sebagian', 'Belum terverifikasi') : ''); } },
      { l: 'Metode', h: function (x) { return esc((Store.get('papers', x.paperId) || {}).method); } }]
      .concat(kriteria.map(function (k) { return { l: k, h: function (x) { var v = (CC.u.obj(x.sotaScores) || {})[k]; return v === undefined || v === '' ? nilai('') : esc(v); } }; }))
      .concat([{ l: 'Pembeda', h: function (x) { return esc(x.differentiation); } }]);
    var ms = meta(p.projectId, 'sota'), narasi = '';
    if (ms && ms.isi && typeof ms.isi === 'object') { ['global', 'indonesia'].forEach(function (k) { var x = ms.isi[k]; if (x && typeof x === 'object') narasi += '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><h2>State of the art ' + (k === 'global' ? 'global' : 'Indonesia') + '</h2>' + (x.diperbarui ? '<small class="meta">' + tgl(x.diperbarui) + '</small>' : '') + '</div><div class="g3">' + [['Perkembangan', x.perkembangan], ['Tren', x.tren], ['Celah', x.celah]].map(function (b) { return '<div><small class="meta">' + b[0] + '</small><div class="pra">' + nilai(b[1]) + '</div></div>'; }).join('') + '</div></div>'; }); }
    return narasi + '<div class="judul-bag"><h2>Tabel SOTA</h2><div class="isi-kanan"><small class="meta">Centang "Masuk tabel SOTA" pada tautan paper di tab Literatur.</small></div></div><div class="kartu">' + tabelHTML(kol, l, { per: 100, klik: function (x) { return x.linkId; }, kosong: 'Belum ada paper yang ditandai masuk SOTA.' }) + '</div>';
  }, p: function (p, el) { el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { if (Sesi.principal()) editTautan(Store.get('project_papers', r.getAttribute('data-id'))); }; }); } },
  teori: { r: function (p) {
    var k = Store.all('concepts').filter(function (c) { return CC.u.arr(c.projectIds).indexOf(p.projectId) > -1; });
    return '<div class="judul-bag"><h2>' + k.length + ' konsep / teori</h2><div class="isi-kanan">' + (Sesi.principal() ? '<button class="btn utama" data-k-baru>' + ikon('plus', 'k') + ' Konsep</button>' : '') + '</div></div><div class="g3">' + (k.length ? k.map(function (c) { return '<a class="kartu klik" href="#/pengetahuan/' + c.conceptId + '" style="text-decoration:none;color:inherit"><div class="baris"><span class="petak p2">' + ikon('hub') + '</span><div class="teks"><b>' + esc(c.namaBaku) + '</b><small>' + esc(c.jenisMateri || c.jenis || c.bidang || '') + '</small></div>' + pilStatus(c) + '</div><p class="meta" style="margin:10px 0 6px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">' + esc(c.relevansi || c.penjelasan) + '</p></a>'; }).join('') : '<div class="kartu"><div class="kosong">Belum ada konsep yang ditautkan ke proyek ini.</div></div>') + '</div>';
  }, p: function (p, el) { var b = el.querySelector('[data-k-baru]'); if (b) b.onclick = function () { editEnt('concepts', { projectIds: [p.projectId], jenisMateri: 'Teori', level: 'Basic' }); }; } },
  fondasi: metaModul('fondasi', 'Fondasi riset', 'Latar belakang, rumusan masalah, pertanyaan riset, tujuan, dan kebaruan.'),
  publikasi: metaModul('publikasi', 'Rencana publikasi', 'Target jurnal, status naskah, dan tenggat.'),
  lokasi: metaModul('lokasi', 'Lokasi & data lapangan', 'Lokasi studi, sumber data, dan kontak.'),
  mindmap: { r: function (p) { var m = meta(p.projectId, 'mindmap'); return '<div class="judul-bag"><h2>Mind Map</h2><div class="isi-kanan">' + (Sesi.principal() ? '<button class="btn" data-sunting>' + ikon('ubah', 'k') + ' Sunting</button>' : '') + '</div></div><div class="kartu">' + mindmapHTML(m ? m.isi : '', p.singkatan || p.nama) + '</div>'; },
    p: function (p, el) { var b = el.querySelector('[data-sunting]'); if (b) b.onclick = function () { suntingMeta(p.projectId, 'mindmap', 'Sunting Mind Map'); }; } },
  cpmk: { r: function (p) {
    var of = Store.all('offerings').filter(function (o) { return o.projectId === p.projectId; });
    if (!of.length) return '<div class="kartu"><div class="kosong">' + ikon('teach') + '<div>Belum ada offering yang ditautkan ke proyek ini. Tautkan di Teaching Ops.</div><a class="btn" href="#/ajar">Buka Teaching Ops</a></div></div>';
    return of.map(function (o) { var c = Store.get('courses', o.courseId) || {}; return '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><h2>' + esc(c.kode || '') + ' ' + esc(c.nama || o.courseId) + '</h2><small class="meta">' + esc(o.semester) + ' ' + esc(o.kelas || '') + '</small><a class="isi-kanan tautan-kecil" href="#/ajar/' + o.offeringId + '">Buka offering</a></div>' + cpmkHTML(c) + '</div>'; }).join('');
  } },
  dokumen: { r: function (p) { return dokumenHTML('projects', p.projectId); }, p: function (p, el) { pasangDokumen(el, 'projects', p.projectId); } },
  anggota: { r: function (p) {
    var org = Store.all('people').filter(function (o) { return CC.u.arr(o.cakupan).indexOf(p.projectId) > -1; });
    return '<div class="kartu"><div class="judul-bag"><h2>Anggota tim</h2><a class="isi-kanan tautan-kecil" href="#/tim">Atur di Team Workspace</a></div>' + (org.length ? '<div class="daftar">' + org.map(function (o) { var t = tugasProyek(p.projectId).filter(function (x) { return x.assigneeId === o.personId; }); return '<div class="baris"><span class="avatar" style="width:38px;height:38px">' + esc(inisial(o.nama)) + '</span><div class="teks"><b>' + esc(o.namaLengkap || o.nama) + '</b><small>' + esc(CC.PERAN[o.peran]) + (o.kelompok ? ' · ' + esc(o.kelompok) : '') + '</small></div><small class="meta">' + t.filter(function (x) { return x.status === 'Selesai'; }).length + '/' + t.length + ' tugas selesai</small></div>'; }).join('') + '</div>' : '<div class="kosong">Belum ada anggota dengan cakupan proyek ini.</div>') + '</div>';
  } }
};
function metaModul(kunci, judul, bantu) {
  return { r: function (p) { var m = meta(p.projectId, kunci); return '<div class="judul-bag"><h2>' + judul + '</h2><small class="meta">' + bantu + '</small><div class="isi-kanan">' + (Sesi.principal() ? '<button class="btn" data-sunting>' + ikon('ubah', 'k') + ' Sunting</button>' : '') + '</div></div><div class="kartu">' + metaHTML(m ? m.isi : '') + '</div>'; },
    p: function (p, el) { var b = el.querySelector('[data-sunting]'); if (b) b.onclick = function () { suntingMeta(p.projectId, kunci, 'Sunting ' + judul.toLowerCase()); }; } };
}
function levelHTML(v) { v = Number(v) || 0; var s = '<div style="display:flex;gap:4px" data-tip="Penguasaan ' + v + ' dari 5">'; for (var i = 1; i <= 5; i++) s += '<i style="flex:1;height:6px;border-radius:4px;background:' + (i <= v ? 'var(--aksen)' : 'var(--garis-2)') + '"></i>'; return s + '</div>'; }
function editTautan(l) {
  var p = Store.get('papers', l.paperId) || {};
  var kriteria = Object.keys(CC.u.obj(l.sotaScores) || {}).map(function (k) { return k + ': ' + (CC.u.obj(l.sotaScores) || {})[k]; }).join('\n');
  editEnt('project_papers', l, { judul: 'Tautan: ' + (p.citation || p.title || l.paperId), labelHapus: 'Lepas tautan', permanen: true, tanyaHapus: 'Lepas paper dari proyek ini? Paper tetap ada di Research Library.',
    atas: '<p class="meta">' + esc(p.title) + ' · <a href="#/pustaka/' + l.paperId + '">Buka paper</a></p>',
    bawah: '<div class="fld penuh" style="margin-top:12px"><label for="fSkor">Skor SOTA (satu kriteria per baris, format kriteria: nilai)</label><textarea id="fSkor" rows="4">' + esc(kriteria) + '</textarea></div>',
    ubahData: function (d) { var ta = document.getElementById('fSkor'); if (!ta) return; var o = {}; ta.value.split('\n').forEach(function (b) { var i = b.indexOf(':'); if (i > 0) o[b.slice(0, i).trim()] = b.slice(i + 1).trim(); }); d.sotaScores = o; } });
}
function tautkanPaper(pid) {
  var sudah = {}; Store.all('project_papers').forEach(function (l) { if (l.projectId === pid) sudah[l.paperId] = 1; });
  var calon = Store.all('papers').filter(function (p) { return !sudah[p.paperId] && !CC.u.bool(p.arsip); });
  if (!calon.length) { toast('Semua paper di Library sudah tertaut ke proyek ini.'); return; }
  formModal({ judul: 'Tautkan paper dari Library', spes: [{ k: 'paperId', l: 'Paper', tipe: 'select', penuh: true, opsi: urutkan(calon, function (p) { return p.citation || p.title; }).map(function (p) { return { v: p.paperId, l: (p.citation ? p.citation + ' · ' : '') + String(p.title).slice(0, 90) }; }) }].concat(SPES.project_papers()),
    simpan: function (d) { d.projectId = pid; return T('paper.tautkan', d); }, pesan: 'Paper ditautkan ✓' });
}
function teksBrief(p) {
  var c = checkpointTerakhir(p.projectId), nx = tugasBerikut(p.projectId), s = Store.status(p);
  return ['RE-ENTRY BRIEF · ' + p.nama, 'Status: ' + s.status + (s.tAkhir ? ' (aktivitas terakhir ' + tgl(s.tAkhir) + ')' : ''),
    'Checkpoint: ' + (c ? tgl(c.tanggal) : CC.KOSONG), 'Posisi: ' + (c && c.posisi || CC.KOSONG), 'Lanjutkan dari: ' + (c && c.lanjutkan || CC.KOSONG),
    'Belum terjawab: ' + (c && c.belumTerjawab || CC.KOSONG), 'Berkas dibuka: ' + (c && c.berkasDibuka || CC.KOSONG), 'Tugas berikutnya: ' + (nx ? nx.nama : CC.KOSONG)].join('\n');
}
/* dokumen bersama (proyek / offering) */
function dokumenHTML(jenis, id) {
  var d = urutkan(Store.all('documents').filter(function (x) { return x.pemilikJenis === jenis && x.pemilikId === id; }), function (x) { return x.diperbarui || x.dibuat || ''; }, true);
  return '<div class="judul-bag"><h2>' + d.length + ' dokumen</h2><div class="isi-kanan">' + (Sesi.principal() ? '<button class="btn utama" data-doc-baru>' + ikon('plus', 'k') + ' Dokumen</button>' : '') + '</div></div><div class="kartu">' + (d.length ? '<div class="daftar">' + d.map(function (x) { return '<div class="baris' + (Sesi.principal() ? ' klik' : '') + '" data-doc="' + x.docId + '"><span class="petak kecil p1">' + ikon('doc', 'k') + '</span><div class="teks"><b>' + esc(x.judul) + '</b><small>' + esc([x.jenis, x.versi ? 'versi ' + x.versi : '', x.catatan].filter(String).join(' · ')) + '</small></div>' + (x.statusReview ? pil(x.statusReview) : '') + (x.tautan ? '<a class="btn kecil" href="' + esc(x.tautan) + '" target="_blank" rel="noopener" data-luar>' + ikon('tautan', 'k') + ' Buka</a>' : '') + '</div>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('doc') + '<div>Belum ada dokumen.</div></div>') + '</div>';
}
function pasangDokumen(el, jenis, id) {
  var b = el.querySelector('[data-doc-baru]'); if (b) b.onclick = function () { editEnt('documents', {}, { tetap: { pemilikJenis: jenis, pemilikId: id } }); };
  el.querySelectorAll('[data-luar]').forEach(function (a) { a.onclick = function (e) { e.stopPropagation(); }; });
  if (Sesi.principal()) el.querySelectorAll('[data-doc]').forEach(function (r) { r.onclick = function () { editEnt('documents', Store.get('documents', r.getAttribute('data-doc')), { permanen: true }); }; });
}
