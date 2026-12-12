const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const src=fs.readFileSync('resource-catalog.js','utf8'), html=fs.readFileSync('library.html','utf8');
const data=require('../resource-catalog.json');
const mk=(tag='')=>({tag, textContent:'',value:'',children:[],dataset:{},attrs:{},events:{},append(...ch){this.children.push(...ch)},get firstElementChild(){return this.children[0]},replaceChildren(){this.children=[]},addEventListener(k,f){this.events[k]=f},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}});
async function mount(z='',fail=false){
 const loc=new URL('https://example.test/MBanan/library.html'+z);
 const query=mk('input'), filter=mk('select'), status=mk('p'), list=mk(),reset=mk('button'), views=['list','cards'].map(v=>{const b=mk('button');b.dataset.resourceView=v;return b});
 const fallback=mk(); fallback.hidden=true;
 const win={ input:query,select:filter,'[role=status]':status,'.mb-resource-grid':list,'[data-resource-reset]':reset,'.mb-resource-fallback':fallback};
 const root={querySelector:s=>win[s],querySelectorAll:()=>views};
 const location={get href(){return loc.href},get search(){return loc.search}};
 vm.runInNewContext(src,{location,history:{state:null,replaceState(_,__,v){loc.href=v}},setTimeout:f=>f(),clearTimeout(){},URL,URLSearchParams,Intl,document:{getElementById:()=>root,createElement:mk},fetch:async()=>({ok:!fail,json:async()=>data})});
 await new Promise(setImmediate);
 const records=()=>list.children.filter(g=>g.tag==='details').flatMap(g=>g.children[1].children);
 const bodies=()=>records().map(r=>r.children[0].children[1].textContent);
 return {query,filter,views,list,status,reset,loc,records,bodies,fallback};
}
(async()=>{
 const a=await mount('#verified-resources');assert.equal(a.list.dataset.layout,'list');assert.equal(a.filter.children.length,data.categories.length+1);
 assert.ok(a.records().length>60 && a.records().length<data.items.length);
 for(const q of ['۲۸۰۰','٢٨٠٠','2800']){
  a.query.value=q;a.query.events.input();
  assert.ok(a.bodies().some(t=>t.includes('چک‌لیست')));assert.ok(a.bodies().some(t=>t.includes('طراحی ساختمان‌ها در برابر زلزله')));
  assert.equal(a.loc.searchParams.get('q'),q);assert.equal(a.loc.hash,'#verified-resources');
 }
 a.filter.value='regulations';a.filter.events.change();assert.equal(a.records().length,0);
 a.query.value='نشريه 55';a.query.events.input();assert.ok(a.records().length>=10);
 a.views[1].events.click();assert.equal(a.list.dataset.layout,'cards');assert.equal(a.loc.searchParams.get('view'),'cards');
 a.reset.events.click();assert.equal(a.loc.searchParams.has('q'),false);assert.equal(a.loc.searchParams.has('category'),false);assert.ok(a.query.focused);
 const b=await mount('?resource=code-ref-9#verified-resources');assert.equal(b.records().length,1);assert.ok(b.bodies()[0].includes('بتن'));assert.equal(b.loc.searchParams.get('resource'),'code-ref-9');
 const links=b.records()[0].children[1];assert.ok(links);
 const c=await mount('?q=Revit&category=bim&view=cards#verified-resources');assert.equal(c.list.dataset.layout,'cards');assert.equal(c.filter.value,'bim');assert.ok(c.records().length>0);
 const d=await mount('',true);assert.equal(d.fallback.hidden,false);
 const core=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];new vm.Script(core);
 const normalize=core.split('\n').filter(l=>l.startsWith('const $=')||l.startsWith('const codeSearch')).join('\n');
 assert.equal(vm.runInNewContext(normalize+"\ncodeSearch('مبحث ٩ ـ بتن‌آرمه').join(' ')"),'مبحث 9 بتن آرمه');
 console.log('PASS library: actual catalog filters, Persian/Arabic/Latin digits, 10 volumes, layout, deep links, reset, fallback, core script');
})().catch(e=>{console.error(e);process.exitCode=1});
