// Exercise completion and visibility in the monitoring UI through a fake bridge.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const calls=[];let done=false;
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){
  calls.push(req);let data={};
  if(req.action==='login')data={token:'t',user:{nama:'Admin',role:'SUPER_ADMIN',permissions:[]}};
  if(req.action==='getDashboard')data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};
  if(req.action==='listMonitoringKGB')data={email_aktif:true,rows:[{id:'m1',pegawai_id:'p1',pegawai_nama:'Pegawai',perkiraan_tmt:'2026-07-01',checklist:'[]',pengajuan_selesai:done,email_status:'EMAIL_TIDAK_VALID',email_tanggal:'2026-06-01'}]};
  if(req.action==='setKgbCompletion')done=req.payload.selesai;
  setTimeout(()=>ok({ok:true,data}),0);
 }});
 w.google={script:{run:bridge()}};w.confirm=()=>true;
}});
const d=dom.window.document,click=sel=>{const el=d.querySelector(sel);assert(el,sel);el.click()},wait=()=>new Promise(r=>setTimeout(r,100));
(async()=>{
 d.querySelector('[name=username]').value='admin';d.querySelector('[name=password]').value='x';d.querySelector('#loginForm').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await wait();
 click('[data-page=kgb]');await wait();
 assert(d.querySelector('#main').textContent.includes('Email kosong / tidak valid'));
 assert(d.querySelector('#main').textContent.includes('Email KGB: aktif'));
 click('[data-action=kgbCompletion]');await wait();
 const req=calls.find(x=>x.action==='setKgbCompletion');assert.equal(req.payload.tmt,'2026-07-01');assert.equal(req.payload.selesai,true);
 assert(d.querySelector('#main').textContent.includes('Buka kembali'));
 click('[data-action=kgbCompletion]');await wait();assert.equal(done,false);
 dom.window.close();console.log('KGB email monitoring UI checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
