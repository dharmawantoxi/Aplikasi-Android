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
 SpreadsheetApp:{flush:()=>{}},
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
 ...['setPegawaiStatus','archivePegawai','restorePegawai','saveKategori','verifyDokumen','approveDokumen','tandaiNotifikasi','saveUser','toggleUserStatus','resetUserPassword','listUsers','createBackup','listBackup','restoreBackup'].map(a=>[a,{id:'p2',confirm:'HAPUS',data:{role:'SUPER_ADMIN'}}])
];
sideEffects=[];for(const [action,payload] of reject){const result=api(action,payload);assert.equal(result.ok,false,`${action} must reject cross-person/admin action`)}
assert.equal(otherSnapshot(),before,'hostile actions cannot mutate colleague records');assert.deepEqual(sideEffects,[],'hostile actions have no side effects');
assert.equal(api('savePenilaian',{id:'PENILAIAN_KINERJA1',data:{pegawai_id:'p1',tahun:'2027',predikat:'Baik'}}).ok,true,'employee can edit own evaluation');
assert.equal(data.PENILAIAN_KINERJA[0].tahun,'2027');
assert.equal(api('saveRiwayat',{tipe:'PENDIDIKAN',id:'RIWAYAT_PENDIDIKAN1',data:{pegawai_id:'p1',institusi:'Kampus',arsip_id:'ARSIP_DOKUMEN1'}}).ok,true,'own history may reference own archive');
assert.equal(data.RIWAYAT_PENDIDIKAN[0].institusi,'Kampus');
const biodata=api('savePegawai',{id:'p1',data:{nama_lengkap:'Nama Baru',status_pegawai:'NONAKTIF'}});assert.equal(biodata.ok,true,biodata.error);
assert.equal(data.PEGAWAI[0].nama_lengkap,'Nama Baru');assert.equal(data.PEGAWAI[0].status_pegawai,'NONAKTIF','employee may change own status');
assert.equal(api('savePegawai',{id:'p1',data:{status_pegawai:'DIARSIPKAN|AKTIF'}}).ok,false,'archive requires explicit confirmation');
assert.equal(api('setPegawaiStatus',{id:'p1',status:'AKTIF'}).ok,true);
context.kategoriFolder_=()=>({});context.saveBase64ToFolder_=()=>({getName:()=> 'doc.pdf',getId:()=> 'newfile',getSize:()=>1,getMimeType:()=> 'application/pdf'});
let uploaded=api('uploadDokumen',{pegawaiId:'p1',kategori:'01_IDENTITAS',nama_dokumen:'KTP',file:{nama:'doc.pdf',mime:'application/pdf',data:'YQ=='}});assert.equal(uploaded.ok,true,uploaded.error);assert.equal(uploaded.data.dokumen.pegawai_id,'p1');
assert.equal(api('deleteDokumen',{id:uploaded.data.dokumen.id,confirm:'HAPUS'}).ok,true,'employee can delete own unlinked document');
data.PEGAWAI[0].jenis_kepegawaian='PPPK Penuh Waktu';
let contract=api('savePerjanjianPppk',{data:{pegawai_id:'p1',nomor:'N',tanggal_mulai:'2026-01-01',tanggal_akhir:'2026-12-31',dokumen_id:'ARSIP_DOKUMEN1'}});assert.equal(contract.ok,true,contract.error);data.PEGAWAI[0].jenis_kepegawaian='PNS';
// Notifications and manual alarm operations are scoped to the employee.
data.NOTIFIKASI=[{id:'n1',pegawai_id:'p1',status:'BARU',target_role:'OPERATOR'},{id:'n2',pegawai_id:'p2',status:'BARU',target_role:'OPERATOR'},{id:'n3',pegawai_id:'',status:'BARU',target_role:'OPERATOR'}];
assert.equal(api('listNotifikasi').ok,true);assert.equal(api('tandaiNotifikasi',{id:'n2'}).ok,false);assert.equal(api('tandaiNotifikasi',{id:'n3'}).ok,false);
assert.equal(api('setPegawaiStatus',{id:'p2',status:'NONAKTIF'}).ok,false);assert.equal(api('archivePegawai',{id:'p2',confirm:'ARSIPKAN'}).ok,false);
assert.equal(api('tandaiNotifikasi',{id:'n1'}).ok,true);data.NOTIFIKASI[0].status='BARU';
assert.equal(api('tandaiSemuaNotifikasi').ok,true);assert.equal(data.NOTIFIKASI[0].status,'DIBACA');assert.equal(data.NOTIFIKASI[1].status,'BARU');assert.equal(data.NOTIFIKASI[2].status,'BARU');
const actualAlarm=context.runAlarmCheckInternal_,alarms=[];let settingsWrites=[];
context.namaPegawaiMap_=()=>({p1:{nama:'Satu'},p2:{nama:'Dua'}});context.getSettingsObj_=()=>({});context.buatAlarm_=(type,p)=>{alarms.push(p.pegawai_id);return true};context.fmtDateObj_=()=> '2025-12-01';context.monthsBetween_=()=>null;context.saveSetting_=(k,v)=>settingsWrites.push(k);
assert.equal(api('jalankanAlarm').ok,true);assert(alarms.length>0);assert(alarms.every(id=>id==='p1'),'manual alarm must never generate another employee notification');assert(!settingsWrites.includes('LAST_ALARM_RUN'),'personal check must not change global last run');
alarms.length=0;settingsWrites=[];assert.equal(api('jalankanAlarm',{},'operator').ok,true);assert(alarms.includes('p2'),'operator still checks all employees');assert(settingsWrites.includes('LAST_ALARM_RUN'));
context.runAlarmCheckInternal_=actualAlarm;
// Shared category definitions cannot be modified when another employee uses them.
const baseCats=[{kode:'A',label:'Bersama',sub:['Satu']},{kode:'B',label:'Milik sendiri',sub:[]}];
context.getSettingsObj_=()=>({KATEGORI_DOKUMEN:JSON.stringify(baseCats)});context.saveSetting_=(k,v)=>settingsWrites.push(JSON.parse(v));
data.ARSIP_DOKUMEN[0].kategori='B';data.ARSIP_DOKUMEN[1].kategori='A';
assert.equal(api('saveKategori',{kategori:[{kode:'A',label:'Diubah',sub:['Satu']},baseCats[1]]}).ok,false);
assert.equal(api('saveKategori',{kategori:[{...baseCats[0],sub:['Lain']},baseCats[1]]}).ok,false);
assert.equal(api('saveKategori',{kategori:[baseCats[1]]}).ok,false);
assert.equal(api('saveKategori',{kategori:[baseCats[0],baseCats[1],{kode:'C',label:'Baru',sub:[]}]}).ok,true);
assert.equal(settingsWrites.at(-1).length,3);context.getSettingsObj_=()=>({});
// Self-archival remains reversible, preserves all linked records, and denies the old session.
const allBeforeArchive=JSON.stringify(data.ARSIP_DOKUMEN);assert.equal(api('archivePegawai',{id:'p1',confirm:'ARSIPKAN'}).ok,true);assert.equal(JSON.stringify(data.ARSIP_DOKUMEN),allBeforeArchive);
assert.equal(api('listPegawai').ok,false);assert.equal(api('restorePegawai',{id:'p1',confirm:'PULIHKAN'},'admin').ok,true);assert.equal(api('listPegawai').ok,true);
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
// Pending accounts may onboard once, never self-claim an existing employee.
const pending=api('saveUser',{data:{username:'pending',nama_lengkap:'Baru',role:'PEGAWAI',password:'abcdef'}},'admin');assert.equal(pending.ok,true,pending.error);
const u=data.USERS.find(x=>x.username==='pending');assert.equal(u.pegawai_id,'');
const signedPending=context.api({action:'login',payload:{username:'pending',password:'abcdef'}});assert.equal(signedPending.ok,true,signedPending.error);
const pt=signedPending.data.token;
assert.equal(api('checkSession',{},pt).ok,true);
for(const action of ['listPegawai','getPegawaiDetail','savePegawai','previewFile','downloadFile','getWebAppUrl']) assert.equal(api(action,{pegawaiId:'p1',fileId:'ARSIP_DOKUMEN-file1',id:'p1',data:{nama_lengkap:'Malicious'}},pt).ok,false,action+' denied before onboarding');
assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'Baru',nip:'111111111111111111',jenis_kepegawaian:'PNS'}},pt).ok,false,'existing NIP cannot be claimed');
assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'Baru',nip:'',jenis_kepegawaian:'invalid'}},pt).ok,false);
const countBefore=data.PEGAWAI.length;
// Simulate an interrupted sheet update: a retry must link the previously inserted row.
const update=context.updateObj_;let failLink=true;
context.updateObj_=(name,id,patch)=>{if(failLink&&name==='USERS'&&id===u.id&&patch.pegawai_id){failLink=false;throw Error('simulated link failure')}return update(name,id,patch)};
const first=api('completeEmployeeProfile',{id:'p1',data:{id:'p1',nama_lengkap:'Baru',jenis_kepegawaian:'PNS',status_pegawai:'NONAKTIF',folder_drive_id:'folder1'}},pt);
assert.equal(first.ok,false);assert.equal(data.PEGAWAI.length,countBefore+1);assert.equal(u.pegawai_id,'');
const retry=api('completeEmployeeProfile',{id:'p1',data:{nama_lengkap:'Ditolak'}},pt);assert.equal(retry.ok,true,retry.error);assert.notEqual(retry.data.id,'p1');assert.equal(data.PEGAWAI.length,countBefore+1);assert.equal(u.pegawai_id,retry.data.id);
const own=data.PEGAWAI.find(p=>p.id===u.pegawai_id);assert.equal(own.nama_lengkap,'Baru');assert.equal(own.status_pegawai,'AKTIF');assert.notEqual(own.folder_drive_id,'folder1');
assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'Other'}},pt).data.id,own.id);assert.equal(data.PEGAWAI.length,countBefore+1);
assert.equal(api('savePegawai',{id:'p1',data:{nama_lengkap:'Evil'}},pt).ok,false);
assert.equal(api('saveUser',{id:u.id,data:{username:'pending',nama_lengkap:'Baru',role:'PEGAWAI',pegawai_id:''}},'admin').ok,false,'existing links cannot be accidentally cleared');
assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'No',jenis_kepegawaian:'PNS'}},'admin').ok,false,'admin cannot create profile for itself through employee endpoint');
assert.equal(api('logout',{},pt).ok,true);assert.equal(api('checkSession',{},pt).ok,false);
const pending2=api('saveUser',{data:{username:'pending2',nama_lengkap:'Dua',role:'PEGAWAI',password:'abcdef'}},'admin');assert.equal(pending2.ok,true,pending2.error);
const login2=context.api({action:'login',payload:{username:'pending2',password:'abcdef'}});assert.equal(api('logout',{},login2.data.token).ok,true);assert.equal(api('checkSession',{},login2.data.token).ok,false,'pending logout removes server session');
// Lost response after the account write must not duplicate the new row.
assert.equal(api('saveUser',{data:{username:'pending3',nama_lengkap:'Tiga',role:'PEGAWAI',password:'abcdef'}},'admin').ok,true);
const login3=context.api({action:'login',payload:{username:'pending3',password:'abcdef'}});const t3=login3.data.token;
let flushCount=0;context.SpreadsheetApp.flush=()=>{if(++flushCount===2)throw Error('uncertain flush')};
const before3=data.PEGAWAI.length;assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'Tiga',jenis_kepegawaian:'PNS'}},t3).ok,false);
assert.equal(data.PEGAWAI.length,before3+1);assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'Tiga',jenis_kepegawaian:'PNS'}},t3).ok,true);assert.equal(data.PEGAWAI.length,before3+1);
context.SpreadsheetApp.flush=()=>{};
assert.equal(api('saveUser',{data:{username:'pending4',nama_lengkap:'Empat',role:'PEGAWAI',password:'abcdef'}},'admin').ok,true);
const u4=data.USERS.find(x=>x.username==='pending4'),login4=context.api({action:'login',payload:{username:'pending4',password:'abcdef'}});
lockHook=()=>{u4.status='NONAKTIF'};const before4=data.PEGAWAI.length;
assert.equal(api('completeEmployeeProfile',{data:{nama_lengkap:'Empat',jenis_kepegawaian:'PNS'}},login4.data.token).ok,false,'disabled status is rechecked under lock');assert.equal(data.PEGAWAI.length,before4);
console.log('Employee account ownership, pending onboarding and authorization checks passed (mock services).');
