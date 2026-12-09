/* ============================================================================
 * KELINDAN · impor-center.js (v1.4.0) · Import Center, ekspor standar, riwayat perubahan,
 * dan gerbang migrasi di halaman Pengaturan (PRD draf 2.3 Bab 5).
 * Semua keputusan (deteksi baris sama, cek relasi, hak akses, penyaringan data pribadi) diambil
 * di server lewat aksi impor.* dan ekspor.paket. Berkas ini hanya membaca berkas, menampilkan
 * pratinjau, dan meneruskan baris yang dicentang.
 * ==========================================================================*/
var ImporCenter = (function () {
  var STATUS = ['Baru', 'Ubah', 'Sama', 'Galat', 'Ganda', 'Lewat', 'Hapus'];
  var KELAS = { Baru: 's-aktif', Ubah: 's-berjalan', Sama: 's-arsip', Galat: 's-kritis', Ganda: 's-menunggu', Lewat: 's-arsip', Hapus: 's-melambat' };
  var MODE = [
    { v: 'Create', l: 'Create (bawaan)', d: 'Hanya membuat baris baru. Baris yang sudah ada di KELINDAN dilewati.' },
    { v: 'Update', l: 'Update', d: 'Mengubah baris lama yang cocok. Hanya kolom yang terisi di berkas yang diubah; kolom kosong tidak menghapus isi lama. Baris baru dilewati.' },
    { v: 'Append', l: 'Append', d: 'Menambah baris anak (mis. milestone, tugas) pada induk yang sudah ada di KELINDAN.' },
    { v: 'Replace', l: 'Replace (hati-hati)', d: 'Mengganti seluruh baris anak dalam lingkup induk yang ada di berkas. Cadangan otomatis dibuat lebih dulu dan impor dapat dibatalkan.' }
  ];
  var st = { paket: null, hasil: null, lewati: {}, saring: '' }, siap = null;   // siap: templat + mode pilihan dari External AI Workflow (v1.11.0)

  function pil(s) { return '<span class="pil ' + (KELAS[s] || '') + '">' + esc(s) + '</span>'; }
  function labelKoleksi(t) { return (CC.SKEMA[t] || {}).label || t; }

  /* ------------------------------------------------ kartu HTML (dipanggil halaman Pengaturan) */
  function kartuHTML() {
    var tp = Object.keys(CC.TEMPLAT).map(function (k) { return '<option value="' + k + '">' + esc(CC.TEMPLAT[k].label) + '</option>'; }).join('');
    var h = '<div class="kartu" data-k-impor><div class="judul-bag"><h2>Import Center</h2></div>' +
      '<p class="meta">Satu pintu impor untuk semua data. Alurnya: pilih templat, unggah atau tempel berkas, klik <b>Periksa</b> (belum menulis apa pun), centang baris yang disetujui, lalu <b>Simpan</b>. Setiap impor tercatat dan dapat dibatalkan selama barisnya belum diubah.</p>' +
      '<div class="form" style="grid-template-columns:1fr">' +
      '<div class="fld"><label for="iTemplat">Templat</label><select id="iTemplat">' + tp + '</select><small class="bantu" data-ket-templat></small></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn kecil" data-salin-prompt>' + ikon('ai', 'k') + ' Salin prompt untuk AI eksternal</button><button class="btn kecil" data-contoh>' + ikon('unduh', 'k') + ' Unduh kerangka paket</button></div>' +
      '<div class="fld"><label for="iBerkas">Berkas (JSON, CSV, Excel, atau ZIP)</label><input id="iBerkas" type="file" accept=".json,.csv,.xlsx,.zip,application/json,text/csv"></div>' +
      '<div class="fld"><label for="iTempel">atau tempel teks JSON dari AI eksternal</label><textarea id="iTempel" rows="3" placeholder="{ &quot;app&quot;: &quot;KELINDAN&quot;, &quot;format&quot;: &quot;pertukaran&quot;, … }"></textarea></div>' +
      '<details><summary class="meta" style="cursor:pointer">Pilihan untuk berkas lama dan CSV</summary><div class="form" style="grid-template-columns:1fr;margin-top:8px">' +
      '<div class="fld"><label for="iFormat">Format berkas JSON</label><select id="iFormat"><option value="auto">Deteksi otomatis</option><option value="aos">Paket atau ekspor KELINDAN</option><option value="notebook">Research Notebook skema 2 (riset, topik, asdos)</option><option value="peta">Daftar paper (mis. Peta &amp; Tracking Paper)</option></select></div>' +
      '<div class="fld"><label for="iTaut">Tautkan paper dari daftar paper ke proyek (opsional)</label><select id="iTaut">' + opsiProyek(true).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join('') + '</select></div>' +
      '<div class="fld"><label for="iTujuan">Koleksi tujuan untuk CSV atau Excel</label><select id="iTujuan"></select><small class="bantu">Bila nama berkas sama dengan nama koleksi (mis. tasks.csv), koleksi dipilih otomatis.</small></div></div></details>' +
      '<div class="fld"><label for="iMode">Mode impor</label><select id="iMode">' + MODE.map(function (m) { return '<option value="' + m.v + '">' + esc(m.l) + '</option>'; }).join('') + '</select><small class="bantu" data-ket-mode></small></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" data-periksa>' + ikon('search', 'k') + ' Periksa</button><button class="btn utama" data-simpan-impor disabled>Simpan yang dicentang</button></div>' +
      '<div data-hasil-impor style="margin-top:12px"></div>' +
      '<div class="judul-bag" style="margin-top:18px"><h3>Riwayat impor</h3><button class="btn kecil" data-muat-riwayat-impor>' + ikon('segar', 'k') + ' Muat</button></div><div data-riwayat-impor><div class="kosong" style="padding:10px">Klik Muat untuk melihat riwayat impor.</div></div></div>';
    h += '<div class="g2"><div class="kol"><div class="kartu" data-k-ekspor><div class="judul-bag"><h2>Ekspor standar</h2></div>' +
      '<p class="meta">Menghasilkan paket pertukaran yang bisa diolah di AI eksternal lalu diimpor kembali dengan mode Update. Paket bawaan <b>tidak</b> memuat nama lengkap, NIM dan nilai per mahasiswa, kunci jawaban, surel, maupun nomor telepon.</p>' +
      '<div class="form" style="grid-template-columns:1fr"><div class="fld"><label for="eProyek">Lingkup</label><select id="eProyek">' + opsiProyek(true).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.v ? o.l : 'Semua data') + '</option>'; }).join('') + '</select></div>' +
      '<details><summary class="meta" style="cursor:pointer">Pilih koleksi (bawaan: semua)</summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:4px;margin-top:8px">' + CC.KOLEKSI_DATA.map(function (t) { return '<label class="cek"><input type="checkbox" data-e-kol="' + t + '" checked> ' + esc(labelKoleksi(t)) + '</label>'; }).join('') + '</div></details>' +
      '<label class="cek"><input type="checkbox" id="ePribadi"> Sertakan data pribadi (nama lengkap, NIM, nilai per mahasiswa, surel, telepon)</label>' +
      '<label class="cek"><input type="checkbox" id="eKunci"> Sertakan kunci jawaban asesmen</label></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn utama" data-e="json">' + ikon('unduh', 'k') + ' Paket JSON</button><button class="btn" data-e="xlsx">' + ikon('unduh', 'k') + ' Excel</button><button class="btn" data-e="csv">' + ikon('unduh', 'k') + ' CSV (ZIP)</button><button class="btn" data-e="md">' + ikon('unduh', 'k') + ' Ringkasan Markdown</button></div></div></div>';
    h += '<div class="kol"><div class="kartu" data-k-riwayat><div class="judul-bag"><h2>Riwayat perubahan</h2></div><p class="meta">Nilai lama dan nilai baru per kolom sejak v1.4.0. Kolom data pribadi hanya ditandai berubah, nilainya tidak disimpan.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="saring" data-r-id placeholder="ID baris, mis. TSK0012" style="flex:1;min-width:140px;max-width:none" aria-label="ID baris"><select class="saring" data-r-kol aria-label="Koleksi"><option value="">Semua koleksi</option>' + CC.KOLEKSI_DATA.map(function (t) { return '<option value="' + t + '">' + esc(labelKoleksi(t)) + '</option>'; }).join('') + '</select><button class="btn" data-r-muat>' + ikon('search', 'k') + ' Tampilkan</button></div><div data-r-hasil style="margin-top:10px"></div></div></div></div>';
    return h;
  }
  function gerbangHTML() {
    return '<div data-gerbang style="margin-top:12px"><div class="judul-bag"><h3>Gerbang migrasi</h3><button class="btn kecil" data-cek-gerbang>' + ikon('cek', 'k') + ' Periksa</button></div><div data-gerbang-isi><p class="meta">Sebelum memindahkan data modul ke struktur baru: (1) ada cadangan penuh, (2) cadangan itu lulus uji pulih ("Pindai pulih"), (3) integritas tanpa galat.</p></div></div>';
  }

  /* ------------------------------------------------ membaca berkas → paket */
  function namaKoleksi(nama) { var n = String(nama || '').split('/').pop().replace(/\.[^.]+$/, '').replace(/_\d{4}-\d{2}-\d{2}$/, ''); return CC.SKEMA[n] && CC.KOLEKSI_DATA.indexOf(n) > -1 ? n : ''; }
  function bungkus(koleksi, info) {
    return { app: 'KELINDAN', format: 'pertukaran', versiFormat: CC.FORMAT_PAKET, versiSkema: CC.VERSI_SKEMA, modul: info.modul || 'umum', templat: info.templat, sumber: info.sumber, dibuat: new Date().toISOString(), koleksi: koleksi, catatan: info.catatan || [] };
  }
  function dariJson(m, el, sumber) {
    if (m && m.koleksi && typeof m.koleksi === 'object') return { paket: m, format: m.format === 'pertukaran' ? 'Paket pertukaran KELINDAN' : 'Ekspor KELINDAN lama (v1.3.0 atau sebelumnya)', catatan: [] };
    var h = ImporNotebook.siapkan(m, el.querySelector('#iFormat').value, { tautkanKe: el.querySelector('#iTaut').value, hariIni: hariIni(), papersAda: Store.all('papers'), konsepAda: Store.all('concepts') });
    return { paket: bungkus(h.koleksi, { templat: 'umum', sumber: sumber + ' (' + h.format + ')', catatan: h.catatan }), format: h.format + (h.rekon ? ' · ' + h.rekon : ''), catatan: h.catatan };
  }
  function dariTabel(tabel, nama, el) {
    var t = namaKoleksi(nama) || el.querySelector('#iTujuan').value, k = {};
    k[t] = tabel.baris;
    return { paket: bungkus(k, { templat: el.querySelector('#iTemplat').value, sumber: nama }), format: 'Tabel ' + (tabel.sumber || nama) + ' → koleksi ' + t + ' (' + tabel.baris.length + ' baris)', catatan: [] };
  }
  function bacaZip(u8, nama, el) {
    var ent = BacaBerkas.zipDaftar(u8).filter(function (e) { return !/\/$/.test(e.nama) && !/__MACOSX/.test(e.nama); }), dec = new TextDecoder('utf-8');
    if (!ent.some(function (e) { return /\.(json|csv)$/i.test(e.nama); }) && ent.some(function (e) { return /^xl\//.test(e.nama); })) return BacaBerkas.xlsx(u8).then(function (tb) { return dariTabel(tb, nama, el); });
    var paket = null, koleksi = {}, catatan = [];
    return ent.reduce(function (p, e) {
      return p.then(function () {
        if (!/\.(json|csv)$/i.test(e.nama)) { catatan.push('Berkas ' + e.nama + ' di dalam ZIP dilewati (bukan JSON/CSV).'); return; }
        return BacaBerkas.zipAmbil(u8, e).then(function (b) {
          var teks = dec.decode(b);
          if (/\.json$/i.test(e.nama)) {
            var j = JSON.parse(teks);
            if (/(^|\/)paket\.json$/i.test(e.nama) || (j && j.koleksi)) { paket = paket || j; if (j.koleksi) Object.keys(j.koleksi).forEach(function (t) { koleksi[t] = (koleksi[t] || []).concat(j.koleksi[t] || []); }); }
            else if (Array.isArray(j) && namaKoleksi(e.nama)) koleksi[namaKoleksi(e.nama)] = (koleksi[namaKoleksi(e.nama)] || []).concat(j);
            else catatan.push('Berkas ' + e.nama + ' tidak dikenali dan dilewati.');
          } else {
            var t = namaKoleksi(e.nama); if (!t) { catatan.push('Berkas ' + e.nama + ': nama tidak sama dengan koleksi mana pun, dilewati.'); return; }
            koleksi[t] = (koleksi[t] || []).concat(BacaBerkas.csv(teks).baris);
          }
        });
      });
    }, Promise.resolve()).then(function () {
      var dasar = paket || bungkus({}, { templat: el.querySelector('#iTemplat').value, sumber: nama });
      dasar = Object.assign({}, dasar, { koleksi: koleksi, catatan: CC.u.arr(dasar.catatan).concat(catatan) });
      return { paket: dasar, format: 'ZIP ' + nama + ' (' + Object.keys(koleksi).length + ' koleksi)', catatan: catatan };
    });
  }
  function bacaMasukan(el) {
    var f = el.querySelector('#iBerkas').files[0], teks = el.querySelector('#iTempel').value.trim();
    if (!f && !teks) return Promise.reject(new Error('Pilih berkas atau tempel teks JSON dulu.'));
    if (!f) return Promise.resolve().then(function () { var j = ambilJson(teks); return dariJson(j, el, 'teks tempel'); });
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    if (ext === 'json') return f.text().then(function (t) { return dariJson(ambilJson(t), el, f.name); });
    if (ext === 'zip') return f.arrayBuffer().then(function (b) { return bacaZip(new Uint8Array(b), f.name, el); });
    return BacaBerkas.baca(f).then(function (tb) { return dariTabel(tb, f.name, el); });
  }
  function ambilJson(t) {   // jawaban AI kadang dibungkus ```json … ```
    var s = String(t).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    try { return JSON.parse(s); } catch (e) { throw new Error('Teks bukan JSON yang sah: ' + e.message); }
  }

  /* ------------------------------------------------ pratinjau */
  function hasilHTML(r, info) {
    var m = r.meta || {}, ks = Object.keys(r.ringkasan || {});
    var h = '<div class="catatan"><b>Terdeteksi:</b> ' + esc(info.format) + ' · templat <b>' + esc(m.templat || 'umum') + '</b> · sumber ' + esc(m.sumber || CC.KOSONG) + (m.versiSkema ? ' · skema v' + esc(m.versiSkema) : '') + ' · mode <b>' + esc(r.mode) + '</b></div>';
    var cat = (r.catatan || []).concat(m.catatan || []);
    Object.keys(r.kolomAsing || {}).forEach(function (t) { cat.push('Kolom tidak dikenal di ' + t + ' (tidak diimpor): ' + r.kolomAsing[t].join(', ')); });
    if (cat.length) h += '<div class="catatan peringatan" style="margin-top:8px"><b>Perlu dicek:</b><ul style="margin:6px 0 0;padding-left:18px">' + cat.slice(0, 30).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + (cat.length > 30 ? '<li>… dan ' + (cat.length - 30) + ' catatan lain</li>' : '') + '</ul></div>';
    if (!ks.length) return h + '<div class="kosong" style="padding:12px">Tidak ada baris yang dapat diproses.</div>';
    h += '<div class="tblwrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Koleksi</th>' + STATUS.map(function (s) { return '<th>' + s + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ks.map(function (t) { return '<tr><td>' + esc(labelKoleksi(t)) + '</td>' + STATUS.map(function (s) { var n = r.ringkasan[t][s]; return '<td>' + (n ? '<b>' + n + '</b>' : '<span class="meta">0</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px" data-saring-status><button class="btn kecil' + (st.saring ? '' : ' utama') + '" data-s="">Semua (' + r.baris.length + ')</button>' + STATUS.filter(function (s) { return r.total[s]; }).map(function (s) { return '<button class="btn kecil' + (st.saring === s ? ' utama' : '') + '" data-s="' + s + '">' + s + ' (' + r.total[s] + ')</button>'; }).join('') + '</div>';
    var rows = r.baris.filter(function (b) { return !st.saring || b.status === st.saring; }), maks = 400;
    h += '<div class="tblwrap" style="margin-top:8px;max-height:420px;overflow:auto"><table class="tbl"><thead><tr><th><span class="sr-only">Simpan</span></th><th>Status</th><th>Koleksi</th><th>ID</th><th>Baris</th><th>Keterangan</th></tr></thead><tbody>' +
      rows.slice(0, maks).map(function (b) {
        var bisa = b.status === 'Baru' || b.status === 'Ubah' || b.status === 'Hapus' || (b.status === 'Lewat' && st.lewati[b.kunci]);
        var ket = b.alasan || (b.status === 'Ubah' ? 'Kolom berubah: ' + b.kolom.join(', ') : b.status === 'Baru' ? 'Kolom terisi: ' + b.kolom.slice(0, 8).join(', ') + (b.kolom.length > 8 ? ', …' : '') : '');
        return '<tr><td>' + (bisa ? '<input type="checkbox" data-b="' + esc(b.kunci) + '"' + (st.lewati[b.kunci] ? '' : ' checked') + ' aria-label="Simpan baris ' + esc(b.label) + '">' : '') + '</td><td>' + pil(b.status) + '</td><td><small>' + esc(b.t) + '</small></td><td><small>' + esc(b.id || b.ref || '') + '</small></td><td style="white-space:normal;max-width:260px">' + (b.label ? esc(b.label) : nilai('')) + '</td><td style="white-space:normal;max-width:360px"><small>' + esc(ket) + '</small></td></tr>';
      }).join('') + '</tbody></table></div>' + (rows.length > maks ? '<p class="meta">Menampilkan ' + maks + ' dari ' + rows.length + ' baris. Saring per status untuk melihat sisanya.</p>' : '') + (r.terpotong ? '<p class="meta">Pratinjau dipotong: ' + r.terpotong + ' baris di paket.</p>' : '');
    var n = r.total.Baru + r.total.Ubah + r.total.Hapus;
    h += '<p class="meta" style="margin-top:8px">Akan disimpan: <b>' + r.total.Baru + '</b> baru, <b>' + r.total.Ubah + '</b> diubah' + (r.total.Hapus ? ', <b>' + r.total.Hapus + '</b> diganti (dihapus, tersimpan di jurnal impor dan cadangan)' : '') + '. Baris Galat, Ganda, Sama, dan Lewat tidak disimpan.' + (n ? '' : ' <b>Tidak ada yang akan disimpan.</b>') + '</p>';
    return h;
  }

  /* ------------------------------------------------ pemasangan */
  function pasang(el, ctx) {
    var q = function (s) { return el.querySelector(s); }; if (!q('[data-k-impor]')) return;
    var info = null, wadah = q('[data-hasil-impor]'), bSimpan = q('[data-simpan-impor]');
    function isiTujuan() { var tp = CC.TEMPLAT[q('#iTemplat').value] || CC.TEMPLAT.umum; q('#iTujuan').innerHTML = tp.koleksi.map(function (t) { return '<option value="' + t + '">' + esc(t + ' · ' + labelKoleksi(t)) + '</option>'; }).join(''); q('[data-ket-templat]').textContent = 'Koleksi: ' + tp.koleksi.join(', ') + '. Baris dianggap sama bila cocok menurut ' + tp.kunci + '.'; }
    function ketMode() { var m = MODE.filter(function (x) { return x.v === q('#iMode').value; })[0]; q('[data-ket-mode]').textContent = m ? m.d : ''; }
    if (siap) { if (CC.TEMPLAT[siap.templat]) q('#iTemplat').value = siap.templat; if (siap.mode) q('#iMode').value = siap.mode; siap = null; setTimeout(function () { var k = q('[data-k-impor]'); if (k && k.scrollIntoView) k.scrollIntoView({ block: 'start' }); }, 60); }
    isiTujuan(); ketMode();
    q('#iTemplat').onchange = function () { isiTujuan(); batal(); };
    q('#iMode').onchange = function () { ketMode(); if (st.paket) periksa(); };
    ['#iBerkas', '#iTempel', '#iFormat', '#iTaut', '#iTujuan'].forEach(function (s) { q(s).addEventListener('change', batal); });
    function batal() { st.paket = null; st.hasil = null; st.lewati = {}; st.saring = ''; bSimpan.disabled = true; wadah.innerHTML = ''; }
    function gambar() {
      wadah.innerHTML = hasilHTML(st.hasil, info);
      var r = st.hasil; bSimpan.disabled = !(r.total.Baru + r.total.Ubah + r.total.Hapus);
      wadah.querySelectorAll('[data-saring-status] [data-s]').forEach(function (b) { b.onclick = function () { st.saring = b.getAttribute('data-s'); gambar(); }; });
      wadah.querySelectorAll('[data-b]').forEach(function (c) { c.onchange = function () { var k = c.getAttribute('data-b'); if (c.checked) delete st.lewati[k]; else st.lewati[k] = 1; periksaUlang(); }; });
    }
    var periksaUlang = debounce(function () { periksa(true); }, 700);
    function periksa(diam) {
      var b = q('[data-periksa]'); b.classList.add('sibuk');
      var siap = st.paket && diam ? Promise.resolve(null) : bacaMasukan(el).then(function (x) { info = x; st.paket = x.paket; st.lewati = {}; st.saring = ''; });
      return siap.then(function () {
        return API.panggil('impor.periksa', { paket: st.paket, mode: q('#iMode').value, templat: q('#iTemplat').value, lewati: Object.keys(st.lewati) }, { diam: !!diam });
      }).then(function (r) { b.classList.remove('sibuk'); st.hasil = r; gambar(); },
        function (e) { b.classList.remove('sibuk'); st.paket = null; bSimpan.disabled = true; wadah.innerHTML = '<div class="catatan peringatan">' + esc(e.message || 'Berkas tidak dapat dibaca.') + '</div>'; });
    }
    q('[data-periksa]').onclick = function () { st.paket = null; periksa(); };
    bSimpan.onclick = function () {
      if (!st.hasil) return; var r = st.hasil, mode = q('#iMode').value;
      var pesan = 'Simpan ' + r.total.Baru + ' baris baru dan ' + r.total.Ubah + ' perubahan' + (r.total.Hapus ? ', serta ganti (hapus) ' + r.total.Hapus + ' baris lama' : '') + '? ' + (mode === 'Replace' ? 'Cadangan penuh dibuat otomatis sebelum menyimpan. ' : '') + 'Impor ini dapat dibatalkan dari Riwayat impor selama barisnya belum diubah.';
      Modal.konfirmasi('Simpan hasil impor', pesan, 'Simpan', mode === 'Replace').then(function (ya) {
        if (!ya) return; bSimpan.classList.add('sibuk');
        API.panggil('impor.terapkan', { paket: st.paket, mode: mode, templat: q('#iTemplat').value, lewati: Object.keys(st.lewati) }).then(function (h) {
          bSimpan.classList.remove('sibuk'); bSimpan.disabled = true; Store.terapkan(h);
          var i = h.impor || {};
          wadah.innerHTML = '<div class="catatan ok"><b>Impor ' + esc(i.imporId) + ' tersimpan.</b> ' + i.jumlahBaru + ' baru, ' + i.jumlahUbah + ' diubah' + (i.jumlahHapus ? ', ' + i.jumlahHapus + ' diganti' : '') + ', ' + i.jumlahLewat + ' dilewati, ' + i.jumlahGalat + ' galat.' + (h.cadangan ? ' Cadangan sebelum impor: ' + esc(h.cadangan.nama) + '.' : '') + '</div>';
          st.paket = null; st.hasil = null; muatRiwayat(); toast('Impor tersimpan ✓');
          return Store.periksa(true);
        }).catch(function (e) { bSimpan.classList.remove('sibuk'); toast(e.message, true); });
      });
    };
    q('[data-salin-prompt]').onclick = function () { salin(CC.promptTemplat(q('#iTemplat').value), 'Prompt untuk AI eksternal'); };
    q('[data-contoh]').onclick = function () {
      var nama = q('#iTemplat').value, tp = CC.TEMPLAT[nama] || CC.TEMPLAT.umum, k = {};
      tp.koleksi.forEach(function (t) { var o = { ref: t.slice(0, 3) + '1' }; CC.SKEMA[t].kolom.forEach(function (c) { if (c !== CC.SKEMA[t].pk && c !== 'dibuat' && c !== 'diperbarui') o[c] = ''; }); k[t] = [o]; });
      Ekspor.unduh('kerangka-paket_' + nama + '.json', JSON.stringify(bungkus(k, { templat: nama, modul: tp.modul, sumber: '[isi: KELINDAN, AI eksternal (nama alat), atau manual]', catatan: ['Kerangka kosong. Hapus baris yang tidak dipakai; nilai yang tidak diketahui biarkan "".'] }), null, 1), 'application/json');
    };
    function muatRiwayat() {
      var w = q('[data-riwayat-impor]');
      API.panggil('impor.riwayat', {}, { diam: true }).then(function (r) {
        if (ctx.basi()) return;
        var b = r.baris || [];
        w.innerHTML = !b.length ? '<div class="kosong" style="padding:10px">Belum ada impor sejak v1.4.0.</div>' : '<div class="daftar">' + b.slice(0, 30).map(function (x) {
          return '<div class="baris"><div class="teks"><b>' + esc(x.imporId) + ' · ' + waktuTampil(x.waktu) + '</b><small>' + esc(x.templat) + ' · ' + esc(x.mode) + ' · +' + x.jumlahBaru + ' baru, ' + x.jumlahUbah + ' diubah' + (x.jumlahHapus ? ', ' + x.jumlahHapus + ' diganti' : '') + ' · ' + esc(x.sumber || '') + (x.cadangan ? ' · cadangan ' + esc(x.cadangan) : '') + '</small></div>' +
            (x.dibatalkanPada ? '<span class="pil s-arsip">Dibatalkan ' + waktuTampil(x.dibatalkanPada) + '</span>' : '<button class="btn kecil" data-batal-impor="' + esc(x.imporId) + '">Batalkan</button>') + '</div>';
        }).join('') + '</div>';
        w.querySelectorAll('[data-batal-impor]').forEach(function (bt) {
          bt.onclick = function () {
            var id = bt.getAttribute('data-batal-impor');
            Modal.konfirmasi('Batalkan impor ' + id + '?', 'Baris baru dari impor ini dihapus, baris yang diubah dikembalikan ke nilai sebelumnya, dan baris yang diganti dipulihkan. Pembatalan ditolak bila ada baris hasil impor yang sudah Anda ubah sesudahnya.', 'Batalkan impor', true).then(function (y) {
              if (!y) return; bt.classList.add('sibuk');
              API.panggil('impor.batalkan', { imporId: id }).then(function (h) { Store.terapkan(h); toast(h.info || 'Impor dibatalkan ✓'); muatRiwayat(); return Store.periksa(true); })
                .catch(function (e) { bt.classList.remove('sibuk'); toast(e.message, true); });
            });
          };
        });
      }).catch(function (e) { w.innerHTML = '<div class="catatan peringatan">' + esc(e.message) + '</div>'; });
    }
    q('[data-muat-riwayat-impor]').onclick = muatRiwayat;
    muatRiwayat();
    pasangEkspor(el); pasangRiwayat(el); pasangGerbang(el);
  }

  /* ------------------------------------------------ ekspor standar */
  function pasangEkspor(el) {
    var q = function (s) { return el.querySelector(s); }; if (!q('[data-k-ekspor]')) return;
    el.querySelectorAll('[data-e]').forEach(function (b) {
      b.onclick = function () {
        var fmt = b.getAttribute('data-e'), kol = [], pribadi = q('#ePribadi').checked, kunci = q('#eKunci').checked;
        el.querySelectorAll('[data-e-kol]').forEach(function (c) { if (c.checked) kol.push(c.getAttribute('data-e-kol')); });
        if (!kol.length) { toast('Pilih minimal satu koleksi.', true); return; }
        var izin = pribadi || kunci ? Modal.konfirmasi('Ekspor data sensitif?', 'Paket ini akan memuat ' + (pribadi ? 'data pribadi (nama lengkap, NIM, nilai per mahasiswa, surel, telepon)' : '') + (pribadi && kunci ? ' dan ' : '') + (kunci ? 'kunci jawaban asesmen' : '') + '. Jangan unggah berkas ini ke layanan AI publik atau folder bersama.', 'Tetap ekspor', true) : Promise.resolve(true);
        izin.then(function (y) {
          if (!y) return; b.classList.add('sibuk');
          API.panggil('ekspor.paket', { koleksi: kol, projectId: q('#eProyek').value, pribadi: pribadi, kunciJawaban: kunci }).then(function (pk) { b.classList.remove('sibuk'); unduhPaket(pk, fmt); })
            .catch(function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
        });
      };
    });
  }
  function unduhPaket(pk, fmt) {
    var tg = hariIni(), pre = 'kelindan_' + (pk.lingkup && pk.lingkup.projectId ? pk.lingkup.projectId + '_' : '') + tg, ks = Object.keys(pk.koleksi).filter(function (t) { return pk.koleksi[t].length; });
    var sel = function (v) { return typeof v === 'object' && v !== null ? JSON.stringify(v) : v; };
    if (fmt === 'json') return Ekspor.unduh(pre + '.json', JSON.stringify(pk, null, 1), 'application/json');
    if (fmt === 'xlsx') return Ekspor.unduh(pre + '.xlsx', Ekspor.xlsx([{ nama: 'paket', kolom: [{ l: 'kunci', k: 'k' }, { l: 'nilai', k: 'v' }], baris: ['app', 'format', 'versiFormat', 'versiSkema', 'modul', 'templat', 'sumber', 'dibuat'].map(function (k) { return { k: k, v: pk[k] }; }).concat((pk.catatan || []).map(function (c) { return { k: 'catatan', v: c }; })) }].concat(ks.map(function (t) { return { nama: t.slice(0, 31), kolom: CC.SKEMA[t].kolom.map(function (c) { return { l: c, v: function (r) { return sel(r[c]); } }; }), baris: pk.koleksi[t] }; }))));
    if (fmt === 'csv') {
      var enc = new TextEncoder(), files = [['paket.json', enc.encode(JSON.stringify(Object.assign({}, pk, { koleksi: {} }), null, 1))]];
      ks.forEach(function (t) { files.push([t + '.csv', enc.encode('﻿' + Ekspor.csv(CC.SKEMA[t].kolom, pk.koleksi[t]))]); });
      return Ekspor.unduh(pre + '_csv.zip', Ekspor._zip(files), 'application/zip');
    }
    var md = '# KELINDAN · ringkasan ekspor ' + tg + '\n\n' + (pk.catatan || []).map(function (c) { return '> ' + c; }).join('\n') + '\n';
    (pk.koleksi.projects || []).forEach(function (p) {
      md += '\n## ' + p.nama + ' (' + p.projectId + ')\n\n- Jenis: ' + p.jenis + '\n- Status: ' + Store.status(p).status + '\n- Tenggat: ' + (p.tenggat || CC.KOSONG) + '\n';
      var t = (pk.koleksi.tasks || []).filter(function (x) { return x.projectId === p.projectId; }); if (t.length) md += '\n### Tugas\n\n' + t.map(function (x) { return '- [' + (x.status === 'Selesai' ? 'x' : ' ') + '] ' + x.nama + ' (' + x.status + ')'; }).join('\n') + '\n';
      var j = (pk.koleksi.journal || []).filter(function (x) { return x.projectId === p.projectId; }); if (j.length) md += '\n### Journal\n\n' + j.map(function (x) { return '- ' + x.tanggal + ' · ' + x.jenis + ': ' + String(x.isi).replace(/\n/g, ' ') + (x.jenis === 'keputusan' ? ' (alasan: ' + (x.alasan || CC.KOSONG) + ')' : ''); }).join('\n') + '\n';
    });
    md += '\n## Jumlah baris per koleksi\n\n' + ks.map(function (t) { return '- ' + t + ': ' + pk.koleksi[t].length; }).join('\n') + '\n';
    Ekspor.unduh(pre + '.md', md, 'text/markdown');
  }

  /* ------------------------------------------------ riwayat perubahan */
  function pasangRiwayat(el) {
    var q = function (s) { return el.querySelector(s); }; if (!q('[data-k-riwayat]')) return;
    q('[data-r-muat]').onclick = function () {
      var b = this; b.classList.add('sibuk');
      API.panggil('riwayat.daftar', { recordId: q('[data-r-id]').value.trim(), koleksi: q('[data-r-kol]').value, maks: 300 }).then(function (r) {
        b.classList.remove('sibuk');
        q('[data-r-hasil]').innerHTML = !r.baris.length ? '<div class="kosong" style="padding:10px">Belum ada riwayat untuk saringan ini.</div>' :
          '<p class="meta">' + r.total + ' perubahan' + (r.total > r.baris.length ? ', ditampilkan ' + r.baris.length + ' terbaru' : '') + '.</p>' +
          tabelHTML([{ l: 'Waktu', h: function (x) { return waktuTampil(x.waktu); } }, { l: 'Oleh', h: function (x) { return esc(namaOrang(x.personId)); } }, { l: 'Koleksi', k: 'koleksi' }, { l: 'ID', k: 'recordId' }, { l: 'Aksi', k: 'aksi' }, { l: 'Kolom', k: 'kolom' },
            { l: 'Nilai lama', h: function (x) { return '<div style="max-width:220px;white-space:normal;font-size:12.5px">' + esc(String(x.nilaiLama).slice(0, 300)) + '</div>'; } }, { l: 'Nilai baru', h: function (x) { return '<div style="max-width:220px;white-space:normal;font-size:12.5px">' + esc(String(x.nilaiBaru).slice(0, 300)) + '</div>'; } }], r.baris, { per: 50 });
      }).catch(function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
    };
  }

  /* ------------------------------------------------ gerbang migrasi */
  function pasangGerbang(el) {
    var q = function (s) { return el.querySelector(s); }; if (!q('[data-gerbang]')) return;
    q('[data-cek-gerbang]').onclick = function () {
      var b = this; b.classList.add('sibuk');
      API.panggil('sistem.gerbang', {}).then(function (g) {
        b.classList.remove('sibuk');
        var baris = function (ok, teks) { return '<li>' + (ok ? '✓ ' : '✗ ') + teks + '</li>'; };
        q('[data-gerbang-isi]').innerHTML = '<div class="catatan ' + (g.lulus ? 'ok' : 'peringatan') + '"><b>' + (g.lulus ? 'Gerbang terbuka: aman memulai migrasi modul berikutnya.' : 'Gerbang belum terbuka.') + '</b><ul style="margin:6px 0 0;padding-left:18px">' +
          baris(!!g.cadangan, g.cadangan ? 'Cadangan terbaru: ' + waktuTampil(g.cadangan.dibuat) + ' (' + ukuranTampil(g.cadangan.ukuran) + ')' : 'Belum ada cadangan. Klik "Cadangkan sekarang".') +
          baris(!!g.ujiPulih, g.ujiPulih ? 'Uji pulih terakhir: ' + waktuTampil(g.ujiPulih.waktu) : 'Belum ada uji pulih. Klik "Pindai pulih" pada cadangan terbaru.') +
          baris(g.integritas.galat === 0, 'Integritas: ' + g.integritas.diperiksa + ' baris diperiksa, ' + g.integritas.galat + ' galat, ' + g.integritas.peringatan + ' peringatan') + '</ul></div>';
      }).catch(function (e) { b.classList.remove('sibuk'); toast(e.message, true); });
    };
  }

  function salin(teks, judul) {
    var cadangan = function () { var m = Modal.buka({ judul: judul, lebar: true, isi: '<p class="meta">Tekan Ctrl+C (atau tahan lalu Salin di HP).</p><textarea style="width:100%;min-height:320px" readonly>' + esc(teks) + '</textarea>', kaki: '<button class="btn" data-tutup>Tutup</button>' }); var t = m.el.querySelector('textarea'); t.focus(); t.select(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(function () { toast('Prompt disalin. Tempel di AI eksternal ✓'); }, cadangan); else cadangan();
  }
  return { siapkan: function (templat, mode) { siap = { templat: templat, mode: mode }; }, kartuHTML: kartuHTML, gerbangHTML: gerbangHTML, pasang: pasang, _hasilHTML: hasilHTML };
})();
