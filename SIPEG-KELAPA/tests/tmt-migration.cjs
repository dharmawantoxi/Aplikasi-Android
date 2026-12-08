// Schema extension and date validation with in-memory Sheets stubs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/Code.gs','utf8'),ctx);
const cols=Array.from(vm.runInContext('SCHEMAS.PEGAWAI',ctx));
const old=cols.length-2;
function sheet(max=old){
 const cells=new Map();let maxCol=max,headerWrites=0;
 cols.slice(0,old).forEach((value,i)=>cells.set(`1,${i+1}`,value));
 return {
  cells,getMaxColumns:()=>maxCol,getLastRow:()=>3,getMaxRows:()=>100,
  insertColumnsAfter:(from,n)=>{assert.equal(from,maxCol);maxCol+=n},
  getRange:(row,col,rows=1,width=1)=>({
   getValue:()=>cells.get(`${row},${col}`)??'',
   getValues:()=>Array.from({length:rows},(_,i)=>Array.from({length:width},(_,j)=>cells.get(`${row+i},${col+j}`)??'')),
   setValue(v){cells.set(`${row},${col}`,v);headerWrites++;return this},
   setFontWeight(){return this},setBackground(){return this},setFontColor(){return this},setNumberFormat(){return this}
  }),writes:()=>headerWrites
 };
}
const s=sheet();ctx.ensurePegawaiTmtColumns_(s);
assert.equal(s.getMaxColumns(),cols.length);assert.equal(s.cells.get(`1,${old+1}`),'tmt_pppk_mulai');assert.equal(s.cells.get(`1,${old+2}`),'tmt_pppk_akhir');
ctx.ensurePegawaiTmtColumns_(s);assert.equal(s.writes(),2,'idempotent');
const conflict=sheet(cols.length);conflict.cells.set(`3,${old+2}`,'custom');
assert.throws(()=>ctx.ensurePegawaiTmtColumns_(conflict),/berisi data lain/);assert.equal(conflict.writes(),0,'preflight detects conflicts before writing headers');
const oldHeader=sheet(old);oldHeader.cells.set('1,1','WRONG');
assert.throws(()=>ctx.ensurePegawaiTmtColumns_(oldHeader),/Header/);assert.equal(oldHeader.getMaxColumns(),old);
const wrongHeader=sheet(cols.length);wrongHeader.cells.set(`1,${old+1}`,'CUSTOM');
assert.throws(()=>ctx.ensurePegawaiTmtColumns_(wrongHeader),/berisi data lain/);
ctx.readAll_=()=>[];
for(const type of ['PPPK Penuh Waktu','PPPK Paruh Waktu']){
 assert.doesNotThrow(()=>ctx.validatePegawai_({nama_lengkap:'Contoh',jenis_kepegawaian:type,tmt_pppk_mulai:'2026-01-01',tmt_pppk_akhir:'2026-12-31'},''));
 assert.throws(()=>ctx.validatePegawai_({nama_lengkap:'Contoh',jenis_kepegawaian:type,tmt_pppk_mulai:'2026-12-31',tmt_pppk_akhir:'2026-01-01'},''),/akhir/);
 assert.throws(()=>ctx.validatePegawai_({nama_lengkap:'Contoh',jenis_kepegawaian:type,tmt_pppk_mulai:'2026-02-30'},''),/tidak valid/);
}
console.log('PPPK TMT schema and validation checks passed (stubbed Sheets).');
