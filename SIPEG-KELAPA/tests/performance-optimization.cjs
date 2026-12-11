// Equivalence and read-count checks for the optimized paths; mocks, not benchmarks.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8');
const ctx=vm.createContext({LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})}});vm.runInContext(source,ctx);
ctx.requireSession_=()=>({role:'SUPER_ADMIN',permissions:[]});ctx.todayStr_=()=> '2026-01-01';ctx.kgbEmailEnabled_=()=>true;
let reads={},categoryReads=0;
const db={PEGAWAI:[{id:'p1',nama_lengkap:'A',kode_folder:'001',folder_drive_id:'f1',status_pegawai:'AKTIF'},{id:'p2',nama_lengkap:'B',kode_folder:'002',folder_drive_id:'f2',status_pegawai:'AKTIF'}],MONITORING_KGB:[],FOTO_PEGAWAI:[],ARSIP_DOKUMEN:[],E_KINERJA:[],SKP:[],PENILAIAN_KINERJA:[],RIWAYAT_DIKLAT:[],RIWAYAT_REVISI:[]};
ctx.readAll_=name=>{reads[name]=(reads[name]||0)+1;return (db[name]||[]).map(r=>({...r}));};
const events=[];
for(let i=0;i<120;i++)db.MONITORING_KGB.push({id:'m'+i,pegawai_id:'p'+(i%7),perkiraan_tmt:i%4?'2026-07-01':'2026-08-01'});
for(let i=0;i<1700;i++)events.push({pegawai_id:'p'+(i%7),tmt:i%4?'2026-07-01':'2026-08-01',jenis:i%5?'EMAIL':'PENGAJUAN',status:['AKTIF','SELESAI','HASIL_TIDAK_PASTI'][i%3],tanggal:'2026-06-'+String(i%28+1).padStart(2,'0'),created_at:'2026-06-'+String(i%28+1).padStart(2,'0'),_row:i});
events.push({pegawai_id:'p1',tmt:'2026-07-01',jenis:'EMAIL',status:'DIKIRIM_KE_GOOGLE',tanggal:'2026-06-30',created_at:'2026-06-30',_row:1701});
ctx.readKgbReminder_=()=>events.map(e=>({...e}));
let result=ctx.api({action:'listMonitoringKGB',payload:{}});assert.equal(result.ok,true,result.error);
for(const row of result.data.rows){const matching=events.filter(e=>e.pegawai_id===row.pegawai_id&&e.tmt===row.perkiraan_tmt),done=matching.find(e=>e.jenis==='PENGAJUAN'),attempts=matching.filter(e=>e.jenis==='EMAIL').sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||b._row-a._row);assert.equal(row.pengajuan_selesai,!!done&&done.status==='SELESAI');assert.equal(row.email_status,attempts.length?attempts[0].status:'BELUM_ADA');assert.equal(row.email_tanggal,attempts.length?attempts[0].tanggal:'')}
events.push({pegawai_id:'p1',tmt:'2026-07-01',jenis:'EMAIL',status:'BARU',tanggal:'2026-07-01',created_at:'2026-07-01',_row:9999});
result=ctx.api({action:'listMonitoringKGB',payload:{pegawaiId:'p1'}});assert(result.data.rows.some(r=>r.email_status==='BARU'),'each request sees current history');
// Dashboard counts retain the former distinct-ID semantics in one archive pass.
for(let i=0;i<600;i++){const row={pegawai_id:'p'+(i%11)};Object.defineProperty(row,'kategori',{enumerable:true,get(){categoryReads++;return i%2?'01_IDENTITAS':'08_E_KINERJA'}});db.ARSIP_DOKUMEN.push(row)}
db.E_KINERJA=[{pegawai_id:'p1',kategori:'SKP',tahun:'2026'}];db.SKP=[{pegawai_id:'p2'}];db.PENILAIAN_KINERJA=[{pegawai_id:'p1'}];
// Keep accessor on source rows so category work can be counted.
ctx.readAll_=name=>{reads[name]=(reads[name]||0)+1;return (db[name]||[]).slice()};
result=ctx.api({action:'getDashboard',payload:{}});assert.equal(result.ok,true,result.error);
const chart=result.data.chart.kelengkapan, count=k=>chart.data[chart.labels.indexOf(k)];assert.equal(count('01_IDENTITAS'),11);assert.equal(count('08_E_KINERJA'),11);assert.equal(count('09_SKP'),1);assert.equal(count('10_PENILAIAN_KINERJA'),1);
assert(categoryReads<=db.ARSIP_DOKUMEN.length*2,'category aggregation avoids fourteen full scans');
// File ownership checks share only local reads, then re-read on every later call.
db.ARSIP_DOKUMEN=[];db.FOTO_PEGAWAI=[{id:'photo',pegawai_id:'p1',drive_file_id:'mine',thumb_file_id:'thumb',status_aktif:'AKTIF'}, ...Array.from({length:5},(_,i)=>({id:'old'+i,pegawai_id:'p1',drive_file_id:'oldfile'+i,status_aktif:'AKTIF'}))];
reads={};assert.doesNotThrow(()=>ctx.authorizeEmployeeAction_('setFotoAktif',{id:'photo'},{pegawai_id:'p1'}));
for(const sheet of ['PEGAWAI','FOTO_PEGAWAI','ARSIP_DOKUMEN','E_KINERJA','SKP','PENILAIAN_KINERJA','RIWAYAT_DIKLAT','RIWAYAT_REVISI'])assert.equal(reads[sheet],1,`${sheet} read once per guard`);
db.ARSIP_DOKUMEN.push({id:'foreign',pegawai_id:'p2',drive_file_id:'oldfile3'});reads={};assert.throws(()=>ctx.authorizeEmployeeAction_('setFotoAktif',{id:'photo'},{pegawai_id:'p1'}),/pegawai lain/,'new conflicting link is re-read and denied');
assert.throws(()=>ctx.authorizeEmployeeAction_('deleteFoto',{id:'foreign'},{pegawai_id:'p1'}),/milik sendiri/);
console.log('Optimization equivalence and scoped read-count checks passed (mock services).');
