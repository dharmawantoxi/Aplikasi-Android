/**
 * =====================================================================
 * SANTAN KELAPA — setup.gs
 * Instalasi otomatis: database Google Sheets, folder Google Drive,
 * akun super admin awal, konfigurasi aplikasi, dan data dummy pengujian.
 *
 * CARA PAKAI:
 *   1. Buka Apps Script editor → jalankan fungsi  runSetup_()
 *   2. Setujui izin (Drive + Spreadsheet + Trigger)
 *   3. Lihat hasil di sheet PENGATURAN dan folder arsip di Drive
 *   4. Tambahkan hanya data sintetis untuk pengujian
 *   5. Deploy → New deployment → Web app → Execute as: Me
 *      Access: hanya pengguna tertentu (disarankan domain)
 * =====================================================================
 */

// Keep the initial account policy aligned with password changes and resets.
function validateInitialPassword_(answer, okButton) {
  if (answer.getSelectedButton() !== okButton || answer.getResponseText().length < 6) {
    throw new Error('Setup dihentikan: password minimal 6 karakter diperlukan.');
  }
  return answer.getResponseText();
}

function runSetup_() {
  const out = [];
  function log(msg) { out.push(msg); Logger.log(msg); }

  // ---------- 1. Buat semua sheet + header ----------
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Jalankan setup dari Apps Script yang terikat ke spreadsheet.');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  // Refuse conflicting custom data before adding the new PPPK columns.
  getSheet_('PEGAWAI');
  const existingUsers = ss.getSheetByName('USERS');
  if (existingUsers && existingUsers.getLastRow() > 0) getSheet_('USERS'); // Refuse a conflicting account-link column before writing headers.
  Object.keys(SCHEMAS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const header = SCHEMAS[name];
    if (sh.getMaxColumns() < header.length) sh.insertColumnsAfter(sh.getMaxColumns(), header.length - sh.getMaxColumns());
    if (sh.getLastRow() > 0) {
      const old = sh.getRange(1, 1, 1, header.length).getValues()[0];
      let blankSeen = false;
      old.forEach(function(col, i) {
        if (col === '') blankSeen = true;
        else if (blankSeen || col !== header[i]) throw new Error('Header tidak sesuai pada ' + name + '. Periksa sebelum melanjutkan.');
      });
    }
    sh.getRange(1, 1, sh.getMaxRows(), header.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, header.length).setValues([header]);
    sh.getRange(1, 1, 1, header.length).setFontWeight('bold').setBackground('#16294d').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setHiddenGridlines(false);
    log('Sheet siap: ' + name);
  });

  // ---------- 2. Folder utama Google Drive ----------
  const root = getRootFolder_();
  log('Folder utama Drive: ' + root.getName() + ' (' + root.getId() + ')');
  const pf = childFolder_(root, '00_PENGATURAN');
  childFolder_(pf, 'AVATAR');
  childFolder_(root, '00_BACKUP_DATABASE');

  // ---------- 3. Konfigurasi aplikasi ----------
  const defaults = {
    APP_NAME: APP_CONFIG.APP_NAME,
    SESSION_HOURS: 6, MAX_FOTO_MB: 5, MAX_DOKUMEN_MB: 10, MAX_PREVIEW_MB: 10,
    KP_TAHUN_PERIODE: 4, KGB_TAHUN_PERIODE: 2,
    ALARM_BULAN_KP: '6,3,2,1', ALARM_BULAN_KGB: '6,3,2,1',
    KATEGORI_DOKUMEN: JSON.stringify(DEFAULT_KATEGORI),
    CHECKLIST_KP: JSON.stringify(DEFAULT_CHECKLIST_KP),
    CHECKLIST_KGB: JSON.stringify(DEFAULT_CHECKLIST_KGB),
    TGL_SETUP: nowStr_()
  };
  const existingSettings = getSettingsObj_();
  Object.keys(defaults).forEach(function (k) { if (!existingSettings[k]) saveSetting_(k, defaults[k]); });
  if (!getSettingsObj_().PEPPER) saveSetting_('PEPPER', Utilities.getUuid().replace(/-/g, ''));
  invalidateSettingsCache_();
  log('Konfigurasi tersimpan di sheet PENGATURAN.');

  // ---------- 4. Master data awal ----------
  if (readAll_('JABATAN').length === 0) {
    ['Kepala Kelurahan', 'Sekretaris Kelurahan', 'Kasi Pemerintahan', 'Kasi Kesejahteraan', 'Kasi Pelayanan', 'Staf Administrasi', 'Operator Kepegawaian'].forEach(function (n) {
      insertObj_('JABATAN', { nama_jabatan: n, kelas_jabatan: '', status: 'AKTIF' }, 'JBT');
    });
    log('Master JABATAN awal dibuat.');
  }
  if (readAll_('UNIT_KERJA').length === 0) {
    ['Kelurahan Kelapa'].forEach(function (n) {
      insertObj_('UNIT_KERJA', { nama_unit: n, status: 'AKTIF' }, 'UNI');
    });
    log('Master UNIT_KERJA awal dibuat.');
  }

  // ---------- 5. Akun super admin awal ----------
  if (readAll_('USERS').length === 0) {
    const answer = SpreadsheetApp.getUi().prompt('Password awal superadmin', 'Masukkan password unik minimal 6 karakter. Jangan gunakan data produksi sebelum audit keamanan.', SpreadsheetApp.getUi().ButtonSet.OK_CANCEL);
    const password = validateInitialPassword_(answer, SpreadsheetApp.getUi().Button.OK);
    const salt = Utilities.getUuid().replace(/-/g, '');
    insertObj_('USERS', {
      username: 'superadmin', email: '', nama_lengkap: 'Super Admin SANTAN',
      password_hash: hashPassword_(password, salt), salt: salt, role: 'SUPER_ADMIN',
      permissions: JSON.stringify(MODULES), status: 'AKTIF', avatar_file_id: '', last_login: ''
    }, 'USR');
    log('Akun superadmin dibuat.');
  }

  // ---------- 6. Trigger alarm harian (Time-driven, pukul 06.00 WIB) ----------
  hapusTriggerAlarm_();
  ScriptApp.newTrigger('runAlarmCheck_').timeBased().everyDays(1).atHour(6).inTimezone(APP_CONFIG.TZ).create();
  log('Trigger alarm harian aktif (setiap hari 06.00 ' + APP_CONFIG.TZ + ').');
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === 'runScheduledBackup_') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('runScheduledBackup_').timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).inTimezone(APP_CONFIG.TZ).create();
  log('Trigger backup database mingguan dibuat.');

  log('=== SETUP SELESAI ===');
  SpreadsheetApp.getActive().toast('Setup SANTAN KELAPA selesai. ' + out.length + ' langkah dijalankan.', 'SANTAN KELAPA', 10);
  return out.join('\n');
}

function hapusTriggerAlarm_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runAlarmCheck_') ScriptApp.deleteTrigger(t);
  });
}

/** Buat folder standar untuk seluruh pegawai yang belum memilikinya. */
function buatFolderSemuaPegawai_() {
  let n = 0;
  readAll_('PEGAWAI').forEach(function (p) {
    const pf = ensurePegawaiFolders_(p);
    if (p.folder_drive_id !== pf.getId()) updateObj_('PEGAWAI', p.id, { folder_drive_id: pf.getId() });
    n++;
  });
  SpreadsheetApp.getActive().toast('Folder standar dibuat/diperiksa untuk ' + n + ' pegawai.', 'SANTAN KELAPA', 10);
  return 'Selesai: ' + n + ' pegawai.';
}

/** Tambahkan hanya data fiktif, secara eksplisit dan idempotent berdasarkan NIP contoh. */
function seedDummyData_() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.alert('Data contoh', 'Tambahkan lima pegawai FIKTIF untuk pengujian? Jangan gunakan spreadsheet produksi.', ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;
  const data = [
    { nip: '999999990000000001', nama_lengkap: 'CONTOH Pegawai Satu', jenis_kepegawaian: 'PNS' },
    { nip: '999999990000000002', nama_lengkap: 'CONTOH Pegawai Dua', jenis_kepegawaian: 'PNS' },
    { nip: '999999990000000003', nama_lengkap: 'CONTOH Pegawai Tiga', jenis_kepegawaian: 'PPPK Penuh Waktu' },
    { nip: '999999990000000004', nama_lengkap: 'CONTOH Pegawai Empat', jenis_kepegawaian: 'PPPK Paruh Waktu' },
    { nip: '999999990000000005', nama_lengkap: 'CONTOH Pegawai Lima', jenis_kepegawaian: 'PPPK Paruh Waktu' }
  ];
  let count = 0;
  data.forEach(function(d) {
    if (readAll_('PEGAWAI').some(function(p) { return p.nip === d.nip; })) return;
    const row = insertObj_('PEGAWAI', Object.assign({}, d, { status_pegawai: 'AKTIF', unit_kerja: 'Kelurahan Kelapa', kode_folder: nextKodeFolder_() }), 'PGW');
    const folder = ensurePegawaiFolders_(row);
    updateObj_('PEGAWAI', row.id, { folder_drive_id: folder.getId() });
    syncMonitoringForPegawai_(row.id);
    count++;
  });
  ui.alert(count + ' pegawai FIKTIF ditambahkan untuk pengujian.');
}


// Activation is opt-in and must be performed by the Google account that will
// own the daily trigger and send messages. Does not run installation again.
function aktifkanEmailKgb_() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Aktifkan email KGB?', 'Pengingat akan dikirim dari akun Google ini kepada pegawai AKTIF yang memiliki email dan jadwal KGB. Periksa data dan gunakan data uji terlebih dahulu. Lanjutkan?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Sistem sibuk. Coba lagi.');
  try {
    kgbReminderSheet_(true); // Refuse any conflicting existing sheet before enabling.
    MailApp.getRemainingDailyQuota(); // Requires explicit send-mail authorization.
    const triggers = ScriptApp.getProjectTriggers().filter(function(t) { return t.getHandlerFunction() === 'runKgbEmailCheck_'; });
    if (!triggers.length) ScriptApp.newTrigger('runKgbEmailCheck_').timeBased().everyDays(1).atHour(7).inTimezone(APP_CONFIG.TZ).create();
    PropertiesService.getScriptProperties().setProperty('KGB_EMAIL_ENABLED', 'true');
  } finally { lock.releaseLock(); }
  ui.alert('Pengingat email KGB diaktifkan. Pemeriksaan berjalan harian; jamnya dapat bergeser.');
}
function nonaktifkanEmailKgb_() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Nonaktifkan email KGB?', 'Tidak ada email pengingat baru yang akan dikirim sampai diaktifkan lagi.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Sistem sibuk. Coba lagi.');
  try { PropertiesService.getScriptProperties().setProperty('KGB_EMAIL_ENABLED', 'false'); }
  finally { lock.releaseLock(); }
  ui.alert('Pengingat email KGB dinonaktifkan.');
}

/** Jalankan menu instalasi dari spreadsheet terikat, bukan dari web app. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('SANTAN KELAPA').addItem('Instalasi awal', 'runSetup_').addItem('Tambahkan data contoh', 'seedDummyData_').addItem('Aktifkan email KGB', 'aktifkanEmailKgb_').addItem('Nonaktifkan email KGB', 'nonaktifkanEmailKgb_').addToUi();
}
