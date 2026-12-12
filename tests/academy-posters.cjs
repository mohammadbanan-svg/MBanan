'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const home=read('index.html');
const i=home.indexOf('<section id="academy-posters"'),j=home.indexOf('</section>',i);
assert.ok(home.indexOf('id="roleHub"')<home.indexOf('id="motionStudio"')&&home.indexOf('id="motionStudio"')<i&&i<j&&j<home.indexOf('id="fileCenterHero"'));
const block=home.slice(i,j), ids=[];
const events=JSON.parse(read('academy-data.json')).events;
const labels={public:'رایگان',provider:'دسترسی با خرید دوره',none:'فقط پوستر یا فایل'};
let date='9999';
for(const match of block.matchAll(/<li><a class="mb-poster-card" href="\.\/course\.html\?course=([-a-z0-9]+)">([\s\S]*?)<\/a><\/li>/g)){
 const [,id,html]=match;
 const event=events.find(e=>e.id===id);
 assert.ok(event&&['recordings','materials'].includes(event.archiveKind));assert.ok(event.sortDate<=date);date=event.sortDate;
 assert.ok(html.includes('src="'+event.thumbnail.image+'"'));assert.ok(html.includes('loading="lazy" decoding="async"'));
 assert.equal(fs.readFileSync(path.join(root,event.thumbnail.image)).toString('ascii',8,12),'WEBP');
 assert.ok(html.includes('datetime="'+event.sortDate+'">'+event.date));
 assert.ok(html.includes('>'+labels[event.recording]+'</span>'));ids.push(id);
}
assert.equal(ids.length,6);assert.equal(new Set(ids).size,6);
assert.match(block,/aria-label="کنترل نوار پوسترها" hidden/);
assert.match(read('sw.js'),/'assets\/academy-posters\.css','assets\/academy-posters\.js'/);
assert.match(read('assets/academy-posters.css'),/prefers-reduced-motion:reduce/);
const code=read('assets/academy-posters.js');
const make=()=>({handlers:{},addEventListener(n,f){this.handlers[n]=f},textContent:'',disabled:false,hidden:false});
function simulate({reduced=false}={}){
 let seq=0,now=1000,offset=0,observer;
 const timers=new Map(),calls=[];
 const actions=make(),toggle=make(),back=make(),next=make(),status=make(),viewport=make(),block=make();
 actions.hidden=true;viewport.clientWidth=200;viewport.scrollWidth=600;
 viewport.getBoundingClientRect=()=>({right:300,left:100});
 viewport.scrollBy=({left,behavior})=>{calls.push({left,behavior});offset+=left};
 const cards=Array.from({length:6},(_,i)=>({getBoundingClientRect:()=>({right:300-i*100-offset,left:205-i*100-offset}),querySelector:()=>({textContent:'fixture '+i})}));
 const nodes={'.mb-posters-viewport':viewport,'.mb-posters-actions':actions,'[data-poster-toggle]':toggle,'[data-poster-back]':back,'[data-poster-next]':next,'[data-poster-status]':status};
 block.querySelector=s=>nodes[s];block.querySelectorAll=()=>cards;
 const document=Object.assign(make(),{getElementById:()=>block});
 const reduce=Object.assign(make(),{matches:reduced});
 const context={window:Object.assign(make(),{matchMedia:()=>reduce,IntersectionObserver:true}),getComputedStyle:()=>({direction:'rtl'}),document,
 IntersectionObserver:class {constructor(cb){observer=cb}observe(){}},
 Intl,Date:{now:()=>now},setTimeout:f=>{timers.set(++seq,f);return seq},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(code,context);
 const view=visible=>observer([{isIntersecting:visible,intersectionRatio:visible?1:0}]);
 function tick(){now+=7201;const list=[...timers.values()];timers.clear();for(const f of list)f()}
 const key=k=>viewport.handlers.keydown({key:k,preventDefault(){}});
 return {calls,view,tick,key,timers,actions,toggle,next,back,status,viewport,block,reduce,document};
}
const idle=simulate();
assert.equal(idle.actions.hidden,false);assert.equal(idle.timers.size,0);
idle.view(true);assert.equal(idle.timers.size,1);idle.tick();
assert.equal(idle.calls[0].left,-100);assert.equal(idle.status.textContent,'');
idle.block.handlers.mouseenter();assert.equal(idle.timers.size,0);
idle.block.handlers.mouseleave();assert.equal(idle.timers.size,1);
idle.block.handlers.focusin({target:idle.next});assert.equal(idle.timers.size,0);assert.equal(idle.toggle.textContent,'شروع چرخش');
idle.next.handlers.click();assert.equal(idle.calls.at(-1).left,-100);assert.match(idle.status.textContent,/fixture 2/);
idle.key('ArrowRight');assert.equal(idle.calls.at(-1).left,100);
idle.key('Home');assert.equal(idle.calls.at(-1).left,100);idle.key('End');assert.equal(idle.calls.at(-1).left,-400);
idle.next.handlers.click();assert.equal(idle.calls.at(-1).left,400);
idle.toggle.handlers.click();assert.equal(idle.timers.size,1);idle.view(false);assert.equal(idle.timers.size,0);
idle.view(true);idle.document.hidden=true;idle.document.handlers.visibilitychange();assert.equal(idle.timers.size,0);
const micro=simulate({reduced:true});micro.view(true);assert.equal(micro.timers.size,0);
micro.next.handlers.click();assert.equal(micro.calls[0].behavior,'auto');
const pause=simulate();pause.view(true);pause.toggle.handlers.pointerdown();pause.block.handlers.focusin({target:pause.toggle});
pause.toggle.handlers.click();assert.equal(pause.timers.size,0);assert.match(pause.toggle.textContent,/شروع/);
console.log('PASS posters: real archive records, access labels and dates, lazy images, no-script links, RTL controls, keyboard, pause, viewport and reduced motion.');
