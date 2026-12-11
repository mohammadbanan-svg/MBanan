const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=(p)=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
vm.runInThisContext(read('field-records.js'));
assert.equal(bananFieldRecords.csvCell('شیراز, "الف"\nبازدید'),'"شیراز, ""الف""\nبازدید"');
for(const input of ['=1+1','  +1','\t-1','＠نام'])assert.equal(bananFieldRecords.csvCell(input)[1],"'");
assert.deepEqual(bananFieldRecords.restore(['A','B'],['ok','issue'],['B','C','A']),['issue',null,'ok']);
assert.deepEqual(bananFieldRecords.restore(['A','A'],['ok','issue'],['A']),[null]);
assert.deepEqual(bananFieldRecords.restore(['A'],['ok'],['A','A']),[null,null]);
const beam=read('beam.html');
const solve=beam.slice(beam.indexOf('function solve()'),beam.indexOf("for(const btn of $('addButtons')"));
assert.ok(solve.startsWith('function solve')&&solve.length>1000);
function run(L,EI,support,type,a,b,p) {
  const ids={L:{value:L},EI:{value:EI},support:{value:support},loads:{children:[{dataset:{id:1}}]},
    enabled1:{checked:true},type1:{value:type},a1:{value:a},b1:{value:b},p1:{value:p},pos1:{},supportGrid:{children:[]}};
  const $=id=>ids[id]??(ids[id]={});
  const state=vm.createContext({$,csv:'',num:id=>Number($(id).value),drawScheme:()=>{},fmt:n=>n.toPrecision(7)});
  vm.runInContext(solve+';solve()',state);
  const values=$('results').textContent.split('\n').map(line=>Number(line.match(/=\s*(-?[0-9.]+)/)?.[1]));
  assert.equal(values.length,7,$('results').textContent);
  return values;
}
const [ra,rb,,, ,m,d]=run(6,18000,'simple','udl',0,6,12);
assert.deepEqual([ra,rb,m,d],[36,36,54,11.25]);
const fixed=run(6,18000,'fixed','udl',0,6,12);
assert.deepEqual([fixed[0],fixed[1],fixed[2],fixed[3],fixed[6]],[36,36,36,-36,2.25]);
const cant=run(3,18000,'cant','point',3,3,12);
assert.deepEqual([cant[0],cant[1],cant[2],cant[6]],[12,0,36,6]);
console.log('PASS: field CSV, checklist restore, 3 beam reference cases.');
