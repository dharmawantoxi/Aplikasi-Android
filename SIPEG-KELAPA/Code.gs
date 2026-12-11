/**
 * =====================================================================
 * SANTAN KELAPA — Sistem Administrasi dan Notifikasi Tata Kelola Kepegawaian Kelapa
 * Code.gs — Backend utama (Google Apps Script)
 * Instansi : Kelurahan Kelapa, Kec. Kelapa, Kab. Bangka Barat,
 *            Prov. Kepulauan Bangka Belitung
 * Tagline  : "Administrasi Tertib, Arsip Digital Terintegrasi, Kinerja Terpantau."
 *
 * Pasangkan dengan: index.html (frontend) dan setup.gs (instalasi database).
 * =====================================================================
 */

const APP_CONFIG = {
  APP_NAME: 'SANTAN KELAPA',
  APP_FULL: 'Sistem Administrasi dan Notifikasi Tata Kelola Kepegawaian Kelapa',
  INSTANSI: 'Kelurahan Kelapa',
  WILAYAH: 'Kecamatan Kelapa, Kabupaten Bangka Barat, Provinsi Kepulauan Bangka Belitung',
  TAGLINE: 'Administrasi Tertib, Arsip Digital Terintegrasi, Kinerja Terpantau.',
  TZ: 'Asia/Jakarta'
};

/** Operator dapat menggunakan modul kerja; akun istimewa dan backup tetap dilindungi. */
const MODULES = ['DASHBOARD', 'PEGAWAI', 'FOTO', 'ARSIP', 'E_KINERJA', 'SKP', 'VERIFIKASI',
  'MONITORING_KP', 'MONITORING_KGB', 'NOTIFIKASI', 'LAPORAN', 'PERSETUJUAN', 'PENGGUNA', 'LOG', 'BACKUP', 'PENGATURAN'];

const KATEGORI_FILL = ['01_IDENTITAS','02_SK_PENGANGKATAN','03_KEPANGKATAN','04_KENAIKAN_GAJI_BERKALA','05_JABATAN_DAN_MUTASI','06_PENDIDIKAN','07_DIKLAT_DAN_SERTIFIKAT','08_E_KINERJA','09_SKP','10_PENILAIAN_KINERJA','11_CUTI_DAN_IZIN','12_PENGHARGAAN','13_DISIPLIN','14_DOKUMEN_LAINNYA'];

const STATUS_DOKUMEN = ['MENUNGGU', 'DIPERIKSA', 'TERVERIFIKASI', 'PERLU_PERBAIKAN', 'DITOLAK', 'DIARSIPKAN'];

const SUBFOLDER_FOTO = ['FOTO_UTAMA', 'FOTO_LAMA', 'THUMBNAIL'];

/** Kategori dokumen default (dapat disesuaikan super admin melalui Pengaturan) */
const DEFAULT_KATEGORI = [
  { kode: '01_IDENTITAS', label: 'Identitas', sub: ['KTP', 'Kartu Keluarga', 'NPWP', 'Kartu Pegawai', 'Dokumen Pendukung'] },
  { kode: '02_SK_PENGANGKATAN', label: 'SK Pengangkatan', sub: ['SK CPNS', 'SK PNS', 'SK PPPK', 'SK Pengangkatan Pertama'] },
  { kode: '03_KEPANGKATAN', label: 'Kepangkatan', sub: ['SK Pangkat Pertama', 'SK Pangkat Sebelumnya', 'SK Pangkat Terakhir', 'Dokumen Usulan Kenaikan Pangkat'] },
  { kode: '04_KENAIKAN_GAJI_BERKALA', label: 'Kenaikan Gaji Berkala', sub: ['SK KGB Pertama', 'SK KGB Sebelumnya', 'SK KGB Terakhir', 'Dokumen Pendukung KGB'] },
  { kode: '05_JABATAN_DAN_MUTASI', label: 'Jabatan dan Mutasi', sub: ['SK Jabatan', 'SK Mutasi', 'SK Rotasi', 'SK Penugasan', 'SK Pemberhentian Jabatan'] },
  { kode: '06_PENDIDIKAN', label: 'Pendidikan', sub: ['Ijazah', 'Transkrip Nilai', 'Dokumen Penyetaraan'] },
  { kode: '07_DIKLAT_DAN_SERTIFIKAT', label: 'Diklat dan Sertifikat', sub: ['Sertifikat Diklat', 'Sertifikat Pelatihan', 'Sertifikat Bimtek', 'Sertifikat Seminar', 'Sertifikat Webinar'] },
  { kode: '11_CUTI_DAN_IZIN', label: 'Cuti dan Izin', sub: ['Dokumen Cuti', 'Dokumen Izin', 'Surat Tugas'] },
  { kode: '12_PENGHARGAAN', label: 'Penghargaan', sub: ['Penghargaan', 'Satya Lencana'] },
  { kode: '13_DISIPLIN', label: 'Disiplin', sub: ['Dokumen Disiplin'] },
  { kode: '14_DOKUMEN_LAINNYA', label: 'Dokumen Lainnya', sub: ['Lainnya'] }
];

const DEFAULT_CHECKLIST_KP = ['SK Pangkat Terakhir', 'Penetapan Angka Kredit (PAK) / DUK', 'SKP / Penilaian Kinerja Terakhir', 'Biodata PNS (1.44A)', 'Berkas Digital PNS-K', 'Surat Pernyataan Kejujuran', 'Dokumen Dukungan Lainnya'];
const DEFAULT_CHECKLIST_KGB = ['SK KGB Terakhir', 'SK Pangkat Terakhir', 'Biodata PNS / PPPK', 'Surat Pernyataan', 'Pengesahan Berkas Digital (PNS-K)'];

/** Skema seluruh sheet (urutan kolom). ID pegawai = relasi utama, NIP = identitas pencarian. */
const SCHEMAS = {
  USERS: ['id', 'username', 'email', 'nama_lengkap', 'password_hash', 'salt', 'role', 'permissions', 'status', 'avatar_file_id', 'last_login', 'created_at', 'updated_at', 'pegawai_id'],
  PEGAWAI: ['id', 'nip', 'nik', 'nama_lengkap', 'gelar_depan', 'gelar_belakang', 'tempat_lahir', 'tanggal_lahir', 'jenis_kelamin', 'agama', 'status_perkawinan', 'alamat', 'no_hp', 'email', 'kontak_darurat', 'jenis_kepegawaian', 'status_pegawai', 'pangkat', 'golongan', 'jabatan', 'unit_kerja', 'pendidikan_terakhir', 'program_studi', 'tmt_cpns', 'tmt_pns', 'tmt_pangkat_terakhir', 'tmt_jabatan', 'no_sk_pengangkatan', 'kode_folder', 'folder_drive_id', 'foto_file_id', 'foto_thumb_id', 'created_at', 'updated_at', 'tmt_pppk_mulai', 'tmt_pppk_akhir'],
  FOTO_PEGAWAI: ['id', 'pegawai_id', 'nip', 'nama_file', 'drive_file_id', 'thumb_file_id', 'versi', 'ukuran', 'mime_type', 'tanggal_unggah', 'pengunggah', 'status_aktif', 'created_at', 'updated_at'],
  JABATAN: ['id', 'nama_jabatan', 'kelas_jabatan', 'status', 'created_at', 'updated_at'],
  UNIT_KERJA: ['id', 'nama_unit', 'status', 'created_at', 'updated_at'],
  ARSIP_DOKUMEN: ['id', 'pegawai_id', 'nip', 'kategori', 'sub_kategori', 'nama_dokumen', 'nomor_dokumen', 'tanggal_dokumen', 'tahun', 'nama_file', 'drive_file_id', 'ukuran', 'mime_type', 'status', 'keterangan', 'pengunggah', 'created_at', 'updated_at', 'tmt_kgb', 'gaji_pokok', 'sinkron_kgb'],
  E_KINERJA: ['id', 'pegawai_id', 'nip', 'tahun', 'periode', 'kategori', 'sub_kategori', 'nama_dokumen', 'nama_file', 'drive_file_id', 'ukuran', 'mime_type', 'status', 'keterangan', 'pengunggah', 'created_at', 'updated_at'],
  SKP: ['id', 'pegawai_id', 'nip', 'tahun', 'periode', 'jenis_dokumen', 'nama_dokumen', 'nama_file', 'drive_file_id', 'ukuran', 'mime_type', 'status', 'keterangan', 'pengunggah', 'created_at', 'updated_at'],
  PENILAIAN_KINERJA: ['id', 'pegawai_id', 'nip', 'tahun', 'periode', 'nilai_capaian', 'nilai_perilaku', 'predikat', 'keterangan', 'dokumen_file_id', 'pengunggah', 'created_at', 'updated_at'],
  RIWAYAT_PANGKAT: ['id', 'pegawai_id', 'nip', 'jenis_karier', 'pangkat', 'golongan', 'nomor_sk', 'tanggal_sk', 'tmt', 'keterangan', 'pengunggah', 'created_at', 'updated_at', 'arsip_id'],
  MONITORING_KP: ['id', 'pegawai_id', 'nip', 'pangkat', 'golongan', 'nomor_sk', 'tanggal_sk', 'tmt_pangkat_terakhir', 'perkiraan_tmt', 'status_dokumen', 'status_proses', 'checklist', 'catatan', 'created_at', 'updated_at'],
  RIWAYAT_KGB: ['id', 'pegawai_id', 'nip', 'gaji_pokok', 'nomor_sk', 'tanggal_sk', 'tmt_kgb', 'keterangan', 'pengunggah', 'created_at', 'updated_at', 'dokumen_id', 'arsip_id'],
  MONITORING_KGB: ['id', 'pegawai_id', 'nip', 'gaji_pokok', 'nomor_sk', 'tanggal_sk', 'tmt_kgb_terakhir', 'perkiraan_tmt', 'status_dokumen', 'checklist', 'catatan', 'created_at', 'updated_at'],
  KGB_PENGINGAT: ['id', 'pegawai_id', 'tmt', 'jenis', 'tanggal', 'status', 'created_at', 'updated_at'],
  RIWAYAT_JABATAN: ['id', 'pegawai_id', 'nip', 'jenis', 'jabatan', 'unit_kerja', 'nomor_sk', 'tanggal_sk', 'tmt', 'keterangan', 'pengunggah', 'created_at', 'updated_at', 'arsip_id'],
  RIWAYAT_PENDIDIKAN: ['id', 'pegawai_id', 'nip', 'jenjang', 'institusi', 'program_studi', 'tahun_lulus', 'nomor_ijazah', 'keterangan', 'created_at', 'updated_at', 'arsip_id'],
  RIWAYAT_DIKLAT: ['id', 'pegawai_id', 'nip', 'jenis', 'nama_diklat', 'penyelenggara', 'nomor_sertifikat', 'tahun', 'jam_pelajaran', 'drive_file_id', 'keterangan', 'created_at', 'updated_at', 'arsip_id'],
  RIWAYAT_PERJANJIAN_PPPK: ['id', 'pegawai_id', 'nip', 'nomor', 'tanggal_mulai', 'tanggal_akhir', 'dokumen_id', 'keterangan', 'created_at', 'updated_at'],
  VERIFIKASI_DOKUMEN: ['id', 'dokumen_id', 'dokumen_tipe', 'pegawai_id', 'nip', 'nama_dokumen', 'operator', 'tanggal_periksa', 'hasil', 'catatan', 'created_at', 'updated_at'],
  RIWAYAT_REVISI: ['id', 'dokumen_id', 'dokumen_tipe', 'pegawai_id', 'nip', 'aksi', 'versi_lama', 'versi_baru', 'file_lama_id', 'file_baru_id', 'keterangan', 'oleh', 'created_at', 'updated_at'],
  NOTIFIKASI: ['id', 'reminder_id', 'jenis_alarm', 'pegawai_id', 'nip', 'judul', 'pesan', 'tingkat', 'target_role', 'status', 'dibaca_oleh', 'dibaca_at', 'created_at', 'updated_at'],
  LOG_AKTIVITAS: ['id', 'user_id', 'username', 'aksi', 'modul', 'detail', 'created_at', 'updated_at'],
  PENGATURAN: ['key', 'value', 'keterangan', 'updated_at'],
  BACKUP_LOG: ['id', 'jenis', 'nama_file', 'file_id', 'ukuran', 'status', 'oleh', 'catatan', 'created_at', 'updated_at']
};

/* ==================== UTILITAS DASAR ==================== */

function nowStr_() { return Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'yyyy-MM-dd HH:mm:ss'); }
function todayStr_() { return Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'yyyy-MM-dd'); }
function uid_(prefix) {
  const rnd = Utilities.getUuid().replace(/-/g, '').substring(0, 10).toUpperCase();
  return (prefix ? prefix + '-' : '') + rnd;
}
function OK_(data) { const r = { ok: true }; if (data !== undefined && data !== null) r.data = data; return r; }
function errObj_(err) {
  const msg = (err && err.message) ? err.message : String(err);
  return { ok: false, error: msg };
}
function normDate_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    if (isNaN(v.getTime())) return '';
    const hasTime = v.getHours() !== 0 || v.getMinutes() !== 0 || v.getSeconds() !== 0;
    return Utilities.formatDate(v, APP_CONFIG.TZ, hasTime ? 'yyyy-MM-dd HH:mm:ss' : 'yyyy-MM-dd');
  }
  return String(v);
}
function num_(v) { const n = parseFloat(v); return isNaN(n) ? 0 : n; }

// Reuse only the Spreadsheet handle within one API request, never its data.
let apiRequestActive_ = false, apiSpreadsheetCache_ = null, apiPegawaiSchemaChecked_ = false;
function getSpreadsheet_() {
  if (apiRequestActive_ && apiSpreadsheetCache_) return apiSpreadsheetCache_;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Spreadsheet database belum dikonfigurasi. Jalankan setup.gs terlebih dahulu.');
  if (apiRequestActive_) apiSpreadsheetCache_ = ss;
  return ss;
}

function getSheet_(name) {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(name);
  if (!sh && SCHEMAS[name]) {
    sh = ss.insertSheet(name);
    if (sh.getMaxColumns() < SCHEMAS[name].length) sh.insertColumnsAfter(sh.getMaxColumns(), SCHEMAS[name].length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, SCHEMAS[name].length).setValues([SCHEMAS[name]]).setFontWeight('bold').setBackground('#16294d').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  if (!sh) throw new Error('Sheet tidak ditemukan: ' + name);
  if (name === 'USERS') ensureUserEmployeeColumn_(sh);
  if (name === 'RIWAYAT_PERJANJIAN_PPPK' && (sh.getMaxColumns() < SCHEMAS[name].length || sh.getRange(1, 1, 1, SCHEMAS[name].length).getValues()[0].some(function(v, i) { return v !== SCHEMAS[name][i]; }))) throw new Error('Header RIWAYAT_PERJANJIAN_PPPK tidak sesuai. Cadangkan dan periksa sheet sebelum melanjutkan.');
  if (['RIWAYAT_PANGKAT','RIWAYAT_KGB','RIWAYAT_JABATAN','RIWAYAT_PENDIDIKAN','RIWAYAT_DIKLAT'].indexOf(name) !== -1) ensureHistoryArchiveColumn_(sh, name);
  if (name === 'PEGAWAI' && (!apiRequestActive_ || !apiPegawaiSchemaChecked_)) {
    ensurePegawaiTmtColumns_(sh);
    if (apiRequestActive_) apiPegawaiSchemaChecked_ = true;
  }
  return sh;
}

// The previous 13 account columns are immutable; append only into an empty
// column. A conflicting custom header or value must never be overwritten.
function ensureUserEmployeeColumn_(sh) {
  const cols = SCHEMAS.USERS, col = cols.length, max = sh.getMaxColumns();
  if (max < col-1 || sh.getRange(1,1,1,col-1).getValues()[0].some(function(v,i){return v !== cols[i];})) throw new Error('Header USERS tidak sesuai. Cadangkan dan periksa spreadsheet.');
  if (max >= col && sh.getRange(1,col).getValue() === 'pegawai_id') return;
  if (max >= col) {
    const header = sh.getRange(1,col).getValue(), n = sh.getLastRow()-1;
    const values = n > 0 ? sh.getRange(2,col,n,1).getValues() : [];
    if ((header !== '' && header !== null) || values.some(function(r){return r[0] !== '' && r[0] !== null;})) throw new Error('Kolom pegawai_id pada USERS berisi data lain. Cadangkan dan periksa spreadsheet.');
  } else sh.insertColumnsAfter(max,col-max);
  sh.getRange(1,col).setValue('pegawai_id').setFontWeight('bold').setBackground('#16294d').setFontColor('#ffffff');
  sh.getRange(1,col,sh.getMaxRows(),1).setNumberFormat('@');
}

// Add an optional archive link without touching custom columns or existing rows.
function ensureHistoryArchiveColumn_(sh, name) {
  const cols = SCHEMAS[name], column = cols.length, max = sh.getMaxColumns();
  if (max < column - 1 || sh.getRange(1,1,1,column-1).getValues()[0].some(function(v,i) { return v !== cols[i]; })) throw new Error('Header ' + name + ' tidak sesuai. Cadangkan dan periksa sheet.');
  if (max >= column && sh.getRange(1, column).getValue() === 'arsip_id') return;
  if (max >= column) {
    const header = sh.getRange(1,column).getValue(), n = sh.getLastRow()-1;
    const data = n > 0 ? sh.getRange(2,column,n,1).getValues() : [];
    if ((header !== '' && header !== null) || data.some(function(r) { return r[0] !== '' && r[0] !== null; })) throw new Error('Kolom arsip_id pada ' + name + ' berisi data lain. Cadangkan dan periksa sheet.');
  } else sh.insertColumnsAfter(max, column-max);
  sh.getRange(1,column).setValue('arsip_id').setFontWeight('bold').setBackground('#16294d').setFontColor('#ffffff');
  sh.getRange(1,column,sh.getMaxRows(),1).setNumberFormat('@');
}

// Append only to empty columns; never overwrite custom sheet data. Calls from
// web API and scheduled backup are protected by the existing script lock.
function ensurePegawaiTmtColumns_(sh) {
  const cols = SCHEMAS.PEGAWAI, start = cols.length - 1;
  const max = sh.getMaxColumns(), last = sh.getLastRow(), missing = [];
  for (let i = 0; i < 2; i++) {
    const column = start + i, expected = cols[column - 1];
    if (column > max) { missing.push(column); continue; }
    const header = sh.getRange(1, column).getValue();
    if (header === expected) continue;
    const values = last > 1 ? sh.getRange(2, column, last - 1, 1).getValues() : [];
    if ((header !== '' && header !== null) || values.some(function(row) { return row[0] !== '' && row[0] !== null; })) {
      throw new Error('Kolom baru TMT PPPK pada sheet PEGAWAI sudah berisi data lain. Cadangkan dan periksa spreadsheet sebelum memperbarui.');
    }
    missing.push(column);
  }
  if (missing.length) {
    if (max < start - 1) throw new Error('Struktur sheet PEGAWAI belum lengkap. Periksa dan cadangkan spreadsheet.');
    const prior = sh.getRange(1, 1, 1, start - 1).getValues()[0];
    if (prior.some(function(value, i) { return value !== cols[i]; })) throw new Error('Header sheet PEGAWAI tidak sesuai. Periksa dan cadangkan spreadsheet.');
  }
  if (max < cols.length) sh.insertColumnsAfter(max, cols.length - max);
  missing.forEach(function(column) {
    sh.getRange(1, column).setValue(cols[column - 1]).setFontWeight('bold').setBackground('#16294d').setFontColor('#ffffff');
    sh.getRange(1, column, sh.getMaxRows(), 1).setNumberFormat('@');
  });
}

/** Baca seluruh baris sheet menjadi array objek (nilai Date dinormalkan ke string) */
function readAll_(name, existingSheet) {
  const sh = existingSheet || getSheet_(name);
  const cols = SCHEMAS[name];
  const lr = sh.getLastRow();
  if (lr < 2) return [];
  const values = sh.getRange(2, 1, lr - 1, cols.length).getValues();
  return values.map(function (row, i) {
    const o = { _row: i + 2 };
    cols.forEach(function (c, j) { o[c] = normDate_(row[j]); });
    return o;
  }).filter(function (o) { return o.id || o.key; });
}

function findObj_(name, id) {
  const list = readAll_(name);
  for (let i = 0; i < list.length; i++) if (list[i].id === id || list[i].key === id) return list[i];
  return null;
}

function insertObj_(name, obj, idPrefix, extra) {
  const sh = getSheet_(name);
  const cols = SCHEMAS[name];
  const row = {};
  if (idPrefix) obj.id = obj.id || uid_(idPrefix);
  obj.created_at = obj.created_at || nowStr_();
  obj.updated_at = nowStr_();
  cols.forEach(function (c) { row[c] = (obj[c] === undefined || obj[c] === null) ? '' : obj[c]; });
  sh.appendRow(cols.map(function (c) { return sheetLiteral_(row[c]); }));
  return row;
}

function updateObj_(name, id, patch) {
  const sh = getSheet_(name);
  const cols = SCHEMAS[name];
  const list = readAll_(name, sh);
  let target = null;
  for (let i = 0; i < list.length; i++) { if (list[i].id === id || list[i].key === id) { target = list[i]; break; } }
  if (!target) throw new Error('Data tidak ditemukan (' + name + '): ' + id);
  patch.updated_at = nowStr_();
  Object.keys(patch).forEach(function (k) { target[k] = patch[k]; });
  const rowVals = cols.map(function (c) {
    const v = target[c];
    return sheetLiteral_((v === undefined || v === null) ? '' : v);
  });
  sh.getRange(target._row, 1, 1, cols.length).setValues([rowVals]);
  return target;
}

function deleteObj_(name, id) {
  const sh = getSheet_(name);
  const list = readAll_(name, sh);
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id || list[i].key === id) { sh.deleteRow(list[i]._row); return true; }
  }
  throw new Error('Data tidak ditemukan: ' + id);
}

function getSettingsObj_() {
  try {
    const props = PropertiesService.getScriptProperties();
    const cached = props.getProperty('SETTINGS_JSON');
    if (cached) return JSON.parse(cached);
  } catch (e) { /* abaikan */ }
  const out = {};
  try {
    const sh = getSheet_('PENGATURAN');
    const vals = sh.getDataRange().getValues();
    for (let i = 1; i < vals.length; i++) { if (vals[i][0]) out[vals[i][0]] = normDate_(vals[i][1]); }
  } catch (e) { /* sheet belum ada */ }
  return out;
}
function invalidateSettingsCache_() {
  try { PropertiesService.getScriptProperties().deleteProperty('SETTINGS_JSON'); } catch (e) { }
}
function saveSetting_(key, value) {
  const sh = getSheet_('PENGATURAN');
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (vals[i][0] === key) {
      sh.getRange(i + 1, 2, 1, 3).setValues([[value, '', nowStr_()]]);
      invalidateSettingsCache_(); return;
    }
  }
  sh.appendRow([key, value, '', nowStr_()]);
  invalidateSettingsCache_();
}

function logActivity_(sess, aksi, modul, detail) {
  try {
    insertObj_('LOG_AKTIVITAS', {
      user_id: sess ? sess.userId : '', username: sess ? sess.username : '',
      aksi: aksi, modul: modul, detail: String(detail || '').substring(0, 500)
    }, 'LOG');
  } catch (e) { /* log tidak boleh memblokir proses utama */ }
}

/* ==================== AUTENTIKASI & HAK AKSES ==================== */

function sCache_() { return CacheService.getScriptCache(); }
function sessKey_(token) { return 'SESS_' + token; }

function hashPassword_(password, salt) {
  const s = getSettingsObj_();
  const pepper = s.PEPPER || 'sipeg-kelapa';
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '::' + password + '::' + pepper, Utilities.Charset.UTF_8);
  return raw.map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('');
}

function putSession_(token, sess, hours) {
  const h = Math.min(Math.max(parseInt(hours, 10) || 6, 1), 6); // CacheService maks 6 jam
  sCache_().put(sessKey_(token), JSON.stringify(sess), Math.floor(h * 3600));
}

function requireSession_(payload, allowPendingEmployee) {
  const token = payload && payload.token;
  if (!token) throw new Error('Akses ditolak: sesi tidak ditemukan. Silakan login_ kembali.');
  const raw = sCache_().get(sessKey_(token));
  if (!raw) throw new Error('Sesi berakhir. Silakan login_ kembali.');
  const sess = JSON.parse(raw);
  const current = findObj_('USERS', sess.userId);
  if (!current || current.status !== 'AKTIF' || current.password_hash !== sess.password_hash) throw new Error('Sesi tidak berlaku. Silakan login_ kembali.');
  if (['SUPER_ADMIN','OPERATOR','PEGAWAI'].indexOf(current.role) === -1) throw new Error('Sesi tidak berlaku. Silakan login kembali.');
  sess.role = current.role; sess.permissions = safeJson_(current.permissions, []); sess.status = current.status;
  sess.pegawai_id = current.role === 'PEGAWAI' ? String(current.pegawai_id || '') : '';
  if (current.role === 'PEGAWAI') {
    if (!sess.pegawai_id) {
      if (!allowPendingEmployee) throw new Error('Lengkapi data pegawai terlebih dahulu.');
    } else {
      const p = findObj_('PEGAWAI', sess.pegawai_id);
      if (!p || isPegawaiArchived_(p)) throw new Error('Akun tidak terhubung ke pegawai yang tersedia. Hubungi Super Admin.');
    }
  }
  if (sess.status === 'NONAKTIF') throw new Error('Akun Anda dinonaktifkan. Hubungi super admin.');
  return sess;
}

function requireModule_(sess, mod) {
  if (!mod) return;
  if (mod === '!SUPER_ADMIN' || mod === 'PENGGUNA') {
    if (sess.role !== 'SUPER_ADMIN') throw new Error('Operasi tidak tersedia.');
    return;
  }
  if (sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR') return;
  if (sess.role === 'PEGAWAI' && ['DASHBOARD','PEGAWAI','FOTO','ARSIP','E_KINERJA','SKP','MONITORING_KP','MONITORING_KGB','NOTIFIKASI','LAPORAN','LOG'].indexOf(mod) !== -1) return;
  throw new Error('Akses ditolak.');
}

// Set only by the dispatcher, never from the request body. Direct calls to
// wrapped handlers have no action and therefore cannot bypass the allowlist.
let apiAction_ = '';
function authorizeEmployeeAction_(action, payload, sess) {
  if (['completeEmployeeProfile','tandaiSemuaNotifikasi','jalankanAlarm','saveKategori'].indexOf(action) !== -1) return;
  if (action === 'tandaiNotifikasi') {
    const n = payload.id && findObj_('NOTIFIKASI', payload.id);
    if (!n || n.pegawai_id !== sess.pegawai_id) throw new Error('Hanya dapat menandai notifikasi milik sendiri.');
    return;
  }
  if (['setPegawaiStatus','archivePegawai'].indexOf(action) !== -1) {
    if (payload.id !== sess.pegawai_id) throw new Error('Hanya dapat mengubah data milik sendiri.');
    return;
  }
  const reads = ['listPegawai','listPegawaiOptions','getPegawaiDetail','listFoto','listDokumen','listEkinerja','listSkp','listRiwayat','listMonitoringKP','listMonitoringKGB','getLaporan','listLog','getDashboard','listNotifikasi'];
  if (reads.indexOf(action) !== -1) return;
  const own = sess.pegawai_id;
  // Only the pre-write authorization check shares these reads. Nothing is
  // cached across requests or passed on to the mutation handler.
  const guardCache = Object.create(null);
  function guardRows(name) {
    if (!Object.prototype.hasOwnProperty.call(guardCache,name)) guardCache[name] = readAll_(name);
    return guardCache[name];
  }
  const person = guardRows('PEGAWAI').find(function(p) { return p.id === own; });
  if (!person) throw new Error('Pegawai tidak ditemukan.');
  if (guardRows('PEGAWAI').some(function(p) { return p.id !== own && ((person.folder_drive_id && p.folder_drive_id === person.folder_drive_id) || ((!person.folder_drive_id || !p.folder_drive_id) && folderLabel_(p) === folderLabel_(person))); })) throw new Error('Folder pegawai tidak unik. Hubungi Super Admin.');
  function owned(sheet,id) {
    const row = id && guardRows(sheet).find(function(r) { return r.id === id || r.key === id; });
    if (!row || row.pegawai_id !== own) throw new Error('Hanya dapat mengubah data milik sendiri.');
    return row;
  }
  // Files can be shared in inconsistent legacy data. Refuse to move or trash
  // any file referenced by another employee, even when this row is owned.
  function privateFile(id) {
    if (!id) return;
    const refs = [['PEGAWAI',['foto_file_id','foto_thumb_id']],['FOTO_PEGAWAI',['drive_file_id','thumb_file_id']],['ARSIP_DOKUMEN',['drive_file_id']],['E_KINERJA',['drive_file_id']],['SKP',['drive_file_id']],['PENILAIAN_KINERJA',['dokumen_file_id']],['RIWAYAT_DIKLAT',['drive_file_id']],['RIWAYAT_REVISI',['file_lama_id','file_baru_id']]];
    if (refs.some(function(x){return guardRows(x[0]).some(function(r){return (x[0] === 'PEGAWAI' ? r.id !== own : r.pegawai_id !== own) && x[1].some(function(k){return r[k] === id;});});})) throw new Error('File juga terhubung ke pegawai lain. Hubungi Super Admin.');
  }
  if (action === 'savePegawai') {
    if (!payload.id || payload.id !== own) throw new Error('Hanya dapat mengubah data milik sendiri.');
    return;
  }
  if (['uploadFoto','uploadDokumen','uploadEkinerja','uploadSkp'].indexOf(action) !== -1) {
    if (payload.pegawaiId !== own) throw new Error('Hanya dapat mengubah data milik sendiri.');
    if (action === 'uploadFoto') guardRows('FOTO_PEGAWAI').filter(function(r){return r.pegawai_id===own && r.status_aktif==='AKTIF';}).forEach(function(r){privateFile(r.drive_file_id);});
    return;
  }
  if (['saveRiwayat','savePerjanjianPppk','savePenilaian'].indexOf(action) !== -1) {
    if (!payload.data || payload.data.pegawai_id !== own) throw new Error('Hanya dapat mengubah data milik sendiri.');
    const sheet = action === 'saveRiwayat' ? RIWAYAT_SHEET[payload.tipe] : action === 'savePenilaian' ? 'PENILAIAN_KINERJA' : 'RIWAYAT_PERJANJIAN_PPPK';
    if (!sheet || !Object.prototype.hasOwnProperty.call(SCHEMAS,sheet)) throw new Error('Tipe riwayat tidak dikenal.');
    const original = payload.id ? owned(sheet,payload.id) : null;
    // Legacy raw Drive IDs are not a client-side upload interface. Preserve
    // existing IDs but never allow an employee to attach an arbitrary file ID.
    const legacyFileField = action === 'savePenilaian' ? 'dokumen_file_id' : (action === 'saveRiwayat' && payload.tipe === 'DIKLAT' ? 'drive_file_id' : '');
    if (legacyFileField) {
      const oldId = original ? String(original[legacyFileField] || '') : '';
      if (payload.data[legacyFileField] !== undefined && String(payload.data[legacyFileField] || '') !== oldId) throw new Error('Tautan file lama tidak dapat diubah. Gunakan dokumen arsip.');
      payload.data[legacyFileField] = oldId;
    }
    // Retry IDs are resolved again in saveRiwayat and checked there too.
    return;
  }
  const sheets = {setFotoAktif:'FOTO_PEGAWAI',deleteFoto:'FOTO_PEGAWAI',updateDokumenMeta:'ARSIP_DOKUMEN',replaceDokumen:'ARSIP_DOKUMEN',deleteDokumen:'ARSIP_DOKUMEN',deleteEkinerja:'E_KINERJA',deleteSkp:'SKP',deletePenilaian:'PENILAIAN_KINERJA',saveMonitoringKP:'MONITORING_KP',saveMonitoringKGB:'MONITORING_KGB',setKgbCompletion:'MONITORING_KGB'};
  if (Object.prototype.hasOwnProperty.call(sheets,action)) {
    const row = owned(sheets[action],payload.id);
    if (['setFotoAktif','deleteFoto','updateDokumenMeta','replaceDokumen','deleteDokumen','deleteEkinerja','deleteSkp'].indexOf(action)!==-1) {
      privateFile(row.drive_file_id); privateFile(row.thumb_file_id);
      if (action === 'setFotoAktif') guardRows('FOTO_PEGAWAI').filter(function(r){return r.pegawai_id===own && r.status_aktif==='AKTIF';}).forEach(function(r){privateFile(r.drive_file_id);});
    }
    return;
  }
  if (action === 'deleteRiwayat') {
    if (!Object.prototype.hasOwnProperty.call(RIWAYAT_SHEET,payload.tipe)) throw new Error('Tipe riwayat tidak dikenal.');
    owned(RIWAYAT_SHEET[payload.tipe],payload.id); return;
  }
  if (action === 'editKinerjaDokumen') {
    if (['E_KINERJA','SKP'].indexOf(payload.tipe)===-1) throw new Error('Jenis dokumen tidak valid.');
    const row=owned(payload.tipe,payload.id); privateFile(row.drive_file_id); return;
  }
  throw new Error('Operasi ini hanya tersedia untuk petugas.');
}

/** Pembungkus fungsi API: validasi sesi + hak akses + lock anti-tabrakan */
function W_(mod, fn) {
  const wrapped = function (payload) {
    try {
      const lock = LockService.getScriptLock();
      if (!lock.tryLock(30000)) throw new Error('Sistem sedang sibuk, coba beberapa saat lagi.');
      try {
        const fresh = requireSession_(payload, apiAction_ === 'completeEmployeeProfile');
        if (mod) requireModule_(fresh, mod);
        if (fresh.role === 'PEGAWAI') authorizeEmployeeAction_(apiAction_, payload, fresh);
        const r = fn(payload, fresh);
        return r || OK_();
      } finally { lock.releaseLock(); }
    } catch (err) { return errObj_(err); }
  };
  // This wrapper already validates the current user and permissions per request.
  wrapped.checksSession = true;
  return wrapped;
}

// Known accounts use a persistent, bounded per-account counter shared by their
// username and email aliases. Unknown names use best-effort cache only, so an
// attacker cannot fill Script Properties with arbitrary identifiers.
function loginGuardKey_(prefix, value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8);
  return prefix + bytes.map(function(b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function loginGuardStore_(user, username) {
  if (user) return {store: PropertiesService.getScriptProperties(), key: loginGuardKey_('LOGIN_GUARD_', user.id)};
  return {store: sCache_(), key: loginGuardKey_('LOGIN_UNKNOWN_', username.toLowerCase())};
}
function loginGuardRead_(guard, now) {
  const raw = guard.store.getProperty ? guard.store.getProperty(guard.key) : guard.store.get(guard.key);
  let state;
  try { state = JSON.parse(raw || 'null'); } catch (_) { state = null; }
  if (!state || !Number.isFinite(state.fails) || !Number.isFinite(state.until) || state.until <= now) return {fails:0,until:0};
  return state;
}
function loginGuardWrite_(guard, state) {
  const value = JSON.stringify(state);
  if (guard.store.setProperty) guard.store.setProperty(guard.key, value);
  else guard.store.put(guard.key, value, 900);
}
function loginGuardClear_(guard) {
  if (guard.store.deleteProperty) guard.store.deleteProperty(guard.key);
  else guard.store.remove(guard.key);
}
function clearAccountLoginGuard_(userId) {
  PropertiesService.getScriptProperties().deleteProperty(loginGuardKey_('LOGIN_GUARD_', userId));
}

function login_(payload) {
  payload = payload || {};
  const username = String(payload.username || '').trim();
  const password = String(payload.password || '');
  if (!username || !password) return errObj_(new Error('Username dan password wajib diisi.'));
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(30000)) throw new Error('Sistem sedang sibuk, coba beberapa saat lagi.');
    try {
      const users = readAll_('USERS');
      const matches = users.filter(function(u) { return String(u.username).toLowerCase() === username.toLowerCase() || String(u.email || '').toLowerCase() === username.toLowerCase(); });
      const user = matches.find(function(u) { return String(u.status) === 'AKTIF'; }) || matches[0];
      const guard = loginGuardStore_(user, username), now = Date.now(), state = loginGuardRead_(guard, now);
      const denied = 'Username atau password salah, atau login sementara dibatasi. Coba lagi setelah 15 menit.';
      if (state.fails >= 5) return errObj_(new Error(denied));
      if (!user || String(user.status) !== 'AKTIF' || hashPassword_(password, user.salt) !== user.password_hash) {
        const count = state.fails + 1;
        loginGuardWrite_(guard, {fails:count, until:now + 15 * 60 * 1000});
        logActivity_(user ? {userId:user.id,username:user.username} : null, 'LOGIN_GAGAL', 'AUTENTIKASI', 'Login gagal');
        return errObj_(new Error(denied));
      }
      if (['SUPER_ADMIN','OPERATOR','PEGAWAI'].indexOf(user.role) === -1) throw new Error('Akun tidak berlaku.');
      if (user.role === 'PEGAWAI' && user.pegawai_id) { const person = findObj_('PEGAWAI',user.pegawai_id); if (!person || isPegawaiArchived_(person)) throw new Error('Akun tidak terhubung ke pegawai yang tersedia. Hubungi Super Admin.'); }
      const s = getSettingsObj_();
      const token = Utilities.getUuid();
      const sess = { token: token, userId: user.id, username: user.username, nama: user.nama_lengkap, role: user.role, pegawai_id: user.role === 'PEGAWAI' ? String(user.pegawai_id || '') : '', permissions: safeJson_(user.permissions, []), status: user.status, avatar_file_id: user.avatar_file_id, password_hash: user.password_hash, loginAt: nowStr_() };
      putSession_(token, sess, s.SESSION_HOURS || 6);
      loginGuardClear_(guard);
      updateObj_('USERS', user.id, { last_login: nowStr_() });
      logActivity_(sess, 'LOGIN', 'AUTENTIKASI', 'Login berhasil');
      const publicSess = Object.assign({}, sess); delete publicSess.password_hash;
      return OK_({ token: token, user: publicSess, app: appInfo_() });
    } finally { lock.releaseLock(); }
  } catch (err) { return errObj_(err); }
}

function checkSession_(payload) {
  try { const sess = requireSession_(payload, true); delete sess.password_hash; return OK_({ user: sess, app: appInfo_() }); }
  catch (err) { return errObj_(err); }
}

function logout_(payload) {
  const token = payload && payload.token;
  if (token) { try { const sess = requireSession_(payload, true); logActivity_(sess, 'LOGOUT', 'AUTENTIKASI', 'Logout'); } catch (e) { } sCache_().remove(sessKey_(token)); }
  return OK_();
}

function changePassword_(payload) {
  return (function () {
    try {
      const sess = requireSession_(payload);
      const lock = LockService.getScriptLock();
      if (!lock.tryLock(30000)) return errObj_(new Error('Sistem sibuk.'));
      try {
        const user = findObj_('USERS', sess.userId);
        if (!user) throw new Error('Akun tidak ditemukan.');
        if (hashPassword_(String(payload.old_password || ''), user.salt) !== user.password_hash) throw new Error('Password lama salah.');
        const pw = String(payload.new_password || '');
        if (pw.length < 6) throw new Error('Password baru minimal 6 karakter.');
        const salt = Utilities.getUuid().replace(/-/g, '');
        updateObj_('USERS', user.id, { salt: salt, password_hash: hashPassword_(pw, salt) });
        logActivity_(sess, 'GANTI_PASSWORD', 'AUTENTIKASI', 'Mengganti password sendiri');
        return OK_();
      } finally { lock.releaseLock(); }
    } catch (err) { return errObj_(err); }
  })();
}

/** Lupa password → permintaan reset dikirim sebagai notifikasi ke SUPER ADMIN */
function requestPasswordReset_(payload) {
  const username = String((payload || {}).username || '').trim();
  if (!username) return errObj_(new Error('Isi username Anda.'));
  const reply = { pesan: 'Jika username terdaftar, permintaan pemulihan telah diteruskan ke pengelola aplikasi.' };
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(30000)) throw new Error('Sistem sedang sibuk, coba beberapa saat lagi.');
    try {
      const users = readAll_('USERS');
      const user = users.filter(function (u) { return String(u.username).toLowerCase() === username.toLowerCase() || String(u.email || '').toLowerCase() === username.toLowerCase(); })[0];
      const guard = user ? {store:PropertiesService.getScriptProperties(),key:loginGuardKey_('RESET_GUARD_', user.id)} : {store:sCache_(),key:loginGuardKey_('RESET_UNKNOWN_', username.toLowerCase())};
      const now = Date.now(), state = loginGuardRead_(guard, now);
      if (state.fails) return OK_(reply);
      if (user) {
        insertObj_('NOTIFIKASI', {
          reminder_id: 'RESET_' + user.id + '_' + todayStr_(), jenis_alarm: 'RESET_PASSWORD',
          pegawai_id: '', nip: '', judul: 'Permintaan Reset Password',
          pesan: 'Akun "' + user.username + '" meminta pemulihan password. Reset password melalui menu Pengguna.',
          tingkat: 'PERINGATAN', target_role: user.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'OPERATOR', status: 'BARU'
        }, 'NTF');
        logActivity_(null, 'MINTA_RESET_PASSWORD', 'AUTENTIKASI', 'Permintaan reset akun terdaftar');
      }
      loginGuardWrite_(guard, {fails:1,until:now + 15 * 60 * 1000});
      return OK_(reply);
    } finally { lock.releaseLock(); }
  } catch (err) { return errObj_(err); }
}

function safeJson_(str, def) {
  try { const v = JSON.parse(str); return v === null || v === undefined ? def : v; } catch (e) { return def; }
}

// Preserve custom project settings and map only the former default in output.
// Never rewrite the stored value as part of a display-name change.
function displayAppName_(value) {
  const name = String(value || '').trim();
  return !name || name.toUpperCase() === 'SIPEG KELAPA' ? APP_CONFIG.APP_NAME : name;
}
function appInfo_() {
  const s = getSettingsObj_();
  return {
    APP_NAME: displayAppName_(s.APP_NAME), APP_FULL: APP_CONFIG.APP_FULL,
    INSTANSI: APP_CONFIG.INSTANSI, WILAYAH: APP_CONFIG.WILAYAH, TAGLINE: APP_CONFIG.TAGLINE
  };
}

/* ==================== WEB APP (doGet) ==================== */

// Public non-personal logo from this repository, pinned to a committed version.
// Google HTML Service ignores favicon links in the iframe's index.html; this
// must be configured on HtmlOutput instead. If unavailable, keep login usable.
const WEB_APP_FAVICON = 'https://raw.githubusercontent.com/dharmawantoxi/Aplikasi-Android/f485ec8f6f0c999ac2e9df36f221cbe7fbecc4f1/SIPEG-KELAPA/Windows/santan-icon.png';

function doGet(e) {
  e = e || {};
  const action = String((e.parameter && e.parameter.action) || '').toLowerCase();
  if (action === 'health') {
    return ContentService.createTextOutput(JSON.stringify({ ok: true, app: APP_CONFIG.APP_NAME, time: nowStr_() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const output = HtmlService.createTemplateFromFile('index').evaluate()
    .setTitle(APP_CONFIG.APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  try { output.setFaviconUrl(WEB_APP_FAVICON); } catch (err) { /* Never block the application over an icon. */ }
  return output;
}

function include_(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }
/* ==================== DRIVE: FOLDER & FILE HELPERS ==================== */

const ROOT_FOLDER_NAME = 'ARSIP DIGITAL KEPEGAWAIAN KELURAHAN KELAPA';

function getRootFolder_() {
  const s = getSettingsObj_();
  if (s.ROOT_FOLDER_ID) {
    try { return DriveApp.getFolderById(s.ROOT_FOLDER_ID); } catch (e) { /* buat ulang */ }
  }
  const f = DriveApp.createFolder(ROOT_FOLDER_NAME);
  saveSetting_('ROOT_FOLDER_ID', f.getId());
  return f;
}

function getBackupFolder_() {
  const root = getRootFolder_();
  const it = root.getFoldersByName('00_BACKUP_DATABASE');
  return it.hasNext() ? it.next() : root.createFolder('00_BACKUP_DATABASE');
}

function childFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function folderLabel_(pegawai) {
  return (pegawai.kode_folder || '000') + '_' + String(pegawai.nama_lengkap || 'PEGAWAI').replace(/[\\/:*?"<>|]/g, '-').toUpperCase();
}

/** Folder baru tetap mendapat semua subfolder; folder lama hanya diperiksa saat dibutuhkan. */
function ensurePegawaiFolders_(pegawai, initializeStandard) {
  let pf;
  if (pegawai.folder_drive_id) {
    try { pf = DriveApp.getFolderById(pegawai.folder_drive_id); } catch (e) { pf = null; }
  }
  // A missing employee folder still receives the full standard structure.
  const needsStandard = !!initializeStandard || !pf;
  if (!pf) pf = childFolder_(getRootFolder_(), folderLabel_(pegawai));
  if (pf.getName() !== folderLabel_(pegawai)) { try { pf.setName(folderLabel_(pegawai)); } catch (e) { } }
  if (needsStandard) {
    const sub = ['00_FOTO_PEGAWAI', '01_IDENTITAS', '02_SK_PENGANGKATAN', '03_KEPANGKATAN', '04_KENAIKAN_GAJI_BERKALA',
      '05_JABATAN_DAN_MUTASI', '06_PENDIDIKAN', '07_DIKLAT_DAN_SERTIFIKAT', '08_E_KINERJA', '09_SKP',
      '10_PENILAIAN_KINERJA', '11_CUTI_DAN_IZIN', '12_PENGHARGAAN', '13_DISIPLIN', '14_DOKUMEN_LAINNYA'];
    sub.forEach(function (s) { childFolder_(pf, s); });
  }
  return pf;
}

function fotoSubFolders_(pegawai) {
  const pf = ensurePegawaiFolders_(pegawai);
  const foto = childFolder_(pf, '00_FOTO_PEGAWAI');
  return { utama: childFolder_(foto, 'FOTO_UTAMA'), lama: childFolder_(foto, 'FOTO_LAMA'), thumb: childFolder_(foto, 'THUMBNAIL') };
}

function safeFileName_(name) {
  return String(name || 'file').replace(/[\\/:*?"<>|#]/g, '_').substring(0, 120);
}

/** Simpan base64 ke folder. Nama sama ditambah stempel waktu agar tidak menimpa. */
function saveBase64ToFolder_(folder, name, mime, dataB64) {
  const bytes = Utilities.base64Decode(dataB64);
  const b = bytes.map(function(x) { return x & 255; });
  const valid = (mime === 'application/pdf' && b[0] === 37 && b[1] === 80 && b[2] === 68 && b[3] === 70) || (mime === 'image/jpeg' && b[0] === 255 && b[1] === 216 && b[2] === 255) || (mime === 'image/png' && b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71);
  if (!valid) throw new Error('Format file tidak valid. Gunakan PDF, JPEG, atau PNG.');
  let fname = safeFileName_(name);
  const it = folder.getFilesByName(fname);
  if (it.hasNext()) fname = fname.replace(/(\.[^.]+)?$/, '_' + Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'yyyyMMdd_HHmmss') + '$1');
  const blob = Utilities.newBlob(bytes, mime || 'application/octet-stream', fname);
  return folder.createFile(blob);
}

function fileInfoPayload_(file) {
  const blob = file.getBlob();
  return { name: blob.getName(), mime: blob.getContentType(), size: blob.getBytes().length, data: Utilities.base64Encode(blob.getBytes()) };
}

// Photo limits remain separate. Legacy MAX_DOKUMEN_MB is retained in saved
// settings for compatibility, but no longer rejects document uploads.
function maxBytes_(kind) {
  const s = getSettingsObj_();
  return (parseFloat(s.MAX_FOTO_MB) || 5) * 1024 * 1024;
}

/** Access only files referenced by application records and permitted modules. */
function authorizedFile_(sess, id) {
  const sources = [ ['FOTO_PEGAWAI', 'FOTO', ['drive_file_id','thumb_file_id']], ['ARSIP_DOKUMEN','ARSIP',['drive_file_id']], ['E_KINERJA','E_KINERJA',['drive_file_id']], ['SKP','SKP',['drive_file_id']] ];
  for (let i=0;i<sources.length;i++) {
    const source = sources[i];
    const hasModule = sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI';
    const verifier = (sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI') && source[0] !== 'FOTO_PEGAWAI';
    const approver = (sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI') && source[0] !== 'FOTO_PEGAWAI';
    if (!hasModule && !verifier && !approver) continue;
    if (readAll_(source[0]).some(function(r) { return (hasModule || verifier || (approver && r.status === 'TERVERIFIKASI')) && source[2].some(function(k) { return r[k] && r[k] === id; }); })) return DriveApp.getFileById(id);
  }
  throw new Error('File tidak ditemukan atau akses ditolak.');
}
function previewFile_(payload) {
  try {
    const sess = requireSession_(payload), file = authorizedFile_(sess, payload.fileId);
    const max = (parseFloat(getSettingsObj_().MAX_PREVIEW_MB) || 10) * 1024 * 1024;
    if (file.getSize() > max) throw new Error('Ukuran file melebihi batas preview.');
    return OK_(fileInfoPayload_(file));
  } catch (err) { return errObj_(err); }
}
function downloadFile_(payload) {
  try { return OK_(fileInfoPayload_(authorizedFile_(requireSession_(payload), payload.fileId))); }
  catch (err) { return errObj_(err); }
}

/* ==================== MODUL PEGAWAI ==================== */

function nextKodeFolder_() {
  const list = readAll_('PEGAWAI');
  let max = 0;
  list.forEach(function (p) { const n = parseInt(p.kode_folder, 10); if (!isNaN(n) && n > max) max = n; });
  return String(max + 1).padStart(3, '0');
}

const JENIS_KEPEGAWAIAN = ['PNS', 'PPPK Penuh Waktu', 'PPPK Paruh Waktu'];

function validatePegawai_(data, editingId) {
  ['tmt_pppk_mulai', 'tmt_pppk_akhir'].forEach(function(k) {
    if (data[k] && !validIsoDate_(data[k])) throw new Error('Tanggal perjanjian PPPK tidak valid.');
  });
  if (data.tmt_pppk_mulai && data.tmt_pppk_akhir && data.tmt_pppk_akhir < data.tmt_pppk_mulai) throw new Error('Tanggal akhir PPPK tidak boleh sebelum tanggal mulai.');
  const nip = String(data.nip || '').trim();
  if (!data.nama_lengkap) throw new Error('Nama lengkap wajib diisi.');
  const jenis = String(data.jenis_kepegawaian || '');
  if (JENIS_KEPEGAWAIAN.indexOf(jenis) === -1) {
    const existing = editingId ? findObj_('PEGAWAI', editingId) : null;
    // Permit an unchanged nonempty historical value, but never invent a classification.
    if (!jenis || !existing || existing.jenis_kepegawaian !== jenis) throw new Error('Pilih jenis kepegawaian yang tersedia.');
  }
  if (nip && !/^\d{18}$/.test(nip)) throw new Error('NIP harus 18 digit angka (kosongkan bila belum memiliki NIP).');
  if (nip) {
    const dup = readAll_('PEGAWAI').filter(function (p) { return p.nip === nip && p.id !== editingId; });
    if (dup.length) throw new Error('NIP sudah terdaftar untuk pegawai lain: ' + dup[0].nama_lengkap);
  }
}

function isPegawaiArchived_(p) { return String(p.status_pegawai || '').indexOf('DIARSIPKAN|') === 0; }

const listPegawai = W_('PEGAWAI', function (payload, sess) {
  const list = readAll_('PEGAWAI').filter(function(p) { return (payload && payload.termasuk_arsip === true) || !isPegawaiArchived_(p); });
  const fotoCount = {};
  const docCount = {}, docVerified = {};
  // The employee menu does not display these counts. Keep the original API
  // behavior for other clients unless they explicitly request a lighter list.
  const ringkas = payload && payload.ringkas === true;
  const canFoto = sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI';
  const canArsip = sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI';
  if (!ringkas && canFoto) readAll_('FOTO_PEGAWAI').forEach(function (f) { fotoCount[f.pegawai_id] = (fotoCount[f.pegawai_id] || 0) + 1; });
  if (!ringkas && canArsip) readAll_('ARSIP_DOKUMEN').forEach(function (d) { docCount[d.pegawai_id] = (docCount[d.pegawai_id] || 0) + 1; if (d.status === 'TERVERIFIKASI' || d.status === 'DIARSIPKAN') docVerified[d.pegawai_id] = (docVerified[d.pegawai_id] || 0) + 1; });
  const q = String((payload && payload.q) || '').toLowerCase();
  const jenis = String((payload && payload.jenis) || '');
  const status = String((payload && payload.status) || '');
  let rows = list.map(function (p) {
    const item = Object.assign({}, p, { nama_gelar: [p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' ') });
    if (!canFoto) { delete item.foto_file_id; delete item.foto_thumb_id; }
    if (!ringkas && canFoto) item.total_foto = fotoCount[p.id] || 0;
    if (!ringkas && canArsip) Object.assign(item, { total_dokumen: docCount[p.id] || 0, dokumen_terverifikasi: docVerified[p.id] || 0 });
    return item;
  });
  if (q) rows = rows.filter(function (p) { return (p.nama_gelar + ' ' + p.nip + ' ' + p.jabatan + ' ' + p.unit_kerja).toLowerCase().indexOf(q) !== -1; });
  if (jenis) rows = rows.filter(function (p) { return p.jenis_kepegawaian === jenis; });
  if (status) rows = rows.filter(function (p) { return p.status_pegawai === status; });
  rows.sort(function (a, b) { return String(a.kode_folder).localeCompare(String(b.kode_folder)); });
  return OK_({ rows: rows });
});

// Selection lists do not need photos, archive counts or full biodata.
const listPegawaiOptions = W_('PEGAWAI', function () {
  const rows = readAll_('PEGAWAI').filter(function(p) { return !isPegawaiArchived_(p); }).map(function(p) {
    return {id: p.id, nama_lengkap: p.nama_lengkap, nip: p.nip, kode_folder: p.kode_folder};
  }).sort(function(a, b) { return String(a.kode_folder).localeCompare(String(b.kode_folder)); });
  return OK_({rows: rows});
});

const getPegawaiDetail = W_('PEGAWAI', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.pegawaiId);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  p.nama_gelar = [p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' ');
  // Avoid reading sheets the current user is not allowed to see.
  function can(mod) { return sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI'; }
  const personRows = function(name) { return readAll_(name).filter(function(r) { return r.pegawai_id === p.id; }); };
  p.foto_list = can('FOTO') ? personRows('FOTO_PEGAWAI').sort(function(a,b) { return parseInt(b.versi,10) - parseInt(a.versi,10); }) : [];
  if (!can('FOTO')) { p.foto_file_id = ''; p.foto_thumb_id = ''; }
  p.dokumen = can('ARSIP') ? personRows('ARSIP_DOKUMEN') : [];
  p.e_kinerja = can('E_KINERJA') ? personRows('E_KINERJA') : [];
  p.skp = can('SKP') ? personRows('SKP') : [];
  p.penilaian = can('E_KINERJA') ? personRows('PENILAIAN_KINERJA') : [];
  p.riwayat_pangkat = can('MONITORING_KP') ? personRows('RIWAYAT_PANGKAT') : [];
  p.riwayat_kgb = can('MONITORING_KGB') ? personRows('RIWAYAT_KGB') : [];
  p.riwayat_jabatan = personRows('RIWAYAT_JABATAN');
  p.riwayat_pendidikan = personRows('RIWAYAT_PENDIDIKAN');
  p.riwayat_diklat = personRows('RIWAYAT_DIKLAT');
  p.riwayat_perjanjian_pppk = personRows('RIWAYAT_PERJANJIAN_PPPK').sort(function(a,b) { return String(b.tanggal_mulai).localeCompare(String(a.tanggal_mulai)); });
  p.monitoring_kp = can('MONITORING_KP') ? (personRows('MONITORING_KP')[0] || null) : null;
  p.monitoring_kgb = can('MONITORING_KGB') ? (personRows('MONITORING_KGB')[0] || null) : null;
  p.revisi = (sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI') ? personRows('RIWAYAT_REVISI')
    .concat(personRows('VERIFIKASI_DOKUMEN').map(function(v) {
      return { id:v.id, aksi:'VERIFIKASI_' + v.hasil, versi_lama:'', versi_baru:'', keterangan:v.catatan, oleh:v.operator, created_at:v.tanggal_periksa || v.created_at, dokumen_tipe:v.dokumen_tipe };
    })).sort(function(a,b) { return String(b.created_at).localeCompare(String(a.created_at)); }) : [];
  if (sess.role !== 'SUPER_ADMIN') p.revisi = p.revisi.map(function(r) { return Object.assign({}, r, {oleh:'Petugas', keterangan:''}); });
  return OK_({ pegawai: p });
});

const savePegawai = W_('PEGAWAI', function (payload, sess) {
  let data = Object.assign({}, payload.data || {});
  const old = payload.id ? findObj_('PEGAWAI', payload.id) : null;
  if (sess.role === 'PEGAWAI' && old) data = Object.assign({},old,data);
  if (sess.role === 'PEGAWAI' && old && data.status_pegawai !== old.status_pegawai && ['AKTIF','NONAKTIF'].indexOf(data.status_pegawai) === -1) throw new Error('Status pegawai tidak valid.');
  if (payload.id && !old) throw new Error('Pegawai tidak ditemukan.');
  if (old && isPegawaiArchived_(old)) throw new Error('Pulihkan pegawai sebelum mengedit.');
  // Older clients do not send the new fields. Preserve them and validate the
  // complete resulting date pair rather than accidentally clearing either.
  if (old) ['tmt_pppk_mulai', 'tmt_pppk_akhir'].forEach(function(k) { if (data[k] === undefined) data[k] = old[k] || ''; });
  validatePegawai_(data, payload.id);
  const cols = SCHEMAS.PEGAWAI;
  const clean = {};
  cols.forEach(function (c) { clean[c] = data[c] !== undefined ? data[c] : ''; });
  delete clean.id; delete clean.created_at; delete clean.updated_at;
  if (payload.id) {
    clean.kode_folder = old.kode_folder;
    clean.folder_drive_id = old.folder_drive_id; clean.foto_file_id = old.foto_file_id; clean.foto_thumb_id = old.foto_thumb_id;
    const upd = updateObj_('PEGAWAI', payload.id, clean);
    ensurePegawaiFolders_(upd);
    if (['tmt_pangkat_terakhir','pangkat','golongan','tmt_pns','tmt_cpns'].some(function(k) { return clean[k] !== old[k]; })) syncMonitoringForPegawai_(upd.id);
    logActivity_(sess, 'EDIT_PEGAWAI', 'PEGAWAI', 'Edit data pegawai: ' + upd.nama_lengkap + ' (' + upd.nip + ')');
    return OK_({ id: upd.id });
  }
  clean.status_pegawai = clean.status_pegawai || 'AKTIF';
  clean.kode_folder = nextKodeFolder_();
  const ins = insertObj_('PEGAWAI', clean, 'PGW');
  const pf = ensurePegawaiFolders_(ins);
  updateObj_('PEGAWAI', ins.id, { folder_drive_id: pf.getId() });
  syncMonitoringForPegawai_(ins.id);
  logActivity_(sess, 'TAMBAH_PEGAWAI', 'PEGAWAI', 'Tambah pegawai: ' + ins.nama_lengkap + ' (' + ins.nip + ') dengan folder ' + folderLabel_(ins));
  return OK_({ id: ins.id });
});

// Reserve a server-generated id before writing either sheet. A retry after an
// interrupted USERS update can finish linking the same row, never another row.
const completeEmployeeProfile = W_('PEGAWAI', function (payload, sess) {
  if (sess.role !== 'PEGAWAI') throw new Error('Hanya akun pegawai yang dapat mengisi data awal.');
  if (sess.pegawai_id) return OK_({id: sess.pegawai_id}); // response lost/retry
  const props = PropertiesService.getScriptProperties();
  const key = 'ONBOARD_' + sess.userId;
  let id = props.getProperty(key);
  let row = id && findObj_('PEGAWAI', id);
  if (row) {
    if (isPegawaiArchived_(row) || readAll_('USERS').some(function(u) { return u.id !== sess.userId && u.pegawai_id === id; })) throw new Error('Data awal perlu diperiksa Super Admin sebelum melanjutkan.');
  } else {
    const d = payload.data || {};
    const clean = {nama_lengkap: String(d.nama_lengkap || '').trim(), nip: String(d.nip || '').trim(), jenis_kepegawaian: String(d.jenis_kepegawaian || ''), status_pegawai: 'AKTIF'};
    validatePegawai_(clean, '');
    if (!id) {
      id = 'PGW-' + Utilities.getUuid().replace(/-/g, '').toUpperCase();
      if (findObj_('PEGAWAI', id)) throw new Error('ID pegawai bertabrakan. Silakan coba lagi.');
      props.setProperty(key, id);
    }
    clean.id = id; clean.kode_folder = nextKodeFolder_();
    row = insertObj_('PEGAWAI', clean, 'PGW');
    SpreadsheetApp.flush(); // persist reservation row before linking the account
  }
  updateObj_('USERS', sess.userId, {pegawai_id: id});
  SpreadsheetApp.flush();
  // The account is linked even if cleanup, logging, or optional setup fails.
  // Folders are also created lazily on first upload/edit.
  try { props.deleteProperty(key); } catch (e) { /* safe to retry later */ }
  try { const folder = ensurePegawaiFolders_(row); updateObj_('PEGAWAI', id, {folder_drive_id: folder.getId()}); } catch (e) { /* do not create another employee on retry */ }
  try { syncMonitoringForPegawai_(id); } catch (e) { /* no TMT data required during onboarding */ }
  try { logActivity_(sess, 'TAMBAH_PEGAWAI', 'PEGAWAI', 'Data awal pegawai dibuat: ' + id); } catch (e) { /* linking already saved */ }
  return OK_({id: id});
});

const setPegawaiStatus = W_('PEGAWAI', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.id);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  if (isPegawaiArchived_(p)) throw new Error('Pulihkan pegawai sebelum mengubah status.');
  const st = payload.status === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF';
  updateObj_('PEGAWAI', payload.id, { status_pegawai: st });
  logActivity_(sess, st === 'AKTIF' ? 'AKTIFKAN_PEGAWAI' : 'NONAKTIFKAN_PEGAWAI', 'PEGAWAI', p.nama_lengkap + ' (' + p.nip + ')');
  return OK_();
});

// Archiving only changes the status marker. No Sheets rows or Drive files are
// removed; the original status is restored verbatim when brought back.
const archivePegawai = W_('PEGAWAI', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.id);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  if (payload.confirm !== 'ARSIPKAN') throw new Error('Konfirmasi pengarsipan tidak valid.');
  if (isPegawaiArchived_(p)) throw new Error('Pegawai sudah diarsipkan.');
  updateObj_('PEGAWAI', p.id, {status_pegawai:'DIARSIPKAN|' + String(p.status_pegawai || '')});
  logActivity_(sess, 'ARSIPKAN_PEGAWAI', 'PEGAWAI', 'Arsipkan pegawai: ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_();
});
const restorePegawai = W_('PEGAWAI', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.id);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  if (payload.confirm !== 'PULIHKAN') throw new Error('Konfirmasi pemulihan tidak valid.');
  if (!isPegawaiArchived_(p)) throw new Error('Pegawai tidak sedang diarsipkan.');
  updateObj_('PEGAWAI', p.id, {status_pegawai:String(p.status_pegawai).slice('DIARSIPKAN|'.length)});
  logActivity_(sess, 'PULIHKAN_PEGAWAI', 'PEGAWAI', 'Pulihkan pegawai: ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_();
});

const deletePegawai = W_('PEGAWAI', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.id);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  if (String(payload.confirm) !== p.nip && String(payload.confirm) !== 'HAPUS') throw new Error('Konfirmasi penghapusan tidak valid.');
  if (p.folder_drive_id) { try { DriveApp.getFolderById(p.folder_drive_id).setTrashed(true); } catch (e) { } }
  ['FOTO_PEGAWAI', 'ARSIP_DOKUMEN', 'E_KINERJA', 'SKP', 'PENILAIAN_KINERJA', 'RIWAYAT_PANGKAT', 'RIWAYAT_KGB', 'RIWAYAT_JABATAN', 'RIWAYAT_PENDIDIKAN', 'RIWAYAT_DIKLAT', 'MONITORING_KP', 'MONITORING_KGB', 'VERIFIKASI_DOKUMEN', 'RIWAYAT_REVISI', 'NOTIFIKASI'].forEach(function (sheetName) {
    readAll_(sheetName).filter(function (r) { return r.pegawai_id === p.id; }).forEach(function (r) { deleteObj_(sheetName, r.id); });
  });
  deleteObj_('PEGAWAI', p.id);
  logActivity_(sess, 'HAPUS_PEGAWAI', 'PEGAWAI', 'Hapus pegawai beserta seluruh arsip: ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_();
});

/* ==================== MODUL FOTO PEGAWAI ==================== */

const listFoto = W_('FOTO', function (payload) {
  return OK_({ rows: readAll_('FOTO_PEGAWAI').filter(function (f) { return f.pegawai_id === payload.pegawaiId; })
    .sort(function (a, b) { return (parseInt(b.versi, 10) || 0) - (parseInt(a.versi, 10) || 0); }) });
});

/** Upload foto: file asli ke FOTO_UTAMA, thumbnail ke THUMBNAIL, versi lama pindah ke FOTO_LAMA. */
const uploadFoto = W_('FOTO', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.pegawaiId);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  const original = payload.original || {};
  const thumb = payload.thumb || {};
  if (!original.data) throw new Error('Data foto tidak ditemukan.');
  if (thumb.data && thumb.data.length * 0.75 > maxBytes_('FOTO')) throw new Error('Ukuran thumbnail melebihi batas.');
  if (!/^image\/(jpeg|jpg|png)$/i.test(original.mime || '')) throw new Error('Format foto harus JPG, JPEG, atau PNG.');
  if (original.data.length * 0.75 > maxBytes_('FOTO')) throw new Error('Ukuran foto melebihi batas maksimal (5 MB).');
  const imageBytes = Utilities.base64Decode(original.data).map(function(x) { return x & 255; });
  if (!((original.mime === 'image/jpeg' && imageBytes[0] === 255 && imageBytes[1] === 216 && imageBytes[2] === 255) || (original.mime === 'image/png' && imageBytes[0] === 137 && imageBytes[1] === 80 && imageBytes[2] === 78 && imageBytes[3] === 71))) throw new Error('Isi foto tidak sesuai format.');
  if (thumb.data) {
    const tb = Utilities.base64Decode(thumb.data);
    if ((tb[0] & 255) !== 255 || (tb[1] & 255) !== 216 || (tb[2] & 255) !== 255) throw new Error('Thumbnail tidak valid.');
  }
  const folders = fotoSubFolders_(p);
  const versi = readAll_('FOTO_PEGAWAI').filter(function (f) { return f.pegawai_id === p.id; }).reduce(function(n, f) { return Math.max(n, parseInt(f.versi, 10) || 0); }, 0) + 1;
  // Create the replacement before touching the old active version.
  const nipPart = p.nip || p.id.replace('PGW-', '');
  const fUtama = saveBase64ToFolder_(folders.utama, 'FOTO_' + nipPart + '_v' + versi + (original.mime === 'image/png' ? '.png' : '.jpg'), original.mime, original.data);
  let fThumb = null;
  try {
    if (thumb.data) fThumb = saveBase64ToFolder_(folders.thumb, 'THUMB_' + nipPart + '_v' + versi + '.jpg', 'image/jpeg', thumb.data);
  } catch (e) { try { fUtama.setTrashed(true); } catch (_) {} throw e; }
  readAll_('FOTO_PEGAWAI').filter(function (f) { return f.pegawai_id === p.id && String(f.status_aktif) === 'AKTIF'; }).forEach(function (f) {
    DriveApp.getFileById(f.drive_file_id).moveTo(folders.lama);
    updateObj_('FOTO_PEGAWAI', f.id, { status_aktif: 'NONAKTIF' });
  });
  const row = insertObj_('FOTO_PEGAWAI', {
    pegawai_id: p.id, nip: p.nip, nama_file: fUtama.getName(), drive_file_id: fUtama.getId(),
    thumb_file_id: fThumb ? fThumb.getId() : fUtama.getId(), versi: versi,
    ukuran: fUtama.getSize(), mime_type: original.mime, tanggal_unggah: todayStr_(),
    pengunggah: sess.username, status_aktif: 'AKTIF'
  }, 'FTO');
  updateObj_('PEGAWAI', p.id, { foto_file_id: fUtama.getId(), foto_thumb_id: fThumb ? fThumb.getId() : fUtama.getId() });
  insertObj_('RIWAYAT_REVISI', {
    dokumen_id: row.id, dokumen_tipe: 'FOTO', pegawai_id: p.id, nip: p.nip, aksi: 'UNGGAH_FOTO',
    versi_lama: versi > 1 ? 'v' + (versi - 1) : '-', versi_baru: 'v' + versi,
    file_lama_id: '', file_baru_id: fUtama.getId(), keterangan: 'Unggah foto v' + versi + (versi > 1 ? ' (foto sebelumnya dipindah ke FOTO_LAMA)' : ' (foto pertama)'), oleh: sess.username
  }, 'RVS');
  logActivity_(sess, 'UPLOAD_FOTO', 'FOTO', 'Foto v' + versi + ' untuk ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_({ foto: row });
});

const setFotoAktif = W_('FOTO', function (payload, sess) {
  const f = findObj_('FOTO_PEGAWAI', payload.id);
  if (!f) throw new Error('Foto tidak ditemukan.');
  const p = findObj_('PEGAWAI', f.pegawai_id);
  if (!p) throw new Error('Pegawai foto tidak ditemukan.');
  const folders = fotoSubFolders_(p);
  const photos = readAll_('FOTO_PEGAWAI').filter(function (x) { return x.pegawai_id === f.pegawai_id; });
  // Ensure the chosen version exists before demoting the current one.
  const chosen = DriveApp.getFileById(f.drive_file_id);
  photos.filter(function(x) { return x.id !== f.id && x.status_aktif === 'AKTIF'; }).forEach(function(x) { DriveApp.getFileById(x.drive_file_id).moveTo(folders.lama); });
  chosen.moveTo(folders.utama);
  photos.forEach(function (x) { updateObj_('FOTO_PEGAWAI', x.id, { status_aktif: x.id === f.id ? 'AKTIF' : 'NONAKTIF' }); });
  updateObj_('PEGAWAI', f.pegawai_id, { foto_file_id: f.drive_file_id, foto_thumb_id: f.thumb_file_id || f.drive_file_id });
  insertObj_('RIWAYAT_REVISI', { dokumen_id: f.id, dokumen_tipe: 'FOTO', pegawai_id: f.pegawai_id, nip: f.nip, aksi: 'AKTIFKAN_FOTO', versi_lama: '', versi_baru: 'v' + f.versi, file_lama_id: '', file_baru_id: f.drive_file_id, keterangan: 'Foto v' + f.versi + ' dijadikan foto aktif', oleh: sess.username }, 'RVS');
  logActivity_(sess, 'GANTI_FOTO_AKTIF', 'FOTO', 'Foto aktif v' + f.versi + ' untuk ' + (p ? p.nama_lengkap : f.nip));
  return OK_();
});

const deleteFoto = W_('FOTO', function (payload, sess) {
  const f = findObj_('FOTO_PEGAWAI', payload.id);
  if (!f) throw new Error('Foto tidak ditemukan.');
  if (payload.confirm !== 'HAPUS') throw new Error('Konfirmasi penghapusan diperlukan.');
  [f.drive_file_id, f.thumb_file_id].filter(function(id, i, ids) { return id && ids.indexOf(id) === i; }).forEach(function(id) { DriveApp.getFileById(id).setTrashed(true); });
  deleteObj_('FOTO_PEGAWAI', f.id);
  const p = findObj_('PEGAWAI', f.pegawai_id);
  if (p && String(f.status_aktif) === 'AKTIF') {
    const sisa = readAll_('FOTO_PEGAWAI').filter(function (x) { return x.pegawai_id === p.id && String(x.status_aktif) === 'AKTIF'; })[0];
    updateObj_('PEGAWAI', p.id, { foto_file_id: sisa ? sisa.drive_file_id : '', foto_thumb_id: sisa ? (sisa.thumb_file_id || sisa.drive_file_id) : '' });
  }
  insertObj_('RIWAYAT_REVISI', { dokumen_id: f.id, dokumen_tipe: 'FOTO', pegawai_id: f.pegawai_id, nip: f.nip, aksi: 'HAPUS_FOTO', versi_lama: 'v' + f.versi, file_lama_id: f.drive_file_id, oleh: sess.username }, 'RVS');
  logActivity_(sess, 'HAPUS_FOTO', 'FOTO', 'Hapus foto v' + f.versi + ' milik ' + f.nip);
  return OK_();
});

/** Avatar akun admin/operator disimpan di Drive (folder 00_PENGATURAN/AVATAR). */
const uploadAvatar = W_(null, function (payload, sess) {
  const img = payload.image || {};
  if (!img.data) throw new Error('Data foto tidak ditemukan.');
  if (!/^image\//i.test(img.mime || '')) throw new Error('Format file harus gambar.');
  const root = getRootFolder_();
  const folder = childFolder_(childFolder_(root, '00_PENGATURAN'), 'AVATAR');
  const f = saveBase64ToFolder_(folder, 'AVATAR_' + sess.username + '.jpg', 'image/jpeg', img.data);
  const old = findObj_('USERS', sess.userId);
  if (old && old.avatar_file_id) { try { DriveApp.getFileById(old.avatar_file_id).setTrashed(true); } catch (e) { } }
  updateObj_('USERS', sess.userId, { avatar_file_id: f.getId() });
  sess.avatar_file_id = f.getId();
  const s = getSettingsObj_();
  putSession_(sess.token, sess, s.SESSION_HOURS || 6);
  logActivity_(sess, 'GANTI_AVATAR', 'PENGATURAN', 'Mengganti foto profil akun');
  return OK_({ avatar_file_id: f.getId() });
});
/* ==================== MODUL DOKUMEN KEPEGAWAIAN (ARSIP) ==================== */

const TIPE_SHEET = { ARSIP: 'ARSIP_DOKUMEN', E_KINERJA: 'E_KINERJA', SKP: 'SKP' };

function namaPegawaiMap_(pegawai) {
  const m = {};
  (pegawai || readAll_('PEGAWAI')).forEach(function (p) { m[p.id] = { nama: [p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' '), nip: p.nip, jabatan: p.jabatan, unit: p.unit_kerja, jenis: p.jenis_kepegawaian, status: p.status_pegawai }; });
  return m;
}

/** Folder tujuan dokumen berdasarkan kategori / tipe modul. */
function kategoriFolder_(pegawai, kategori) {
  const pf = ensurePegawaiFolders_(pegawai);
  const valid = ['01_IDENTITAS', '02_SK_PENGANGKATAN', '03_KEPANGKATAN', '04_KENAIKAN_GAJI_BERKALA', '05_JABATAN_DAN_MUTASI',
    '06_PENDIDIKAN', '07_DIKLAT_DAN_SERTIFIKAT', '08_E_KINERJA', '09_SKP', '10_PENILAIAN_KINERJA', '11_CUTI_DAN_IZIN',
    '12_PENGHARGAAN', '13_DISIPLIN', '14_DOKUMEN_LAINNYA'];
  const custom = safeJson_(getSettingsObj_().KATEGORI_DOKUMEN, DEFAULT_KATEGORI).map(function(c) { return c.kode; });
  if (valid.indexOf(kategori) === -1 && custom.indexOf(kategori) === -1) throw new Error('Kategori dokumen tidak dikenal.');
  if (!/^[A-Z0-9_]{1,80}$/.test(kategori)) throw new Error('Kode kategori tidak valid.');
  return childFolder_(pf, kategori);
}

function listKategori_(payload) {
  requireSession_(payload);
  const s = getSettingsObj_();
  const kategori = safeJson_(s.KATEGORI_DOKUMEN, DEFAULT_KATEGORI);
  kategori.forEach(function(c) { if (c.kode === '07_DIKLAT_DAN_SERTIFIKAT' && Array.isArray(c.sub) && c.sub.indexOf('Sertifikat Webinar') === -1) c.sub.push('Sertifikat Webinar'); });
  return OK_({ kategori: kategori });
}

/** Maintain category codes without allowing records to be orphaned. */
const saveKategori = W_('ARSIP', function(payload, sess) {
  const list = payload.kategori;
  if (!Array.isArray(list) || !list.length || list.length > 100) throw new Error('Daftar kategori tidak valid.');
  const seen = {};
  list.forEach(function(c) {
    if (!c || typeof c.kode !== 'string' || !/^[A-Z0-9_]{1,80}$/.test(c.kode) || seen[c.kode]) throw new Error('Kode kategori tidak valid atau ganda.');
    if (typeof c.label !== 'string' || !c.label.trim() || c.label.length > 100 || !Array.isArray(c.sub) || c.sub.length > 100 || c.sub.some(function(x) { return typeof x !== 'string' || !x.trim() || x.length > 100; })) throw new Error('Label atau subkategori tidak valid.');
    seen[c.kode] = true;
  });
  if (sess.role === 'PEGAWAI') {
    const existing = safeJson_(getSettingsObj_().KATEGORI_DOKUMEN, DEFAULT_KATEGORI);
    existing.forEach(function(c) { if (c.kode === '07_DIKLAT_DAN_SERTIFIKAT' && Array.isArray(c.sub) && c.sub.indexOf('Sertifikat Webinar') === -1) c.sub.push('Sertifikat Webinar'); });
    const otherCodes = Object.create(null);
    readAll_('ARSIP_DOKUMEN').forEach(function(d) { if (d.pegawai_id !== sess.pegawai_id && d.kategori) otherCodes[d.kategori] = true; });
    list.forEach(function(c) { if (otherCodes[c.kode] && !existing.some(function(old) { return old.kode === c.kode; })) throw new Error('Kode kategori digunakan pegawai lain.'); });
    existing.forEach(function(old) {
      if (!otherCodes[old.kode]) return;
      const next = list.find(function(c) { return c.kode === old.kode; });
      if (!next || next.label !== old.label || JSON.stringify(next.sub) !== JSON.stringify(old.sub)) throw new Error('Kategori yang digunakan pegawai lain tidak dapat diubah.');
    });
  }
  if (readAll_('ARSIP_DOKUMEN').some(function(d) { return d.kategori && !seen[d.kategori]; })) throw new Error('Kategori yang masih dipakai arsip tidak dapat dihapus.');
  saveSetting_('KATEGORI_DOKUMEN', JSON.stringify(list));
  logActivity_(sess, 'SIMPAN_KATEGORI', 'PENGATURAN', 'Memperbarui kategori arsip');
  return OK_();
});

const listDokumen = W_('ARSIP', function (payload) {
  const rows = readAll_('ARSIP_DOKUMEN');
  const pm = namaPegawaiMap_();
  let out = rows.map(function (r) { return Object.assign({}, r, { pegawai_nama: pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '(pegawai dihapus)' }); });
  if (payload.pegawaiId) out = out.filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  if (payload.kategori) out = out.filter(function (r) { return r.kategori === payload.kategori; });
  if (payload.status) out = out.filter(function (r) { return r.status === payload.status; });
  if (payload.tahun) out = out.filter(function (r) { return String(r.tahun) === String(payload.tahun); });
  if (payload.q) {
    const q = String(payload.q).toLowerCase();
    out = out.filter(function (r) { return (r.nama_dokumen + ' ' + r.nip + ' ' + r.pegawai_nama + ' ' + r.nomor_dokumen + ' ' + r.sub_kategori).toLowerCase().indexOf(q) !== -1; });
  }
  out.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  return OK_({ rows: out });
});

const uploadDokumen = W_('ARSIP', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.pegawaiId);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  const requestId = payload.requestId ? String(payload.requestId) : '';
  if (requestId && !/^[a-f0-9]{32}$/.test(requestId)) throw new Error('ID unggahan tidak valid.');
  if (requestId) { const existing = findObj_('ARSIP_DOKUMEN', 'ARSUI-' + requestId); if (existing) { if (existing.pegawai_id !== p.id || existing.kategori !== payload.kategori) throw new Error('ID unggahan sudah digunakan.'); return OK_({dokumen:existing}); } }
  const file = payload.file || {};
  if (!file.data) throw new Error('File dokumen wajib dipilih.');
  if (!payload.kategori) throw new Error('Kategori dokumen wajib dipilih.');
  if (!payload.nama_dokumen) throw new Error('Nama dokumen wajib diisi.');
  const autoKgb = String(payload.sinkron_kgb || '') === 'YA';
  if (autoKgb) {
    requireModule_(sess, 'MONITORING_KGB');
    if (payload.kategori !== '04_KENAIKAN_GAJI_BERKALA' || !payload.nomor_dokumen || !validIsoDate_(payload.tanggal_dokumen) || !validIsoDate_(payload.tmt_kgb) || !Number.isFinite(Number(payload.gaji_pokok)) || Number(payload.gaji_pokok) <= 0) throw new Error('Untuk sinkron KGB isi kategori KGB, nomor SK, tanggal SK, TMT dan gaji pokok yang valid.');
  }
  const folder = kategoriFolder_(p, payload.kategori);
  const f = saveBase64ToFolder_(folder, file.nama, file.mime, file.data);
  const tahun = String(payload.tanggal_dokumen || todayStr_()).substring(0, 4);
  const row = insertObj_('ARSIP_DOKUMEN', {
    id: requestId ? 'ARSUI-' + requestId : '', pegawai_id: p.id, nip: p.nip, kategori: payload.kategori, sub_kategori: payload.sub_kategori || '',
    nama_dokumen: payload.nama_dokumen, nomor_dokumen: payload.nomor_dokumen || '',
    tanggal_dokumen: payload.tanggal_dokumen || todayStr_(), tahun: tahun,
    nama_file: f.getName(), drive_file_id: f.getId(), ukuran: f.getSize(), mime_type: f.getMimeType(),
    status: 'MENUNGGU', keterangan: payload.keterangan || '', pengunggah: sess.username,
    sinkron_kgb: autoKgb ? 'YA' : '', tmt_kgb: autoKgb ? payload.tmt_kgb : '', gaji_pokok: autoKgb ? String(payload.gaji_pokok) : ''
  }, 'ARS');
  logActivity_(sess, 'UPLOAD_DOKUMEN', 'ARSIP', 'Upload "' + payload.nama_dokumen + '" kategori ' + payload.kategori + ' untuk ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_({ dokumen: row });
});

const updateDokumenMeta = W_('ARSIP', function (payload, sess) {
  const d = findObj_('ARSIP_DOKUMEN', payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  const patch = {};
  if (readAll_('RIWAYAT_KGB').some(function(r) { return r.dokumen_id === d.id; })) throw new Error('SK KGB menjadi sumber riwayat dan tidak dapat diubah.');
  if (d.sinkron_kgb === 'YA' && (payload.kategori && payload.kategori !== d.kategori || payload.nomor_dokumen !== undefined && payload.nomor_dokumen !== d.nomor_dokumen || payload.tanggal_dokumen !== undefined && payload.tanggal_dokumen !== d.tanggal_dokumen)) throw new Error('Metadata SK KGB yang tersinkron tidak dapat diubah; unggah SK baru dan tinjau riwayat.');
  ['kategori', 'sub_kategori', 'nama_dokumen', 'nomor_dokumen', 'tanggal_dokumen', 'tahun', 'keterangan'].forEach(function (k) { if (payload[k] !== undefined) patch[k] = payload[k]; });
  if (patch.tanggal_dokumen && !patch.tahun) patch.tahun = String(patch.tanggal_dokumen).substring(0, 4);
  if (patch.kategori && patch.kategori !== d.kategori) {
    const p = findObj_('PEGAWAI', d.pegawai_id);
    const file = DriveApp.getFileById(d.drive_file_id);
    file.moveTo(kategoriFolder_(p, patch.kategori));
  }
  patch.status = 'MENUNGGU';
  updateObj_('ARSIP_DOKUMEN', d.id, patch);
  insertObj_('RIWAYAT_REVISI', { dokumen_id: d.id, dokumen_tipe: 'ARSIP', pegawai_id: d.pegawai_id, nip: d.nip, aksi: 'EDIT_METADATA', keterangan: JSON.stringify(patch), oleh: sess.username }, 'RVS');
  logActivity_(sess, 'EDIT_DOKUMEN', 'ARSIP', 'Edit metadata dokumen "' + (patch.nama_dokumen || d.nama_dokumen) + '" (' + d.nip + ')');
  return OK_();
});

/** Ganti file dokumen; file lama tetap di Drive (diakhiri _DIGANTI) + riwayat revisi. */
const replaceDokumen = W_('ARSIP', function (payload, sess) {
  const d = findObj_('ARSIP_DOKUMEN', payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  if (readAll_('RIWAYAT_KGB').some(function(r) { return r.dokumen_id === d.id; })) throw new Error('SK KGB sudah menjadi sumber riwayat; jangan ganti bukti.');
  if (readAll_('RIWAYAT_PERJANJIAN_PPPK').some(function(r) { return r.dokumen_id === d.id; })) throw new Error('Dokumen terhubung ke riwayat perjanjian PPPK. Unggah perjanjian baru sebagai dokumen baru.');
  if (Object.keys(RIWAYAT_SHEET).some(function(t) { return readAll_(RIWAYAT_SHEET[t]).some(function(r) { return r.arsip_id === d.id; }); })) throw new Error('Dokumen terhubung ke riwayat. Lepaskan hubungan dokumen pada riwayat terlebih dahulu.');
  const p = findObj_('PEGAWAI', d.pegawai_id);
  const file = payload.file || {};
  if (!file.data) throw new Error('File pengganti wajib dipilih.');
  const folder = kategoriFolder_(p, d.kategori);
  const f = saveBase64ToFolder_(folder, file.nama, file.mime, file.data);
  // Keep the previous file in its original employee folder for audit.
  const oldId = d.drive_file_id;
  updateObj_('ARSIP_DOKUMEN', d.id, { nama_file: f.getName(), drive_file_id: f.getId(), ukuran: f.getSize(), mime_type: f.getMimeType(), status: 'MENUNGGU' });
  insertObj_('RIWAYAT_REVISI', {
    dokumen_id: d.id, dokumen_tipe: 'ARSIP', pegawai_id: d.pegawai_id, nip: d.nip, aksi: 'GANTI_FILE',
    versi_lama: d.nama_file, versi_baru: f.getName(), file_lama_id: oldId, file_baru_id: f.getId(),
    keterangan: payload.keterangan || 'Penggantian file dokumen', oleh: sess.username
  }, 'RVS');
  logActivity_(sess, 'GANTI_DOKUMEN', 'ARSIP', 'Ganti file dokumen "' + d.nama_dokumen + '" (' + d.nip + ')');
  return OK_();
});

const deleteDokumen = W_('ARSIP', function (payload, sess) {
  const d = findObj_('ARSIP_DOKUMEN', payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  if (String(payload.confirm) !== 'HAPUS') throw new Error('Konfirmasi penghapusan tidak valid.');
  if (readAll_('RIWAYAT_KGB').some(function(r) { return r.dokumen_id === d.id; })) throw new Error('SK KGB menjadi sumber riwayat dan tidak dapat dihapus.');
  if (readAll_('RIWAYAT_PERJANJIAN_PPPK').some(function(r) { return r.dokumen_id === d.id; })) throw new Error('Dokumen terhubung ke riwayat perjanjian PPPK. Lepaskan hubungannya terlebih dahulu.');
  if (Object.keys(RIWAYAT_SHEET).some(function(t) { return readAll_(RIWAYAT_SHEET[t]).some(function(r) { return r.arsip_id === d.id; }); })) throw new Error('Dokumen terhubung ke riwayat. Lepaskan hubungan dokumen pada riwayat terlebih dahulu.');
  if (d.drive_file_id) DriveApp.getFileById(d.drive_file_id).setTrashed(true);
  deleteObj_('ARSIP_DOKUMEN', d.id);
  logActivity_(sess, 'HAPUS_DOKUMEN', 'ARSIP', 'Hapus dokumen "' + d.nama_dokumen + '" (' + d.nip + ')');
  return OK_();
});

/* ==================== MODUL VERIFIKASI DOKUMEN ==================== */

const listVerifikasi = W_('VERIFIKASI', function (payload) {
  const rows = readAll_('VERIFIKASI_DOKUMEN');
  const pm = namaPegawaiMap_();
  let out = rows.map(function (r) { return Object.assign({}, r, { pegawai_nama: pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '(pegawai dihapus)' }); });
  if (payload.status) out = out.filter(function (r) { return r.hasil === payload.status; });
  if (payload.tipe) out = out.filter(function (r) { return r.dokumen_tipe === payload.tipe; });
  out.sort(function (a, b) { return String(b.tanggal_periksa || b.created_at).localeCompare(String(a.tanggal_periksa || a.created_at)); });
  const docs = readAll_('ARSIP_DOKUMEN').filter(function (d) { return !payload.pegawaiId || d.pegawai_id === payload.pegawaiId; })
    .map(function (d) { return Object.assign({}, d, { pegawai_nama: pm[d.pegawai_id] ? pm[d.pegawai_id].nama : '(pegawai dihapus)' }); });
  const ek = readAll_('E_KINERJA'), sk = readAll_('SKP');
  return OK_({ riwayat: out, menunggu: docs.filter(function (d) { return d.status === 'MENUNGGU' || d.status === 'DIPERIKSA'; }), e_kinerja: ek, skp: sk });
});

/** Verifikasi dokumen (ARSIP / E_KINERJA / SKP). Verifikasi operator bukan pengganti pengesahan pejabat. */
const verifyDokumen = W_('VERIFIKASI', function (payload, sess) {
  const tipe = payload.tipe || 'ARSIP';
  if (!Object.prototype.hasOwnProperty.call(TIPE_SHEET, tipe)) throw new Error('Tipe dokumen tidak dikenal.');
  const sheetName = TIPE_SHEET[tipe];
  const d = findObj_(sheetName, payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  const hasil = STATUS_DOKUMEN.indexOf(payload.hasil) !== -1 ? payload.hasil : 'MENUNGGU';
  if (tipe === 'ARSIP' && hasil !== 'TERVERIFIKASI' && readAll_('RIWAYAT_KGB').some(function(r) { return r.dokumen_id === d.id; })) throw new Error('SK sudah menjadi sumber riwayat KGB dan tidak dapat dibatalkan melalui verifikasi.');
  if (tipe === 'ARSIP' && hasil === 'TERVERIFIKASI' && d.sinkron_kgb === 'YA') syncVerifiedKgb_(d, sess);
  updateObj_(sheetName, d.id, { status: hasil });
  insertObj_('VERIFIKASI_DOKUMEN', {
    dokumen_id: d.id, dokumen_tipe: tipe, pegawai_id: d.pegawai_id, nip: d.nip, nama_dokumen: d.nama_dokumen,
    operator: sess.username, tanggal_periksa: nowStr_(), hasil: hasil, catatan: JSON.stringify({catatan:String(payload.catatan || ''), user_id:sess.userId})
  }, 'VRF');
  logActivity_(sess, 'VERIFIKASI_' + hasil, 'VERIFIKASI', hasil + ': "' + d.nama_dokumen + '" milik NIP ' + d.nip + (payload.catatan ? ' — ' + payload.catatan : ''));
  return OK_();
});

/** Metadata KGB harus ditetapkan eksplisit pada unggahan; idempotent per SK. */
function validIsoDate_(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const d = new Date(String(value) + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0,10) === value;
}
function syncVerifiedKgb_(d, sess) {
  requireModule_(sess, 'MONITORING_KGB');
  if (!d.pegawai_id || !findObj_('PEGAWAI', d.pegawai_id) || d.kategori !== '04_KENAIKAN_GAJI_BERKALA' || !d.nomor_dokumen || !validIsoDate_(d.tanggal_dokumen) || !validIsoDate_(d.tmt_kgb) || !Number.isFinite(Number(d.gaji_pokok)) || Number(d.gaji_pokok) <= 0) throw new Error('Metadata SK KGB tidak lengkap atau tidak valid.');
  const p = findObj_('PEGAWAI', d.pegawai_id);
  const existing = readAll_('RIWAYAT_KGB').filter(function(r) { return r.dokumen_id === d.id; })[0];
  if (existing && existing.pegawai_id !== p.id) throw new Error('SK KGB terhubung dengan pegawai lain.');
  if (!existing) insertObj_('RIWAYAT_KGB', {pegawai_id:p.id, nip:p.nip, gaji_pokok:d.gaji_pokok, nomor_sk:d.nomor_dokumen, tanggal_sk:d.tanggal_dokumen, tmt_kgb:d.tmt_kgb, dokumen_id:d.id, keterangan:'Otomatis dari SK terverifikasi', pengunggah:sess.username}, 'RKG');
  syncMonitoringForPegawai_(p.id);
}

/** Persetujuan merupakan catatan aplikasi, bukan tanda tangan elektronik tersertifikasi. */
const approveDokumen = W_('PERSETUJUAN', function(payload, sess) {
  const type = String(payload.tipe || '');
  if (!Object.prototype.hasOwnProperty.call(TIPE_SHEET, type)) throw new Error('Jenis dokumen tidak valid.');
  const d = findObj_(TIPE_SHEET[type], payload.id);
  if (!d || d.status !== 'TERVERIFIKASI') throw new Error('Dokumen harus terverifikasi terlebih dahulu.');
  if (['DISETUJUI','DITOLAK'].indexOf(payload.hasil) === -1) throw new Error('Hasil persetujuan tidak valid.');
  const verifications = readAll_('VERIFIKASI_DOKUMEN').filter(function(v) { return v.dokumen_id === d.id && v.dokumen_tipe === type && v.hasil === 'TERVERIFIKASI'; });
  const latest = verifications[verifications.length - 1];
  const verifierId = latest ? safeJson_(latest.catatan, {}).user_id : '';
  if (!latest || !verifierId || verifierId === sess.userId) throw new Error('Persetujuan harus oleh akun pejabat yang berbeda dari pemeriksa. Pemeriksaan lama harus diverifikasi ulang.');
  if (!String(payload.catatan || '').trim()) throw new Error('Catatan persetujuan wajib diisi.');
  insertObj_('VERIFIKASI_DOKUMEN', { dokumen_id:d.id, dokumen_tipe:type, pegawai_id:d.pegawai_id, nip:d.nip, nama_dokumen:d.nama_dokumen, operator:sess.username, tanggal_periksa:nowStr_(), hasil:'PERSETUJUAN_' + payload.hasil, catatan:JSON.stringify({catatan:String(payload.catatan), file_id:d.drive_file_id, verifikasi_id:latest.id}) }, 'VRF');
  logActivity_(sess, 'PERSETUJUAN_' + payload.hasil, 'PERSETUJUAN', 'Keputusan terhadap dokumen ' + d.id);
  return OK_();
});
const listPersetujuan = W_('PERSETUJUAN', function() {
  const events = readAll_('VERIFIKASI_DOKUMEN'), names = namaPegawaiMap_(), result = [];
  ['ARSIP','E_KINERJA','SKP'].forEach(function(type) {
    readAll_(TIPE_SHEET[type]).filter(function(d) { return d.status === 'TERVERIFIKASI'; }).forEach(function(d) {
      const ev = events.filter(function(v) { return v.dokumen_id === d.id && v.dokumen_tipe === type; });
      const ver = ev.filter(function(v) { return v.hasil === 'TERVERIFIKASI'; }).slice(-1)[0];
      const approval = ev.filter(function(v) { const details = safeJson_(v.catatan, {}); return String(v.hasil).indexOf('PERSETUJUAN_') === 0 && details.file_id === d.drive_file_id && ver && details.verifikasi_id === ver.id; }).slice(-1)[0];
      result.push({id:d.id,tipe:type,nama_dokumen:d.nama_dokumen,nip:d.nip,pegawai_nama:names[d.pegawai_id] ? names[d.pegawai_id].nama : '-',status:approval ? approval.hasil : 'MENUNGGU_PERSETUJUAN',pemeriksa:ver ? ver.operator : '',pejabat:approval ? approval.operator : '',file_id:d.drive_file_id});
    });
  });
  return OK_({rows:result});
});

/* ==================== MODUL E-KINERJA, SKP & PENILAIAN KINERJA ==================== */

const listEkinerja = W_('E_KINERJA', function (payload) {
  let rows = readAll_('E_KINERJA');
  const pm = namaPegawaiMap_();
  if (payload.pegawaiId) rows = rows.filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  if (payload.tahun) rows = rows.filter(function (r) { return String(r.tahun) === String(payload.tahun); });
  if (payload.periode) rows = rows.filter(function (r) { return r.periode === payload.periode; });
  if (payload.kategori) rows = rows.filter(function (r) { return r.kategori === payload.kategori; });
  rows = rows.map(function (r) { return Object.assign({}, r, { pegawai_nama: pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '(pegawai dihapus)' }); });
  rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  return OK_({ rows: rows });
});

function ekinerjaFolder_(kat) { return kat === 'SKP' ? '09_SKP' : '08_E_KINERJA'; }

const uploadEkinerja = W_('E_KINERJA', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.pegawaiId);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  const file = payload.file || {};
  if (!file.data) throw new Error('File wajib dipilih (PDF atau gambar).');
  if (!payload.tahun || !payload.periode) throw new Error('Tahun dan periode wajib diisi.');
  if (!payload.nama_dokumen) throw new Error('Nama dokumen wajib diisi.');
  const folder = childFolder_(childFolder_(kategoriFolder_(p, ekinerjaFolder_(payload.kategori)), String(payload.tahun).replace(/[^0-9]/g,'')), String(payload.periode).replace(/[^A-Za-z0-9_-]/g,''));
  const f = saveBase64ToFolder_(folder, file.nama, file.mime, file.data);
  const row = insertObj_('E_KINERJA', {
    pegawai_id: p.id, nip: p.nip, tahun: payload.tahun, periode: payload.periode,
    kategori: payload.kategori || 'PELAKSANAAN', sub_kategori: payload.sub_kategori || '',
    nama_dokumen: payload.nama_dokumen, nama_file: f.getName(), drive_file_id: f.getId(),
    ukuran: f.getSize(), mime_type: f.getMimeType(), status: 'MENUNGGU',
    keterangan: payload.keterangan || '', pengunggah: sess.username
  }, 'EKN');
  logActivity_(sess, 'UPLOAD_EKINERJA', 'E_KINERJA', 'Upload e-Kinerja ' + payload.kategori + ' ' + payload.tahun + '-' + payload.periode + ' untuk ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_({ dokumen: row });
});

const deleteEkinerja = W_('E_KINERJA', function (payload, sess) {
  const d = findObj_('E_KINERJA', payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  if (String(payload.confirm) !== 'HAPUS') throw new Error('Konfirmasi penghapusan tidak valid.');
  if (d.drive_file_id) DriveApp.getFileById(d.drive_file_id).setTrashed(true);
  deleteObj_('E_KINERJA', d.id);
  logActivity_(sess, 'HAPUS_EKINERJA', 'E_KINERJA', 'Hapus e-Kinerja "' + d.nama_dokumen + '" (' + d.nip + ')');
  return OK_();
});

const listSkp = W_('SKP', function (payload) {
  let rows = readAll_('SKP');
  const pm = namaPegawaiMap_();
  if (payload.pegawaiId) rows = rows.filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  if (payload.tahun) rows = rows.filter(function (r) { return String(r.tahun) === String(payload.tahun); });
  rows = rows.map(function (r) { return Object.assign({}, r, { pegawai_nama: pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '(pegawai dihapus)' }); });
  rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  return OK_({ rows: rows });
});

const uploadSkp = W_('SKP', function (payload, sess) {
  const p = findObj_('PEGAWAI', payload.pegawaiId);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  const file = payload.file || {};
  if (!file.data) throw new Error('File wajib dipilih.');
  if (!payload.tahun) throw new Error('Tahun SKP wajib diisi.');
  if (!payload.nama_dokumen) throw new Error('Nama dokumen wajib diisi.');
  const folder = childFolder_(childFolder_(kategoriFolder_(p, '09_SKP'), String(payload.tahun).replace(/[^0-9]/g,'')), String(payload.periode || 'TAHUNAN').replace(/[^A-Za-z0-9_-]/g,''));
  const f = saveBase64ToFolder_(folder, file.nama, file.mime, file.data);
  const row = insertObj_('SKP', {
    pegawai_id: p.id, nip: p.nip, tahun: payload.tahun, periode: payload.periode || 'TAHUNAN',
    jenis_dokumen: payload.jenis_dokumen || 'SKP Tahunan', nama_dokumen: payload.nama_dokumen,
    nama_file: f.getName(), drive_file_id: f.getId(), ukuran: f.getSize(), mime_type: f.getMimeType(),
    status: 'MENUNGGU', keterangan: payload.keterangan || '', pengunggah: sess.username
  }, 'SKP');
  logActivity_(sess, 'UPLOAD_SKP', 'SKP', 'Upload SKP ' + payload.tahun + ' untuk ' + p.nama_lengkap + ' (' + p.nip + ')');
  return OK_({ dokumen: row });
});

const deleteSkp = W_('SKP', function (payload, sess) {
  const d = findObj_('SKP', payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  if (String(payload.confirm) !== 'HAPUS') throw new Error('Konfirmasi penghapusan tidak valid.');
  if (d.drive_file_id) DriveApp.getFileById(d.drive_file_id).setTrashed(true);
  deleteObj_('SKP', d.id);
  logActivity_(sess, 'HAPUS_SKP', 'SKP', 'Hapus SKP "' + d.nama_dokumen + '" (' + d.nip + ')');
  return OK_();
});

/** Edit or replace a performance document without changing its owner or period. */
const editKinerjaDokumen = W_(null, function(payload, sess) {
  const types = { E_KINERJA: 'E_KINERJA', SKP: 'SKP' };
  if (!Object.prototype.hasOwnProperty.call(types, payload.tipe)) throw new Error('Jenis dokumen tidak valid.');
  requireModule_(sess, payload.tipe);
  const sheet = types[payload.tipe], d = findObj_(sheet, payload.id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  const name = String(payload.nama_dokumen || '').trim();
  if (!name) throw new Error('Nama dokumen wajib diisi.');
  const patch = { nama_dokumen: name, keterangan: String(payload.keterangan || ''), status: 'MENUNGGU' };
  let f = null;
  if (payload.file) {
    if (!payload.file.data) throw new Error('File kosong.');
    const employee = findObj_('PEGAWAI', d.pegawai_id);
    if (!employee) throw new Error('Pegawai dokumen tidak ditemukan.');
    const folder = childFolder_(childFolder_(kategoriFolder_(employee, payload.tipe === 'SKP' ? '09_SKP' : ekinerjaFolder_(d.kategori)), String(d.tahun).replace(/[^0-9]/g,'')), String(d.periode || 'TAHUNAN').replace(/[^A-Za-z0-9_-]/g,''));
    f = saveBase64ToFolder_(folder, payload.file.nama, payload.file.mime, payload.file.data);
    patch.nama_file = f.getName(); patch.drive_file_id = f.getId(); patch.ukuran = f.getSize(); patch.mime_type = f.getMimeType();
  }
  try { updateObj_(sheet, d.id, patch); }
  catch (e) { if (f) { try { f.setTrashed(true); } catch (_) {} } throw e; }
  insertObj_('RIWAYAT_REVISI', {dokumen_id:d.id, dokumen_tipe:payload.tipe, pegawai_id:d.pegawai_id, nip:d.nip, aksi:f ? 'GANTI_FILE' : 'EDIT_METADATA', versi_lama:d.nama_file, versi_baru:f ? f.getName() : d.nama_file, file_lama_id:d.drive_file_id, file_baru_id:f ? f.getId() : d.drive_file_id, keterangan:patch.keterangan, oleh:sess.username}, 'RVS');
  logActivity_(sess, 'EDIT_DOKUMEN', payload.tipe, 'Edit dokumen ' + d.nama_dokumen + ' milik ' + d.pegawai_id);
  return OK_();
});

const savePenilaian = W_('E_KINERJA', function (payload, sess) {
  const data = payload.data || {};
  if (!data.pegawai_id) throw new Error('Pilih pegawai terlebih dahulu.');
  if (!data.tahun) throw new Error('Tahun wajib diisi.');
  const p = findObj_('PEGAWAI', data.pegawai_id);
  if (!p) throw new Error('Pegawai tidak ditemukan.');
  const cols = SCHEMAS.PENILAIAN_KINERJA;
  const clean = {};
  cols.forEach(function (c) { clean[c] = data[c] !== undefined ? data[c] : ''; });
  delete clean.id; delete clean.created_at; delete clean.updated_at;
  clean.pegawai_id = p.id; clean.nip = p.nip;
  if (payload.id) {
    const original = findObj_('PENILAIAN_KINERJA', payload.id);
    if (!original || original.pegawai_id !== p.id) throw new Error('Penilaian tidak sesuai pegawai.');
    updateObj_('PENILAIAN_KINERJA', payload.id, clean);
    logActivity_(sess, 'EDIT_PENILAIAN', 'E_KINERJA', 'Edit penilaian kinerja tahun ' + data.tahun + ' (' + data.nip + ')');
    return OK_({ id: payload.id });
  }
  const ins = insertObj_('PENILAIAN_KINERJA', clean, 'PNK');
  logActivity_(sess, 'TAMBAH_PENILAIAN', 'E_KINERJA', 'Tambah penilaian kinerja tahun ' + data.tahun + ' (' + data.nip + ')');
  return OK_({ id: ins.id });
});

const listPenilaian = W_('E_KINERJA', function (payload) {
  let rows = readAll_('PENILAIAN_KINERJA');
  const pm = namaPegawaiMap_();
  if (payload.pegawaiId) rows = rows.filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  if (payload.tahun) rows = rows.filter(function (r) { return String(r.tahun) === String(payload.tahun); });
  rows = rows.map(function (r) { return Object.assign({}, r, { pegawai_nama: pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '(pegawai dihapus)' }); });
  rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  return OK_({ rows: rows });
});

const deletePenilaian = W_('E_KINERJA', function(payload, sess) {
  const row = findObj_('PENILAIAN_KINERJA', payload.id);
  if (!row) throw new Error('Penilaian tidak ditemukan.');
  if (payload.confirm !== 'HAPUS') throw new Error('Konfirmasi penghapusan diperlukan.');
  deleteObj_('PENILAIAN_KINERJA', row.id);
  logActivity_(sess, 'HAPUS_PENILAIAN', 'E_KINERJA', 'Hapus penilaian ' + row.id + ' milik ' + row.pegawai_id);
  return OK_();
});

/** Indikator kelengkapan dokumen e-Kinerja per pegawai per tahun. */
function kelengkapanEkinerja_(pegawaiId, tahun) {
  const rows = readAll_('E_KINERJA').filter(function (r) { return r.pegawai_id === pegawaiId && String(r.tahun) === String(tahun); });
  const syarat = [
    { k: 'SKP', s: 'SKP Tahunan' }, { k: 'SKP', s: 'Perencanaan Kinerja' }, { k: 'SKP', s: 'Bukti Dukung SKP' },
    { k: 'PELAKSANAAN', s: 'Laporan Bulanan' }, { k: 'PELAKSANAAN', s: 'Laporan Aktivitas Harian' }, { k: 'PELAKSANAAN', s: 'Bukti Dukung Pekerjaan' },
    { k: 'EVALUASI', s: 'Evaluasi Tahunan' }, { k: 'EVALUASI', s: 'Penilaian Perilaku Kerja' }
  ];
  let ada = 0;
  const detail = syarat.map(function (sr) {
    const ok = rows.filter(function (r) { return r.kategori === sr.k && String(r.sub_kategori).toUpperCase() === sr.s.toUpperCase(); }).length > 0;
    if (ok) ada++;
    return { kategori: sr.k, syarat: sr.s, ada: ok };
  });
  return { total: syarat.length, ada: ada, persen: Math.round(ada / syarat.length * 100), detail: detail };
}
/* PPPK contracts are independent of the existing employee dates and archive files. */
const savePerjanjianPppk = W_('PEGAWAI', function(payload, sess) {
  const data = payload.data || {}, p = findObj_('PEGAWAI', data.pegawai_id);
  if (!p || isPegawaiArchived_(p)) throw new Error('Pegawai tidak ditemukan atau sedang diarsipkan.');
  if (['PPPK Penuh Waktu','PPPK Paruh Waktu'].indexOf(p.jenis_kepegawaian) === -1) throw new Error('Riwayat ini hanya untuk PPPK Penuh Waktu atau Paruh Waktu.');
  if (!validIsoDate_(data.tanggal_mulai) || !validIsoDate_(data.tanggal_akhir) || data.tanggal_akhir < data.tanggal_mulai) throw new Error('Isi tanggal mulai dan akhir yang valid; akhir tidak boleh sebelum mulai.');
  const nomor = String(data.nomor || '').trim(), dokumenId = String(data.dokumen_id || '');
  if (!nomor) throw new Error('Nomor perjanjian wajib diisi.');
  if (dokumenId) { requireModule_(sess, 'ARSIP'); const doc = findObj_('ARSIP_DOKUMEN', dokumenId); if (!doc || doc.pegawai_id !== p.id) throw new Error('Dokumen arsip tidak sesuai pegawai.'); }
  if (payload.id) { const old = findObj_('RIWAYAT_PERJANJIAN_PPPK', payload.id); if (!old || old.pegawai_id !== p.id) throw new Error('Riwayat tidak sesuai pegawai.'); }
  const clean = {pegawai_id:p.id,nip:p.nip,nomor:nomor,tanggal_mulai:data.tanggal_mulai,tanggal_akhir:data.tanggal_akhir,dokumen_id:dokumenId,keterangan:String(data.keterangan || '')};
  const row = payload.id ? updateObj_('RIWAYAT_PERJANJIAN_PPPK', payload.id, clean) : insertObj_('RIWAYAT_PERJANJIAN_PPPK', clean, 'RPP');
  logActivity_(sess, payload.id ? 'EDIT_PERJANJIAN_PPPK' : 'TAMBAH_PERJANJIAN_PPPK', 'PEGAWAI', 'Perjanjian PPPK (' + p.nip + ')');
  return OK_({row:row});
});

// Recomputed on every dashboard request; no stale stored notifications or email.
function peringatanPerjanjianPppk_(people, history, today) {
  if (!validIsoDate_(today)) return [];
  const dates = Object.create(null);
  history.forEach(function(r) { if (validIsoDate_(r.tanggal_akhir) && (!dates[r.pegawai_id] || dates[r.pegawai_id] < r.tanggal_akhir)) dates[r.pegawai_id] = r.tanggal_akhir; });
  const day = function(s) { const n=s.split('-').map(Number); return Date.UTC(n[0],n[1]-1,n[2])/86400000; };
  return people.filter(function(p) { return p.status_pegawai === 'AKTIF' && ['PPPK Penuh Waktu','PPPK Paruh Waktu'].indexOf(p.jenis_kepegawaian) !== -1; }).map(function(p) {
    const legacy = validIsoDate_(p.tmt_pppk_akhir) ? p.tmt_pppk_akhir : '', end = dates[p.id] && dates[p.id] > legacy ? dates[p.id] : legacy;
    return end ? {pegawai_id:p.id,nama:p.nama_lengkap,nip:p.nip,tanggal_akhir:end,sisa_hari:day(end)-day(today)} : null;
  }).filter(function(r) { return r && r.sisa_hari <= 30; }).sort(function(a,b) { return a.sisa_hari-b.sisa_hari; });
}

/* ==================== MODUL RIWAYAT PEGAWAI ==================== */

const RIWAYAT_SHEET = { PANGKAT: 'RIWAYAT_PANGKAT', KGB: 'RIWAYAT_KGB', JABATAN: 'RIWAYAT_JABATAN', PENDIDIKAN: 'RIWAYAT_PENDIDIKAN', DIKLAT: 'RIWAYAT_DIKLAT' };

function riwayatModule_(tipe) {
  if (tipe === 'PANGKAT') return 'MONITORING_KP';
  if (tipe === 'KGB') return 'MONITORING_KGB';
  return 'PEGAWAI';
}

const listRiwayat = W_('PEGAWAI', function (payload, sess) {
  requireModule_(sess, riwayatModule_(payload.tipe));
  const sheetName = RIWAYAT_SHEET[payload.tipe];
  if (!sheetName) throw new Error('Tipe riwayat tidak dikenal.');
  let rows = readAll_(sheetName).filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  const key = (payload.tipe === 'KGB') ? 'tmt_kgb' : 'tmt';
  rows.sort(function (a, b) { return String(b[key] || b.created_at).localeCompare(String(a[key] || a.created_at)); });
  return OK_({ rows: rows });
});

const saveRiwayat = W_('PEGAWAI', function (payload, sess) {
  requireModule_(sess, riwayatModule_(payload.tipe));
  const sheetName = RIWAYAT_SHEET[payload.tipe];
  if (!sheetName) throw new Error('Tipe riwayat tidak dikenal.');
  const p = findObj_('PEGAWAI', payload.data.pegawai_id);
  if (!p || isPegawaiArchived_(p)) throw new Error('Pegawai tidak ditemukan atau sedang diarsipkan.');
  const requestId = payload.requestId ? String(payload.requestId) : '';
  if (requestId && !/^[a-f0-9]{32}$/.test(requestId)) throw new Error('ID riwayat tidak valid.');
  if (!payload.id && requestId && findObj_(sheetName, 'RHI-' + requestId)) payload.id = 'RHI-' + requestId;
  const suppliedLink = Object.prototype.hasOwnProperty.call(payload.data, 'arsip_id');
  if (suppliedLink && payload.data.arsip_id) { requireModule_(sess, 'ARSIP'); const doc = findObj_('ARSIP_DOKUMEN', payload.data.arsip_id); if (!doc || doc.pegawai_id !== p.id) throw new Error('Dokumen arsip tidak sesuai pegawai.'); }
  const cols = SCHEMAS[sheetName];
  const clean = {};
  cols.forEach(function (c) { clean[c] = payload.data[c] !== undefined ? payload.data[c] : ''; });
  delete clean.id; delete clean.created_at; delete clean.updated_at;
  clean.pegawai_id = p.id; clean.nip = p.nip;
  delete clean.dokumen_id;
  if (!suppliedLink) delete clean.arsip_id;
  if (payload.id) { const original = findObj_(sheetName, payload.id); if (!original || original.pegawai_id !== p.id) throw new Error('Riwayat tidak sesuai pegawai.'); if (original.dokumen_id) throw new Error('Riwayat yang bersumber dari SK terverifikasi tidak dapat diedit.'); }
  let saved;
  if (payload.id) { saved = updateObj_(sheetName, payload.id, clean); logActivity_(sess, 'EDIT_RIWAYAT_' + payload.tipe, sheetName, 'Edit riwayat ' + payload.tipe + ' (' + p.nip + ')'); }
  else { if (requestId) clean.id = 'RHI-' + requestId; saved = insertObj_(sheetName, clean, payload.tipe === 'PANGKAT' ? 'RPK' : payload.tipe === 'KGB' ? 'RKG' : payload.tipe === 'JABATAN' ? 'RJB' : payload.tipe === 'PENDIDIKAN' ? 'RPD' : 'RDK'); logActivity_(sess, 'TAMBAH_RIWAYAT_' + payload.tipe, sheetName, 'Tambah riwayat ' + payload.tipe + ' (' + p.nip + ')'); }
  sinkronSetelahRiwayat_(payload.tipe, p.id, sess);
  return OK_({ row: saved });
});

const deleteRiwayat = W_('PEGAWAI', function (payload, sess) {
  requireModule_(sess, riwayatModule_(payload.tipe));
  const sheetName = RIWAYAT_SHEET[payload.tipe];
  if (!sheetName) throw new Error('Tipe riwayat tidak dikenal.');
  const row = findObj_(sheetName, payload.id);
  if (!row) throw new Error('Data tidak ditemukan.');
  if (payload.confirm !== 'HAPUS') throw new Error('Konfirmasi penghapusan diperlukan.');
  if (row.dokumen_id) throw new Error('Riwayat bersumber dari SK terverifikasi tidak dapat dihapus.');
  deleteObj_(sheetName, payload.id);
  sinkronSetelahRiwayat_(payload.tipe, row.pegawai_id, sess);
  logActivity_(sess, 'HAPUS_RIWAYAT_' + payload.tipe, sheetName, 'Hapus riwayat ' + payload.tipe + ' (' + row.nip + ')');
  return OK_();
});

/** Perbarui data induk PEGAWAI setelah riwayat pangkat/KGB/jabatan berubah. */
function sinkronSetelahRiwayat_(tipe, pegawaiId, sess) {
  const p = findObj_('PEGAWAI', pegawaiId);
  if (!p) return;
  if (tipe === 'PANGKAT') {
    const rows = readAll_('RIWAYAT_PANGKAT').filter(function (r) { return r.pegawai_id === pegawaiId; })
      .sort(function (a, b) { return String(b.tmt).localeCompare(String(a.tmt)); });
    if (rows.length) {
      const r = rows[0];
      updateObj_('PEGAWAI', pegawaiId, { pangkat: r.pangkat, golongan: r.golongan, tmt_pangkat_terakhir: r.tmt });
    }
  }
  if (tipe === 'JABATAN') {
    const rows = readAll_('RIWAYAT_JABATAN').filter(function (r) { return r.pegawai_id === pegawaiId && r.jenis !== 'PEMBERHENTIAN'; })
      .sort(function (a, b) { return String(b.tmt).localeCompare(String(a.tmt)); });
    if (rows.length) {
      const r = rows[0];
      updateObj_('PEGAWAI', pegawaiId, { jabatan: r.jabatan, unit_kerja: r.unit_kerja, tmt_jabatan: r.tmt });
    }
  }
  syncMonitoringForPegawai_(pegawaiId);
}

/* ==================== MODUL MONITORING KP & KGB ==================== */

function parseDateStr_(s) {
  const m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
}
function fmtDateObj_(d) {
  return Utilities.formatDate(d, APP_CONFIG.TZ, 'yyyy-MM-dd');
}
function addYears_(dateStr, years) {
  const d = parseDateStr_(dateStr);
  if (!d) return '';
  const ny = d.getFullYear() + parseInt(years, 10);
  const dim = new Date(ny, d.getMonth() + 1, 0).getDate();
  return fmtDateObj_(new Date(ny, d.getMonth(), Math.min(d.getDate(), dim)));
}
function monthsBetween_(fromStr, toStr) {
  const a = parseDateStr_(fromStr), b = parseDateStr_(toStr);
  if (!a || !b) return null;
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) m--;
  return m;
}

function defaultChecklist_(kind) {
  const src = kind === 'KP' ? DEFAULT_CHECKLIST_KP : DEFAULT_CHECKLIST_KGB;
  return JSON.stringify(src.map(function (n) { return { nama: n, done: false }; }));
}

/** Hitung ulang baris monitoring KP & KGB satu pegawai (rumus: KP +periode tahun, KGB +2 tahun). */
function syncMonitoringForPegawai_(pegawaiId) {
  const p = findObj_('PEGAWAI', pegawaiId);
  if (!p) return;
  const s = getSettingsObj_();
  const kpTahun = parseInt(s.KP_TAHUN_PERIODE, 10) || 4;
  const kgbTahun = parseInt(s.KGB_TAHUN_PERIODE, 10) || 2;

  // --- Kenaikan Pangkat (berbasis TMT pangkat terakhir) ---
  const rowsPk = readAll_('RIWAYAT_PANGKAT').filter(function (r) { return r.pegawai_id === pegawaiId; })
    .sort(function (a, b) { return String(b.tmt).localeCompare(String(a.tmt)); });
  const lastPk = rowsPk[0] || null;
  const tmtPk = lastPk ? lastPk.tmt : (p.tmt_pangkat_terakhir || p.tmt_pns || p.tmt_cpns || '');
  const perkiraanKp = tmtPk ? addYears_(tmtPk, kpTahun) : '';
  const mkp = readAll_('MONITORING_KP').filter(function (r) { return r.pegawai_id === pegawaiId; })[0];
  const dataKp = {
    nip: p.nip, pangkat: p.pangkat, golongan: p.golongan,
    nomor_sk: lastPk ? lastPk.nomor_sk : (mkp ? mkp.nomor_sk : ''),
    tanggal_sk: lastPk ? lastPk.tanggal_sk : (mkp ? mkp.tanggal_sk : ''),
    tmt_pangkat_terakhir: tmtPk, perkiraan_tmt: mkp && mkp.tmt_pangkat_terakhir === tmtPk ? mkp.perkiraan_tmt : perkiraanKp
  };
  if (!mkp) insertObj_('MONITORING_KP', Object.assign({ pegawai_id: pegawaiId, status_dokumen: 'BELUM LENGKAP', status_proses: 'BELUM_DIAJUKAN', checklist: defaultChecklist_('KP'), catatan: '' }, dataKp), 'MKP');
  else updateObj_('MONITORING_KP', mkp.id, dataKp);

  // --- Kenaikan Gaji Berkala (berbasis TMT KGB terakhir + 2 tahun) ---
  const rowsKgb = readAll_('RIWAYAT_KGB').filter(function (r) { return r.pegawai_id === pegawaiId; })
    .sort(function (a, b) { return String(b.tmt_kgb).localeCompare(String(a.tmt_kgb)); });
  const lastKgb = rowsKgb[0] || null;
  const perkiraanKgb = lastKgb ? addYears_(lastKgb.tmt_kgb, kgbTahun) : '';
  const mkg = readAll_('MONITORING_KGB').filter(function (r) { return r.pegawai_id === pegawaiId; })[0];
  const dataKgb = {
    nip: p.nip, gaji_pokok: lastKgb ? lastKgb.gaji_pokok : (mkg ? mkg.gaji_pokok : ''),
    nomor_sk: lastKgb ? lastKgb.nomor_sk : (mkg ? mkg.nomor_sk : ''),
    tanggal_sk: lastKgb ? lastKgb.tanggal_sk : (mkg ? mkg.tanggal_sk : ''),
    tmt_kgb_terakhir: lastKgb ? lastKgb.tmt_kgb : (mkg ? mkg.tmt_kgb_terakhir : ''),
    perkiraan_tmt: mkg && mkg.tmt_kgb_terakhir === (lastKgb ? lastKgb.tmt_kgb : '') ? mkg.perkiraan_tmt : perkiraanKgb
  };
  if (!mkg) insertObj_('MONITORING_KGB', Object.assign({ pegawai_id: pegawaiId, status_dokumen: 'BELUM LENGKAP', checklist: defaultChecklist_('KGB'), catatan: '' }, dataKgb), 'MKG');
  else updateObj_('MONITORING_KGB', mkg.id, dataKgb);
}

function statusDariChecklist_(checklistJson) {
  const cl = safeJson_(checklistJson, []);
  if (!cl.length) return 'BELUM LENGKAP';
  const done = cl.filter(function (c) { return c.done; }).length;
  return done === cl.length ? 'LENGKAP' : 'BELUM LENGKAP (' + done + '/' + cl.length + ')';
}

function enrichMonitoring_(rows, jenis, names) {
  const pm = names || namaPegawaiMap_();
  const today = todayStr_();
  return rows.map(function (r) {
    const o = Object.assign({}, r);
    const p = pm[r.pegawai_id];
    o.pegawai_nama = p ? p.nama : '(pegawai dihapus)';
    o.jabatan = p ? p.jabatan : '';
    o.jenis_kepegawaian = p ? p.jenis : '';
    o.sisa_bulan = monthsBetween_(today, r.perkiraan_tmt);
    if (o.sisa_bulan === null) o.label_jadwal = 'TMT pangkat belum diisi';
    else if (o.sisa_bulan < 0) o.label_jadwal = 'JATUH TEMPO / TERLAMBAT ' + Math.abs(o.sisa_bulan) + ' bln';
    else o.label_jadwal = o.sisa_bulan + ' bulan lagi';
    return o;
  }).sort(function (a, b) {
    if (a.sisa_bulan === null) return 1;
    if (b.sisa_bulan === null) return -1;
    return a.sisa_bulan - b.sisa_bulan;
  });
}

const listMonitoringKP = W_('MONITORING_KP', function (payload) {
  let rows = readAll_('MONITORING_KP');
  if (payload.pegawaiId) rows = rows.filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  return OK_({ rows: enrichMonitoring_(rows, 'KP') });
});

const listMonitoringKGB = W_('MONITORING_KGB', function (payload) {
  let rows = readAll_('MONITORING_KGB');
  if (payload.pegawaiId) rows = rows.filter(function (r) { return r.pegawai_id === payload.pegawaiId; });
  const history = readKgbReminder_(), byPerson = new Map();
  rows = enrichMonitoring_(rows, 'KGB');
  // Only index current schedules; old history is scanned but not retained.
  rows.forEach(function(r) {
    let byDate = byPerson.get(r.pegawai_id);
    if (!byDate) { byDate = new Map(); byPerson.set(r.pegawai_id,byDate); }
    if (!byDate.has(r.perkiraan_tmt)) byDate.set(r.perkiraan_tmt,{done:null, latest:null});
  });
  history.forEach(function(e) {
    if (e.pegawai_id !== e.pegawai_id || e.tmt !== e.tmt) return; // Match strict equality even for NaN.
    const byDate = byPerson.get(e.pegawai_id), item = byDate && byDate.get(e.tmt);
    if (!item) return;
    if (e.jenis === 'PENGAJUAN' && !item.done) item.done = e;
    if (e.jenis === 'EMAIL' && (!item.latest || (String(item.latest.created_at).localeCompare(String(e.created_at)) || item.latest._row - e._row) < 0)) item.latest = e;
  });
  rows = rows.map(function(r) {
    const byDate = byPerson.get(r.pegawai_id), item = byDate && byDate.get(r.perkiraan_tmt);
    const done = item && item.done, latest = item && item.latest;
    r.pengajuan_selesai = !!done && done.status === 'SELESAI';
    r.email_status = latest ? latest.status : 'BELUM_ADA';
    r.email_tanggal = latest ? latest.tanggal : '';
    return r;
  });
  return OK_({ rows: rows, email_aktif: kgbEmailEnabled_() });
});

const saveMonitoringKP = W_('MONITORING_KP', function (payload, sess) {
  const m = findObj_('MONITORING_KP', payload.id);
  if (!m) throw new Error('Data monitoring tidak ditemukan.');
  const patch = {};
  if (payload.checklist) {
    const current = safeJson_(m.checklist, []);
    if (!Array.isArray(payload.checklist) || payload.checklist.length !== current.length || payload.checklist.some(function(c, i) { return !c || c.nama !== current[i].nama || typeof c.done !== 'boolean'; })) throw new Error('Checklist tidak valid.');
    patch.checklist = JSON.stringify(payload.checklist); patch.status_dokumen = statusDariChecklist_(patch.checklist);
  }
  ['status_proses', 'catatan', 'perkiraan_tmt'].forEach(function (k) { if (payload[k] !== undefined) patch[k] = payload[k]; });
  updateObj_('MONITORING_KP', m.id, patch);
  logActivity_(sess, 'UPDATE_MONITORING_KP', 'MONITORING_KP', 'Update monitoring KP (' + m.nip + ') status proses: ' + (patch.status_proses || m.status_proses));
  return OK_();
});

const saveMonitoringKGB = W_('MONITORING_KGB', function (payload, sess) {
  const m = findObj_('MONITORING_KGB', payload.id);
  if (!m) throw new Error('Data monitoring tidak ditemukan.');
  const patch = {};
  if (payload.checklist) {
    const current = safeJson_(m.checklist, []);
    if (!Array.isArray(payload.checklist) || payload.checklist.length !== current.length || payload.checklist.some(function(c, i) { return !c || c.nama !== current[i].nama || typeof c.done !== 'boolean'; })) throw new Error('Checklist tidak valid.');
    patch.checklist = JSON.stringify(payload.checklist); patch.status_dokumen = statusDariChecklist_(patch.checklist);
  }
  ['catatan', 'perkiraan_tmt'].forEach(function (k) { if (payload[k] !== undefined) patch[k] = payload[k]; });
  if (patch.perkiraan_tmt && !validIsoDate_(patch.perkiraan_tmt)) throw new Error('Perkiraan TMT KGB tidak valid.');
  updateObj_('MONITORING_KGB', m.id, patch);
  logActivity_(sess, 'UPDATE_MONITORING_KGB', 'MONITORING_KGB', 'Update monitoring KGB (' + m.nip + ')');
  return OK_();
});

// Email history is not restored from a personnel backup: retaining it prevents
// an old backup from silently re-sending messages or undoing completion markers.
function kgbReminderSheet_(create) {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName('KGB_PENGINGAT');
  if (!sh && !create) return null;
  if (!sh) sh = getSheet_('KGB_PENGINGAT');
  const cols = SCHEMAS.KGB_PENGINGAT;
  if (sh.getMaxColumns() < cols.length || sh.getLastRow() < 1 ||
      sh.getRange(1, 1, 1, cols.length).getValues()[0].some(function(v,i) { return v !== cols[i]; })) {
    throw new Error('Header KGB_PENGINGAT tidak sesuai. Periksa spreadsheet; tidak ada data yang ditimpa.');
  }
  return sh;
}
function readKgbReminder_() { const sh = kgbReminderSheet_(false); return sh ? readAll_('KGB_PENGINGAT', sh) : []; }
function kgbEmailEnabled_() { return PropertiesService.getScriptProperties().getProperty('KGB_EMAIL_ENABLED') === 'true'; }

const setKgbCompletion = W_('MONITORING_KGB', function(payload, sess) {
  const m = findObj_('MONITORING_KGB', payload.id);
  if (!m || !validIsoDate_(m.perkiraan_tmt)) throw new Error('Isi dan simpan perkiraan TMT KGB yang valid terlebih dahulu.');
  if (payload.tmt !== m.perkiraan_tmt) throw new Error('Jadwal berubah. Muat ulang monitoring sebelum melanjutkan.');
  if (typeof payload.selesai !== 'boolean') throw new Error('Status pengajuan tidak valid.');
  kgbReminderSheet_(true);
  const old = readKgbReminder_().find(function(r) { return r.jenis === 'PENGAJUAN' && r.pegawai_id === m.pegawai_id && r.tmt === m.perkiraan_tmt; });
  const status = payload.selesai ? 'SELESAI' : 'AKTIF';
  if (old) updateObj_('KGB_PENGINGAT', old.id, {status:status, tanggal:todayStr_()});
  else insertObj_('KGB_PENGINGAT', {pegawai_id:m.pegawai_id,tmt:m.perkiraan_tmt,jenis:'PENGAJUAN',tanggal:todayStr_(),status:status}, 'KGR');
  logActivity_(sess, 'STATUS_PENGAJUAN_KGB', 'MONITORING_KGB', 'Status pengajuan: ' + status + ', TMT ' + m.perkiraan_tmt);
  return OK_();
});

// Calendar month subtraction with end-of-month clamping (31 March -> 28/29 February).
function kgbReminderStart_(tmt) {
  if (!validIsoDate_(tmt)) return '';
  const d = new Date(tmt + 'T00:00:00Z');
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d.getUTCDate(), last));
  return first.toISOString().slice(0,10);
}
function kgbDaysBetween_(a,b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
function validKgbEmail_(v) { return typeof v === 'string' && v.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v); }

// Called only with the script lock. A write-ahead marker is flushed before
// sending, so a crash cannot silently cause an immediate duplicate on retry.
function runKgbEmailCheckInternal_() {
  if (!kgbEmailEnabled_()) return {aktif:false, terkirim:0, bermasalah:0};
  const today = todayStr_(), people = readAll_('PEGAWAI'), monitors = readAll_('MONITORING_KGB');
  kgbReminderSheet_(true);
  const history = readKgbReminder_(), peopleById = {};
  people.forEach(function(p) { peopleById[p.id] = p; });
  const result = {aktif:true, terkirim:0, bermasalah:0};
  monitors.forEach(function(m) {
    const p = peopleById[m.pegawai_id], tmt = String(m.perkiraan_tmt || ''), start = kgbReminderStart_(tmt);
    if (!p || p.status_pegawai !== 'AKTIF' || !start || today < start || today >= tmt) return;
    const events = history.filter(function(e) { return e.pegawai_id === p.id && e.tmt === tmt; });
    if (events.some(function(e) { return e.jenis === 'PENGAJUAN' && e.status === 'SELESAI'; })) return;
    const attempts = events.filter(function(e) { return e.jenis === 'EMAIL'; });
    const sentOrAttempted = attempts.filter(function(e) { return e.status !== 'EMAIL_TIDAK_VALID'; }).sort(function(a,b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
    const email = String(p.email || '').trim();
    if (!validKgbEmail_(email)) {
      if (!attempts.length || attempts[attempts.length - 1].status !== 'EMAIL_TIDAK_VALID') {
        const invalid = insertObj_('KGB_PENGINGAT', {pegawai_id:p.id,tmt:tmt,jenis:'EMAIL',tanggal:today,status:'EMAIL_TIDAK_VALID'}, 'KGR');
        history.push(invalid);
      }
      result.bermasalah++; return;
    }
    if (sentOrAttempted.length && kgbDaysBetween_(sentOrAttempted[0].tanggal, today) < 7) return;
    const record = insertObj_('KGB_PENGINGAT', {pegawai_id:p.id,tmt:tmt,jenis:'EMAIL',tanggal:today,status:'MENUNGGU_HASIL'}, 'KGR');
    history.push(record);
    SpreadsheetApp.flush();
    try {
      MailApp.sendEmail(email, 'Pengingat pengajuan KGB', 'Yth. ' + String(p.nama_lengkap || 'Pegawai') + ',\n\nPerkiraan TMT KGB Anda adalah ' + tmt + '. Silakan hubungi pengelola kepegawaian untuk memeriksa dan menyiapkan pengajuan. Jadwal ini adalah perkiraan dan bukan penetapan hak.\n\nSANTAN KELAPA');
    } catch (e) {
      // The provider may have accepted a message even when the response fails.
      updateObj_('KGB_PENGINGAT', record.id, {status:'HASIL_TIDAK_PASTI'});
      SpreadsheetApp.flush(); result.bermasalah++; return;
    }
    updateObj_('KGB_PENGINGAT', record.id, {status:'DIKIRIM_KE_GOOGLE'});
    SpreadsheetApp.flush(); result.terkirim++;
  });
  return result;
}
function runKgbEmailCheck_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Pengingat KGB ditunda karena sistem sibuk.');
  try { return runKgbEmailCheckInternal_(); } finally { lock.releaseLock(); }
}

/* ==================== NOTIFIKASI & ALARM OTOMATIS ==================== */

const listNotifikasi = W_('NOTIFIKASI', function (payload, sess) {
  let rows = readAll_('NOTIFIKASI');
  if (sess.role !== 'SUPER_ADMIN') rows = rows.filter(function (r) { return r.target_role !== 'SUPER_ADMIN'; });
  if (payload.hanyaBaru) rows = rows.filter(function (r) { return r.status === 'BARU'; });
  rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  const baru = rows.filter(function (r) { return r.status === 'BARU'; }).length;
  return OK_({ rows: rows.slice(0, 200), jumlah_baru: baru });
});

const tandaiNotifikasi = W_('NOTIFIKASI', function (payload, sess) {
  const n = findObj_('NOTIFIKASI', payload.id);
  if (!n || (n.target_role === 'SUPER_ADMIN' && sess.role !== 'SUPER_ADMIN')) throw new Error('Notifikasi tidak ditemukan.');
  updateObj_('NOTIFIKASI', n.id, { status: 'DIBACA', dibaca_oleh: sess.username, dibaca_at: nowStr_() });
  return OK_();
});

const tandaiSemuaNotifikasi = W_('NOTIFIKASI', function (payload, sess) {
  readAll_('NOTIFIKASI').filter(function (r) { return r.status === 'BARU' && (sess.role === 'SUPER_ADMIN' || r.target_role !== 'SUPER_ADMIN') && (sess.role !== 'PEGAWAI' || r.pegawai_id === sess.pegawai_id); })
    .forEach(function (r) { updateObj_('NOTIFIKASI', r.id, { status: 'DIBACA', dibaca_oleh: sess.username, dibaca_at: nowStr_() }); });
  logActivity_(sess, 'BACA_NOTIFIKASI', 'NOTIFIKASI', 'Menandai semua notifikasi dibaca');
  return OK_();
});

function sudahAdaReminder_(reminderId) {
  return readAll_('NOTIFIKASI').some(function (r) { return r.reminder_id === reminderId; });
}

function buatAlarm_(jenis, pegawai, judul, pesan, tingkat) {
  if (sudahAdaReminder_(pegawai.reminder_id)) return false;
  insertObj_('NOTIFIKASI', {
    reminder_id: pegawai.reminder_id, jenis_alarm: jenis, pegawai_id: pegawai.pegawai_id || '',
    nip: pegawai.nip || '', judul: judul, pesan: pesan, tingkat: tingkat,
    target_role: pegawai.target_role || 'ALL', status: 'BARU'
  }, 'NTF');
  return true;
}

/** Pemeriksaan harian seluruh alarm — dijalankan trigger harian (setup.gs). */
function runAlarmCheckInternal_(onlyPegawaiId) {
  const hasil = { kp: 0, kgb: 0, skp: 0, ekinerja: 0, dokumen: 0, tanggal: todayStr_() };
  const s = getSettingsObj_();
  const thKp = String(s.ALARM_BULAN_KP || '6,3,2,1').split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x); });
  const thKgb = String(s.ALARM_BULAN_KGB || '6,3,2,1').split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x); });
  const pm = namaPegawaiMap_();
  const pegawaiAktif = readAll_('PEGAWAI').filter(function (p) { return String(p.status_pegawai) === 'AKTIF' && (!onlyPegawaiId || p.id === onlyPegawaiId); });
  const tahunIni = todayStr_().substring(0, 4);
  const bulanIni = todayStr_().substring(5, 7);
  const skpAda = {};
  readAll_('SKP').forEach(function (r) { if (String(r.tahun) === tahunIni) skpAda[r.pegawai_id] = true; });
  const ekAda = {};
  readAll_('E_KINERJA').forEach(function (r) { if (String(r.tahun) === tahunIni && String(r.periode) === bulanIni) ekAda[r.pegawai_id] = true; });
  const mkpMap = {}, mkgMap = {};
  readAll_('MONITORING_KP').forEach(function (r) { mkpMap[r.pegawai_id] = r; });
  readAll_('MONITORING_KGB').forEach(function (r) { mkgMap[r.pegawai_id] = r; });

  pegawaiAktif.forEach(function (p) {
    const info = pm[p.id];
    const nama = info ? info.nama : p.nama_lengkap;
    // Alarm KP
    const mkp = mkpMap[p.id];
    if (mkp && mkp.perkiraan_tmt) {
      const sisa = monthsBetween_(todayStr_(), mkp.perkiraan_tmt);
      if (sisa !== null) {
        if (mkp.perkiraan_tmt <= todayStr_()) {
          if (buatAlarm_('KP', { reminder_id: 'KP_' + p.id + '_' + mkp.perkiraan_tmt + '_TEMPO', pegawai_id: p.id, nip: p.nip }, 'Kenaikan Pangkat Jatuh Tempo', nama + ' (' + p.nip + ') memasuki periode kenaikan pangkat per ' + mkp.perkiraan_tmt + '. Segera proses usulan.', 'URGENT')) hasil.kp++;
        } else if (sisa === 0 || thKp.indexOf(sisa) !== -1) {
          const tingkat = sisa >= 4 ? 'INFO' : (sisa >= 2 ? 'PERINGATAN' : 'URGENT');
          if (buatAlarm_('KP', { reminder_id: 'KP_' + p.id + '_' + mkp.perkiraan_tmt + '_' + sisa, pegawai_id: p.id, nip: p.nip }, 'Alarm Kenaikan Pangkat ' + sisa + ' Bulan', nama + ' (' + p.nip + ') — perkiraan kenaikan pangkat berikutnya ' + mkp.perkiraan_tmt + ' (' + sisa + ' bulan lagi). ' + (mkp.status_dokumen || ''), tingkat)) hasil.kp++;
        }
      }
    }
    // Alarm KGB
    const mkg = mkgMap[p.id];
    if (mkg && mkg.perkiraan_tmt) {
      const sisa = monthsBetween_(todayStr_(), mkg.perkiraan_tmt);
      if (sisa !== null) {
        if (mkg.perkiraan_tmt <= todayStr_()) {
          if (buatAlarm_('KGB', { reminder_id: 'KGB_' + p.id + '_' + mkg.perkiraan_tmt + '_TEMPO', pegawai_id: p.id, nip: p.nip }, 'Kenaikan Gaji Berkala Jatuh Tempo', nama + ' (' + p.nip + ') memasuki periode KGB per ' + mkg.perkiraan_tmt + '. Segera proses usulan.', 'URGENT')) hasil.kgb++;
        } else if (sisa === 0 || thKgb.indexOf(sisa) !== -1) {
          const tingkat = sisa >= 4 ? 'INFO' : (sisa >= 2 ? 'PERINGATAN' : 'URGENT');
          if (buatAlarm_('KGB', { reminder_id: 'KGB_' + p.id + '_' + mkg.perkiraan_tmt + '_' + sisa, pegawai_id: p.id, nip: p.nip }, 'Alarm KGB ' + sisa + ' Bulan', nama + ' (' + p.nip + ') — perkiraan KGB berikutnya ' + mkg.perkiraan_tmt + ' (' + sisa + ' bulan lagi). ' + (mkg.status_dokumen || ''), tingkat)) hasil.kgb++;
        }
      }
    }
    // Pengingat SKP tahun berjalan
    const adaSkp = !!skpAda[p.id];
    if (!adaSkp) {
      if (buatAlarm_('SKP', { reminder_id: 'SKP_' + p.id + '_' + tahunIni, pegawai_id: p.id, nip: p.nip }, 'Pengingat Pembaruan SKP ' + tahunIni, nama + ' (' + p.nip + ') belum memiliki dokumen SKP tahun ' + tahunIni + '.', 'PERINGATAN')) hasil.skp++;
    }
    // Pengingat e-Kinerja bulanan
    const adaEk = !!ekAda[p.id];
    if (!adaEk) {
      if (buatAlarm_('E_KINERJA', { reminder_id: 'EKIN_' + p.id + '_' + tahunIni + '-' + bulanIni, pegawai_id: p.id, nip: p.nip }, 'Pengingat Dokumen e-Kinerja', nama + ' (' + p.nip + ') belum mengunggah dokumen e-Kinerja periode ' + tahunIni + '-' + bulanIni + '.', 'INFO')) hasil.ekinerja++;
    }
  });

  // Dokumen terbengkalai (MENUNGGU > 7 hari)
  const batas = fmtDateObj_(new Date(Date.now() - 7 * 86400000));
  readAll_('ARSIP_DOKUMEN').forEach(function (d) {
    if ((!onlyPegawaiId || d.pegawai_id === onlyPegawaiId) && d.status === 'MENUNGGU' && !(pm[d.pegawai_id] && String(pm[d.pegawai_id].status || '').indexOf('DIARSIPKAN|') === 0) && String(d.created_at).substring(0, 10) < batas) {
      const nama = pm[d.pegawai_id] ? pm[d.pegawai_id].nama : d.nip;
      if (buatAlarm_('DOKUMEN', { reminder_id: 'VERIF_' + d.id, pegawai_id: d.pegawai_id, nip: d.nip }, 'Dokumen Belum Diverifikasi', 'Dokumen "' + d.nama_dokumen + '" milik ' + nama + ' menunggu verifikasi sejak ' + String(d.created_at).substring(0, 10) + '.', 'PERINGATAN')) hasil.dokumen++;
    }
  });

  if (!onlyPegawaiId) saveSetting_('LAST_ALARM_RUN', nowStr_());
  logActivity_({ userId: 'SYSTEM', username: 'SYSTEM' }, 'ALARM_HARIAN', 'NOTIFIKASI', 'Alarm KP:' + hasil.kp + ' KGB:' + hasil.kgb + ' SKP:' + hasil.skp + ' E-Kinerja:' + hasil.ekinerja + ' Dokumen:' + hasil.dokumen);
  return OK_(hasil);
}
/* ==================== DASHBOARD ==================== */

const getDashboard = W_('DASHBOARD', function (payload, sess) {
  const allPegawai = readAll_('PEGAWAI');
  const pegawai = allPegawai.filter(function(p) { return !isPegawaiArchived_(p); });
  const archivedIds = {};
  allPegawai.filter(isPegawaiArchived_).forEach(function(p) { archivedIds[p.id] = true; });
  const dok = readAll_('ARSIP_DOKUMEN');
  const ek = readAll_('E_KINERJA');
  const skp = readAll_('SKP');
  const pen = readAll_('PENILAIAN_KINERJA');
  const notif = readAll_('NOTIFIKASI');
  const logs = readAll_('LOG_AKTIVITAS');
  const pm = namaPegawaiMap_(allPegawai);

  const stats = {
    total_pegawai: pegawai.length,
    pns: pegawai.filter(function (p) { return p.jenis_kepegawaian === 'PNS'; }).length,
    pppk_penuh: pegawai.filter(function (p) { return p.jenis_kepegawaian === 'PPPK Penuh Waktu'; }).length,
    pppk_paruh: pegawai.filter(function (p) { return p.jenis_kepegawaian === 'PPPK Paruh Waktu'; }).length,
    jenis_lama: pegawai.filter(function (p) { return JENIS_KEPEGAWAIAN.indexOf(p.jenis_kepegawaian) === -1; }).length,
    aktif: pegawai.filter(function (p) { return p.status_pegawai === 'AKTIF'; }).length,
    nonaktif: pegawai.filter(function (p) { return p.status_pegawai !== 'AKTIF'; }).length,
    total_arsip: dok.length,
    terverifikasi: dok.filter(function (d) { return d.status === 'TERVERIFIKASI' || d.status === 'DIARSIPKAN'; }).length,
    perlu_tindakan: dok.filter(function (d) { return d.status === 'MENUNGGU' || d.status === 'PERLU_PERBAIKAN' || d.status === 'DITOLAK'; }).length,
    total_ekinerja: ek.length + skp.length,
    total_penilaian: pen.length
  };

  const KATEGORI_FILL = ['01_IDENTITAS', '02_SK_PENGANGKATAN', '03_KEPANGKATAN', '04_KENAIKAN_GAJI_BERKALA', '05_JABATAN_DAN_MUTASI',
    '06_PENDIDIKAN', '07_DIKLAT_DAN_SERTIFIKAT', '08_E_KINERJA', '09_SKP', '10_PENILAIAN_KINERJA', '11_CUTI_DAN_IZIN', '12_PENGHARGAAN', '13_DISIPLIN', '14_DOKUMEN_LAINNYA'];
  // Collect distinct employees in one pass instead of scanning every document
  // once for each category. Keep the existing treatment of legacy IDs/rows.
  const kategoriPegawai = Object.create(null);
  KATEGORI_FILL.forEach(function(k) { kategoriPegawai[k] = {}; });
  dok.forEach(function(d) { const k=d.kategori; if (typeof k === 'string' && Object.prototype.hasOwnProperty.call(kategoriPegawai,k)) kategoriPegawai[k][d.pegawai_id] = true; });
  ek.forEach(function(d) { kategoriPegawai['08_E_KINERJA'][d.pegawai_id] = true; });
  skp.forEach(function(d) { kategoriPegawai['09_SKP'][d.pegawai_id] = true; });
  pen.forEach(function(d) { kategoriPegawai['10_PENILAIAN_KINERJA'][d.pegawai_id] = true; });
  const kelengkapanKategori = KATEGORI_FILL.map(function(k) { return {kategori:k, jumlah:Object.keys(kategoriPegawai[k]).length}; });

  const mkp = enrichMonitoring_(readAll_('MONITORING_KP').filter(function(r) { return !archivedIds[r.pegawai_id]; }), 'KP', pm);
  const mkg = enrichMonitoring_(readAll_('MONITORING_KGB').filter(function(r) { return !archivedIds[r.pegawai_id]; }), 'KGB', pm);
  stats.dekat_kp = mkp.filter(function (r) { return r.sisa_bulan !== null && r.sisa_bulan <= 6; }).length;
  stats.dekat_kgb = mkg.filter(function (r) { return r.sisa_bulan !== null && r.sisa_bulan <= 6; }).length;

  const agenda = [];
  mkp.forEach(function (r) { agenda.push({ jenis: 'KP', pegawai_nama: r.pegawai_nama, nip: r.nip, tgl: r.perkiraan_tmt, sisa_bulan: r.sisa_bulan, status: r.label_jadwal }); });
  mkg.forEach(function (r) { agenda.push({ jenis: 'KGB', pegawai_nama: r.pegawai_nama, nip: r.nip, tgl: r.perkiraan_tmt, sisa_bulan: r.sisa_bulan, status: r.label_jadwal }); });
  agenda.sort(function (a, b) {
    if (a.sisa_bulan === null) return 1;
    if (b.sisa_bulan === null) return -1;
    return a.sisa_bulan - b.sisa_bulan;
  });

  const tahunEkin = {};
  ek.concat(skp).forEach(function (r) {
    const t = String(r.tahun || '-');
    if (!tahunEkin[t]) tahunEkin[t] = { SKP: 0, PELAKSANAAN: 0, EVALUASI: 0, SKP_TAHUNAN: 0 };
    if (r.kategori) tahunEkin[t][r.kategori] = (tahunEkin[t][r.kategori] || 0) + 1;
    else if (r.jenis_dokumen) tahunEkin[t].SKP_TAHUNAN = (tahunEkin[t].SKP_TAHUNAN || 0) + 1;
  });

  const result = {
    stats: stats,
    peringatan_pppk: peringatanPerjanjianPppk_(pegawai, readAll_('RIWAYAT_PERJANJIAN_PPPK'), todayStr_()),
    chart: {
      komposisi: { labels: ['PNS', 'PPPK Penuh Waktu', 'PPPK Paruh Waktu', 'Data lama / lainnya'], data: [stats.pns, stats.pppk_penuh, stats.pppk_paruh, stats.jenis_lama] },
      kelengkapan: { labels: kelengkapanKategori.map(function (x) { return x.kategori; }), data: kelengkapanKategori.map(function (x) { return x.jumlah; }) },
      ekinerja: tahunEkin
    },
    agenda: agenda,
    alarm: notif.filter(function (n) { return n.status === 'BARU'; }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }),
    belum_verifikasi: dok.filter(function (d) { return d.status === 'MENUNGGU' || d.status === 'DIPERIKSA'; })
      .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 8)
      .map(function (d) { return Object.assign({}, d, { pegawai_nama: pm[d.pegawai_id] ? pm[d.pegawai_id].nama : '-' }); }),
    aktivitas: logs.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 8),
    tanggal: todayStr_()
  };
  function can(mod) { return sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI'; }
  if (!can('PEGAWAI')) { result.peringatan_pppk = []; ['total_pegawai','pns','pppk_penuh','pppk_paruh','jenis_lama','aktif','nonaktif'].forEach(function(k) { delete result.stats[k]; }); result.chart.komposisi = {labels:[],data:[]}; }
  if (!can('ARSIP')) { ['total_arsip','terverifikasi','perlu_tindakan'].forEach(function(k) { delete result.stats[k]; }); result.belum_verifikasi = []; }
  if (!(can('ARSIP') && can('E_KINERJA') && can('SKP'))) result.chart.kelengkapan = {labels:[],data:[]};
  if (!(can('E_KINERJA') && can('SKP'))) { delete result.stats.total_ekinerja; result.chart.ekinerja = {}; }
  if (!can('E_KINERJA')) delete result.stats.total_penilaian;
  if (!can('MONITORING_KP')) delete result.stats.dekat_kp;
  if (!can('MONITORING_KGB')) delete result.stats.dekat_kgb;
  result.agenda = result.agenda.filter(function(a) { return a.jenis === 'KP' ? can('MONITORING_KP') : can('MONITORING_KGB'); }).slice(0,8);
  result.alarm = can('NOTIFIKASI') ? result.alarm.filter(function(n) { return sess.role === 'SUPER_ADMIN' || n.target_role !== 'SUPER_ADMIN'; }).slice(0,8) : [];
  if (!can('LOG')) result.aktivitas = [];
  else if (sess.role !== 'SUPER_ADMIN') result.aktivitas = result.aktivitas.map(function(r) { return {created_at:r.created_at, username:'Petugas', aksi:r.aksi, modul:r.modul, detail:''}; });
  return OK_(result);
});

/** Trigger harian memakai lock yang sama dengan operasi melalui API. */
function runAlarmCheck_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Pemeriksaan alarm tidak dapat memperoleh lock.');
  try { return runAlarmCheckInternal_(); } finally { lock.releaseLock(); }
}

/** Trigger manual pemeriksaan alarm dari UI. */
const jalankanAlarm = W_('NOTIFIKASI', function (payload, sess) {
  const r = runAlarmCheckInternal_(sess.role === 'PEGAWAI' ? sess.pegawai_id : '');
  logActivity_(sess, 'JALANKAN_ALARM', 'NOTIFIKASI', 'Pemeriksaan alarm manual: ' + JSON.stringify(r.data || {}));
  return r;
});

/* ==================== MODUL LAPORAN ==================== */

const getLaporan = W_('LAPORAN', function (payload, sess) {
  const tipe = payload.tipe;
  const access = {
    daftar_pegawai:['PEGAWAI'], biodata_pegawai:['PEGAWAI'], daftar_foto:['FOTO','PEGAWAI'],
    arsip_pegawai:['ARSIP'], rekap_kelengkapan:['ARSIP','E_KINERJA','SKP'],
    rekap_ekinerja:['E_KINERJA','SKP'], rekap_skp:['SKP'], rekap_penilaian:['E_KINERJA'],
    rekap_kp:['MONITORING_KP'], rekap_kgb:['MONITORING_KGB'], rekap_terverifikasi:['ARSIP'],
    rekap_belum:['ARSIP','E_KINERJA','SKP'], riwayat_perubahan:['LAPORAN']
  };
  if (!Object.prototype.hasOwnProperty.call(access, tipe)) throw new Error('Jenis laporan tidak dikenal.');
  access[tipe].forEach(function(m) { requireModule_(sess, m); });
  const pm = namaPegawaiMap_();
  const pegawai = readAll_('PEGAWAI').filter(function(p) { return !isPegawaiArchived_(p); });
  const filterQ = String(payload.q || '').toLowerCase();
  const filterTahun = String(payload.tahun || '');
  const filterJabatan = String(payload.jabatan || '').toLowerCase();

  function matchQ(str) { return !filterQ || String(str).toLowerCase().indexOf(filterQ) !== -1; }

  let judul = '', columns = [], rows = [];
  if (tipe === 'daftar_pegawai') {
    judul = 'Daftar Pegawai Kelurahan Kelapa';
    columns = ['NIP', 'Nama Lengkap', 'Jenis', 'Pangkat/Gol', 'Jabatan', 'Unit Kerja', 'Status'];
    rows = pegawai.filter(function (p) { return matchQ(p.nama_lengkap + ' ' + p.nip) && (!filterJabatan || String(p.jabatan).toLowerCase().indexOf(filterJabatan) !== -1); })
      .sort(function (a, b) { return String(a.kode_folder).localeCompare(String(b.kode_folder)); })
      .map(function (p) { return [p.nip, [p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' '), p.jenis_kepegawaian, (p.pangkat || '') + ' / ' + (p.golongan || ''), p.jabatan, p.unit_kerja, p.status_pegawai]; });
  } else if (tipe === 'biodata_pegawai') {
    const p = findObj_('PEGAWAI', payload.pegawaiId);
    if (!p) throw new Error('Pilih pegawai terlebih dahulu.');
    const person = Object.assign({}, p, { nama_gelar: [p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' ') });
    if (sess.role !== 'SUPER_ADMIN' && sess.role !== 'OPERATOR') { delete person.foto_file_id; delete person.foto_thumb_id; }
    const docs = sess.role === 'SUPER_ADMIN' || sess.role === 'OPERATOR' || sess.role === 'PEGAWAI'
      ? readAll_('ARSIP_DOKUMEN').filter(function(d) { return d.pegawai_id === p.id; }) : [];
    return OK_({ tipe: tipe, judul: 'Biodata Pegawai', pegawai: person, dokumen: docs });
  } else if (tipe === 'daftar_foto') {
    judul = 'Daftar Foto Pegawai';
    columns = ['NIP', 'Nama Lengkap', 'Pangkat/Gol', 'Jabatan', 'Foto', 'Jumlah Versi'];
    const fotos = readAll_('FOTO_PEGAWAI');
    rows = pegawai.map(function (p) {
      const v = fotos.filter(function (f) { return f.pegawai_id === p.id; });
      return [p.nip, [p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' '), (p.pangkat || '') + ' / ' + (p.golongan || ''), p.jabatan, p.foto_file_id ? 'ADA (aktif v' + (v.filter(function (x) { return String(x.status_aktif) === 'AKTIF'; })[0] ? v.filter(function (x) { return String(x.status_aktif) === 'AKTIF'; })[0].versi : '?') + ')' : 'BELUM ADA', v.length];
    }).filter(function (r) { return matchQ(r[0] + ' ' + r[1]); });
  } else if (tipe === 'arsip_pegawai') {
    const p = findObj_('PEGAWAI', payload.pegawaiId);
    if (!p) throw new Error('Pilih pegawai terlebih dahulu.');
    judul = 'Daftar Arsip — ' + p.nama_lengkap + ' (' + p.nip + ')';
    columns = ['Kategori', 'Sub Kategori', 'Nama Dokumen', 'Nomor', 'Tanggal', 'Status', 'Unggah Oleh'];
    rows = readAll_('ARSIP_DOKUMEN').filter(function (d) { return d.pegawai_id === p.id && (!filterTahun || String(d.tahun) === filterTahun) && matchQ(d.nama_dokumen); })
      .map(function (d) { return [d.kategori, d.sub_kategori, d.nama_dokumen, d.nomor_dokumen, d.tanggal_dokumen, d.status, d.pengunggah]; });
  } else if (tipe === 'rekap_kelengkapan') {
    judul = 'Rekap Kelengkapan Arsip per Pegawai';
    columns = ['Nama', 'NIP'].concat(KATEGORI_FILL);
    rows = pegawai.filter(function (p) { return matchQ(p.nama_lengkap + ' ' + p.nip); }).map(function (p) {
      const own = {};
      readAll_('ARSIP_DOKUMEN').forEach(function (d) { if (d.pegawai_id === p.id) own[d.kategori] = (own[d.kategori] || 0) + 1; });
      readAll_('E_KINERJA').forEach(function (d) { if (d.pegawai_id === p.id) own['08_E_KINERJA'] = (own['08_E_KINERJA'] || 0) + 1; });
      readAll_('SKP').forEach(function (d) { if (d.pegawai_id === p.id) own['09_SKP'] = (own['09_SKP'] || 0) + 1; });
      readAll_('PENILAIAN_KINERJA').forEach(function (d) { if (d.pegawai_id === p.id) own['10_PENILAIAN_KINERJA'] = (own['10_PENILAIAN_KINERJA'] || 0) + 1; });
      return [[p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' '), p.nip].concat(KATEGORI_FILL.map(function (k) { return own[k] || 0; }));
    });
  } else if (tipe === 'rekap_ekinerja') {
    judul = 'Rekap e-Kinerja' + (filterTahun ? ' Tahun ' + filterTahun : '');
    columns = ['Nama', 'NIP', 'Tahun', 'SKP', 'Pelaksanaan', 'Evaluasi', 'Total', 'Kelengkapan'];
    const rowsEk = readAll_('E_KINERJA').concat(readAll_('SKP').map(function (r) { return Object.assign({}, r, { kategori: 'SKP' }); }));
    const pegawaiList = pegawai.filter(function (p) { return matchQ(p.nama_lengkap + ' ' + p.nip); });
    const agregat = {};
    rowsEk.filter(function (r) { return (!filterTahun || String(r.tahun) === filterTahun) && matchQ((pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '') + ' ' + r.nip); }).forEach(function (r) {
      const key = r.pegawai_id + '_' + r.tahun;
      if (!agregat[key]) agregat[key] = { nama: pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '-', nip: r.nip, tahun: r.tahun, SKP: 0, PELAKSANAAN: 0, EVALUASI: 0 };
      if (agregat[key][r.kategori] !== undefined) agregat[key][r.kategori]++;
    });
    rows = Object.keys(agregat).map(function (k) {
      const a = agregat[k];
      const total = a.SKP + a.PELAKSANAAN + a.EVALUASI;
      return [a.nama, a.nip, a.tahun, a.SKP, a.PELAKSANAAN, a.EVALUASI, total, kelengkapanEkinerja_((k.split('_')[0]), a.tahun).persen + '%'];
    });
  } else if (tipe === 'rekap_skp') {
    judul = 'Rekap SKP Tahunan' + (filterTahun ? ' Tahun ' + filterTahun : '');
    columns = ['Nama', 'NIP', 'Tahun', 'Periode', 'Jenis Dokumen', 'Nama Dokumen', 'Status'];
    rows = readAll_('SKP').filter(function (r) { return (!filterTahun || String(r.tahun) === filterTahun) && matchQ((pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '') + ' ' + r.nip); })
      .map(function (r) { return [pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '-', r.nip, r.tahun, r.periode, r.jenis_dokumen, r.nama_dokumen, r.status]; });
  } else if (tipe === 'rekap_penilaian') {
    judul = 'Rekap Penilaian Kinerja' + (filterTahun ? ' Tahun ' + filterTahun : '');
    columns = ['Nama', 'NIP', 'Tahun', 'Periode', 'Nilai Capaian', 'Nilai Perilaku', 'Predikat'];
    rows = readAll_('PENILAIAN_KINERJA').filter(function (r) { return (!filterTahun || String(r.tahun) === filterTahun) && matchQ((pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '') + ' ' + r.nip); })
      .map(function (r) { return [pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '-', r.nip, r.tahun, r.periode, r.nilai_capaian, r.nilai_perilaku, r.predikat]; });
  } else if (tipe === 'rekap_kp') {
    judul = 'Rekap Monitoring Kenaikan Pangkat';
    columns = ['Nama', 'NIP', 'Pangkat/Gol', 'TMT Terakhir', 'Perkiraan Berikutnya', 'Jadwal', 'Status Dokumen', 'Status Proses'];
    rows = enrichMonitoring_(readAll_('MONITORING_KP'), 'KP').filter(function (r) { return matchQ(r.pegawai_nama + ' ' + r.nip); })
      .map(function (r) { return [r.pegawai_nama, r.nip, (r.pangkat || '') + ' / ' + (r.golongan || ''), r.tmt_pangkat_terakhir, r.perkiraan_tmt, r.label_jadwal, r.status_dokumen, r.status_proses]; });
  } else if (tipe === 'rekap_kgb') {
    judul = 'Rekap Monitoring Kenaikan Gaji Berkala';
    columns = ['Nama', 'NIP', 'Gaji Pokok', 'TMT KGB Terakhir', 'Perkiraan Berikutnya', 'Jadwal', 'Status Dokumen'];
    rows = enrichMonitoring_(readAll_('MONITORING_KGB'), 'KGB').filter(function (r) { return matchQ(r.pegawai_nama + ' ' + r.nip); })
      .map(function (r) { return [r.pegawai_nama, r.nip, r.gaji_pokok, r.tmt_kgb_terakhir, r.perkiraan_tmt, r.label_jadwal, r.status_dokumen]; });
  } else if (tipe === 'rekap_terverifikasi') {
    judul = 'Rekap Dokumen Terverifikasi';
    columns = ['Nama Pegawai', 'NIP', 'Kategori', 'Nama Dokumen', 'Nomor', 'Tanggal', 'Status'];
    rows = readAll_('ARSIP_DOKUMEN').filter(function (d) { return (d.status === 'TERVERIFIKASI' || d.status === 'DIARSIPKAN') && (!filterTahun || String(d.tahun) === filterTahun) && matchQ((pm[d.pegawai_id] ? pm[d.pegawai_id].nama : '') + ' ' + d.nama_dokumen); })
      .map(function (d) { return [pm[d.pegawai_id] ? pm[d.pegawai_id].nama : '-', d.nip, d.kategori, d.nama_dokumen, d.nomor_dokumen, d.tanggal_dokumen, d.status]; });
  } else if (tipe === 'rekap_belum') {
    judul = 'Rekap Dokumen Belum Lengkap per Pegawai';
    columns = ['Nama', 'NIP', 'Kategori Belum Ada', 'Jumlah Kategori Kosong'];
    rows = pegawai.filter(function (p) { return matchQ(p.nama_lengkap + ' ' + p.nip); }).map(function (p) {
      const own = {};
      dokAll_().forEach(function (d) { if (d.pegawai_id === p.id) own[d.kategori] = true; });
      const kosong = KATEGORI_FILL.filter(function (k) { return !own[k]; });
      return [[p.gelar_depan, p.nama_lengkap, p.gelar_belakang].filter(Boolean).join(' '), p.nip, kosong.join(', ') || '-', kosong.length];
    });
  } else if (tipe === 'riwayat_perubahan') {
    judul = 'Riwayat Perubahan Arsip';
    columns = ['Tanggal', 'Pegawai', 'NIP', 'Tipe', 'Aksi', 'File Lama', 'File Baru', 'Keterangan', 'Oleh'];
    rows = readAll_('RIWAYAT_REVISI').filter(function (r) { return (!filterTahun || String(r.created_at).substring(0, 4) === filterTahun) && matchQ((pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '') + ' ' + r.aksi); })
      .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); })
      .map(function (r) { return [r.created_at, pm[r.pegawai_id] ? pm[r.pegawai_id].nama : '-', r.nip, r.dokumen_tipe, r.aksi, r.versi_lama, r.versi_baru, sess.role !== 'SUPER_ADMIN' ? '' : r.keterangan, sess.role !== 'SUPER_ADMIN' ? 'Petugas' : r.oleh]; });
  } else {
    throw new Error('Jenis laporan tidak dikenal: ' + tipe);
  }
  return OK_({ tipe: tipe, judul: judul, columns: columns, rows: rows, tanggal: todayStr_() });
});

function dokAll_() {
  return readAll_('ARSIP_DOKUMEN').concat(readAll_('E_KINERJA').map(function (r) { return Object.assign({}, r, { kategori: '08_E_KINERJA' }); }))
    .concat(readAll_('SKP').map(function (r) { return Object.assign({}, r, { kategori: '09_SKP' }); }))
    .concat(readAll_('PENILAIAN_KINERJA').map(function (r) { return Object.assign({}, r, { kategori: '10_PENILAIAN_KINERJA' }); }));
}

/* ==================== MANAJEMEN PENGGUNA ==================== */

const listUsers = W_('PENGGUNA', function (payload, sess) {
  return OK_({ rows: readAll_('USERS').filter(function(u) { return sess.role === 'SUPER_ADMIN' || u.role === 'OPERATOR'; }).map(function (u) { return Object.assign({}, u, { password_hash: '', salt: '', permissions_parsed: safeJson_(u.permissions, []) }); }) });
});

const saveUser = W_('PENGGUNA', function (payload, sess) {
  const d = payload.data || {};
  const username = String(d.username || '').trim().toLowerCase();
  if (!username) throw new Error('Username wajib diisi.');
  if (!d.nama_lengkap) throw new Error('Nama lengkap wajib diisi.');
  if (sess.role === 'OPERATOR' && d.role !== 'OPERATOR') throw new Error('Operasi tidak tersedia.');
  if (['SUPER_ADMIN', 'OPERATOR', 'PEGAWAI'].indexOf(d.role) === -1) throw new Error('Role tidak valid.');
  const perms = Array.isArray(d.permissions) ? d.permissions.filter(function (m) { return MODULES.indexOf(m) !== -1; }) : [];
  const users = readAll_('USERS');
  const linkedId = String(d.pegawai_id || '');
  if (d.role === 'PEGAWAI' && linkedId) {
    const person = linkedId && findObj_('PEGAWAI',linkedId);
    if (!person || isPegawaiArchived_(person)) throw new Error('Pilih pegawai yang tidak diarsipkan.');
    if (users.some(function(u){return u.id !== payload.id && u.role === 'PEGAWAI' && u.pegawai_id === linkedId;})) throw new Error('Pegawai sudah memiliki akun.');
  }
  if (payload.id) {
    const u = findObj_('USERS', payload.id);
    if (!u || (sess.role === 'OPERATOR' && u.role !== 'OPERATOR')) throw new Error('Pengguna tidak ditemukan.');
    if (u.role === 'PEGAWAI' && u.pegawai_id && d.role === 'PEGAWAI' && !linkedId) throw new Error('Akun yang sudah terhubung tidak dapat dikosongkan; pilih pegawai yang sesuai.');
    if (users.some(function(x) { return x.id !== u.id && String(x.username).toLowerCase() === username; })) throw new Error('Username tidak tersedia.');
    if (u.id === sess.userId && d.status === 'NONAKTIF') throw new Error('Akun sendiri tidak dapat dinonaktifkan.');
    if (u.role === 'SUPER_ADMIN' && u.status === 'AKTIF' && d.status === 'NONAKTIF' && !users.some(function(x) { return x.id !== u.id && x.role === 'SUPER_ADMIN' && x.status === 'AKTIF'; })) throw new Error('Minimal harus ada satu SUPER ADMIN aktif.');
    if (u.role === 'SUPER_ADMIN' && d.role !== 'SUPER_ADMIN') {
      const superLain = users.filter(function (x) { return x.role === 'SUPER_ADMIN' && x.id !== u.id && String(x.status) === 'AKTIF'; });
      if (!superLain.length) throw new Error('Minimal harus ada satu SUPER ADMIN aktif.');
    }
    const patch = { username: username, email: d.email || '', nama_lengkap: d.nama_lengkap, role: d.role, pegawai_id: d.role === 'PEGAWAI' ? linkedId : '', permissions: JSON.stringify(perms), status: d.status || u.status };
    if (d.password) {
      if (String(d.password).length < 6) throw new Error('Password minimal 6 karakter.');
      const salt = Utilities.getUuid().replace(/-/g, '');
      patch.salt = salt; patch.password_hash = hashPassword_(String(d.password), salt);
    }
    if (patch.password_hash) clearAccountLoginGuard_(u.id);
    updateObj_('USERS', u.id, patch);
    logActivity_(sess, 'EDIT_PENGGUNA', 'PENGGUNA', 'Edit akun ' + username + ' (role ' + d.role + ', modul: ' + (perms.join(', ') || '-') + ')');
    return OK_({ id: u.id });
  }
  if (users.some(function (u) { return String(u.username).toLowerCase() === username; })) throw new Error('Username tidak tersedia.');
  if (!d.password || String(d.password).length < 6) throw new Error('Password minimal 6 karakter.');
  const salt = Utilities.getUuid().replace(/-/g, '');
  const ins = insertObj_('USERS', {
    username: username, email: d.email || '', nama_lengkap: d.nama_lengkap,
    password_hash: hashPassword_(String(d.password), salt), salt: salt,
    role: d.role, pegawai_id: d.role === 'PEGAWAI' ? linkedId : '', permissions: JSON.stringify(perms), status: d.status === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF', avatar_file_id: '', last_login: ''
  }, 'USR');
  logActivity_(sess, 'TAMBAH_PENGGUNA', 'PENGGUNA', 'Tambah akun ' + username + ' (role ' + d.role + ')');
  return OK_({ id: ins.id });
});

const toggleUserStatus = W_('PENGGUNA', function (payload, sess) {
  const u = findObj_('USERS', payload.id);
  if (!u || (sess.role === 'OPERATOR' && u.role !== 'OPERATOR')) throw new Error('Pengguna tidak ditemukan.');
  if (u.id === sess.userId) throw new Error('Tidak dapat menonaktifkan akun sendiri.');
  const baru = String(u.status) === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
  if (u.role === 'SUPER_ADMIN' && baru === 'NONAKTIF') {
    const superLain = readAll_('USERS').filter(function (x) { return x.role === 'SUPER_ADMIN' && x.id !== u.id && String(x.status) === 'AKTIF'; });
    if (!superLain.length) throw new Error('Minimal harus ada satu SUPER ADMIN aktif.');
  }
  updateObj_('USERS', u.id, { status: baru });
  logActivity_(sess, 'UBAH_STATUS_PENGGUNA', 'PENGGUNA', u.username + ' → ' + baru);
  return OK_({ status: baru });
});

const deleteUser = W_('PENGGUNA', function (payload, sess) {
  const u = findObj_('USERS', payload.id);
  if (!u || (sess.role === 'OPERATOR' && u.role !== 'OPERATOR')) throw new Error('Pengguna tidak ditemukan.');
  if (u.id === sess.userId) throw new Error('Tidak dapat menghapus akun sendiri.');
  if (u.role === 'SUPER_ADMIN') {
    const superLain = readAll_('USERS').filter(function (x) { return x.role === 'SUPER_ADMIN' && x.id !== u.id; });
    if (!superLain.length) throw new Error('Minimal harus ada satu SUPER ADMIN.');
  }
  if (String(payload.confirm) !== 'HAPUS') throw new Error('Konfirmasi penghapusan tidak valid.');
  deleteObj_('USERS', u.id);
  logActivity_(sess, 'HAPUS_PENGGUNA', 'PENGGUNA', 'Hapus akun ' + u.username);
  return OK_();
});

const resetUserPassword = W_('PENGGUNA', function (payload, sess) {
  const u = findObj_('USERS', payload.id);
  if (!u || (sess.role === 'OPERATOR' && u.role !== 'OPERATOR')) throw new Error('Pengguna tidak ditemukan.');
  const pw = String(payload.password || '');
  if (pw.length < 6) throw new Error('Password baru minimal 6 karakter.');
  const salt = Utilities.getUuid().replace(/-/g, '');
  clearAccountLoginGuard_(u.id);
  updateObj_('USERS', u.id, { salt: salt, password_hash: hashPassword_(pw, salt) });
  // Nonaktifkan semua sesi aktif akun tersebut
  logActivity_(sess, 'RESET_PASSWORD', 'PENGGUNA', 'Reset password akun ' + u.username);
  return OK_();
});

/* ==================== LOG AKTIVITAS ==================== */

const listLog = W_('LOG', function (payload, sess) {
  let rows = readAll_('LOG_AKTIVITAS');
  const q = String((payload || {}).q || '').toLowerCase();
  if (sess.role !== 'SUPER_ADMIN') rows = rows.map(function(r) { return {created_at:r.created_at, username:'Petugas', aksi:r.aksi, modul:r.modul, detail:''}; });
  if (q) rows = rows.filter(function (r) { return (r.username + ' ' + r.aksi + ' ' + r.modul + ' ' + r.detail).toLowerCase().indexOf(q) !== -1; });
  rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  return OK_({ rows: rows.slice(0, 500) });
});

/* ==================== BACKUP & PEMULIHAN ==================== */

function createBackupInternal_(sess) {
  getSheet_('USERS'); // Validate account column before snapshotting.
  getSheet_('PEGAWAI'); // Ensure the appended columns exist before snapshotting.
  getSheet_('RIWAYAT_PERJANJIAN_PPPK'); // Validate before copying or snapshotting.
  Object.keys(RIWAYAT_SHEET).forEach(function(t) { getSheet_(RIWAYAT_SHEET[t]); });
  const ss = getSpreadsheet_();
  const stamp = Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'yyyyMMdd_HHmmss');
  const folder = getBackupFolder_();
  // 1) Salinan spreadsheet
  const copy = ss.copy('BACKUP_SANTAN_' + stamp);
  DriveApp.getFileById(copy.getId()).moveTo(folder);
  // 2) Snapshot JSON seluruh sheet (untuk pemulihan selektif)
  const dump = { tanggal: nowStr_(), oleh: sess.username, app: APP_CONFIG.APP_NAME, sheets: {} };
  Object.keys(SCHEMAS).forEach(function (name) {
    const sh = ss.getSheetByName(name);
    if (!sh) { dump.sheets[name] = { cols: SCHEMAS[name], rows: [] }; return; }
    const lr = sh.getLastRow();
    dump.sheets[name] = { cols: SCHEMAS[name], rows: lr < 2 ? [] : sh.getRange(2, 1, lr - 1, SCHEMAS[name].length).getValues().map(function (row) { return row.map(normDate_); }) };
  });
  const jsonBlob = Utilities.newBlob(JSON.stringify(dump), 'application/json', 'BACKUP_SANTAN_' + stamp + '.json');
  const jsonFile = folder.createFile(jsonBlob);
  insertObj_('BACKUP_LOG', {
    jenis: 'LENGKAP', nama_file: copy.getName() + ' + ' + jsonFile.getName(),
    file_id: jsonFile.getId() + '|' + copy.getId(), ukuran: jsonFile.getSize(),
    status: 'BERHASIL', oleh: sess.username, catatan: 'Salinan spreadsheet + snapshot JSON'
  }, 'BKU');
  logActivity_(sess, 'BACKUP', 'BACKUP', 'Backup database: ' + copy.getName());
  return OK_({ nama: copy.getName(), json: jsonFile.getName() });
}
const createBackup = W_('!SUPER_ADMIN', function(payload, sess) { return createBackupInternal_(sess); });
function runScheduledBackup_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Backup terjadwal ditunda karena sistem sibuk.');
  try { return createBackupInternal_({userId:'SYSTEM', username:'SYSTEM'}); }
  finally { lock.releaseLock(); }
}

const listBackup = W_('!SUPER_ADMIN', function () {
  return OK_({ rows: readAll_('BACKUP_LOG').sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }) });
});

/** Restore personnel tables only; users, settings and audit logs remain intact. */
const RESTORE_EXCLUDED = ['USERS','PENGATURAN','LOG_AKTIVITAS','BACKUP_LOG','KGB_PENGINGAT'];
function validateRestoreDump_(dump) {
  if (!dump || !dump.sheets) throw new Error('Format backup tidak dikenal.');
  const names = Object.keys(SCHEMAS).filter(function(name) { return RESTORE_EXCLUDED.indexOf(name) === -1; });
  names.forEach(function(name) {
    const part = dump.sheets[name], cols = SCHEMAS[name];
    // A pre-PPPK snapshot has exactly the old PEGAWAI columns. Restoring it
    // intentionally leaves both new dates blank; it cannot recover new data.
    if (name === 'PEGAWAI' && part && Array.isArray(part.cols) && Array.isArray(part.rows) &&
        JSON.stringify(part.cols) === JSON.stringify(cols.slice(0, -2))) {
      if (part.rows.some(function(row) { return !Array.isArray(row) || row.length !== cols.length - 2; })) throw new Error('Baris backup lama tidak valid: PEGAWAI');
      part.cols = cols.slice();
      part.rows = part.rows.map(function(row) { return row.concat(['', '']); });
    }
    if (!part || !Array.isArray(part.cols) || JSON.stringify(part.cols) !== JSON.stringify(cols) || !Array.isArray(part.rows)) throw new Error('Skema backup tidak cocok: ' + name);
    const ids = {};
    part.rows.forEach(function(row) {
      if (!Array.isArray(row) || row.length !== cols.length || row.some(function(v) { return v !== null && typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean'; })) throw new Error('Baris tidak valid: ' + name);
      const id = String(row[cols.indexOf('id')] || '');
      if (!id || Object.prototype.hasOwnProperty.call(ids, id)) throw new Error('ID kosong atau ganda pada ' + name);
      ids[id] = true;
    });
  });
  const people = {};
  dump.sheets.PEGAWAI.rows.forEach(function(row) { people[String(row[SCHEMAS.PEGAWAI.indexOf('id')])] = true; });
  names.forEach(function(name) {
    const col = SCHEMAS[name].indexOf('pegawai_id');
    if (col < 0) return;
    dump.sheets[name].rows.forEach(function(row) { if (row[col] && !Object.prototype.hasOwnProperty.call(people, String(row[col]))) throw new Error('Referensi pegawai tidak ditemukan pada ' + name); });
  });
  // Reject cross-employee file or folder links before changing any live sheet.
  const owners = Object.create(null), folders = Object.create(null), documents = Object.create(null);
  dump.sheets.PEGAWAI.rows.forEach(function(row) {
    const owner = String(row[SCHEMAS.PEGAWAI.indexOf('id')]);
    ['kode_folder','folder_drive_id'].forEach(function(key) {
      const value = row[SCHEMAS.PEGAWAI.indexOf(key)];
      if (!value) return;
      const index = key + ':' + value;
      if (folders[index] && folders[index] !== owner) throw new Error('Folder pegawai digunakan lebih dari satu pegawai.');
      folders[index] = owner;
    });
  });
  ['FOTO_PEGAWAI','ARSIP_DOKUMEN','E_KINERJA','SKP'].forEach(function(name) {
    const cols = SCHEMAS[name];
    dump.sheets[name].rows.forEach(function(row) {
      const owner = String(row[cols.indexOf('pegawai_id')]);
      if (name === 'ARSIP_DOKUMEN') documents[String(row[cols.indexOf('id')])] = owner;
      ['drive_file_id','thumb_file_id'].forEach(function(key) {
        const col = cols.indexOf(key), file = col >= 0 ? String(row[col] || '') : '';
        if (!file) return;
        if (!owner || (owners[file] && owners[file] !== owner)) throw new Error('File berelasi ke lebih dari satu pegawai.');
        owners[file] = owner;
      });
    });
  });
  Object.keys(RIWAYAT_SHEET).forEach(function(t) {
    const name = RIWAYAT_SHEET[t], cols = SCHEMAS[name];
    dump.sheets[name].rows.forEach(function(row) { const id = String(row[cols.indexOf('arsip_id')] || ''), owner = String(row[cols.indexOf('pegawai_id')] || ''); if (id && documents[id] !== owner) throw new Error('Dokumen riwayat tidak sesuai pegawai: ' + name); });
  });
  dump.sheets.RIWAYAT_PERJANJIAN_PPPK.rows.forEach(function(row) {
    const cols = SCHEMAS.RIWAYAT_PERJANJIAN_PPPK, id = String(row[cols.indexOf('dokumen_id')] || ''), owner = String(row[cols.indexOf('pegawai_id')] || '');
    if (id && documents[id] !== owner) throw new Error('Dokumen perjanjian PPPK tidak sesuai pegawai.');
  });
  dump.sheets.RIWAYAT_KGB.rows.forEach(function(row) {
    const cols = SCHEMAS.RIWAYAT_KGB, id = String(row[cols.indexOf('dokumen_id')] || ''), owner = String(row[cols.indexOf('pegawai_id')] || '');
    if (id && documents[id] !== owner) throw new Error('Sumber SK KGB tidak sesuai pegawai.');
  });
  return names;
}
const restoreBackup = W_('!SUPER_ADMIN', function(payload, sess) {
  if (payload.confirm !== 'PULIHKAN') throw new Error('Konfirmasi pemulihan tidak valid.');
  const backup = findObj_('BACKUP_LOG', payload.id);
  if (!backup) throw new Error('Backup tidak ditemukan.');
  const file = DriveApp.getFileById(String(backup.file_id).split('|')[0]);
  const dump = JSON.parse(file.getBlob().getDataAsString());
  const names = validateRestoreDump_(dump);
  getSheet_('PEGAWAI');
  getSheet_('RIWAYAT_PERJANJIAN_PPPK');
  Object.keys(RIWAYAT_SHEET).forEach(function(t) { getSheet_(RIWAYAT_SHEET[t]); });
  const ss = getSpreadsheet_(), before = {};
  names.forEach(function(name) {
    const sh = ss.getSheetByName(name);
    if (!sh) throw new Error('Sheet tidak ditemukan: ' + name);
    const n = sh.getLastRow() - 1;
    before[name] = n > 0 ? sh.getRange(2,1,n,SCHEMAS[name].length).getValues() : [];
  });
  // Persist a separate recoverable snapshot before modifying any sheet.
  createBackupInternal_(sess);
  function writeRows(name, rows) {
    const sh = ss.getSheetByName(name), width = SCHEMAS[name].length, oldCount = sh.getLastRow() - 1;
    if (rows.length > sh.getMaxRows() - 1) sh.insertRowsAfter(sh.getMaxRows(), rows.length - (sh.getMaxRows() - 1));
    if (oldCount > 0) sh.getRange(2,1,oldCount,width).clearContent();
    if (rows.length) sh.getRange(2,1,rows.length,width).setValues(rows.map(function(row) { return row.map(sheetLiteral_); }));
  }
  try { names.forEach(function(name) { writeRows(name, dump.sheets[name].rows); }); }
  catch (e) {
    let rollbackFailed = false;
    names.forEach(function(name) { try { writeRows(name, before[name]); } catch (_) { rollbackFailed = true; } });
    throw new Error('Pemulihan gagal' + (rollbackFailed ? '; rollback tidak lengkap, gunakan backup pra-pemulihan.' : '; data sebelumnya dikembalikan.') + ' ' + e.message);
  }
  logActivity_(sess, 'RESTORE_BACKUP', 'BACKUP', 'Pemulihan tabel kepegawaian dari ' + backup.nama_file);
  return OK_({ sheets:names.length });
});

/* ==================== PENGATURAN & MASTER DATA ==================== */

const getSettings = W_('!SUPER_ADMIN', function () {
  const s = getSettingsObj_();
  const defaults = { APP_NAME: APP_CONFIG.APP_NAME, SESSION_HOURS: 6, MAX_FOTO_MB: 5, MAX_DOKUMEN_MB: 10, MAX_PREVIEW_MB: 10, KP_TAHUN_PERIODE: 4, KGB_TAHUN_PERIODE: 2, ALARM_BULAN_KP: '6,3,2,1', ALARM_BULAN_KGB: '6,3,2,1' };
  Object.keys(defaults).forEach(function (k) { if (s[k] === undefined || s[k] === '') s[k] = defaults[k]; });
  s.APP_NAME = displayAppName_(s.APP_NAME);
  s.KATEGORI_DOKUMEN_JSON = s.KATEGORI_DOKUMEN || JSON.stringify(DEFAULT_KATEGORI);
  s.CHECKLIST_KP_JSON = s.CHECKLIST_KP || JSON.stringify(DEFAULT_CHECKLIST_KP);
  s.CHECKLIST_KGB_JSON = s.CHECKLIST_KGB || JSON.stringify(DEFAULT_CHECKLIST_KGB);
  delete s.PEPPER; delete s.SPREADSHEET_ID; delete s.ROOT_FOLDER_ID;
  return OK_({ settings: s, modules: MODULES, status_dokumen: STATUS_DOKUMEN, app: appInfo_() });
});

const saveSettings = W_('!SUPER_ADMIN', function (payload, sess) {
  const data = payload.settings || {};
  const allowed = ['APP_NAME','SESSION_HOURS','MAX_FOTO_MB','MAX_DOKUMEN_MB','MAX_PREVIEW_MB','KP_TAHUN_PERIODE','KGB_TAHUN_PERIODE','ALARM_BULAN_KP','ALARM_BULAN_KGB','KATEGORI_DOKUMEN','CHECKLIST_KP','CHECKLIST_KGB'];
  Object.keys(data).forEach(function(k) { if (allowed.indexOf(k) >= 0) saveSetting_(k, String(data[k])); });
  invalidateSettingsCache_();
  logActivity_(sess, 'SIMPAN_PENGATURAN', 'PENGATURAN', 'Memperbarui pengaturan aplikasi: ' + Object.keys(data).join(', '));
  return OK_();
});

const listMaster = W_(null, function (payload) {
  const tipe = payload.tipe === 'UNIT_KERJA' ? 'UNIT_KERJA' : 'JABATAN';
  return OK_({ rows: readAll_(tipe).sort(function (a, b) { return String(a.nama_jabatan || a.nama_unit).localeCompare(String(b.nama_jabatan || b.nama_unit)); }) });
});

const saveMaster = W_('PENGATURAN', function (payload, sess) {
  const tipe = payload.tipe === 'UNIT_KERJA' ? 'UNIT_KERJA' : 'JABATAN';
  const d = payload.data || {};
  if (!d.nama_jabatan && !d.nama_unit) throw new Error('Nama wajib diisi.');
  const namaKey = tipe === 'UNIT_KERJA' ? 'nama_unit' : 'nama_jabatan';
  const clean = {};
  clean[namaKey] = d[namaKey];
  clean.status = d.status || 'AKTIF';
  if (tipe === 'JABATAN') clean.kelas_jabatan = d.kelas_jabatan || '';
  if (payload.id) { updateObj_(tipe, payload.id, clean); logActivity_(sess, 'EDIT_MASTER', tipe, 'Edit ' + clean[namaKey]); }
  else { insertObj_(tipe, clean, tipe === 'UNIT_KERJA' ? 'UNI' : 'JBT'); logActivity_(sess, 'TAMBAH_MASTER', tipe, 'Tambah ' + clean[namaKey]); }
  return OK_();
});

const deleteMaster = W_('PENGATURAN', function (payload, sess) {
  const tipe = payload.tipe === 'UNIT_KERJA' ? 'UNIT_KERJA' : 'JABATAN';
  deleteObj_(tipe, payload.id);
  logActivity_(sess, 'HAPUS_MASTER', tipe, 'Hapus master data');
  return OK_();
});

// Return only a published Apps Script address; never return /dev or arbitrary URLs.
// Google supplies this value and it may differ from another deployment's URL.
function getWebAppUrl_(payload) {
  const url = String(ScriptApp.getService().getUrl() || '');
  const valid = /^https:\/\/script\.google\.com\/(?:macros\/s\/|a\/macros\/[A-Za-z0-9.-]+\/s\/)[A-Za-z0-9_-]+\/exec$/.test(url);
  return OK_({url: valid ? url : ''});
}

/** Explicit RPC allowlist; private helpers cannot be invoked by browser clients. */
// These handlers validate their own session. Avoid the dispatcher's duplicate
// USERS sheet read, while retaining authorization inside each handler.
[checkSession_, logout_, changePassword_, previewFile_, downloadFile_, listKategori_].forEach(function(fn) { fn.checksSession = true; });

function api(request) {
  request = request || {};
  const methods = { login: login_, checkSession: checkSession_, getWebAppUrl: getWebAppUrl_, logout: logout_, changePassword: changePassword_, requestPasswordReset: requestPasswordReset_, listKategori: listKategori_, saveKategori: saveKategori, previewFile: previewFile_, downloadFile: downloadFile_, listPegawai: listPegawai, completeEmployeeProfile: completeEmployeeProfile, listPegawaiOptions: listPegawaiOptions, getPegawaiDetail: getPegawaiDetail, savePegawai: savePegawai, setPegawaiStatus: setPegawaiStatus, archivePegawai: archivePegawai, restorePegawai: restorePegawai, listFoto: listFoto, uploadFoto: uploadFoto, setFotoAktif: setFotoAktif, deleteFoto: deleteFoto, listDokumen: listDokumen, uploadDokumen: uploadDokumen, updateDokumenMeta: updateDokumenMeta, replaceDokumen: replaceDokumen, deleteDokumen: deleteDokumen, listEkinerja: listEkinerja, uploadEkinerja: uploadEkinerja, listSkp: listSkp, uploadSkp: uploadSkp, editKinerjaDokumen: editKinerjaDokumen, deleteEkinerja: deleteEkinerja, deleteSkp: deleteSkp, savePerjanjianPppk: savePerjanjianPppk, saveRiwayat: saveRiwayat, listRiwayat: listRiwayat, deleteRiwayat: deleteRiwayat, savePenilaian: savePenilaian, deletePenilaian: deletePenilaian, listVerifikasi: listVerifikasi, verifyDokumen: verifyDokumen, approveDokumen: approveDokumen, listPersetujuan: listPersetujuan, listMonitoringKP: listMonitoringKP, listMonitoringKGB: listMonitoringKGB, saveMonitoringKP: saveMonitoringKP, saveMonitoringKGB: saveMonitoringKGB, setKgbCompletion: setKgbCompletion, listNotifikasi: listNotifikasi, tandaiNotifikasi: tandaiNotifikasi, tandaiSemuaNotifikasi: tandaiSemuaNotifikasi, getDashboard: getDashboard, jalankanAlarm: jalankanAlarm, getLaporan: getLaporan, listUsers: listUsers, saveUser: saveUser, toggleUserStatus: toggleUserStatus, resetUserPassword: resetUserPassword, listLog: listLog, createBackup: createBackup, listBackup: listBackup, restoreBackup: restoreBackup };
  if (!Object.prototype.hasOwnProperty.call(methods, request.action)) return {ok:false,error:"Operasi tidak tersedia."};
  apiRequestActive_ = true; apiSpreadsheetCache_ = null; apiPegawaiSchemaChecked_ = false; apiAction_ = request.action;
  try { if (!methods[request.action].checksSession && ['login','requestPasswordReset'].indexOf(request.action) === -1) requireSession_(request.payload || {}); return methods[request.action](request.payload || {}); }
  catch(e) { return {ok:false,error:String(e.message || e)}; }
  finally { apiRequestActive_ = false; apiSpreadsheetCache_ = null; apiPegawaiSchemaChecked_ = false; apiAction_ = ''; }
}

function sheetLiteral_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
