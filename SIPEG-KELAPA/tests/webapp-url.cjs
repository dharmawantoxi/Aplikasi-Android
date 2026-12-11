// Test the link display, clipboard fallback, modal safety, and backend authorization with stubs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{JSDOM}=require('jsdom');
const ctx=vm.createContext({ScriptApp:{getService:()=>({getUrl:()=> 'https://script.google.com/macros/s/valid_ID/exec'})}});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.requireSession_=()=>{throw Error('Sesi tidak sah')};
assert.equal(ctx.api({action:'getWebAppUrl'}).ok,false,'session required');
ctx.requireSession_=()=>({role:'OPERATOR'});
assert.equal(ctx.api({action:'getWebAppUrl'}).data.url,'https://script.google.com/macros/s/valid_ID/exec');
for(const bad of [null,'https://script.google.com/macros/s/id/dev','https://evil.test/macros/s/id/exec','https://script.google.com/macros/s/id/exec?authuser=1']){
 ctx.ScriptApp.getService=()=>({getUrl:()=>bad});assert.equal(ctx.api({action:'getWebAppUrl'}).data.url,'','nonpublished URL rejected');
}
ctx.ScriptApp.getService=()=>({getUrl:()=> 'https://script.google.com/a/macros/example.org/s/id/exec'});
assert.equal(ctx.api({action:'getWebAppUrl'}).data.url,'https://script.google.com/a/macros/example.org/s/id/exec');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');let result={url:'https://script.google.com/macros/s/id/exec'},pending=null,copied='';
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){if(req.action==='getWebAppUrl'){pending=()=>ok({ok:true,data:result});return}setTimeout(()=>ok({ok:true,data:{}}),0)}});w.google={script:{run:bridge()}};w.confirm=()=>false;
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async value=>{copied=value}},configurable:true});
}});
const w=dom.window,d=w.document,wait=()=>new Promise(r=>setTimeout(r,100));
(async()=>{
 w.eval("token='t';user={role:'OPERATOR'}");d.querySelector('#webAppLink').click();assert(pending);pending();await wait();
 assert.equal(d.querySelector('#deploymentUrl').value,result.url);d.querySelector('#copyDeploymentUrl').click();await wait();assert.equal(copied,result.url);
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async()=>{throw Error('blocked')}},configurable:true});d.querySelector('#copyDeploymentUrl').click();await wait();assert(d.querySelector('#status').textContent.includes('salin secara manual'));assert.equal(d.activeElement.id,'deploymentUrl');
 w.modal('Form',w.form(w.field('nama','Nama')));const input=d.querySelector('#form [name=nama]');input.value='belum disimpan';input.dispatchEvent(new w.Event('input',{bubbles:true}));d.querySelector('#webAppLink').click();assert.equal(d.querySelector('#form [name=nama]').value,'belum disimpan','dirty form not overwritten');
 w.close();d.querySelector('#webAppLink').click();let old=pending;w.close();old();await wait();assert(d.querySelector('#modal').classList.contains('hidden'),'late reply does not reopen modal');
 result={url:''};d.querySelector('#webAppLink').click();pending();await wait();assert(d.querySelector('#modalBody').textContent.includes('URL deployment tidak tersedia'));
 dom.window.close();console.log('Web app URL, clipboard and session checks passed (stubbed services).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
