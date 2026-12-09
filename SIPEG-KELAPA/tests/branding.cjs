// Branding and legacy compatibility checks with Google-service stubs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let settings={APP_NAME:'SIPEG KELAPA'};
const ctx=vm.createContext({Utilities:{DigestAlgorithm:{SHA_256:'SHA_256'},Charset:{UTF_8:'UTF_8'},computeDigest:(alg,s)=>[...crypto.createHash('sha256').update(s).digest()]}});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
ctx.getSettingsObj_=()=>({...settings});
let info=ctx.appInfo_();assert.equal(info.APP_NAME,'SANTAN KELAPA');assert.equal(info.APP_FULL,'Sistem Administrasi dan Notifikasi Tata Kelola Kepegawaian Kelapa');
assert.equal(settings.APP_NAME,'SIPEG KELAPA','legacy setting is not overwritten');
settings={};assert.equal(ctx.appInfo_().APP_NAME,'SANTAN KELAPA');
settings={APP_NAME:'Nama Khusus'};assert.equal(ctx.appInfo_().APP_NAME,'Nama Khusus','custom backend name is retained');
// Existing password hashes using the historic fallback pepper must still match.
settings={};const expected=crypto.createHash('sha256').update('salt::secret::sipeg-kelapa').digest('hex');
assert.equal(ctx.hashPassword_('secret','salt'),expected);
assert.equal(vm.runInContext('ROOT_FOLDER_NAME',ctx),'ARSIP DIGITAL KEPEGAWAIAN KELURAHAN KELAPA','existing Drive root remains unchanged');
// Existing snapshots have the same schemas and may carry the old app name.
const schemas=vm.runInContext('SCHEMAS',ctx), excluded=Array.from(vm.runInContext('RESTORE_EXCLUDED',ctx));
const old={app:'SIPEG KELAPA',sheets:{}};for(const [name,cols] of Object.entries(schemas))if(!excluded.includes(name))old.sheets[name]={cols:[...cols],rows:[]};
assert(ctx.validateRestoreDump_(old).includes('PEGAWAI'));
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8');
assert(html.includes('<title>SANTAN KELAPA</title>'));assert(html.includes('Sistem Administrasi dan Notifikasi Tata Kelola Kepegawaian Kelapa'));
const icon=html.match(/\.brand-mark\{[^}]*background-image:url\(data:image\/png;base64,([A-Za-z0-9+/=]+)\)/);assert(icon,'brand icon embedded locally in HTML');
assert.equal(Buffer.from(icon[1],'base64').subarray(0,8).toString('hex'),'89504e470d0a1a0a');
assert(html.includes('class="logo brand-mark"') && html.includes('class="brand-mark sidebar-mark"'),'same image shown on login and in menu');
assert(!html.includes('bi-bank2'),'old bank icons replaced');
assert(html.includes('laporan-santan.pdf')&&html.includes('laporan-santan.xlsx')&&html.includes('laporan-santan.csv'));
// Apps Script ignores favicon tags in the iframe: doGet must configure the
// host page, while a favicon failure must never prevent the app from opening.
let favicon='',broken=false, calls=[];
const out={setTitle(v){calls.push(['title',v]);return this},addMetaTag(k,v){calls.push(['meta',k,v]);return this},setFaviconUrl(v){favicon=v;if(broken)throw Error('rejected');return this}};
ctx.HtmlService={createTemplateFromFile(name){assert.equal(name,'index');return {evaluate(){return out}}}};
assert.equal(ctx.doGet({}),out);assert.equal(favicon,'https://raw.githubusercontent.com/dharmawantoxi/Aplikasi-Android/f485ec8f6f0c999ac2e9df36f221cbe7fbecc4f1/SIPEG-KELAPA/Windows/santan-icon.png');
assert(calls.some(x=>x[0]==='title'&&x[1]==='SANTAN KELAPA'));assert(calls.some(x=>x[0]==='meta'&&x[1]==='viewport'));
broken=true;assert.equal(ctx.doGet({}),out,'invalid favicon never blocks the web app');
const setup=fs.readFileSync('SIPEG-KELAPA/setup.gs','utf8');assert(setup.includes("createMenu('SANTAN KELAPA')"));
const ps=fs.readFileSync('SIPEG-KELAPA/Windows/launcher.ps1','utf8');assert(ps.includes("Join-Path $env:LOCALAPPDATA 'SIPEG-KELAPA'"),'reuse old Windows URL configuration');
assert(ps.includes("'SANTAN KELAPA.lnk'"));assert(ps.includes("'SIPEG-KELAPA.bat'"),'legacy launch file remains supported');
console.log('SANTAN branding and compatibility checks passed (stubbed services).');
