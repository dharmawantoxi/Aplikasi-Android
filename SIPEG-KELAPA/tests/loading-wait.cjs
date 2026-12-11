// Foreground wait overlay, accessibility and duplicate-action protection (mock bridge).
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const requests=[],pending=[],slowTimers=new Map();let timerId=100000;
const person={id:'p1',nama_lengkap:'Contoh',nip:'111',jenis_kepegawaian:'PNS',status_pegawai:'AKTIF',foto_thumb_id:'f1'};
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const set=w.setTimeout.bind(w),clear=w.clearTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>ms===15000?(slowTimers.set(++timerId,()=>fn(...args)),timerId):set(fn,ms,...args);w.clearTimeout=id=>slowTimers.has(id)?slowTimers.delete(id):clear(id);
 const bridge=(ok,fail)=>({withSuccessHandler(fn){return bridge(fn,fail)},withFailureHandler(fn){return bridge(ok,fn)},api(req){requests.push(req);pending.push({req,ok,fail});}});w.google={script:{run:bridge()}};w.confirm=()=>true;
}});
const w=dom.window,d=w.document,wait=()=>new Promise(r=>setTimeout(r,35));
const visible=()=>!d.querySelector('#loading').classList.contains('hidden');
function click(s){const el=d.querySelector(s);assert(el,s);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));}
function send(form){const f=d.querySelector(form);assert(f,form);f.dispatchEvent(new w.SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:f.querySelector('button:not([type]),button[type=submit]')}));}
function respond(action,result){const i=pending.findIndex(x=>x.req.action===action);assert(i>=0,action);pending.splice(i,1)[0].ok(result)}
function count(action){return requests.filter(x=>x.action===action).length}
(async()=>{
 click('#splashSkip');d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='p';send('#loginForm');
 assert(visible());assert.equal(d.querySelector('#loading').getAttribute('aria-modal'),'true');assert.equal(d.activeElement,d.querySelector('#loading'));assert(d.querySelector('#login').hasAttribute('inert'));
 send('#loginForm');assert.equal(count('login'),1,'a second login cannot be submitted');
 const key=new w.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true});d.querySelector('#loading').dispatchEvent(key);assert(key.defaultPrevented,'keyboard stays in wait dialog');
 d.querySelector('[name=username]').focus();assert.equal(d.activeElement,d.querySelector('#loading'),'focus cannot escape to the underlying page');
 const slow=[...slowTimers.values()].at(-1);assert(slow);slow();assert(!d.querySelector('#loadingSlow').classList.contains('hidden'));assert(visible(),'long-running work is not silently unlocked');
 respond('login',{ok:true,data:{token:'t',user:{nama:'Admin',role:'SUPER_ADMIN'}}});await wait();assert(visible(),'dashboard also needs to finish');
 respond('getDashboard',{ok:true,data:{tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]}});await wait();assert(!visible());
 click('[data-page=pegawai]');assert(visible());click('[data-page=arsip]');assert.equal(count('listDokumen'),0,'navigation cannot be clicked during a foreground request');
 respond('listPegawai',{ok:true,data:{rows:[person]}});await wait();assert(!visible(),'background thumbnails do not block the app');assert.equal(count('previewFile'),1);
 click('[data-action=addPeg]');const name=d.querySelector('#form [name=nama_lengkap]');name.value='Nama';name.dispatchEvent(new w.Event('input',{bubbles:true}));send('#form');assert(visible());assert(name.disabled);assert.equal(count('savePegawai'),1);
 send('#form');click('#cancel');click('[data-page=arsip]');assert.equal(count('savePegawai'),1);assert.equal(count('listDokumen'),0);assert(d.querySelector('#form'),'modal is not dismissed during a save');
 respond('savePegawai',{ok:false,error:'Simpan gagal'});await wait();assert(!visible(),'a failure releases the lock');assert.equal(name.value,'Nama');assert(!name.disabled);assert(d.querySelector('#status').textContent.includes('Simpan gagal'));
 send('#form');respond('savePegawai',{ok:true,data:{id:'p1'}});await wait();assert(visible(),'wait remains through refresh after a save');respond('listPegawai',{ok:true,data:{rows:[person]}});await wait();assert(!visible());
 // The wait uses a reference count for simultaneous foreground operations.
 w.rpc('listKategori').catch(()=>{});w.rpc('listUsers').catch(()=>{});assert(visible());respond('listKategori',{ok:true,data:{}});await wait();assert(visible());respond('listUsers',{ok:false,error:'Ditolak'});await wait();assert(!visible());
 w.rpc('listUsers').catch(()=>{});assert(visible());const failure=pending.findIndex(x=>x.req.action==='listUsers');pending.splice(failure,1)[0].fail(new Error('Jaringan gagal'));await wait();assert(!visible(),'transport failures also release the lock');
 // The unrelated thumbnail never kept the foreground lock and may finish later.
 respond('previewFile',{ok:true,data:{mime:'image/png',data:'AA=='}});await wait();assert(!visible());
 assert(!d.querySelector('#app').hasAttribute('inert'),'prior UI accessibility state restored');assert.equal(slowTimers.size,0,'slow-message timer cleaned up');
 w.close();console.log('Loading wait overlay and duplicate-action checks passed (mock bridge).');
})().catch(e=>{console.error(e);process.exitCode=1;w.close()});
