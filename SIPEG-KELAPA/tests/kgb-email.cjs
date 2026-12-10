// Tests of scheduling and authorization using in-memory Google-service stubs.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
let today='2026-05-31', enabled='false', serial=0, shouldFail=false, flushes=0;
const sent=[],db={PEGAWAI:[{id:'p1',nama_lengkap:'Contoh',status_pegawai:'AKTIF',jenis_kepegawaian:'PPPK Paruh Waktu',email:'uji@example.test'}],MONITORING_KGB:[{id:'m1',pegawai_id:'p1',perkiraan_tmt:'2026-07-01',checklist:'[]'}],KGB_PENGINGAT:[]};
const ctx=vm.createContext({
 PropertiesService:{getScriptProperties:()=>({getProperty:()=>enabled,setProperty:(k,v)=>{enabled=v}})},
 SpreadsheetApp:{flush:()=>{flushes++}},
 MailApp:{sendEmail:(to,subject,body)=>{assert(flushes>sent.length,'record is flushed before sending');if(shouldFail)throw Error('provider error');sent.push({to,subject,body})}},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})}
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.todayStr_=()=>today;ctx.nowStr_=()=>today+' 07:00:00';ctx.kgbReminderSheet_=()=>({});
ctx.readKgbReminder_=()=>db.KGB_PENGINGAT.map(x=>({...x}));
ctx.readAll_=name=>(db[name]||[]).map(x=>({...x}));
ctx.findObj_=(name,id)=>(db[name]||[]).find(x=>x.id===id)||null;
ctx.insertObj_=(name,obj)=>{let row={...obj,id:'id'+(++serial),created_at:ctx.nowStr_(),updated_at:ctx.nowStr_(),_row:serial+1};db[name].push(row);return {...row}};
ctx.updateObj_=(name,id,patch)=>{let row=db[name].find(x=>x.id===id);assert(row);Object.assign(row,patch,{updated_at:ctx.nowStr_()});return {...row}};
ctx.logActivity_=()=>{};
ctx.requireSession_=()=>({userId:'u1',username:'operator',role:'OPERATOR',permissions:['MONITORING_KGB']});
assert.equal(ctx.kgbReminderStart_('2026-03-31'),'2026-02-28');
assert.equal(ctx.kgbReminderStart_('2024-03-31'),'2024-02-29');
assert.equal(ctx.kgbReminderStart_('2026-02-30'),'');
assert.equal(ctx.runKgbEmailCheck_().aktif,false);assert.equal(sent.length,0);
enabled='true';
ctx.runKgbEmailCheck_();assert.equal(sent.length,0,'not before one calendar month');
today='2026-06-01';ctx.runKgbEmailCheck_();assert.equal(sent.length,1);assert.equal(sent[0].to,'uji@example.test');
assert(!sent[0].body.includes('NIP'),'mail contains no NIP or salary');assert(sent[0].body.includes('SANTAN KELAPA'),'email uses the new name');
ctx.runKgbEmailCheck_();assert.equal(sent.length,1,'same day cannot duplicate');
today='2026-06-07';ctx.runKgbEmailCheck_();assert.equal(sent.length,1,'six days is too soon');
today='2026-06-08';ctx.runKgbEmailCheck_();assert.equal(sent.length,2,'repeat on seventh day');
let r=ctx.api({action:'setKgbCompletion',payload:{id:'m1',tmt:'2026-07-01',selesai:true}});assert.equal(r.ok,true,r.error);
today='2026-06-15';ctx.runKgbEmailCheck_();assert.equal(sent.length,2,'completion stops reminders');
r=ctx.api({action:'setKgbCompletion',payload:{id:'m1',tmt:'2026-07-02',selesai:false}});assert.equal(r.ok,false,'stale schedule must not change completion');
r=ctx.api({action:'setKgbCompletion',payload:{id:'m1',tmt:'2026-07-01',selesai:false}});assert.equal(r.ok,true,r.error);
ctx.runKgbEmailCheck_();assert.equal(sent.length,3,'reopened cycle can send when due');
today='2026-07-01';ctx.runKgbEmailCheck_();assert.equal(sent.length,3,'no email on or after TMT');
// New cycle does not inherit completion and works for all chosen employment types.
db.MONITORING_KGB[0].perkiraan_tmt='2026-08-01';today='2026-07-01';db.PEGAWAI[0].email='';ctx.runKgbEmailCheck_();ctx.runKgbEmailCheck_();
assert.equal(db.KGB_PENGINGAT.filter(x=>x.tmt==='2026-08-01'&&x.status==='EMAIL_TIDAK_VALID').length,1);
db.PEGAWAI[0].email='uji@example.test';ctx.runKgbEmailCheck_();assert.equal(sent.length,4,'corrected email can be sent without waiting a week');
today='2026-07-08';shouldFail=true;ctx.runKgbEmailCheck_();assert.equal(db.KGB_PENGINGAT.at(-1).status,'HASIL_TIDAK_PASTI');
shouldFail=false;ctx.runKgbEmailCheck_();assert.equal(sent.length,4,'uncertain send is not immediately retried');
today='2026-07-15';ctx.runKgbEmailCheck_();assert.equal(sent.length,5,'next weekly attempt is possible');
today='2026-07-22';db.PEGAWAI[0].status_pegawai='NONAKTIF';ctx.runKgbEmailCheck_();assert.equal(sent.length,5,'inactive staff excluded');
db.PEGAWAI[0].status_pegawai='AKTIF';db.PEGAWAI[0].email='a@example.test,b@example.test';ctx.runKgbEmailCheck_();assert.equal(sent.length,5,'multiple recipients cannot be injected');
// An interrupted send remains reserved and is not repeated on the same day.
db.MONITORING_KGB[0].perkiraan_tmt='2026-09-01';today='2026-08-01';db.PEGAWAI[0].email='uji@example.test';
db.KGB_PENGINGAT.push({id:'crash',pegawai_id:'p1',tmt:'2026-09-01',jenis:'EMAIL',tanggal:today,status:'MENUNGGU_HASIL'});
ctx.runKgbEmailCheck_();assert.equal(sent.length,5);
ctx.requireSession_=()=>({role:'OPERATOR',permissions:[]});
assert.equal(ctx.api({action:'setKgbCompletion',payload:{id:'m1',tmt:'2026-09-01',selesai:true}}).ok,true,'operator can manage KGB without module flags');
// Existing but unrelated sheet must not be overwritten.
const original=vm.createContext({});vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),original);
original.getSpreadsheet_=()=>({getSheetByName:()=>({getMaxColumns:()=>8,getLastRow:()=>1,getRange:()=>({getValues:()=>[['CUSTOM','','','','','','','']]})})});
assert.throws(()=>original.kgbReminderSheet_(true),/Header/);
console.log('KGB email scheduling, safety and permissions checks passed (stubbed services).');
// Existing projects opt in explicitly; activation never sends a message immediately.
let choice='NO', creates=0, releases=0, quotaChecks=0, mailCalls=0;const triggers=[];
const ui={Button:{YES:'YES'},ButtonSet:{YES_NO:'YES_NO'},alert:()=>choice};
const setupCtx=vm.createContext({
 SpreadsheetApp:{getUi:()=>ui},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{releases++}})},
 MailApp:{getRemainingDailyQuota:()=>{quotaChecks++;return 20},sendEmail:()=>{mailCalls++}},
 PropertiesService:{getScriptProperties:()=>({setProperty:(k,v)=>{enabled=v}})},
 ScriptApp:{getProjectTriggers:()=>triggers,newTrigger:()=>({timeBased(){return this},everyDays(){return this},atHour(){return this},inTimezone(){return this},create(){creates++;triggers.push({getHandlerFunction:()=> 'runKgbEmailCheck_'})}})}
});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8')+'\n'+fs.readFileSync('SIPEG-KELAPA/setup.gs','utf8'),setupCtx);
setupCtx.kgbReminderSheet_=()=>({});enabled='false';
setupCtx.aktifkanEmailKgb_();assert.equal(creates,0);assert.equal(enabled,'false');
choice='YES';setupCtx.aktifkanEmailKgb_();setupCtx.aktifkanEmailKgb_();assert.equal(creates,1,'activation is idempotent for same trigger owner');assert.equal(quotaChecks,2);assert.equal(enabled,'true');assert.equal(mailCalls,0,'activation does not immediately send');
setupCtx.nonaktifkanEmailKgb_();assert.equal(enabled,'false');assert.equal(releases,3);
console.log('KGB email activation checks passed (stubbed services).');
