// Profile tabs are local; a delayed image must not block or overwrite the UI.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const calls=[],photos=[],details=[]; let deferDetail=false;
const person={id:'p1',nama_lengkap:'Pegawai Contoh',nama_gelar:'Pegawai Contoh',nip:'123',jenis_kepegawaian:'PNS',foto_thumb_id:'thumb1',foto_list:[],dokumen:[],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
const replies={login:{token:'t',user:{nama:'Admin',role:'SUPER_ADMIN',permissions:[]}},getDashboard:{tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]},listPegawai:{rows:[{...person,foto_thumb_id:''}]},getPegawaiDetail:{pegawai:person}};
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(success,failure)=>({withSuccessHandler(f){return bridge(f,failure)},withFailureHandler(f){return bridge(success,f)},api(req){
  calls.push(req.action);
  if(req.action==='getPegawaiDetail' && deferDetail)details.push({req,success});
  else if(req.action==='previewFile')photos.push(()=>success({ok:true,data:{mime:'image/jpeg',data:'AA=='}}));
  else setTimeout(()=>success({ok:true,data:replies[req.action]}),0);
 }});
 w.google={script:{run:bridge()}};w.confirm=()=>true;
}});
const {document,Event,MouseEvent}=dom.window;
const wait=()=>new Promise(r=>setTimeout(r,100));
const click=sel=>{const el=document.querySelector(sel);assert(el,sel);el.dispatchEvent(new MouseEvent('click',{bubbles:true}));};
(async()=>{
 document.querySelector('[name=username]').value='admin';document.querySelector('[name=password]').value='x';
 document.querySelector('#loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await wait();
 click('[data-page=pegawai]');await wait();click('[data-action=profile]');await wait();
 assert.equal(photos.length,1,'photo request is still pending');
 assert(document.querySelector('#loading').classList.contains('hidden'),'background photo does not keep the global loading indicator active');
 assert.equal(document.querySelector('#modalTitle').textContent,'Profil Digital Pegawai','profile renders before image returns');
 assert.equal(document.querySelector('[data-action=profileTab][data-id="0"]').getAttribute('aria-selected'),'true');
 const before=calls.length;
 for(const i of [1,2,3,5,15,0]){
  click(`[data-action=profileTab][data-id="${i}"]`);
  const active=document.querySelector(`[data-action=profileTab][data-id="${i}"]`);
  assert(active.classList.contains('btn-main'));assert.equal(active.getAttribute('aria-selected'),'true');
  assert.equal(document.querySelectorAll('[data-action=profileTab].btn-main').length,1);
  assert.equal(document.querySelectorAll('[data-action=profileTab][aria-selected=true]').length,1);
 }
 assert.equal(calls.length,before,'tab changes do not call the server');
 click('#closeModal');photos.shift()();await wait();
 assert(document.querySelector('#modal').classList.contains('hidden'));
 assert(!document.querySelector('#profilePhoto'),'late photo does not reopen modal');
 deferDetail=true;
 const first=dom.window.openProfile('p1'),second=dom.window.openProfile('p2');
 details[1].success({ok:true,data:{pegawai:{...person,id:'p2',nama_gelar:'Kedua',foto_thumb_id:''}}});await second;
 details[0].success({ok:true,data:{pegawai:person}});await first;
 assert(document.querySelector('#modalBody').textContent.includes('Kedua'),'older profile response must not replace newer profile');
 const pending=dom.window.openProfile('p1');click('#closeModal');assert(!document.querySelector('#modal').classList.contains('hidden'),'click is blocked while loading');dom.window.requestClose();
 details[2].success({ok:true,data:{pegawai:person}});await pending;
 assert(document.querySelector('#modal').classList.contains('hidden'),'closed profile must not reopen after late detail');
 const navigated=dom.window.openProfile('p1');dom.window.navigate('dashboard');
 details[3].success({ok:true,data:{pegawai:person}});await navigated;
 assert(document.querySelector('#modal').classList.contains('hidden'),'old page detail must not open a profile');
 dom.window.close();console.log('Profile tab and deferred photo checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
