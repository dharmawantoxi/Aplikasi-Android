// Security regression tests with in-memory Apps Script services, not a live deployment.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const cache=new Map(),props=new Map();let held=false,lockHook=null,sequence=0,sideEffects=[];
const data={
 USERS:[{id:'u1',username:'employee',nama_lengkap:'Satu',role:'PEGAWAI',pegawai_id:'p1',status:'AKTIF',password_hash:'hash:secret',salt:'x',permissions:'[]'},{id:'admin',username:'admin',nama_lengkap:'Admin',role:'SUPER_ADMIN',status:'AKTIF',password_hash:'hash:secret',salt:'x',permissions:'[]'},{id:'operator',username:'operator',role:'OPERATOR',status:'AKTIF',password_hash:'hash:secret',salt:'x',permissions:'[]'}],
 PEGAWAI:[{id:'p1',nip:'111111111111111111',nama_lengkap:'Satu',jenis_kepegawaian:'PNS',status_pegawai:'AKTIF',kode_folder:'001',folder_drive_id:'folder1'}, {id:'p2',nip:'222222222222222222',nama_lengkap:'Dua',jenis_kepegawaian:'PPPK Penuh Waktu',status_pegawai:'AKTIF',kode_folder:'002',folder_drive_id:'folder2'}]
};
for(const sheet of ['FOTO_PEGAWAI','ARSIP_DOKUMEN','E_KINERJA','SKP','PENILAIAN_KINERJA','RIWAYAT_PANGKAT','RIWAYAT_KGB','RIWAYAT_JABATAN','RIWAYAT_PENDIDIKAN','RIWAYAT_DIKLAT','RIWAYAT_PERJANJIAN_PPPK','MONITORING_KP','MONITORING_KGB']) data[sheet]=[{id:sheet+'1',pegawai_id:'p1',nip:'1',drive_file_id:sheet+'-file1',tahun:'2026',nomor:'A',tanggal_mulai:'2026-01-01',tanggal_akhir:'2026-12-31'}, {id:sheet+'2',pegawai_id:'p2',nip:'2',drive_file_id:sheet+'-file2',tahun:'2026',nomor:'B',tanggal_mulai:'2026-01-01',tanggal_akhir:'2026-12-31'}];
const store={getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)};
const context=vm.createContext({
 PropertiesService:{getScriptProperties:()=>store},CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 LockService:{getScriptLock:()=>({tryLock(){assert(!held);held=true;if(lockHook){const hook=lockHook;lockHook=null;hook()}return true},releaseLock(){assert(held);held=false}})},
 Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,v)=>[...crypto.createHash('sha256').update(v).digest()],base64Encode:()=>'',getUuid:()=>`uuid${++sequence}`},
 DriveApp:{getFileById:id=>({getSize:()=>1,getName:()=>id,getMimeType:()=> 'image/jpeg',getBlob:()=>({getBytes:()=>[],getName:()=>id,getContentType:()=> 'image/jpeg'}),setTrashed:()=>sideEffects.push('trash:'+id),moveTo:()=>sideEffects.push('move:'+id)})}
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),context);
context.readAll_=name=>(data[name]||[]).map(r=>({...r}));
context.findObj_=(name,id)=>(data[name]||[]).find(r=>r.id===id)?{...(data[name]||[]).find(r=>r.id===id)}:null;
context.updateObj_=(name,id,patch)=>{assert(held);const row=(data[name]||[]).find(r=>r.id===id);assert(row,name+':'+id);Object.assign(row,patch);sideEffects.push('update:'+name+':'+id);return {...row}};
context.insertObj_=(name,obj,prefix)=>{assert(held);const row={...obj,id:obj.id||prefix+'-'+(++sequence)};(data[name]||= []).push(row);sideEffects.push('insert:'+name);return {...row}};
context.deleteObj_=(name,id)=>{assert(held);data[name]=data[name].filter(r=>r.id!==id);sideEffects.push('delete:'+name+':'+id)};
context.logActivity_=()=>{};context.hashPassword_=p=>'hash:'+p;context.getSettingsObj_=()=>({});context.appInfo_=()=>({});context.nowStr_=()=> '2026-01-01';context.todayStr_=()=> '2026-01-01';context.ensurePegawaiFolders_=()=>({});context.syncMonitoringForPegawai_=()=>{};context.sinkronSetelahRiwayat_=()=>{};
const api=(action,payload={},token='employee')=>context.api({action,payload:{...payload,token}});
for(const [token,id] of [['employee','u1'],['admin','admin'],['operator','operator']]) cache.set('SESS_'+token,JSON.stringify({token,userId:id,username:token,password_hash:'hash:secret',role:'SUPER_ADMIN'}));
// Determine the cache key through the application's helper, not an assumed prefix.
for(const token of ['employee','admin','operator']) {const entry=cache.get('SESS_'+token);cache.set(context.sessKey_(token),entry)}
const signedIn=context.api({action:'login',payload:{username:'employee',password:'secret'}});assert.equal(signedIn.ok,true,signedIn.error);assert.equal(signedIn.data.user.pegawai_id,'p1');
let session=context.requireSession_({token:'employee'});assert.equal(session.role,'PEGAWAI');assert.equal(session.pegawai_id,'p1');
assert.equal(api('getPegawaiDetail',{pegawaiId:'p2'}).ok,true,'can read a colleague profile');
assert.equal(api('listDokumen').ok,true,'can read document list');
let preview=api('previewFile',{fileId:'ARSIP_DOKUMEN-file2'});assert.equal(preview.ok,true,preview.error);
const otherSnapshot=()=>JSON.stringify(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.filter(r=>r.id==='p2'||r.pegawai_id==='p2')])));
data.RIWAYAT_DIKLAT.push({id:'RHI-'+'a'.repeat(32),pegawai_id:'p2',nip:'2',nama_diklat:'Lama'});
const before=otherSnapshot();
const reject=[
 ['saveRiwayat',{tipe:'DIKLAT',requestId:'a'.repeat(32),data:{pegawai_id:'p1',nama_diklat:'Diserang'}}],
 ['savePegawai',{id:'p2',data:{nama_lengkap:'changed'}}],['savePegawai',{id:'',data:{nama_lengkap:'new'}}],
 ...['uploadFoto','uploadDokumen','uploadEkinerja','uploadSkp'].map(action=>[action,{pegawaiId:'p2',file:{data:'x'},original:{data:'x'}}]),
 ...[['setFotoAktif','FOTO_PEGAWAI'],['deleteFoto','FOTO_PEGAWAI'],['updateDokumenMeta','ARSIP_DOKUMEN'],['replaceDokumen','ARSIP_DOKUMEN'],['deleteDokumen','ARSIP_DOKUMEN'],['deleteEkinerja','E_KINERJA'],['deleteSkp','SKP'],['deletePenilaian','PENILAIAN_KINERJA'],['saveMonitoringKP','MONITORING_KP'],['saveMonitoringKGB','MONITORING_KGB'],['setKgbCompletion','MONITORING_KGB']].map(([a,s])=>[a,{id:s+'2',confirm:'HAPUS'}]),
 ['editKinerjaDokumen',{tipe:'E_KINERJA',id:'E_KINERJA2'}],['editKinerjaDokumen',{tipe:'SKP',id:'SKP2'}],
 ...['PANGKAT','KGB','JABATAN','PENDIDIKAN','DIKLAT'].flatMap(t=>[['deleteRiwayat',{tipe:t,id:'RIWAYAT_'+t+'2',confirm:'HAPUS'}],['saveRiwayat',{tipe:t,id:'RIWAYAT_'+t+'2',data:{pegawai_id:'p1'}}],['saveRiwayat',{tipe:t,data:{pegawai_id:'p2'}}]]),
 ['saveRiwayat',{tipe:'DIKLAT',id:'RIWAYAT_DIKLAT1',data:{pegawai_id:'p1',drive_file_id:'ARSIP_DOKUMEN-file2'}}],
 ['savePenilaian',{id:'PENILAIAN_KINERJA1',data:{pegawai_id:'p1',tahun:'2026',dokumen_file_id:'ARSIP_DOKUMEN-file2'}}],
 ['savePenilaian',{id:'PENILAIAN_KINERJA2',data:{pegawai_id:'p1',tahun:'2026'}}],['savePerjanjianPppk',{id:'RIWAYAT_PERJANJIAN_PPPK2',data:{pegawai_id:'p1'}}],
 ['saveRiwayat',{tipe:'PENDIDIKAN',data:{pegawai_id:'p1',arsip_id:'ARSIP_DOKUMEN2'}}],
 ['savePerjanjianPppk',{data:{pegawai_id:'p1',dokumen_id:'ARSIP_DOKUMEN2'}}],
 ...['setPegawaiStatus','archivePegawai','restorePegawai','saveKategori','verifyDokumen','approveDokumen','jalankanAlarm','tandaiNotifikasi','tandaiSemuaNotifikasi','saveUser','toggleUserStatus','resetUserPassword','listUsers','createBackup','listBackup','restoreBackup'].map(a=>[a,{id:'p2',confirm:'HAPUS',data:{role:'SUPER_ADMIN'}}])
];
sideEffects=[];for(const [action,payload] of reject){const result=api(action,payload);assert.equal(result.ok,false,`${action} must reject cross-person/admin action`)}
assert.equal(otherSnapshot(),before,'hostile actions cannot mutate colleague records');assert.deepEqual(sideEffects,[],'hostile actions have no side effects');
assert.equal(api('savePenilaian',{id:'PENILAIAN_KINERJA1',data:{pegawai_id:'p1',tahun:'2027',predikat:'Baik'}}).ok,true,'employee can edit own evaluation');
assert.equal(data.PENILAIAN_KINERJA[0].tahun,'2027');
assert.equal(api('saveRiwayat',{tipe:'PENDIDIKAN',id:'RIWAYAT_PENDIDIKAN1',data:{pegawai_id:'p1',institusi:'Kampus',arsip_id:'ARSIP_DOKUMEN1'}}).ok,true,'own history may reference own archive');
assert.equal(data.RIWAYAT_PENDIDIKAN[0].institusi,'Kampus');
const biodata=api('savePegawai',{id:'p1',data:{nama_lengkap:'Nama Baru',status_pegawai:'NONAKTIF'}});assert.equal(biodata.ok,true,biodata.error);
assert.equal(data.PEGAWAI[0].nama_lengkap,'Nama Baru');assert.equal(data.PEGAWAI[0].status_pegawai,'AKTIF','employee cannot change account status through biodata');
context.kategoriFolder_=()=>({});context.saveBase64ToFolder_=()=>({getName:()=> 'doc.pdf',getId:()=> 'newfile',getSize:()=>1,getMimeType:()=> 'application/pdf'});
let uploaded=api('uploadDokumen',{pegawaiId:'p1',kategori:'01_IDENTITAS',nama_dokumen:'KTP',file:{nama:'doc.pdf',mime:'application/pdf',data:'YQ=='}});assert.equal(uploaded.ok,true,uploaded.error);assert.equal(uploaded.data.dokumen.pegawai_id,'p1');
assert.equal(api('deleteDokumen',{id:uploaded.data.dokumen.id,confirm:'HAPUS'}).ok,true,'employee can delete own unlinked document');
data.PEGAWAI[0].jenis_kepegawaian='PPPK Penuh Waktu';
let contract=api('savePerjanjianPppk',{data:{pegawai_id:'p1',nomor:'N',tanggal_mulai:'2026-01-01',tanggal_akhir:'2026-12-31',dokumen_id:'ARSIP_DOKUMEN1'}});assert.equal(contract.ok,true,contract.error);data.PEGAWAI[0].jenis_kepegawaian='PNS';
// Shared legacy Drive IDs must not allow destructive side effects across records.
data.ARSIP_DOKUMEN[0].drive_file_id=data.ARSIP_DOKUMEN[1].drive_file_id;
sideEffects=[];assert.equal(api('deleteDokumen',{id:'ARSIP_DOKUMEN1',confirm:'HAPUS'}).ok,false);assert.deepEqual(sideEffects,[]);
data.ARSIP_DOKUMEN[0].drive_file_id='ARSIP_DOKUMEN-file1';
data.PEGAWAI[1].folder_drive_id='folder1';assert.equal(api('savePegawai',{id:'p1',data:{nama_lengkap:'X'}}).ok,false,'shared folder blocks modification');data.PEGAWAI[1].folder_drive_id='folder2';
// Every protected operation revalidates current account and binding, under lock.
data.USERS[0].pegawai_id='p2';assert.equal(context.requireSession_({token:'employee'}).pegawai_id,'p2');assert.equal(api('deletePenilaian',{id:'PENILAIAN_KINERJA1',confirm:'HAPUS'}).ok,false);
data.USERS[0].status='NONAKTIF';assert.equal(api('listPegawai').ok,false);data.USERS[0].status='AKTIF';data.USERS[0].pegawai_id='missing';assert.equal(api('listPegawai').ok,false);data.USERS[0].pegawai_id='p1';
lockHook=()=>{data.USERS[0].role='PEGAWAI';data.USERS[0].pegawai_id='p1'};data.USERS[0].role='OPERATOR';assert.equal(api('deletePenilaian',{id:'PENILAIAN_KINERJA2',confirm:'HAPUS'}).ok,false,'role downgrade before lock is honored');
// Direct invocation of a handler does not inherit a client-supplied action.
assert.equal(vm.runInContext("deletePenilaian({token:'employee',id:'PENILAIAN_KINERJA2',confirm:'HAPUS'},'listPegawai').ok",context),false);
assert.equal(api('listUsers',{},'operator').ok,false,'operator cannot administer accounts');
assert.equal(api('saveUser',{data:{username:'new',nama_lengkap:'N',role:'PEGAWAI',pegawai_id:'p1',password:'abcdef'}},'admin').ok,false,'duplicate association rejected');
const created=api('saveUser',{data:{username:'new',nama_lengkap:'N',role:'PEGAWAI',pegawai_id:'p2',password:'abcdef'}},'admin');assert.equal(created.ok,true,created.error);assert.equal(data.USERS.find(u=>u.username==='new').pegawai_id,'p2');
console.log('Employee account ownership and authorization checks passed (mock services).');
