// Exercise selection, custom input and preservation through real form submissions.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const calls=[];
const person={id:'p1',nama_lengkap:'Nama',jenis_kepegawaian:'PNS',status_pegawai:'AKTIF',agama:'Agama lama "<&',pangkat:'__SANTAN_MANUAL__',foto_list:[],dokumen:[],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
const cat=[{kode:'A',label:'Identitas',sub:['KTP','KK']},{kode:'B',label:'Pendidikan',sub:['Ijazah']}];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){calls.push(req);let data={};
 if(req.action==='listKategori')data={kategori:cat};
 if(req.action==='listPegawaiOptions')data={rows:[person]};
 if(req.action==='getPegawaiDetail')data={pegawai:person};
 if(req.action.startsWith('save')||req.action==='updateDokumenMeta'||req.action.startsWith('upload'))return setTimeout(()=>ok({ok:false,error:'uji gagal'}),0);
 setTimeout(()=>ok({ok:true,data}),0);
 }});w.google={script:{run:bridge()}};w.confirm=()=>false;
}});
const w=dom.window,d=w.document, wait=()=>new Promise(r=>setTimeout(r,100));
function sel(name){return d.querySelector(`#form [name="${name}"]`)}
function change(name,value){const el=sel(name);assert(el,name);el.value=value;el.dispatchEvent(new w.Event('change',{bubbles:true}))}
function manual(name,value){const el=sel(name);change(name,el.dataset.sentinel);let input=sel(name+'__custom');assert(!input.disabled&&!input.classList.contains('hidden'));input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}))}
function submit(){let f=d.querySelector('#form');f.dispatchEvent(new w.SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:f.querySelector('button:not([type])')}))}
function payload(action){return calls.filter(c=>c.action===action).at(-1).payload}
(async()=>{
 w.eval("user={role:'SUPER_ADMIN',permissions:[]};page='pegawai';rows=[{jabatan:'Arsiparis',unit_kerja:'Unit A'}]");
 w.employeeForm(person);assert.equal(sel('agama').value,person.agama);assert.equal(sel('pangkat').value,person.pangkat,'sentinel-like legacy preserved');assert(!d.querySelector('#form script'));
 assert([...sel('jabatan').options].some(o=>o.value==='Arsiparis'));change('jenis_kelamin','Perempuan');manual('pendidikan_terakhir','Pendidikan khusus');submit();await wait();
 let p=payload('savePegawai').data;assert.equal(p.agama,person.agama);assert.equal(p.pangkat,person.pangkat);assert.equal(p.jenis_kelamin,'Perempuan');assert.equal(p.pendidikan_terakhir,'Pendidikan khusus');assert(!Object.keys(p).some(k=>k.includes('__combo')||k.endsWith('__custom')));
 assert.equal(sel('pendidikan_terakhir__custom').value,'Pendidikan khusus','failed save retains custom value');
 change('pendidikan_terakhir','S1');submit();await wait();assert.equal(payload('savePegawai').data.pendidikan_terakhir,'S1');
 w.employeeForm();manual('agama',' ');let count=calls.length;submit();await wait();assert.equal(calls.length,count,'empty manual value is rejected');assert(d.querySelector('#form'));
 w.eval('profileData='+JSON.stringify(person)+';profileTab=4');w.historyForm('PANGKAT',{id:'r1',pangkat:'Pangkat lama',golongan:'III/a'});assert.equal(sel('pangkat').value,'Pangkat lama');change('golongan','III/b');submit();await wait();p=payload('saveRiwayat').data;assert.equal(p.pangkat,'Pangkat lama');assert.equal(p.golongan,'III/b');
 w.penilaianForm({id:'n1',periode:'Triwulan lama',predikat:'Khusus'});assert.equal(sel('periode').value,'Triwulan lama');manual('predikat','Istimewa');submit();await wait();p=payload('savePenilaian').data;assert.equal(p.periode,'Triwulan lama');assert.equal(p.predikat,'Istimewa');
 w.eval("page='arsip';rows=[{id:'d1',kategori:'A',sub_kategori:'KK lama',nama_dokumen:'Dokumen',drive_file_id:'f'}]");await w.doAction('editDoc','d1');assert.equal(sel('sub_kategori').value,'KK lama');change('kategori','B');assert.equal(sel('sub_kategori').value,'KK lama');assert([...sel('sub_kategori').options].some(o=>o.value==='Ijazah'));submit();await wait();assert.equal(payload('updateDokumenMeta').sub_kategori,'KK lama');
 manual('sub_kategori','Khusus');change('kategori','A');assert.equal(sel('sub_kategori__custom').value,'Khusus');submit();await wait();assert.equal(payload('updateDokumenMeta').sub_kategori,'Khusus');
 w.eval("page='arsip'");await w.uploadForm();change('kategori','A');change('sub_kategori','KTP');assert.equal(sel('sub_kategori').value,'KTP');change('kategori','B');assert.equal(sel('sub_kategori').value,'KTP','category change does not silently erase input');w.documentFileData=async()=>({nama:'uji.pdf',mime:'application/pdf',data:'abc'});submit();await wait();assert.equal(payload('uploadDokumen').sub_kategori,'KTP');assert.equal(payload('uploadDokumen').kategori,'B');
 w.eval("page='ekinerja'");await w.uploadForm();change('periode','02');assert.equal(w.clean(new w.FormData(d.querySelector('#form'))).periode,'02');
 dom.window.close();console.log('Editable dropdown UI and payload checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
