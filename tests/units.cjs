const assert=require('node:assert/strict'),vm=require('node:vm'), fs=require('node:fs');
const {groups,presets,parse,convert}=require('../units');
const v=(k,a,b,x)=>convert(k,a,b,x)?.value;
const near=(a,b)=>assert.ok(Math.abs(a-b)<Math.abs(b)*1e-10+1e-11,JSON.stringify({actual:a,expected:b}));
assert.strictEqual(parse('۲۵٫۵'),25.5);assert.strictEqual(parse('٢٬٥٠٠٫٢٥'),2500.25);
assert.strictEqual(parse('−1.25e3'),-1250);assert.strictEqual(parse('0'),0);assert.strictEqual(parse('0e999'),0);
for(const bad of ['20 kN','1,25','1,000,00','1.2.3','NaN','Infinity','1e999','1e-999',''])assert.strictEqual(parse(bad),null);
near(v('length','in','mm',1),25.4);near(v('area','cm2','mm2',1),100);near(v('volume','ft3','l',1),28.316846592);
near(v('mass','lb','kg',1),.45359237);near(v('force','tf','kN',1),9.80665);
near(v('moment','tfm','kNm',2),19.6133);
near(v('stress','Nmm2','MPa',1),1);near(v('stress','psi','kPa',1),6.894757293168362);
near(v('stress','kgfcm2','kPa',1),98.0665);near(v('stress','MPa','kgfcm2',25),254.92905324448208);
near(v('line','kgfmL','kNmL',600),5.88399);near(v('density','tm3','kgm3',2.4),2400);
assert.equal(convert('force','kg','N',2),null);assert.equal(convert('density','tm3','knm3',2.4),null);
assert.equal(convert('__proto__','x','y',1),null);assert.equal(convert('force','N','kN',Infinity),null);
for(const [k,g] of Object.entries(groups)){
 for(const u of Object.keys(g.units))for(const w of Object.keys(g.units))near(v(k,w,u,v(k,u,w,-123.456)), -123.456);
 assert.ok(v(k,presets[k][0],presets[k][1],1)>0);
}
const el=()=>({textContent:'',value:'',children:[],attrs:{},events:{},append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.events[k]=f},focus(){},select(){}});
const nodes={}, getElementById=k=>nodes[k]??(nodes[k]=el()), examples=[Object.assign(el(),{dataset:{unitExample:'force'}})];
let copied;vm.runInNewContext(fs.readFileSync('units.js','utf8'),{document:{getElementById,createElement:el,querySelectorAll:()=>examples},location:{search:''},URLSearchParams,Intl,navigator:{clipboard:{writeText:async t=>{copied=t}}}});
(async()=>{
 assert.equal(nodes['unit-ascii'].value,'254.9290532 kgf/cm²');
 examples[0].events.click();assert.equal(nodes['unit-ascii'].value,'9.80665 kN');
 nodes['unit-amount'].value='۲';nodes['unit-amount'].events.input();assert.equal(nodes['unit-ascii'].value,'19.6133 kN');
 await nodes['unit-copy'].events.click();assert.equal(copied,'19.6133 kN');
 nodes['unit-swap'].events.click();assert.equal(nodes['unit-ascii'].value,'2 tf');
 nodes['unit-amount'].value='1,2';nodes['unit-amount'].events.input();assert.equal(nodes['unit-copy'].disabled,true);
 console.log('PASS units: exact reference conversions, Persian/Arabic input, dimensional isolation, inverse pairs, DOM swap, copy, and invalid input');
})().catch(e=>{console.error(e);process.exitCode=1});
