// DOM smoke tests using a stubbed Apps Script bridge; no Google services are contacted.
// Install jsdom@26.1.0 (see tests/package.json) before running.
const assert = require('assert');
const fs = require('fs');
const { JSDOM } = require('jsdom');
const calls = [], exportedRows = [], pdfLines = [];
const p = {id:'p1',nama_lengkap:'Pegawai Contoh',nama_gelar:'Pegawai Contoh',nip:'111111111111111111',pangkat:'Penata',golongan:'III/a',jabatan:'Staf',unit_kerja:'Kelurahan',status_pegawai:'AKTIF',jenis_kepegawaian:'PNS',foto_list:[],dokumen:[],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
let signedIn={nama:'Admin',role:'SUPER_ADMIN',permissions:[]};
const operator={id:'u1',username:'operator',nama_lengkap:'Operator',role:'OPERATOR',status:'AKTIF',permissions_parsed:['PEGAWAI','FOTO','VERIFIKASI','PERSETUJUAN','PENGATURAN']};
const replies = {
 login:()=>({token:'t',user:signedIn}),
 getDashboard:()=>({tanggal:'2026-01-01',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]}),
 listPegawai:()=>({rows:[p,...Array.from({length:11},(_,i)=>({...p,id:'q'+i,nama_lengkap:'Pegawai '+i,jenis_kepegawaian:i===0?'PPPK':i===1?'PPPK Penuh Waktu':i===2?'PPPK Paruh Waktu':'PNS'}))]}), getPegawaiDetail:()=>({pegawai:p}),
 listDokumen:()=>({rows:[{id:'d1',pegawai_nama:'Pegawai Contoh',nama_dokumen:'SK',kategori:'01_IDENTITAS',status:'MENUNGGU',drive_file_id:'f1'}]}), listPegawaiOptions:()=>({rows:[p]}),listKategori:()=>({kategori:[{kode:'01_IDENTITAS',label:'Identitas',sub:[]}]}),
 listUsers:()=>({rows:[operator]}),saveUser:(payload)=>{operator.permissions_parsed=[...payload.data.permissions];return {}},
 saveRiwayat:()=>({}), savePenilaian:()=>({}), logout:()=>({}), getLaporan:()=>({judul:'Daftar',columns:['Nama','NIP'],rows:[['=1+1','111111111111111111']]})
};
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(window){
  let success, failure;
  window.google={script:{run:{withSuccessHandler(fn){success=fn;return this},withFailureHandler(fn){failure=fn;return this},api(request){calls.push(request);setTimeout(()=>{try{const handler=replies[request.action];if(!handler)throw Error('No mock for '+request.action);success({ok:true,data:handler(request.payload)})}catch(e){failure(e)}},0)}}}};
  window.confirm=()=>true;
  window.HTMLAnchorElement.prototype.click=function(){};
  window.URL.createObjectURL=()=> 'blob:mock'; window.URL.revokeObjectURL=()=>{};
  window.ExcelJS={Workbook:class {constructor(){this.xlsx={writeBuffer:async()=>new Uint8Array([1,2,3])}} addWorksheet(){return {addRow:r=>exportedRows.push(r),getRow:()=>({}),columns:[]}}}};
  window.jspdf={jsPDF:class {setFontSize(){} text(t){pdfLines.push(t)} splitTextToSize(t){return [t]} addPage(){} save(){pdfLines.push('saved')}}};
}});
const {document, Event, MouseEvent, SubmitEvent}=dom.window;
const delay=()=>new Promise(r=>setTimeout(r,30));
const click=el=>{assert(el,'expected UI element');el.dispatchEvent(new MouseEvent('click',{bubbles:true}));};
(async()=>{
 document.querySelector('[name=username]').value='admin';document.querySelector('[name=password]').value='password';
 document.querySelector('#loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await delay();
 assert(!document.querySelector('#app').classList.contains('hidden'),'login shows app');
 assert(!document.querySelector('#main').textContent.includes('Dokumen Belum Diverifikasi'),'dashboard hides verification workflow');
 click(document.querySelector('[data-page=pegawai]'));await delay();
 assert(document.querySelector('#main').textContent.includes('Pegawai Contoh'));
 assert(document.querySelector('#pager').textContent.includes('12 pegawai'),'pagination count');
 const filter=document.querySelector('#jenisFilter');
 assert.deepEqual([...filter.options].map(o=>o.value),['','PNS','PPPK Penuh Waktu','PPPK Paruh Waktu','PPPK']);
 filter.value='PPPK Paruh Waktu';filter.dispatchEvent(new Event('input',{bubbles:true}));
 assert(document.querySelector('#pager').textContent.includes('1 pegawai'));
 filter.value='';filter.dispatchEvent(new Event('input',{bubbles:true}));
 click(document.querySelector('[data-action=addPeg]'));
 assert.deepEqual([...document.querySelector('#form [name=jenis_kepegawaian]').options].map(o=>o.value),['','PNS','PPPK Penuh Waktu','PPPK Paruh Waktu']);
 const jenis=document.querySelector('#form [name=jenis_kepegawaian]');
 const visible=n=>!document.querySelector('#form [name='+n+']').closest('div').classList.contains('hidden');
 assert(visible('tmt_pns'));assert(!visible('tmt_pppk_mulai'));assert(visible('tmt_jabatan'));
 document.querySelector('#form [name=tmt_pns]').value='2020-01-01';
 for(const type of ['PPPK Penuh Waktu','PPPK Paruh Waktu']){
   jenis.value=type;jenis.dispatchEvent(new Event('change',{bubbles:true}));
   assert(!visible('tmt_cpns'));assert(!visible('tmt_pns'));assert(!visible('tmt_pangkat_terakhir'));
   assert(visible('tmt_pppk_mulai'));assert(visible('tmt_pppk_akhir'));assert(visible('tmt_jabatan'));
 }
 document.querySelector('#form [name=tmt_pppk_mulai]').value='2026-01-01';
 jenis.value='PNS';jenis.dispatchEvent(new Event('change',{bubbles:true}));
 const data=new dom.window.FormData(document.querySelector('#form'));
 assert.equal(data.get('tmt_pns'),'2020-01-01');assert.equal(data.get('tmt_pppk_mulai'),'2026-01-01','hidden field retained');

 click(document.querySelector('#closeModal'));
 click(document.querySelector('[data-action=editPeg][data-id=q0]'));
 assert.equal(document.querySelector('#form [name=jenis_kepegawaian]').value,'PPPK','legacy value kept on edit');
 assert(document.querySelector('#form [name=jenis_kepegawaian]').selectedOptions[0].textContent.includes('Data lama'));
 click(document.querySelector('#closeModal'));

 click(document.querySelector('#next'));assert(document.querySelector('#pager').textContent.includes('2 / 2'));
 click(document.querySelector('#prev'));
 click(document.querySelector('[data-action=profile]'));await delay();
 assert.equal(document.querySelectorAll('[data-action=profileTab]').length,16,'16 profile tabs');
 click(document.querySelector('[data-action=profileTab][data-id="5"]'));
 assert(document.querySelector('#profilePane').textContent.includes('Tambah'));
 click(document.querySelector('[data-action=newHistory][data-id=KGB]'));
 document.querySelector('[name=gaji_pokok]').value='3500000';
 document.querySelector('[name=nomor_sk]').value='SK CONTOH';
 document.querySelector('[name=tmt_kgb]').value='2026-01-01';
 const form=document.querySelector('#form');
 form.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:form.querySelector('button[type=submit],button:not([type])')}));await delay();
 const saved=calls.find(c=>c.action==='saveRiwayat');
 assert(saved,'history save request');assert.equal(saved.payload.data.pegawai_id,'p1');assert.equal(saved.payload.data.tmt_kgb,'2026-01-01');
 assert.equal(document.querySelectorAll('[data-action=profileTab]').length,16,'returns to profile after save');
 click(document.querySelector('[data-action=profileTab][data-id="11"]'));
 click(document.querySelector('[data-action=newPenilaian]'));
 assert(document.querySelector('[name=tahun]'));
 click(document.querySelector('#closeModal'));
 assert(!document.querySelector('[data-page=verifikasi]'),'verification menu removed');
 assert(!document.querySelector('[data-page=persetujuan]'),'approval menu removed');
 click(document.querySelector('[data-page=arsip]'));await delay();
 assert(document.querySelector('[data-action=preview]'),'archives remain accessible');
 assert(!document.querySelector('#main').textContent.includes('MENUNGGU'),'legacy verification status not shown');
 click(document.querySelector('[data-action=upload]'));await delay();
 assert(!document.querySelector('[name=sinkron_kgb]'),'unusable verification-dependent KGB option removed');
 click(document.querySelector('#closeModal'));
 click(document.querySelector('[data-page=pengguna]'));await delay();click(document.querySelector('[data-action=editUser]'));
 assert(!document.querySelector('[name=permission][value=VERIFIKASI]'),'legacy permissions hidden');
 assert(document.querySelector('[name=permission][value=FOTO]').checked,'existing photo permission shown checked');
 const submitUser=async()=>{const form=document.querySelector('#form');form.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:form.querySelector('button:not([type])')}));await delay()};
 await submitUser();
 let changedUser=calls.filter(c=>c.action==='saveUser').at(-1);
 assert(changedUser.payload.data.permissions.includes('FOTO'),'existing photo permission retained on edit');
 assert(changedUser.payload.data.permissions.includes('VERIFIKASI'),'preserve existing hidden permissions');
 assert(changedUser.payload.data.permissions.includes('PERSETUJUAN'),'preserve existing hidden permissions');
 assert(changedUser.payload.data.permissions.includes('PENGATURAN'),'preserve other existing hidden permissions');
 click(document.querySelector('[data-action=editUser]'));
 document.querySelector('[name=permission][value=FOTO]').checked=false;await submitUser();
 changedUser=calls.filter(c=>c.action==='saveUser').at(-1);
 assert(!changedUser.payload.data.permissions.includes('FOTO'),'admin can revoke photo permission');
 click(document.querySelector('[data-action=editUser]'));
 assert(!document.querySelector('[name=permission][value=FOTO]').checked,'revoked photo permission remains unchecked');
 document.querySelector('[name=permission][value=FOTO]').checked=true;await submitUser();
 changedUser=calls.filter(c=>c.action==='saveUser').at(-1);
 assert(changedUser.payload.data.permissions.includes('FOTO'),'admin can grant photo permission');
 click(document.querySelector('[data-action=addUser]'));
 assert(!document.querySelector('[name=permission][value=FOTO]').checked,'new operator is not automatically granted photo');
 click(document.querySelector('#closeModal'));
 click(document.querySelector('[data-page=laporan]'));await delay();
 assert(!document.querySelector('#reportType option[value=rekap_terverifikasi]'),'verification report option removed');
 click(document.querySelector('[data-action=report]'));await delay();
 click(document.querySelector('[data-action=xlsx]'));await delay();
 assert.equal(exportedRows[1][0],'=1+1','Excel value is plain text, not a formula object');
 assert.equal(exportedRows[1][1],'111111111111111111','Excel NIP remains a string');
 click(document.querySelector('[data-action=pdf]'));await delay();
 assert(pdfLines.includes('saved'),'PDF export invokes save');
 // The account that logs in, not the employee whose profile is open, determines access.
 click(document.querySelector('#logout'));await delay();
 async function loginOperator(perms){signedIn={nama:'Operator',role:'OPERATOR',permissions:perms};document.querySelector('[name=username]').value='operator';document.querySelector('[name=password]').value='password';document.querySelector('#loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await delay();click(document.querySelector('[data-action=profile]'));await delay();click(document.querySelector('[data-action=profileTab][data-id="2"]'))}
 await loginOperator(['PEGAWAI']);
 assert(document.querySelector('#profilePane').textContent.includes('Modul foto tidak diizinkan'));
 assert(!document.querySelector('[data-action=photo]'),'upload hidden without photo permission');
 click(document.querySelector('#closeModal'));click(document.querySelector('#logout'));await delay();
 await loginOperator(['PEGAWAI','FOTO']);
 assert(!document.querySelector('#profilePane').textContent.includes('Modul foto tidak diizinkan'));
 assert(document.querySelector('[data-action=photo]'),'upload visible with photo permission');
 dom.window.close();console.log('UI DOM smoke tests passed.');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
