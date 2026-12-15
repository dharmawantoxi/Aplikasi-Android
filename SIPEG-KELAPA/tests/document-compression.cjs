// Local document image compression: mocked browser encoder, no Google services.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/'}),w=dom.window;
let decodeCount=0,closed=0,draws=0,encodeType,encodeQuality,encodedSize=12,encodedType=null,failDecode=false,bitmapSize=[10,10];
w.createImageBitmap=async(file,options)=>{decodeCount++;assert.equal(options.imageOrientation,'from-image');if(failDecode)throw Error('unsupported');return {width:bitmapSize[0],height:bitmapSize[1],close(){closed++}}};
w.HTMLCanvasElement.prototype.getContext=function(){return {drawImage(){draws++}}};
w.HTMLCanvasElement.prototype.toBlob=function(cb,type,quality){encodeType=type;encodeQuality=quality;const bytes=new Uint8Array(encodedSize);if(type==='image/jpeg')bytes.set([255,216,255]);if(type==='image/png')bytes.set([137,80,78,71,13,10,26,10]);cb(new w.Blob([bytes],{type:encodedType||type}))};
const file=(array,name,type)=>new w.File([new Uint8Array(array)],name,{type});
const b64=array=>Buffer.from(array).toString('base64');
const sof=[255,216,255,192,0,11,8,0,10,0,10,1,1,17,0];
const sos=[255,218,0,8,1,1,0,0,63,0];
const jpeg=(extra=[])=>[...sof,...extra,...sos,...new Array(100).fill(7)];
const png=(animated=false)=>[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,10,0,0,0,10,8,6,0,0,0,0,0,0,0,...(animated?[0,0,0,8,97,99,84,76,0,0,0,2,0,0,0,0,0,0,0,0]:[]),0,0,0,2,73,68,65,84,1,2,0,0,0,0,...new Array(100).fill(3)];
(async()=>{
 const pdfBytes=[37,80,68,70,45,49,46,55,0,255,10,88],pdf=file(pdfBytes,'signed.pdf','application/pdf');
 let result=await w.documentFileData(pdf);assert.equal(result.data,b64(pdfBytes),'PDF bytes must not change');assert.equal(result.nama,'signed.pdf');assert.equal(decodeCount,0);
 const original=jpeg();result=await w.documentFileData(file(original,'scan.jpg','image/jpeg'));
 assert.equal(result.nama,'scan.jpg');assert.equal(result.mime,'image/jpeg');assert.equal(Buffer.from(result.data,'base64').length,12);assert.equal(encodeType,'image/jpeg');assert.equal(encodeQuality,0.92);assert.equal(closed,1);assert.equal(draws,1);
 const staticPng=png();result=await w.documentFileData(file(staticPng,'scan.png','image/png'));assert.equal(result.mime,'image/png');assert.equal(encodeType,'image/png');assert.equal(encodeQuality,undefined);assert.equal(Buffer.from(result.data,'base64').length,12);
 let before=decodeCount;const animated=png(true);result=await w.documentFileData(file(animated,'animated.png','image/png'));assert.equal(result.data,b64(animated),'animated PNG must not lose frames');assert.equal(decodeCount,before);
 const png16=png();png16[24]=16;result=await w.documentFileData(file(png16,'16bit.png','image/png'));assert.equal(result.data,b64(png16));assert.equal(decodeCount,before,'16-bit PNG must not lose precision');
 const mpo=jpeg([255,226,0,6,77,80,70,0]);result=await w.documentFileData(file(mpo,'multi.jpg','image/jpeg'));assert.equal(result.data,b64(mpo),'multi-picture JPEG must remain intact');assert.equal(decodeCount,before);
 const huge=jpeg();huge[7]=0x7f;huge[8]=0xff;result=await w.documentFileData(file(huge,'huge.jpg','image/jpeg'));assert.equal(result.data,b64(huge));assert.equal(decodeCount,before,'oversized dimensions skipped before decode');
 const invalid=[1,2,3,4,5];await assert.rejects(w.documentFileData(file(invalid,'wrong.jpg','image/jpeg')),/Format file tidak valid/);assert.equal(decodeCount,before);
 encodedSize=original.length+10;result=await w.documentFileData(file(original,'large-output.jpg','image/jpeg'));assert.equal(result.data,b64(original),'do not replace with a larger result');
 encodedSize=12;encodedType='image/png';result=await w.documentFileData(file(original,'wrong-output.jpg','image/jpeg'));assert.equal(result.data,b64(original),'encoder format changes are rejected');encodedType=null;
 failDecode=true;result=await w.documentFileData(file(original,'failure.jpg','image/jpeg'));assert.equal(result.data,b64(original),'decode failure preserves original');failDecode=false;
 const normalReader=w.fileData;w.fileData=async b=>{if(!(b instanceof w.File))throw Error('cannot read compressed');return normalReader(b)};result=await w.documentFileData(file(original,'fallback.jpg','image/jpeg'));assert.equal(result.data,b64(original),'unreadable compressed candidate falls back to original');w.fileData=normalReader;
 bitmapSize=[9000,9000];before=draws;result=await w.documentFileData(file(original,'bitmap-large.jpg','image/jpeg'));assert.equal(result.data,b64(original));assert.equal(draws,before,'oversized decoded bitmap is not rendered');bitmapSize=[10,10];
 delete w.createImageBitmap;result=await w.documentFileData(file(original,'old-browser.jpg','image/jpeg'));assert.equal(result.data,b64(original),'unsupported browser keeps original');
 const other=[82,73,70,70];await assert.rejects(w.documentFileData(file(other,'unknown.webp','image/webp')),/Format file tidak valid/);
 for(const type of ['', 'application/octet-stream', 'image/jpeg']){
  result=await w.documentFileData(file(pdfBytes,'scan.pdf',type));assert.equal(result.mime,'application/pdf');assert.equal(result.data,b64(pdfBytes),'misreported PDF bytes are preserved');
 }
 result=await w.documentFileData(file(original,'scan.jpg','application/octet-stream'));assert.equal(result.mime,'image/jpeg');assert.equal(result.data,b64(original));
 result=await w.documentFileData(file(staticPng,'scan.png',''));assert.equal(result.mime,'image/png');assert.equal(result.data,b64(staticPng));
 await assert.rejects(w.documentFileData(file(other,'fake.pdf','application/pdf')),/Format file tidak valid/);
 await assert.rejects(w.documentFileData(new w.File([],'empty.pdf',{type:'application/pdf'})),/Pilih file/);
 const src=fs.readFileSync('SIPEG-KELAPA/index.html','utf8');
 assert.equal((src.match(/documentFileData\(/g)||[]).length,7,'every document upload and replacement uses the helper');
 assert(src.includes('original=await fileData(file)'),'profile photo original is not recompressed');
 assert.equal((src.match(/accept="application\/pdf,image\/jpeg,image\/png"/g)||[]).length,0,'document pickers allow unrecognized provider MIME types');
 assert(src.includes('accept="image/jpeg,image/png"'),'photo picker is unchanged');
 w.close();console.log('Document compression and PDF preservation checks passed (mock browser encoder).');
})().catch(err=>{console.error(err);w.close();process.exitCode=1});
