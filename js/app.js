/* ============================================================================
 * KELINDAN · app.js — kerangka (sidebar, navigasi bawah HP), router instan, login,
 * tangkap cepat, pencarian global, polling adaptif, PWA.
 * ==========================================================================*/
var Halaman = window.Halaman || {};   // diisi berkas hal-*.js: Halaman[id] = { judul, render(ctx) → html, pasang(ctx) }
var HST = window.HST || {};       // status filter/tab per halaman (bertahan saat pindah menu)
var MENU = [
  { id: 'today', l: 'Today', i: 'today', peran: '*' },
  { id: 'inbox', l: 'Inbox', i: 'inbox', peran: '*' },
  { id: 'proyek', l: 'Projects', i: 'folder', peran: '*' },
  { id: 'pengetahuan', l: 'Knowledge Hub', i: 'hub', peran: ['principal'] },
  { id: 'pustaka', l: 'Research Library', i: 'library', peran: '*' },
  { id: 'ajar', l: 'Teaching Ops', i: 'teach', peran: ['principal', 'asisten'] },
  { id: 'tim', l: 'Team Workspace', i: 'team', peran: '*' },
  { id: 'kegiatan', l: 'Development & Events', i: 'bendera', peran: ['principal'] },
  { id: 'laporan', l: 'Reports & Settings', i: 'settings', peran: '*' }
];
function bolehMenu(m) { return m.peran === '*' || (Sesi.me && m.peran.indexOf(Sesi.me.peran) > -1); }

/* ------------------------------------------------ router */
var Router = {
  seq: 0, kini: null,
  urai: function () {
    var h = location.hash.replace(/^#\/?/, ''), q = {}, bagian = h.split('?');
    (bagian[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    var seg = bagian[0].split('/').filter(String).map(decodeURIComponent);
    return { id: seg[0] || 'today', arg: seg.slice(1), q: q };
  },
  ke: function (h) { if (location.hash === h) Router.tampilkan(); else location.hash = h; },
  tampilkan: function (diam) {
    if (!Store.siap || !Sesi.me) return;
    var r = this.urai(), d = Halaman[r.id], menu = MENU.filter(function (m) { return m.id === r.id; })[0];
    if (!d || (menu && !bolehMenu(menu))) { r = { id: 'today', arg: [], q: {} }; d = Halaman.today; }
    var el = document.getElementById('isi'), gulir = document.querySelector('main.utama').scrollTop, seq = ++this.seq;
    var ctx = { id: r.id, arg: r.arg, q: r.q, hst: (HST[r.id] = HST[r.id] || {}), basi: function () { return seq !== Router.seq; } };
    var html;
    try { html = d.render(ctx); }
    catch (e) { console.error(e); html = '<div class="kartu"><h3>Halaman gagal dimuat</h3><p class="meta">' + esc(e.message) + '</p></div>'; }
    var wadah = document.createElement('div'); wadah.className = 'isi-hal'; if (diam) wadah.style.animation = 'none';
    wadah.innerHTML = html;
    el.replaceChildren(wadah);
    ctx.el = wadah;
    if (d.pasang) try { d.pasang(ctx); } catch (e) { console.error(e); }
    this.kini = r.id; App.judul(ctx.judul || d.judul || '');
    document.querySelectorAll('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === r.id || (r.id !== 'today' && a.getAttribute('data-menu') === 'lainnya' && ['today', 'inbox', 'proyek'].indexOf(r.id) < 0)); });
    document.title = (d.judul || 'KELINDAN') + ' · KELINDAN';
    if (diam) document.querySelector('main.utama').scrollTop = gulir; else document.querySelector('main.utama').scrollTop = 0;
  },
  segarkanDiam: debounce(function () { if (!document.querySelector('.tirai')) Router.tampilkan(true); else Router._tunda = true; }, 120)
};
window.addEventListener('hashchange', function () { Router.tampilkan(); });

/* ------------------------------------------------ kerangka */
var App = {
  mulai: function () {
    App.terapkanTema(localStorage.getItem('aos_tema') || 'sage');
    if (MODE_DEMO) { var s = document.createElement('script'); s.src = 'js/demo.js?v=' + VERSI_APP; s.onload = App.lanjut; document.head.appendChild(s); }
    else App.lanjut();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () { });
  },
  lanjut: function () {
    if (Sesi.muat()) {
      if (Store.pulihkan()) {                          // F5: 0 menunggu — gambar dari data tersimpan, segarkan di latar
        App.gambarShell(); Router.tampilkan();
        API.panggil('batch', { calls: [{ action: 'auth.boot' }, { action: 'data.versi' }] }, { diam: true }).then(function (h) {   // 1 panggilan: profil + versi data
          if (h[1] && h[1].ok && h[1].data.versi !== Store.versi) Store.periksa();
          if (!h[0] || !h[0].ok) { if (h[0] && h[0].error && h[0].error.code === 'AUTH_REQUIRED') App.keluar(); return; }
          var b = h[0].data; if (hashData(b.me) !== hashData(Sesi.me) || hashData(b.setelan) !== hashData((Sesi.boot || {}).setelan)) { Sesi.simpan(Sesi.token, b.me, b); App.gambarShell(); Router.tampilkan(true); } }).catch(function () { });
      } else {
        App.gambarShell(true);
        API.panggil('batch', { calls: [{ action: 'auth.boot' }, { action: 'data.snapshot' }] }).then(function (h) {
          if (!h[0].ok) throw new ApiError(h[0].error.code, h[0].error.message);
          Sesi.simpan(Sesi.token, h[0].data.me, h[0].data); Store.pasang(h[1].data); App.gambarShell(); Router.tampilkan();
        }).catch(function (e) { if (e.code === 'AUTH_REQUIRED') return; App.layarGagal(e); });
      }
    } else App.layarMasuk();
    App.polling();
  },
  terapkanTema: function (t) { document.documentElement.setAttribute('data-tema', t === 'lime' ? 'lime' : 'sage'); var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'lime' ? '#201F31' : '#2F3130'; },
  layarMasuk: function () {
    API.hangatkan();
    document.getElementById('akar').innerHTML = '<div class="layar-masuk"><div class="kartu">' +
      '<div class="merek" style="margin-bottom:22px"><div class="logo">' + ikon('jalin') + '</div><div><b style="font-size:21px">KELINDAN</b><small class="meta">Knowledge Ecosystem for Learning, Integration, Networking, Development, and Achievement</small></div></div>' +
      (MODE_DEMO ? '<div class="demo-pita">Mode demo · data contoh tersimpan di browser ini. Masuk: <b>principal</b> / <b>demo12345</b></div>' : '') +
      '<form id="fMasuk" class="form" style="grid-template-columns:1fr">' +
      '<div class="fld" data-k="username"><label for="mU">Nama pengguna</label><input id="mU" name="username" autocomplete="username" autocapitalize="none" required' + (MODE_DEMO ? ' value="principal"' : '') + '><span class="salah" hidden></span></div>' +
      '<div class="fld" data-k="sandi"><label for="mS">Kata sandi</label><input id="mS" name="sandi" type="password" autocomplete="current-password" required><span class="salah" hidden></span></div>' +
      '<button class="btn utama" type="submit" style="padding:11px">Masuk</button></form>' +
      '<p class="meta" style="margin-top:14px">Akun dibuat oleh Principal di Team Workspace. Lupa kata sandi? Hubungi Principal.</p></div></div>';
    var f = document.getElementById('fMasuk');
    f.querySelector(MODE_DEMO ? '#mS' : '#mU').focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = f.querySelector('button'), u = f.username.value.trim(), s = f.sandi.value;
      if (!u || !s) { tandaiGalat(f, !u ? { username: 'Wajib diisi.' } : { sandi: 'Wajib diisi.' }); return; }
      b.classList.add('sibuk');
      // login + boot + snapshot dalam SATU panggilan (_sesudah)
      API.panggil('auth.login', { username: u, sandi: s }, { lengkap: true, sesudah: [['auth.boot', {}], ['data.snapshot', {}]] }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var boot = res.sesudah && res.sesudah[0], snap = res.sesudah && res.sesudah[1];
        if (!boot || !boot.ok || !snap || !snap.ok) return API.panggil('batch', { calls: [{ action: 'auth.boot' }, { action: 'data.snapshot' }] }).then(function (h) { return [h[0].data, h[1].data]; });
        return [boot.data, snap.data];
      }).then(function (x) {
        Sesi.simpan(Sesi.token, x[0].me, x[0]); Store.pasang(x[1]);
        App.gambarShell(); if (!location.hash) location.hash = '#/today'; Router.tampilkan();
      }).catch(function (er) { b.classList.remove('sibuk'); tandaiGalat(f, { sandi: er.message }); });
    });
  },
  layarGagal: function (e) {
    document.getElementById('isi').innerHTML = '<div class="kartu"><h3>Tidak dapat memuat data</h3><p class="meta">' + esc(e.message) + '</p><button class="btn utama" onclick="location.reload()">' + ikon('segar', 'k') + ' Coba lagi</button> <button class="btn" onclick="Sesi.hapus();App.layarMasuk()">Keluar</button></div>';
  },
  gambarShell: function (memuat) {
    var me = Sesi.me || {}, set = (Sesi.boot && Sesi.boot.setelan) || {};
    if (set.TEMA && !localStorage.getItem('aos_tema')) App.terapkanTema(set.TEMA);
    var menu = MENU.filter(bolehMenu), baru = Store.siap ? Store.all('inbox').filter(function (i) { return i.status === 'baru'; }).length : 0;
    document.getElementById('akar').innerHTML =
      '<div class="app"><div class="kanvas">' +
      '<aside class="side"><div class="merek"><div class="logo">' + ikon('jalin') + '</div><div><b>KELINDAN</b><small>Knowledge Ecosystem</small></div></div>' +
      '<nav class="nav" aria-label="Menu utama">' + menu.map(function (m) { return '<a href="#/' + m.id + '" data-menu="' + m.id + '" title="' + m.l + '">' + ikon(m.i) + '<span class="lbl">' + m.l + '</span>' + (m.id === 'inbox' && baru ? '<span class="lencana">' + baru + '</span>' : '') + '</a>'; }).join('') + '</nav>' +
      '<button class="ciutkan" data-ciut aria-label="Sembunyikan atau tampilkan label menu" title="Sembunyikan/tampilkan label (Ctrl+B)">' + ikon('kiri') + '<span class="lbl">Sembunyikan label</span></button>' +
      '<button class="tangkap" data-tangkap><span class="plus">' + ikon('plus') + '</span><b>Quick capture</b><small>Catat ide, paper, atau tugas</small></button></aside>' +
      '<main class="utama"><div class="atas"><h1 id="judulHal"></h1>' +
      '<div class="cari" role="search">' + ikon('search') + '<input id="cariGlobal" placeholder="Cari proyek, paper, konsep…" aria-label="Pencarian global" autocomplete="off"><div class="hasil-cari" hidden></div></div>' +
      '<div class="avatar" title="' + esc(me.nama || '') + ' · ' + esc(CC.PERAN[me.peran] || '') + '" data-akun>' + esc(inisial(me.nama)) + '</div></div>' +
      (MODE_DEMO ? '<div class="demo-pita">Mode demo · data contoh disimpan di browser ini, tidak terhubung ke Google Sheets.</div>' : '') +
      '<div id="isi">' + (memuat ? '<div class="kosong">Memuat data…</div>' : '') + '</div></main></div></div>' +
      '<nav class="nav-bawah" aria-label="Menu bawah"><a href="#/today" data-menu="today">' + ikon('today') + 'Today</a><a href="#/inbox" data-menu="inbox">' + ikon('inbox') + 'Inbox</a><a href="#/proyek" data-menu="proyek">' + ikon('folder') + 'Projects</a><a href="#lainnya" data-menu="lainnya" data-lainnya>' + ikon('lagi') + 'Lainnya</a></nav>' +
      '<button class="fab" data-tangkap aria-label="Tangkap cepat">' + ikon('plus', 'b') + '</button>';
    document.querySelectorAll('[data-tangkap]').forEach(function (b) { b.onclick = App.tangkapCepat; });
    App.sisi(); var bc = document.querySelector('[data-ciut]'); if (bc) bc.onclick = function () { App.sisi(!App.sisiCiut()); };
    document.querySelector('[data-lainnya]').onclick = function (e) { e.preventDefault(); App.lembarLainnya(); };
    document.querySelector('[data-akun]').onclick = App.menuAkun;
    App.pasangCari();
    App.pasangNiat();
  },
  /* judul halaman diatur oleh halaman */
  judul: function (t) { var j = document.getElementById('judulHal'); if (j) j.textContent = t; },
  lembarLainnya: function () {
    var t = document.createElement('div'); t.className = 'tirai'; t.style.placeItems = 'end stretch';
    t.innerHTML = '<div class="lembar-lainnya">' + MENU.filter(bolehMenu).filter(function (m) { return ['today', 'inbox', 'proyek'].indexOf(m.id) < 0; }).map(function (m) { return '<a href="#/' + m.id + '">' + '<span class="petak kecil p1">' + ikon(m.i, 'k') + '</span>' + m.l + '</a>'; }).join('') + '<a href="#" data-keluar><span class="petak kecil p4">' + ikon('keluar', 'k') + '</span>Keluar</a></div>';
    document.body.appendChild(t);
    t.onclick = function (e) { if (e.target.closest('[data-keluar]')) { e.preventDefault(); App.keluar(); } t.remove(); };
  },
  menuAkun: function () {
    var me = Sesi.me;
    var m = Modal.buka({ judul: me.nama, isi: '<p class="meta">' + esc(CC.PERAN[me.peran]) + ' · ' + esc(me.username) + '</p><div class="daftar">' +
      '<div class="baris klik" data-a="sandi"><span class="petak kecil p3">' + ikon('kunci', 'k') + '</span><div class="teks"><b>Ganti kata sandi</b></div></div>' +
      '<div class="baris klik" data-a="segar"><span class="petak kecil p1">' + ikon('segar', 'k') + '</span><div class="teks"><b>Muat ulang data dari server</b><small>Pakai bila Sheets diedit langsung</small></div></div>' +
      '<div class="baris klik" data-a="keluar"><span class="petak kecil p4">' + ikon('keluar', 'k') + '</span><div class="teks"><b>Keluar</b><small>Data tersimpan di perangkat ini ikut dihapus</small></div></div></div>' });
    m.el.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { var a = b.getAttribute('data-a'); m.tutup();
      if (a === 'keluar') App.keluar();
      if (a === 'segar') Store.periksa(true).then(function () { toast('Data diperbarui ✓'); });
      if (a === 'sandi') formModal({ judul: 'Ganti kata sandi', spes: [{ k: 'lama', l: 'Kata sandi lama', tipe: 'password', wajib: true, penuh: true }, { k: 'baru', l: 'Kata sandi baru (min. 8)', tipe: 'password', wajib: true, penuh: true }], simpan: function (d) { return API.panggil('auth.gantiSandi', d); }, pesan: 'Kata sandi diganti. Silakan masuk lagi.', selesai: function () { Sesi.hapus(); App.layarMasuk(); } });
    }; });
  },
  /* sidebar: label tampil/sembunyi; pilihan disimpan per perangkat. Tanpa pilihan: lebar ≥ 1200 px, ciut di tablet */
  sisiCiut: function () { var v = document.documentElement.getAttribute('data-side'); return v === 'ciut' || (v !== 'lebar' && innerWidth < 1200); },
  sisi: function (ciut) {
    var h = document.documentElement;
    if (ciut !== undefined) { h.setAttribute('data-side', ciut ? 'ciut' : 'lebar'); try { localStorage.setItem('aos_side', ciut ? 'ciut' : 'lebar'); } catch (e) { } }
    var b = document.querySelector('[data-ciut]'); if (!b) return;
    var c = App.sisiCiut(); b.querySelector('.lbl').textContent = c ? 'Tampilkan label' : 'Sembunyikan label'; b.setAttribute('aria-expanded', c ? 'false' : 'true');
    document.querySelectorAll('.nav a').forEach(function (a) { if (c) a.setAttribute('title', a.textContent.replace(/\d+$/, '').trim()); else a.removeAttribute('title'); });
  },
  keluar: function () { Sesi.hapus(); HST = {}; App.layarMasuk(); },
  /* Tangkap cepat (F-13): dari tombol mana pun → Inbox, 1 panggilan */
  tangkapCepat: function () {
    formModal({ judul: 'Tangkap cepat ke Inbox', spes: [{ k: 'isi', l: 'Apa yang ingin dicatat?', tipe: 'textarea', wajib: true, baris: 4, bantu: 'Tempel DOI/tautan, tulis ide, atau tugas. Jenis ditebak otomatis dan bisa diubah saat klasifikasi.' }],
      labelSimpan: 'Simpan ke Inbox', simpan: function (d) { return T('inbox.tangkap', d); }, pesan: 'Masuk Inbox ✓',
      siap: function (m, form) { form.querySelector('textarea').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) m.el.querySelector('[data-simpan]').click(); }); } });
  },
  /* pencarian global: proyek, paper, konsep, tugas — lokal, instan */
  pasangCari: function () {
    var inp = document.getElementById('cariGlobal'), kotak = inp.parentNode.querySelector('.hasil-cari'), pilih = 0;
    var cari = debounce(function () {
      var q = inp.value.trim().toLowerCase(); if (q.length < 2) { kotak.hidden = true; return; }
      var hasil = [], cocok = function (s) { return String(s || '').toLowerCase().indexOf(q) > -1; };
      Store.all('projects').forEach(function (p) { if (cocok(p.nama) || cocok(p.singkatan) || cocok(p.projectId)) hasil.push({ h: '#/proyek/' + p.projectId, i: 'folder', t: p.nama, s: 'Proyek · ' + p.projectId }); });
      Store.all('papers').forEach(function (p) { if (cocok(p.title) || cocok(p.citation) || cocok(p.doi) || cocok(p.authors)) hasil.push({ h: '#/pustaka/' + p.paperId, i: 'library', t: p.title, s: 'Paper · ' + (p.citation || p.year || '') }); });
      Store.all('concepts').forEach(function (c) { if (cocok(c.namaBaku) || CC.u.arr(c.alias).some(cocok)) hasil.push({ h: '#/pengetahuan/' + c.conceptId, i: 'hub', t: c.namaBaku, s: 'Konsep · ' + (c.bidang || '') }); });
      Store.all('tasks').forEach(function (t) { if (cocok(t.nama)) hasil.push({ h: '#/proyek/' + t.projectId + '/tugas', i: 'cek', t: t.nama, s: 'Tugas · ' + namaProyek(t.projectId) }); });
      hasil = hasil.slice(0, 12); pilih = 0;
      kotak.innerHTML = hasil.length ? hasil.map(function (x, i) { return '<a href="' + x.h + '"' + (i === 0 ? ' class="on"' : '') + '><span class="petak kecil p3">' + ikon(x.i, 'k') + '</span><span class="teks" style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.t) + '</b><small class="meta">' + esc(x.s) + '</small></span></a>'; }).join('') : '<div class="kosong">Tidak ditemukan.</div>';
      kotak.hidden = false;
    }, 80);
    inp.addEventListener('input', cari);
    inp.addEventListener('keydown', function (e) {
      var a = kotak.querySelectorAll('a'); if (!a.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); a[pilih].classList.remove('on'); pilih = (pilih + (e.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length; a[pilih].classList.add('on'); }
      if (e.key === 'Enter') { e.preventDefault(); location.hash = a[pilih].getAttribute('href'); kotak.hidden = true; inp.value = ''; }
      if (e.key === 'Escape') { kotak.hidden = true; }
    });
    kotak.addEventListener('click', function () { kotak.hidden = true; inp.value = ''; });
    document.addEventListener('click', function (e) { if (!e.target.closest('.cari')) kotak.hidden = true; });
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); inp.focus(); } });
  },
  /* niat: kursor mendekati menu → server dipanaskan (data sudah lokal, jadi cukup hangatkan) */
  pasangNiat: function () { document.querySelector('.side').addEventListener('mouseover', debounce(function () { API.hangatkan(); }, 300), { passive: true }); },
  /* polling adaptif: hanya saat tab terlihat; 60 dtk aktif, 180 dtk bila diam > 2 menit */
  polling: function () {
    var terakhirAktif = Date.now();
    ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { terakhirAktif = Date.now(); }, { passive: true }); });
    (function jadwal() {
      var jarak = Date.now() - terakhirAktif > 120000 ? 180000 : 60000;
      setTimeout(function () { if (document.visibilityState === 'visible' && Sesi.token && Store.siap) Store.periksa(); jadwal(); }, jarak);
    })();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Sesi.token && Store.siap) Store.periksa(); });
    var tutupModal = new MutationObserver(function () { if (Router._tunda && !document.querySelector('.tirai')) { Router._tunda = false; Router.tampilkan(true); } });
    tutupModal.observe(document.body, { childList: true });
  }
};

/* tombol pasang PWA (Pengaturan menampilkannya bila tersedia) */
var pasangPWA = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pasangPWA = e; });
document.addEventListener('DOMContentLoaded', App.mulai);
document.addEventListener('keydown', function (e) {   // Ctrl+B: sembunyikan/tampilkan label sidebar (tidak saat mengetik)
  if (!(e.ctrlKey || e.metaKey) || (e.key !== 'b' && e.key !== 'B') || !document.querySelector('[data-ciut]')) return;
  var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
  e.preventDefault(); App.sisi(!App.sisiCiut());
});
window.addEventListener('resize', debounce(function () { App.sisi(); }, 200));
