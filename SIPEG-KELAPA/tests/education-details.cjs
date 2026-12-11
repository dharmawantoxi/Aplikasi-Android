// Education information and metadata editing, using a fake Apps Script bridge.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const wait=()=>new Promise(r=>setTimeout(r,100));
const person={id:'p1',nama_lengkap:'Contoh',nama_gelar:'Contoh',nip:'123',jenis_kepegawaian:'PNS',foto_list:[],dokumen:[{id:'d1',nama_dokumen:'Ijazah S1',kategori:'06_PENDIDIKAN',sub_kategori:'Ijazah',nomor_dokumen:'',tanggal_dokumen:'31/12/2020',keterangan:'',drive_file_id:'file1'}],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
const pending=[],calls=[];let confirmation=false;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){calls.push(req);
  if(req.action==='updateDokumenMeta'){pending.push({req,ok,fail});return}
  let data={};if(req.action==='login')data={token:'t',user:{nama:'Operator',role:'OPERATOR'}};
  if(req.action==='getDashboard')data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};
  if(req.action==='listPegawai')data={rows:[person]};if(req.action==='getPegawaiDetail')data={pegawai:person};
  setTimeout(()=>ok({ok:true,data}),0);
 }});w.google={script:{run:bridge()}};w.confirm=()=>confirmation;
}});
const w=dom.window,d=w.document;
function click(sel){const el=d.querySelector(sel);assert(el,sel);el.click()}
function input(sel,value){const el=d.querySelector(sel);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}))}
function submit(){const f=d.querySelector('#form');f.dispatchEvent(new w.SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:f.querySelector('button:not([type])')}))}
(async()=>{
 d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='p';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();click('[data-page=pegawai]');await wait();click('[data-action=profile]');await wait();click('[data-action=profileTab][data-id="7"]');
 let pane=d.querySelector('#profilePane');assert(pane.textContent.includes('Ijazah S1'));assert(pane.textContent.includes('Nomor dokumen'));assert(pane.textContent.includes('31/12/2020'));assert(pane.textContent.includes('Belum terhubung ke riwayat'));assert(!pane.textContent.includes('Belum ada data.'),'no misleading empty table when a document exists');assert(pane.textContent.includes('Riwayat Pendidikan dan Dokumen'));assert(pane.querySelector('[data-action=preview]'));assert(pane.querySelector('[data-action=profileEditDoc][data-id=d1]'));
 click('[data-action=profileEditDoc][data-id=d1]');assert.equal(d.querySelector('[name=tanggal_dokumen]').value,'','invalid legacy date is not silently converted');assert(d.querySelector('#form').textContent.includes('Tanggal lama tidak dapat ditampilkan'));input('[name=nomor_dokumen]','IJZ/2026/001');input('[name=keterangan]','S1 Ekonomi');click('#cancel');assert(d.querySelector('#form'),'declining discard preserves input');submit();assert.equal(pending.length,1);assert.equal(pending[0].req.payload.id,'d1');assert.equal(pending[0].req.payload.nomor_dokumen,'IJZ/2026/001');assert(!('tanggal_dokumen' in pending[0].req.payload),'untouched legacy date is not cleared');assert(!('kategori' in pending[0].req.payload));assert(!('pegawaiId' in pending[0].req.payload));submit();click('#closeModal');assert.equal(pending.length,1,'in-flight save blocks duplicates and close');
 pending[0].ok({ok:false,error:'Gagal simpan'});await wait();assert.equal(d.querySelector('[name=nomor_dokumen]').value,'IJZ/2026/001');assert(!d.querySelector('[name=nomor_dokumen]').disabled);submit();assert.equal(pending.length,2);Object.assign(person.dokumen[0],{nomor_dokumen:'IJZ/2026/001',keterangan:'S1 Ekonomi'});pending[1].ok({ok:true,data:{}});await wait();assert.equal(d.querySelector('[aria-selected=true]').dataset.id,'7');pane=d.querySelector('#profilePane');assert(pane.textContent.includes('IJZ/2026/001'));assert(pane.textContent.includes('S1 Ekonomi'));assert(pane.textContent.includes('31/12/2020'));assert.equal(person.dokumen[0].drive_file_id,'file1');
 click('[data-action=profileEditDoc][data-id=d1]');submit();await wait();assert.equal(pending.length,2,'no edits do not call API');assert(d.querySelector('[data-action=profileTab][data-id="7"]'));
 click('[data-action=profileEditDoc][data-id=d1]');input('[name=tanggal_dokumen]','2020-12-31');submit();assert.equal(pending.at(-1).req.payload.tanggal_dokumen,'2020-12-31');person.dokumen[0].tanggal_dokumen='2020-12-31';pending.at(-1).ok({ok:true,data:{}});await wait();assert(d.querySelector('#profilePane').textContent.includes('2020-12-31'));
 click('[data-action=profileEditDoc][data-id=d1]');input('[name=tanggal_dokumen]','');submit();assert.equal(pending.at(-1).req.payload.tahun,'');person.dokumen[0].tanggal_dokumen='';pending.at(-1).ok({ok:true,data:{}});await wait();
 person.riwayat_pendidikan.push({id:'r1',jenjang:'S1',institusi:'Universitas Contoh',program_studi:'Ekonomi',tahun_lulus:'2020',nomor_ijazah:'NO-123'});click('[data-action=profileTab][data-id="7"]');pane=d.querySelector('#profilePane');assert(pane.textContent.includes('Universitas Contoh'));assert(pane.textContent.includes('NO-123'));assert(pane.textContent.includes('Belum terhubung ke riwayat'),'legacy document remains visible until explicitly linked');
 w.close();console.log('Education details and profile metadata editing checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);process.exitCode=1;w.close()});
