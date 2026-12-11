// Profile document deletion and reversible employee archive with a stubbed bridge.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const wait=()=>new Promise(r=>setTimeout(r,100));
const person={id:'p1',nama_lengkap:'Contoh',nama_gelar:'Contoh',nip:'123',status_pegawai:'NONAKTIF',foto_list:[],dokumen:[{id:'d1',nama_dokumen:'KK',kategori:'01_IDENTITAS',sub_kategori:'KK',drive_file_id:'f1'},{id:'d2',nama_dokumen:'Kustom',kategori:'CUSTOM',drive_file_id:'f2'}],e_kinerja:[{id:'e1',nama_dokumen:'Kinerja',drive_file_id:'fe'}],skp:[{id:'s1',nama_dokumen:'SKP',drive_file_id:'fs'}],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
let confirmed=false;const pending=[],calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){
  calls.push(req);if(['deleteDokumen','deleteEkinerja','deleteSkp','archivePegawai','restorePegawai'].includes(req.action)){pending.push({req,ok,fail});return}
  const data=req.action==='login'?{token:'t',user:{nama:'Op',role:'OPERATOR'}}:req.action==='listPegawai'?{rows:[person]}:req.action==='getPegawaiDetail'?{pegawai:person}:req.action==='getDashboard'?{tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]} : {};
  setTimeout(()=>ok({ok:true,data}),0);
 }});w.google={script:{run:bridge()}};w.confirm=()=>confirmed;
}});
const w=dom.window,d=w.document;
function click(sel){const el=d.querySelector(sel);assert(el,sel);el.click()}
(async()=>{
 d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='p';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();click('[data-page=pegawai]');await wait();
 click('[data-action=archivePeg]');assert.equal(pending.length,0,'cancel archive');confirmed=true;click('[data-action=archivePeg]');click('[data-action=archivePeg]');assert.equal(pending.length,1,'no duplicate archive');
 assert.equal(pending[0].req.payload.confirm,'ARSIPKAN');person.status_pegawai='DIARSIPKAN|NONAKTIF';pending[0].ok({ok:true,data:{}});await wait();assert(!d.querySelector('[data-action=profile]'),'archived employee hidden in default list');
 let filter=d.querySelector('#statusFilter');filter.value='ARSIP';filter.dispatchEvent(new w.Event('input',{bubbles:true}));assert(d.querySelector('[data-action=restorePeg]'));assert(!d.querySelector('[data-action=editPeg]'));
 click('[data-action=restorePeg]');assert.equal(pending.at(-1).req.payload.confirm,'PULIHKAN');person.status_pegawai='NONAKTIF';pending.at(-1).ok({ok:true,data:{}});await wait();assert(d.querySelector('[data-action=profile]'),'restored employee visible');
 click('[data-action=profile]');await wait();confirmed=false;click('[data-action=profileDeleteDoc][data-id="arsip|d1"]');assert.equal(pending.length,2,'cancel deletes nothing');
 confirmed=true;click('[data-action=profileDeleteDoc][data-id="arsip|d1"]');click('[data-action=profileDeleteDoc][data-id="arsip|d1"]');assert.equal(pending.length,3,'no duplicate document deletion');let job=pending.at(-1);assert.equal(job.req.action,'deleteDokumen');assert.equal(job.req.payload.confirm,'HAPUS');job.ok({ok:false,error:'SK KGB menjadi sumber riwayat'});await wait();assert(d.querySelector('[data-action=profileDeleteDoc][data-id="arsip|d1"]'),'failure retains document');
 click('[data-action=profileDeleteDoc][data-id="arsip|d1"]');job=pending.at(-1);person.dokumen=person.dokumen.filter(x=>x.id!=='d1');job.ok({ok:true,data:{}});await wait();assert(!d.querySelector('[data-action=profileDeleteDoc][data-id="arsip|d1"]'));assert.equal(d.querySelector('[aria-selected=true]').dataset.id,'0');
 for(const [tab,id,action,table] of [['14','arsip|d2','deleteDokumen','dokumen'],['9','ekinerja|e1','deleteEkinerja','e_kinerja'],['10','skp|s1','deleteSkp','skp']]){
  click(`[data-action=profileTab][data-id="${tab}"]`);click(`[data-action=profileDeleteDoc][data-id="${id}"]`);job=pending.at(-1);assert.equal(job.req.action,action);person[table]=[];job.ok({ok:true,data:{}});await wait();assert.equal(d.querySelector('[aria-selected=true]').dataset.id,tab);assert(!d.querySelector(`[data-action=profileDeleteDoc][data-id="${id}"]`));
 }
 assert(calls.find(c=>c.action==='listPegawai').payload.termasuk_arsip);w.close();console.log('Profile delete and reversible employee archive UI checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);process.exitCode=1;dom.window.close()});
