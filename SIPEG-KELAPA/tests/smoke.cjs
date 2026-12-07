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
database.USERS[0].status='AKTIF'; database.USERS[0].permissions='["LAPORAN"]';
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
console.log('Smoke tests passed.');
