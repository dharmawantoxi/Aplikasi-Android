// Account rate-limit and authorization regression tests using isolated stubs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let clock=Date.UTC(2026,0,1), held=false, unavailable=false, serial=0;const props=new Map(),cache=new Map(),logs=[];
const users=[{id:'u1',username:'operator',email:'op@example.test',status:'AKTIF',password_hash:'hash:abcdef',salt:'s',role:'OPERATOR',permissions:'["PEGAWAI"]'}];
class FakeDate extends Date { static now(){return clock} }
const store={getProperty:k=>props.get(k),setProperty(k,v){assert(held,'account counters are written under lock');props.set(k,v)},deleteProperty:k=>props.delete(k)};
const ctx=vm.createContext({Date:FakeDate,PropertiesService:{getScriptProperties:()=>store},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 LockService:{getScriptLock:()=>({tryLock:()=>{if(unavailable)return false;assert(!held);held=true;return true},releaseLock:()=>{assert(held);held=false}})},
 Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(a,v)=>[...crypto.createHash('sha256').update(v).digest()],getUuid:()=>`uuid-${++serial}`}});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.readAll_=name=>name==='USERS'?users.map(x=>({...x})):[];
ctx.findObj_=(name,id)=>name==='USERS'?users.find(u=>u.id===id):null;
ctx.hashPassword_=p=>'hash:'+p;ctx.getSettingsObj_=()=>({});ctx.appInfo_=()=>({});ctx.nowStr_=()=> '2026-01-01 00:00:00';
ctx.updateObj_=(name,id,patch)=>{assert(held);Object.assign(users.find(u=>u.id===id),patch)};
ctx.logActivity_=(sess,action,mod,detail)=>logs.push({sess,action,detail});
const login=(username,password)=>ctx.api({action:'login',payload:{username,password}});
let unknown=login('nobody@example.test','wrong');assert.equal(unknown.ok,false);assert.equal(props.size,0,'unknown names do not consume persistent properties');
assert(!JSON.stringify(logs).includes('nobody@example.test'),'unknown login value is not written into the audit log');
for(let i=0;i<5;i++)assert.equal(login(i%2?'op@example.test':'operator','wrong').ok,false);
assert.equal(props.size,1,'both aliases share a durable account counter');
cache.clear();assert.equal(login('op@example.test','abcdef').ok,false,'cache eviction does not reset account lock');
clock+=15*60*1000;let valid=login('operator','abcdef');assert.equal(valid.ok,true,valid.error);assert.equal(props.size,0,'successful login clears account guard');
assert.equal(valid.data.user.password_hash,undefined,'password hash is not exposed');
assert.equal(login('operator','wrong').error,login('nobody@example.test','wrong').error,'unknown and wrong credentials use the same message');
unavailable=true;assert.equal(login('operator','abcdef').ok,false,'lock failure does not bypass protection');unavailable=false;assert.equal(held,false);
for(let i=0;i<4;i++)login('operator','wrong');assert.equal(login('operator','abcdef').ok,false);
ctx.requireSession_=()=>({userId:'admin',username:'admin',role:'SUPER_ADMIN',permissions:[]});
const reset=ctx.api({action:'resetUserPassword',payload:{id:'u1',password:'newpass'}});assert.equal(reset.ok,true,reset.error);
assert.equal(props.size,0,'admin password reset clears account guard');assert.equal(login('op@example.test','newpass').ok,true);
// Reset requests share the per-account throttle across username and email.
let notifications=0;ctx.todayStr_=()=> '2026-01-01';
ctx.insertObj_=(name)=>{assert(held);if(name==='NOTIFIKASI')notifications++};
let rr=ctx.api({action:'requestPasswordReset',payload:{username:'operator'}});assert.equal(rr.ok,true,rr.error);
rr=ctx.api({action:'requestPasswordReset',payload:{username:'op@example.test'}});assert.equal(rr.ok,true,rr.error);
assert.equal(notifications,1,'aliases cannot flood reset notifications');
const countProperties=props.size;
rr=ctx.api({action:'requestPasswordReset',payload:{username:'unknown@example.test'}});
assert.equal(rr.ok,true);assert.equal(props.size,countProperties,'unknown reset names do not fill persistent storage');
clock+=15*60*1000;rr=ctx.api({action:'requestPasswordReset',payload:{username:'operator'}});assert.equal(rr.ok,true);assert.equal(notifications,2,'reset request allowed after cooldown');
// Operators can use all modules without editing legacy permission lists.
const data={PEGAWAI:[{id:'p1',nama_lengkap:'Contoh',foto_file_id:'private-photo',foto_thumb_id:'private-thumb'}],FOTO_PEGAWAI:[{pegawai_id:'p1'}],ARSIP_DOKUMEN:[{pegawai_id:'p1'}],LOG_AKTIVITAS:[{username:'secret-admin',aksi:'EDIT_PENGGUNA',modul:'PENGGUNA',detail:'secret-admin admin-secret-id',created_at:'2026-01-01'}]};
users.push({id:'admin-secret-id',username:'secret-admin',email:'admin@example.test',nama_lengkap:'Pengelola',status:'AKTIF',password_hash:'hash:secret',salt:'s',role:'SUPER_ADMIN',permissions:'[]'});
users.push({id:'u2',username:'otheroperator',nama_lengkap:'Operator lain',status:'AKTIF',password_hash:'hash:oldpass',salt:'s',role:'OPERATOR',permissions:'[]'});
ctx.readAll_=name=>name==='USERS'?users.map(x=>({...x})):(data[name]||[]);
ctx.requireSession_=()=>({userId:'u1',username:'operator',role:'OPERATOR',permissions:[]});
let list=ctx.api({action:'listPegawai',payload:{}});assert.equal(list.ok,true,list.error);
assert.equal(list.data.rows[0].foto_thumb_id,'private-thumb');assert.equal(list.data.rows[0].total_foto,1);assert.equal(list.data.rows[0].total_dokumen,1);
assert.equal(ctx.api({action:'listFoto',payload:{pegawaiId:'p1'}}).ok,true,'operator can list photos with no module flags');
let visible=ctx.api({action:'listUsers',payload:{}});assert.equal(visible.ok,true,visible.error);
assert.deepEqual(Array.from(visible.data.rows,u=>u.id),['u1','u2']);assert(!JSON.stringify(visible).includes('secret-admin'));
const protectedBefore=JSON.stringify(users.find(u=>u.id==='admin-secret-id'));
const edit=(id,role='OPERATOR')=>({id,data:{username:'changed',nama_lengkap:'Contoh',role,status:'AKTIF',password:'changedpass',permissions:[]}});
for(const [action,payload] of [['saveUser',edit('admin-secret-id')],['toggleUserStatus',{id:'admin-secret-id'}],['resetUserPassword',{id:'admin-secret-id',password:'changedpass'}]]){
 const result=ctx.api({action,payload});assert.equal(result.ok,false,action+' must reject privileged target');assert.equal(JSON.stringify(users.find(u=>u.id==='admin-secret-id')),protectedBefore);
}
assert.equal(ctx.api({action:'saveUser',payload:edit('u1','SUPER_ADMIN')}).ok,false,'operator cannot elevate own role');
assert.equal(ctx.api({action:'saveUser',payload:edit('', 'SUPER_ADMIN')}).ok,false,'operator cannot create privileged account');
let result=ctx.api({action:'resetUserPassword',payload:{id:'u2',password:'newpass'}});assert.equal(result.ok,true,result.error);
assert.equal(users.find(u=>u.id==='u2').password_hash,'hash:newpass','operator can manage another operator');
for(const action of ['createBackup','listBackup','restoreBackup'])assert.equal(ctx.api({action,payload:{}}).ok,false,'backup operations remain privileged');
let log=ctx.api({action:'listLog',payload:{}});assert.equal(log.ok,true,log.error);assert(!JSON.stringify(log).includes('secret-admin'));assert(!JSON.stringify(log).includes('admin-secret-id'));
// Audit records are anonymised for operator views and left intact for admins.
data.RIWAYAT_REVISI=[{id:'r1',pegawai_id:'p1',dokumen_tipe:'ARSIP',aksi:'EDIT',oleh:'secret-admin',keterangan:'admin-secret-id',created_at:'2026-01-01'}];
ctx.findObj_=(name,id)=>name==='USERS'?users.find(u=>u.id===id):(data[name]||[]).find(r=>r.id===id);
let profile=ctx.api({action:'getPegawaiDetail',payload:{pegawaiId:'p1'}});assert.equal(profile.ok,true,profile.error);
assert(!JSON.stringify(profile.data.pegawai.revisi).includes('secret-admin'));assert(!JSON.stringify(profile.data.pegawai.revisi).includes('admin-secret-id'));
let report=ctx.api({action:'getLaporan',payload:{tipe:'riwayat_perubahan'}});assert.equal(report.ok,true,report.error);
assert(!JSON.stringify(report).includes('secret-admin'));assert(!JSON.stringify(report).includes('admin-secret-id'));
ctx.requireSession_=()=>({userId:'admin-secret-id',username:'secret-admin',role:'SUPER_ADMIN',permissions:[]});
visible=ctx.api({action:'listUsers',payload:{}});assert.equal(visible.data.rows.length,3,'super admin can manage own account');
log=ctx.api({action:'listLog',payload:{}});assert(JSON.stringify(log).includes('secret-admin'),'super admin sees original audit data');
console.log('Login and operator account protection checks passed (stubbed services).');
