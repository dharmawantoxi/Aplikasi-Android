// Profile upload flows with a fake Apps Script bridge, no real documents or Drive.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const wait=()=>new Promise(r=>setTimeout(r,100));
function makeApp(perms,role='OPERATOR',extraCategories=[]){
 let person={id:'p1',nama_lengkap:'Contoh',nama_gelar:'Contoh',nip:'123',foto_list:[],dokumen:[{id:'old',kategori:'01_IDENTITAS',sub_kategori:'KK',nama_dokumen:'KK lama',drive_file_id:'oldfile'}],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
 const calls=[],pending=[];let confirmValue=false;
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
  const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){
   calls.push(req);
   if(['uploadDokumen','uploadEkinerja','uploadSkp'].includes(req.action)){pending.push({req,ok,fail});return}
   let data={};if(req.action==='login')data={token:'t',user:{nama:'Operator',role,permissions:perms}};
   if(req.action==='listKategori')data={kategori:[{kode:'01_IDENTITAS',label:'Identitas',sub:['KTP','Kartu Keluarga']},{kode:'14_DOKUMEN_LAINNYA',label:'Lainnya',sub:['PBB']},...extraCategories]};
   if(req.action==='listPegawai')data={rows:[person]};if(req.action==='getPegawaiDetail')data={pegawai:person};
   if(req.action==='getDashboard')data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};
   setTimeout(()=>ok({ok:true,data}),0);
  }});w.google={script:{run:bridge()}};w.confirm=()=>confirmValue;
 }});
 const w=dom.window,d=w.document;
 const readFile=w.fileData;
 w.documentFileData=async()=>({nama:'contoh.pdf',mime:'application/pdf',data:'JVBERg=='});
 function click(sel){let el=d.querySelector(sel);assert(el,sel);el.click()}
 async function login(){d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='x';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();click('[data-page=pegawai]');await wait();click('[data-action=profile]');await wait();}
 function submit(){const f=d.querySelector('#form');f.dispatchEvent(new w.SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:f.querySelector('button:not([type])')}));}
 return {dom,d,w,calls,pending,click,login,submit,person,readFile,setConfirm:v=>{confirmValue=v}};
}
(async()=>{
 const app=makeApp(['PEGAWAI','ARSIP']);await app.login();
 const file=new app.w.File(['%PDF'], 'contoh.pdf', {type:'application/pdf'});
 const encoded=await app.readFile(file);assert.equal(encoded.data,'JVBERg==');assert.equal(encoded.mime,'application/pdf');
 const large=new app.w.File([new Uint8Array(10*1024*1024+1)],'besar.pdf',{type:'application/pdf'});
 assert.equal((await app.readFile(large)).nama,'besar.pdf','document reader accepts over 10 MB');
 assert(app.d.querySelector('#profilePane').textContent.includes('KK lama'),'legacy KK subtype shown');
 for(const [key,cat,sub] of [['KK','01_IDENTITAS','Kartu Keluarga'],['KTP','01_IDENTITAS','KTP'],['NPWP','01_IDENTITAS','NPWP'],['PBB','14_DOKUMEN_LAINNYA','PBB']]){
  app.click(`[data-action=personalDoc][data-id=${key}]`);assert(app.d.querySelector('#form input[type=file]'));assert.equal(app.d.querySelector('#form input[type=file]').accept,'','document picker shows files with unexpected MIME types');
  app.d.querySelector('#form [name=keterangan]').value='Contoh';app.d.querySelector('#form [name=keterangan]').dispatchEvent(new app.w.Event('input',{bubbles:true}));
  if(key==='KK'){app.click('#cancel');assert(app.d.querySelector('#form'),'discard declined preserves form');app.setConfirm(true);app.click('#cancel');assert(app.d.querySelector('[data-action=profileTab]'),'confirmed cancel returns to profile');app.setConfirm(false);app.click('[data-action=personalDoc][data-id=KK]');app.d.querySelector('[name=keterangan]').value='Contoh';app.d.querySelector('[name=keterangan]').dispatchEvent(new app.w.Event('input',{bubbles:true}));}
  app.submit();await wait();let job=app.pending.at(-1);assert(job);assert.equal(job.req.payload.pegawaiId,'p1');assert.equal(job.req.payload.kategori,cat);assert.equal(job.req.payload.sub_kategori,sub);assert.equal(job.req.payload.file.nama,'contoh.pdf');
  app.submit();app.click('#closeModal');assert.equal(app.pending.filter(x=>x.req.payload.sub_kategori===sub).length,1,'no duplicate during save');
  if(key==='KK'){
   job.ok({ok:false,error:'Gangguan'});await wait();assert(app.d.querySelector('#form'),'failed upload keeps form');assert.equal(app.d.querySelector('[name=keterangan]').value,'Contoh');
   app.submit();await wait();job=app.pending.at(-1);
  }
  app.person.dokumen.push({id:'new'+key,kategori:cat,sub_kategori:sub,nama_dokumen:sub,drive_file_id:'file'+key});job.ok({ok:true,data:{}});await wait();
  assert(app.d.querySelector('[data-action=profileTab]'),'returns to profile');assert(app.d.querySelector(`[data-action=preview][data-id=file${key}]`),'saved document visible');
 }

 // Add an appointment decree directly from its profile tab. Even if the
 // category is absent in custom settings the known legacy category works.
 {
  app.click('[data-action=profileTab][data-id="3"]');assert(app.d.querySelector('#profilePane').textContent.includes('Belum ada data.'));
  app.click('[data-action=profileUploadSk]');await wait();assert(!app.d.querySelector('#form [name=pegawaiId]'));assert(!app.d.querySelector('#form [name=kategori]'));
  assert(app.d.querySelector('#modalTitle').textContent.includes('SK Pengangkatan'));const sub=app.d.querySelector('[name=sub_kategori]');assert([...sub.options].some(o=>o.value==='SK PPPK'));sub.value='SK PPPK';
  const fill=(key,v)=>{const el=app.d.querySelector('#form [name='+key+']');el.value=v;el.dispatchEvent(new app.w.Event('input',{bubbles:true}))};
  fill('nama_dokumen','SK PPPK Contoh');fill('nomor_dokumen','123/SK');fill('tanggal_dokumen','2026-01-02');fill('keterangan','Contoh catatan');
  app.click('#cancel');assert(app.d.querySelector('#form'),'declining discard keeps SK form');
  app.submit();await wait();let job=app.pending.at(-1);assert.equal(job.req.action,'uploadDokumen');assert.equal(job.req.payload.pegawaiId,'p1');assert.equal(job.req.payload.kategori,'02_SK_PENGANGKATAN');assert.equal(job.req.payload.sub_kategori,'SK PPPK');assert.equal(job.req.payload.nomor_dokumen,'123/SK');assert.equal(job.req.payload.tanggal_dokumen,'2026-01-02');assert.equal(job.req.payload.keterangan,'Contoh catatan');
  const n=app.pending.length;app.submit();app.click('#closeModal');assert.equal(app.pending.length,n,'in-flight SK upload cannot be repeated or dismissed');
  job.ok({ok:false,error:'Gangguan'});await wait();assert.equal(app.d.querySelector('[name=nomor_dokumen]').value,'123/SK','failure retains input');
  app.submit();await wait();job=app.pending.at(-1);app.person.dokumen.push({id:'sk1',kategori:'02_SK_PENGANGKATAN',sub_kategori:'SK PPPK',nama_dokumen:'SK PPPK Contoh',nomor_dokumen:'123/SK',drive_file_id:'skfile'});job.ok({ok:true,data:{}});await wait();
  assert.equal(app.d.querySelector('[role=tab][aria-selected=true]').dataset.id,'3');assert(app.d.querySelector('#profilePane').textContent.includes('SK PPPK Contoh'));assert(app.d.querySelector('#profilePane').textContent.includes('123/SK'));assert(app.d.querySelector('[data-action=preview][data-id=skfile]'));
 }
 // A general archive upload always binds to the current profile, not a selector.
 app.click('[data-action=profileTab][data-id="14"]');
 app.click('[data-action=profileUpload][data-id=arsip]');await wait();
 assert(!app.d.querySelector('#form [name=pegawaiId]'));
 const category=app.d.querySelector('#form [name=kategori]');category.value='14_DOKUMEN_LAINNYA';category.dispatchEvent(new app.w.Event('change',{bubbles:true}));
 const sub=app.d.querySelector('#form [name=sub_kategori]');assert([...sub.options].some(x=>x.value==='PBB'));sub.value='PBB';
 app.d.querySelector('#form [name=nama_dokumen]').value='Surat baru';app.d.querySelector('#form [name=keterangan]').value='Tidak hilang';app.d.querySelector('#form [name=keterangan]').dispatchEvent(new app.w.Event('input',{bubbles:true}));
 app.submit();await wait();let job=app.pending.at(-1);assert.equal(job.req.action,'uploadDokumen');assert.equal(job.req.payload.pegawaiId,'p1');assert.equal(job.req.payload.kategori,'14_DOKUMEN_LAINNYA');assert.equal(job.req.payload.sub_kategori,'PBB');
 const n=app.pending.length;app.submit();app.click('#closeModal');assert.equal(app.pending.length,n);
 job.ok({ok:false,error:'Gangguan'});await wait();assert.equal(app.d.querySelector('#form [name=keterangan]').value,'Tidak hilang');assert.equal(app.d.querySelector('#form [name=kategori]').value,'14_DOKUMEN_LAINNYA');
 app.submit();await wait();job=app.pending.at(-1);app.person.dokumen.push({id:'general',kategori:'14_DOKUMEN_LAINNYA',sub_kategori:'PBB',nama_dokumen:'Surat baru',drive_file_id:'generalfile'});job.ok({ok:true,data:{}});await wait();
 assert.equal(app.d.querySelector('[role=tab][aria-selected=true]').dataset.id,'14');assert(app.d.querySelector('[data-action=preview][data-id=generalfile]'));
 for(const [tab,kind,action,table] of [['9','ekinerja','uploadEkinerja','e_kinerja'],['10','skp','uploadSkp','skp']]){
  app.click(`[data-action=profileTab][data-id="${tab}"]`);app.click(`[data-action=profileUpload][data-id=${kind}]`);await wait();
  app.d.querySelector('#form [name=nama_dokumen]').value='Kinerja baru';app.submit();await wait();job=app.pending.at(-1);
  assert.equal(job.req.action,action);assert.equal(job.req.payload.pegawaiId,'p1');app.person[table].push({nama_dokumen:'Kinerja baru',drive_file_id:kind+'file'});job.ok({ok:true,data:{}});await wait();
  assert.equal(app.d.querySelector('[role=tab][aria-selected=true]').dataset.id,tab);assert(app.d.querySelector(`[data-action=preview][data-id=${kind}file]`));
 }
 app.click('[data-action=profileTab][data-id="0"]');
 assert(app.d.querySelector('[data-action=preview][data-id=oldfile]'),'old uploads remain visible');
 app.dom.window.close();
 const restricted=makeApp(['PEGAWAI']);await restricted.login();
 assert(restricted.d.querySelector('[data-action=personalDoc]'),'operator can upload without legacy module flags');
 assert(restricted.d.querySelector('#profilePane').textContent.includes('KK lama'),'operator can see archive data');
 restricted.dom.window.close();
 const customized=makeApp([],'OPERATOR',[{kode:'02_SK_PENGANGKATAN',label:'Khusus',sub:['SK Khusus']}]);await customized.login();customized.click('[data-action=profileTab][data-id="3"]');customized.click('[data-action=profileUploadSk]');await wait();assert([...customized.d.querySelector('[name=sub_kategori]').options].some(o=>o.value==='SK Khusus'),'configured subcategories are respected');customized.click('#cancel');assert.equal(customized.d.querySelector('[aria-selected=true]').dataset.id,'3','cancel returns to SK tab');customized.dom.window.close();
 console.log('Personal document upload UI checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);process.exitCode=1});
