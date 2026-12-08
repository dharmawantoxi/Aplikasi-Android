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
// Check the shared Drive upload's format and magic-byte validation separately.
ctx.Utilities={base64Decode:v=>[...Buffer.from(v,'base64')],newBlob:(bytes,mime,name)=>({bytes,mime,name})};
const fakeFolder={getFilesByName:()=>({hasNext:()=>false}),createFile:blob=>blob};
assert.equal(ctx.saveBase64ToFolder_(fakeFolder,'contoh.pdf','application/pdf',Buffer.from('%PDF').toString('base64')).mime,'application/pdf');
assert.throws(()=>ctx.saveBase64ToFolder_(fakeFolder,'palsu.pdf','application/pdf',Buffer.from('not a pdf').toString('base64')),/Format file tidak valid/);
assert.throws(()=>ctx.saveBase64ToFolder_(fakeFolder,'script.txt','text/plain',Buffer.from('%PDF').toString('base64')),/Format file tidak valid/);
ctx.kategoriFolder_=()=>({});ctx.maxBytes_=()=>1024*1024;
ctx.saveBase64ToFolder_=()=>({getName:()=> 'sk.pdf',getId:()=> 'file1',getSize:()=>4,getContentType:()=> 'application/pdf'});
ctx.insertObj_=(name,data)=>{saved.push({name,data});return {...data,id:'a1'}};
ctx.logActivity_=()=>{};ctx.todayStr_=()=> '2026-01-01';
const result=ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:'04_KENAIKAN_GAJI_BERKALA',nama_dokumen:'SK Contoh',file:{data:'JVBERg==',nama:'sk.pdf',mime:'application/pdf'}}});
assert.equal(result.ok,true,result.error);
assert.equal(saved.length,1,'archive is saved without verification or approval');
assert.equal(saved[0].data.pegawai_id,'p1');assert.equal(saved[0].data.drive_file_id,'file1');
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
assert.equal(ctx.api({action:'uploadDokumen',payload:{token:'t',pegawaiId:'p1',kategori:'01_IDENTITAS',nama_dokumen:'KTP',file:{data:'A'.repeat(2*1024*1024)}}}).ok,false,'oversized file rejected before saving');
assert.equal(saved.length,count);
user.permissions='[]';
assert.equal(ctx.api({action:'uploadDokumen',payload:{token:'t'}}).ok,false,'archive permission still enforced');
console.log('Archive storage checks passed (stubbed services).');
