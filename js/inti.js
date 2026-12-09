/* ============================================================================
 * KELINDAN · inti.js — klien API, penyimpanan data (snapshot + SWR), sesi, utilitas UI.
 * Hukum performa (gas-scale-turbo2): pindah menu = 0 panggilan; simpan = 1 panggilan;
 * login = 1 panggilan (login + boot + snapshot); F5 = 0 menunggu (snapshot tersimpan).
 * ==========================================================================*/
var CFG = window.APP_CONFIG || {};
var VERSI_APP = '1.11.0';   // versi aplikasi ditulis di sini (bukan di config.js), jadi config.js tidak perlu diubah saat naik versi
var MODE_DEMO = !!CFG.DEMO || /[?&]demo\b/.test(location.search) || !CFG.GAS_URL || /XXXX/.test(CFG.GAS_URL);

/* ------------------------------------------------ utilitas */
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function nilai(s) { s = String(s === undefined || s === null ? '' : s).trim(); return s ? esc(s) : '<span class="placeholder">' + CC.KOSONG + '</span>'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
function tgl(s) { if (!s) return ''; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + ' ' + BULAN[+m[2] - 1] + ' ' + m[1] : String(s); }
function hariIni() { return CC.u.hariIni(new Date()); }
function tambahHari(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return CC.u.hariIni(d); }
function inisial(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
function persen(a, b) { return b ? Math.round(a / b * 100) : 0; }
function urutkan(arr, f, turun) { return arr.slice().sort(function (a, b) { var x = f(a), y = f(b); return (x > y ? 1 : x < y ? -1 : 0) * (turun ? -1 : 1); }); }
function kelasStatus(s) { return 's-' + String(s || '').toLowerCase().replace(/\s+/g, '-'); }
function pil(s, teks) { return '<span class="pil ' + kelasStatus(s) + '">' + esc(teks || s || '-') + '</span>'; }

/* ------------------------------------------------ ikon (garis gaya Lucide, ISC) */
var IKON = {
  today: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  hub: '<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m6.5 6.5 3.4 3.4M17.5 6.5l-3.4 3.4M6.5 17.5l3.4-3.4M17.5 17.5l-3.4-3.4"/>',
  library: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  teach: '<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  team: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  ai: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  kanan: '<path d="m9 18 6-6-6-6"/>', kiri: '<path d="m15 18-6-6 6-6"/>', bawah: '<path d="m6 9 6 6 6-6"/>',
  flask: '<path d="M10 2v7.31M14 9.3V2M8.5 2h7M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.52 16h12.96"/>',
  doc: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
  cek: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  centang: '<path d="M20 6 9 17l-5-5"/>',
  bendera: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  jam: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
  salju: '<path d="M2 12h20M12 2v20m8-10-3-3m3 3-3 3M4 12l3-3m-3 3 3 3m5-11-3 3m3-3 3 3m-3 17-3-3m3 3 3-3"/>',
  awas: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  petir: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  panah: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  tanya: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  ubah: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  hapus: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  tautan: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  unduh: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  unggah: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  tabel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  lagi: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  keluar: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  lonceng: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  kunci: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  segar: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
  arsip: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  topi: '<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  jalin: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  buku: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  grafik: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8" width="3" height="9"/><rect x="17" y="5" width="3" height="12"/>',
  garis: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  cetak: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  lampu: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  timeline: '<path d="M12 2v20"/><circle cx="12" cy="6" r="2"/><circle cx="12" cy="14" r="2"/><path d="M14 6h6M4 14h6"/>',
  kirim: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  mata: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  hp: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>'
};
function ikon(n, kelas) { return '<svg class="ikon ' + (kelas || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || IKON.doc) + '</svg>'; }

/* ------------------------------------------------ bilah muat & toast */
var Muat = {
  n: 0, el: null,
  mulai: function () { this.n++; if (!this.el) { this.el = document.createElement('div'); this.el.className = 'bilah-muat'; document.body.appendChild(this.el); } this.el.style.opacity = 1; this.el.style.width = '35%'; var e = this.el; setTimeout(function () { if (Muat.n) e.style.width = '75%'; }, 300); },
  selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) { var e = this.el; e.style.width = '100%'; setTimeout(function () { e.style.opacity = 0; e.style.width = '0'; }, 200); } }
};
var _tt;
function toast(msg, salah) { var t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; t.classList.toggle('salah', !!salah); t.hidden = false; clearTimeout(_tt); _tt = setTimeout(function () { t.hidden = true; }, salah ? 4200 : 2200); }

/* ------------------------------------------------ klien API */
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0,
  baca: function (a) { return a === 'batch' || (CC.A[a] && !CC.A[a].tulis); },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
  },
  _kirim: function (req, o, coba) {
    var self = this;
    if (MODE_DEMO) return Demo.kirim(req);
    var ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = this.baca(req.action);
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;   // TULIS tidak pernah diulang otomatis
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
  },
  hangatkan: function () {
    if (MODE_DEMO) return;
    try { var t = +sessionStorage.getItem('warm') || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem('warm', Date.now()); fetch(CFG.GAS_URL + '?w=app', { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ------------------------------------------------ Store: snapshot seluruh koleksi + indeks */
var Store = {
  k: {}, versi: '', hariIni: hariIni(), idx: {}, siap: false,
  pasang: function (snap) {
    this.k = snap.koleksi || {}; this.versi = snap.versi || ''; this.siap = true;
    CC.KOLEKSI_DATA.forEach(function (t) { if (!Store.k[t]) Store.k[t] = []; });
    if (!Store.k.__sampah) Store.k.__sampah = [];
    this.indeks(); this.simpanLokal();
  },
  indeks: function () {
    var s = this; s.idx = {};
    CC.KOLEKSI_DATA.forEach(function (t) { var pk = CC.SKEMA[t].pk, m = {}; s.k[t].forEach(function (r) { m[r[pk]] = r; }); s.idx[t] = m; });
    s._status = null;
  },
  get: function (t, id) { return (this.idx[t] || {})[id] || null; },
  all: function (t) { return this.k[t] || []; },
  terapkan: function (h) {
    if (!h) return;
    var s = this;
    Object.keys(h.ubah || {}).forEach(function (t) {
      if (!CC.SKEMA[t]) return; var pk = CC.SKEMA[t].pk; if (!s.k[t]) s.k[t] = [];
      var sampah = CC.SAMPAH_KOLEKSI.indexOf(t) > -1;
      h.ubah[t].forEach(function (r) {
        if (sampah) {   // baris yang masuk/keluar Sampah dipindah antara daftar utama dan Store.k.__sampah
          s.k.__sampah = (s.k.__sampah || []).filter(function (x) { return !(x.t === t && x.row[pk] === r[pk]); });
          if (r.dihapusPada) { s.k[t] = s.k[t].filter(function (x) { return x[pk] !== r[pk]; }); if (Sesi.principal() || r.dihapusOleh === (Sesi.me || {}).personId) s.k.__sampah.push({ t: t, row: r }); return; }
        }
        var i = s.k[t].findIndex(function (x) { return x[pk] === r[pk]; }); if (i > -1) s.k[t][i] = r; else s.k[t].push(r);
      });
    });
    Object.keys(h.hapus || {}).forEach(function (t) { if (!CC.SKEMA[t] || !s.k[t]) return; var pk = CC.SKEMA[t].pk, ids = h.hapus[t]; s.k[t] = s.k[t].filter(function (x) { return ids.indexOf(x[pk]) < 0; }); if (s.k.__sampah) s.k.__sampah = s.k.__sampah.filter(function (x) { return !(x.t === t && ids.indexOf(x.row[pk]) > -1); }); });
    if (h._versi) s.versi = h._versi;
    s.indeks(); s.simpanLokal();
  },
  status: function (p) {   // status proyek dihitung dari data (PRD §5.1), di-memo per versi indeks
    if (!this._status) this._status = {};
    return this._status[p.projectId] || (this._status[p.projectId] = CC.statusProyek(p, this.k, hariIni()));
  },
  kunciLokal: function () { return 'aos_snap_' + (Sesi.me ? Sesi.me.personId : '') + (MODE_DEMO ? '_demo' : ''); },
  simpanLokal: debounce(function () { try { localStorage.setItem(Store.kunciLokal(), JSON.stringify({ koleksi: Store.k, versi: Store.versi })); } catch (e) { try { sessionStorage.setItem(Store.kunciLokal(), JSON.stringify({ koleksi: Store.k, versi: Store.versi })); } catch (x) { } } }, 800),
  pulihkan: function () { try { var raw = localStorage.getItem(this.kunciLokal()) || sessionStorage.getItem(this.kunciLokal()); if (!raw) return false; this.pasang(JSON.parse(raw)); return true; } catch (e) { return false; } },
  hapusLokal: function () { try { Object.keys(localStorage).forEach(function (k) { if (/^aos_snap_/.test(k)) localStorage.removeItem(k); }); sessionStorage.clear(); } catch (e) { } },
  /* revalidasi diam: cek versi (murah), ambil snapshot hanya bila berubah */
  periksa: function (paksa) {
    if (!Sesi.token || Store._cek) return Promise.resolve();
    Store._cek = true;
    var p = paksa ? Promise.resolve({ versi: '__paksa__' }) : API.panggil('data.versi', {}, { diam: true });
    return p.then(function (v) {
      if (v.versi === Store.versi) return;
      return API.panggil('data.snapshot', paksa ? { _fresh: true } : {}, { diam: !paksa }).then(function (s) {
        var lama = hashData(Store.k); Store.pasang(s);
        if (hashData(Store.k) !== lama) Router.segarkanDiam();
      });
    }).catch(function () { }).then(function () { Store._cek = false; });
  }
};
/* tulis: 1 panggilan; hasil langsung diterapkan ke Store, lalu halaman digambar ulang tanpa kedip */
function T(action, payload, o) {
  return API.panggil(action, payload, o).then(function (h) { Store.terapkan(h); Router.segarkanDiam(); return h; });
}

/* ------------------------------------------------ sesi */
var Sesi = {
  token: '', me: null, boot: null,
  muat: function () { try { var o = JSON.parse(localStorage.getItem('aos_sesi' + (MODE_DEMO ? '_demo' : '')) || 'null'); if (o && o.token) { this.token = API.token = o.token; this.me = o.me; this.boot = o.boot; return true; } } catch (e) { } return false; },
  simpan: function (token, me, boot) { this.token = API.token = token; this.me = me; if (boot) this.boot = boot; try { localStorage.setItem('aos_sesi' + (MODE_DEMO ? '_demo' : ''), JSON.stringify({ token: this.token, me: this.me, boot: this.boot })); } catch (e) { } },
  simpanToken: function (t) { this.simpan(t, this.me, this.boot); },
  hapus: function () { this.token = API.token = ''; this.me = null; this.boot = null; try { localStorage.removeItem('aos_sesi' + (MODE_DEMO ? '_demo' : '')); } catch (e) { } Store.hapusLokal(); Store.k = {}; Store.siap = false; },
  berakhir: function (pesan) { if (!this.token) return; this.hapus(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', true); App.layarMasuk(); },
  principal: function () { return this.me && this.me.peran === 'principal'; }
};

/* ------------------------------------------------ modal, konfirmasi, formulir */
var Modal = {
  buka: function (o) {
    var t = document.createElement('div'); t.className = 'tirai';
    t.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><header><h3>' + esc(o.judul) + '</h3><button class="btn bulat" data-tutup aria-label="Tutup">' + ikon('x', 'k') + '</button></header><div class="badan">' + (o.isi || '') + '</div>' + (o.kaki === false ? '' : '<footer>' + (o.kaki || '<button class="btn" data-tutup>Tutup</button>') + '</footer>') + '</div>';
    document.body.appendChild(t);
    var m = { el: t, badan: t.querySelector('.badan'), tutup: function () { t.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); } };
    function esc_(e) { if (e.key === 'Escape') m.tutup(); }
    document.addEventListener('keydown', esc_);
    t.addEventListener('mousedown', function (e) { if (e.target === t) m.tutup(); });
    t.querySelectorAll('[data-tutup]').forEach(function (b) { b.onclick = m.tutup; });
    var f = t.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.tanpaFokus) setTimeout(function () { f.focus(); }, 30);
    if (o.siap) o.siap(m);
    return m;
  },
  konfirmasi: function (judul, pesan, label, bahaya) {
    return new Promise(function (ok) {
      var m = Modal.buka({ judul: judul, isi: '<p>' + esc(pesan) + '</p>', kaki: '<button class="btn" data-tidak>Batal</button><button class="btn ' + (bahaya ? 'bahaya' : 'utama') + '" data-ya>' + esc(label || 'Ya') + '</button>', saatTutup: function () { ok(false); } });
      m.el.querySelector('[data-tidak]').onclick = function () { m.tutup(); };
      m.el.querySelector('[data-ya]').onclick = function () { ok(true); ok = function () { }; m.tutup(); };
    });
  }
};
/* Formulir dari spesifikasi kolom: [{k, l, tipe, opsi, penuh, bantu, wajib}] */
function formHTML(spes, row) {
  row = row || {};
  return '<form class="form" novalidate>' + spes.map(function (f) {
    var v = row[f.k]; if (v === undefined || v === null) v = f.bawaan !== undefined ? f.bawaan : '';
    if (Array.isArray(v) && f.tipe !== 'multi') v = v.join(', ');
    var id = 'f_' + f.k, inp;
    if (f.tipe === 'textarea') inp = '<textarea id="' + id + '" name="' + f.k + '" rows="' + (f.baris || 3) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '>' + esc(v) + '</textarea>';
    else if (f.tipe === 'select') inp = '<select id="' + id + '" name="' + f.k + '">' + (f.opsi || []).map(function (o) { var ov = typeof o === 'object' ? o.v : o, ol = typeof o === 'object' ? o.l : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    else if (f.tipe === 'multi') { var pilih = CC.u.arr(v); inp = '<select id="' + id + '" name="' + f.k + '" multiple size="' + Math.min(6, Math.max(3, (f.opsi || []).length)) + '">' + (f.opsi || []).map(function (o) { return '<option value="' + esc(o.v) + '"' + (pilih.indexOf(o.v) > -1 ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select>'; }
    else if (f.tipe === 'cek') inp = '<label class="cek"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (CC.u.bool(v) ? ' checked' : '') + '> ' + esc(f.label2 || 'Ya') + '</label>';
    else inp = '<input id="' + id + '" name="' + f.k + '" type="' + (f.tipe || 'text') + '" value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.tipe === 'number' ? ' step="any"' : '') + ' autocomplete="off">';
    return '<div class="fld' + (f.penuh || f.tipe === 'textarea' ? ' penuh' : '') + '" data-k="' + f.k + '"><label for="' + id + '">' + esc(f.l) + (f.wajib ? ' *' : '') + '</label>' + inp + (f.bantu ? '<small class="bantu">' + esc(f.bantu) + '</small>' : '') + '<span class="salah" hidden></span></div>';
  }).join('') + '</form>';
}
function bacaForm(el, spes) {
  var o = {};
  spes.forEach(function (f) {
    var x = el.querySelector('[name="' + f.k + '"]'); if (!x) return;
    if (f.tipe === 'cek') o[f.k] = x.checked ? 'TRUE' : '';
    else if (f.tipe === 'multi') o[f.k] = Array.prototype.filter.call(x.options, function (op) { return op.selected; }).map(function (op) { return op.value; });
    else if (f.tipe === 'daftar') o[f.k] = CC.u.arr(x.value);
    else if (f.tipe === 'number') o[f.k] = x.value === '' ? '' : Number(x.value);
    else o[f.k] = x.value.trim();
  });
  return o;
}
function tandaiGalat(el, fields) {
  el.querySelectorAll('.fld').forEach(function (f) { f.classList.remove('galat'); var s = f.querySelector('.salah'); if (s) s.hidden = true; });
  var pertama = null;
  Object.keys(fields || {}).forEach(function (k) { var f = el.querySelector('.fld[data-k="' + k + '"]'); if (!f) return; f.classList.add('galat'); var s = f.querySelector('.salah'); s.textContent = fields[k]; s.hidden = false; if (!pertama) pertama = f; });
  if (pertama) { var i = pertama.querySelector('input,select,textarea'); if (i) i.focus(); }
  return !!pertama;
}
/* Modal formulir lengkap: simpan → 1 panggilan → Store diperbarui → tutup */
function formModal(o) {
  var m = Modal.buka({ judul: o.judul, lebar: o.lebar, isi: (o.atas || '') + formHTML(o.spes, o.row) + (o.bawah || ''),
    kaki: (o.hapus ? '<button class="btn bahaya" data-hapus style="margin-right:auto">' + ikon('hapus', 'k') + ' ' + esc(o.labelHapus || 'Hapus') + '</button>' : '') + '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>' + esc(o.labelSimpan || 'Simpan') + '</button>' });
  var form = m.el.querySelector('form'), tombol = m.el.querySelector('[data-simpan]');
  function kirim(e) {
    if (e) e.preventDefault();
    var data = bacaForm(form, o.spes), wajib = {};
    o.spes.forEach(function (f) { if (f.wajib && !String(data[f.k] || '').trim()) wajib[f.k] = 'Wajib diisi.'; });
    if (tandaiGalat(form, wajib)) return;
    tombol.classList.add('sibuk');
    Promise.resolve(o.simpan(data)).then(function (h) { m.tutup(); if (o.pesan !== false) toast((h && h.info) || o.pesan || 'Tersimpan ✓'); if (o.selesai) o.selesai(h); },
      function (er) { tombol.classList.remove('sibuk'); if (!tandaiGalat(form, er.fields)) toast(er.message, true); else toast(er.message, true); });
  }
  form.addEventListener('submit', kirim); tombol.onclick = kirim;
  if (o.hapus) m.el.querySelector('[data-hapus]').onclick = function () { Modal.konfirmasi(o.labelHapus || 'Hapus', o.tanyaHapus || 'Hapus data ini?', o.labelHapus || 'Hapus', true).then(function (ya) { if (!ya) return; Promise.resolve(o.hapus()).then(function () { m.tutup(); toast('Selesai ✓'); }, function (er) { toast(er.message, true); }); }); };
  if (o.siap) o.siap(m, form);
  return m;
}

/* ------------------------------------------------ grafik SVG (tanpa pustaka) */
var Grafik = {
  batang: function (data, o) {   // data: [{l, v, sorot, tip}]
    o = o || {}; var W = o.w || 520, H = o.h || 200, pad = 26, max = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.v; }))), bw = Math.min(16, (W - 20) / data.length * .38), gap = (W - 20) / data.length;
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik batang') + '">';
    data.forEach(function (d, i) {
      var x = 10 + gap * i + gap / 2, h = Math.max(d.v ? 6 : 2, (H - pad - 30) * d.v / max), y = H - pad - h;
      s += '<rect x="' + (x - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="' + bw / 2 + '" fill="' + (d.sorot ? 'var(--sorot)' : (d.v ? 'var(--ink)' : 'var(--garis-2)')) + '" data-tip="' + esc(d.tip || (d.l + ': ' + d.v)) + '"/>';
      s += '<text x="' + x + '" y="' + (H - 6) + '" text-anchor="middle"' + (d.sorot ? ' style="font-weight:700;fill:var(--ink)"' : '') + '>' + esc(d.l) + '</text>';
      if (d.sorot && d.v) s += '<g><rect x="' + (x - 44) + '" y="' + (y - 30) + '" width="88" height="22" rx="11" fill="var(--gelap)"/><text x="' + x + '" y="' + (y - 15) + '" text-anchor="middle" style="fill:#fff;font-weight:600">' + d.v + ' aktivitas</text></g>';
    });
    return s + '</svg>';
  },
  bertumpuk: function (data, seri, o) {   // data: [{l, nilai:{seri:v}}], seri: [{k, l, warna}]
    o = o || {}; var W = o.w || 620, H = o.h || 240, pad = 40, max = 1;
    data.forEach(function (d) { var t = 0; seri.forEach(function (s) { t += d.nilai[s.k] || 0; }); max = Math.max(max, t); });
    var gap = (W - 60) / Math.max(1, data.length), bw = Math.min(34, gap * .6);
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + (H + 26) + '" role="img" aria-label="' + esc(o.label || 'Grafik batang bertumpuk') + '">';
    for (var g = 0; g <= 4; g++) { var gy = H - pad - (H - pad - 10) * g / 4; s += '<line class="sumbu" x1="40" x2="' + W + '" y1="' + gy + '" y2="' + gy + '"/><text x="34" y="' + (gy + 4) + '" text-anchor="end">' + Math.round(max * g / 4) + '</text>'; }
    data.forEach(function (d, i) {
      var x = 50 + gap * i + gap / 2, y = H - pad;
      seri.forEach(function (sr) { var v = d.nilai[sr.k] || 0; if (!v) return; var h = (H - pad - 10) * v / max; y -= h; s += '<rect x="' + (x - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + h + '" fill="' + sr.warna + '" data-tip="' + esc(d.l + ' · ' + sr.l + ': ' + v) + '"/>'; });
      s += '<text x="' + x + '" y="' + (H - pad + 16) + '" text-anchor="middle">' + esc(String(d.l).slice(0, 12)) + '</text>';
    });
    var lx = 50; seri.forEach(function (sr) { s += '<rect x="' + lx + '" y="' + (H + 8) + '" width="12" height="12" rx="3" fill="' + sr.warna + '"/><text x="' + (lx + 16) + '" y="' + (H + 18) + '">' + esc(sr.l) + '</text>'; lx += 26 + sr.l.length * 6.6; });
    return s + '</svg>';
  },
  garis: function (titik, o) {   // titik: [{l, v}]  v 0..maks
    o = o || {}; var W = o.w || 620, H = o.h || 220, pad = 36, max = o.maks || Math.max(1, Math.max.apply(null, titik.map(function (t) { return t.v; })));
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik garis') + '">';
    for (var g = 0; g <= 4; g++) { var gy = H - pad - (H - pad - 10) * g / 4; s += '<line class="sumbu" x1="40" x2="' + W + '" y1="' + gy + '" y2="' + gy + '"/><text x="34" y="' + (gy + 4) + '" text-anchor="end">' + Math.round(max * g / 4) + '</text>'; }
    if (!titik.length) return s + '</svg>';
    var dx = titik.length > 1 ? (W - 70) / (titik.length - 1) : 0, pts = titik.map(function (t, i) { return [50 + dx * i, H - pad - (H - pad - 10) * t.v / max]; });
    s += '<polyline fill="none" stroke="var(--aksen)" stroke-width="2.5" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/>';
    pts.forEach(function (p, i) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--kartu)" stroke="var(--aksen)" stroke-width="2" data-tip="' + esc(titik[i].l + ': ' + titik[i].v) + '"/>'; if (titik.length <= 12 || i % Math.ceil(titik.length / 12) === 0) s += '<text x="' + p[0] + '" y="' + (H - pad + 16) + '" text-anchor="middle">' + esc(titik[i].l) + '</text>'; });
    return s + '</svg>';
  },
  cincin: function (pct, ukuran) {
    ukuran = ukuran || 50; var r = ukuran / 2 - 4, k = 2 * Math.PI * r;
    return '<div class="cincin" style="width:' + ukuran + 'px;height:' + ukuran + 'px"><svg width="' + ukuran + '" height="' + ukuran + '"><circle cx="' + ukuran / 2 + '" cy="' + ukuran / 2 + '" r="' + r + '" fill="none" stroke="var(--garis-2)" stroke-width="4"/><circle cx="' + ukuran / 2 + '" cy="' + ukuran / 2 + '" r="' + r + '" fill="none" stroke="var(--aksen)" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (k * pct / 100) + ' ' + k + '"/></svg><span>' + pct + '%</span></div>';
  }
};
/* tooltip global untuk elemen ber-data-tip */
document.addEventListener('mouseover', function (e) {
  var el = e.target.closest && e.target.closest('[data-tip]'), t = document.querySelector('.tooltip');
  if (!el) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement('div'); t.className = 'tooltip'; document.body.appendChild(t); }
  t.textContent = el.getAttribute('data-tip'); var r = el.getBoundingClientRect();
  t.style.left = Math.min(innerWidth - 220, Math.max(8, r.left + r.width / 2 - 40)) + 'px'; t.style.top = Math.max(8, r.top - 34) + 'px';
});

/* ------------------------------------------------ kalender bulan berjalan */
function kalenderHTML(th, bl, tandai, kini) {
  var awal = new Date(th, bl, 1), mulai = (awal.getDay() + 6) % 7, jml = new Date(th, bl + 1, 0).getDate(), sebelum = new Date(th, bl, 0).getDate();
  var s = '<div class="kal">' + ['S', 'S', 'R', 'K', 'J', 'S', 'M'].map(function (h) { return '<div class="h">' + h + '</div>'; }).join('');
  for (var i = 0; i < 42; i++) {
    var n = i - mulai + 1, luar = n < 1 || n > jml, d = luar ? (n < 1 ? sebelum + n : n - jml) : n;
    var iso = luar ? '' : th + '-' + ('0' + (bl + 1)).slice(-2) + '-' + ('0' + d).slice(-2);
    if (i >= 35 && n > jml) break;
    var ada = iso && tandai[iso];
    s += '<div class="t' + (luar ? ' luar' : '') + (iso === kini ? ' kini' : '') + (ada ? ' ada' : '') + '"' + (ada ? ' data-tip="' + esc(ada.join(' · ')) + '" data-tgl="' + iso + '"' : '') + '>' + d + '</div>';
  }
  return s + '</div>';
}

/* ------------------------------------------------ tabel dengan urut, saring, paginasi */
function tabelHTML(kolom, baris, o) {
  o = o || {};
  if (!baris.length) return '<div class="kosong">' + ikon('doc') + '<div>' + esc(o.kosong || 'Belum ada data.') + '</div></div>';
  var hal = o.hal || 0, per = o.per || 50, total = baris.length, potong = baris.slice(hal * per, hal * per + per);
  var s = '<div class="tblwrap"><table class="tbl"><thead><tr>' + kolom.map(function (k, i) { return '<th data-urut="' + i + '">' + esc(k.l) + (o.urut === i ? (o.turun ? ' ↓' : ' ↑') : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
  potong.forEach(function (r) { s += '<tr' + (o.klik ? ' class="klik" data-id="' + esc(o.klik(r)) + '"' : '') + '>' + kolom.map(function (k) { return '<td' + (k.pendek ? ' class="pendek"' : '') + '>' + (k.h ? k.h(r) : esc(r[k.k])) + '</td>'; }).join('') + '</tr>'; });
  s += '</tbody></table></div>';
  if (total > per) s += '<div class="paginasi">' + (hal * per + 1) + '–' + Math.min(total, hal * per + per) + ' dari ' + total + ' <button class="btn kecil" data-hal="' + (hal - 1) + '"' + (hal ? '' : ' disabled') + '>' + ikon('kiri', 'k') + '</button><button class="btn kecil" data-hal="' + (hal + 1) + '"' + ((hal + 1) * per >= total ? ' disabled' : '') + '>' + ikon('kanan', 'k') + '</button></div>';
  return s;
}

/* ------------------------------------------------ ekspor: XLSX (tanpa pustaka), CSV, JSON, Markdown, cetak PDF */
var Ekspor = {
  unduh: function (nama, isi, tipe) { var b = isi instanceof Blob ? isi : new Blob([isi], { type: tipe || 'application/octet-stream' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); },
  csv: function (kolom, baris) { var q = function (v) { v = v === undefined || v === null ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return '﻿' + [kolom.map(function (k) { return q(k.l || k); })].concat(baris.map(function (r) { return kolom.map(function (k) { return q(k.v ? k.v(r) : r[k.k || k]); }); })).map(function (r) { return r.join(','); }).join('\r\n'); },
  /* XLSX minimal: ZIP 'stored' + SpreadsheetML; satu atau beberapa sheet */
  xlsx: function (sheets) {
    var enc = new TextEncoder(), files = [], xmlEsc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
    var col = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    sheets.forEach(function (sh, si) {
      var rows = [sh.kolom.map(function (k) { return k.l || k; })].concat(sh.baris.map(function (r) { return sh.kolom.map(function (k) { var v = k.v ? k.v(r) : r[k.k || k]; return v === undefined || v === null ? '' : (typeof v === 'object' ? JSON.stringify(v) : v); }); }));
      var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rows.map(function (r, ri) {
        return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) { var ref = col(ci) + (ri + 1); return typeof v === 'number' && isFinite(v) ? '<c r="' + ref + '"><v>' + v + '</v></c>' : '<c r="' + ref + '" t="inlineStr"' + (ri === 0 ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xmlEsc(String(v).slice(0, 32000)) + '</t></is></c>'; }).join('') + '</row>';
      }).join('') + '</sheetData></worksheet>';
      files.push(['xl/worksheets/sheet' + (si + 1) + '.xml', x]);
    });
    files.push(['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>']);
    files.push(['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
    files.push(['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + xmlEsc(String(s.nama).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>']);
    files.push(['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
    files.push(['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
    return new Blob([Ekspor._zip(files.map(function (f) { return [f[0], enc.encode(f[1])]; }))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  },
  _crcT: null,
  _crc: function (b) { var t = Ekspor._crcT; if (!t) { t = Ekspor._crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } } var crc = -1; for (var i = 0; i < b.length; i++) crc = (crc >>> 8) ^ t[(crc ^ b[i]) & 255]; return (crc ^ -1) >>> 0; },
  _zip: function (files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; } function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f[0]), data = f[1], crc = Ekspor._crc(data);
      var lh = [].concat(u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(33), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0));
      parts.push(new Uint8Array(lh), nm, data);
      central.push([[].concat(u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(33), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off)), nm]);
      off += lh.length + nm.length + data.length;
    });
    var cdSize = 0; central.forEach(function (c) { parts.push(new Uint8Array(c[0]), c[1]); cdSize += c[0].length + c[1].length; });
    parts.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(off), u16(0))));
    return new Blob(parts);
  },
  cetak: function (judul, html) {
    var w = window.open('', '_blank'); if (!w) { toast('Izinkan pop-up untuk mencetak/PDF.', true); return; }
    w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(judul) + '</title><link rel="stylesheet" href="' + new URL('css/style.css', location.href).href + '"><style>body{background:#fff;padding:24px}.kartu{margin-bottom:16px}h1{font-size:22px;margin-bottom:4px}</style></head><body data-tema="' + (document.documentElement.getAttribute('data-tema') || 'sage') + '"><h1>' + esc(judul) + '</h1><p class="meta">Dicetak dari KELINDAN, ' + tgl(hariIni()) + '</p>' + html + '<script>setTimeout(function(){print()},400)<\/script></body></html>');
    w.document.close();
  }
};

/* ------------------------------------------------ nama-nama ramah */
function namaOrang(id) { var p = Store.get('people', id); return p ? p.nama : (id || ''); }
function namaProyek(id) { var p = Store.get('projects', id); return p ? (p.singkatan || p.nama) : (id || ''); }
function tugasProyek(pid) { return Store.all('tasks').filter(function (t) { return t.projectId === pid; }); }
function persenSelesai(pid) { var t = tugasProyek(pid); return persen(t.filter(function (x) { return x.status === 'Selesai'; }).length, t.length); }
function checkpointTerakhir(pid) { return urutkan(Store.all('checkpoints').filter(function (c) { return c.projectId === pid; }), function (c) { return c.tanggal + c.dibuat; }, true)[0] || null; }
function meta(pid, kunci) { var m = Store.all('project_meta').filter(function (x) { return x.projectId === pid && x.kunci === kunci; })[0]; return m || null; }
var IKON_JENIS = { riset: ['flask', 'p2'], pengajaran: ['buku', 'p1'], konsultansi: ['doc', 'p3'], 'pengembangan diri': ['lampu', 'p2'], tim: ['team', 'p1'] };
