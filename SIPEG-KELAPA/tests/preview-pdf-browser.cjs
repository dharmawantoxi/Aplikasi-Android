// Optional real-Chromium test: npm run test:pdf-browser with PDF_BROWSER_PATH set.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright-core');
const binary=process.env.PDF_BROWSER_PATH;if(!binary)throw Error('Set PDF_BROWSER_PATH to a Chromium/Chrome executable');
function makePdf(){
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 7 0 R >> >> /Contents 4 0 R >>',
  '<< /Length 40 >>\nstream\nBT /F1 22 Tf 30 100 Td (Page One) Tj ET\nendstream',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 7 0 R >> >> /Contents 6 0 R >>',
  '<< /Length 40 >>\nstream\nBT /F1 22 Tf 30 100 Td (Page Two) Tj ET\nendstream',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let s='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(Buffer.byteLength(s));s+=`${i+1} 0 obj\n${o}\nendobj\n`});const start=Buffer.byteLength(s);s+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>`${String(n).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;return Buffer.from(s).toString('base64');
}
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8');
const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(req.url==='/app'?html:'<!doctype html><iframe title="app" sandbox="allow-scripts allow-same-origin allow-forms" src="/app" style="width:100%;height:900px"></iframe>')});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:binary,args:['--no-sandbox','--disable-dev-shm-usage'],headless:true});
 try{
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',route=>route.abort());
  await page.addInitScript(pdf=>{
   window.testPdfData=pdf;const p={id:'p1',nama_lengkap:'Contoh',nama_gelar:'Contoh',nip:'123',foto_list:[],dokumen:[{id:'d1',nama_dokumen:'PDF',kategori:'06_PENDIDIKAN',drive_file_id:'f1'}],e_kinerja:[],skp:[],penilaian:[],riwayat_pangkat:[],riwayat_kgb:[],riwayat_jabatan:[],riwayat_pendidikan:[],riwayat_diklat:[],revisi:[]};
   const bridge=(ok,fail)=>({withSuccessHandler(f){return bridge(f,fail)},withFailureHandler(f){return bridge(ok,f)},api(req){let data={};switch(req.action){case 'login':data={token:'t',user:{nama:'Operator',role:'OPERATOR'}};break;case 'listPegawai':data={rows:[p]};break;case 'getPegawaiDetail':data={pegawai:p};break;case 'getDashboard':data={tanggal:'',stats:{},chart:{komposisi:{labels:[],data:[]}},agenda:[],alarm:[],belum_verifikasi:[]};break;case 'previewFile':data={name:'contoh.pdf',mime:'application/pdf',data:window.testPdfData};break}setTimeout(()=>ok({ok:true,data}),0)}});window.google={script:{run:bridge()}};
  },makePdf());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);const frame=page.frameLocator('iframe[title=app]');await frame.locator('#splashSkip').click();await frame.locator('[name=username]').fill('u');await frame.locator('[name=password]').fill('p');await frame.locator('#loginForm').evaluate(el=>el.requestSubmit());await frame.locator('[data-page=pegawai]').click();await frame.locator('[data-action=profile]').first().click();await frame.locator('[data-action=profileTab][data-id="7"]').click();await frame.locator('#profilePane [data-action=preview]').first().click();
  await frame.getByText('Halaman 1 / 2',{exact:true}).waitFor({timeout:30000});const canvas=frame.locator('#previewBody canvas');assert.equal(await canvas.count(),1);const painted=await canvas.evaluate(el=>{const a=el.getContext('2d').getImageData(0,0,el.width,el.height).data;let dark=0;for(let i=0;i<a.length;i+=4)if(a[i+3]>0&&a[i]<200&&a[i+1]<200&&a[i+2]<200)dark++;return dark});assert(painted>0,'real PDF text should render to canvas');assert.equal(await frame.locator('#previewBody iframe').count(),0);
  await frame.locator('#previewBody').getByRole('button',{name:'Berikutnya'}).click();await frame.getByText('Halaman 2 / 2',{exact:true}).waitFor({timeout:30000});await frame.locator('#closePreview').click();assert(await frame.locator('#previewModal').evaluate(el=>el.classList.contains('hidden')));assert.equal(await frame.locator('[aria-selected=true]').getAttribute('data-id'),'7');
  await frame.locator('body').evaluate(()=>{window.testPdfData=btoa('this is not a valid PDF')});await frame.locator('#profilePane [data-action=preview]').first().click();await frame.locator('#previewBody').getByText(/Preview gagal:/).waitFor({timeout:30000});assert.match(await frame.locator('#previewBody').innerText(),/Unduh/);await frame.locator('#closePreview').click();assert.equal(await frame.locator('[aria-selected=true]').getAttribute('data-id'),'7');assert.deepEqual(errors,[]);
  console.log('PDF rendered and paged in real Chromium within sandboxed iframe (mock Apps Script).');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
