// Mobile behavior with a stubbed Apps Script bridge. jsdom does not render CSS.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const person={id:'p1',nama_lengkap:'Pegawai Contoh',nip:'123',jabatan:'Staf',status_pegawai:'AKTIF'};
const replies={login:{token:'t',user:{nama:'Admin',role:'SUPER_ADMIN',permissions:[]}},getDashboard:{stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]},listPegawai:{rows:[person]},logout:{}};
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 Object.defineProperty(w,'innerWidth',{value:780,writable:true});
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){setTimeout(()=>replies[req.action]?ok({ok:true,data:replies[req.action]}):fail(Error(req.action)),0)}});
 w.google={script:{run:bridge()}};
}});
const w=dom.window,d=w.document,wait=()=>new Promise(r=>setTimeout(r,80));
function click(sel){const el=d.querySelector(sel);assert(el,sel);el.click()}
(async()=>{
 click('#splashSkip');d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='p';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();
 const menu=d.querySelector('#menu');assert(!menu.classList.contains('d-md-none'));assert.equal(menu.getAttribute('aria-controls'),'sidebar');
 click('#menu');assert(d.body.classList.contains('open'));assert.equal(menu.getAttribute('aria-expanded'),'true');assert(d.querySelector('#sidebar').contains(d.activeElement));
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));assert.equal(d.activeElement.id,'logout','keyboard wraps within drawer');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert(!d.body.classList.contains('open'));assert.equal(d.activeElement,menu);assert.equal(menu.getAttribute('aria-expanded'),'false');
 click('#menu');click('#navBackdrop');assert(!d.body.classList.contains('open'));assert.equal(d.activeElement,menu);
 click('#menu');click('[data-page=pegawai]');await wait();assert(!d.body.classList.contains('open'));assert.equal(menu.getAttribute('aria-expanded'),'false');
 const card=d.querySelector('.mobile-cards');assert(card);const cols=[...card.querySelectorAll('thead th')].map(th=>th.textContent);const cells=[...card.querySelectorAll('tbody tr:first-child td')];assert.deepEqual(cells.map(td=>td.dataset.label),cols);assert(card.textContent.includes('Pegawai Contoh'));assert(card.querySelector('[data-action=profile]'),'row actions preserved');
 click('#menu');w.innerWidth=1000;w.dispatchEvent(new w.Event('resize'));assert(!d.body.classList.contains('open'));assert.equal(menu.getAttribute('aria-expanded'),'false');
 w.innerWidth=390;click('#menu');click('[data-action=password]');assert(!d.body.classList.contains('open'));assert(!d.querySelector('#modal').classList.contains('hidden'));click('#closeModal');
 click('#menu');click('#logout');await wait();assert(!d.body.classList.contains('open'));assert(!d.querySelector('#login').classList.contains('hidden'));
 // Rule presence, not a substitute for an actual browser layout test.
 assert.match(html,/@media screen and \(max-width:800px\)/);assert.match(html,/@media screen and \(max-width:600px\)/);assert.match(html,/\.mobile-cards td::before/);assert.match(html,/font-size:16px;min-height:44px/);
 dom.window.close();console.log('Mobile drawer and table checks passed (stubbed DOM, no visual rendering).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
