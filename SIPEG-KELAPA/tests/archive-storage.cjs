// Upload behaviour with in-memory Drive/Sheets stubs; no Google services contacted.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const sessions=new Map(), saved=[];
const ctx=vm.createContext({
 CacheService:{getScriptCache:()=>({get:k=>sessions.get(k)})},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})}
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
const user={id:'u1',username:'operator',status:'AKTIF',role:'OPERATOR',permissions:'["ARSIP"]',password_hash:'h'};
const employee={id:'p1',nip:'123',nama_lengkap:'Contoh'};
sessions.set('SESS_t',JSON.stringify({userId:'u1',password_hash:'h',permissions:['ARSIP'],role:'OPERATOR'}));
ctx.findObj_=(sheet,id)=>sheet==='USERS'&&id==='u1'?user:sheet==='PEGAWAI'&&id==='p1'?employee:null;
// Realistic Apps Script Drive File: getMimeType(), not Blob.getContentType().
// Exercise the actual base64-to-Drive helper through the API too.
let serial=0, updateFailure=false;const driveFiles=[];
ctx.Utilities={base64Decode:v=>[...Buffer.from(v,'base64')],newBlob:(bytes,mime,name)=>({bytes,mime,name})};
const fakeFolder={getFilesByName:()=>({hasNext:()=>false}),createFile:blob=>{
 const id=`file${++serial}`;
 const file={getName:()=>blob.name,getId:()=>id,getSize:()=>blob.bytes.length,getMimeType:()=>blob.mime,setTrashed:v=>{file.trashed=v}};
 driveFiles.push(file);return file;
}};
assert.equal(ctx.saveBase64ToFolder_(fakeFolder,'contoh.pdf','application/pdf',Buffer.from('%PDF').toString('base64')).getMimeType(),'application/pdf');
assert.throws(()=>ctx.saveBase64ToFolder_(fakeFolder,'palsu.pdf','application/pdf',Buffer.from('not a pdf').toString('base64')),/Format file tidak valid/);
assert.throws(()=>ctx.saveBase64ToFolder_(fakeFolder,'script.txt','text/plain',Buffer.from('%PDF').toString('base64')),/Format file tidak valid/);
ctx.kategoriFolder_=()=>fakeFolder;ctx.childFolder_=()=>fakeFolder;ctx.maxBytes_=()=>1024*1024;
ctx.findObj_=(sheet,id)=>sheet==='USERS'&&id==='u1'?user:sheet==='PEGAWAI'&&id==='p1'?employee:(saved.find(r=>r.name===sheet&&r.data.id===id)||{}).data||null;
ctx.readAll_=sheet=>saved.filter(r=>r.name===sheet).map(r=>r.data);
ctx.insertObj_=(name,data,prefix)=>{const row={...data,id:`${prefix}-${saved.length+1}`};saved.push({name,data:row});return row};
ctx.updateObj_=(name,id,patch)=>{if(updateFailure)throw Error('database gagal');const row=ctx.findObj_(name,id);assert(row);Object.assign(row,patch)};
ctx.logActivity_=()=>{};ctx.todayStr_=()=> '2026-01-01';
const result=ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:'04_KENAIKAN_GAJI_BERKALA',nama_dokumen:'SK Contoh',file:{data:'JVBERg==',nama:'sk.pdf',mime:'application/pdf'}}});
assert.equal(result.ok,true,result.error);
assert.equal(saved.length,1,'archive is saved without verification or approval');
assert.equal(saved[0].data.pegawai_id,'p1');assert.equal(saved[0].data.drive_file_id,driveFiles.at(-1).getId());
assert.equal(saved[0].data.mime_type,'application/pdf');assert.equal(saved[0].data.ukuran,4);
assert.equal(typeof driveFiles.at(-1).getContentType,'undefined','Drive File mock must not provide Blob-only method');
assert.equal(saved[0].data.sinkron_kgb,'','no implicit KGB sync');
// Personal documents use the same archive endpoint and create new records for
// the chosen employee; PBB may have multiple yearly files.
for(const [sub,category] of [['Kartu Keluarga','01_IDENTITAS'],['KTP','01_IDENTITAS'],['NPWP','01_IDENTITAS'],['PBB','14_DOKUMEN_LAINNYA'],['PBB','14_DOKUMEN_LAINNYA']]){
 const upload=ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:category,sub_kategori:sub,nama_dokumen:sub,file:{data:'JVBERg==',nama:'contoh.pdf',mime:'application/pdf'}}});
 assert.equal(upload.ok,true,upload.error);
 const row=saved.at(-1).data;assert.equal(row.pegawai_id,'p1');assert.equal(row.kategori,category);assert.equal(row.sub_kategori,sub);
}
assert.equal(saved.filter(x=>x.data.sub_kategori==='PBB').length,2,'a new PBB does not overwrite the previous upload');
const count=saved.length;
assert.equal(ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:'01_IDENTITAS',nama_dokumen:'KTP',file:{data:'AAAA',nama:'x.pdf',mime:'application/pdf'}}}).ok,false,'invalid file content is rejected');
assert.equal(saved.length,count);
// Actual upload -> profile detail reads existing records by employee ID, without
// generating a separate education history or exposing another employee's rows.
const diploma=ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:'06_PENDIDIKAN',sub_kategori:'Ijazah',nama_dokumen:'Ijazah lama',file:{data:'JVBERg==',nama:'ijazah.pdf',mime:'application/pdf'}}});
assert.equal(diploma.ok,true,diploma.error);
saved.push({name:'ARSIP_DOKUMEN',data:{id:'other',pegawai_id:'p2',kategori:'06_PENDIDIKAN',nama_dokumen:'Ijazah orang lain'}});
const detail=ctx.api({action:'getPegawaiDetail',payload:{token:'t',pegawaiId:'p1'}});
assert.equal(detail.ok,true,detail.error);assert(detail.data.pegawai.dokumen.some(d=>d.id===diploma.data.dokumen.id));
assert(!detail.data.pegawai.dokumen.some(d=>d.pegawai_id==='p2'));assert.equal(detail.data.pegawai.riwayat_pendidikan.length,0);
// Appointment decrees use the same archive API and appear in the profile.
const sk=ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:'02_SK_PENGANGKATAN',sub_kategori:'SK PPPK',nama_dokumen:'SK Pengangkatan',nomor_dokumen:'123/SK',tanggal_dokumen:'2026-01-02',file:{data:'JVBERg==',nama:'sk.pdf',mime:'application/pdf'}}});
assert.equal(sk.ok,true,sk.error);assert.equal(sk.data.dokumen.pegawai_id,'p1');assert.equal(sk.data.dokumen.nomor_dokumen,'123/SK');
assert(ctx.api({action:'getPegawaiDetail',payload:{token:'t',pegawaiId:'p1'}}).data.pegawai.dokumen.some(d=>d.id===sk.data.dokumen.id&&d.kategori==='02_SK_PENGANGKATAN'));
// Profile metadata edits persist through the real API and preserve the file,
// employee, category, and untouched date. Protected KGB sources stay protected.
const diplomaRow=saved.find(r=>r.name==='ARSIP_DOKUMEN'&&r.data.id===diploma.data.dokumen.id).data;
const originalDate=diplomaRow.tanggal_dokumen, originalFile=diplomaRow.drive_file_id;
let meta=ctx.api({action:'updateDokumenMeta',payload:{token:'t',id:diplomaRow.id,nomor_dokumen:'IJZ/2026/001',keterangan:'S1'}});
assert.equal(meta.ok,true,meta.error);assert.equal(diplomaRow.nomor_dokumen,'IJZ/2026/001');assert.equal(diplomaRow.tanggal_dokumen,originalDate);assert.equal(diplomaRow.drive_file_id,originalFile);assert.equal(diplomaRow.kategori,'06_PENDIDIKAN');assert.equal(diplomaRow.pegawai_id,'p1');
assert(ctx.api({action:'getPegawaiDetail',payload:{token:'t',pegawaiId:'p1'}}).data.pegawai.dokumen.some(d=>d.id===diplomaRow.id&&d.nomor_dokumen==='IJZ/2026/001'));
saved.push({name:'RIWAYAT_KGB',data:{id:'linked',pegawai_id:'p1',dokumen_id:diplomaRow.id}});
meta=ctx.api({action:'updateDokumenMeta',payload:{token:'t',id:diplomaRow.id,nomor_dokumen:'TIDAK'}});assert.equal(meta.ok,false);assert.match(meta.error,/sumber riwayat/);assert.equal(diplomaRow.nomor_dokumen,'IJZ/2026/001');
saved.splice(saved.findIndex(r=>r.name==='RIWAYAT_KGB'&&r.data.id==='linked'),1);
// Replacement and the other document modules use the same Drive File API.
const archive=saved[0].data, archiveOldId=archive.drive_file_id;
const png={nama:'baru.png',mime:'image/png',data:Buffer.from([137,80,78,71]).toString('base64')};
let replaced=ctx.api({action:'replaceDokumen',payload:{token:'t',id:archive.id,file:png}});
assert.equal(replaced.ok,true,replaced.error);assert.equal(archive.mime_type,'image/png');
assert.notEqual(archive.drive_file_id,archiveOldId);assert(!driveFiles.find(f=>f.getId()===archiveOldId).trashed,'existing archive remains untouched');
const revision=saved.filter(r=>r.name==='RIWAYAT_REVISI').at(-1).data;
assert.equal(revision.file_lama_id,archiveOldId);assert.equal(revision.file_baru_id,archive.drive_file_id);
const jpg={nama:'uji.jpg',mime:'image/jpeg',data:Buffer.from([255,216,255]).toString('base64')};
for(const [action,sheet,extra] of [['uploadEkinerja','E_KINERJA',{kategori:'PELAKSANAAN',periode:'TAHUNAN'}],['uploadSkp','SKP',{}]]){
 const uploaded=ctx.api({action,payload:{token:'t',pegawaiId:'p1',tahun:'2026',nama_dokumen:'Contoh',file:jpg,...extra}});
 assert.equal(uploaded.ok,true,uploaded.error);const row=saved.filter(r=>r.name===sheet).at(-1).data;
 assert.equal(row.mime_type,'image/jpeg');assert.equal(row.ukuran,3);
 const old=row.drive_file_id;
 const edited=ctx.api({action:'editKinerjaDokumen',payload:{token:'t',tipe:sheet,id:row.id,nama_dokumen:'Baru',file:png}});
 assert.equal(edited.ok,true,edited.error);assert.equal(row.mime_type,'image/png');assert.notEqual(row.drive_file_id,old);
 assert(!driveFiles.find(f=>f.getId()===old).trashed,'previous performance file remains untouched');
 // A failed database update rolls back only the new performance file.
 const current=row.drive_file_id;updateFailure=true;
 const failed=ctx.api({action:'editKinerjaDokumen',payload:{token:'t',tipe:sheet,id:row.id,nama_dokumen:'Gagal',file:jpg}});updateFailure=false;
 assert.equal(failed.ok,false);assert.equal(row.drive_file_id,current);assert.equal(driveFiles.at(-1).trashed,true);
}
// Above the former 10 MB server limit, every document route accepts the
// payload. The Drive helper is stubbed here to avoid allocating huge byte arrays;
// its real MIME and magic-byte checks are exercised above with small files.
const originalSave=ctx.saveBase64ToFolder_, bigBytes=Buffer.alloc(10*1024*1024+1);bigBytes.write('%PDF');
const bigFile={nama:'besar.pdf',mime:'application/pdf',data:bigBytes.toString('base64')};let bigSequence=0;
ctx.saveBase64ToFolder_=(folder,name,mime,bytes)=>{assert.equal(bytes,bigFile.data);return {getName:()=>name,getId:()=>`big${++bigSequence}`,getSize:()=>bigBytes.length,getMimeType:()=>mime,setTrashed:()=>{}}};
const base={token:'t',pegawaiId:'p1',nama_dokumen:'Besar',file:bigFile};
for(const [action,extra] of [['uploadDokumen',{kategori:'01_IDENTITAS'}],['uploadEkinerja',{tahun:'2026',periode:'TAHUNAN'}],['uploadSkp',{tahun:'2026'}]]){
 const r=ctx.api({action,payload:{...base,...extra}});assert.equal(r.ok,true,action+': '+r.error);assert.equal(r.data.dokumen.ukuran,bigBytes.length);
}
const bigArchive=saved.filter(r=>r.name==='ARSIP_DOKUMEN').at(-1).data;
let bigResult=ctx.api({action:'replaceDokumen',payload:{token:'t',id:bigArchive.id,file:bigFile}});assert.equal(bigResult.ok,true,bigResult.error);
for(const type of ['E_KINERJA','SKP']){const row=saved.filter(r=>r.name===type).at(-1).data;bigResult=ctx.api({action:'editKinerjaDokumen',payload:{token:'t',tipe:type,id:row.id,nama_dokumen:'Besar',file:bigFile}});assert.equal(bigResult.ok,true,bigResult.error)}
ctx.saveBase64ToFolder_=originalSave;
const photoResult=ctx.api({action:'uploadFoto',payload:{token:'t',pegawaiId:'p1',original:{mime:'image/jpeg',data:bigFile.data}}});
assert.equal(photoResult.ok,false,'separate photo size limit remains in force');assert.match(photoResult.error,/Ukuran foto melebihi batas/);
user.status='NONAKTIF';
assert.equal(ctx.api({action:'uploadDokumen',payload:{token:'t'}}).ok,false,'inactive session cannot upload');
console.log('Archive storage checks passed (stubbed services).');
