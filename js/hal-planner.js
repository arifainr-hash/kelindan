/* ============================================================================
 * KELINDAN · Today & Planner (PRD 2.3 Bab 11), v1.11.0
 * Today, My Schedule (7 hari, 06.00–20.00, zona ringan berarsir), Weekly Review, tempel jadwal di Inbox,
 * kartu kapasitas di Pengaturan. Mesin agenda (CC.pl) sama persis dengan di server: usulan dihitung di
 * peramban dari data yang sudah ada, lalu diperiksa ulang di server saat diterima (agenda.terapkan).
 * Prinsip: agenda Fixed tidak pernah digeser, usulan tidak pernah tersimpan tanpa persetujuan, jam kosong tidak dipaksa terisi.
 * ==========================================================================*/
var KELAS_KAT = { Riset: 'k-riset', Pengajaran: 'k-ajar', Tim: 'k-tim', Learning: 'k-learn', 'Kerja Sama': 'k-ks', Institusi: 'k-inst', Personal: 'k-pers', Lainnya: 'k-pers' };
var NAMA_HARI_P = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var TAB_PLAN = [{ v: 'today', l: 'Today', h: '#/today' }, { v: 'jadwal', l: 'My Schedule', h: '#/today/jadwal' }, { v: 'inbox', l: 'Inbox', h: '#/inbox' }, { v: 'review', l: 'Weekly Review', h: '#/today/review' }];

function planSetelan() { return CC.pl.setelan(setelan('PLANNER:' + Sesi.me.personId)); }
function planData() { var d = {}; ['projects', 'tasks', 'task_assignments', 'agenda', 'routines', 'journal', 'checkpoints', 'domains', 'concepts'].forEach(function (t) { d[t] = Store.all(t); }); return d; }
function kiniMenit() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function blokRentang(dari, sampai) { return CC.pl.rentang(Store.all('agenda'), Store.all('routines'), Sesi.me.personId, dari, sampai); }
function hariMinggu(off) { var sn = CC.pl.tambahHari(CC.pl.senin(hariIni()), (off || 0) * 7), out = []; for (var i = 0; i < 7; i++) out.push(CC.pl.tambahHari(sn, i)); return out; }
function durasiTeks(m) { m = Math.round(Number(m) || 0); if (m < 60) return m + ' menit'; var j = Math.floor(m / 60), s = m % 60; return j + ' jam' + (s ? ' ' + s + ' menit' : ''); }
function tglPendek(iso) { var d = new Date(iso + 'T00:00:00'); return NAMA_HARI_P[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + BULAN[d.getMonth()]; }
/* jalankan mesin agenda untuk hari-hari yang diberikan (usulan Optional hanya untuk Principal: konsep Knowledge Hub) */
function jalankanMesin(hari) {
  var d = planData();
  return CC.pl.susun(d, Sesi.me.personId, hariIni(), hari, planSetelan(), kiniMenit(), { kandidatOptional: Sesi.principal() ? CC.pl.kandidatBelajar(d) : [] });
}
function tabPlanHTML(aktif) {
  var nBaru = Store.all('inbox').filter(function (i) { return i.status === 'baru'; }).length;
  return '<div class="tab gulir-x" role="tablist">' + TAB_PLAN.map(function (t) { return '<button role="tab" data-ke="' + t.h + '"' + (t.v === aktif ? ' class="on" aria-selected="true"' : '') + '>' + esc(t.l + (t.v === 'inbox' && nBaru ? ' (' + nBaru + ')' : '')) + '</button>'; }).join('') + '</div>';
}
function pasangKe(el) { el.querySelectorAll('[data-ke]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); location.hash = b.getAttribute('data-ke'); }; }); }
function bebanHTML(b, set) {
  if (!b) return '';
  var kel = { Ringan: 's-aktif', Wajar: 's-berjalan', Padat: 's-menunggu', Berlebih: 's-kritis' }[b.kategori] || 'garis';
  return '<div class="judul-bag"><div class="angka" style="font-size:28px;font-weight:700">' + (b.L === null ? '[.........]' : String(b.L).replace('.', ',') + '%') + '</div>' + (b.kategori ? '<span class="pil ' + kel + '">' + esc(b.kategori) + '</span>' : '') + '</div>' +
    '<p class="meta" style="margin:6px 0 0">L = (F + X + Q) ÷ C. F agenda tetap ' + durasiTeks(b.F) + ', X blok fleksibel ' + durasiTeks(b.X) + ', Q sisa tugas bertenggat minggu ini yang belum terjadwal ' + durasiTeks(b.Q) + ', C kapasitas kotor ' + durasiTeks(b.C) + '.</p>' +
    '<p class="meta" style="margin:6px 0 0">Ambang ' + esc((set.ambangBeban || []).join(' dan ')) + '% adalah nilai awal untuk dicoba. Ubah di Pengaturan, kartu Kapasitas dan aturan agenda.</p>';
}

/* ------------------------------------------------ blok agenda: lihat, ubah status, ubah, hapus */
function sumberBlokHTML(a) {
  if (a.sumberJenis === 'tasks') { var t = Store.get('tasks', a.sumberId); return t ? 'Tugas <a href="#/proyek/' + t.projectId + '/tugas">' + esc(t.nama) + '</a> · ' + esc(namaProyek(t.projectId)) : ''; }
  if (a.sumberJenis === 'events') { var e = Store.get('events', a.sumberId); return e ? 'Kegiatan <a href="#/kegiatan/' + e.eventId + '">' + esc(e.judul) + '</a> (' + esc(e.status) + ')' : ''; }
  if (a.sumberJenis === 'concepts') { var c = Store.get('concepts', a.sumberId); return c ? 'Konsep <a href="#/pengetahuan/' + c.conceptId + '">' + esc(c.namaBaku) + '</a>' : ''; }
  return '';
}
function bukaBlok(a) {
  var rutin = a.asal === 'rutin', ev = a.sumberJenis === 'events', bolehUbah = !a.virtual && !rutin && !ev, bolehHapus = !a.virtual && !rutin && !ev, sb = sumberBlokHTML(a);
  var isi = '<div class="chip-daftar" style="display:flex;gap:6px;flex-wrap:wrap"><span class="pil ' + (KELAS_KAT[a.kategori] ? 'garis' : '') + '">' + esc(a.kategori || 'Lainnya') + '</span><span class="pil garis">' + esc(a.jenis) + '</span><span class="pil garis">asal: ' + esc(a.asal) + '</span>' + (CC.pl.terkunci(a) ? '<span class="pil garis">tidak digeser mesin</span>' : '') + '</div>' +
    '<p style="margin:12px 0 4px"><b>' + esc(tglPanjang(a.tanggal)) + '</b> · ' + esc(a.mulai) + '–' + esc(a.selesai) + ' (' + durasiTeks(CC.pl.durasi(a)) + ')</p>' +
    (sb ? '<p class="meta" style="margin:4px 0">' + sb + '</p>' : '') + (a.sumberTeks ? '<p class="meta" style="margin:4px 0">Teks asli: "' + esc(a.sumberTeks) + '"</p>' : '') + (a.catatan ? '<p class="meta" style="margin:4px 0;white-space:pre-wrap">' + esc(a.catatan) + '</p>' : '') +
    '<h4 style="font-size:13.5px;margin:14px 0 6px">Status</h4><div class="tangga" data-st-blok>' + CC.STATUS_AGENDA.map(function (s) { return '<button type="button" data-s="' + s + '"' + (s === a.status ? ' class="on"' : '') + '>' + esc(s) + '</button>'; }).join('') + '</div>' +
    '<p class="meta" style="margin-top:8px">Rescheduled: blok tidak dipindah otomatis. Sisa pekerjaannya dinilai ulang bersama kandidat lain saat usulan berikutnya disusun.' + (ev ? ' Blok ini mengikuti status kegiatannya di Development & Events.' : '') + (rutin ? ' Bagian dari kegiatan berulang; ubah jadwalnya lewat tombol di bawah.' : '') + '</p>';
  var kaki = (bolehHapus ? '<button class="btn bahaya" data-hapus-blok style="margin-right:auto">' + ikon('hapus', 'k') + ' Hapus</button>' : '') + (rutin ? '<button class="btn" data-ubah-rutin style="margin-right:auto">Ubah kegiatan berulang</button>' : '') + (bolehUbah ? '<button class="btn" data-ubah-blok>Ubah</button>' : '') + '<button class="btn utama" data-tutup>Tutup</button>';
  var m = Modal.buka({ judul: a.judul, isi: isi, kaki: kaki, tanpaFokus: true });
  m.el.querySelectorAll('[data-st-blok] [data-s]').forEach(function (b) {
    b.onclick = function () { var s = b.getAttribute('data-s'); if (s === a.status) return; b.classList.add('sibuk'); T('agenda.status', { agendaId: a.agendaId, status: s }).then(function () { m.tutup(); toast(a.judul + ' → ' + s); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); };
  });
  var x;
  if ((x = m.el.querySelector('[data-ubah-blok]'))) x.onclick = function () { m.tutup(); formAgenda(a); };
  if ((x = m.el.querySelector('[data-ubah-rutin]'))) x.onclick = function () { m.tutup(); formRutin(Store.get('routines', a.routineId) || {}); };
  if ((x = m.el.querySelector('[data-hapus-blok]'))) x.onclick = function () { Modal.konfirmasi('Hapus agenda?', a.judul + ' (' + tgl(a.tanggal) + ' ' + a.mulai + '). Agenda yang dihapus tidak masuk Sampah.', 'Hapus', true).then(function (y) { if (!y) return; T('agenda.hapus', { agendaId: a.agendaId }).then(function () { m.tutup(); toast('Agenda dihapus'); }, function (e) { toast(e.message, true); }); }); };
}
/* simpan dengan konfirmasi bila bentrok (server mengembalikan CONFLICT) */
function simpanAgenda(row) {
  return T('agenda.simpan', { row: row }).catch(function (e) {
    if (e.code !== 'CONFLICT') throw e;
    return Modal.konfirmasi('Agenda bentrok', e.message + ' Tetap simpan?', 'Tetap simpan').then(function (y) { if (!y) throw new ApiError('VALIDATION', 'Tidak disimpan karena bentrok.'); return T('agenda.simpan', { row: row, izinBentrok: true }); });
  });
}
function formAgenda(row) {
  row = Object.assign({ tanggal: hariIni(), jenis: 'Fixed' }, row || {});
  var spes = [{ k: 'judul', l: 'Judul', wajib: true, penuh: true }, { k: 'tanggal', l: 'Tanggal', tipe: 'date', wajib: true }, { k: 'kategori', l: 'Kategori', tipe: 'select', opsi: [{ v: '', l: '(tebak dari judul)' }].concat(CC.KATEGORI_AGENDA) },
    { k: 'mulai', l: 'Mulai', ph: '09.00', wajib: true }, { k: 'selesai', l: 'Selesai', ph: '10.00', wajib: true },
    { k: 'jenis', l: 'Jenis', tipe: 'select', opsi: [{ v: 'Fixed', l: 'Fixed (tidak digeser)' }, { v: 'Flexible', l: 'Flexible' }, { v: 'Optional', l: 'Optional' }] }, { k: 'catatan', l: 'Catatan', tipe: 'textarea', baris: 2 }];
  formModal({ judul: row.agendaId ? 'Ubah agenda' : 'Tambah agenda', spes: spes, row: row, atas: '<p class="meta" style="margin-top:0">Jam ditulis HH.MM (24 jam), di dalam jendela ' + esc(planSetelan().jendela.join('–')) + '.</p>',
    simpan: function (d) { if (row.agendaId) d.agendaId = row.agendaId; return simpanAgenda(d); }, pesan: 'Agenda tersimpan ✓' });
}
function formRutin(row) {
  row = Object.assign({ aktif: true, hari: [] }, row || {});
  var spes = [{ k: 'judul', l: 'Judul', wajib: true, penuh: true }, { k: 'hari', l: 'Hari', tipe: 'multi', opsi: [1, 2, 3, 4, 5, 6, 0].map(function (w) { return { v: String(w), l: NAMA_HARI_P[w] }; }), bantu: 'Tahan Ctrl/Cmd untuk memilih beberapa hari.' },
    { k: 'kategori', l: 'Kategori', tipe: 'select', opsi: [{ v: '', l: '(tebak dari judul)' }].concat(CC.KATEGORI_AGENDA) }, { k: 'mulai', l: 'Mulai', ph: '15.00', wajib: true }, { k: 'selesai', l: 'Selesai', ph: '16.00', wajib: true },
    { k: 'mulaiBerlaku', l: 'Mulai berlaku', tipe: 'date' }, { k: 'sampai', l: 'Sampai (kosong = terus)', tipe: 'date' }, { k: 'aktif', l: 'Aktif', tipe: 'cek', label2: 'Tampilkan di jadwal' }];
  var r = Object.assign({}, row, { hari: CC.u.arr(row.hari).map(String) });
  formModal({ judul: row.routineId ? 'Ubah kegiatan berulang' : 'Kegiatan berulang baru', spes: spes, row: r, atas: '<p class="meta" style="margin-top:0">Kegiatan berulang dianggap Fixed: mesin agenda tidak menimpanya.</p>',
    simpan: function (d) { if (row.routineId) d.routineId = row.routineId; return T('rutin.simpan', { row: d }); }, pesan: 'Kegiatan berulang tersimpan ✓' });
}
function daftarRutin() {
  var rt = Store.all('routines').filter(function (r) { return r.pemilikId === Sesi.me.personId; });
  var m = Modal.buka({ judul: 'Kegiatan berulang', lebar: true, tanpaFokus: true, kaki: '<button class="btn" data-tutup>Tutup</button><button class="btn utama" data-rutin-baru>' + ikon('plus', 'k') + ' Tambah</button>',
    isi: rt.length ? '<div class="daftar">' + rt.map(function (r) { return '<div class="baris klik" data-rt="' + r.routineId + '"><span class="pil garis" style="min-width:96px;justify-content:center">' + esc(r.mulai + '–' + r.selesai) + '</span><div class="teks"><b>' + esc(r.judul) + '</b><small>Setiap ' + CC.u.arr(r.hari).map(function (w) { return NAMA_HARI_P[w]; }).join(', ') + ' · ' + esc(r.kategori) + (r.sampai ? ' · sampai ' + tgl(r.sampai) : '') + '</small></div>' + pil(CC.u.bool(r.aktif) ? 'Aktif' : 'Arsip') + '</div>'; }).join('') + '</div>' : '<div class="kosong">Belum ada kegiatan berulang. Contoh: olahraga setiap Jumat 15.00–16.00.</div>' });
  m.el.querySelector('[data-rutin-baru]').onclick = function () { m.tutup(); formRutin({}); };
  m.el.querySelectorAll('[data-rt]').forEach(function (b) { b.onclick = function () { m.tutup(); formRutin(Store.get('routines', b.getAttribute('data-rt'))); }; });
}

/* ------------------------------------------------ Today */
Halaman.today = {
  judul: 'Today',
  render: function (ctx) {
    var tab = ctx.arg[0] === 'jadwal' ? 'jadwal' : ctx.arg[0] === 'review' ? 'review' : 'today';
    ctx.judul = { today: 'Today', jadwal: 'My Schedule', review: 'Weekly Review' }[tab];
    var set = planSetelan(), utamaKerja = (set.kapasitas['2'] || {}).utama;
    var h = '<div class="judul-bag"><div><p class="meta" style="margin:0">' + esc(tglPanjang(hariIni())) + '. Jendela jadwal ' + esc(set.jendela.join('–')) + (utamaKerja ? ', jam kerja utama ' + esc(utamaKerja.join('–')) : '') + '.</p>' + (tab === 'today' ? '<h2 style="font-size:26px;font-weight:600;margin:4px 0 0">' + salam() + ', ' + esc(Sesi.me.nama) + '</h2>' : '') + '</div>' +
      '<div class="isi-kanan"><button class="btn" data-tempel-jadwal>' + ikon('inbox', 'k') + ' Tempel jadwal</button><button class="btn utama" data-agenda-baru>' + ikon('plus', 'k') + ' Agenda</button></div></div>';
    h += tabPlanHTML(tab);
    if (tab === 'jadwal') return h + jadwalHTML(ctx, set);
    if (tab === 'review') return h + '<div data-review><div class="kartu"><div class="kosong">Menghitung ringkasan minggu…</div></div></div>';
    return h + todayHTML(ctx, set);
  },
  pasang: function (ctx) {
    var el = ctx.el;
    pasangKe(el); pasangStatusTugas(el);
    el.querySelector('[data-agenda-baru]').onclick = function () { formAgenda({}); };
    el.querySelector('[data-tempel-jadwal]').onclick = function () { (HST.inbox = HST.inbox || {}).mode = 'jadwal'; location.hash = '#/inbox'; };
    el.querySelectorAll('[data-ag]').forEach(function (b) { b.onclick = function () { var a = (ctx._blok || {})[b.getAttribute('data-ag')]; if (a) bukaBlok(a); }; });
    el.querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () { location.hash = b.getAttribute('data-h'); }; });
    el.querySelectorAll('[data-ckp]').forEach(function (b) { b.onclick = function () { editEnt('checkpoints', { projectId: b.getAttribute('data-ckp') }, { judul: 'Checkpoint baru', tetap: { projectId: b.getAttribute('data-ckp') } }); }; });
    el.querySelectorAll('[data-proyek-baru]').forEach(function (b) { b.onclick = function () { editEnt('projects', { jenis: 'riset' }); }; });
    if (ctx.arg[0] === 'jadwal') pasangJadwal(ctx);
    if (ctx.arg[0] === 'review') pasangReview(ctx);
  }
};
function barisBlokHTML(a) {
  var st = { Completed: 's-selesai', 'In Progress': 's-berjalan', Rescheduled: 's-menunggu', Dibatalkan: 's-arsip' }[a.status] || 'garis';
  return '<div class="baris klik" data-ag="' + esc(a.agendaId) + '"><span class="pil garis" style="min-width:96px;justify-content:center">' + esc(a.mulai + '–' + a.selesai) + '</span><div class="teks"><b>' + esc(a.judul) + '</b><small>' + esc((a.kategori || 'Lainnya') + ' · ' + a.jenis + ' · ' + a.asal) + '</small></div><span class="pil ' + st + '">' + esc(a.status) + '</span></div>';
}
function todayHTML(ctx, set) {
  var kini = hariIni(), pr = Sesi.principal(), hasil = jalankanMesin(hariMinggu(0)), blok = blokRentang(kini, kini).filter(function (a) { return a.status !== 'Dibatalkan'; });
  ctx._blok = {}; blok.forEach(function (a) { ctx._blok[a.agendaId] = a; });
  var bebanKini = CC.pl.beban(CC.pl.konteks(planData(), Sesi.me.personId, kini, set, kiniMenit()), CC.pl.senin(kini), hasil.kandidat, []);
  var proyekAktif = urutkan(Store.all('projects').filter(function (p) { return !CC.u.bool(p.arsip); }), function (p) { return Store.status(p).tAkhir || ''; }, true);
  var tBuka = Store.all('tasks').filter(function (t) { return t.status !== 'Selesai' && (pr || tugasKu(t)); }).length, perhatian = perluPerhatian();
  var h = '<div class="g-today"><div class="kol">';
  h += '<div class="g4">' + [['Agenda hari ini', blok.length, 'today', 'p1', '#/today/jadwal'], ['Tugas terbuka', tBuka, 'cek', 'p2', pr ? '#/proyek' : '#/tim'], ['Beban minggu ini', bebanKini.L === null ? '[.........]' : String(bebanKini.L).replace('.', ',') + '%', 'grafik', 'p3', '#/today/jadwal'], ['Inbox baru', Store.all('inbox').filter(function (x) { return x.status === 'baru'; }).length, 'inbox', 'p4', '#/inbox']].map(function (k) {
    return '<a class="kartu klik rapat stat" href="' + k[4] + '" style="text-decoration:none;color:inherit"><div><div class="lbl">' + k[0] + '</div><div class="angka">' + k[1] + '</div></div><span class="petak ' + k[3] + '">' + ikon(k[2]) + '</span></a>';
  }).join('') + '</div>';
  /* agenda hari ini */
  h += '<div class="kartu"><div class="judul-bag"><h2>Agenda hari ini</h2><a class="isi-kanan tautan-kecil" href="#/today/jadwal">Lihat 7 hari</a></div>' + (blok.length ? '<div class="daftar">' + blok.map(barisBlokHTML).join('') + '</div>' : '<div class="kosong">' + ikon('today') + '<div>Belum ada agenda hari ini. Susun usulan di My Schedule atau tempel jadwal lewat Inbox.</div></div>') + '</div>';
  /* prioritas tugas (Persamaan eqSkor) */
  var kand = hasil.kandidat;
  h += '<div class="kartu"><div class="judul-bag"><h2>Prioritas tugas Anda</h2><span class="isi-kanan meta">skor S = ' + ['U', 'P', 'K', 'B', 'A'].map(function (k) { return String(set.bobot[k]).replace('.', ',') + k; }).join(' + ') + '</span></div>' +
    (kand.length ? '<div class="daftar">' + kand.slice(0, 6).map(function (k) {
      return '<div class="baris klik" data-h="#/proyek/' + k.projectId + '/tugas"><span class="pil garis" title="Skor prioritas: U ' + k.U.toFixed(2) + ', P ' + k.P + ', K ' + k.K + ', B ' + k.B.toFixed(2) + ', A ' + k.A.toFixed(2) + '">' + k.S.toFixed(2).replace('.', ',') + '</span><div class="teks"><b>' + esc(k.nama) + '</b><small>' + esc(namaProyek(k.projectId)) + ' · sisa ' + durasiTeks(k.R) + (k.tenggat ? ' · tenggat ' + tgl(k.tenggat) : ' · tanpa tenggat') + '</small></div>' + '<span class="pil garis">' + (k.deep ? 'Deep' : 'Ringan') + '</span>' + '</div>';
    }).join('') + '</div>' : '<div class="kosong">Tidak ada tugas Anda (sebagai Owner) yang siap dijadwalkan.</div>') +
    (hasil.perluEstimasi.length ? '<p class="meta" style="margin:10px 0 0">' + hasil.perluEstimasi.length + ' tugas belum punya estimasi menit sehingga tidak diusulkan: ' + hasil.perluEstimasi.slice(0, 5).map(function (x) { return '<a href="#/proyek/' + x.projectId + '/tugas">' + esc(x.nama) + '</a>'; }).join(', ') + (hasil.perluEstimasi.length > 5 ? ', …' : '') + '.</p>' : '') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Perlu perhatian</h2><span class="isi-kanan meta">' + perhatian.length + ' butir</span></div>' +
    (perhatian.length ? '<div class="daftar">' + perhatian.slice(0, 6).map(function (x) { return '<a class="baris klik" href="' + x.h + '" style="text-decoration:none;color:inherit"><span class="petak kecil ' + x.p + '">' + ikon(x.i, 'k') + '</span><div class="teks"><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div>' + ikon('kanan', 'k') + '</a>'; }).join('') + '</div>' : '<div class="kosong">' + ikon('centang') + '<div>Tidak ada yang mendesak.</div></div>') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h2>Proyek berjalan</h2><a class="isi-kanan tautan-kecil" href="#/proyek">Lihat semua</a></div>' + (proyekAktif.length ? '<div class="daftar">' + proyekAktif.slice(0, 6).map(function (p) {
    var s = Store.status(p), ij = IKON_JENIS[p.jenis] || ['folder', 'p3'], nx = tugasBerikut(p.projectId);
    return '<a class="baris klik" href="#/proyek/' + p.projectId + '" style="text-decoration:none;color:inherit"><span class="petak ' + ij[1] + '">' + ikon(ij[0]) + '</span><div class="teks"><b>' + esc(p.nama) + '</b><small>' + (nx ? 'Berikutnya: ' + esc(nx.nama) : 'Belum ada tugas terbuka') + '</small></div>' + pil(s.status) + Grafik.cincin(persenSelesai(p.projectId), 46) + '</a>';
  }).join('') + '</div>' : '<div class="kosong">' + ikon('folder') + '<div>Belum ada proyek.</div>' + (pr ? '<button class="btn utama" data-proyek-baru>' + ikon('plus', 'k') + ' Proyek baru</button>' : '') + '</div>') + '</div>';
  h += '</div><div class="kol kanan">';
  /* peringatan tenggat (Persamaan eqRisiko) */
  if (hasil.risiko.length) h += '<div class="kartu" style="border-color:#F5C2BD"><h3 style="color:var(--bahaya)">Peringatan tenggat</h3>' + hasil.risiko.map(function (r) { return '<p class="meta" style="margin:8px 0 0">"' + esc(r.nama) + '": ' + (r.tenggat < kini ? 'sudah lewat tenggat ' + tgl(r.tenggat) + '. Tetapkan tenggat baru atau selesaikan secepatnya.' : 'beban ' + durasiTeks(r.beban) + ' sampai ' + tgl(r.tenggat) + ', kapasitas tersisa ' + durasiTeks(r.kapasitas) + '. Pertimbangkan menegosiasi tenggat atau menunda tugas lain.') + '</p>'; }).join('') + '</div>';
  h += '<div class="kartu"><div class="judul-bag"><h3>Beban minggu ini</h3></div>' + bebanHTML(bebanKini, set) + '</div>';
  var ckp = urutkan(Store.all('checkpoints'), function (c) { return (c.tanggal || '') + (c.dibuat || ''); }, true)[0], pCkp = ckp && Store.get('projects', ckp.projectId);
  h += '<div class="kartu-gelap"><div class="hiasan"><i></i><i></i><i></i></div><p class="meta" style="margin:0 0 6px">Lanjutkan dari checkpoint</p>' +
    (ckp ? '<h3>' + esc(pCkp ? pCkp.nama : ckp.projectId) + '</h3><p class="meta">' + tgl(ckp.tanggal) + '</p><div style="margin:14px 0;font-size:14px;line-height:1.55"><b>Posisi:</b> ' + nilai(ckp.posisi) + '<br><b>Lanjutkan:</b> ' + nilai(ckp.lanjutkan) + '</div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn utama" href="#/proyek/' + ckp.projectId + '/brief">Buka Re-entry Brief</a>' + (pr ? '<button class="btn" data-ckp="' + ckp.projectId + '">Checkpoint baru</button>' : '') + '</div>'
      : '<h3>Belum ada checkpoint</h3><p class="meta">Simpan checkpoint saat berhenti bekerja agar mudah kembali.</p>') + '</div>';
  if (pr) {
    var ev = urutkan(Store.all('events').filter(function (e) { var d = sisaHari(e.tanggal); return d !== null && d >= 0 && d <= 14 && (e.status === 'Terdaftar' || e.status === 'Menunggu keputusan'); }), function (e) { return e.tanggal; });
    h += '<div class="kartu"><div class="judul-bag"><h3>Kegiatan 14 hari ke depan</h3><a class="isi-kanan tautan-kecil" href="#/kegiatan">Development & Events</a></div>' + (ev.length ? '<div class="daftar">' + ev.map(function (e) { return '<a class="baris klik" href="#/kegiatan/' + e.eventId + '" style="text-decoration:none;color:inherit">' + ikon('bendera', 'k') + '<div class="teks"><b>' + esc(e.judul) + '</b><small>' + esc(tglPendek(e.tanggal)) + (e.mulai ? ' · ' + esc(e.mulai) : '') + '</small></div>' + pil(e.status) + '</a>'; }).join('') + '</div>' : '<p class="meta">Tidak ada.</p>') + '</div>';
  }
  var daftarT = pr ? Store.all('tasks').filter(function (t) { var o = Store.get('people', t.assigneeId); return o && o.peran !== 'principal' && t.status !== 'Selesai'; }) : Store.all('tasks').filter(function (t) { return tugasKu(t) && t.status !== 'Selesai'; });
  h += '<div class="kartu"><div class="judul-bag"><h3>' + (pr ? 'Tugas asisten' : 'Tugas saya') + '</h3><a class="isi-kanan tautan-kecil" href="#/tim">Team Workspace</a></div>' + (daftarT.length ? '<div class="daftar">' + urutkan(daftarT, function (t) { return t.tenggat || '9999'; }).slice(0, 6).map(function (t) {
    return '<div class="baris"><span class="avatar" style="width:34px;height:34px;font-size:12px">' + esc(inisial(namaOrang(t.assigneeId))) + '</span><div class="teks"><b>' + esc(t.nama) + '</b><small>' + esc(namaOrang(t.assigneeId)) + ' · ' + esc(namaProyek(t.projectId)) + '</small></div>' + pilihStatusHTML(t) + '</div>';
  }).join('') + '</div>' : '<div class="kosong">Tidak ada tugas terbuka.</div>') + '</div>';
  if (pr) h += '<a class="kartu klik" href="#/ai" style="text-decoration:none;color:inherit;display:block"><div class="judul-bag"><h3>Saran tindakan</h3>' + ikon('kanan', 'k') + '</div><p class="meta" style="margin:6px 0 0">Saran berbasis aturan: checkpoint usang, paper yang belum tertaut, item Inbox. Bukan AI.</p></a>';
  h += '</div></div>';
  return h;
}

/* ------------------------------------------------ My Schedule: grid 7 hari */
function jadwalHTML(ctx, set) {
  var hst = ctx.hst, off = Math.max(-4, Math.min(4, hst.minggu || 0)); hst.minggu = off;
  var hari = hariMinggu(off), kini = hariIni(), j0 = CC.pl.menit(set.jendela[0]), j1 = CC.pl.menit(set.jendela[1]), PX = 0.8, tinggi = (j1 - j0) * PX;
  var us = hst.usulan && hst.usulan.minggu === off ? hst.usulan.hasil : null, blok = blokRentang(hari[0], hari[6]);
  ctx._blok = {}; blok.forEach(function (a) { ctx._blok[a.agendaId] = a; });
  var terjadwal = blok.filter(CC.pl.aktif).reduce(function (s, a) { return s + CC.pl.durasi(a); }, 0), kap = hari.reduce(function (s, t) { return s + CC.pl.kapasitasKotor(t, set); }, 0);
  var h = '';
  if (Sesi.principal()) {   // naik dari v1.9.0: kegiatan Terdaftar yang belum punya blok agenda
    var batas = CC.pl.tambahHari(CC.pl.senin(kini), 34), adaBlok = {}; Store.all('agenda').forEach(function (a) { if (a.sumberJenis === 'events' && CC.pl.aktif(a)) adaBlok[a.sumberId] = 1; });
    var tanpa = Store.all('events').filter(function (e) { return e.status === 'Terdaftar' && !adaBlok[e.eventId] && e.tanggal >= kini && e.tanggal <= batas && CC.normJam(e.mulai) && CC.normJam(e.selesai); });
    if (tanpa.length) h += '<div class="catatan" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:220px">' + tanpa.length + ' kegiatan berstatus Terdaftar belum punya blok agenda (' + esc(tanpa.slice(0, 3).map(function (e) { return e.judul; }).join(', ')) + (tanpa.length > 3 ? ', …' : '') + ').</span><button class="btn kecil utama" data-sinkron-keg>Masukkan ke agenda</button></div>';
  }
  h += '<div class="judul-bag"><div class="segmen"><button data-mg="-1" aria-label="Minggu sebelumnya"' + (off <= -4 ? ' disabled' : '') + '>‹</button><button class="on" data-mg="0">' + esc(tglPendek(hari[0]) + ' – ' + tglPendek(hari[6])) + '</button><button data-mg="1" aria-label="Minggu berikutnya"' + (off >= 4 ? ' disabled' : '') + '>›</button></div>' +
    '<div class="isi-kanan"><button class="btn" data-rutin>' + ikon('segar', 'k') + ' Kegiatan berulang</button>' + (us && us.usulan.length ? '<button class="btn" data-tolak-usul>Tolak ' + us.usulan.length + ' usulan</button><button class="btn utama" data-terima-usul>Terima ' + us.usulan.length + ' usulan</button>' : hari[6] >= kini ? '<button class="btn utama" data-susun>' + ikon('petir', 'k') + ' Susun usulan agenda</button>' : '') + '</div></div>';
  h += '<div class="judul-bag" style="margin-top:8px"><div class="legenda">' + CC.KATEGORI_AGENDA.slice(0, 7).map(function (k) { return '<span class="blok-leg ' + KELAS_KAT[k] + '">' + esc(k) + '</span>'; }).join('') + '</div><span class="meta" style="margin-left:auto">Arsir = zona ringan · garis putus = usulan · terjadwal ' + durasiTeks(terjadwal) + ' dari kapasitas ' + durasiTeks(kap) + '</span></div>';
  h += '<div class="agenda-wrap"><div class="agenda"><div class="kepala"></div>' + hari.map(function (t) { var w = CC.pl.hariKe(t), k = set.kapasitas[String(w)] || {}, d = new Date(t + 'T00:00:00'); return '<div class="kepala' + (t === kini ? ' kini' : '') + (w === 6 || w === 0 ? ' akhir' : '') + '"' + (k.catatan ? ' title="' + esc(k.catatan) + '"' : '') + '>' + NAMA_HARI_P[w] + '<small>' + d.getDate() + ' ' + BULAN[d.getMonth()] + '</small></div>'; }).join('');
  h += '<div class="sumbu-jam" style="height:' + tinggi + 'px">'; for (var j = Math.ceil(j0 / 60); j * 60 < j1; j++) h += '<span style="top:' + ((j * 60 - j0) * PX) + 'px">' + ('0' + j).slice(-2) + '.00</span>'; h += '</div>';
  hari.forEach(function (t) {
    var z = CC.pl.zona(t, set); h += '<div class="kolom" style="height:' + tinggi + 'px">';
    z.ringan.forEach(function (r) { h += '<div class="zona-ringan" style="top:' + ((r[0] - j0) * PX) + 'px;height:' + ((r[1] - r[0]) * PX) + 'px"></div>'; });
    for (var j = Math.ceil(j0 / 60) + 1; j * 60 < j1; j++) h += '<div class="garis-jam" style="top:' + ((j * 60 - j0) * PX) + 'px"></div>';
    var isi = blok.filter(function (a) { return a.tanggal === t && a.status !== 'Dibatalkan'; }).concat(us ? us.usulan.filter(function (u) { return u.tanggal === t; }).map(function (u, i) { return Object.assign({ _u: 1 }, u); }) : []);
    isi.forEach(function (a) {
      var m0 = CC.pl.menit(a.mulai), m1 = CC.pl.menit(a.selesai); if (isNaN(m0) || isNaN(m1)) return;
      var y = (Math.max(m0, j0) - j0) * PX, hh = Math.max(18, (Math.min(m1, j1) - Math.max(m0, j0)) * PX - 3);
      h += '<div class="blok ' + (KELAS_KAT[a.kategori] || 'k-pers') + ' st-' + String(a.status).replace(' ', '') + (a._u ? ' usulan' : '') + (a.jenis === 'Optional' ? ' opsional' : '') + '"' + (a._u ? '' : ' data-ag="' + esc(a.agendaId) + '" tabindex="0" role="button"') + ' style="top:' + y + 'px;height:' + hh + 'px" title="' + esc(a.mulai + '–' + a.selesai + ' ' + a.judul + (a._u ? ' (usulan ' + a.jenis + ')' : '')) + '">' + esc(a.judul) + (hh > 34 ? '<small>' + esc(a.mulai + '–' + a.selesai) + '</small>' : '') + '</div>';
    });
    h += '</div>';
  });
  h += '</div></div>';
  if (us) {
    h += '<div class="g2" style="margin-top:16px"><div class="kartu"><h3>Usulan ' + us.usulan.length + ' blok</h3><p class="meta" style="margin:6px 0 0">Belum tersimpan. Usulan hanya mengisi celah di antara agenda Fixed; jam kosong tidak dipaksa terisi. Terima untuk menyimpan semuanya, atau tolak untuk membuang.</p>' +
      (us.catatan.length ? '<ul class="meta" style="padding-left:18px;margin:8px 0 0">' + us.catatan.slice(0, 12).map(function (c) { return '<li><b>' + esc(c.judul) + '</b>: ' + esc(c.alasan) + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
      '<div class="kartu"><h3>Beban minggu ini bila usulan diterima</h3>' + bebanHTML(us.beban, set) + '</div></div>';
  }
  var cat = Object.keys(set.kapasitas).filter(function (w) { return set.kapasitas[w] && set.kapasitas[w].catatan; }).map(function (w) { return NAMA_HARI_P[w] + ': ' + set.kapasitas[w].catatan; });
  h += '<p class="meta" style="margin-top:10px">Profil kapasitas (nilai awal untuk dicoba): ' + (cat.length ? esc(cat.join('; ')) + '. ' : '') + 'Zona ringan dibatasi ' + set.batasRingan + ' menit per hari kerja dan ' + set.batasSabtu + ' menit pada hari tanpa zona utama. Ubah di Pengaturan.' + (off === 4 || off === -4 ? ' Jadwal yang ditampilkan dibatasi empat minggu ke depan dan ke belakang.' : '') + '</p>';
  return h;
}
function pasangJadwal(ctx) {
  var el = ctx.el, hst = ctx.hst, x;
  el.querySelectorAll('[data-mg]').forEach(function (b) { b.onclick = function () { var v = +b.getAttribute('data-mg'); hst.minggu = v === 0 ? 0 : (hst.minggu || 0) + v; Router.tampilkan(true); }; });
  el.querySelectorAll('.blok[data-ag]').forEach(function (b) { b.onkeydown = function (e) { if (e.key === 'Enter') b.click(); }; });
  if ((x = el.querySelector('[data-rutin]'))) x.onclick = daftarRutin;
  if ((x = el.querySelector('[data-sinkron-keg]'))) x.onclick = function () { var b = this; b.classList.add('sibuk'); T('agenda.sinkronKegiatan', {}).then(function (h) { toast(h.jumlah + ' blok kegiatan dimasukkan ke agenda ✓'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); };
  if ((x = el.querySelector('[data-susun]'))) x.onclick = function () {
    var hasil = jalankanMesin(hariMinggu(hst.minggu || 0));
    hst.usulan = { minggu: hst.minggu || 0, hasil: hasil };
    toast(hasil.usulan.length ? hasil.usulan.length + ' blok usulan disusun. Periksa, lalu terima atau tolak.' : 'Tidak ada kandidat atau celah yang cocok minggu ini.', !hasil.usulan.length);
    Router.tampilkan(true);
  };
  if ((x = el.querySelector('[data-tolak-usul]'))) x.onclick = function () { hst.usulan = null; Router.tampilkan(true); };
  if ((x = el.querySelector('[data-terima-usul]'))) x.onclick = function () {
    var b = x, blok = hst.usulan.hasil.usulan.map(function (u) { return { tanggal: u.tanggal, mulai: u.mulai, selesai: u.selesai, judul: u.judul, kategori: u.kategori, jenis: u.jenis, sumberJenis: u.sumberJenis, sumberId: u.sumberId, sumberLangkah: u.sumberLangkah }; });
    b.classList.add('sibuk');
    T('agenda.terapkan', { blok: blok }).then(function (h) { hst.usulan = null; toast((h.jumlah || blok.length) + ' blok usulan disimpan ✓'); }, function (e) { b.classList.remove('sibuk'); hst.usulan = null; toast(e.message + ' Susun ulang usulan.', true); Router.tampilkan(true); });
  };
}

/* ------------------------------------------------ Weekly Review (Persamaan realisasi dan porsi) */
function pasangReview(ctx) {
  var el = ctx.el, hst = ctx.hst, off = Math.max(-4, Math.min(0, hst.mingguReview || 0)), sn = hariMinggu(off)[0], wadah = el.querySelector('[data-review]');
  API.panggil('review.mingguan', { mingguMulai: sn }, { diam: true }).then(function (r) {
    if (ctx.basi()) return;
    var k = r.ringkas, set = planSetelan(), pr = Sesi.principal(), jw = (r.simpanan && CC.u.arr(r.simpanan.jawaban)) || [];
    var stat = [['Rasio realisasi', k.realisasi === null ? '[.........]' : String(k.realisasi).replace('.', ',') + '%', durasiTeks(k.menitSelesai) + ' Completed dari ' + durasiTeks(k.menitRencana) + ' terencana'], ['Tugas selesai', k.tugasSelesai, 'Owner = Anda'], ['Blok tertunda', k.blokTertunda, 'Rescheduled atau Dibatalkan'], ['Tugas lewat tenggat', k.tugasLewat, 'tenggat di minggu ini']];
    if (pr) stat.push(['Konsep naik status', k.konsepNaik, 'Knowledge Hub']); stat.push(['Paper diproses', k.paperDiproses, 'status baca naik']);
    var porsi = Object.keys(k.porsi).sort(function (a, b) { return k.porsi[b] - k.porsi[a]; });
    var h = '<div class="judul-bag"><div class="segmen"><button data-mr="-1" aria-label="Minggu sebelumnya"' + (off <= -4 ? ' disabled' : '') + '>‹</button><button class="on">' + esc(tglPendek(k.mingguMulai) + ' – ' + tglPendek(k.mingguAkhir)) + '</button><button data-mr="1" aria-label="Minggu berikutnya"' + (off >= 0 ? ' disabled' : '') + '>›</button></div><span class="meta isi-kanan">' + (r.simpanan ? 'Refleksi tersimpan ' + esc(String(r.simpanan.diperbarui || r.simpanan.dibuat || '').slice(0, 10)) : 'Refleksi minggu ini belum diisi') + '</span></div>' +
      '<div class="g3" style="margin-top:12px">' + stat.map(function (s) { return '<div class="kartu rapat stat"><div><div class="lbl">' + esc(s[0]) + '</div><div class="angka">' + s[1] + '</div><div class="meta">' + esc(s[2]) + '</div></div></div>'; }).join('') + '</div>' +
      '<div class="g2" style="margin-top:16px"><div class="kartu"><h3>Porsi waktu terealisasi per kategori</h3><p class="meta" style="margin:4px 0 8px">Porsi = menit Completed kategori ÷ total menit Completed. Target porsi riset ρ: ' + (set.porsiRiset === '' ? '[.........] belum ditetapkan' : set.porsiRiset + '%') + (k.porsiRiset === null ? '' : '; realisasi riset ' + String(k.porsiRiset).replace('.', ',') + '%') + '.</p>' +
      (porsi.length ? '<div class="daftar">' + porsi.map(function (c) { var p = k.porsi[c] / k.menitSelesai * 100; return '<div class="baris"><span class="blok-leg ' + (KELAS_KAT[c] || 'k-pers') + '" style="min-width:96px">' + esc(c) + '</span><div class="teks"><div class="batang-h"><i style="width:' + p.toFixed(1) + '%"></i></div></div><span class="meta" style="min-width:110px;text-align:right">' + Math.round(p) + '% · ' + durasiTeks(k.porsi[c]) + '</span></div>'; }).join('') + '</div>' : '<p class="meta">Belum ada blok Completed minggu ini.</p>') + '</div>' +
      '<div class="kartu"><h3>Proyek tanpa kemajuan minggu ini</h3><p class="meta" style="margin:4px 0 8px">Tidak ada tugas selesai, journal, atau checkpoint pada minggu ini.</p>' + (k.proyekDiam.length ? '<div class="daftar">' + k.proyekDiam.map(function (p) { return '<a class="baris klik" href="#/proyek/' + p.projectId + '" style="text-decoration:none;color:inherit">' + ikon('awas', 'k') + '<div class="teks"><b>' + esc(p.nama) + '</b></div></a>'; }).join('') + '</div>' : '<p class="meta">Semua proyek aktif bergerak.</p>') + '</div></div>' +
      '<div class="kartu" style="margin-top:16px"><h3>Refleksi</h3><form class="form" data-f-refleksi style="margin-top:10px">' + r.pertanyaan.map(function (q, i) { return '<div class="fld penuh"><label for="rf' + i + '">' + esc(q) + '</label><textarea id="rf' + i + '" data-rf="' + i + '" rows="2">' + esc(jw[i] || '') + '</textarea></div>'; }).join('') + '</form><button class="btn utama" data-simpan-refleksi style="margin-top:10px">Simpan refleksi</button></div>';
    wadah.innerHTML = h;
    wadah.querySelectorAll('[data-mr]').forEach(function (b) { b.onclick = function () { hst.mingguReview = off + Number(b.getAttribute('data-mr')); Router.tampilkan(true); }; });
    var bt = wadah.querySelector('[data-simpan-refleksi]');
    bt.onclick = function () {
      var jawab = []; wadah.querySelectorAll('[data-rf]').forEach(function (t) { jawab[+t.getAttribute('data-rf')] = t.value; });
      bt.classList.add('sibuk');
      T('review.simpan', { mingguMulai: k.mingguMulai, jawaban: jawab, ringkasan: k }).then(function () { toast('Refleksi tersimpan ✓'); }, function (e) { bt.classList.remove('sibuk'); toast(e.message, true); });
    };
  }).catch(function (e) { if (!ctx.basi()) wadah.innerHTML = '<div class="catatan peringatan">' + esc(e.message) + '</div>'; });
}

/* ------------------------------------------------ Inbox: input jadwal cepat (aturan tetap, bukan AI) */
var CONTOH_JADWAL = 'Rabu\n12.00-13.00 rapat koordinasi IA dengan prodi\n16.30-17.30 bimbingan skripsi\n18.00 webinar transportasi berkelanjutan\nKamis\njam 9.00-12 rapat ami dengan dpmpi\nsetiap Jumat 15.00-16.00 olahraga\nlusa 16.00-16.30 telepon mitra soal PKS\nbaca ulang draf PKS';
function tempelJadwalHTML(hst) {
  var set = planSetelan(), rows = hst.pratinjau, pr = Sesi.principal();
  var h = '<div class="dua-kolom"><div class="kol"><div class="kartu"><div class="judul-bag"><h2>Tempel jadwal</h2><span class="meta">satu baris satu kegiatan; baris yang hanya berisi tanggal berlaku untuk baris di bawahnya</span></div>' +
    '<textarea class="tempel" data-teks-jadwal aria-label="Teks jadwal" placeholder="' + esc(CONTOH_JADWAL) + '">' + esc(hst.teks || '') + '</textarea>' +
    '<div class="judul-bag" style="margin-top:10px"><button class="btn" data-isi-contoh>Isi contoh</button><div class="isi-kanan"><button class="btn utama" data-baca-jadwal>' + ikon('cek', 'k') + ' Baca jadwal</button></div></div></div>';
  if (rows) {
    var nB = rows.filter(function (r) { return r.bentrok; }).length, nC = rows.filter(function (r) { return r.catatan.length; }).length;
    h += '<div class="kartu"><div class="judul-bag"><h2>Hasil pembacaan</h2><span class="meta">' + rows.length + ' baris · ' + nB + ' bentrok · ' + nC + ' perlu cek</span></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Simpan</th><th>Tanggal</th><th>Mulai</th><th>Selesai</th><th>Kegiatan</th><th>Kategori</th><th>Catatan</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        var berulang = r.berulang !== null && r.berulang !== undefined && r.berulang !== '';
        return '<tr' + (r.bentrok ? ' class="bentrok"' : '') + '><td><input type="checkbox" data-ikut="' + i + '"' + (r.ikut ? ' checked' : '') + ' aria-label="Simpan baris ' + r.baris + '"></td>' +
          '<td>' + (berulang ? '<b>Tiap ' + NAMA_HARI_P[r.berulang] + '</b>' : '<input class="mini" type="date" data-f="tanggal" data-i="' + i + '" value="' + esc(r.tanggal || '') + '">') + '</td>' +
          '<td>' + (r.tanpaJam ? '–' : '<input class="mini" data-f="mulai" data-i="' + i + '" value="' + esc(r.mulai) + '" style="width:70px">') + '</td><td>' + (r.tanpaJam ? '–' : '<input class="mini" data-f="selesai" data-i="' + i + '" value="' + esc(r.selesai) + '" style="width:70px">') + '</td>' +
          '<td><input class="mini" data-f="judul" data-i="' + i + '" value="' + esc(r.judul) + '" style="min-width:180px"></td>' +
          '<td><select class="mini" data-f="kategori" data-i="' + i + '">' + CC.KATEGORI_AGENDA.map(function (k) { return '<option' + (k === r.kategori ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></td>' +
          '<td>' + (r.bentrok ? '<span class="pil s-kritis">' + esc(r.bentrok) + '</span> ' : '') + r.catatan.map(function (c) { return '<span class="pil s-menunggu">' + esc(c) + '</span>'; }).join(' ') +
          (r.tanpaJam ? ' <span class="pil garis">masuk Inbox</span>' : berulang ? ' <span class="pil garis">kegiatan berulang</span>' : '') +
          (pr && r.kegiatan && !r.tanpaJam && !berulang ? '<div style="margin-top:6px"><label class="meta" for="dt' + i + '">Kegiatan pengembangan. Sudah terdaftar?</label> <select class="mini" id="dt' + i + '" data-terdaftar="' + i + '" style="width:auto"><option value="">Belum: simpan sebagai Menunggu keputusan</option><option value="1"' + (r.terdaftar ? ' selected' : '') + '>Sudah terdaftar: masukkan ke agenda</option></select></div>' : '') +
          (!r.bentrok && !r.catatan.length && !r.tanpaJam && !berulang && !(pr && r.kegiatan) ? '<span class="meta">ok</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="judul-bag" style="margin-top:12px"><span class="meta">Belum ada yang tersimpan. Baris bentrok tidak dicentang; centang bila memang ingin tetap disimpan.</span><div class="isi-kanan"><button class="btn" data-batal-pra>Batal</button><button class="btn utama" data-simpan-pra>Simpan ' + rows.filter(function (r) { return r.ikut; }).length + ' baris</button></div></div></div>';
  }
  h += '</div><div class="kol"><div class="kartu"><h3>Aturan pembacaan</h3><ul class="meta" style="padding-left:18px;margin:8px 0 0;line-height:1.7"><li>Tanggal: Senin sampai Minggu, 9/12, 9 Des, hari ini, besok, lusa</li><li>Jam: 09.00-12.00, 9-12, jam 9.00-12, 19.00</li><li>Jam 1 sampai 5 tanpa keterangan dibaca siang atau sore dan ditandai untuk dicek</li><li>Jam tunggal memakai durasi bawaan ' + set.durasiBawaan + ' menit (nilai awal untuk dicoba)</li><li>"setiap Senin …" menjadi kegiatan berulang</li><li>Baris tanpa jam tetap masuk Inbox</li><li>Kategori ditebak dari kata kunci dan dapat diganti</li><li>Maksimal ' + set.maksBaris + ' baris per tempel</li></ul>' +
    (pr ? '<p class="meta" style="margin:10px 0 0">Baris seperti webinar, seminar, atau workshop dicatat juga di Development & Events. Hanya yang Anda tandai "Sudah terdaftar" yang masuk agenda; sisanya menunggu keputusan.</p>' : '') + '</div></div></div>';
  return h;
}
function pasangTempelJadwal(el, hst) {
  var ta = el.querySelector('[data-teks-jadwal]'); if (!ta) return;
  ta.oninput = function () { hst.teks = ta.value; };
  el.querySelector('[data-isi-contoh]').onclick = function () { ta.value = hst.teks = CONTOH_JADWAL; };
  el.querySelector('[data-baca-jadwal]').onclick = function () {
    var b = this; hst.teks = ta.value; if (!ta.value.trim()) { ta.focus(); return; }
    b.classList.add('sibuk');
    API.panggil('agenda.bacaTeks', { teks: ta.value, acuan: hariIni() }).then(function (r) {
      b.classList.remove('sibuk');
      if (!r.baris.length) { toast('Tidak ada baris yang terbaca.', true); return; }
      hst.pratinjau = r.baris.map(function (x) { return Object.assign(x, { ikut: !x.bentrok, terdaftar: false }); }); Router.tampilkan(true);
    }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
  var rows = hst.pratinjau; if (!rows) return;
  var tombol = el.querySelector('[data-simpan-pra]');
  el.querySelectorAll('[data-ikut]').forEach(function (c) { c.onchange = function () { rows[+c.getAttribute('data-ikut')].ikut = c.checked; tombol.textContent = 'Simpan ' + rows.filter(function (r) { return r.ikut; }).length + ' baris'; }; });
  el.querySelectorAll('[data-f]').forEach(function (f) { f.addEventListener('change', function () { rows[+f.getAttribute('data-i')][f.getAttribute('data-f')] = f.value; }); });
  el.querySelectorAll('[data-terdaftar]').forEach(function (s) { s.onchange = function () { rows[+s.getAttribute('data-terdaftar')].terdaftar = s.value === '1'; }; });
  el.querySelector('[data-batal-pra]').onclick = function () { hst.pratinjau = null; Router.tampilkan(true); };
  tombol.onclick = function () {
    var pilih = rows.filter(function (r) { return r.ikut; }).map(function (r) { return Object.assign({}, r, { konfirmasiBentrok: !!r.bentrok }); });
    if (!pilih.length) { toast('Centang minimal satu baris.', true); return; }
    tombol.classList.add('sibuk');
    T('agenda.simpanBanyak', { baris: pilih }).then(function (h) {
      var n = h.ringkas || {}; hst.pratinjau = null; hst.teks = '';
      toast(n.agenda + ' agenda, ' + n.rutin + ' kegiatan berulang, ' + n.inbox + ' item Inbox tersimpan' + (n.kegiatan ? '; ' + n.kegiatan + ' dicatat di Development & Events' + (n.menunggu ? ' (' + n.menunggu + ' menunggu keputusan)' : '') : '') + ' ✓');
    }, function (e) { tombol.classList.remove('sibuk'); toast(e.message, true); });
  };
}

/* ------------------------------------------------ Pengaturan: kapasitas dan aturan agenda (per orang) */
function kartuKapasitasHTML() {
  var s = planSetelan(), urut = [1, 2, 3, 4, 5, 6, 0];
  return '<div class="kartu" data-k-kapasitas><div class="judul-bag"><h2>Kapasitas dan aturan agenda</h2></div><p class="meta" style="margin-top:0">Berlaku untuk jadwal Anda sendiri. Semua angka adalah nilai awal untuk dicoba dan dapat dikalibrasi setelah beberapa minggu pemakaian. Kosongkan jam zona utama untuk hari santai.</p>' +
    '<div class="tblwrap"><table class="tbl"><thead><tr><th>Hari</th><th>Zona utama mulai</th><th>Zona utama selesai</th><th>Catatan</th></tr></thead><tbody>' + urut.map(function (w) {
      var k = s.kapasitas[String(w)] || {}, u = k.utama || ['', ''];
      return '<tr><td><b>' + NAMA_HARI_P[w] + '</b></td><td><input class="mini" data-kap="' + w + '" data-i="0" value="' + esc(u[0] || '') + '" placeholder="kosong" style="width:80px"></td><td><input class="mini" data-kap="' + w + '" data-i="1" value="' + esc(u[1] || '') + '" placeholder="kosong" style="width:80px"></td><td><input class="mini" data-kap-cat="' + w + '" value="' + esc(k.catatan || '') + '" style="min-width:200px"></td></tr>';
    }).join('') + '</tbody></table></div>' +
    formHTML([{ k: 'jendela0', l: 'Jendela jadwal mulai', ph: '06.00' }, { k: 'jendela1', l: 'Jendela jadwal selesai', ph: '20.00' },
      { k: 'batasRingan', l: 'Batas zona ringan hari kerja (menit)', tipe: 'number' }, { k: 'batasSabtu', l: 'Batas hari tanpa zona utama (menit)', tipe: 'number' },
      { k: 'durasiBawaan', l: 'Durasi bawaan jam tunggal (menit)', tipe: 'number' }, { k: 'blokMaks', l: 'Panjang blok maksimum (menit)', tipe: 'number' },
      { k: 'beta', l: 'Cadangan waktu β (%)', tipe: 'number', bantu: 'Dipotong dari kapasitas untuk gangguan tak terduga.' }, { k: 'porsiRiset', l: 'Target porsi riset ρ (%)', tipe: 'number', bantu: 'Kosong = belum ditetapkan.' },
      { k: 'ambangA', l: 'Ambang beban Wajar mulai (%)', tipe: 'number' }, { k: 'ambangB', l: 'Ambang beban Padat mulai (%)', tipe: 'number' },
      { k: 'maksBaris', l: 'Maksimal baris per tempel jadwal', tipe: 'number' },
      { k: 'bobotU', l: 'Bobot U (urgensi)', tipe: 'number' }, { k: 'bobotP', l: 'Bobot P (prioritas)', tipe: 'number' }, { k: 'bobotK', l: 'Bobot K (kondisi proyek)', tipe: 'number' }, { k: 'bobotB', l: 'Bobot B (tugas yang menunggu)', tipe: 'number' }, { k: 'bobotA', l: 'Bobot A (umur tugas)', tipe: 'number', bantu: 'Jumlah lima bobot harus 1,00.' }],
      { jendela0: s.jendela[0], jendela1: s.jendela[1], batasRingan: s.batasRingan, batasSabtu: s.batasSabtu, durasiBawaan: s.durasiBawaan, blokMaks: s.blokMaks, beta: s.beta, porsiRiset: s.porsiRiset, ambangA: s.ambangBeban[0], ambangB: s.ambangBeban[1], maksBaris: s.maksBaris, bobotU: s.bobot.U, bobotP: s.bobot.P, bobotK: s.bobot.K, bobotB: s.bobot.B, bobotA: s.bobot.A }).replace('<form', '<form data-f-kapasitas') +
    '<button class="btn utama" data-simpan-kapasitas style="margin-top:10px">Simpan kapasitas</button></div>';
}
function pasangKapasitas(el) {
  var k = el.querySelector('[data-k-kapasitas]'); if (!k) return;
  var b = k.querySelector('[data-simpan-kapasitas]');
  b.onclick = function () {
    var f = k.querySelector('[data-f-kapasitas]'), v = function (n) { return f.querySelector('[name=' + n + ']').value.trim(); }, kap = {}, s = planSetelan();
    [0, 1, 2, 3, 4, 5, 6].forEach(function (w) {
      var a = k.querySelector('[data-kap="' + w + '"][data-i="0"]').value.trim(), z = k.querySelector('[data-kap="' + w + '"][data-i="1"]').value.trim(), c = k.querySelector('[data-kap-cat="' + w + '"]').value.trim();
      kap[String(w)] = { utama: a && z ? [a, z] : null }; if (c) kap[String(w)].catatan = c;
    });
    var o = { kapasitas: kap, jendela: [v('jendela0'), v('jendela1')], batasRingan: Number(v('batasRingan')), batasSabtu: Number(v('batasSabtu')), durasiBawaan: Number(v('durasiBawaan')), blokMaks: Number(v('blokMaks')), beta: Number(v('beta')),
      porsiRiset: v('porsiRiset') === '' ? '' : Number(v('porsiRiset')), ambangBeban: [Number(v('ambangA')), Number(v('ambangB'))], maksBaris: Number(v('maksBaris')),
      bobot: { U: Number(v('bobotU')), P: Number(v('bobotP')), K: Number(v('bobotK')), B: Number(v('bobotB')), A: Number(v('bobotA')) }, kataKunci: s.kataKunci };
    b.classList.add('sibuk');
    T('kapasitas.simpan', { setelan: o }).then(function () { b.classList.remove('sibuk'); toast('Kapasitas tersimpan ✓'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
}

/* ------------------------------------------------ External AI Workflow (PRD 2.3 Bab 12) */
function aiWorkflowHTML(hst) {
  var pil0 = hst.aiLingkup || 'projectId';
  var opsiLingkup = { projectId: opsiProyek(false), offeringId: Store.all('offerings').map(function (o) { var c = Store.get('courses', o.courseId); return { v: o.offeringId, l: (c ? c.nama : o.courseId) + ' ' + (o.kelas || '') + ' · ' + (o.semester || '') }; }),
    topicId: Store.all('topics').filter(function (t) { return !CC.u.bool(t.arsip); }).map(function (t) { return { v: t.topicId, l: (t.kode ? t.kode + ' · ' : '') + t.nama }; }), domainId: Store.all('domains').filter(function (d) { return !CC.u.bool(d.arsip); }).map(function (d) { return { v: d.domainId, l: d.nama }; }) };
  var KOL_LINGKUP = { projectId: ['projects', 'milestones', 'tasks'], offeringId: ['offerings', 'courses', 'rps_plan', 'meeting_actual'], topicId: ['topics', 'papers', 'relations', 'syntheses', 'research_ideas'], domainId: ['domains', 'concepts'] };
  hst._kolLingkup = KOL_LINGKUP;
  var h = '<div class="kartu"><div class="judul-bag"><h2>External AI Workflow</h2></div><p class="meta" style="margin-top:0">KELINDAN tidak memanggil layanan AI dan tidak menyimpan kunci API. Alurnya empat langkah: (1) salin prompt, (2) jalankan sendiri di AI eksternal pilihan Anda bersama berkas sumbernya, (3) simpan jawaban JSON-nya, (4) buka Import Center dengan templat yang sama, klik Periksa, centang baris yang benar, lalu Simpan. Nilai yang tidak diketahui harus ditulis kosong; jangan menerima angka, tanggal, atau rujukan yang tidak ada di sumber.</p>' +
    '<div class="tblwrap"><table class="tbl"><thead><tr><th>Kebutuhan</th><th>Masukan ke AI eksternal</th><th>Templat Import Center</th><th></th></tr></thead><tbody>' +
    CC.KEBUTUHAN_AI.filter(function (k) { return !k.revisi; }).map(function (k) {
      var tp = CC.TEMPLAT[k.templat];
      return '<tr><td><b>' + esc(k.l) + '</b>' + (k.isian === 'offeringId' ? '<div style="margin-top:6px"><select class="mini" data-ai-isian="' + k.id + '" aria-label="Pilih kelas untuk RPS"><option value="">(pilih kelas)</option>' + opsiLingkup.offeringId.map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join('') + '</select></div>' : '') + '</td><td>' + esc(k.masukan) + '</td><td>' + esc(tp.label) + '<br><small class="meta">' + esc(tp.koleksi.join(', ')) + '</small></td>' +
        '<td style="white-space:nowrap"><button class="btn kecil" data-ai-prompt="' + k.id + '">' + ikon('doc', 'k') + ' Salin prompt</button> <button class="btn kecil" data-ai-impor="' + k.templat + '">Import Center</button></td></tr>';
    }).join('') + '</tbody></table></div></div>';
  h += '<div class="kartu" style="margin-top:16px"><div class="judul-bag"><h2>Revisi data yang sudah ada</h2></div><p class="meta" style="margin-top:0">Ekspor satu lingkup, minta AI eksternal merevisi isinya dengan ID tetap, lalu impor kembali dengan mode Update. Baris yang tidak berubah akan berstatus Sama dan dilewati. Paket ekspor tidak memuat data pribadi mahasiswa maupun kunci jawaban.</p>' +
    '<div class="form"><div class="fld"><label for="aiLingkup">Lingkup</label><select id="aiLingkup" data-ai-lingkup>' + [['projectId', 'Satu proyek'], ['offeringId', 'Satu kelas (Teaching Ops)'], ['topicId', 'Satu topik Research Library'], ['domainId', 'Satu bidang Knowledge Hub']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === pil0 ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
    '<div class="fld"><label for="aiItem">Pilih</label><select id="aiItem" data-ai-item>' + (opsiLingkup[pil0].length ? opsiLingkup[pil0].map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join('') : '<option value="">(belum ada data)</option>') + '</select><small class="bantu">Koleksi: ' + esc(KOL_LINGKUP[pil0].join(', ')) + '</small></div>' +
    '<div class="fld penuh"><label for="aiTugas">Yang perlu direvisi</label><textarea id="aiTugas" data-ai-tugas rows="2" placeholder="mis. Pecah tugas besar menjadi langkah dan isi estimasi menit hanya bila tertulis di proposal">' + esc(hst.aiTugas || '') + '</textarea></div></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" data-ai-ekspor>' + ikon('unduh', 'k') + ' Unduh paket ekspor (JSON)</button><button class="btn" data-ai-prompt="revisi">' + ikon('doc', 'k') + ' Salin prompt revisi</button><button class="btn utama" data-ai-impor="umum" data-mode="Update">Import Center (mode Update)</button></div></div>';
  return h;
}
function pasangAiWorkflow(el, hst) {
  if (!el.querySelector('[data-ai-lingkup]')) return;
  var q = function (s) { return el.querySelector(s); };
  q('[data-ai-lingkup]').onchange = function () { hst.aiLingkup = this.value; Router.tampilkan(true); };
  q('[data-ai-tugas]').oninput = function () { hst.aiTugas = this.value; };
  el.querySelectorAll('[data-ai-prompt]').forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-ai-prompt'), k = CC.KEBUTUHAN_AI.filter(function (x) { return x.id === id; })[0]; if (!k) return;
      if (k.revisi) return salin(CC.promptRevisi(q('[data-ai-tugas]').value));
      var isian = {}; if (k.isian) { var s = q('[data-ai-isian="' + id + '"]'); if (s && s.value) isian[k.isian] = s.value; else toast('Pilih kelas dulu agar ID kelas terisi di prompt; bila tidak, isi ID-nya sendiri.', true); }
      salin(CC.promptTemplat(k.templat, isian));
    };
  });
  el.querySelectorAll('[data-ai-impor]').forEach(function (b) { b.onclick = function () { ImporCenter.siapkan(b.getAttribute('data-ai-impor'), b.getAttribute('data-mode') || ''); (HST.laporan = HST.laporan || {}).bag = 'pengaturan'; location.hash = '#/laporan/pengaturan'; }; });
  q('[data-ai-ekspor]').onclick = function () {
    var b = this, ling = q('[data-ai-lingkup]').value, id = q('[data-ai-item]').value; if (!id) { toast('Pilih data yang akan diekspor.', true); return; }
    var p = { koleksi: hst._kolLingkup[ling], templat: 'umum', modul: { projectId: 'projects', offeringId: 'teaching', topicId: 'library', domainId: 'knowledge' }[ling] }; p[ling] = id;
    b.classList.add('sibuk');
    API.panggil('ekspor.paket', p).then(function (pk) { b.classList.remove('sibuk'); Ekspor.unduh('kelindan_revisi_' + id + '_' + hariIni() + '.json', JSON.stringify(pk, null, 1), 'application/json'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
  };
}
