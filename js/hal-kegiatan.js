/* ============================================================================
 * KELINDAN · Development & Events v1.9.0 (PRD 2.3 Bab 10). Hanya principal.
 * Inbox hanya pintu masuk. Alur: Menunggu keputusan → Terdaftar → Diikuti → Diarsipkan (Learning Archive).
 * Ditolak dan Dibatalkan tetap tersimpan sebagai riwayat keputusan, tidak masuk arsip.
 * Blok agenda di My Schedule dibuat pada tahap Today & Planner (v1.10.0).
 * ==========================================================================*/
var TAB_KEG = [
  { v: 'upcoming', l: 'Upcoming', st: ['Menunggu keputusan'], ket: 'Informasi kegiatan yang sedang dipertimbangkan.' },
  { v: 'registered', l: 'Registered', st: ['Terdaftar'], ket: 'Sudah mendaftar dan akan diikuti.' },
  { v: 'attended', l: 'Attended', st: ['Diikuti'], ket: 'Sudah diikuti. Lengkapi dokumentasi dan Learning Notes, lalu arsipkan.' },
  { v: 'arsip', l: 'Learning Archive', st: ['Diarsipkan'], ket: 'Kegiatan yang dokumentasi dan hasil belajarnya sudah disimpan.' },
  { v: 'tidak', l: 'Tidak diikuti', st: ['Ditolak', 'Dibatalkan'], ket: 'Undangan yang ditolak atau kegiatan yang dibatalkan, tersimpan sebagai riwayat keputusan.' },
  { v: 'track', l: 'Development Track', st: [], ket: 'Rekap tema dan kompetensi dari kegiatan yang sudah diikuti.' }
];
var LABEL_CATATAN = { pokok: 'Pokok pembahasan', halBaru: 'Hal baru yang dipelajari', referensi: 'Referensi paper yang direkomendasikan', ide: 'Ide penelitian yang muncul', tindakLanjut: 'Tindak lanjut' };
var AKSI_STATUS = {
  'Menunggu keputusan': [{ ke: 'Terdaftar', l: 'Sudah mendaftar', utama: true }, { ke: 'Ditolak', l: 'Tidak ikut' }],
  'Terdaftar': [{ ke: 'Diikuti', l: 'Tandai sudah diikuti', utama: true }, { ke: 'Dibatalkan', l: 'Batalkan' }, { ke: 'Menunggu keputusan', l: 'Kembali ke Upcoming' }],
  'Diikuti': [{ ke: 'Diarsipkan', l: 'Arsipkan ke Learning Archive', utama: true }, { ke: 'Terdaftar', l: 'Kembali ke Registered' }],
  'Diarsipkan': [{ ke: 'Diikuti', l: 'Buka kembali' }],
  'Ditolak': [{ ke: 'Menunggu keputusan', l: 'Pertimbangkan lagi' }],
  'Dibatalkan': [{ ke: 'Menunggu keputusan', l: 'Pertimbangkan lagi' }]
};
function pilKegiatan(s) { return pil({ 'Menunggu keputusan': 'menunggu', Terdaftar: 'berjalan', Diikuti: 'aktif', Diarsipkan: 'selesai', Ditolak: 'arsip', Dibatalkan: 'arsip' }[s] || 'belum', s); }
function selisihHariKe(iso) { if (!iso) return null; var a = new Date(hariIni() + 'T00:00:00'), b = new Date(String(iso).slice(0, 10) + 'T00:00:00'); return Math.round((b - a) / 864e5); }
function adaCatatanBelajar(e) { var c = CC.u.obj(e.catatanBelajar) || {}; return CC.CATATAN_BELAJAR.some(function (k) { return String(c[k] || '').trim(); }); }
function tautanKegiatan(id, jenis) { return Store.all('relations').filter(function (r) { return r.dariJenis === 'events' && r.dariId === id && (!jenis || r.keJenis === jenis); }); }

Halaman.kegiatan = {
  judul: 'Development & Events',
  render: function (ctx) {
    if (ctx.arg[0]) { var e = Store.get('events', ctx.arg[0]); if (e) { ctx._e = e; return halKegiatan(ctx, e); } return '<div class="kartu"><div class="kosong">Kegiatan tidak ditemukan. <a href="#/kegiatan">Kembali</a></div></div>'; }
    var ev = urutkan(Store.all('events'), function (e) { return e.tanggal || ''; }), thn = hariIni().slice(0, 4), tab = ctx.hst.tab || 'upcoming';
    var ikut = ev.filter(function (e) { return e.status === 'Diikuti' || e.status === 'Diarsipkan'; });
    var kpi = [['Upcoming events', ev.filter(function (e) { return (e.status === 'Menunggu keputusan' || e.status === 'Terdaftar') && selisihHariKe(e.tanggal) >= 0; }).length, 'kalender', 'p3'],
      ['Diikuti tahun ini', ikut.filter(function (e) { return String(e.tanggal).slice(0, 4) === thn; }).length, 'centang', 'p1'],
      ['Sertifikat', ev.reduce(function (s, e) { return s + CC.u.arr(e.dokumen).filter(function (d) { return d.slot === 'Sertifikat'; }).length; }, 0), 'topi', 'p2'],
      ['Arsip materi', ikut.reduce(function (s, e) { return s + CC.u.arr(e.dokumen).length; }, 0), 'arsip', 'p4']];
    var h = '<div class="judul-bag"><p class="meta" style="margin:0;flex:1;min-width:220px">Rekam jejak kegiatan akademik dan pengembangan profesional, dari undangan sampai hasil belajarnya.</p><div class="isi-kanan"><button class="btn" data-keg-json>' + ikon('doc', 'k') + ' Impor JSON</button><button class="btn utama" data-keg-baru>' + ikon('plus', 'k') + ' Kegiatan</button></div></div>';
    h += '<div class="g4" style="margin:14px 0 6px">' + kpi.map(function (k) { return '<div class="kartu rapat stat"><div><div class="lbl">' + k[0] + '</div><div class="angka">' + k[1] + '</div></div><span class="petak ' + k[3] + '">' + ikon(k[2] === 'kalender' ? 'today' : k[2]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="tab gulir-x" role="tablist">' + TAB_KEG.map(function (t) { var n = t.st.length ? ev.filter(function (e) { return t.st.indexOf(e.status) > -1; }).length : null; return '<button role="tab" data-ktab="' + t.v + '"' + (t.v === tab ? ' class="on" aria-selected="true"' : '') + '>' + esc(t.l + (n === null ? '' : ' (' + n + ')')) + '</button>'; }).join('') + '</div>';
    var tb = TAB_KEG.filter(function (t) { return t.v === tab; })[0] || TAB_KEG[0];
    h += '<p class="meta" style="margin:0 0 12px">' + esc(tb.ket) + '</p>';
    if (tb.v !== 'track') {
      var x = ev.filter(function (e) { return tb.st.indexOf(e.status) > -1; }); if (tb.v === 'arsip' || tb.v === 'attended' || tb.v === 'tidak') x.reverse();
      h += x.length ? '<div class="grid-kartu">' + x.map(kartuKegiatan).join('') + '</div>' : '<div class="kartu"><div class="kosong">' + ikon('topi') + '<div>Belum ada kegiatan di bagian ini.</div></div></div>';
    } else {
      var komp = {}; ikut.forEach(function (e) { CC.u.arr(e.kompetensi).forEach(function (k) { var kk = String(k).trim(); if (!kk) return; var o = komp[kk] = komp[kk] || { n: 0, arsip: 0, ev: [] }; o.n++; if (e.status === 'Diarsipkan') o.arsip++; o.ev.push(e); }); });
      var ks = Object.keys(komp).sort(function (a, b) { return komp[b].n - komp[a].n || a.localeCompare(b); });
      var perJenis = {}; ikut.forEach(function (e) { perJenis[e.jenis] = (perJenis[e.jenis] || 0) + 1; });
      h += ikut.length ? '<div class="g2"><div class="kartu"><div class="judul-bag"><h2>Per jenis kegiatan</h2></div>' + Grafik.batang(Object.keys(perJenis).map(function (j) { return { l: j.length > 10 ? j.slice(0, 9) + '…' : j, v: perJenis[j], tip: j + ': ' + perJenis[j] }; }), { label: 'Kegiatan yang diikuti per jenis' }) + '</div><div class="kartu"><div class="judul-bag"><h2>Tema dan kompetensi</h2></div>' + (ks.length ? tabelHTML([{ l: 'Kompetensi', h: function (k) { return '<b>' + esc(k) + '</b>'; } }, { l: 'Diikuti', h: function (k) { return komp[k].n; }, pendek: true }, { l: 'Terarsip', h: function (k) { return komp[k].arsip; }, pendek: true }, { l: 'Kegiatan', h: function (k) { return '<span style="white-space:normal">' + komp[k].ev.map(function (e) { return '<a href="#/kegiatan/' + e.eventId + '">' + esc(e.judul) + '</a>'; }).join(' · ') + '</span>'; } }], ks, { per: 50 }) : '<p class="meta">Isi tema dan kompetensi pada kegiatan yang diikuti agar rekap ini terbentuk.</p>') + '</div></div>' : '<div class="kartu"><div class="kosong">Belum ada kegiatan yang diikuti.</div></div>';
    }
    return h;
  },
  pasang: function (ctx) {
    var el = ctx.el;
    if (ctx._e) return pasangKegiatan(ctx);
    el.querySelectorAll('[data-ktab]').forEach(function (b) { b.onclick = function () { ctx.hst.tab = b.getAttribute('data-ktab'); Router.tampilkan(true); }; });
    el.querySelectorAll('[data-ev]').forEach(function (k) { var f = function () { location.hash = '#/kegiatan/' + k.getAttribute('data-ev'); }; k.onclick = f; k.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
    el.querySelector('[data-keg-baru]').onclick = function () { kegiatanCepat({}); };
    el.querySelector('[data-keg-json]').onclick = imporKegiatanJson;
  }
};
function kartuKegiatan(e) {
  var d = selisihHariKe(e.tanggal), nd = CC.u.arr(e.dokumen).length;
  return '<div class="kartu klik" data-ev="' + e.eventId + '" tabindex="0" role="button"><div class="baris-atas"><h3>' + esc(e.judul) + '</h3></div><div style="margin-top:6px">' + pilKegiatan(e.status) + (e.alasanStatus ? ' <span class="meta">' + esc(e.alasanStatus) + '</span>' : '') + '</div>' +
    '<div class="meta" style="margin-top:6px">' + (e.tanggal ? tgl(e.tanggal) : CC.KOSONG) + (e.mulai ? ' · ' + esc(e.mulai) + (e.selesai ? '–' + esc(e.selesai) : '') : '') + ' · ' + esc(e.jenis || 'Lainnya') + (['Menunggu keputusan', 'Terdaftar'].indexOf(e.status) > -1 && d !== null && d >= 0 ? ' · ' + (d === 0 ? 'hari ini' : d + ' hari lagi') : '') + '</div>' +
    '<div class="meta">' + nilai(e.penyelenggara) + (e.deadlineDaftar && e.status === 'Menunggu keputusan' ? ' · batas daftar ' + tgl(e.deadlineDaftar) : '') + '</div>' +
    '<div class="chip-daftar" style="margin-top:10px">' + CC.u.arr(e.kompetensi).slice(0, 4).map(function (k) { return '<span class="pil garis">' + esc(k) + '</span>'; }).join('') + (nd ? '<span class="pil garis">' + nd + ' dokumen</span>' : '') + (adaCatatanBelajar(e) ? '<span class="pil garis">Learning Notes</span>' : '') + '</div></div>';
}

/* ------------------------------------------------ halaman dokumentasi satu kegiatan */
function halKegiatan(ctx, e) {
  var cb = CC.u.obj(e.catatanBelajar) || {}, dok = CC.u.arr(e.dokumen);
  var nama = function (r) { var x = Store.get(r.keJenis, r.keId); return !x ? r.keId : r.keJenis === 'concepts' ? x.namaBaku : r.keJenis === 'papers' ? x.title : x.nama; };
  var href = function (r) { return r.keJenis === 'concepts' ? '#/pengetahuan/' + r.keId : r.keJenis === 'papers' ? '#/pustaka/' + r.keId : '#/proyek/' + r.keId; };
  var info = [['Jenis', esc(e.jenis || 'Lainnya')], ['Penyelenggara', nilai(e.penyelenggara)], ['Tanggal', (e.tanggal ? tgl(e.tanggal) : CC.KOSONG) + (e.mulai ? ' · ' + esc(e.mulai) + (e.selesai ? '–' + esc(e.selesai) : '') : ' · jam ' + CC.KOSONG)], ['Lokasi', nilai(e.lokasi) + (e.tautan ? ' · <a href="' + esc(e.tautan) + '" target="_blank" rel="noopener">tautan</a>' : '')], ['Batas pendaftaran', e.deadlineDaftar ? tgl(e.deadlineDaftar) : '–'], ['Tema', esc(e.tema || '–')], ['Kompetensi', CC.u.arr(e.kompetensi).map(function (k) { return '<span class="pil garis">' + esc(k) + '</span>'; }).join(' ') || '–'], ['Sumber informasi', esc(e.sumber || '–') + (e.sumberInbox ? ' · <a href="#/inbox">Inbox</a>' : '')]];
  var urut = ['Menunggu keputusan', 'Terdaftar', 'Diikuti', 'Diarsipkan'], ix = urut.indexOf(e.status);
  var h = '<div class="remah"><a href="#/kegiatan">Development & Events</a><span>/</span><span>' + esc(e.jenis || 'Kegiatan') + '</span></div>' +
    '<div class="judul-bag"><h2 style="font-size:22px;overflow-wrap:anywhere">' + esc(e.judul) + '</h2>' + pilKegiatan(e.status) + '<div class="isi-kanan"><button class="btn" data-keg-ubah>' + ikon('ubah', 'k') + ' Ubah informasi</button></div></div>';
  h += '<div class="g-today"><div class="kol">' +
    '<div class="kartu"><div class="judul-bag"><h2>Informasi kegiatan</h2></div><dl class="isian" style="grid-template-columns:150px minmax(0,1fr)">' + info.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Dokumentasi</h2><small class="meta">Berkas di Google Drive; KELINDAN menyimpan tautannya. Berkas lama tidak ditimpa.</small></div><div class="daftar">' + CC.SLOT_DOKUMEN.map(function (s) {
      var ds = dok.filter(function (d) { return d.slot === s; });
      return '<div class="baris" style="align-items:flex-start"><div class="teks"><b>' + esc(s) + '</b><small style="white-space:normal">' + (ds.length ? ds.map(function (d) { return (d.tautan ? '<a href="' + esc(d.tautan) + '" target="_blank" rel="noopener">' + esc(d.nama) + '</a>' : esc(d.nama)) + (d.versi > 1 ? ' (versi ' + d.versi + ')' : ''); }).join(' · ') : 'belum ada') + '</small></div><button class="btn kecil" data-dok="' + esc(s) + '">' + ikon('plus', 'k') + ' Tambah</button></div>';
    }).join('') + '</div></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Learning Notes</h2><small class="meta" data-cb-status>Tersimpan otomatis saat kolom ditinggalkan.</small></div><div class="form">' + CC.CATATAN_BELAJAR.map(function (k) { return '<div class="fld penuh"><label for="cb_' + k + '">' + LABEL_CATATAN[k] + '</label><textarea id="cb_' + k + '" data-cb="' + k + '" rows="2">' + esc(cb[k] || '') + '</textarea></div>'; }).join('') + '</div></div>' +
    '</div><div class="kol kanan">' +
    '<div class="kartu"><div class="judul-bag"><h2>Status</h2></div><div class="tangga">' + urut.map(function (s, i) { return '<button disabled class="' + (s === e.status ? 'on' : ix > i ? 'lewat' : '') + '">' + s + '</button>'; }).join('') + '</div>' +
    (e.status === 'Ditolak' || e.status === 'Dibatalkan' ? '<p class="meta" style="margin:8px 0 0"><b>' + esc(e.status) + '</b>' + (e.alasanStatus ? ': ' + esc(e.alasanStatus) : '') + '. Tidak masuk Learning Archive.</p>' : '') +
    '<div class="chip-daftar" style="margin-top:12px">' + (AKSI_STATUS[e.status] || []).map(function (a) { return '<button class="btn' + (a.utama ? ' utama' : '') + '" data-st="' + esc(a.ke) + '">' + esc(a.l) + '</button>'; }).join('') + '</div>' +
    '<p class="meta" style="margin-top:10px">My Schedule: blok agenda untuk kegiatan Terdaftar dibuat pada tahap Today & Planner (versi berikutnya).</p></div>' +
    '<div class="kartu"><div class="judul-bag"><h2>Keterkaitan</h2></div><div class="daftar">' + [['concepts', 'hub', 'Knowledge Hub'], ['papers', 'library', 'Research Library'], ['projects', 'folder', 'Projects']].map(function (j) {
      var rs = tautanKegiatan(e.eventId, j[0]);
      return '<div class="baris" style="align-items:flex-start">' + ikon(j[1], 'k') + '<div class="teks"><b>' + j[2] + '</b><small style="white-space:normal">' + (rs.length ? rs.map(function (r) { return '<a href="' + href(r) + '">' + esc(String(nama(r)).slice(0, 70)) + '</a> <button class="tbl-btn" data-lepas="' + r.keJenis + '|' + r.keId + '" title="Lepas tautan" aria-label="Lepas tautan">' + ikon('x', 'k') + '</button>'; }).join(' · ') : 'belum tertaut') + '</small></div><button class="btn kecil" data-taut="' + j[0] + '">Tautkan</button></div>';
    }).join('') + '</div><div class="chip-daftar" style="margin-top:12px"><button class="btn kecil" data-keg-tugas>' + ikon('cek', 'k') + ' Buat tugas tindak lanjut</button><button class="btn kecil" data-keg-ide>' + ikon('lampu', 'k') + ' Simpan ide ke Library</button></div></div>' +
    '</div></div>';
  return h;
}
function pasangKegiatan(ctx) {
  var el = ctx.el, e = ctx._e, id = e.eventId, q = function (s) { return el.querySelector(s); };
  q('[data-keg-ubah]').onclick = function () { editKegiatan(e); };
  el.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () {
    var ke = b.getAttribute('data-st');
    if (ke === 'Ditolak' || ke === 'Dibatalkan') { formModal({ judul: ke === 'Ditolak' ? 'Tidak ikut kegiatan ini?' : 'Batalkan kegiatan ini?', atas: '<p class="meta" style="margin-top:0">Kegiatan tetap tersimpan di tab Tidak diikuti sebagai riwayat keputusan, tidak masuk Learning Archive.</p>', spes: [{ k: 'alasan', l: 'Alasan (opsional)', penuh: true }], labelSimpan: ke === 'Ditolak' ? 'Tidak ikut' : 'Batalkan kegiatan', simpan: function (d) { return T('kegiatan.status', { eventId: id, status: ke, alasan: d.alasan }); }, pesan: 'Status: ' + ke }); return; }
    var lanjut = function () { b.classList.add('sibuk'); T('kegiatan.status', { eventId: id, status: ke }).then(function () { toast('Status: ' + ke); }, function (er) { b.classList.remove('sibuk'); toast(er.message, true); }); };
    if (ke === 'Diarsipkan' && !CC.u.arr(e.dokumen).length && !adaCatatanBelajar(e)) Modal.konfirmasi('Arsipkan tanpa dokumentasi?', 'Belum ada dokumen maupun Learning Notes. Kegiatan tetap dapat diarsipkan dan dilengkapi nanti.', 'Arsipkan').then(function (ya) { if (ya) lanjut(); });
    else lanjut();
  }; });
  el.querySelectorAll('[data-cb]').forEach(function (t) { t.addEventListener('change', function () {
    var c = {}; c[t.getAttribute('data-cb')] = t.value; var st = q('[data-cb-status]');
    API.panggil('kegiatan.catatan', { eventId: id, catatan: c }).then(function (h) { Store.terapkan(h); if (st) st.textContent = 'Tersimpan ' + new Date().toTimeString().slice(0, 5) + '.'; }, function (er) { toast(er.message, true); });
  }); });
  el.querySelectorAll('[data-dok]').forEach(function (b) { b.onclick = function () { var slot = b.getAttribute('data-dok'); formModal({ judul: 'Tambah: ' + slot, spes: [{ k: 'nama', l: 'Nama berkas', wajib: true, penuh: true, bantu: 'Nama yang sama disimpan sebagai versi berikutnya; berkas lama tetap ada.' }, { k: 'tautan', l: 'Tautan Google Drive', penuh: true, ph: 'https://drive.google.com/…' }], simpan: function (d) { return T('kegiatan.dokumen', { eventId: id, slot: slot, nama: d.nama, tautan: d.tautan }); } }); }; });
  el.querySelectorAll('[data-lepas]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-lepas').split('|'); T('kegiatan.tautkan', { eventId: id, keJenis: x[0], keId: x[1], lepas: true }).then(function () { toast('Tautan dilepas'); }, function (er) { toast(er.message, true); }); }; });
  el.querySelectorAll('[data-taut]').forEach(function (b) { b.onclick = function () {
    var j = b.getAttribute('data-taut'), ada = {}; tautanKegiatan(id, j).forEach(function (r) { ada[r.keId] = 1; });
    var opsi = j === 'concepts' ? Store.all('concepts').map(function (c) { return { v: c.conceptId, l: c.namaBaku }; }) : j === 'papers' ? Store.all('papers').map(function (p) { return { v: p.paperId, l: String(p.title || p.paperId).slice(0, 90) + (p.year ? ' (' + p.year + ')' : '') }; }) : opsiProyek();
    opsi = opsi.filter(function (o) { return !ada[o.v]; });
    if (!opsi.length) { toast('Tidak ada data yang dapat ditautkan.', true); return; }
    formModal({ judul: 'Tautkan ke ' + { concepts: 'Knowledge Hub', papers: 'Research Library', projects: 'Projects' }[j], spes: [{ k: 'keId', l: 'Pilih', tipe: 'select', opsi: opsi, penuh: true }], labelSimpan: 'Tautkan', simpan: function (d) { return T('kegiatan.tautkan', { eventId: id, keJenis: j, keId: d.keId }); } });
  }; });
  q('[data-keg-tugas]').onclick = function () {
    var cb = CC.u.obj(e.catatanBelajar) || {}, op = opsiProyek(); if (!op.length) { toast('Belum ada proyek.', true); return; }
    formModal({ judul: 'Buat tugas dari kegiatan', spes: [{ k: 'projectId', l: 'Proyek', tipe: 'select', opsi: op, penuh: true }, { k: 'judul', l: 'Judul tugas', wajib: true, penuh: true }], row: { judul: String(cb.tindakLanjut || '').split('\n')[0].slice(0, 200) || 'Tindak lanjut ' + e.judul }, labelSimpan: 'Buat tugas',
      simpan: function (d) { return T('kegiatan.tindakLanjut', { eventId: id, projectId: d.projectId, judul: d.judul }); }, pesan: 'Tugas dibuat dan kegiatan tertaut ke proyek ✓' });
  };
  q('[data-keg-ide]').onclick = function () {
    var tp = Store.all('topics').filter(function (t) { return !CC.u.bool(t.arsip); }), cb = CC.u.obj(e.catatanBelajar) || {};
    if (!tp.length) { toast('Buat topik di Research Library lebih dulu.', true); return; }
    formModal({ judul: 'Simpan ide penelitian ke Library', spes: [{ k: 'topicId', l: 'Topik', tipe: 'select', opsi: tp.map(function (t) { return { v: t.topicId, l: t.kode + ' · ' + t.nama }; }), penuh: true }, { k: 'judul', l: 'Judul ide', wajib: true, penuh: true }, { k: 'isi', l: 'Uraian', tipe: 'textarea', baris: 4 }], row: { judul: String(cb.ide || '').split('\n')[0].slice(0, 200), isi: cb.ide || '' },
      simpan: function (d) { return T('ide.simpan', { row: { topicId: d.topicId, judul: d.judul, isi: d.isi, sumber: 'Kegiatan: ' + e.judul } }); }, pesan: 'Ide tersimpan di Synthesis & Ideas topik itu ✓' });
  };
}

/* ------------------------------------------------ input: formulir singkat, ubah lengkap, impor JSON */
function kegiatanCepat(awal, itemInbox) {
  formModal({ judul: itemInbox ? 'Jadikan kegiatan' : 'Kegiatan baru', spes: [{ k: 'judul', l: 'Nama kegiatan', wajib: true, penuh: true }, { k: 'tanggal', l: 'Tanggal', tipe: 'date', wajib: true }, { k: 'penyelenggara', l: 'Penyelenggara' }], row: awal,
    atas: itemInbox ? '<div class="catatan" style="margin-bottom:10px;white-space:pre-wrap">' + esc(itemInbox.isi) + '</div>' : '',
    bawah: '<p class="meta" style="margin-top:10px">Cukup tiga isian. Jenis ditebak dari nama; jam, lokasi, dan dokumen dapat dilengkapi belakangan. Kegiatan baru berstatus Menunggu keputusan.</p>',
    simpan: function (d) { return itemInbox ? T('kegiatan.dariInbox', { itemId: itemInbox.itemId, judul: d.judul, tanggal: d.tanggal, penyelenggara: d.penyelenggara }) : T('kegiatan.simpan', { row: d }); },
    pesan: 'Kegiatan tersimpan di Upcoming ✓', selesai: function (h) { if (h && h.eventId) location.hash = '#/kegiatan/' + h.eventId; } });
}
function editKegiatan(e) {
  var spes = [{ k: 'judul', l: 'Nama kegiatan', wajib: true, penuh: true }, { k: 'jenis', l: 'Jenis', tipe: 'select', opsi: CC.JENIS_KEGIATAN }, { k: 'tanggal', l: 'Tanggal', tipe: 'date', wajib: true }, { k: 'mulai', l: 'Mulai (hh.mm)', ph: '09.00' }, { k: 'selesai', l: 'Selesai (hh.mm)', ph: '11.30' }, { k: 'penyelenggara', l: 'Penyelenggara' }, { k: 'lokasi', l: 'Lokasi (Online, Offline, Hybrid, nama tempat)' },
    { k: 'tautan', l: 'Tautan pendaftaran atau ruang daring', penuh: true, ph: 'https://…' }, { k: 'deadlineDaftar', l: 'Batas pendaftaran', tipe: 'date' }, { k: 'tema', l: 'Tema' }, { k: 'kompetensi', l: 'Kompetensi (pisahkan dengan koma)', penuh: true }];
  formModal({ judul: 'Ubah informasi kegiatan', lebar: true, spes: spes, row: Object.assign({}, e, { kompetensi: CC.u.arr(e.kompetensi).join(', ') }), simpan: function (d) { d.eventId = e.eventId; return T('kegiatan.simpan', { row: d }); } });
}
var PROMPT_KEGIATAN = 'Ekstrak informasi kegiatan dari poster atau undangan terlampir. Jawab HANYA dengan JSON (tanpa penjelasan) berbentuk larik objek dengan kunci:\n' +
  'nama, jenis (' + CC.JENIS_KEGIATAN.join(' | ') + '), penyelenggara, tanggal (YYYY-MM-DD), waktu_mulai (HH.MM), waktu_selesai (HH.MM), lokasi (Online | Offline | Hybrid + nama tempat), tautan, deadline_pendaftaran (YYYY-MM-DD), tema, kompetensi (larik), dokumen_sumber.\n' +
  'Bila suatu informasi tidak ada di poster, isi dengan string kosong "". Jangan menebak tanggal, jam, nama penyelenggara, atau tautan.';
function imporKegiatanJson() {
  var hasil = null, isi = '<p class="meta" style="margin-top:0">Unggah poster atau undangan ke AI eksternal (misalnya ChatGPT) bersama prompt di bawah, lalu tempel JSON hasilnya di sini. KELINDAN memeriksa isinya dan tidak menyimpan apa pun sebelum Anda setuju. Maksimal 50 kegiatan per impor.</p>' +
    '<div class="judul-bag"><button class="btn kecil" data-salin-prompt>' + ikon('doc', 'k') + ' Salin prompt untuk AI</button></div>' +
    '<textarea data-json-keg aria-label="JSON kegiatan" placeholder="[ { &quot;nama&quot;: &quot;…&quot;, &quot;tanggal&quot;: &quot;2027-01-18&quot; } ]" style="width:100%;min-height:150px;font-family:Consolas,monospace;font-size:12.5px;border:1px solid var(--garis-2);border-radius:12px;padding:10px"></textarea><div data-pra-json></div>';
  var m = Modal.buka({ judul: 'Impor kegiatan dari JSON', lebar: true, isi: isi, kaki: '<button class="btn" data-tutup>Tutup</button><button class="btn" data-baca-json>Periksa JSON</button><button class="btn utama" data-simpan-json disabled>Simpan yang dicentang</button>' });
  var ta = m.el.querySelector('[data-json-keg]'), w = m.el.querySelector('[data-pra-json]'), tSimpan = m.el.querySelector('[data-simpan-json]');
  m.el.querySelector('[data-salin-prompt]').onclick = function () { salin(PROMPT_KEGIATAN); };
  m.el.querySelector('[data-baca-json]').onclick = function () {
    var data; try { data = JSON.parse(ta.value); } catch (x) { w.innerHTML = '<div class="catatan peringatan" style="margin-top:10px">JSON tidak valid: ' + esc(x.message) + '</div>'; tSimpan.disabled = true; return; }
    if (data && !Array.isArray(data)) data = Array.isArray(data.kegiatan) ? data.kegiatan : [data];
    if (data.length > 50) { w.innerHTML = '<div class="catatan peringatan" style="margin-top:10px">Berisi ' + data.length + ' kegiatan. Batas satu impor 50; pecah berkasnya.</div>'; tSimpan.disabled = true; return; }
    API.panggil('kegiatan.periksaJson', { baris: data }).then(function (r) {
      hasil = { data: data, baris: r.baris };
      w.innerHTML = '<div class="tblwrap" style="margin-top:10px;max-height:44vh;overflow:auto"><table class="tbl"><thead><tr><th></th><th>Nama</th><th>Jenis</th><th>Tanggal</th><th>Jam</th><th>Penyelenggara</th><th>Catatan</th></tr></thead><tbody>' + r.baris.map(function (x, i) {
        return '<tr><td><input type="checkbox" data-ji="' + i + '"' + (x.sah ? ' checked' : ' disabled') + ' aria-label="Simpan baris ' + (i + 1) + '"></td><td style="white-space:normal">' + nilai(x.row.judul) + '</td><td>' + esc(x.row.jenis) + '</td><td>' + esc(x.row.tanggal || '–') + '</td><td>' + esc(x.row.mulai ? x.row.mulai + (x.row.selesai ? '–' + x.row.selesai : '') : '–') + '</td><td style="white-space:normal">' + nilai(x.row.penyelenggara) + '</td><td>' + (x.catatan.length ? x.catatan.map(function (c) { return '<span class="pil ' + (/sudah ada|ganda|tidak valid|nama kosong/.test(c) ? 's-kritis' : 's-menunggu') + '">' + esc(c) + '</span>'; }).join(' ') : '<span class="meta">ok</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="meta" style="margin-top:8px">' + r.baris.length + ' kegiatan terbaca, ' + r.baris.filter(function (x) { return x.sah; }).length + ' dapat disimpan. Semua disimpan dengan status Menunggu keputusan.</p>';
      tSimpan.disabled = !r.baris.some(function (x) { return x.sah; });
    }, function (er) { w.innerHTML = '<div class="catatan peringatan" style="margin-top:10px">' + esc(er.message) + '</div>'; tSimpan.disabled = true; });
  };
  tSimpan.onclick = function () {
    if (!hasil) return; var pilih = hasil.data.filter(function (_, i) { var c = m.el.querySelector('[data-ji="' + i + '"]'); return c && c.checked; });
    if (!pilih.length) { toast('Tidak ada baris yang dicentang.', true); return; }
    tSimpan.classList.add('sibuk');
    T('kegiatan.imporJson', { baris: pilih }).then(function (h) { m.tutup(); toast(h.baru + ' kegiatan tersimpan di Upcoming' + (h.lewat.length ? ', ' + h.lewat.length + ' dilewati' : '') + ' ✓'); HST.kegiatan = Object.assign(HST.kegiatan || {}, { tab: 'upcoming' }); location.hash = '#/kegiatan'; }, function (er) { tSimpan.classList.remove('sibuk'); toast(er.message, true); });
  };
}
