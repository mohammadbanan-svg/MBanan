'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const r=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const bundle=r('steel-connections.html'),data=JSON.parse(bundle.match(/id="embedded">(.*?)<\/script>/s)[1]),html=data.bfp;
const code=html.match(/<script>([\s\S]*)<\/script>/)[1],dom=new Map(),results=[];
let frame,drawCount=0,stationNodes=[];
const literals={frame:'smf',columnType:'i',webGrade:'a325',reference:'ir',weldType:'cjp',filler:'0',slab:'no',span:'5400',mass:'160'};
function el(tag='div',id=''){return {tag,id,dataset:{},className:'',value:literals[id]??'',children:[],attributes:{},listeners:{},clientWidth:390,clientHeight:280,
 classList:{toggle(){},contains(){return false}},
 get lastElementChild(){return this.children.at(-1)},
 append(...xs){for(const x of xs){if(typeof x==='object'){x.parent=this;if(x.id)dom.set(x.id,x);}this.children.push(x);}},
 replaceChildren(){this.children=[];if(id==='drawings')stationNodes=[];},
 addEventListener(k,h){this.listeners[k]=h},setAttribute(k,v){this.attributes[k]=v;},
 matches(q){return q.split(',').includes(this.tag);},
 closest(){return this.dataset.key?this:this.parent?.closest();},
 set innerHTML(s){this.markup=s;if(id==='drawings')stationNodes=[...s.matchAll(/class="station[^"]*"[^>]*data-key="([^"]+)"/g)].map(m=>Object.assign(el('g'),{dataset:{key:m[1]}}));},
 get innerHTML(){return this.markup??'';},
 getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}},setPointerCapture(){},
 getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){drawCount++},clearRect(){}}},
 click(){if(tag==='a'&&this.download)results.at(-1).name=this.download;}
};}
for(const [,id] of html.split('<script>')[0].matchAll(/id="([^"]+)"/g))dom.set(id,el(id==='orbit'?'canvas':'div',id));
const c={document:{getElementById:x=>dom.get(x),createElement:tag=>el(tag),querySelectorAll(){
 return [...stationNodes,...dom.get('holes').children.flatMap(tr=>[tr,tr.children[0].children[0]])];
}},window:{addEventListener(){}},devicePixelRatio:1,TextEncoder,Blob,URL:{createObjectURL(b){results.push({b});return'blob:test'},revokeObjectURL(){}},setTimeout(){},note(data){frame=data;}};
const pos=code.lastIndexOf("'use strict';");
const observe=";const real=SteelRaster.render;SteelRaster.render=(...args)=>{const r=real(...args);if(args[7])note({...r,selected:args[7].selected});return r};globalThis.bfp=BFP;globalThis.link=BFPLinked;globalThis.raster=real;";
vm.runInNewContext(code.slice(0,pos)+observe+code.slice(pos),c);
const $=x=>dom.get(x),rows=()=> $('holes').children;
const pick=k=> rows().find(r=>r.dataset.key===k)?.children[0]?.children[0];
const svg=k=>stationNodes.find(r=>r.dataset.key===k);
A.equal(rows().length,24);
A.ok(frame.picks.some(Boolean));
$('view-top').onclick();
const p0=frame.picks.findIndex(v=>v>=11&&v<=20);A.ok(p0>=0);
const eid=frame.picks[p0],k='T-F'+(eid-10),x=p0%390,y=Math.floor(p0/390);
const initial=frame.rgba[p0*4];
$('orbit').listeners.pointerdown({clientX:x,clientY:y,pointerId:4,button:0});
$('orbit').listeners.pointerup({clientX:x,clientY:y,pointerId:4,pointerType:'mouse'});
A.equal(frame.selected,eid);A.equal(svg(k).attributes['aria-pressed'],'true');A.equal(pick(k).attributes['aria-pressed'],'true');
A.notEqual(frame.rgba[p0*4],initial);
$('drawings').listeners.click({target:svg('B-F1')});A.equal(pick('B-F1').attributes['aria-pressed'],'true');A.equal(frame.selected,1);A.ok(frame.picks.includes(1));
$('holes').listeners.click({target:pick('W1')});A.equal(svg('W1').attributes['aria-pressed'],'true');A.ok(frame.picks.includes(21));
$('drawings').listeners.keydown({key:'Enter',preventDefault(){},target:{...svg('T-F3'),closest(){return this;}}});
A.equal(pick('T-F3').attributes['aria-pressed'],'true');
$('orbit').listeners.pointerdown({clientX:102,clientY:101,pointerId:5,button:0});
$('orbit').listeners.pointermove({clientX:127,clientY:113,pointerId:5});
$('orbit').listeners.pointerup({clientX:127,clientY:113,pointerId:5,pointerType:'touch'});
A.equal(pick('T-F3').attributes['aria-pressed'],'true');
$('f-ph').value='۳۱';$('fields').listeners.input();
A.match($('drawings').innerHTML,/class="dimension is-out"[^]*?Plate hole Ø31 mm/);
A.ok($('linkedWarnings').children.some(a=>a.href?.includes('#page=220')&&a.textContent.includes('۱۰–۲–۹–۶')));
A.equal(pick('T-F3').attributes['aria-pressed'],'true'); // input changes preserve a still-existing station
$('reference').value='aisc';$('reference').onchange();
A.doesNotMatch($('drawings').innerHTML,/class="dimension is-out"/);
$('f-nf').value='2';$('fields').listeners.input();A.equal(rows().length,12);
$('clear-pick').onclick();A.equal(frame.selected,0);
$('f-pl').value='-1';$('fields').listeners.input();A.equal($('pdf').disabled,true);A.equal(svg('T-F1'),undefined);A.equal(rows().length,0);
$('reset').onclick();A.equal(rows().length,24);
const before=drawCount;for(const f of ['pdf','dxf','glb'])$(f).onclick();A.equal(results.length,3);A.ok(drawCount>=before);
Promise.all(results.map(x=>x.b.arrayBuffer())).then(([pdf,dxf,glb])=>{
 A.equal(Buffer.from(pdf).toString('ascii',0,4),'%PDF');
 A.match(Buffer.from(dxf).toString('utf8'),/\$INSUNITS/);
 A.equal(Buffer.from(glb).toString('ascii',0,4),'glTF');console.log('PASS BFP: visible 3D pick and glow, SVG keyboard and pointer, table sync, rotate vs tap, IR example ph=31 with clause, AISC switch, invalid-state reset and exports.');
}).catch(e=>{console.error(e);process.exitCode=1});
