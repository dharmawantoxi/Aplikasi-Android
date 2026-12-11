// Profile displays existing and newly uploaded documents, using a fake bridge.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const wait=()=>new Promise(r=>setTimeout(r,100));
const person={id:'p1',nama_lengkap:'Contoh',nama_gelar:'Contoh',nip:'123',jenis_kepegawaian:'PNS',foto_list:[],dokumen:[
 {id:'dip',nama_dokumen:'Ijazah S1',kategori:'06_PENDIDIKAN',sub_kategori:'Ijazah',drive_file_id:'file1'},
 {id:'custom',nama_dokumen:'Ijazah lain',kategori:'CUSTOM',drive_file_id:'file2'},
 {id:'kp',nama_dokumen:'SK Pangkat',kategori:'03_KEPANGKATAN',drive_file_id:'file3'},
 {id:'kgb',nama_dokumen:'SK KGB',kategori:'04_KENAIKAN_GAJI_BERKALA',drive_file_id:'file4'},
 {id:'jab',nama_dokumen:'SK Mutasi',kategori:'05_JABATAN_DAN_MUTASI',drive_file_id:'file5'},
 {id:'training',nama_dokumen:'Sertifikat',kategori:'07_DIKLAT_DAN_SERTIFIKAT',drive_file_id:'file6'}
],e_kinerja:[{id:'e',nama_dokumen:'Ekin',drive_file_id:'filee'}],skp:[{id:'s',nama_dokumen:'SKP',drive_file_id:'files'}],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
const cats=[{kode:'06_PENDIDIKAN',label:'Pendidikan',sub:['Ijazah']}],calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){calls.push(req);let data={};
  switch(req.action){
   case 'login':data={token:'t',user:{nama:'Operator',role:'OPERATOR'}};break;
   case 'getDashboard':data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};break;
   case 'listPegawai':data={rows:[person]};break;
   case 'getPegawaiDetail':data={pegawai:person};break;
   case 'listKategori':data={kategori:cats};break;
   case 'uploadDokumen':{const p=req.payload;assert.equal(p.pegawaiId,'p1');person.dokumen.push({id:'new',nama_dokumen:p.nama_dokumen,kategori:p.kategori,sub_kategori:p.sub_kategori,drive_file_id:'filenew'});break;}
   default:throw Error('Unexpected: '+req.action);
  }
  setTimeout(()=>ok({ok:true,data}),0);
 }});w.google={script:{run:bridge()}};
}});
const w=dom.window,d=w.document;w.documentFileData=async()=>({nama:'ijazah.pdf',mime:'application/pdf',data:'JVBERg=='});
function click(sel){const el=d.querySelector(sel);assert(el,sel);el.click()}
(async()=>{
 d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='p';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();click('[data-page=pegawai]');await wait();click('[data-action=profile]');await wait();
 const all=d.querySelector('#profileAllDocuments');assert(all.textContent.includes('Ijazah S1'));assert(all.textContent.includes('Ijazah lain'));assert(all.textContent.includes('Ekin'));assert(all.textContent.includes('SKP'));assert(all.querySelector('[data-action=preview][data-id=file1]'));assert(all.querySelector('[data-action=download][data-id=file1]'));assert(all.querySelector('[data-action=profileDeleteDoc][data-id="ekinerja|e"]'));
 for(const [tab,name,file] of [['4','SK Pangkat','file3'],['5','SK KGB','file4'],['6','SK Mutasi','file5'],['7','Ijazah S1','file1'],['8','Sertifikat','file6']]){
  click(`[data-action=profileTab][data-id="${tab}"]`);let pane=d.querySelector('#profilePane');assert(pane.textContent.includes(name));assert(pane.querySelector(`[data-action=preview][data-id=${file}]`));assert(pane.textContent.includes('Belum terhubung ke riwayat'));
 }
 click('[data-action=profileTab][data-id="7"]');assert(!d.querySelector('#profilePane').textContent.includes('Ijazah lain'),'custom category is not guessed as education');
 click('[data-action=profileUpload][data-id=arsip]');await wait();d.querySelector('#form [name=nama_dokumen]').value='Ijazah baru';const category=d.querySelector('#form [name=kategori]');category.value='06_PENDIDIKAN';category.dispatchEvent(new w.Event('change',{bubbles:true}));d.querySelector('#form [name=sub_kategori]').value='Ijazah';
 const form=d.querySelector('#form');form.dispatchEvent(new w.SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:form.querySelector('button:not([type])')}));await wait();await wait();
 assert.equal(d.querySelector('[aria-selected=true]').dataset.id,'7');assert(d.querySelector('#profilePane').textContent.includes('Ijazah baru'));assert.equal(person.riwayat_pendidikan.length,0,'upload does not fabricate education history');assert(d.querySelector('[data-action=profileDeleteDoc][data-id="arsip|new"]'));
 click('[data-action=profileTab][data-id="0"]');assert(d.querySelector('#profileAllDocuments').textContent.includes('Ijazah baru'));
 w.close();console.log('Profile document visibility and refresh checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);process.exitCode=1;w.close()});
