// Test out-of-order page responses and bounded background thumbnails.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const calls=[], pending=[], requests=[];
let delayEmployees=false;
const employees=Array.from({length:10},(_,i)=>({id:'p'+i,nama_lengkap:'Contoh '+i,nip:'123',jabatan:'Staf',foto_thumb_id:'f'+i}));
const replies={login:{token:'t',user:{nama:'Admin',role:'SUPER_ADMIN',permissions:[]}},getDashboard:{tanggal:'2026-01-01',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]},listPegawai:{rows:employees},listPegawaiOptions:{rows:employees},listKategori:{kategori:[{kode:'01_IDENTITAS',label:'Identitas',sub:[]}]},listDokumen:{rows:[]},previewFile:{mime:'image/jpeg',data:'AA=='}};
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
  const bridge=(success,failure)=>({withSuccessHandler(f){return bridge(f,failure)},withFailureHandler(f){return bridge(success,f)},api(req){
    calls.push(req.action);requests.push(req);
    const respond=()=>success({ok:true,data:replies[req.action]});
    if(req.action==='previewFile'||(req.action==='listPegawai'&&delayEmployees))pending.push({action:req.action,respond});
    else setTimeout(respond,0);
  }});
  w.google={script:{run:bridge()}};
}});
const {document,Event,MouseEvent}=dom.window;
const wait=()=>new Promise(r=>setTimeout(r,100));
const click=selector=>{const el=document.querySelector(selector);assert(el,selector);el.dispatchEvent(new MouseEvent('click',{bubbles:true}));};
(async()=>{
 document.querySelector('[name=username]').value='admin';document.querySelector('[name=password]').value='x';
 document.querySelector('#loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await wait();
 delayEmployees=true;click('[data-page=pegawai]');await wait();click('[data-page=arsip]');assert.equal(document.querySelector('#title').textContent,'Data Pegawai','foreground navigation is blocked while loading');dom.window.navigate('arsip');await wait();
 assert(document.querySelector('#main').textContent.includes('Upload'));
 pending.shift().respond();await wait();
 assert.equal(document.querySelector('#title').textContent,'Arsip Digital');
 assert(document.querySelector('#main').textContent.includes('Upload'),'stale response must not overwrite current page');
 delayEmployees=false;click('[data-page=pegawai]');await wait();
 assert.equal(requests.filter(r=>r.action==='listPegawai').at(-1).payload.ringkas,true,'employee menu requests the lighter list');
 assert.equal(calls.filter(x=>x==='previewFile').length,2,'only two thumbnail requests in flight');
 click('[data-page=arsip]');await wait();
 pending.splice(0).forEach(x=>x.respond());await wait();
 assert.equal(calls.filter(x=>x==='previewFile').length,2,'old page must not queue remaining previews');
 assert(document.querySelector('#main').textContent.includes('Upload'));
 click('[data-action=upload]');await wait();
 assert(calls.includes('listPegawaiOptions'),'upload uses lightweight employee selector');
 assert(calls.includes('listKategori'),'archive categories requested');
 assert(document.querySelector('#form [name=pegawaiId]'),'upload form rendered');
 dom.window.close();console.log('Navigation and thumbnail queue checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
