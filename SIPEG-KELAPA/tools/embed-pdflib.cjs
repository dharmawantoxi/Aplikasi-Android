// Embed the pinned pdf-lib browser bundle; never load documents via a CDN.
// npm install --no-save --prefix SIPEG-KELAPA/tests pdf-lib@1.17.1
// node SIPEG-KELAPA/tools/embed-pdflib.cjs SIPEG-KELAPA/tests/node_modules/pdf-lib
const fs=require('node:fs'),path=require('node:path');
const pkg=process.argv[2];if(!pkg)throw Error('Pass the path to pdf-lib');
if(JSON.parse(fs.readFileSync(path.join(pkg,'package.json'),'utf8')).version!=='1.17.1')throw Error('Expected pdf-lib 1.17.1');
const source=fs.readFileSync(path.join(pkg,'dist/pdf-lib.min.js'),'utf8').replace(/\n\/\/# sourceMappingURL=.*(?:\n|$)/, '\n');
if(!source.includes('PDFLib=')||/<\/script/i.test(source))throw Error('Unexpected pdf-lib bundle; review before updating');
const start='<!-- BEGIN EMBEDDED PDF-LIB 1.17.1 -->',end='<!-- END EMBEDDED PDF-LIB 1.17.1 -->';
const notices=fs.readFileSync('SIPEG-KELAPA/third_party/PDFLIB-LICENSES.txt','utf8');
if(notices.includes('-->'))throw Error('License notice cannot be embedded in an HTML comment');
const block=`${start}\n<!--\n${notices}\n-->\n<script>\n${source}\n</script>\n${end}`;
const target='SIPEG-KELAPA/index.html';let html=fs.readFileSync(target,'utf8');
if(html.includes(start)){const a=html.indexOf(start),b=html.indexOf(end,a);if(b<0)throw Error('Missing pdf-lib end marker');html=html.slice(0,a)+block+html.slice(b+end.length)}else{const i=html.indexOf('<!-- BEGIN EMBEDDED PDF.JS');if(i<0)throw Error('Missing PDF.js marker');html=html.slice(0,i)+block+'\n'+html.slice(i)}
fs.writeFileSync(target,html);
