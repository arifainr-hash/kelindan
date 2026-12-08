/* ============================================================================
 * KELINDAN · obe.js — Asesmen & capaian OBE per kelas (offering)
 * Alur: Google Form → Tanggapan → Unduh (.csv/.zip) atau Google Sheets → Unduh .xlsx
 *       → Impor di halaman kelas → petakan kolom ke butir, kunci, Sub-CPMK, Bloom → dasbor.
 * Skor dan capaian dihitung oleh CC.obe (logika.js, identik dengan backend), bukan di sini.
 * ==========================================================================*/

/* ------------------------------------------------ pembaca berkas: CSV, ZIP (berisi CSV), XLSX */
var BacaBerkas = {
  baca: function (file) {
    var nama = file.name || 'berkas', ext = (nama.split('.').pop() || '').toLowerCase();
    return file.arrayBuffer().then(function (buf) {
      var u8 = new Uint8Array(buf);
      if (ext === 'xlsx') return BacaBerkas.xlsx(u8);
      if (ext === 'zip' || (u8[0] === 0x50 && u8[1] === 0x4B)) {
        var ent = BacaBerkas.zipDaftar(u8), csv = ent.filter(function (e) { return /\.csv$/i.test(e.nama); })[0];
        if (!csv) { if (ent.some(function (e) { return /^xl\//.test(e.nama); })) return BacaBerkas.xlsx(u8); throw new Error('Berkas ZIP tidak berisi CSV.'); }
        return BacaBerkas.zipAmbil(u8, csv).then(function (b) { return BacaBerkas.csv(new TextDecoder('utf-8').decode(b)); });
      }
      if (ext === 'xls') throw new Error('Format .xls lama belum didukung. Simpan ulang sebagai .xlsx atau .csv.');
      return BacaBerkas.csv(new TextDecoder('utf-8').decode(u8));
    }).then(function (t) { t.sumber = nama; return t; });
  },
  /* CSV RFC 4180: kutip ganda, baris baru di dalam kutip, BOM, pemisah , ; atau tab (dideteksi) */
  csv: function (teks) {
    teks = String(teks || '').replace(/^﻿/, '');
    var baris1 = teks.split(/\r?\n/)[0] || '', hit = { ',': 0, ';': 0, '\t': 0 }, dlm = false;
    for (var i = 0; i < baris1.length; i++) { var ch = baris1[i]; if (ch === '"') dlm = !dlm; else if (!dlm && hit[ch] !== undefined) hit[ch]++; }
    var sep = Object.keys(hit).sort(function (a, b) { return hit[b] - hit[a]; })[0];
    var rows = [], row = [], sel = '', q = false;
    for (var j = 0; j < teks.length; j++) {
      var c = teks[j];
      if (q) { if (c === '"') { if (teks[j + 1] === '"') { sel += '"'; j++; } else q = false; } else sel += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(sel); sel = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && teks[j + 1] === '\n') j++; row.push(sel); rows.push(row); row = []; sel = ''; }
      else sel += c;
    }
    if (sel !== '' || row.length) { row.push(sel); rows.push(row); }
    return BacaBerkas.tabel(rows);
  },
  tabel: function (rows) {   // baris pertama = judul kolom; judul kosong/ganda diberi nama unik
    rows = rows.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); });
    if (!rows.length) throw new Error('Berkas kosong.');
    var ada = {}, kolom = rows[0].map(function (h, i) { var k = String(h).trim() || 'Kolom ' + (i + 1), n = k, x = 2; while (ada[n]) n = k + ' (' + x++ + ')'; ada[n] = 1; return n; });
    var lebar = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    for (var i = kolom.length; i < lebar; i++) kolom.push('Kolom ' + (i + 1));
    return { kolom: kolom, baris: rows.slice(1).map(function (r) { var o = {}; kolom.forEach(function (k, i) { o[k] = r[i] === undefined ? '' : String(r[i]); }); return o; }) };
  },
  /* ZIP: baca direktori pusat (akhir berkas), lalu data tiap entri */
  zipDaftar: function (u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Berkas ZIP rusak atau tidak lengkap.');
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), out = [], dec = new TextDecoder('utf-8');
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var metode = dv.getUint16(p + 10, true), ukur = dv.getUint32(p + 20, true), pn = dv.getUint16(p + 28, true), pe = dv.getUint16(p + 30, true), pk = dv.getUint16(p + 32, true), lh = dv.getUint32(p + 42, true);
      out.push({ nama: dec.decode(u8.subarray(p + 46, p + 46 + pn)), metode: metode, ukur: ukur, lh: lh });
      p += 46 + pn + pe + pk;
    }
    return out;
  },
  zipAmbil: function (u8, e) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), mulai = e.lh + 30 + dv.getUint16(e.lh + 26, true) + dv.getUint16(e.lh + 28, true), data = u8.subarray(mulai, mulai + e.ukur);
    if (e.metode === 0) return Promise.resolve(data);
    if (e.metode !== 8) return Promise.reject(new Error('Metode kompresi ZIP tidak didukung.'));
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Peramban ini belum bisa membuka ZIP. Ekstrak dulu, lalu pilih berkas .csv di dalamnya.'));
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  },
  xlsx: function (u8) {
    var ent = BacaBerkas.zipDaftar(u8), cari = function (n) { return ent.filter(function (e) { return e.nama === n; })[0]; }, dec = new TextDecoder('utf-8');
    var teks = function (n) { var e = cari(n); return e ? BacaBerkas.zipAmbil(u8, e).then(function (b) { return dec.decode(b); }) : Promise.resolve(''); };
    return Promise.all([teks('xl/sharedStrings.xml'), teks('xl/workbook.xml'), teks('xl/_rels/workbook.xml.rels')]).then(function (r) {
      var xml = function (s) { return new DOMParser().parseFromString(s, 'application/xml'); };
      var ss = r[0] ? Array.prototype.map.call(xml(r[0]).getElementsByTagName('si'), function (si) { return Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join(''); }) : [];
      var target = 'xl/worksheets/sheet1.xml';
      if (r[1] && r[2]) {
        var sh = xml(r[1]).getElementsByTagName('sheet')[0], rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
        Array.prototype.forEach.call(xml(r[2]).getElementsByTagName('Relationship'), function (x) { if (x.getAttribute('Id') === rid) { var t = x.getAttribute('Target').replace(/^\//, ''); target = /^xl\//.test(t) ? t : 'xl/' + t; } });
      }
      return teks(target).then(function (s) {
        if (!s) throw new Error('Lembar kerja pertama tidak ditemukan di XLSX.');
        var rows = [];
        Array.prototype.forEach.call(xml(s).getElementsByTagName('row'), function (rw) {
          var r = [];
          Array.prototype.forEach.call(rw.getElementsByTagName('c'), function (c, urut) {
            var ref = c.getAttribute('r') || '', m = ref.match(/^([A-Z]+)/), ci = urut;
            if (m) { ci = 0; for (var i = 0; i < m[1].length; i++) ci = ci * 26 + (m[1].charCodeAt(i) - 64); ci--; }
            var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
            if (t === 's') val = ss[+(v && v.textContent)] || '';
            else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
            else val = v ? v.textContent : '';
            r[ci] = val;
          });
          for (var i = 0; i < r.length; i++) if (r[i] === undefined) r[i] = '';
          rows.push(r);
        });
        return BacaBerkas.tabel(rows);
      });
    });
  }
};

/* ------------------------------------------------ bantu */
var OBE_JENIS = ['Kuis', 'Tugas', 'Praktikum', 'UTS', 'UAS', 'Lainnya'];
var OBE_BLOOM = ['', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
function fmtA(x, d) { if (x === null || x === undefined || x === '' || isNaN(x)) return '–'; return Number(x).toFixed(d === undefined ? 1 : d).replace('.', ','); }
function labelP(p) { return p === null ? '' : p < 0.3 ? 'Sulit' : p <= 0.7 ? 'Sedang' : 'Mudah'; }
function labelD(d) { return d === null ? '' : d >= 0.4 ? 'Sangat baik' : d >= 0.3 ? 'Baik' : d >= 0.2 ? 'Cukup, perbaiki' : 'Perlu revisi'; }
function obePilihAsm(o) { return urutkan(Store.all('assessments').filter(function (a) { return a.offeringId === o.offeringId; }), function (a) { return (a.tanggal || '') + a.asesmenId; }); }

/* Tebak peran kolom dari judul & isi (dapat diubah pengguna) */
function obeTebak(kolom, baris) {
  var sampel = baris.slice(0, 200);
  return kolom.map(function (k, i) {
    var nilaiK = sampel.map(function (r) { return CC.obe.norm(r[k]); }).filter(String), kl = k.toLowerCase();
    var x = { kolom: k, peran: 'abaikan', kode: '', kunci: '', maks: '', subCpmk: '', bloom: '', catatan: '' };
    if (/^(cap waktu|timestamp|waktu|tanggal)$/.test(kl)) x.peran = 'waktu';
    else if (/\b(nim|npm|nrp|no\.? ?induk|student id)\b/.test(kl)) x.peran = 'nim';
    else if (/^nama|\bnama\b|\bname\b/.test(kl) && !/kelompok|dosen/.test(kl)) x.peran = 'nama';
    else if (/^(skor|score|total|nilai total)$/.test(kl)) x.catatan = 'Skor total Google Form, tidak dipakai (skor dihitung ulang per butir).';
    else if (/email|e-mail|kelas|prodi/.test(kl)) x.peran = 'abaikan';
    else if (nilaiK.length && nilaiK.every(function (v) { return /^[A-Ea-e](?:[.):\s]|$)/.test(v); })) x.peran = 'pg';
    else if (nilaiK.length && nilaiK.every(function (v) { return /^-?\d+(?:[.,]\d+)?(\s*\/\s*\d+(?:[.,]\d+)?)?$/.test(v) || v === '-'; })) {
      x.peran = 'angka';
      var per = nilaiK.map(function (v) { var m = v.match(/\/\s*(\d+(?:[.,]\d+)?)/); return m ? Number(m[1].replace(',', '.')) : null; }).filter(function (v) { return v !== null; });
      if (per.length) x.maks = Math.max.apply(null, per);
      else x.catatan = 'Isi skor maksimum butir ini.';
    } else if (nilaiK.some(function (v) { return v.length > 40; })) x.catatan = 'Jawaban teks panjang (esai). Beri skor di Sheets dalam kolom baru, lalu impor ulang.';
    if (x.peran === 'pg') x.maks = 1;
    if (x.peran === 'pg' || x.peran === 'angka') x.kode = /^\d+$/.test(k.trim()) ? 'S' + k.trim() : k.trim().slice(0, 24);
    return x;
  });
}

/* ------------------------------------------------ wizard impor / ubah pemetaan */
function bukaWizardAsesmen(o, asm) {
  var c = Store.get('courses', o.courseId) || {}, subs = capaian(c.subCpmk).map(function (s) { return s.kode; }).filter(String);
  var pt = CC.u.arr(o.pertemuan), edit = !!asm, data = null;
  var peta = edit ? CC.u.arr(asm.butir).map(function (b) { return { kolom: b.kolom || b.kode, peran: b.tipe, kode: b.kode, kunci: b.kunci || '', maks: b.maks || '', subCpmk: b.subCpmk || '', bloom: b.bloom || '', catatan: '' }; }) : [];
  var meta = edit ? { judul: asm.judul, jenis: asm.jenis, tanggal: asm.tanggal, pertemuan: asm.pertemuan, ambang: asm.ambang || 60 } : { jenis: 'Kuis', ambang: 60, pertemuan: '' };
  var spesMeta = [{ k: 'judul', l: 'Judul asesmen', wajib: true, ph: 'mis. Kuis 6 Python' }, { k: 'jenis', l: 'Jenis', tipe: 'select', opsi: OBE_JENIS }, { k: 'tanggal', l: 'Tanggal', tipe: 'date' },
    { k: 'pertemuan', l: 'Pertemuan', tipe: 'select', opsi: [{ v: '', l: '(tidak terkait)' }].concat(pt.map(function (p, i) { return { v: String(p.ke || i + 1), l: 'P' + (p.ke || i + 1) + (p.topik ? ' · ' + String(p.topik).slice(0, 40) : '') }; })) },
    { k: 'ambang', l: 'Ambang tuntas (%)', tipe: 'number', bantu: 'Bawaan 60 (batas nilai C). Sesuaikan dengan RPS.' }];
  var isi = '<div data-langkah1>' + (edit ? '' : '<div class="catatan" style="margin-bottom:12px">Dari Google Form: tab <b>Tanggapan</b> → ⋮ → <b>Unduh tanggapan (.csv)</b>. Berkas .zip dari Google bisa langsung dipilih. Dari Google Sheets: <b>File → Download → .xlsx</b> atau <b>.csv</b>.</div>') +
    '<div class="fld penuh" style="margin-bottom:12px"><label for="fBerkas">' + (edit ? 'Ganti jawaban dengan berkas baru (opsional)' : 'Berkas tanggapan (.csv, .zip, .xlsx)') + '</label><input id="fBerkas" type="file" accept=".csv,.zip,.xlsx,.txt"><small class="bantu" data-info-berkas>' + (edit ? 'Kosongkan bila hanya mengubah kunci atau pemetaan. Skor dihitung ulang dari jawaban yang tersimpan.' : 'Berkas dibaca di peramban ini. Yang dikirim ke server hanya NIM, nama, waktu, dan jawaban kolom butir.') + '</small></div>' +
    formHTML(spesMeta, meta) + '</div><div data-peta style="margin-top:14px"></div><div data-pratinjau style="margin-top:12px"></div>';
  var m = Modal.buka({ judul: edit ? 'Ubah asesmen · ' + asm.judul : 'Impor jawaban kuis · ' + (c.nama || ''), lebar: true, isi: isi,
    kaki: (edit ? '<button class="btn bahaya" data-hapus style="margin-right:auto">' + ikon('hapus', 'k') + ' Hapus asesmen</button>' : '') + '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan' + (edit ? '' : ' disabled') + '>Simpan & hitung</button>' });
  var el = m.el, form = el.querySelector('form'), tombol = el.querySelector('[data-simpan]');
  if (edit && peta.length) gambarPeta();

  function subPertemuan() { var v = (form.querySelector('[name=pertemuan]') || {}).value, p = pt.filter(function (x, i) { return String(x.ke || i + 1) === String(v); })[0]; return p && p.subCpmk ? p.subCpmk : ''; }
  el.querySelector('#fBerkas').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    var info = el.querySelector('[data-info-berkas]'); info.textContent = 'Membaca ' + f.name + '…';
    BacaBerkas.baca(f).then(function (t) {
      if (t.baris.length > 1000) throw new Error('Berkas berisi ' + t.baris.length + ' baris. Batas satu asesmen 1.000 baris.');
      data = t; info.textContent = f.name + ': ' + t.baris.length + ' baris, ' + t.kolom.length + ' kolom.';
      var lama = {}; peta.forEach(function (p) { lama[p.kolom] = p; });
      var sp = subPertemuan();
      peta = obeTebak(t.kolom, t.baris).map(function (x) { var l = lama[x.kolom]; if (l && (x.peran === 'pg' || x.peran === 'angka')) return Object.assign(x, { kode: l.kode, kunci: l.kunci, maks: l.maks || x.maks, subCpmk: l.subCpmk, bloom: l.bloom, peran: l.peran }); if (sp && (x.peran === 'pg' || x.peran === 'angka')) x.subCpmk = sp; return x; });
      var j = form.querySelector('[name=judul]'); if (!j.value) j.value = f.name.replace(/\.(csv|zip|xlsx|txt)$/i, '').replace(/\s*\(Jawaban\)|\s*\(Responses\)/i, '').trim();
      gambarPeta(); tombol.disabled = false;
    }).catch(function (er) { info.textContent = er.message; toast(er.message, true); });
  };

  function gambarPeta() {
    var box = el.querySelector('[data-peta]'), opsiSub = [''].concat(subs), adaButir = peta.some(function (p) { return p.peran === 'pg'; });
    var sel = function (nama, opsi, v, i) { return '<select data-i="' + i + '" data-f="' + nama + '">' + opsi.map(function (x) { var ov = typeof x === 'object' ? x.v : x, ol = typeof x === 'object' ? x.l : x; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>'; };
    var inp = function (nama, v, i, lebar, ph) { return '<input data-i="' + i + '" data-f="' + nama + '" value="' + esc(v) + '" style="width:' + lebar + 'px"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>'; };
    var peran = edit && !data ? [{ v: 'pg', l: 'Pilihan ganda' }, { v: 'angka', l: 'Skor angka' }, { v: 'abaikan', l: 'Hapus butir' }] : [{ v: 'abaikan', l: 'Abaikan' }, { v: 'nim', l: 'NIM' }, { v: 'nama', l: 'Nama' }, { v: 'waktu', l: 'Waktu' }, { v: 'pg', l: 'Pilihan ganda' }, { v: 'angka', l: 'Skor angka' }];
    var h = '<div class="judul-bag"><h3 style="font-size:15px">Pemetaan kolom</h3><small class="meta">' + peta.filter(function (p) { return p.peran === 'pg' || p.peran === 'angka'; }).length + ' butir</small></div>';
    h += '<div class="form" style="margin-bottom:10px">' +
      (adaButir ? '<div class="fld"><label for="fKunciRuntun">Tempel kunci beruntun (butir PG sesuai urutan)</label><input id="fKunciRuntun" placeholder="mis. ABDCA BCDDA" autocomplete="off"><small class="bantu">Spasi dan koma diabaikan. Untuk dua kunci benar, isi langsung di tabel, mis. A/C.</small></div>' : '') +
      '<div class="fld"><label for="fSubSemua">Sub-CPMK untuk semua butir</label><select id="fSubSemua">' + opsiSub.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s || '(pilih untuk mengisi semua)') + '</option>'; }).join('') + '</select>' + (subs.length ? '' : '<small class="bantu">Mata kuliah ini belum punya Sub-CPMK. Isi di Teaching Ops → Mata kuliah & CPL.</small>') + '</div></div>';
    h += '<div class="tblwrap" style="max-height:340px;overflow:auto"><table class="tbl obe-peta"><thead><tr><th>Kolom</th><th>Contoh isi</th><th>Peran</th><th>Kode</th><th>Kunci</th><th>Maks</th><th>Sub-CPMK</th><th>Bloom</th></tr></thead><tbody>' + peta.map(function (p, i) {
      var butir = p.peran === 'pg' || p.peran === 'angka', contoh = data ? data.baris.slice(0, 3).map(function (r) { return CC.obe.norm(r[p.kolom]).slice(0, 18); }).filter(String).join(' · ') : '';
      return '<tr><td style="white-space:normal;max-width:180px"><b>' + esc(String(p.kolom).slice(0, 60)) + '</b>' + (p.catatan ? '<br><small class="meta">' + esc(p.catatan) + '</small>' : '') + '</td><td><small class="meta">' + esc(contoh) + '</small></td><td>' + sel('peran', peran, p.peran, i) + '</td>' +
        '<td>' + (butir ? inp('kode', p.kode, i, 74) : '') + '</td><td>' + (p.peran === 'pg' ? inp('kunci', p.kunci, i, 50, 'A') : '') + '</td><td>' + (butir ? inp('maks', p.maks, i, 50, p.peran === 'angka' ? 'wajib' : '1') : '') + '</td>' +
        '<td>' + (butir ? sel('subCpmk', opsiSub.indexOf(p.subCpmk) > -1 ? opsiSub : opsiSub.concat([p.subCpmk]), p.subCpmk, i) : '') + '</td><td>' + (butir ? sel('bloom', OBE_BLOOM, p.bloom, i) : '') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-f]').forEach(function (x) {
      x.onchange = function () { var i = +x.getAttribute('data-i'), f = x.getAttribute('data-f'); peta[i][f] = x.value; if (f === 'peran') { if (x.value === 'pg' && !peta[i].maks) peta[i].maks = 1; if ((x.value === 'pg' || x.value === 'angka') && !peta[i].kode) peta[i].kode = /^\d+$/.test(peta[i].kolom) ? 'S' + peta[i].kolom : String(peta[i].kolom).slice(0, 24); gambarPeta(); } else pratinjau(); };
      if (x.tagName === 'INPUT') x.oninput = x.onchange;
    });
    var kr = box.querySelector('#fKunciRuntun'); if (kr) kr.onchange = function () { var hur = kr.value.toUpperCase().replace(/[^A-E]/g, '').split(''), j = 0; peta.forEach(function (p) { if (p.peran === 'pg' && j < hur.length) p.kunci = hur[j++]; }); gambarPeta(); toast(j + ' kunci terisi.'); };
    box.querySelector('#fSubSemua').onchange = function (e) { if (!e.target.value) return; peta.forEach(function (p) { if (p.peran === 'pg' || p.peran === 'angka') p.subCpmk = e.target.value; }); gambarPeta(); };
    pratinjau();
  }

  function susun() {
    var butir = peta.filter(function (p) { return p.peran === 'pg' || p.peran === 'angka'; }).map(function (p) { return { kode: CC.obe.norm(p.kode), kolom: p.kolom, tipe: p.peran, kunci: p.peran === 'pg' ? CC.obe.norm(p.kunci).toUpperCase() : '', maks: Number(String(p.maks).replace(',', '.')) || (p.peran === 'pg' ? 1 : 0), subCpmk: p.subCpmk || '', bloom: p.bloom || '' }; });
    var kol = function (r) { var x = peta.filter(function (p) { return p.peran === r; })[0]; return x ? x.kolom : ''; }, id = { nim: kol('nim'), nama: kol('nama'), waktu: kol('waktu') };
    var baris = data ? data.baris.map(function (r) { var j = {}; butir.forEach(function (b) { j[b.kode] = CC.obe.norm(r[b.kolom]); }); return { nim: id.nim ? CC.obe.norm(r[id.nim]) : '', nama: id.nama ? CC.obe.norm(r[id.nama]) : '', waktu: id.waktu ? CC.obe.norm(r[id.waktu]) : '', jawaban: j }; }) : null;
    return { butir: butir, identitas: data ? id : (asm && asm.identitas) || {}, baris: baris };
  }
  function pratinjau() {
    var box = el.querySelector('[data-pratinjau]'), s = susun(), pesan = [];
    if (data && !s.identitas.nim) pesan.push('Belum ada kolom yang ditandai sebagai NIM. Analisis per mahasiswa memakai NIM.');
    var tanpaMaks = s.butir.filter(function (b) { return b.tipe === 'angka' && !(b.maks > 0); }); if (tanpaMaks.length) pesan.push('Skor maksimum belum diisi: ' + tanpaMaks.map(function (b) { return b.kode; }).join(', ') + '.');
    var tanpaSub = s.butir.filter(function (b) { return !b.subCpmk; }).length; if (tanpaSub) pesan.push(tanpaSub + ' butir belum dipetakan ke Sub-CPMK, sehingga tidak masuk capaian Sub-CPMK/CPMK/CPL.');
    var baris = s.baris || Store.all('assessment_results').filter(function (r) { return asm && r.asesmenId === asm.asesmenId; });
    var A = CC.obe.analisis([{ asesmenId: 'PRA', judul: 'pratinjau', butir: s.butir, ambang: 60 }], baris.map(function (b) { return Object.assign({ asesmenId: 'PRA' }, b); }), c);
    if (A.pgTanpaKunci) pesan.push(A.pgTanpaKunci + ' butir PG belum punya kunci dan tidak diskor.');
    var gand = A.anomali.filter(function (a) { return a.jenis === 'NIM ganda'; }), kos = A.anomali.filter(function (a) { return a.jenis !== 'NIM ganda'; });
    box.innerHTML = '<div class="catatan' + (pesan.length || A.anomali.length ? ' peringatan' : ' ok') + '"><b>Pratinjau:</b> ' + baris.length + ' baris jawaban, ' + A.nButir + ' butir siap dihitung' + (A.rerata !== null && A.nButir ? ', rerata ' + fmtA(A.rerata) + '%' : '') + '.' +
      (pesan.length ? '<ul style="margin:6px 0 0;padding-left:18px">' + pesan.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
      (gand.length ? '<div style="margin-top:6px"><b>NIM ganda (' + gand.length + '):</b> ' + gand.slice(0, 5).map(function (a) { return esc(a.rinci); }).join('; ') + (gand.length > 5 ? '; …' : '') + '. Baris tetap dihitung terpisah. Periksa di sumbernya.</div>' : '') +
      (kos.length ? '<div style="margin-top:6px"><b>Perlu dicek (' + kos.length + '):</b> ' + kos.slice(0, 5).map(function (a) { return esc(a.jenis + ': ' + a.rinci); }).join('; ') + '</div>' : '') + '</div>';
  }

  tombol.onclick = function () {
    var d = bacaForm(form, spesMeta), wajib = {}; if (!d.judul) wajib.judul = 'Wajib diisi.';
    if (tandaiGalat(form, wajib)) return;
    var s = susun(); if (!s.butir.length) { toast('Tandai minimal satu kolom sebagai butir soal.', true); return; }
    var tanpaMaks = s.butir.filter(function (b) { return !(b.maks > 0); }); if (tanpaMaks.length) { toast('Isi skor maksimum: ' + tanpaMaks.map(function (b) { return b.kode; }).join(', '), true); return; }
    var asesmen = { offeringId: o.offeringId, judul: d.judul, jenis: d.jenis, tanggal: d.tanggal, pertemuan: d.pertemuan, ambang: d.ambang || 60, butir: s.butir, identitas: s.identitas, sumber: data ? data.sumber : (asm && asm.sumber) || '' };
    if (edit) asesmen.asesmenId = asm.asesmenId;
    var payload = { asesmen: asesmen }; if (s.baris) payload.baris = s.baris;
    tombol.classList.add('sibuk');
    T('asesmen.simpan', payload).then(function (h) { m.tutup(); toast((h && h.info) || 'Tersimpan ✓'); }, function (er) { tombol.classList.remove('sibuk'); if (!tandaiGalat(form, er.fields)) toast(er.message, true); else toast(er.message, true); });
  };
  var hb = el.querySelector('[data-hapus]');
  if (hb) hb.onclick = function () { Modal.konfirmasi('Hapus asesmen', 'Hapus "' + asm.judul + '" beserta ' + (asm.n || 0) + ' jawaban mahasiswa? Tindakan ini tidak bisa dibatalkan, kecuali dipulihkan dari cadangan.', 'Hapus', true).then(function (ya) { if (!ya) return; T('ent.hapus', { t: 'assessments', id: asm.asesmenId }).then(function () { m.tutup(); toast('Asesmen dihapus.'); }, function (er) { toast(er.message, true); }); }); };
}

/* ------------------------------------------------ grafik capaian Sub-CPMK (batang mendatar + garis ambang) */
function grafikCapaian(data, ambang) {   // data: [{l, v (0..100 | null), tip}]
  var sempit = typeof innerWidth !== 'undefined' && innerWidth < 640, W = sempit ? 360 : 640, baris = 28, atas = 22, kiri = sempit ? 92 : 128, kanan = sempit ? 78 : 150, H = atas + data.length * baris + 8, lebar = W - kiri - kanan;
  var s = '<svg class="grafik" style="max-width:780px" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Capaian per Sub-CPMK terhadap ambang ' + ambang + '%">';
  [0, 25, 50, 75, 100].forEach(function (g) { var x = kiri + lebar * g / 100; s += '<line class="sumbu" x1="' + x + '" x2="' + x + '" y1="' + (atas - 4) + '" y2="' + (H - 6) + '"/><text x="' + x + '" y="' + (atas - 8) + '" text-anchor="middle">' + g + '</text>'; });
  data.forEach(function (d, i) {
    var y = atas + i * baris, lbl = String(d.l); if (lbl.length > (sempit ? 13 : 18)) lbl = lbl.slice(0, sempit ? 12 : 17) + '…';
    s += '<text x="' + (kiri - 8) + '" y="' + (y + 17) + '" text-anchor="end">' + esc(lbl) + '</text>';
    if (d.v === null) { s += '<text x="' + (kiri + 4) + '" y="' + (y + 17) + '" style="fill:var(--redup-2)">belum ada butir</text>'; return; }
    var w = Math.max(2, lebar * Math.min(100, d.v) / 100), kurang = d.v < ambang;
    s += '<rect x="' + kiri + '" y="' + (y + 6) + '" width="' + w + '" height="15" rx="7.5" fill="' + (kurang ? 'var(--bahaya)' : 'var(--aksen)') + '" opacity="' + (kurang ? '.75' : '1') + '" data-tip="' + esc(d.tip || (d.l + ': ' + fmtA(d.v) + '%')) + '"/>';
    s += '<text x="' + (W - kanan + 8) + '" y="' + (y + 17) + '"' + (kurang ? ' style="fill:var(--bahaya);font-weight:600"' : '') + '>' + fmtA(d.v) + '%' + (d.t !== null && d.t !== undefined && !sempit ? ' · ' + Math.round(d.t) + '% tuntas' : '') + '</text>';
  });
  var xa = kiri + lebar * ambang / 100;
  s += '<line x1="' + xa + '" x2="' + xa + '" y1="' + (atas - 4) + '" y2="' + (H - 6) + '" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3"/>';
  return s + '</svg>';
}

/* ------------------------------------------------ dasbor per kelas */
function obeHTML(ctx, o) {
  var c = Store.get('courses', o.courseId) || {}, pr = Sesi.principal(), daftar = obePilihAsm(o), hst = ctx.hst;
  var h = '<div class="judul-bag" style="margin-top:22px"><h2>Asesmen & capaian OBE</h2><small class="meta">' + daftar.length + ' asesmen</small><div class="isi-kanan">' + (daftar.length ? '<button class="btn" data-obe-unduh>' + ikon('unduh', 'k') + ' Rekap XLSX</button>' : '') + (pr ? '<button class="btn utama" data-obe-impor>' + ikon('plus', 'k') + ' Impor jawaban kuis</button>' : '') + '</div></div>';
  if (!daftar.length) return h + '<div class="kartu"><div class="kosong">' + ikon('doc') + '<div>Belum ada asesmen.' + (pr ? ' Unduh tanggapan Google Form (.csv atau .zip), lalu klik <b>Impor jawaban kuis</b>. Kolom soal dipetakan ke kunci, Sub-CPMK, dan level Bloom.' : '') + '</div></div></div>';
  var pilih = hst.asm && daftar.some(function (a) { return a.asesmenId === hst.asm; }) ? hst.asm : '';
  var dipakai = pilih ? daftar.filter(function (a) { return a.asesmenId === pilih; }) : daftar, idx = {}; dipakai.forEach(function (a) { idx[a.asesmenId] = 1; });
  var hasil = Store.all('assessment_results').filter(function (r) { return idx[r.asesmenId]; });
  var ambang = pilih ? Number(dipakai[0].ambang) || 60 : Number(hst.ambang) || Number(daftar[0].ambang) || 60;
  var A = CC.obe.analisis(dipakai, hasil, c, { ambang: ambang }); ctx._obe = { A: A, c: c, dipakai: dipakai };
  var rel = {}; A.reliabilitas.forEach(function (r) { rel[r.asesmenId] = r; });

  // daftar asesmen
  h += '<div class="kartu" style="margin-bottom:16px">' + tabelHTML([{ l: 'Asesmen', h: function (a) { return '<b>' + esc(a.judul) + '</b><br><small class="meta">' + esc([a.jenis, a.tanggal ? tgl(a.tanggal) : '', a.pertemuan ? 'P' + a.pertemuan : ''].filter(String).join(' · ')) + '</small>'; } },
    { l: 'Jawaban', h: function (a) { return esc(a.n || 0); }, pendek: true }, { l: 'Butir', h: function (a) { var b = CC.u.arr(a.butir), aktif = b.filter(CC.obe.aktif).length; return aktif + (aktif < b.length ? ' <span class="pil s-menunggu">' + (b.length - aktif) + ' tanpa kunci</span>' : ''); } },
    { l: 'α', h: function (a) { var r = rel[a.asesmenId]; return r ? fmtA(r.alpha, 2) : '<small class="meta">pilih</small>'; }, pendek: true }, { l: 'Rerata', h: function (a) { var rs = Store.all('assessment_results').filter(function (r) { return r.asesmenId === a.asesmenId; }); return rs.length ? fmtA(CC.obe.rata(rs.map(function (r) { return Number(r.persen) || 0; }))) + '%' : '–'; }, pendek: true }],
    daftar, { per: 50, klik: pr ? function (a) { return a.asesmenId; } : null }).replace(/data-id="/g, 'data-asm="') + (pr ? '<small class="meta">Klik baris untuk mengubah kunci, pemetaan Sub-CPMK, atau mengganti berkas jawaban.</small>' : '') + '</div>';

  // pemilih cakupan analisis
  h += '<div class="kartu rapat" style="margin-bottom:16px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center"><label class="meta" for="fPilihAsm" style="font-weight:600">Analisis untuk</label><select id="fPilihAsm" data-pilih-asm style="border:1px solid var(--garis-2);border-radius:12px;padding:7px 10px;min-width:0;max-width:100%"><option value="">Gabungan semua asesmen (' + daftar.length + ')</option>' + daftar.map(function (a) { return '<option value="' + a.asesmenId + '"' + (a.asesmenId === pilih ? ' selected' : '') + '>' + esc(a.judul) + '</option>'; }).join('') + '</select>' +
    (pilih ? '<small class="meta">Ambang ' + ambang + '% (dari asesmen ini)</small>' : '<label class="meta" for="fAmbangG">Ambang (%)</label><input id="fAmbangG" data-ambang type="number" min="1" max="100" value="' + ambang + '" style="width:72px;border:1px solid var(--garis-2);border-radius:12px;padding:7px 10px">') + '</div>';

  // KPI
  var kpi = [['Mahasiswa', A.nMahasiswa, 'teach', 'p1'], ['Butir dihitung', A.nButir, 'cek', 'p3'], ['Rerata kelas', A.rerata === null ? '–' : fmtA(A.rerata) + '%', 'grafik', 'p2'], ['Mencapai ambang', A.lulusAmbang === null ? '–' : fmtA(A.lulusAmbang) + '%', 'centang', A.lulusAmbang !== null && A.lulusAmbang < 50 ? 'p4' : 'p1']];
  h += '<div class="g4" style="margin-bottom:16px">' + kpi.map(function (k) { return '<div class="kartu rapat stat"><div><div class="lbl">' + k[0] + '</div><div class="angka">' + k[1] + '</div></div><span class="petak ' + k[3] + '">' + ikon(k[2]) + '</span></div>'; }).join('') + '</div>';
  var cat = [];
  if (A.nMahasiswa && A.nMahasiswa < 30) cat.push('Jumlah peserta ' + A.nMahasiswa + ' orang. Indeks butir dan α bersifat indikatif pada kelas kecil.');
  if (A.pgTanpaKunci) cat.push(A.pgTanpaKunci + ' butir pilihan ganda belum punya kunci sehingga belum dihitung. Klik asesmennya untuk mengisi kunci.');
  if (A.tanpaSub) cat.push(A.tanpaSub.butir + ' butir belum dipetakan ke Sub-CPMK.');
  if (A.anomali.length) cat.push(A.anomali.length + ' catatan data: ' + A.anomali.slice(0, 4).map(function (a) { return a.jenis + ' (' + a.rinci + ')'; }).join('; ') + (A.anomali.length > 4 ? '; …' : '') + '.');
  if (cat.length) h += '<div class="catatan peringatan" style="margin-bottom:16px"><ul style="margin:0;padding-left:18px">' + cat.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';

  // capaian
  var subAda = A.perSub.filter(function (s) { return s.butir || s.diRps; });
  h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Capaian per Sub-CPMK</h2><small class="meta">Garis putus-putus = ambang ' + ambang + '%. Merah = di bawah ambang.</small></div>' + (subAda.length ? grafikCapaian(subAda.map(function (s) { return { l: s.kode, v: s.capaian, t: s.tuntas, tip: s.kode + (s.deskripsi ? ': ' + s.deskripsi : '') + (s.capaian !== null ? ' · capaian ' + fmtA(s.capaian) + '% · tuntas ' + fmtA(s.tuntas) + '% dari ' + s.n + ' mahasiswa · ' + s.butir + ' butir' : '') }; }), ambang) : '<p class="meta">Mata kuliah belum punya Sub-CPMK dan belum ada butir yang dipetakan.</p>') + '</div>';
  var kolCap = function (lbl) { return [{ l: lbl, h: function (r) { return '<b>' + esc(r.kode) + '</b><br><small class="meta" style="white-space:normal">' + esc(String(r.deskripsi || '').slice(0, 120)) + '</small>'; } }, { l: 'Butir', k: 'butir', pendek: true }, { l: 'Capaian', h: function (r) { return r.capaian === null ? '–' : fmtA(r.capaian) + '%'; }, pendek: true }, { l: 'Tuntas', h: function (r) { return r.tuntas === null ? '–' : fmtA(r.tuntas) + '%'; }, pendek: true }, { l: 'Status', h: function (r) { return r.capaian === null ? pil('belum', 'Belum diukur') : r.capaian >= ambang ? pil('selesai', 'Tercapai') : pil('kritis', 'Di bawah ambang'); } }]; };
  h += '<div class="g2" style="margin-bottom:16px"><div class="kartu"><div class="judul-bag"><h2>CPMK</h2></div>' + tabelHTML(kolCap('CPMK'), A.perCpmk, { per: 50, kosong: 'CPMK belum diisi.' }) + '</div><div class="kartu"><div class="judul-bag"><h2>CPL</h2></div>' + tabelHTML(kolCap('CPL'), A.perCpl, { per: 50, kosong: 'CPL belum diisi.' }) + '</div></div>';

  // analisis butir
  var bloom = Object.keys(A.bloom).sort().map(function (k) { return '<span class="pil garis">' + esc(k) + ': ' + A.bloom[k] + '</span>'; }).join(' ');
  h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Analisis butir</h2><small class="meta">Sebaran Bloom: ' + (bloom || '–') + '</small></div>' + tabelHTML([{ l: 'Butir', h: function (b) { return '<b>' + esc(b.kode) + '</b>' + (dipakai.length > 1 ? '<br><small class="meta">' + esc(b.asesmen) + '</small>' : ''); } }, { l: 'Sub-CPMK', h: function (b) { return esc(b.subCpmk || '–') + (b.subDiRps ? '' : ' <span class="pil s-menunggu">di luar RPS</span>'); } }, { l: 'Bloom', k: 'bloom', pendek: true }, { l: 'Kunci', h: function (b) { return esc(b.tipe === 'pg' ? b.kunci : 'maks ' + b.maks); }, pendek: true },
    { l: 'p (kesukaran)', h: function (b) { return fmtA(b.p, 2) + ' <small class="meta">' + labelP(b.p) + '</small>'; } }, { l: 'D (daya beda)', h: function (b) { return b.D === null ? '–' : fmtA(b.D, 2) + ' ' + (b.D < 0.2 ? pil('kritis', labelD(b.D)) : '<small class="meta">' + labelD(b.D) + '</small>'); } }],
    A.perButir, { per: 60, kosong: 'Belum ada butir yang bisa dihitung.' }) + '<small class="meta">α: ' + A.reliabilitas.map(function (r) { return esc(r.judul) + ' ' + fmtA(r.alpha, 2) + ' (k=' + r.k + ', n=' + r.n + ')'; }).join(' · ') + '</small></div>';

  // remedial
  var rem = A.mahasiswa.filter(function (s) { return s.bawah.length; });
  h += '<div class="kartu" style="margin-bottom:16px"><div class="judul-bag"><h2>Perlu remedial</h2><small class="meta">' + rem.length + ' dari ' + A.nMahasiswa + ' mahasiswa punya Sub-CPMK di bawah ambang</small>' + (rem.length ? '<div class="isi-kanan"><button class="btn kecil" data-obe-remedial>' + ikon('unduh', 'k') + ' XLSX</button></div>' : '') + '</div>' +
    tabelHTML([{ l: 'NIM', k: 'nim', pendek: true }, { l: 'Nama', k: 'nama' }, { l: 'Nilai', h: function (s) { return s.persen === null ? '–' : fmtA(s.persen) + '%'; }, pendek: true }, { l: 'Sub-CPMK di bawah ambang', h: function (s) { return s.bawah.map(function (k) { return '<span class="pil s-kritis">' + esc(k) + ' ' + fmtA(s.perSub[k], 0) + '%</span>'; }).join(' '); } }], urutkan(rem, function (s) { return s.persen === null ? 999 : s.persen; }), { per: 50, kosong: 'Semua mahasiswa mencapai ambang pada Sub-CPMK yang diukur.' }) + '</div>';

  h += '<details class="kartu" style="margin-bottom:16px"><summary style="cursor:pointer;font-weight:600">Cara menghitung</summary><div class="meta" style="margin-top:10px;line-height:1.7">' +
    '<b>Capaian Sub-CPMK</b> = Σ skor butir yang dipetakan ke Sub-CPMK itu ÷ Σ skor maksimumnya, untuk seluruh mahasiswa yang mengerjakan.<br>' +
    '<b>Tuntas</b> = persentase mahasiswa yang skor pribadinya pada Sub-CPMK itu ≥ ambang.<br>' +
    '<b>CPMK</b> dan <b>CPL</b> menggabungkan butir lewat kolom induk: Sub-CPMK → CPMK → CPL (Teaching Ops → Mata kuliah & CPL).<br>' +
    '<b>p</b> = rerata skor butir ÷ skor maksimum. <b>D</b> = (rerata 27% kelompok atas − rerata 27% kelompok bawah) ÷ skor maksimum, kelompok disusun dari skor total asesmen.<br>' +
    '<b>α Cronbach</b> = k/(k−1) × (1 − Σ varians butir ÷ varians skor total), varians populasi. Untuk butir benar/salah nilainya setara KR-20.<br>' +
    'Label p (&lt;0,30 sulit; 0,30–0,70 sedang; &gt;0,70 mudah) dan D (≥0,40; 0,30; 0,20) adalah konvensi umum analisis butir klasik. Sesuaikan dengan pedoman prodi bila berbeda.</div></details>';
  return h;
}

function pasangObe(el, ctx, o) {
  var q = function (s) { return el.querySelector(s); };
  if (q('[data-obe-impor]')) q('[data-obe-impor]').onclick = function () { bukaWizardAsesmen(o); };
  el.querySelectorAll('[data-asm]').forEach(function (r) { r.onclick = function () { bukaWizardAsesmen(o, Store.get('assessments', r.getAttribute('data-asm'))); }; });
  if (q('[data-pilih-asm]')) q('[data-pilih-asm]').onchange = function (e) { ctx.hst.asm = e.target.value; Router.tampilkan(true); };
  if (q('[data-ambang]')) q('[data-ambang]').onchange = function (e) { var v = Number(e.target.value); if (v > 0 && v <= 100) { ctx.hst.ambang = v; Router.tampilkan(true); } };
  var x = ctx._obe; if (!x) return;
  var nm = function (s) { return String(s).replace(/[^\w.-]+/g, '_').slice(0, 60); }, c = x.c, A = x.A;
  var lembarMhs = function (daftar) { var subs = A.perSub.filter(function (s) { return s.butir; }).map(function (s) { return s.kode; }); return { nama: 'Mahasiswa', kolom: [{ l: 'NIM', k: 'nim' }, { l: 'Nama', k: 'nama' }, { l: 'Asesmen diikuti', k: 'ikut' }, { l: 'Nilai (%)', k: 'persen' }].concat(subs.map(function (k) { return { l: k + ' (%)', v: function (r) { return r.perSub[k] === undefined ? '' : r.perSub[k]; } }; })).concat([{ l: 'Sub-CPMK di bawah ambang', v: function (r) { return r.bawah.join(', '); } }]), baris: daftar }; };
  if (q('[data-obe-remedial]')) q('[data-obe-remedial]').onclick = function () { Ekspor.unduh('remedial_' + nm(c.kode || o.offeringId) + '_' + nm(o.kelas || '') + '.xlsx', Ekspor.xlsx([lembarMhs(A.mahasiswa.filter(function (s) { return s.bawah.length; }))])); };
  if (q('[data-obe-unduh]')) q('[data-obe-unduh]').onclick = function () {
    var cap = function (nama, rows) { return { nama: nama, kolom: [{ l: 'Kode', k: 'kode' }, { l: 'Deskripsi', k: 'deskripsi' }, { l: 'Butir', k: 'butir' }, { l: 'Mahasiswa', k: 'n' }, { l: 'Capaian (%)', k: 'capaian' }, { l: 'Tuntas (%)', k: 'tuntas' }, { l: 'Ambang (%)', v: function () { return A.ambang; } }], baris: rows }; };
    Ekspor.unduh('capaian-obe_' + nm(c.kode || o.offeringId) + '_' + nm(o.kelas || '') + '.xlsx', Ekspor.xlsx([lembarMhs(A.mahasiswa), cap('Sub-CPMK', A.perSub), cap('CPMK', A.perCpmk), cap('CPL', A.perCpl),
      { nama: 'Butir', kolom: [{ l: 'Asesmen', k: 'asesmen' }, { l: 'Butir', k: 'kode' }, { l: 'Tipe', k: 'tipe' }, { l: 'Kunci', k: 'kunci' }, { l: 'Maks', k: 'maks' }, { l: 'Sub-CPMK', k: 'subCpmk' }, { l: 'Bloom', k: 'bloom' }, { l: 'n', k: 'n' }, { l: 'p', k: 'p' }, { l: 'D', k: 'D' }], baris: A.perButir },
      { nama: 'Catatan data', kolom: [{ l: 'Asesmen', k: 'asesmen' }, { l: 'Jenis', k: 'jenis' }, { l: 'Rincian', k: 'rinci' }], baris: A.anomali }]));
  };
}
