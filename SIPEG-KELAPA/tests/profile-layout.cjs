// Full profile viewport and keyboard-friendly fold controls with a fake bridge.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
assert(html.includes('#modal.profile-fullscreen > .dialog'));assert(html.includes('height:100dvh'));assert(html.includes('#modal.profile-fullscreen .dialog-body{flex:1;min-height:0;overflow:auto'));
const wait=()=>new Promise(r=>setTimeout(r,35));
const employee=id=>({id,nama_lengkap:'Pegawai '+id,nama_gelar:'Pegawai '+id,nip:id,jenis_kepegawaian:'PNS',foto_list:[],dokumen:[{id:'d'+id,kategori:'06_PENDIDIKAN',nama_dokumen:'Ijazah '+id,nomor_dokumen:'123',drive_file_id:'f'+id},{id:'x'+id,kategori:'KUSTOM',nama_dokumen:'Dokumen lain '+id,drive_file_id:'x'+id}],e_kinerja:[{id:'e'+id,nama_dokumen:'Kinerja',drive_file_id:'e'+id}],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]});
const p1=employee('p1'),p2=employee('p2'),calls=[],previews=[];let printed='';
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){calls.push(req);if(req.action==='previewFile'){previews.push({ok,fail});return}let data={};
 if(req.action==='login')data={token:'t',user:{nama:'Op',role:'OPERATOR'}};if(req.action==='getDashboard')data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};if(req.action==='listPegawai')data={rows:[p1,p2]};if(req.action==='getPegawaiDetail')data={pegawai:req.payload.pegawaiId==='p1'?p1:p2};
 setTimeout(()=>ok({ok:true,data}),0);
 }});w.google={script:{run:bridge()}};w.confirm=()=>true;w.open=()=>({document:{write(s){printed=s},close(){}},print(){}});
}});
const w=dom.window,d=w.document;
function click(sel){const el=d.querySelector(sel);assert(el,sel);el.click();return el}
function fold(key){return [...d.querySelectorAll('#profilePane details[data-profile-fold]')].find(el=>el.dataset.profileFold===key)}
(async()=>{
 click('#splashSkip');d.querySelector('[name=username]').value='u';d.querySelector('[name=password]').value='p';d.querySelector('#loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();click('[data-page=pegawai]');await wait();click('[data-action=profile][data-id=p1]');await wait();
 assert(d.querySelector('#modal').classList.contains('profile-fullscreen'));assert(!d.querySelector('#previewModal').classList.contains('profile-fullscreen'));assert(fold('personal-data').open);assert(fold('all-documents').open);
 const categories=[...d.querySelectorAll('#profileAllDocuments details[data-profile-fold]')].filter(el=>el.dataset.profileFold.startsWith('all-group|'));
 assert.equal(categories.length,3);assert(categories.every(el=>!el.open),'document categories start compact');assert(d.querySelector('#profileAllDocuments').textContent.includes('Ijazah p1'));
 categories[0].querySelector('summary').click();assert(categories[0].open,'native summary expands');categories[0].querySelector('summary').click();assert(!categories[0].open,'native summary folds');
 click('[data-action=profileExpandAll]');assert([...d.querySelectorAll('#profilePane details')].every(el=>el.open));click('[data-action=profileCollapseAll]');assert([...d.querySelectorAll('#profilePane details')].every(el=>!el.open));
 // Changing tabs and returning must not silently unfold sections.
 click('[data-action=profileTab][data-id="7"]');assert(fold('archive|06_PENDIDIKAN').open);assert(fold('history|PENDIDIKAN').open);fold('archive|06_PENDIDIKAN').querySelector('summary').click();assert(!fold('archive|06_PENDIDIKAN').open);
 click('[data-action=newHistory][data-id=PENDIDIKAN]');assert(!d.querySelector('#modal').classList.contains('profile-fullscreen'),'unrelated edit modal retains normal size');click('#cancel');assert(d.querySelector('#modal').classList.contains('profile-fullscreen'));assert.equal(d.querySelector('[aria-selected=true]').dataset.id,'7');assert(!fold('archive|06_PENDIDIKAN').open,'fold state survives form and cancel');
 click('[data-action=profileTab][data-id="0"]');assert(!fold('personal-data').open);assert(!fold('all-documents').open);click('[data-action=printProfile]');assert(printed.includes('Ijazah p1'));const output=new JSDOM(printed).window.document;assert([...output.querySelectorAll('details[data-profile-fold]')].every(el=>el.open),'printing expands sections in the copy');assert(!fold('all-documents').open,'printing does not change on-screen state');
 // A new employee must not inherit another employee's folded sections.
 await w.openProfile('p2');assert(fold('personal-data').open);assert(fold('all-documents').open);assert(d.querySelector('#modalBody').textContent.includes('Pegawai p2'));assert(!d.querySelector('#profileAllDocuments').textContent.includes('Ijazah p1'));
 click('[data-action=profileTab][data-id="7"]');click('#profilePane [data-action=preview]');assert(d.querySelector('#modal').classList.contains('profile-fullscreen'));previews.at(-1).ok({ok:true,data:{name:'Ijazah',mime:'application/pdf',data:'AA=='}});await wait();click('#closePreview');assert(d.querySelector('#modal').classList.contains('profile-fullscreen'));assert.equal(d.querySelector('[aria-selected=true]').dataset.id,'7');
 click('#closeModal');assert(!d.querySelector('#modal').classList.contains('profile-fullscreen'));assert(d.querySelector('#modal').classList.contains('hidden'));assert.equal(p1.dokumen.length,2);assert.equal(p2.dokumen.length,2);assert(!calls.some(c=>['saveRiwayat','updateDokumenMeta','deleteDokumen'].includes(c.action)),'folding does not change stored data');
 w.close();console.log('Full-screen profile and fold controls checks passed (stubbed bridge).');
})().catch(e=>{console.error(e);process.exitCode=1;w.close()});
