// Verify form dismissal and in-flight save behaviour with a mocked bridge.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const person={id:'p1',nama_lengkap:'Contoh',nama_gelar:'Contoh',nip:'',foto_list:[],dokumen:[],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
const replies={login:{token:'t',user:{nama:'Admin',role:'SUPER_ADMIN',permissions:[]}},getDashboard:{tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]},listPegawai:{rows:[person]},getPegawaiDetail:{pegawai:person}};
let pendingSave=null,confirmValue=false,confirmCount=0, saveCount=0;
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(success,failure)=>({withSuccessHandler(f){return bridge(f,failure)},withFailureHandler(f){return bridge(success,f)},api(req){
   if(req.action==='savePegawai'){saveCount++;pendingSave={success,failure};return}
   setTimeout(()=>success({ok:true,data:replies[req.action]||{}}),0);
 }});
 w.google={script:{run:bridge()}};
 w.confirm=()=>{confirmCount++;return confirmValue};
}});
const {document,Event,MouseEvent,SubmitEvent}=dom.window;
const wait=()=>new Promise(r=>setTimeout(r,100));
function click(sel){const el=document.querySelector(sel);assert(el,sel);el.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
function fill(sel,value){const el=document.querySelector(sel);assert(el,sel);el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));}
function submit(){const form=document.querySelector('#form');form.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:form.querySelector('button:not([type])')}));}
(async()=>{
 document.querySelector('[name=username]').value='admin';document.querySelector('[name=password]').value='password';
 document.querySelector('#loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await wait();
 click('[data-page=pegawai]');await wait();click('[data-action=addPeg]');
 click('#modal');assert(!document.querySelector('#modal').classList.contains('hidden'),'blank backdrop leaves untouched form open');
 fill('#form [name=nama_lengkap]','Nama contoh');click('#modal');
 assert.equal(document.querySelector('#form [name=nama_lengkap]').value,'Nama contoh','backdrop preserves input');assert.equal(confirmCount,0);
 click('#closeModal');assert.equal(confirmCount,1);assert(document.querySelector('#form'),'cancel close preserves form');
 click('#cancel');assert.equal(confirmCount,2);assert.equal(document.querySelector('#form [name=nama_lengkap]').value,'Nama contoh');
 confirmValue=true;click('#cancel');assert(document.querySelector('#modal').classList.contains('hidden'),'confirmed discard closes form');
 click('[data-action=addPeg]');fill('#form [name=nama_lengkap]','Yang disimpan');confirmValue=false;submit();
 assert.equal(saveCount,1);assert(document.querySelector('#form [name=nama_lengkap]').disabled,'fields locked during save');click('#closeModal');click('#cancel');click('#modal');submit();
 assert.equal(saveCount,1,'cannot submit twice while saving');assert(document.querySelector('#form'),'form remains open while saving');
 pendingSave.success({ok:false,error:'Penyimpanan gagal'});await wait();
 assert.equal(document.querySelector('#form [name=nama_lengkap]').value,'Yang disimpan','failure preserves input');assert(!document.querySelector('#form [name=nama_lengkap]').disabled,'fields re-enabled after error');
 click('#closeModal');assert(document.querySelector('#form'),'failed save still warns before discarding');
 submit();pendingSave.success({ok:true,data:{id:'p1'}});await wait();
 assert(document.querySelector('#modal').classList.contains('hidden'),'successful save closes without discard confirmation');
 click('[data-action=profile]');await wait();click('[data-action=profileTab][data-id="5"]');click('[data-action=newHistory][data-id=KGB]');
 fill('#form [name=nomor_sk]','Contoh');click('#cancel');await wait();
 assert(document.querySelector('#form [name=nomor_sk]'),'history cancel preserves unsaved changes when declined');
 confirmValue=true;click('#cancel');await wait();assert(document.querySelector('[data-action=profileTab]'),'history cancel returns to profile when confirmed');
 dom.window.close();console.log('Modal form protection checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
