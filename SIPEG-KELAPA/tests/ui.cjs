// DOM smoke tests using a stubbed Apps Script bridge; no Google services are contacted.
// Install jsdom@26.1.0 (see tests/package.json) before running.
const assert = require('assert');
const fs = require('fs');
const { JSDOM } = require('jsdom');
const calls = [], exportedRows = [], pdfLines = [];
const p = {id:'p1',nama_lengkap:'Pegawai Contoh',nama_gelar:'Pegawai Contoh',nip:'111111111111111111',pangkat:'Penata',golongan:'III/a',jabatan:'Staf',unit_kerja:'Kelurahan',status_pegawai:'AKTIF',jenis_kepegawaian:'PNS',foto_list:[],dokumen:[],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
const replies = {
 login:()=>({token:'t',user:{nama:'Admin',role:'SUPER_ADMIN',permissions:[]}}),
 getDashboard:()=>({tanggal:'2026-01-01',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]}),
 listPegawai:()=>({rows:[p,...Array.from({length:11},(_,i)=>({...p,id:'q'+i,nama_lengkap:'Pegawai '+i}))]}), getPegawaiDetail:()=>({pegawai:p}),
 listDokumen:()=>({rows:[{id:'d1',pegawai_nama:'Pegawai Contoh',nama_dokumen:'SK',kategori:'01_IDENTITAS',status:'MENUNGGU',drive_file_id:'f1'}]}), listPegawaiOptions:()=>({rows:[p]}),listKategori:()=>({kategori:[{kode:'01_IDENTITAS',label:'Identitas',sub:[]}]}),
 listUsers:()=>({rows:[{id:'u1',username:'operator',nama_lengkap:'Operator',role:'OPERATOR',status:'AKTIF',permissions_parsed:['PEGAWAI','VERIFIKASI','PERSETUJUAN']}]}),saveUser:()=>({}),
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
 const userForm=document.querySelector('#form');
 userForm.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:userForm.querySelector('button:not([type])')}));await delay();
 const changedUser=calls.find(c=>c.action==='saveUser');
 assert(changedUser.payload.data.permissions.includes('VERIFIKASI'),'preserve existing hidden permissions');
 assert(changedUser.payload.data.permissions.includes('PERSETUJUAN'),'preserve existing hidden permissions');
 click(document.querySelector('[data-page=laporan]'));await delay();
 assert(!document.querySelector('#reportType option[value=rekap_terverifikasi]'),'verification report option removed');
 click(document.querySelector('[data-action=report]'));await delay();
 click(document.querySelector('[data-action=xlsx]'));await delay();
 assert.equal(exportedRows[1][0],'=1+1','Excel value is plain text, not a formula object');
 assert.equal(exportedRows[1][1],'111111111111111111','Excel NIP remains a string');
 click(document.querySelector('[data-action=pdf]'));await delay();
 assert(pdfLines.includes('saved'),'PDF export invokes save');
 dom.window.close();console.log('UI DOM smoke tests passed.');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
