const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {model,safeLink}=require('../course.js'), feed=require('../academy-data.json');
const all=feed.events.map(x=>model(feed,x.id));
assert.equal(all.filter(Boolean).length,32);assert.ok(all.every(x=>x.title&&x.accessText&&(x.sources.length||x.lessons.length)));
const revit=model(feed,'revit-tehran');
assert.equal(revit.lessons.length,11);assert.ok(revit.practice?.href.startsWith('https://drive.google.com/drive/folders/'));
assert.deepEqual(revit.lessons.map(x=>new URL(x.href).pathname),[...Array.from({length:10},(_,i)=>'/MBanan/'+(549+i)),'/MBanan/614']);
assert.equal(revit.lessons[0].label,'فیلم جلسهٔ ۱');assert.match(revit.date,/انتشار آرشیو/);
const paid=model(feed,'concrete-design-tehran');assert.equal(paid.access,'provider');assert.equal(paid.lessons.length,0);
const masked=model({events:[{...feed.events.find(x=>x.id==='concrete-design-tehran'),materials:[{label:'فایل',url:'https://example.test/hidden'}]}]},'concrete-design-tehran');
assert.equal(masked.lessons.length,0);assert.ok(!masked.sources.find(x=>x.href.includes('hidden')));
const paper=model(feed,'revit-bim-1401');assert.equal(paper.access,'none');assert.equal(paper.lessons.length,0);
assert.equal(model(feed,'<script>'),null);assert.equal(model(feed,'missing'),null);
assert.equal(safeLink({url:'javascript:alert(1)',label:'test'}),null);
assert.equal(safeLink({url:'https://name:password@example.test/',label:'test'}),null);
const one=model(feed,'concrete-site-seminar-1405');assert.equal(new Set([...one.sources,...one.lessons].map(x=>x.href)).size,one.sources.length+one.lessons.length);
const mk=tag=>({tag,children:[],dataset:{},hidden:false,textContent:'',append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(){},addEventListener(){}});
async function render(id,ok=true){
 const content=mk('div'), status=mk('p'), crumb=mk('span');
 const document={title:'',getElementById:x=>({'course-content':content,'course-status':status,'course-crumb':crumb})[x],createElement:mk};
 const url=new URL('https://example.test/course.html?course='+id);
 vm.runInNewContext(fs.readFileSync('course.js','utf8'),{document,URL,URLSearchParams,location:url,fetch:async()=>({ok,json:async()=>feed})});
 await new Promise(setImmediate);return {document,content,status};
}
(async()=>{
 const r=await render('revit-tehran');assert.equal(r.status.hidden,true);assert.match(r.document.title,/Revit Structure/);assert.equal(r.content.children[1].children[0].children.find(x=>x.tag==='ul').children.length,11);
 const p=await render('missing');assert.match(p.status.children[0].textContent,/پیدا نشد/);
 const o=await render('revit-tehran',false);assert.match(o.status.children[0].textContent,/دوباره/);
 assert.match(fs.readFileSync('academy.html','utf8'),/course\.html\?course=revit-tehran/);
 assert.match(fs.readFileSync('home-catalog.js','utf8'),/course\.html/);
 assert.match(fs.readFileSync('sw.js','utf8'),/'course\.html','course\.js','assets\/course\.css'/);
 console.log('PASS course: 32 public detail pages, 11 ordered Revit links and practice folder, distinct provider/material states, deduplication and fallback');
})().catch(err=>{console.error(err);process.exitCode=1});
