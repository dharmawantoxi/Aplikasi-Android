// PDF optimizer integration using a real pdf-lib parser/writer in jsdom.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const nodeLib=require('pdf-lib');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/'}),w=dom.window;
async function makePdf(options={}){
 const doc=await nodeLib.PDFDocument.create({updateMetadata:false});
 const page=doc.addPage([400,400]);page.node.delete(nodeLib.PDFName.of('Annots'));
 const font=await doc.embedFont(nodeLib.StandardFonts.Helvetica);page.node.setFontDictionary(nodeLib.PDFName.of('F1'),font.ref);
 const stream=doc.context.stream(Buffer.from('BT /F1 12 Tf 20 20 Td (sample readable text) Tj ET\n'.repeat(500)));
 const ref=doc.context.register(stream);page.node.addContentStream(ref);page.node.delete(nodeLib.PDFName.of('Annots'));
 if(options.signed){const dict=doc.context.obj({Type:'Sig',ByteRange:[0,3,4,5]});doc.context.register(dict)}
 if(options.signatureField){const dict=doc.context.obj({FT:'Sig'});doc.context.register(dict)}
 if(options.encrypted){doc.context.trailerInfo.Encrypt=doc.context.register(doc.context.obj({Filter:'Standard',V:2,R:3,Length:128,O:'x',U:'y',P:-4}))}
 if(options.form)doc.getForm().createTextField('Name');
 if(options.annotation)page.node.set(nodeLib.PDFName.of('Annots'),doc.context.obj([{Type:'Annot',Subtype:'Text'}]));
 return {bytes:await doc.save({useObjectStreams:false,updateFieldAppearances:false}),ref:String(ref),raw:Buffer.from(stream.contents)};
}
const asFile=(bytes,name='document.pdf')=>new w.File([new Uint8Array(bytes)],name,{type:'application/pdf'});
const original=bytes=>Buffer.from(bytes).toString('base64');
(async()=>{
 assert(w.PDFLib,'embedded pdf-lib is available without network');
 const sample=await makePdf();const f=asFile(sample.bytes,'berkas.pdf');const result=await w.documentFileData(f),output=Buffer.from(result.data,'base64');
 assert.equal(result.nama,'berkas.pdf');assert.equal(result.mime,'application/pdf');assert(output.length<sample.bytes.length,`simple PDF stream should shrink: ${output.length}/${sample.bytes.length}`);
 const reread=await nodeLib.PDFDocument.load(output,{updateMetadata:false,throwOnInvalidObject:true});assert.equal(reread.getPageCount(),1);
 const entry=reread.context.enumerateIndirectObjects().find(([ref])=>String(ref)===sample.ref);assert(entry);assert.equal(entry[1].dict.get(nodeLib.PDFName.of('Filter')).decodeText(),'FlateDecode');
 assert.deepEqual(Buffer.from(nodeLib.decodePDFRawStream(entry[1]).decode()),sample.raw,'lossless decoded page stream must match the input');
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
 async function extracted(bytes){const doc=await pdfjs.getDocument({data:new Uint8Array(bytes),disableFontFace:true,isEvalSupported:false,useSystemFonts:true}).promise;try{return (await (await doc.getPage(1)).getTextContent()).items.map(x=>x.str).join('')}finally{await doc.destroy()}}
 const originalText=await extracted(sample.bytes),compressedText=await extracted(output);assert(originalText.includes('sample readable text'));assert.equal(compressedText,originalText,'PDF.js must read exactly the same text after compression');
 for(const option of ['signed','signatureField','encrypted','form','annotation']){const data=await makePdf({[option]:true});const response=await w.documentFileData(asFile(data.bytes));assert.equal(response.data,original(data.bytes),option+' PDF must remain unchanged');}
 const incremental=Buffer.concat([Buffer.from(sample.bytes),Buffer.from('\n%%EOF\n')]);assert.equal((await w.documentFileData(asFile(incremental))).data,original(incremental),'incremental PDFs stay intact');
 const big={size:8*1024*1024+1,slice(){throw Error('oversize input must not be read')}};assert.equal(await w.compressSimplePdf(big),null);
 const compressedRead=w.fileData;w.fileData=async b=>{if(!(b instanceof w.File))throw Error('compressed read failed');return compressedRead(b)};assert.equal((await w.documentFileData(f)).data,original(sample.bytes),'failed candidate read preserves original');w.fileData=compressedRead;
 const broken=Buffer.from('%PDF-1.7\nno valid PDF here\n%%EOF');assert.equal((await w.documentFileData(asFile(broken))).data,original(broken),'invalid PDF is not rewritten');
 const embedded=w.PDFLib;w.PDFLib=undefined;assert.equal((await w.documentFileData(f)).data,original(sample.bytes),'unavailable optimizer uses original');w.PDFLib=embedded;
 w.close();console.log('PDF lossless stream compression, round-trip and protected document checks passed (jsdom + real pdf-lib).');
})().catch(e=>{console.error(e);w.close();process.exitCode=1});
