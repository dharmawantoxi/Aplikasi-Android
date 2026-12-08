// Local smoke tests with in-memory GAS stubs; not a substitute for a deployment test.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const cache = new Map(), files = new Map();
const database = {
 USERS:[{id:'u1', username:'operator', status:'AKTIF',role:'OPERATOR',permissions:'["ARSIP"]',password_hash:'h'}],
 ARSIP_DOKUMEN:[{id:'d1',pegawai_id:'p1',drive_file_id:'file1',nama_dokumen:'KTP'}],
 FOTO_PEGAWAI:[],E_KINERJA:[],SKP:[],PEGAWAI:[{id:'p1',nip:'123',nama_lengkap:'A'}],
};
const ctx=vm.createContext({console,
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
 DriveApp:{getFileById:id=>{if(!files.has(id))throw Error('file missing');return files.get(id)}},
 Utilities:{getUuid:()=>crypto.randomUUID(),formatDate:()=> '2026-01-01 00:00:00',base64Encode:x=>Buffer.from(x).toString('base64')},
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.readAll_=name=>database[name]||[];
ctx.findObj_=(name,id)=>(database[name]||[]).find(r=>r.id===id)||null;
ctx.getSettingsObj_=()=>({});
cache.set('SESS_t',JSON.stringify({userId:'u1',username:'operator',password_hash:'h',role:'OPERATOR',permissions:['ARSIP'],status:'AKTIF'}));
files.set('file1',{getSize:()=>4,getBlob:()=>({getName:()=> 'doc.pdf',getContentType:()=> 'application/pdf',getBytes:()=>[37,80,68,70]})});
const call=(action,payload={})=>ctx.api({action,payload});
assert.equal(call('readAll',{token:'t'}).ok,false,'internal helper must not be exposed');
assert.equal(call('listDokumen').ok,false,'authentication required');
assert.equal(call('listDokumen',{token:'t'}).data.rows.length,1,'permitted module');
assert.equal(call('listPegawai',{token:'t'}).ok,false,'unpermitted module');
assert.equal(call('getPegawaiDetail',{token:'t',pegawaiId:'p1'}).ok,false,'full profile restricted');
assert.equal(call('previewFile',{token:'t',fileId:'file1'}).ok,true,'permitted archive file');
assert.equal(call('previewFile',{token:'t',fileId:'unknown'}).ok,false,'arbitrary Drive file denied');
database.USERS[0].permissions='[]';
assert.equal(call('listDokumen',{token:'t'}).ok,false,'permission change applies to existing session');
assert.equal(call('previewFile',{token:'t',fileId:'file1'}).ok,false,'file permission change applies');
database.USERS[0].status='NONAKTIF';
assert.equal(call('listDokumen',{token:'t'}).ok,false,'disabled account session rejected');
// Reports must never count another employee's performance documents.
database.USERS[0].status='AKTIF'; database.USERS[0].permissions='["LAPORAN","ARSIP","E_KINERJA","SKP"]';
database.PEGAWAI.push({id:'p2',nip:'456',nama_lengkap:'B'});
database.E_KINERJA.push({pegawai_id:'p2',nip:'456',tahun:'2026',kategori:'PELAKSANAAN',sub_kategori:'Bukti'});
database.SKP.push({pegawai_id:'p2',nip:'456',tahun:'2026',jenis_dokumen:'SKP Tahunan'});
const report=call('getLaporan',{token:'t',tipe:'rekap_kelengkapan'});
assert.equal(report.ok,true,report.error);
const idx=report.data.columns.indexOf('08_E_KINERJA');
assert.equal(report.data.rows[0][idx],0,'employee A must not inherit employee B documents');
assert.equal(report.data.rows[1][idx],1,'employee B count');
assert.equal(call('getLaporan',{token:'t',tipe:'rekap_belum'}).ok,true,'missing-category report');
const filtered=call('getLaporan',{token:'t',tipe:'rekap_ekinerja',q:'A'});
assert.equal(filtered.data.rows.length,0,'performance report applies employee search');

// Biodata reports do not grant photo or archive access via PEGAWAI alone.
database.USERS[0].permissions='["LAPORAN","PEGAWAI"]';
database.PEGAWAI[0].foto_file_id='photo-private'; database.PEGAWAI[0].foto_thumb_id='thumb-private';
let bio=call('getLaporan',{token:'t',tipe:'biodata_pegawai',pegawaiId:'p1'});
assert.equal(bio.ok,true,bio.error);assert.equal(bio.data.dokumen.length,0);
assert(!('foto_file_id' in bio.data.pegawai));assert(!('foto_thumb_id' in bio.data.pegawai));
database.USERS[0].permissions='["LAPORAN","PEGAWAI","ARSIP","FOTO"]';
bio=call('getLaporan',{token:'t',tipe:'biodata_pegawai',pegawaiId:'p1'});
assert.equal(bio.ok,true,bio.error);assert.equal(bio.data.dokumen.length,1);assert.equal(bio.data.pegawai.foto_file_id,'photo-private');

// Fine-grained profile visibility and immutable ownership of history records.
database.USERS[0].permissions='["PEGAWAI"]';
database.FOTO_PEGAWAI.push({id:'f1',pegawai_id:'p1',drive_file_id:'photo1'});
database.RIWAYAT_KGB=[{id:'k1',pegawai_id:'p1',nip:'123',gaji_pokok:'3000000'}];
database.PENILAIAN_KINERJA=[]; database.RIWAYAT_REVISI=[]; database.VERIFIKASI_DOKUMEN=[];
database.MONITORING_KP=[]; database.MONITORING_KGB=[];
let profile=call('getPegawaiDetail',{token:'t',pegawaiId:'p1'});
assert.equal(profile.ok,true,profile.error);
assert.equal(profile.data.pegawai.riwayat_kgb.length,0,'salary history must be hidden without KGB permission');
assert.equal(profile.data.pegawai.foto_list.length,0,'photos must be hidden without FOTO permission');
assert.equal(profile.data.pegawai.dokumen.length,0,'archives must be hidden without ARSIP permission');
assert.equal(call('listRiwayat',{token:'t',pegawaiId:'p1',tipe:'KGB'}).ok,false,'KGB history requires monitoring permission');
ctx.updateObj_=(name,id,patch)=>Object.assign(database[name].find(r=>r.id===id),patch);
ctx.insertObj_=(name,obj,prefix)=>{database[name] ||= [];const row={...obj,id:prefix+'-new'};database[name].push(row);return row};
ctx.syncMonitoringForPegawai_=()=>{};ctx.sinkronSetelahRiwayat_=()=>{};ctx.logActivity_=()=>{};
database.USERS[0].permissions='["PEGAWAI","MONITORING_KGB","E_KINERJA"]';
assert.equal(call('saveRiwayat',{token:'t',tipe:'KGB',id:'k1',data:{pegawai_id:'p2',nip:'forged',gaji_pokok:'9'}}).ok,false,'history cannot be reassigned to another employee');
assert.equal(database.RIWAYAT_KGB[0].pegawai_id,'p1');
const good=call('saveRiwayat',{token:'t',tipe:'KGB',data:{id:'injected',pegawai_id:'p2',nip:'forged',gaji_pokok:'42'}});
assert.equal(good.ok,true,good.error);
assert.equal(good.data.row.pegawai_id,'p2');
assert.equal(good.data.row.nip,'456');
assert.notEqual(good.data.row.id,'injected');
database.PENILAIAN_KINERJA.push({id:'n1',pegawai_id:'p1',nip:'123',tahun:'2026'});
assert.equal(call('savePenilaian',{token:'t',id:'n1',data:{pegawai_id:'p2',tahun:'2026'}}).ok,false,'performance review cannot be reassigned');
const created=call('savePenilaian',{token:'t',data:{pegawai_id:'p2',nip:'forged',tahun:'2026'}});
assert.equal(created.ok,true,created.error);
assert.equal(created.data.id,'PNK-new');
assert.equal(database.PENILAIAN_KINERJA.at(-1).nip,'456');
// Checklist labels are controlled by the stored record, not the request.
database.USERS[0].permissions='["MONITORING_KGB"]';
database.MONITORING_KGB.push({id:'m1',pegawai_id:'p1',checklist:JSON.stringify([{nama:'SK',done:false}])});
assert.equal(call('saveMonitoringKGB',{token:'t',id:'m1',checklist:[{nama:'fake',done:true}]}).ok,false);
assert.equal(call('saveMonitoringKGB',{token:'t',id:'m1',checklist:[{nama:'SK',done:true}]}).ok,true);
assert.equal(database.MONITORING_KGB[0].status_dokumen,'LENGKAP');

// Category deletion may not orphan another employee's archive.
database.USERS[0].role='SUPER_ADMIN';
database.ARSIP_DOKUMEN[0].kategori='01_IDENTITAS';
ctx.saveSetting_=(key,value)=>{ctx.savedSetting={key,value}};
const otherCategory=[{kode:'02_SK_PENGANGKATAN',label:'SK',sub:[]}];
assert.equal(call('saveKategori',{token:'t',kategori:otherCategory}).ok,false,'cannot delete category in use');
const categories=[{kode:'01_IDENTITAS',label:'Identitas',sub:['KTP']},{kode:'15_BARU',label:'Baru',sub:[]}];
assert.equal(call('saveKategori',{token:'t',kategori:categories}).ok,true);
assert.equal(ctx.savedSetting.key,'KATEGORI_DOKUMEN');
assert.equal(call('saveKategori',{token:'t',kategori:[{kode:'../x',label:'x',sub:[]}]}).ok,false,'category folder path must be safe');
// Metadata edits cannot manufacture a verified status.
database.ARSIP_DOKUMEN[0].status='TERVERIFIKASI';
assert.equal(call('updateDokumenMeta',{token:'t',id:'d1',nama_dokumen:'KTP baru',status:'TERVERIFIKASI'}).ok,true);
assert.equal(database.ARSIP_DOKUMEN[0].status,'MENUNGGU');
assert.equal(database.RIWAYAT_REVISI.at(-1).pegawai_id,'p1');

// An explicitly opted-in KGB document creates one history entry for its owner.
database.USERS[0].role='OPERATOR'; database.USERS[0].permissions='["VERIFIKASI","MONITORING_KGB"]';
database.ARSIP_DOKUMEN.push({id:'d-kgb',pegawai_id:'p2',nip:'456',kategori:'04_KENAIKAN_GAJI_BERKALA',sinkron_kgb:'YA',nomor_dokumen:'SK-1',tanggal_dokumen:'2026-01-01',tmt_kgb:'2026-01-01',gaji_pokok:'3200000',status:'MENUNGGU',nama_dokumen:'SK KGB',drive_file_id:'kgb-file'});
let verified=call('verifyDokumen',{token:'t',tipe:'ARSIP',id:'d-kgb',hasil:'TERVERIFIKASI'});
assert.equal(verified.ok,true,verified.error);
assert.equal(database.RIWAYAT_KGB.filter(x=>x.dokumen_id==='d-kgb').length,1);
assert.equal(database.RIWAYAT_KGB.find(x=>x.dokumen_id==='d-kgb').pegawai_id,'p2');
assert.equal(call('verifyDokumen',{token:'t',tipe:'ARSIP',id:'d-kgb',hasil:'TERVERIFIKASI'}).ok,true);
assert.equal(database.RIWAYAT_KGB.filter(x=>x.dokumen_id==='d-kgb').length,1,'re-verification is idempotent');
assert.equal(call('deleteRiwayat',{token:'t',tipe:'KGB',id:'RKG-new',confirm:'HAPUS'}).ok,false,'source-linked history protected');
// Approval requires a separate authorized user, and is invalidated by later verification.
database.USERS.push({id:'u2',username:'pejabat',role:'OPERATOR',status:'AKTIF',permissions:'["PERSETUJUAN"]',password_hash:'h2'});
cache.set('SESS_t2',JSON.stringify({userId:'u2',username:'pejabat',password_hash:'h2',role:'OPERATOR',permissions:['PERSETUJUAN'],status:'AKTIF'}));
database.USERS[0].permissions='["VERIFIKASI","MONITORING_KGB","PERSETUJUAN"]';
assert.equal(call('approveDokumen',{token:'t',id:'d-kgb',tipe:'ARSIP',hasil:'DISETUJUI',catatan:'OK'}).ok,false,'reviewer cannot approve own verification');
assert.equal(call('approveDokumen',{token:'t2',id:'d-kgb',tipe:'ARSIP',hasil:'DISETUJUI',catatan:'Diperiksa pejabat'}).ok,true);
assert.equal(call('listPersetujuan',{token:'t2'}).data.rows.find(r=>r.id==='d-kgb').status,'PERSETUJUAN_DISETUJUI');
assert.equal(call('verifyDokumen',{token:'t',tipe:'ARSIP',id:'d-kgb',hasil:'TERVERIFIKASI'}).ok,true);
// Real IDs are unique; the simplified in-memory stub must mimic that invariant.
const v=database.VERIFIKASI_DOKUMEN; v[v.length-1].id='VRF-later';
assert.equal(call('listPersetujuan',{token:'t2'}).data.rows.find(r=>r.id==='d-kgb').status,'MENUNGGU_PERSETUJUAN');
// Validate every table and employee relationship before a restore starts.
const schemas=vm.runInContext('SCHEMAS',ctx), excluded=['USERS','PENGATURAN','LOG_AKTIVITAS','BACKUP_LOG'];
const dump={sheets:{}};for(const [name,cols] of Object.entries(schemas)){if(!excluded.includes(name))dump.sheets[name]={cols:[...cols],rows:[]}}
const row=Array(schemas.PEGAWAI.length).fill('');row[schemas.PEGAWAI.indexOf('id')]='p1';dump.sheets.PEGAWAI.rows.push(row);
assert(ctx.validateRestoreDump_(dump).includes('PEGAWAI'));
// Old snapshots must restore with empty PPPK dates rather than shifting columns.
const oldDump=JSON.parse(JSON.stringify(dump));
oldDump.sheets.PEGAWAI.cols=oldDump.sheets.PEGAWAI.cols.slice(0,-2);
oldDump.sheets.PEGAWAI.rows=oldDump.sheets.PEGAWAI.rows.map(r=>r.slice(0,-2));
assert(ctx.validateRestoreDump_(oldDump).includes('PEGAWAI'));
const beforeKgbEmail=JSON.parse(JSON.stringify(oldDump));delete beforeKgbEmail.sheets.KGB_PENGINGAT;
assert(ctx.validateRestoreDump_(beforeKgbEmail).includes('PEGAWAI'),'old snapshots restore without the new email log');
assert(!ctx.validateRestoreDump_(dump).includes('KGB_PENGINGAT'),'email history and completion are never overwritten by restore');
assert.deepEqual(oldDump.sheets.PEGAWAI.rows[0].slice(-2),['','']);
const malformed=JSON.parse(JSON.stringify(oldDump));malformed.sheets.PEGAWAI.cols.pop();
assert.throws(()=>ctx.validateRestoreDump_(malformed),/Skema backup/);

const badRow=Array(schemas.RIWAYAT_KGB.length).fill('');badRow[schemas.RIWAYAT_KGB.indexOf('id')]='k1';badRow[schemas.RIWAYAT_KGB.indexOf('pegawai_id')]='other';dump.sheets.RIWAYAT_KGB.rows.push(badRow);
assert.throws(()=>ctx.validateRestoreDump_(dump),/Referensi pegawai/);
dump.sheets.RIWAYAT_KGB.rows=[];
const person2=Array(schemas.PEGAWAI.length).fill('');person2[schemas.PEGAWAI.indexOf('id')]='p2';dump.sheets.PEGAWAI.rows.push(person2);
const doc1=Array(schemas.ARSIP_DOKUMEN.length).fill('');doc1[schemas.ARSIP_DOKUMEN.indexOf('id')]='d1';doc1[schemas.ARSIP_DOKUMEN.indexOf('pegawai_id')]='p1';doc1[schemas.ARSIP_DOKUMEN.indexOf('drive_file_id')]='shared-file';
const doc2=doc1.slice();doc2[schemas.ARSIP_DOKUMEN.indexOf('id')]='d2';doc2[schemas.ARSIP_DOKUMEN.indexOf('pegawai_id')]='p2';dump.sheets.ARSIP_DOKUMEN.rows.push(doc1,doc2);
assert.throws(()=>ctx.validateRestoreDump_(dump),/lebih dari satu pegawai/);
assert.equal(ctx.validIsoDate_('2024-02-29'),true);assert.equal(ctx.validIsoDate_('2023-02-29'),false);

// Dashboard does not grant access to data modules just because it is visible.
database.USERS[0].permissions='["DASHBOARD"]';
let dashboard=call('getDashboard',{token:'t'});
assert.equal(dashboard.ok,true,dashboard.error);
assert.equal(Object.prototype.hasOwnProperty.call(dashboard.data.stats,'total_pegawai'),false);
assert.equal(dashboard.data.belum_verifikasi.length,0);
assert.equal(dashboard.data.aktivitas.length,0);
assert.equal(dashboard.data.alarm.length,0);
// New employment types are explicit; legacy records are never reclassified silently.
for (const jenis of ['PNS','PPPK Penuh Waktu','PPPK Paruh Waktu']) {
  assert.doesNotThrow(()=>ctx.validatePegawai_({nama_lengkap:'Contoh',jenis_kepegawaian:jenis},''));
}
assert.throws(()=>ctx.validatePegawai_({nama_lengkap:'Contoh',jenis_kepegawaian:'PPPK'},''),/Pilih jenis/);
database.PEGAWAI=[{id:'a',nama_lengkap:'A',jenis_kepegawaian:'PNS'},{id:'b',nama_lengkap:'B',jenis_kepegawaian:'PPPK Penuh Waktu'},{id:'c',nama_lengkap:'C',jenis_kepegawaian:'PPPK Paruh Waktu'},{id:'d',nama_lengkap:'D',jenis_kepegawaian:'PPPK'},{id:'e',nama_lengkap:'E',jenis_kepegawaian:'NON_ASN'}];
assert.doesNotThrow(()=>ctx.validatePegawai_({nama_lengkap:'D',jenis_kepegawaian:'PPPK'},'d'));
assert.throws(()=>ctx.validatePegawai_({nama_lengkap:'A',jenis_kepegawaian:'PPPK'},'a'),/Pilih jenis/);
database.USERS[0].role='SUPER_ADMIN';
dashboard=call('getDashboard',{token:'t'});assert.equal(dashboard.ok,true,dashboard.error);
assert.equal(dashboard.data.stats.pns,1);assert.equal(dashboard.data.stats.pppk_penuh,1);assert.equal(dashboard.data.stats.pppk_paruh,1);assert.equal(dashboard.data.stats.jenis_lama,2);
assert.deepEqual(Array.from(dashboard.data.chart.komposisi.data),[1,1,1,2]);
console.log('Smoke tests passed.');
