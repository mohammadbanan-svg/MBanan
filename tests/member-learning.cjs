const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const path=require('node:path');
const body=fs.readFileSync('member-learning.js','utf8');
const {get,set,clean,listCatalog,match}=require('../member-learning.js');
const feed=require('../academy-data.json');
const catalog=listCatalog(feed);
const course=catalog.find(x=>x.id==='revit-tehran'),paid=catalog.find(x=>x.id==='concrete-design-tehran');
assert.equal(catalog.length,32);assert.equal(course.lessons.length,11);assert.equal(paid.lessons.length,0);
assert.ok(match(catalog,'رویت').includes(course));assert.ok(match(catalog,'revit').includes(course));
const map=new Map(),ls={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
const picture='data:image/jpeg;base64,AAAA';
assert.ok(set(ls,'member-a',{courses:{[course.id]:[course.lessons[0].url,course.lessons[0].url,'javascript:evil()']},photo:picture}));
assert.deepEqual(get(ls,'member-a').courses[course.id],[course.lessons[0].url]);assert.equal(get(ls,'member-a').photo,picture);
assert.equal(get(ls,'member-b').photo,'');assert.deepEqual(Object.keys(get(ls,'member-b').courses),[]);
assert.equal(clean({photo:'data:image/svg+xml,evil'}).photo,'');
assert.equal(set({setItem(){throw Error('quota')}},'member-a',{courses:{}}),false);
const make=(tag='')=>({tag,value:'',textContent:'',hidden:true,dataset:{},style:{},attrs:{},events:{},children:[],classList:{toggle(k,v){this[k]=v}},
 addEventListener(k,v){this.events[k]=v},setAttribute(k,v){this.attrs[k]=v},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},
 querySelectorAll(selector){return selector==='details[open]'?this.children.flatMap(x=>x.children).filter(x=>x.tag==='details'&&x.open):[]},querySelector(){return null},focus(){this.focused=true}
});
(async()=>{
 const e={}, win={}, byId=id=>e[id]??(e[id]=make(id)); const doc={getElementById:byId,createElement:make};
 let requests=0;const ctx={window:win,document:doc,location:new URL('https://example.test/account.html?saveCourse=revit-tehran#learning'),URL,URLSearchParams,Intl,addEventListener(){},localStorage:ls,fetch:async()=>{requests++;return {ok:true,json:async()=>feed}},createImageBitmap:async()=>({width:480,height:320,close(){}})};
 doc.createElement=tag=>tag==='canvas'?{getContext:()=>({fillRect(){},drawImage(){}}),toDataURL:()=>picture}:make(tag);
 vm.runInNewContext(body,ctx);
 win.bananLearning.open();assert.equal(requests,0);
 win.bananLearning.setMember('member-c');win.bananLearning.open();await new Promise(setImmediate);
 assert.equal(requests,1);assert.equal(byId('learningPicker').value,'revit-tehran');assert.deepEqual(Object.keys(get(ls,'member-c').courses),[]);
 byId('learningAdd').events.click();assert.deepEqual(Object.keys(get(ls,'member-c').courses),['revit-tehran']);
 const panel=byId('learningSaved');const detail=panel.children[0].children.find(x=>x.tag==='details'),first=detail.children[1].children[0];first.checked=true;first.events.change();
 assert.deepEqual(get(ls,'member-c').courses[course.id],[course.lessons[0].url]);
 assert.ok(panel.children[0].children.some(x=>x.href===course.lessons[1].url));
 byId('memberPhotoInput').files=[{type:'image/png',size:850}];await byId('memberPhotoInput').events.change();
 assert.equal(get(ls,'member-c').photo,picture);assert.match(byId('deskAvatar').style.backgroundImage,/^url/);
 win.bananLearning.setMember('');assert.equal(panel.children.length,0);assert.equal(byId('deskAvatar').style.backgroundImage,'');
 win.bananLearning.setMember('member-b');assert.ok(!panel.children.some(x=>x.tag==='article'));
 win.bananLearning.setMember('member-c');assert.ok(panel.children.some(x=>x.tag==='article'));assert.equal(byId('memberPhotoRemove').disabled,false);
 byId('memberPhotoRemove').events.click();assert.equal(get(ls,'member-c').photo,'');
 assert.match(fs.readFileSync(path.join(__dirname,'../account.html'),'utf8'),/globalThis\.bananLearning\?\.setMember\(id\)/);
 console.log('PASS learning: explicit bookmark, per-member storage, manual lesson progress, next link, local avatar lifecycle, teardown');
})().catch(e=>{console.error(e);process.exitCode=1});
