// Structural performance regressions against in-memory stubs, not a speed benchmark.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const data = {USERS:[{id:'u1',status:'AKTIF',password_hash:'hash',role:'OPERATOR',permissions:'["PEGAWAI"]'}], PEGAWAI:[{id:'p1',nama_lengkap:'Contoh',nip:'123',kode_folder:'001',nik:'secret'}]};
let userReads=0, subfolderLookups=0, created=0, rootCalls=0;
const session=JSON.stringify({userId:'u1',password_hash:'hash',role:'OPERATOR',permissions:['PEGAWAI']});
const ctx=vm.createContext({
  CacheService:{getScriptCache:()=>({get:()=>session})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
  DriveApp:{getFolderById:()=>existing},
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.readAll_=name=>{if(name==='USERS')userReads++;return (data[name]||[]).map(o=>({...o}))};
ctx.getRootFolder_=()=>{rootCalls++;return root};
const existing={getName:()=> '001_CONTOH',getFoldersByName:()=>{subfolderLookups++;return {hasNext:()=>false}},createFolder:()=>{created++;return {}}};
const root={getFoldersByName:()=>({hasNext:()=>true,next:()=>existing})};
let result=ctx.api({action:'listPegawaiOptions',payload:{token:'t'}});
assert.equal(result.ok,true);
assert.equal(userReads,1,'wrapped RPC checks current session only once');
assert.equal(result.data.rows[0].nama_lengkap,'Contoh');
assert.equal('nik' in result.data.rows[0],false,'selector returns only minimal employee fields');
const reads=[];
const originalRead=ctx.readAll_;
ctx.readAll_=name=>{reads.push(name);return originalRead(name)};
result=ctx.api({action:'getPegawaiDetail',payload:{token:'t',pegawaiId:'p1'}});
assert.equal(result.ok,true,result.error);
for(const name of ['FOTO_PEGAWAI','ARSIP_DOKUMEN','E_KINERJA','SKP','RIWAYAT_PANGKAT','RIWAYAT_KGB','MONITORING_KP','MONITORING_KGB','RIWAYAT_REVISI','VERIFIKASI_DOKUMEN']) assert(!reads.includes(name),`unauthorized ${name} sheet not read`);
assert.deepEqual(Array.from(result.data.pegawai.dokumen),[]);
reads.length=0;
result=ctx.api({action:'listPegawai',payload:{token:'t',ringkas:true}});
assert.equal(result.ok,true,result.error);
assert(!reads.includes('FOTO_PEGAWAI')&&!reads.includes('ARSIP_DOKUMEN'),'light list does not read unused counts');
assert.equal(result.data.rows[0].nik,'secret','editable fields remain available');
assert(!('total_foto' in result.data.rows[0]),'unknown counts are not reported as zero');
reads.length=0;
result=ctx.api({action:'listPegawai',payload:{token:'t'}});
assert.equal(result.ok,true,result.error);
assert(!reads.includes('FOTO_PEGAWAI')&&!reads.includes('ARSIP_DOKUMEN'),'restricted operator cannot read unrelated counts');
data.USERS[0].permissions='["PEGAWAI","FOTO","ARSIP"]';reads.length=0;
result=ctx.api({action:'listPegawai',payload:{token:'t'}});
assert.equal(result.ok,true,result.error);
assert(reads.includes('FOTO_PEGAWAI')&&reads.includes('ARSIP_DOKUMEN'),'authorized full list retains counts');
let before=userReads;
ctx.getSettingsObj_=()=>({});
result=ctx.api({action:'listKategori',payload:{token:'t'}});
assert.equal(result.ok,true,result.error);assert.equal(userReads-before,1,'category request validates session exactly once');
before=userReads;
data.FOTO_PEGAWAI=[{pegawai_id:'p1',thumb_file_id:'photo1'}];
data.USERS[0].permissions='["PEGAWAI","FOTO"]';
ctx.DriveApp.getFileById=()=>({getSize:()=>1,getBlob:()=>({getName:()=> 'photo',getContentType:()=> 'image/jpeg',getBytes:()=>[1]})});
ctx.Utilities={base64Encode:()=> 'AA=='};
result=ctx.api({action:'previewFile',payload:{token:'t',fileId:'photo1'}});
assert.equal(result.ok,true,result.error);assert.equal(userReads-before,1,'preview validates session exactly once');
data.USERS[0].permissions='["PEGAWAI"]';
assert.equal(ctx.api({action:'previewFile',payload:{token:'t',fileId:'photo1'}}).ok,false,'preview enforces current permissions');
ctx.readAll_=originalRead;
data.USERS[0].permissions='[]';
assert.equal(ctx.api({action:'listPegawaiOptions',payload:{token:'t'}}).ok,false,'permissions checked on each request');
ctx.ensurePegawaiFolders_({folder_drive_id:'existing',kode_folder:'001',nama_lengkap:'Contoh'});
assert.equal(subfolderLookups,0,'existing folder does not recheck all standard children');
assert.equal(rootCalls,0,'existing folder does not resolve root');
ctx.ensurePegawaiFolders_({kode_folder:'001',nama_lengkap:'Contoh'});
assert.equal(rootCalls,1);
assert.equal(subfolderLookups,15,'new or recovered employee folder gets all standard folders');
assert.equal(created,15);
// A handle is shared only within one request, with fresh project settings next time.
let opens=0, currentId='sheet1';
const cacheCtx=vm.createContext({
 PropertiesService:{getScriptProperties:()=>({getProperty:()=>currentId})},
 SpreadsheetApp:{openById:id=>{opens++;return {id}}},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
 Utilities:{formatDate:()=> '2026-01-01'}
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),cacheCtx);
cacheCtx.requireSession_=()=>({role:'SUPER_ADMIN',permissions:[]});
cacheCtx.readAll_=()=>{cacheCtx.getSpreadsheet_();return []};
let dash=cacheCtx.api({action:'getDashboard',payload:{token:'t'}});
assert.equal(dash.ok,true,dash.error);assert.equal(opens,1,'one spreadsheet open per request');
currentId='sheet2';dash=cacheCtx.api({action:'getDashboard',payload:{token:'t'}});
assert.equal(dash.ok,true,dash.error);assert.equal(opens,2,'next request reopens the configured spreadsheet');
assert.equal(cacheCtx.getSpreadsheet_().id,'sheet2','cache does not leak outside an API request');
// Migration preflight is still run in each request, once even if PEGAWAI is opened repeatedly.
let schemaChecks=0;
cacheCtx.getSpreadsheet_=()=>({getSheetByName:()=>({})});
cacheCtx.ensurePegawaiTmtColumns_=()=>{schemaChecks++};
vm.runInContext('apiRequestActive_=true; apiPegawaiSchemaChecked_=false',cacheCtx);
cacheCtx.getSheet_('PEGAWAI');cacheCtx.getSheet_('PEGAWAI');
assert.equal(schemaChecks,1);
vm.runInContext('apiRequestActive_=false; apiPegawaiSchemaChecked_=false',cacheCtx);
cacheCtx.getSheet_('PEGAWAI');assert.equal(schemaChecks,2,'outside API preflight still runs');
console.log('Backend performance regression checks passed (stubbed services).');
