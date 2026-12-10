// Exercise archival APIs against in-memory Sheets and Drive stubs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data={USERS:[{id:'u1',status:'AKTIF',password_hash:'hash',role:'OPERATOR',permissions:'[]'}],PEGAWAI:[{id:'p1',nama_lengkap:'Contoh',nip:'123',status_pegawai:'NONAKTIF',kode_folder:'001',folder_drive_id:'folder'}],ARSIP_DOKUMEN:[{id:'d1',pegawai_id:'p1',drive_file_id:'file',nama_dokumen:'SK'}],RIWAYAT_KGB:[{id:'r1',pegawai_id:'p1',dokumen_id:'d1'}]};
const session=JSON.stringify({userId:'u1',password_hash:'hash',role:'OPERATOR'});let trashed=0;
const ctx=vm.createContext({CacheService:{getScriptCache:()=>({get:()=>session})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},DriveApp:{getFolderById:()=>({setTrashed:()=>trashed++}),getFileById:()=>({setTrashed:()=>trashed++})}});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.readAll_=sheet=>(data[sheet]||[]).map(r=>({...r}));ctx.findObj_=(sheet,id)=>ctx.readAll_(sheet).find(r=>r.id===id)||null;
ctx.updateObj_=(sheet,id,patch)=>Object.assign(data[sheet].find(r=>r.id===id),patch);ctx.deleteObj_=(sheet,id)=>{data[sheet]=data[sheet].filter(r=>r.id!==id)};ctx.logActivity_=()=>{};
const api=(action,payload={})=>ctx.api({action,payload:{token:'t',...payload}});
assert.equal(api('archivePegawai',{id:'p1'}).ok,false);assert.equal(data.PEGAWAI[0].status_pegawai,'NONAKTIF');
assert.equal(api('archivePegawai',{id:'p1',confirm:'ARSIPKAN'}).ok,true);assert.equal(data.PEGAWAI[0].status_pegawai,'DIARSIPKAN|NONAKTIF');
assert.equal(trashed,0);assert.equal(data.ARSIP_DOKUMEN.length,1);assert.equal(data.RIWAYAT_KGB.length,1);
assert.equal(api('archivePegawai',{id:'p1',confirm:'ARSIPKAN'}).ok,false);assert.equal(api('setPegawaiStatus',{id:'p1',status:'AKTIF'}).ok,false);
assert.equal(api('listPegawai',{ringkas:true}).data.rows.length,0);assert.equal(api('listPegawai',{ringkas:true,termasuk_arsip:true}).data.rows.length,1);assert.equal(api('listPegawaiOptions').data.rows.length,0);
assert.equal(api('getPegawaiDetail',{pegawaiId:'p1'}).data.pegawai.dokumen.length,1);
assert.equal(api('deleteDokumen',{id:'d1',confirm:'HAPUS'}).ok,false,'linked KGB source remains protected');assert.equal(trashed,0);
assert.equal(api('restorePegawai',{id:'p1',confirm:'PULIHKAN'}).ok,true);assert.equal(data.PEGAWAI[0].status_pegawai,'NONAKTIF');assert.equal(api('listPegawaiOptions').data.rows.length,1);assert.equal(api('restorePegawai',{id:'p1',confirm:'PULIHKAN'}).ok,false);
data.RIWAYAT_KGB=[];assert.equal(api('deleteDokumen',{id:'d1'}).ok,false);assert.equal(api('deleteDokumen',{id:'d1',confirm:'HAPUS'}).ok,true);assert.equal(trashed,1);assert.equal(data.ARSIP_DOKUMEN.length,0);
for(const [sheet,action] of [['E_KINERJA','deleteEkinerja'],['SKP','deleteSkp']]) {
 data[sheet]=[{id:'item',pegawai_id:'p1',drive_file_id:'file',nama_dokumen:'Dokumen'}];
 assert.equal(api(action,{id:'item'}).ok,false);assert.equal(data[sheet].length,1);
 ctx.DriveApp.getFileById=()=>({setTrashed:()=>{throw Error('Drive gagal')}});
 assert.equal(api(action,{id:'item',confirm:'HAPUS'}).ok,false);assert.equal(data[sheet].length,1,'failed Drive operation retains record');
 ctx.DriveApp.getFileById=()=>({setTrashed:()=>trashed++});
 assert.equal(api(action,{id:'item',confirm:'HAPUS'}).ok,true);assert.equal(data[sheet].length,0);
}
console.log('Employee archive and document delete checks passed (stubbed services).');
