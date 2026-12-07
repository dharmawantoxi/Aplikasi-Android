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
data.USERS[0].permissions='[]';
assert.equal(ctx.api({action:'listPegawaiOptions',payload:{token:'t'}}).ok,false,'permissions checked on each request');
ctx.ensurePegawaiFolders_({folder_drive_id:'existing',kode_folder:'001',nama_lengkap:'Contoh'});
assert.equal(subfolderLookups,0,'existing folder does not recheck all standard children');
assert.equal(rootCalls,0,'existing folder does not resolve root');
ctx.ensurePegawaiFolders_({kode_folder:'001',nama_lengkap:'Contoh'});
assert.equal(rootCalls,1);
assert.equal(subfolderLookups,15,'new or recovered employee folder gets all standard folders');
assert.equal(created,15);
console.log('Backend performance regression checks passed (stubbed services).');
