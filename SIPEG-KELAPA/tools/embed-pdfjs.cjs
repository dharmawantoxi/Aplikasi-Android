// Rebuild the self-contained HTML bundle from exactly pdfjs-dist 4.10.38.
// npm install --no-save --prefix <directory> pdfjs-dist@4.10.38
// node SIPEG-KELAPA/tools/embed-pdfjs.cjs <directory>/node_modules/pdfjs-dist
const fs=require('node:fs'),path=require('node:path');
const pkg=process.argv[2];if(!pkg)throw Error('Pass the path to pdfjs-dist');
const info=JSON.parse(fs.readFileSync(path.join(pkg,'package.json'),'utf8'));if(info.version!=='4.10.38')throw Error('Expected pdfjs-dist 4.10.38');
const read=name=>fs.readFileSync(path.join(pkg,'legacy/build',name),'utf8');
const worker=read('pdf.worker.min.mjs'),main=read('pdf.min.mjs');
if(!worker.includes('export{uo as WorkerMessageHandler}')||!main.includes('xe as getDocument')||/<\/script/i.test(worker+main))throw Error('Unexpected PDF.js build; review before updating');
const start='<!-- BEGIN EMBEDDED PDF.JS 4.10.38 -->',end='<!-- END EMBEDDED PDF.JS 4.10.38 -->';
const block=`${start}\n<script type="module">\n${worker}\nglobalThis.pdfjsWorker={WorkerMessageHandler:uo};\n</script>\n<script type="module">\n${main}\nglobalThis.santanPdfJs={getDocument:xe};\n</script>\n${end}`;
const target='SIPEG-KELAPA/index.html';let html=fs.readFileSync(target,'utf8');
if(html.includes(start)){const a=html.indexOf(start),b=html.indexOf(end,a);if(b<0)throw Error('Missing PDF.js end marker');html=html.slice(0,a)+block+html.slice(b+end.length)}else{const i=html.lastIndexOf('</body>');if(i<0)throw Error('Missing body');html=html.slice(0,i)+block+'\n'+html.slice(i)}
fs.writeFileSync(target,html);
