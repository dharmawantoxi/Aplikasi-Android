// Bounded thumbnail reuse and session isolation using a stubbed bridge.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const person={id:'p1',nama_lengkap:'Contoh',nip:'111',jenis_kepegawaian:'PNS',status_pegawai:'AKTIF',foto_thumb_id:'f1'},calls=[],photos=[];let clock=100000,logins=0;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 w.Date.now=()=>clock;const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){calls.push(req);if(req.action==='previewFile'){photos.push({req,ok,fail});return}let data={};switch(req.action){case 'login':data={token:'t'+(++logins),user:{nama:'Admin',role:'SUPER_ADMIN'}};break;case 'getDashboard':data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};break;case 'listPegawai':data={rows:[{...person}]};break;case 'listDokumen':data={rows:[]};break;}setTimeout(()=>ok({ok:true,data}),0)}});w.google={script:{run:bridge()}};
}});
const w=dom.window,d=w.document,wait=()=>new Promise(r=>setTimeout(r,60));function click(s){const el=d.querySelector(s);assert(el,s);el.click()}function login(){d.querySelector('[name=username]').value='admin';d.querySelector('[name=password]').value='password';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))}const photoCount=()=>calls.filter(c=>c.action==='previewFile').length;
(async()=>{
 click('#splashSkip');login();await wait();click('[data-page=pegawai]');await wait();assert.equal(photoCount(),1);photos[0].ok({ok:true,data:{mime:'image/png',data:'AA=='}});await wait();assert(d.querySelector('[data-thumb] img'));
 click('[data-page=arsip]');await wait();click('[data-page=pegawai]');await wait();assert.equal(photoCount(),1,'returning to the list reuses the thumbnail');assert(d.querySelector('[data-thumb] img'));
 clock+=60001;click('[data-page=arsip]');await wait();click('[data-page=pegawai]');await wait();assert.equal(photoCount(),2,'expired thumbnails are fetched again');photos[1].fail(Error('network'));await wait();
 click('[data-page=arsip]');await wait();click('[data-page=pegawai]');await wait();assert.equal(photoCount(),3,'failed downloads are not cached');photos[2].ok({ok:true,data:{mime:'image/png',data:'AA=='}});await wait();
 person.foto_thumb_id='f2';click('[data-page=arsip]');await wait();click('[data-page=pegawai]');await wait();assert.equal(photoCount(),4,'a changed photo ID is fetched');const old=photos[3];
 click('#logout');await wait();login();await wait();old.ok({ok:true,data:{mime:'image/png',data:'OLD'}});await wait();click('[data-page=pegawai]');await wait();assert.equal(photoCount(),5,'late results from previous login are not reused');photos[4].ok({ok:true,data:{mime:'image/png',data:'NEW'}});await wait();assert(d.querySelector('[data-thumb] img').src.includes('NEW'));
 const generation=w.eval('thumbGeneration');for(let i=0;i<20;i++)w.rememberThumb('i'+i,{mime:'image/png',data:'AA=='},generation);assert.equal(w.eval('thumbCache.size'),12);w.rememberThumb('large',{mime:'image/png',data:'x'.repeat(100001)},generation);assert.equal(w.cachedThumb('large'),null,'oversized data is not retained');
 w.close();console.log('Thumbnail cache lifecycle and size checks passed (mock bridge).');
})().catch(err=>{console.error(err);process.exitCode=1;w.close()});
