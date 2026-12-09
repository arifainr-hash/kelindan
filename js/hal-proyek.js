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
  var hst = ctx.hst, seg = hst.seg || 'Aktif', jenis = hst.jenis || '', st = hst.st || '', tampil = hst.tampil || 'kartu', q = hst.q || '', pr = Sesi.principal();
  var semua = Store.all('projects'), sampah = Store.all('__sampah');
  var nSampah = kelompokSampah(sampah).length, nArsip = semua.filter(function (p) { return CC.u.bool(p.arsip); }).length;
  var h = bannerMigrasiProyek();
  h += '<div class="judul-bag">' + segmenHTML('seg', [{ v: 'Aktif', l: 'Aktif (' + (semua.length - nArsip) + ')' }, { v: 'Arsip', l: 'Arsip (' + nArsip + ')' }, { v: 'Sampah', l: 'Sampah (' + nSampah + ')' }], seg) +
    '<div class="isi-kanan">' + (seg !== 'Sampah' ? saringHTML('jenis', [{ v: '', l: 'Semua jenis' }].concat(CC.JENIS_PROYEK.map(function (j) { return { v: j, l: j.charAt(0).toUpperCase() + j.slice(1) }; })), jenis, 'Jenis') +
      (seg === 'Aktif' ? saringHTML('st', [{ v: '', l: 'Semua status' }].concat(CC.STATUS_KERJA.map(function (s) { return { v: 'k:' + s, l: 'Status kerja: ' + s }; })).concat(['Melambat', 'Menunggu', 'Dingin', 'Kritis'].map(function (s) { return { v: 'h:' + s, l: 'Kesehatan: ' + s }; })), st, 'Status') : '') +
      '<input class="saring" data-cari-lokal="q" value="' + esc(q) + '" placeholder="Saring nama…" aria-label="Saring proyek" style="width:150px">' +
      segmenHTML('tampil', [{ v: 'kartu', l: 'Kartu' }, { v: 'tabel', l: 'Tabel' }], tampil) : '') +
    (pr ? '<button class="btn utama" data-baru>' + ikon('plus', 'k') + ' Proyek baru</button>' : '') + '</div></div>';
  if (seg === 'Sampah') return h + sampahHTML(sampah);
  var daftar = semua.filter(function (p) {
    var ar = CC.u.bool(p.arsip); if (seg === 'Arsip' ? !ar : ar) return false;
    var sk = p.statusKerja || 'Aktif', s = Store.status(p).status;
    if (st && st.indexOf('k:') === 0 && sk !== st.slice(2)) return false;
    if (st && st.indexOf('h:') === 0 && s !== st.slice(2)) return false;
    return (!jenis || p.jenis === jenis) && cocokTeks(q, [p.nama, p.singkatan, p.projectId, p.mitra, namaOrang(p.pjId)]);
  });
  daftar = urutkan(daftar, function (p) { return ({ Aktif: 0, Ditahan: 1, Selesai: 2, Dibatalkan: 3 }[p.statusKerja || 'Aktif']) + '' + ({ Kritis: 0, Dingin: 1, Menunggu: 2, Melambat: 3, Aktif: 4 }[Store.status(p).status] || 5) + (p.nama || ''); });
  h += '<p class="meta" style="margin:-4px 0 12px">Klik kartu untuk membuka panel ringkas. Informasi inti proyek diubah principal; Asdos penanggung jawab atau kontributor mengelola tugas.' + (pr ? '' : ' Anda melihat proyek tempat Anda menjadi anggota atau mendapat tugas.') + '</p>';
  if (!daftar.length) return h + '<div class="kartu"><div class="kosong">' + ikon('folder') + '<div>Tidak ada proyek pada saringan ini.</div></div></div>';
  if (tampil === 'tabel') {
    var kol = [
      { l: 'Proyek', k: 'nama', h: function (p) { return '<b>' + esc(p.nama) + '</b><br><small class="meta">' + esc(p.singkatan || p.projectId) + '</small>'; } },
      { l: 'Jenis', k: 'jenis' }, { l: 'Status kerja', nilai: function (p) { return p.statusKerja || 'Aktif'; }, h: function (p) { return pilKerja(p); } },
      { l: 'Kesehatan', nilai: function (p) { return Store.status(p).status; }, h: function (p) { return pil(Store.status(p).status); } },
      { l: 'PJ', nilai: function (p) { return namaOrang(p.pjId); }, h: function (p) { return p.pjId ? esc(namaOrang(p.pjId)) : nilai(''); } },
      { l: 'Kemajuan', nilai: function (p) { return persenSelesai(p.projectId); }, h: function (p) { var x = persenSelesai(p.projectId); return '<div class="batang-kemajuan" style="width:90px"><i style="width:' + x + '%"></i></div> ' + x + '%'; } },
      { l: 'Tenggat', k: 'tenggat', h: function (p) { return p.tenggat ? labelTenggat(p.tenggat) : nilai(''); } }
    ];
    return h + '<div class="kartu">' + tabelHTML(kol, urutTabel(daftar, kol, hst, 'p'), { hal: hst.p_hal, urut: hst.p_urut, turun: hst.p_turun, klik: function (p) { return p.projectId; } }) + '</div>';
  }
  return h + '<div class="g3">' + daftar.map(kartuProyekHTML).join('') + '</div>';
}
function pilKerja(p) { var s = p.statusKerja || 'Aktif'; return '<span class="pil kerja-' + s.toLowerCase() + '">' + esc(s) + '</span>'; }
function kartuProyekHTML(p) {
  var s = Store.status(p), ij = IKON_JENIS[p.jenis] || ['folder', 'p3'], t = tugasProyek(p.projectId), sel = t.filter(function (x) { return x.status === 'Selesai'; }).length, x = persen(sel, t.length);
  var nA = anggotaTarget('proyek', p.projectId).length, sehat = (p.statusKerja || 'Aktif') === 'Aktif' && s.status !== 'Aktif' && s.status !== 'Arsip';
  return '<div class="kartu klik" data-laci="' + p.projectId + '" tabindex="0" role="button" aria-label="Buka ' + esc(p.nama) + '" style="display:grid;gap:10px">' +
    '<div class="baris"><span class="petak ' + ij[1] + '">' + ikon(ij[0]) + '</span><div class="teks"><b style="white-space:normal">' + esc(p.nama) + '</b><small>' + esc((p.singkatan ? p.singkatan + ' · ' : '') + p.jenis) + '</small></div></div>' +
    '<div class="baris" style="gap:6px;flex-wrap:wrap">' + (CC.u.bool(p.arsip) ? pil('Arsip') : pilKerja(p)) + (sehat ? pil(s.status) : '') + (p.prioritas ? '<span class="pil garis">Prioritas ' + esc(p.prioritas) + '</span>' : '') + '</div>' +
    '<small class="meta">PJ: ' + (p.pjId ? esc(namaOrang(p.pjId)) : CC.KOSONG) + ' · Tenggat: ' + (p.tenggat ? labelTenggat(p.tenggat) : CC.KOSONG) + '</small>' +
    '<div><div class="batang-kemajuan"><i style="width:' + x + '%"></i></div><small class="meta">' + sel + '/' + t.length + ' tugas selesai · ' + nA + ' anggota' + (s.tAkhir ? ' · aktivitas ' + tgl(s.tAkhir) : '') + '</small></div></div>';
}
function pasangDaftarProyek(ctx) {
  var el = ctx.el; pasangSegmen(el, ctx.hst); pasangSaring(el, ctx.hst); pasangTabel(el, ctx.hst, 'p');
  el.querySelectorAll('tr[data-id]').forEach(function (r) { r.onclick = function () { lacinProyek(r.getAttribute('data-id')); }; });
  el.querySelectorAll('[data-laci]').forEach(function (k) { var f = function () { lacinProyek(k.getAttribute('data-laci')); }; k.onclick = f; k.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
  var b = el.querySelector('[data-baru]'); if (b) b.onclick = proyekBaru;
  var m = el.querySelector('[data-migrasi-proyek]'); if (m) m.onclick = bukaMigrasiProyek;
  pasangSampah(el);
}
function proyekBaru() {
  formModal({ judul: 'Proyek baru', spes: [{ k: 'nama', l: 'Nama proyek', wajib: true, penuh: true }, { k: 'jenis', l: 'Jenis', tipe: 'select', opsi: CC.JENIS_PROYEK.map(function (j) { return { v: j, l: j.charAt(0).toUpperCase() + j.slice(1) }; }) }, { k: 'pjId', l: 'Penanggung jawab', tipe: 'select', opsi: opsiOrang(false), bawaan: (Sesi.me || {}).personId }],
    row: { jenis: 'riset' }, bawah: '<p class="meta" style="margin-top:10px">Isian lain dapat dilengkapi di panel proyek dan tersimpan otomatis.</p>', labelSimpan: 'Buat proyek',
    simpan: function (d) { return simpanEnt('projects', d); }, selesai: function (h) { var id = h && h.ubah && h.ubah.projects && h.ubah.projects[0].projectId; if (id) setTimeout(function () { lacinProyek(id); }, 50); } });
}

/* ---- panel samping (laci): tiga lapisan, simpan otomatis per isian */
function laci(o) {
  var t = document.createElement('div'); t.className = 'laci-tirai';
  var l = document.createElement('aside'); l.className = 'laci'; l.setAttribute('role', 'dialog'); l.setAttribute('aria-modal', 'true'); l.setAttribute('aria-label', o.judul);
  l.innerHTML = '<header><div style="flex:1;min-width:0"><h3>' + esc(o.judul) + '</h3>' + (o.subjudul || '') + '</div><button class="btn bulat" data-tutup aria-label="Tutup">' + ikon('x', 'k') + '</button></header><div class="badan">' + o.isi + '</div>' + (o.kaki ? '<footer>' + o.kaki + '</footer>' : '');
  var obj = { el: l, tutup: function () { t.remove(); l.remove(); document.removeEventListener('keydown', esck); if (o.saatTutup) o.saatTutup(); } };
  function esck(e) { if (e.key === 'Escape' && !document.querySelector('.tirai')) obj.tutup(); }
  document.addEventListener('keydown', esck);
  t.onclick = obj.tutup; l.querySelector('[data-tutup]').onclick = obj.tutup;
  document.body.appendChild(t); document.body.appendChild(l);
  if (o.siap) o.siap(obj);
  return obj;
}
function isianLaci(label, k, v, tipe, opsi, boleh) {
  var ro = boleh ? '' : (tipe === 'pilih' ? ' disabled' : ' readonly'), f;
  if (tipe === 'pilih') f = '<select name="' + k + '"' + ro + '>' + opsi.map(function (o) { o = typeof o === 'object' ? o : { v: o, l: o }; return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(v || '') ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select>';
  else if (tipe === 'teks') f = '<textarea name="' + k + '" rows="2"' + ro + '>' + esc(v) + '</textarea>';
  else f = '<input name="' + k + '" type="' + (tipe || 'text') + '" value="' + esc(v) + '"' + ro + ' placeholder="' + CC.KOSONG + '">';
  return '<dt><label>' + esc(label) + '</label></dt><dd>' + f + '</dd>';
}
function lacinProyek(id) {
  var p = Store.get('projects', id); if (!p) return;
  var pr = Sesi.principal(), me = (Sesi.me || {}).personId, L;
  function isiHTML() {
    p = Store.get('projects', id); if (!p) return '<p class="meta">Proyek tidak lagi tersedia.</p>';
    var t = urutkan(tugasProyek(id), function (x) { return (x.status === 'Selesai' ? '1' : '0') + (x.tenggat || '9999'); }), sel = t.filter(function (x) { return x.status === 'Selesai'; }).length;
    var ms = urutkan(Store.all('milestones').filter(function (m) { return m.projectId === id; }), function (m) { return Number(m.urutan) || 0; });
    var ang = anggotaTarget('proyek', id), tulis = bolehTulisProyekKu(id), jenisOps = CC.JENIS_PROYEK.map(function (j) { return { v: j, l: j.charAt(0).toUpperCase() + j.slice(1) }; });
    return '<details class="lapis" open><summary>' + ikon('bendera', 'k') + ' Informasi inti <span class="meta" style="font-weight:500">nama, jenis, PJ, status kerja, tenggat, output</span></summary><div class="isi"><dl class="isian">' +
      isianLaci('Nama proyek *', 'nama', p.nama, 'text', null, pr) + isianLaci('Jenis', 'jenis', p.jenis, 'pilih', jenisOps, pr) +
      isianLaci('Penanggung jawab', 'pjId', p.pjId, 'pilih', [{ v: '', l: CC.KOSONG }].concat(opsiOrang(false)), pr) + isianLaci('Status kerja', 'statusKerja', p.statusKerja || 'Aktif', 'pilih', CC.STATUS_KERJA, pr) +
      isianLaci('Tenggat', 'tenggat', p.tenggat, 'date', null, pr) + isianLaci('Output', 'output', p.output, 'text', null, pr) +
      '</dl><p class="meta" style="margin:8px 0 0">Kesehatan dihitung dari aktivitas: ' + pil(Store.status(p).status) + '</p></div></details>' +
      '<details class="lapis" open><summary>' + ikon('timeline', 'k') + ' Pengelolaan <span class="meta" style="font-weight:500">' + sel + '/' + t.length + ' tugas selesai</span></summary><div class="isi"><dl class="isian">' +
      isianLaci('Prioritas', 'prioritas', p.prioritas, 'pilih', ['', 'Tinggi', 'Sedang', 'Rendah'], pr) + isianLaci('Hambatan', 'hambatan', p.hambatan, 'teks', null, pr) + isianLaci('Risiko', 'risiko', p.risiko, 'teks', null, pr) + '</dl>' +
      '<h4 class="sub-h">Anggota dan peran tim</h4><div class="daftar">' +
      (p.pjId ? '<div class="baris"><span class="avatar kecil">' + esc(inisial(namaOrang(p.pjId))) + '</span><div class="teks"><b>' + esc(namaOrang(p.pjId)) + '</b><small>Penanggung jawab</small></div></div>' : '') +
      ang.map(function (a) { return '<div class="baris"><span class="avatar kecil">' + esc(inisial(namaOrang(a.personId))) + '</span><div class="teks"><b>' + esc(namaOrang(a.personId)) + '</b><small>' + esc(a.peranTim) + '</small></div>' + (pr ? '<button class="btn kecil bahaya" data-lepas="' + a.memberId + '">Lepas</button>' : '') + '</div>'; }).join('') +
      (!p.pjId && !ang.length ? '<div class="meta">Belum ada anggota.</div>' : '') + '</div>' + (pr ? '<button class="btn kecil" data-anggota style="margin-top:8px">' + ikon('plus', 'k') + ' Tambah anggota</button>' : '') +
      '<h4 class="sub-h">Milestone</h4><div class="daftar">' + (ms.length ? ms.map(function (m) { var tm = t.filter(function (x) { return x.milestoneId === m.milestoneId; }); return '<div class="baris"><span class="petak kecil p3">' + ikon('bendera', 'k') + '</span><div class="teks"><b>' + esc(m.nama) + '</b><small>' + (m.target ? 'Target ' + tgl(m.target) + ' · ' : '') + persen(tm.filter(function (x) { return x.status === 'Selesai'; }).length, tm.length) + '% selesai</small></div></div>'; }).join('') : '<div class="meta">Belum ada milestone.</div>') + '</div>' +
      (pr ? '<button class="btn kecil" data-msbaru style="margin-top:8px">' + ikon('plus', 'k') + ' Milestone</button>' : '') +
      '<h4 class="sub-h">Tugas</h4><div class="daftar">' + (t.length ? t.map(function (x) { var pn = penugasanTugas(x.taskId), ow = pn.filter(function (a) { return a.peran === 'Owner'; })[0], bisa = tulis || pn.some(function (a) { return a.personId === me; });
        return '<div class="baris' + (tulis ? ' klik' : '') + '" data-t="' + x.taskId + '"><div class="teks"><b style="white-space:normal">' + esc(x.nama) + '</b><small>' + esc([ow ? 'Owner ' + namaOrang(ow.personId) : 'Belum ditugaskan', pn.length > 1 ? (pn.length - 1) + ' pendukung' : '', x.prioritas ? 'Prioritas ' + x.prioritas : '', x.tenggat ? 'Tenggat ' + tgl(x.tenggat) : ''].filter(String).join(' · ')) + '</small></div>' + (bisa ? pilihStatusHTML(x) : pil(x.status)) + '</div>'; }).join('') : '<div class="meta">Belum ada tugas.</div>') + '</div>' +
      (tulis ? '<button class="btn kecil" data-tbaru style="margin-top:8px">' + ikon('plus', 'k') + ' Tugas</button>' : '') + '</div></details>' +
      '<details class="lapis"><summary>' + ikon('lagi', 'k') + ' Opsional <span class="meta" style="font-weight:500">singkatan, mitra, tujuan, tahap, folder</span></summary><div class="isi"><dl class="isian">' +
      isianLaci('Singkatan', 'singkatan', p.singkatan, 'text', null, pr) + isianLaci('Mitra', 'mitra', p.mitra, 'text', null, pr) + isianLaci('Tujuan', 'tujuan', p.tujuan, 'teks', null, pr) + isianLaci('Tahap', 'tahap', p.tahap, 'text', null, pr) + isianLaci('Folder Drive', 'folderDrive', p.folderDrive, 'text', null, pr) + '</dl></div></details>' +
      (!pr ? '<p class="terkunci-catatan">' + ikon('kunci', 'k') + ' Informasi inti, status kerja, dan anggota diubah principal. ' + (tulis ? 'Sebagai ' + esc(peranProyekKu(id)) + ', Anda dapat membuat dan mengubah tugas di proyek ini.' : 'Anda dapat memperbarui status tugas yang ditugaskan kepada Anda.') + '</p>' : '');
  }
  function kakiHTML() {
    p = Store.get('projects', id); if (!p) return '';
    var a = '<a class="btn" href="#/proyek/' + id + '" data-buka>' + ikon('panah', 'k') + ' Halaman lengkap</a><span class="tersimpan" data-status-simpan aria-live="polite"></span>';
    if (pr) a += '<button class="btn" data-arsip style="margin-left:auto">' + ikon('arsip', 'k') + (CC.u.bool(p.arsip) ? ' Buka dari arsip' : ' Arsipkan') + '</button>';
    if (pr || p.pjId === me) a += '<button class="btn bahaya" data-hapus' + (pr ? '' : ' style="margin-left:auto"') + '>' + ikon('hapus', 'k') + ' Hapus</button>';
    return a;
  }
  function segarkan() { if (!Store.get('projects', id)) { L.tutup(); return; } var buka = [].map.call(L.el.querySelectorAll('details.lapis'), function (d) { return d.open; }); L.el.querySelector('.badan').innerHTML = isiHTML(); L.el.querySelector('footer').innerHTML = kakiHTML(); [].forEach.call(L.el.querySelectorAll('details.lapis'), function (d, i) { if (buka[i] !== undefined) d.open = buka[i]; }); pasang(); }
  function pasang() {
    var el = L.el, q = function (s) { return el.querySelector(s); };
    el.querySelectorAll('.isian [name]').forEach(function (f) {
      if (f.readOnly || f.disabled) return;
      f.addEventListener('change', function () {
        var o = { projectId: id }; o[f.name] = f.value;
        if (f.name === 'nama' && !f.value.trim()) { toast('Nama proyek wajib diisi.', true); f.value = p.nama; return; }
        var s = q('[data-status-simpan]'); if (s) s.textContent = 'Menyimpan…';
        simpanEnt('projects', o).then(function () { var s2 = q('[data-status-simpan]'); if (s2) { s2.textContent = 'Tersimpan ✓'; setTimeout(function () { s2.textContent = ''; }, 1600); } }, function (e) { toast(e.message, true); segarkan(); });
      });
    });
    pasangStatusTugas(el);
    el.querySelectorAll('[data-t]').forEach(function (r) { if (!r.classList.contains('klik')) return; r.onclick = function (e) { if (e.target.closest('select')) return; editEnt('tasks', Store.get('tasks', r.getAttribute('data-t')), { selesai: segarkan }); }; });
    if (q('[data-tbaru]')) q('[data-tbaru]').onclick = function () { editEnt('tasks', { projectId: id, status: 'Belum' }, { selesai: segarkan }); };
    if (q('[data-msbaru]')) q('[data-msbaru]').onclick = function () { editEnt('milestones', { projectId: id, urutan: Store.all('milestones').filter(function (x) { return x.projectId === id; }).length + 1 }, { tetap: { projectId: id }, selesai: segarkan }); };
    el.querySelectorAll('[data-lepas]').forEach(function (b) { b.onclick = function () { var m = Store.get('memberships', b.getAttribute('data-lepas')); Modal.konfirmasi('Lepas anggota?', namaOrang(m.personId) + ' tidak lagi menjadi ' + m.peranTim + ' di proyek ini. Tugas yang sudah ditugaskan tetap ada.', 'Lepas', true).then(function (ya) { if (ya) T('anggota.hapus', { memberId: m.memberId }).then(segarkan, function (e) { toast(e.message, true); }); }); }; });
    if (q('[data-anggota]')) q('[data-anggota]').onclick = function () { tambahAnggota('proyek', id, segarkan); };
    if (q('[data-buka]')) q('[data-buka]').onclick = function () { L.tutup(); };
    if (q('[data-arsip]')) q('[data-arsip]').onclick = function () {
      var jadi = !CC.u.bool(p.arsip);
      Modal.konfirmasi(jadi ? 'Arsipkan proyek?' : 'Buka dari arsip?', jadi ? 'Proyek disembunyikan dari daftar aktif dan dari Asdos, tetapi seluruh datanya tetap tersimpan dan dapat dibuka kembali kapan saja.' : 'Proyek kembali muncul di daftar aktif.', jadi ? 'Arsipkan' : 'Buka kembali').then(function (ya) {
        if (ya) T('proyek.arsip', { projectId: id, arsip: jadi }).then(function () { toast(jadi ? 'Proyek diarsipkan' : 'Proyek aktif kembali'); L.tutup(); }, function (e) { toast(e.message, true); }); });
    };
    if (q('[data-hapus]')) q('[data-hapus]').onclick = function () {
      var nT = tugasProyek(id).length, nM = Store.all('milestones').filter(function (x) { return x.projectId === id; }).length;
      Modal.konfirmasi('Hapus proyek ini?', p.nama + ' beserta ' + nT + ' tugas, ' + nM + ' milestone, journal, dan checkpoint-nya dipindahkan ke Sampah sebagai satu kelompok. Paper, konsep, dan dokumen yang tertaut tetap ada. Principal dapat memulihkannya selama ' + (setelan('RETENSI_SAMPAH') || CC.RETENSI_SAMPAH) + ' hari.', 'Pindahkan ke Sampah', true).then(function (ya) {
        if (ya) T('ent.sampah', { t: 'projects', id: id }).then(function () { toast('Dipindahkan ke Sampah'); L.tutup(); if (/^#\/proyek\/./.test(location.hash)) location.hash = '#/proyek'; }, function (e) { toast(e.message, true); }); });
    };
  }
  L = laci({ judul: p.nama, subjudul: '<div class="baris" style="gap:6px;margin-top:6px;flex-wrap:wrap"><span class="pil garis">' + esc(p.jenis) + '</span>' + pilKerja(p) + (CC.u.bool(p.arsip) ? pil('Arsip') : '') + '</div>', isi: isiHTML(), kaki: kakiHTML(), siap: function (o) { L = o; pasang(); } });
}
function tambahAnggota(jenis, targetId, selesai) {
  var sudah = {}; anggotaTarget(jenis, targetId).forEach(function (m) { sudah[m.personId] = 1; });
  if (jenis === 'proyek') { var p = Store.get('projects', targetId); if (p && p.pjId) sudah[p.pjId] = 1; }
  var calon = Store.all('people').filter(function (o) { return o.peran !== 'principal' && CC.u.bool(o.aktif) && !sudah[o.personId]; });
  if (!calon.length) { toast('Semua Asdos aktif sudah menjadi anggota.'); return; }
  formModal({ judul: 'Tambah anggota', spes: [{ k: 'personId', l: 'Orang', tipe: 'select', opsi: calon.map(function (o) { return { v: o.personId, l: o.nama }; }) }, { k: 'peranTim', l: 'Peran tim', tipe: 'select', opsi: CC.PERAN_TIM, bantu: 'Kontributor dapat membuat dan mengubah tugas' + (jenis === 'topik' ? ' serta paper di topik ini' : '') + '. Peninjau hanya melihat.' }],
    row: { peranTim: 'Kontributor' }, simpan: function (d) { d.targetJenis = jenis; d.targetId = targetId; return T('anggota.simpan', d); }, pesan: 'Anggota ditambahkan ✓', selesai: selesai });
}

/* ---- Sampah: dikelompokkan per grupHapus, satu kelompok dipulihkan utuh (A3) */
var LABEL_SAMPAH = { projects: 'Proyek', milestones: 'Milestone', tasks: 'Tugas', journal: 'Journal', checkpoints: 'Checkpoint' };
function kelompokSampah(daftar) {
  var g = {}, urut = [];
  (daftar || []).forEach(function (x) { var k = x.row.grupHapus || (x.t + ':' + x.row[CC.SKEMA[x.t].pk]); if (!g[k]) { g[k] = { kunci: k, isi: [] }; urut.push(g[k]); } g[k].isi.push(x); });
  urut.forEach(function (k) { k.utama = k.isi.filter(function (x) { return x.t === 'projects'; })[0] || k.isi[0]; k.pada = k.utama.row.dihapusPada; k.oleh = k.utama.row.dihapusOleh; });
  return urutkan(urut, function (k) { return k.pada || ''; }, true);
}
function namaBaris(x) { var r = x.row; return r.nama || r.isi || r.posisi || r[CC.SKEMA[x.t].pk]; }
function sampahHTML(daftar) {
  var kel = kelompokSampah(daftar), ret = Number(setelan('RETENSI_SAMPAH')) || CC.RETENSI_SAMPAH, pr = Sesi.principal();
  var h = '<div class="catatan" style="margin-bottom:14px">Proyek di Sampah membawa serta milestone, tugas, journal, dan checkpoint-nya. Pemulihan mengembalikan satu kelompok utuh. Pemulihan dan hapus permanen hanya oleh principal. Data di Sampah dihapus permanen otomatis setelah ' + ret + ' hari.' + (pr ? '' : ' Anda melihat data yang Anda pindahkan sendiri.') + '</div>';
  if (!kel.length) return h + '<div class="kartu"><div class="kosong">' + ikon('hapus') + '<div>Sampah kosong.</div></div></div>';
  return h + '<div class="kartu"><div class="daftar">' + kel.map(function (k) {
    var u = k.utama, sisa = ret - CC.u.hari(String(k.pada).slice(0, 10), hariIni()), anak = k.isi.length - 1;
    var induk = u.t !== 'projects' && u.row.projectId ? Store.get('projects', u.row.projectId) : null;
    return '<div class="baris" style="flex-wrap:wrap"><span class="petak kecil p4">' + ikon(u.t === 'projects' ? 'folder' : 'cek', 'k') + '</span><div class="teks" style="min-width:200px"><b style="white-space:normal">' + esc(LABEL_SAMPAH[u.t] + ': ' + namaBaris(u)) + '</b><small>' + esc([anak ? 'beserta ' + anak + ' data turunan' : (induk ? 'dari ' + (induk.singkatan || induk.nama) : ''), 'dihapus ' + namaOrang(k.oleh) + ', ' + tgl(String(k.pada).slice(0, 10)), sisa > 0 ? 'terhapus permanen dalam ' + sisa + ' hari' : 'menunggu pembersihan harian'].filter(String).join(' · ')) + '</small></div>' +
      (pr ? '<div style="display:flex;gap:6px;margin-left:auto"><button class="btn kecil utama" data-pulih-s="' + u.t + '|' + u.row[CC.SKEMA[u.t].pk] + '">' + ikon('segar', 'k') + ' Pulihkan</button><button class="btn kecil bahaya" data-musnah-s="' + u.t + '|' + u.row[CC.SKEMA[u.t].pk] + '">Hapus permanen</button></div>' : '<small class="meta" style="margin-left:auto">Hanya principal yang dapat memulihkan</small>') + '</div>';
  }).join('') + '</div></div>';
}
function pasangSampah(el) {
  el.querySelectorAll('[data-pulih-s]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-pulih-s').split('|'); b.classList.add('sibuk'); T('ent.pulihkan', { t: x[0], id: x[1] }).then(function (h) { toast((h.jumlah || 1) + ' data dipulihkan ✓'); }, function (e) { b.classList.remove('sibuk'); toast(e.message, true); }); }; });
  el.querySelectorAll('[data-musnah-s]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-musnah-s').split('|'); Modal.konfirmasi('Hapus permanen?', 'Data ini beserta turunannya dihapus dari Sheets dan tidak dapat dipulihkan dari Sampah. Rujukan di modul lain ikut dibersihkan. Cadangan harian tetap ada.', 'Hapus permanen', true).then(function (ya) { if (ya) T('ent.musnahkan', { t: x[0], id: x[1] }).then(function () { toast('Dihapus permanen'); }, function (e) { toast(e.message, true); }); }); }; });
}

/* ---- pemindahan data Projects lama (cakupan → keanggotaan, assignee → penugasan), ditinjau principal */
function bannerMigrasiProyek() {
  if (!Sesi.principal() || timTermigrasi()) return '';
  var adaLama = Store.all('projects').some(function (p) { return !p.statusKerja || !p.pjId; }) || Store.all('people').some(function (o) { return CC.u.arr(o.cakupan).length; }) || Store.all('tasks').some(function (t) { return t.assigneeId && !Store.all('task_assignments').some(function (a) { return a.taskId === t.taskId; }); });
  if (!adaLama) return '';
  return '<div class="catatan peringatan" style="margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>Data proyek dari versi sebelumnya belum dipindahkan ke model tim baru.</b><br>Sampai pemindahan dijalankan, hak akses Asdos masih memakai cakupan lama. Tinjau usulan status kerja, penanggung jawab, dan keanggotaan, lalu simpan. Cadangan dibuat otomatis lebih dulu.</div><button class="btn utama" data-migrasi-proyek>Tinjau pemindahan</button></div>';
}
function bukaMigrasiProyek() {
  API.panggil('proyek.usulan', {}).then(function (u) {
    var org = [{ v: '', l: CC.KOSONG }].concat(opsiOrang(false));
    var isi = '<p class="meta" style="margin-top:0">Langkah ini mengisi status kerja dan penanggung jawab proyek yang masih kosong, mengubah cakupan akses lama menjadi keanggotaan (Kontributor), dan mengubah kolom "Dikerjakan oleh" menjadi penugasan Owner. Kolom lama tidak dihapus. Sistem membuat cadangan penuh sebelum menyimpan.</p>' +
      '<h4 class="sub-h">1. Proyek (' + u.proyek.length + ')</h4><div class="tblwrap" style="max-height:38vh;overflow:auto"><table class="tbl"><thead><tr><th>Proyek</th><th>Status kerja</th><th>Penanggung jawab</th></tr></thead><tbody>' +
      u.proyek.map(function (p, i) { return '<tr data-pi="' + i + '"><td><b>' + esc(p.nama) + '</b>' + (p.perluKonfirmasi ? '<br><small class="meta">Proyek arsip: pilih status kerja yang sesuai, misalnya Selesai atau Dibatalkan.</small>' : p.arsip ? '<br><small class="meta">Arsip</small>' : '') + '</td><td><select class="saring" data-f="statusKerja"' + (p.statusKerja ? ' disabled' : '') + '>' + CC.STATUS_KERJA.map(function (s) { return '<option' + (s === (p.statusKerja || p.usulStatus) ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td><td><select class="saring" data-f="pjId"' + (p.pjId ? ' disabled' : '') + '>' + org.map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === (p.pjId || p.usulPj) ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h4 class="sub-h">2. Keanggotaan dari cakupan lama (' + u.anggota.length + ')</h4>' + (u.anggota.length ? '<div class="daftar">' + u.anggota.map(function (a) { return '<div class="baris"><div class="teks"><b>' + esc(a.nama) + '</b><small>' + esc(a.yatim ? 'Proyek/offering ' + a.targetId + ' sudah tidak ada, dilewati' : a.sudahAda ? (a.namaTarget || a.targetId) + ' sudah menjadi keanggotaan' : (a.targetJenis === 'offering' ? 'Offering ' : 'Proyek ') + (a.namaTarget || a.targetId) + ' sebagai Kontributor') + '</small></div></div>'; }).join('') + '</div>' : '<p class="meta">Tidak ada cakupan lama.</p>') +
      '<h4 class="sub-h">3. Penugasan</h4><p class="meta">' + u.tugas + ' tugas lama dengan "Dikerjakan oleh" akan mendapat penugasan Owner. Peran Support dan Reviewer dapat ditambahkan setelahnya.</p>';
    var m = Modal.buka({ judul: 'Pindahkan data Projects & Team', lebar: true, isi: isi, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan pemindahan</button>' });
    m.el.querySelector('[data-simpan]').onclick = function () {
      var proyek = u.proyek.map(function (p, i) { var tr = m.el.querySelector('[data-pi="' + i + '"]'); return { projectId: p.projectId, statusKerja: tr.querySelector('[data-f=statusKerja]').value, pjId: tr.querySelector('[data-f=pjId]').value }; });
      var tb = this; tb.classList.add('sibuk');
      T('proyek.migrasi', { proyek: proyek }).then(function (h) { m.tutup(); var r = h.ringkas || {}; toast(r.proyek + ' proyek dilengkapi, ' + r.anggota + ' keanggotaan, ' + r.tugas + ' penugasan. Cadangan: ' + r.cadangan); Store.periksa(true); }, function (e) { tb.classList.remove('sibuk'); toast(e.message, true); });
    };
  }, function (e) { toast(e.message, true); });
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
    (pr ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto"><button class="btn" data-ckp>' + ikon('pin', 'k') + ' Checkpoint</button><button class="btn" data-ubah>' + ikon('ubah', 'k') + ' Ubah</button><button class="btn" data-modul>' + ikon('grid', 'k') + ' Modul</button>' + (CC.u.bool(p.arsip) ? '<button class="btn" data-pulih>Buka dari arsip</button>' : '') + '</div>' : '') + '</div></div>';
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
  if (q('[data-ubah]')) q('[data-ubah]').onclick = function () { lacinProyek(p.projectId); };
  if (q('[data-pulih]')) q('[data-pulih]').onclick = function () { T('proyek.arsip', { projectId: p.projectId, arsip: false }).then(function () { toast('Proyek aktif kembali ✓'); }); };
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
    var hst = ctx.hst, fs = hst.fstatus || '', pr = Sesi.principal(), tulis = bolehTulisProyekKu(p.projectId);
    var ms = urutkan(Store.all('milestones').filter(function (m) { return m.projectId === p.projectId; }), function (m) { return Number(m.urutan) || 0; });
    var tugas = tugasProyek(p.projectId).filter(function (t) { return !fs || t.status === fs; });
    var grup = ms.map(function (m) { return { m: m, t: tugas.filter(function (t) { return t.milestoneId === m.milestoneId; }) }; });
    var lepas = tugas.filter(function (t) { return !t.milestoneId || !Store.get('milestones', t.milestoneId); });
    if (lepas.length || !grup.length) grup.push({ m: null, t: lepas });
    var h = '<div class="judul-bag">' + segmenHTML('fstatus', [{ v: '', l: 'Semua' }].concat(CC.STATUS_TUGAS), fs) + '<div class="isi-kanan">' + (pr ? '<button class="btn" data-ms-baru>' + ikon('bendera', 'k') + ' Milestone</button>' : '') + (tulis ? '<button class="btn utama" data-t-baru>' + ikon('plus', 'k') + ' Tugas</button>' : '') + '</div></div>';
    h += grup.map(function (g) {
      var sel = g.t.filter(function (t) { return t.status === 'Selesai'; }).length, semuaT = g.m ? tugasProyek(p.projectId).filter(function (t) { return t.milestoneId === g.m.milestoneId; }) : [];
      return '<div class="kartu" style="margin-bottom:14px"><div class="judul-bag"><h2>' + (g.m ? esc(g.m.nama) : 'Tanpa milestone') + '</h2>' + (g.m ? '<small class="meta">' + (g.m.target ? 'Target ' + tgl(g.m.target) + ' · ' : '') + persen(semuaT.filter(function (t) { return t.status === 'Selesai'; }).length, semuaT.length) + '% selesai</small>' : '') + '<span class="isi-kanan">' + (g.m && pr ? '<button class="btn kecil" data-ms="' + g.m.milestoneId + '">' + ikon('ubah', 'k') + '</button>' : '') + '</span></div>' +
        (g.t.length ? '<div class="daftar">' + g.t.map(function (t) {
          var blok = tugasTerblokir(t), dep = CC.u.arr(t.dependsOn).map(function (id) { var d = Store.get('tasks', id); return d ? d.nama : id; });
          return '<div class="baris' + (tulis ? ' klik' : '') + '" data-t="' + t.taskId + '"><span class="petak kecil ' + (t.status === 'Selesai' ? 'p1' : blok ? 'p4' : 'p2') + '">' + ikon(t.status === 'Selesai' ? 'centang' : blok ? 'kunci' : 'cek', 'k') + '</span><div class="teks"><b' + (t.status === 'Selesai' ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + esc(t.nama) + '</b><small>' + [penugasanTugas(t.taskId).map(function (a) { return esc(namaOrang(a.personId)) + (a.peran !== 'Owner' ? ' (' + a.peran + ')' : ''); }).join(', '), t.prioritas ? 'prioritas ' + t.prioritas : '', t.status === 'Menunggu' ? 'menunggu ' + esc(t.menungguPihak) : '', dep.length ? 'setelah: ' + esc(dep.join(', ')) : '', t.selesaiPada ? 'selesai ' + tgl(t.selesaiPada) : ''].filter(String).join(' · ') + '</small></div>' + (t.tenggat && t.status !== 'Selesai' ? labelTenggat(t.tenggat) : '') + pilihStatusHTML(t) + '</div>';
        }).join('') + '</div>' : '<p class="meta">Belum ada tugas.</p>') + '</div>';
    }).join('');
    return h;
  }, p: function (p, el, ctx) {
    pasangSegmen(el, ctx.hst); pasangStatusTugas(el);
    var b = el.querySelector('[data-t-baru]'); if (b) b.onclick = function () { editEnt('tasks', { projectId: p.projectId, status: 'Belum' }); };
    var m = el.querySelector('[data-ms-baru]'); if (m) m.onclick = function () { editEnt('milestones', { projectId: p.projectId, urutan: Store.all('milestones').filter(function (x) { return x.projectId === p.projectId; }).length + 1 }, { tetap: { projectId: p.projectId } }); };
    el.querySelectorAll('[data-ms]').forEach(function (x) { x.onclick = function () { editEnt('milestones', Store.get('milestones', x.getAttribute('data-ms')), { tanyaHapus: 'Hapus milestone? Tugas di dalamnya tetap ada tanpa milestone.' }); }; });
    if (bolehTulisProyekKu(p.projectId)) el.querySelectorAll('[data-t]').forEach(function (r) { r.onclick = function (e) { if (e.target.closest('select,button,a')) return; editEnt('tasks', Store.get('tasks', r.getAttribute('data-t'))); }; });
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
    var peranO = {}; if (p.pjId) peranO[p.pjId] = 'Penanggung jawab';
    anggotaTarget('proyek', p.projectId).forEach(function (m) { if (!peranO[m.personId]) peranO[m.personId] = m.peranTim; });
    if (!timTermigrasi()) Store.all('people').forEach(function (o) { if (CC.u.arr(o.cakupan).indexOf(p.projectId) > -1 && !peranO[o.personId]) peranO[o.personId] = 'Cakupan lama'; });
    var org = Store.all('people').filter(function (o) { return peranO[o.personId]; });
    return '<div class="kartu"><div class="judul-bag"><h2>Anggota tim</h2><span class="isi-kanan">' + (Sesi.principal() ? '<button class="btn kecil" data-buka-laci>' + ikon('ubah', 'k') + ' Atur anggota</button>' : '') + '</span></div>' + (org.length ? '<div class="daftar">' + org.map(function (o) { var t = tugasSaya(o.personId).filter(function (x) { return x.projectId === p.projectId; }); return '<div class="baris"><span class="avatar" style="width:38px;height:38px">' + esc(inisial(o.nama)) + '</span><div class="teks"><b>' + esc(o.namaLengkap || o.nama) + '</b><small>' + esc(peranO[o.personId]) + (o.kelompok ? ' · ' + esc(o.kelompok) : '') + '</small></div><small class="meta">' + t.filter(function (x) { return x.status === 'Selesai'; }).length + '/' + t.length + ' tugas selesai</small></div>'; }).join('') + '</div>' : '<div class="kosong">Belum ada anggota proyek ini.</div>') + '</div>';
  }, p: function (p, el) { var b = el.querySelector('[data-buka-laci]'); if (b) b.onclick = function () { lacinProyek(p.projectId); }; } }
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
