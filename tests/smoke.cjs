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
function run(L,EI,support,type,a,b,p,checks) {
  const ids={L:{value:L},EI:{value:EI},support:{value:support},loads:{children:[{dataset:{id:1}}]},
    enabled1:{checked:true},type1:{value:type},a1:{value:a},b1:{value:b},p1:{value:p},pos1:{},supportGrid:{children:[]}};
  const $=id=>ids[id]??(ids[id]={});
  const state=vm.createContext({$,csv:'',num:id=>Number($(id).value),drawScheme:()=>{},fmt:n=>n.toPrecision(7)});
  vm.runInContext(solve+';solve()',state);
  const values=$('results').textContent.split('\n').map(line=>Number(line.match(/=\s*(-?[0-9.]+)/)?.[1]));
  assert.equal(values.length,7,$('results').textContent);
  if(checks)checks(ids,state.csv);
  return values;
}
const [ra,rb,,, ,m,d]=run(6,18000,'simple','udl',0,6,12);
assert.deepEqual([ra,rb,m,d],[36,36,54,11.25]);
const fixed=run(6,18000,'fixed','udl',0,6,12);
assert.deepEqual([fixed[0],fixed[1],fixed[2],fixed[3],fixed[6]],[36,36,36,-36,2.25]);
const cant=run(3,18000,'cant','point',3,3,12);
assert.deepEqual([cant[0],cant[1],cant[2],cant[6]],[12,0,36,6]);
const inspect=(ids,csv,expected)=>{
  for(const name of ['shear','moment','deflection']){
    const markup=ids[name].innerHTML;
    assert.match(markup,new RegExp('clip-path="url\\(#'+name+'-pos\\)"'));
    assert.match(markup,new RegExp('clip-path="url\\(#'+name+'-neg\\)"'));
    assert.ok(!/NaN|Infinity/.test(markup));
  }
  const rows=csv.split('\n');
  assert.equal(rows.shift(),'x_m,V_kN,M_kNm,deflection_m');
  const mid=rows.map(r=>r.split(',').map(Number)).find(r=>r[0]===3);
  assert.equal(mid[3],expected/1000);
  assert.ok(ids.deflection.innerHTML.includes('>'+expected.toString().replace('-','−')+'</text>') || ids.deflection.innerHTML.includes('>+'+expected+'</text>'));
};
run(6,18000,'simple','udl',0,6,12,(ids,csv)=>inspect(ids,csv,-11.25));
run(6,18000,'simple','udl',0,6,-12,(ids,csv)=>inspect(ids,csv,11.25));
run(6,18000,'simple','udl',0,6,0,(ids)=>assert.doesNotMatch(ids.deflection.innerHTML,/clip-path=/));
const home=read('index.html');
const order=['id="roleHub"','id="motionStudio"','مهندسی دقیق‌تر،'].map(x=>home.indexOf(x));
assert.ok(order[0]>=0 && order[0]<order[1] && order[1]<order[2]);
assert.equal((home.match(/id="motionStudio"/g)||[]).length,1);
assert.equal(home.match(/<video\b[^>]*>/)?.[0]?.includes(' muted'),false);
console.log('PASS: field CSV/checklists, beam reference cases, signed charts with mm and zero, homepage order and sound.');
const field=read('field.html');
for(const [key,title] of [['calc','محاسبات'],['supervision','نظارت'],['construction','اجرا']]){
  const start=home.indexOf('data-palette-card="'+key+'"');
  const tile=home.slice(start,home.indexOf('</a>',start));
  assert.ok(tile.includes('<svg')&&tile.includes('<span>'+title+'</span>'));
  const icons=tile.match(/class="mb-role-emoji" aria-hidden="true">((?:<span>[^<]+<\/span>){3})<\/span>/);
  assert.ok(icons);
  assert.ok(field.includes(icons[1]));
}
assert.ok(field.includes("$('headingConstruction').hidden=role!=='construction'"));
const acad=read('academy.html'),academicEvents=JSON.parse(read('academy-data.json')).events;
const registrationEvents=JSON.parse(read('events-data.json')).events;
const showcase=home.split('<div class="mb-showcase">')[1].split('مهندسی دقیق‌تر،')[0];
assert.ok(showcase.includes('id="motionStudio"')&&showcase.includes('id="mb-academy-heading"'));
const selected=[...showcase.matchAll(/academy\.html\?event=([\w-]+)#academy-catalog/g)].map(m=>m[1]);
assert.equal(new Set(selected).size,1);
const brandTools=home.match(/<div class="mb-header-tools">.*?<\/button><\/div>/)?.[0];
assert.ok(brandTools?.includes('Banan AI')&&brandTools.includes('mbanan-telegram.webp')&&brandTools.includes('id="theme"'));
const homeCss=read('assets/home-motion.css');
assert.ok(showcase.indexOf('id="mb-academy-heading"')<showcase.indexOf('id="motionStudio"'));
assert.match(homeCss,/grid-template-areas:"academy resources motion";align-items:stretch/);
assert.match(homeCss,/\.mb-header-tools\{[^}]*margin-inline-start:auto/);
assert.match(homeCss,/padding:var\(--showcase-padding\)/);
function element(){return {children:[],dataset:{},set innerHTML(_){this.children=[]},setAttribute(){},append(...args){this.children.push(...args)},prepend(...args){this.children.unshift(...args)}}}
(async()=>{
  for(const id of selected){
    assert.ok(academicEvents.some(e=>e.id===id));
    const cache={search:{value:''}};
    const context={document:{getElementById:k=>cache[k]??(cache[k]=element()),createElement:element,createElementNS:element},URL,URLSearchParams,location:new URL('https://example.com/academy.html?event='+id+'#academy-catalog'),history:{replaceState(){}},fetch:async()=>({ok:true,json:async()=>({events:academicEvents})})};
    vm.runInNewContext(acad.match(/<script>([\s\S]*?)<\/script>/)[1],context);
    await new Promise(setImmediate);
    assert.equal(cache.cards.children.filter(x=>x.className==='card archive-card').length,1);
    assert.ok(cache.cards.children[0].children.some(e=>e.textContent===academicEvents.find(x=>x.id===id).title));
    cache.featuredControls.children[0].onclick();
    assert.equal(cache.cards.children.length,academicEvents.filter(x=>x.archiveKind==='recordings').length);
  }
  console.log('PASS: academy showcase, event links and reset, header branding.');
})().catch(e=>{console.error(e);process.exitCode=1});
assert.ok(home.includes('data-site-version="fa">۱٫۸٫۳۰<')&&home.includes('<span>👨‍💻</span><span>🧮</span><span>📊</span>'));
(async()=>{
 const listeners={},calls=[],saved=[],scope='https://example.com/MBanan/'; let offline=false;
 const cache={put:async(key)=>saved.push(key),match:async(key)=>'cached:'+key};
 const net={ok:true,type:'basic',clone(){return this}};
 vm.runInNewContext(read('sw.js'),{URL,Response,self:{registration:{scope},addEventListener:(event,cb)=>listeners[event]=cb},caches:{open:async()=>cache},
   fetch:async(req,opt)=>{calls.push([req.url,opt?.cache]);if(offline)throw Error('offline');return net;}});
 const request=(path='',mode='navigate',method='GET')=>{let p;listeners.fetch({request:{url:scope+path,mode,method},respondWith:x=>{p=x}});return p};
 assert.equal(await request(),net);assert.deepEqual(calls.at(-1),[scope,'no-cache']);assert.equal(saved.at(-1),scope+'index.html');
 assert.equal(await request('assets/home-motion.css?v=1818','cors'),net);assert.equal(calls.at(-1)[1],'no-cache');
 assert.equal(request('live.html','cors','POST'),undefined);
 assert.equal(request('media/mbanan-solat-wide.mp4','cors'),undefined);
 offline=true;assert.equal(await request(),'cached:'+scope+'index.html');
 assert.equal(await request('live.html?event=2800-panel'),'cached:'+scope+'offline.html');
 console.log('PASS: canonical homepage revalidation, offline cache, emoji.');
})().catch(e=>{console.error(e);process.exitCode=1});

for(const page of [home,acad]){assert.match(page,/>آکادمی دکتر محمد بنان</);assert.doesNotMatch(page,/آکادمی مهندسی/)}

assert.ok(showcase.indexOf('id="mb-academy-heading"')<showcase.indexOf('id="mb-resources-heading"')&&showcase.indexOf('id="mb-resources-heading"')<showcase.indexOf('id="motionStudio"'));
assert.match(homeCss,/\.rolegrid,\.mb-showcase\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:12px/);
assert.match(home,/<\/div><\/section>\s*<section id="startHere"[^>]*>[\s\S]*?<\/section>\s*<div class="mb-showcase">/);
assert.ok(showcase.includes('library.html#verified-resources')&&showcase.includes('data-home-catalog="resources"'));
assert.ok(read('library.html').includes('id="verified-resources"'));
const swatches=[...homeCss.matchAll(/(--show-card:#[a-f0-9]{6};--show-wash:[^}]+)/g)].map(m=>Object.fromEntries([...m[1].matchAll(/--show-([\w-]+):#([a-f0-9]{6})/g)].map(x=>[x[1],x[2]])));
assert.equal(swatches.length,4);
assert.equal(new Set(swatches.map(s=>s.card)).size,4);
assert.match(home,/\.motionstudio\{[^}]*background:#081725/);
function luma(hex){return [0,2,4].reduce((sum,i)=>{const x=parseInt(hex.slice(i,i+2),16)/255;return sum+[.2126,.7152,.0722][i/2]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0)}
for(const colors of swatches)for(const fill of ['card','wash','item'])for(const label of ['ink','muted','accent']){
  const [a,b]=[luma(colors[fill]),luma(colors[label])].sort((x,y)=>x-y);
  assert.ok((b+.05)/(a+.05)>=4.5,fill+' / '+label+' contrast');
}
console.log('PASS: distinct showcase backgrounds and text contrast in both themes.');

assert.match(homeCss,/\.mb-showcase #motionStudio\{background:#1c4050/);

const curated=JSON.parse(read('resource-catalog.json'));
const uupload=/^https:\/\/my\.uupload\.ir\/dl\/[a-z0-9]+$/i;
assert.equal(new Set(curated.items.map(x=>x.id)).size,curated.items.length);
for(const id of [...Array.from({length:24},(_,i)=>i+1),2800]){const rec=curated.items.find(x=>x.id==='code-ref-'+id);assert.ok(rec?.links.some(l=>uupload.test(l.url)),String(id));assert.ok(rec.links.every(l=>uupload.test(l.url)||l.url==='https://t.me/MBanan/1968'));}
assert.equal(academicEvents.find(x=>x.id==='revit-tehran').materials.length,11);
assert.ok(showcase.includes('mbanan-github-wide.mp4')&&showcase.includes('https://t.me/MBanan/2125'));
assert.ok(!read('sw.js').includes('mbanan-github-wide.mp4'));
console.log('PASS: 24 regulation topics plus 2800 use Uupload; archive and motion sources.');
for(const page of [home,read('files.html')]){
  assert.equal((page.match(/<div data-file-center>/g)||[]).length,1);
  assert.ok(page.includes('./file-center.js?v=1820')&&page.includes('./assets/file-center.css?v=1820'));
}
assert.match(home,/<section id="fileCenterHero"[^>]*>[\s\S]*مهندسی دقیق‌تر[\s\S]*<div data-file-center>/);
assert.ok(!home.includes("$('heroStories')")&&!home.includes("$('frame').innerHTML"));
assert.match(read('sw.js'),/'file-center\.js','assets\/file-center\.css'/);
(async()=>{
  const scoped={};let picks=0,readCount=0,clipboard;
  const make=tag=>({tag,children:[],dataset:{},style:{},replaceChildren(){this.children=[]},classList:{add(){},remove(){}},append(...els){this.children.push(...els)},set innerHTML(v){this.children=[];this.html=v},textContent:'',setAttribute(){},click(){if(tag==='files')picks++}});
  const root=make('root');
  root.querySelector=s=>{const k=s.match(/data-mbfc="(.*?)"/)[1];return scoped[k]??(scoped[k]=make(k));};
  const get=k=>root.querySelector('[data-mbfc="'+k+'"]');
  const pick={addEventListener(_,cb){this.open=cb}};
  const env={document:{querySelector:s=>s==='[data-file-center]'?root:pick,createElement:make,body:make('body')},navigator:{clipboard:{writeText:async t=>{clipboard=JSON.parse(t)}}},URL,File,window:{print(){}},setTimeout};
  vm.runInNewContext(read('file-visuals.js'),env);
  vm.runInNewContext(read('file-center.js'),env);
  assert.match(root.html,/type="file" multiple/);
  pick.open({preventDefault(){}});assert.equal(picks,1);
  const model={name:'sample.e2k',size:32,text:async()=>{readCount++;return '$ STORIES\n STORY "Level1"'}};
  const safe={name:'sample.f2k',size:40,text:async()=>{readCount++;return 'TABLE: "GRID LINES"\nLabel=A'}};
  const binary={name:'sample.EDB',size:30,text:async()=>{throw Error('binary must not be read')}};
  const csv={name:'loads.csv',size:24,text:async()=>'Name,Force\nA,3\nB,7'};
  get('files').files=[model,safe,binary,csv];get('files').onchange();
  await new Promise(setImmediate);
  assert.equal(get('preview').hidden,false);
  assert.equal(get('list').children.length,4);
  await get('copy').onclick();assert.equal(clipboard.analysis.type,'text-inventory');
  await get('list').children[1].children[0].onclick();
  await get('copy').onclick();assert.equal(clipboard.analysis.sections['GRID LINES'],1);
  assert.equal(readCount,2);
  await get('list').children[2].children[0].onclick();
  await get('copy').onclick();assert.equal(clipboard.analysis.type,'metadata-only');assert.equal(clipboard.error,undefined);
  await get('list').children[3].children[0].onclick();
  await get('copy').onclick();assert.equal(clipboard.analysis.numericStats[1].mean,5);
  get('clear').onclick();assert.equal(get('preview').hidden,true);assert.equal(get('list').children.length,0);
  get('drop').ondrop({preventDefault(){},dataTransfer:{files:[safe]}});
  await new Promise(setImmediate);
  assert.equal(get('title').textContent,'sample.f2k');assert.equal(get('preview').hidden,false);
  console.log('PASS: file center opens from home, previews E2K/F2K/CSV, detects EDB, handles multiple files and drop.');
})().catch(e=>{console.error(e);process.exitCode=1});

const vCtx=vm.createContext({});vm.runInContext(read('file-visuals.js'),vCtx);
const unsafe={file:'<script>alert(1)</script>.ifc',bytes:1024,capability:'<img>',format:'ifc',analysis:{type:'ifc-record-inventory',schema:'IFC4',uniqueIds:4,duplicateIds:0,entityCounts:{IFCWALL:3,IFCSLAB:1}}};
assert.equal(vCtx.bananFileVisuals.summary(unsafe).rows[0][0],'IFCWALL');
assert.match(vCtx.bananFileVisuals.html(unsafe),/&lt;script&gt;/);
assert.doesNotMatch(vCtx.bananFileVisuals.html(unsafe),/<script>|<img>/);
assert.equal(vCtx.bananFileVisuals.summary({...unsafe,analysis:{type:'metadata-only'}}).rows.length,0);
assert.ok(home.includes('class="mb-register-cta" href="./account.html"'));
const reg=read('registration.html'), live=read('live.html');
assert.match(live,/id="email" type="email"/);assert.match(live,/state.emailReady===true/);assert.doesNotMatch(live,/smsReady|type="tel"/);
assert.match(live,/<form id="register" hidden>/);
assert.ok(!registrationEvents.some(x=>x.live?.registrationApi));
(async()=>{
  const elm={}; const node=tag=>({children:[],append(...x){this.children.push(...x)},textContent:'',tag});
  class FixedDate extends Date{constructor(...a){super(...(a.length?a:['2026-12-11T07:30:00Z']))}}
  vm.runInNewContext(reg.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:k=>elm[k]??(elm[k]=node()),createElement:node},Date:FixedDate,Intl,URL,fetch:async()=>({ok:true,json:async()=>({events:registrationEvents})})});
  await new Promise(setImmediate);assert.equal(elm.events.children.length,2);
  assert.ok(elm.events.children.flatMap(x=>x.children).some(x=>x.href==='https://civilbahonarshiraz.ir/visits/5'));
  console.log('PASS: shareable file report safely escapes data, registration links and disabled email form.');
})().catch(e=>{console.error(e);process.exitCode=1});

const about=home.slice(home.indexOf('<section id="about">'),home.indexOf('class="mb-social"'));
assert.ok(about.includes('id="resume"')&&about.includes('رزومهٔ حرفه‌ای محمد بنان'));
assert.doesNotMatch(about,/سربازی|تأهل|تاریخ تولد|۰۹۱۷/);
const topics=JSON.parse(read('academy-data.json')).categories;
const socialSection=home.match(/<section class="mb-social" id="social-links"[\s\S]*?<\/section>/)?.[0];
assert.match(socialSection,/class="mb-social-link mb-social-instagram" href="https:\/\/www\.instagram\.com\/mohammad\.banan\/" target="_blank" rel="noopener noreferrer"><svg[^>]* aria-hidden="true"[\s\S]*?<span>اینستاگرام<\/span><\/a>/);
assert.ok(home.includes('class="mb-social-link mb-social-aparat" href="https://www.aparat.com/MBanan"'));
(async()=>{
  for(const category of ['concrete','wallpost']){
    assert.ok(acad.includes('topic='+category+'#academy-catalog'));
    const cache={search:{value:''}};
    const context={document:{getElementById:k=>cache[k]??(cache[k]=element()),createElement:element,createElementNS:element},URL,URLSearchParams,location:new URL('https://example.com/academy.html?topic='+category+'#academy-catalog'),history:{replaceState(){}},fetch:async()=>({ok:true,json:async()=>({events:academicEvents,categories:topics})})};
    vm.runInNewContext(acad.match(/<script>([\s\S]*?)<\/script>/)[1],context);
    await new Promise(setImmediate);
    assert.equal(cache.cards.children.filter(x=>x.className==='card archive-card').length,academicEvents.filter(x=>x.archiveKind==='recordings'&&x.categories.includes(category)).length);
    assert.ok(cache.cards.children.length>=4);
  }
  console.log('PASS: concrete and wallpost academy direct topic links, verified personal Aparat account.');
})().catch(e=>{console.error(e);process.exitCode=1});

assert.equal(academicEvents.find(x=>x.id==='concrete-site-seminar-1402').materials.length,4);
assert.equal(academicEvents.find(x=>x.id==='revit-navid-pars-aparat-1401').materials.length,17);

assert.match(reg,/<section id="site-membership"[\s\S]*عضویت عمومی هنوز راه‌اندازی نشده است/);
assert.match(reg,/<section id="current-events"[\s\S]*id="events"/);
assert.doesNotMatch(reg,/<form\b|<input\b/);
const lib=read('library.html'), handbook=JSON.parse(read('engineering-data.json'));
assert.deepEqual(handbook.books.map(x=>x.number).sort((a,b)=>a-b),Array.from({length:24},(_,i)=>i+1));
assert.match(lib,/<section id="standard2800"[\s\S]*<section id="national-catalog"/);
assert.match(lib,/\['چهارم','ویرایش چهارم'\],\['پنجم','ویرایش پنجم'\]/);
assert.match(lib,/\[\.\.\.data.books\].sort\(\(a,b\)=>a.number-b.number\)/);
const videoIds=new Set(academicEvents.filter(x=>x.categories.includes('aparat')).flatMap(x=>[...x.links,...(x.materials||[])]).filter(x=>/^https:\/\/www\.aparat\.com\/v\/[A-Za-z0-9]+$/.test(x.url)).map(x=>x.url));
assert.equal(videoIds.size,28);
assert.equal(academicEvents.filter(x=>x.type==='tutorial').length,7);
assert.match(acad,/topic=aparat#academy-catalog/);
console.log('PASS: full 28-video Aparat inventory, numerical chapters 1–24, separate 2800 editions.');

assert.match(reg,/id="site-membership" class="card register-section register-membership"/);
assert.match(reg,/id="current-events" class="card register-section register-events"/);
assert.match(reg,/register-badge">پنل عضویت/);

assert.match(reg,/main\{width:100%/);
assert.match(reg,/grid-template-areas:"membership events"/);
assert.match(reg,/@media\(max-width:760px\)[\s\S]*grid-template-areas:"membership" "events"/);
assert.match(reg,/<div class="register-layout">\s*<section id="site-membership"[\s\S]*?<section id="current-events"[\s\S]*?id="events"[\s\S]*?<\/section>\s*<\/div>/);

const ncsCard=acad.match(/<article class="card" id="banan-ai-ncs-training">([\s\S]*?)<\/article>/)?.[1];
assert.ok(ncsCard);assert.match(ncsCard,/https:\/\/t\.me\/MBanan\/2176/);assert.match(ncsCard,/https:\/\/t\.me\/MBanan\/2173/);

const release=JSON.parse(read('site-version.json')).version;
assert.equal(release,'1.8.57');assert.ok(!read('desktop.js').includes('DESKTOP STUDIO / 1.8.7'));
assert.match(read('desktop.js'),/data-site-version="en"/);
assert.match(read('sw.js'),/'site-version.json','site-version.js'/);
for(const i of ['index','academy','beam','field','files','library','live','quantity','seismic','registration'])assert.match(read(i+'.html'),/site-version.js\?v=1830/);
assert.equal(academicEvents.length,32);
assert.equal(curated.items.length,103);
const apadana=Array.from({length:4},(_,i)=>academicEvents.find(x=>x.id==='apadana-1404-2-'+(i+1)));
assert.deepEqual(apadana.map(x=>x.materials.length),[7,7,7,6]);
assert.equal(new Set(apadana.flatMap(x=>x.materials.map(y=>y.url))).size,27);
for(let vol=1;vol<=10;vol++){const card=curated.items.find(x=>x.id==='pub55-'+vol);assert.ok(card?.links.some(y=>y.url==='https://t.me/MBanan/'+(619+vol)))}
(async()=>{
  const en={dataset:{siteVersion:'en'}},fa={dataset:{siteVersion:'fa'}};let operations=0;
  vm.runInNewContext(read('site-version.js'),{document:{querySelectorAll:()=>[en,fa]},addEventListener(){},fetch:async(u,o)=>{assert.equal(u,'./site-version.json');assert.equal(o.cache,'no-cache');operations++;return {ok:true,json:async()=>({version:release})}}});
  await new Promise(setImmediate);
  assert.equal(operations,1);assert.equal(en.textContent,'1.8.57');assert.equal(fa.textContent,'۱٫۸٫۵۷');
  console.log('PASS: consolidated desktop/mobile version and audit counts for academy, resources, and volumes.');
})().catch(e=>{console.error(e);process.exitCode=1});
assert.equal(academicEvents.filter(x=>x.archiveKind==='materials').length,4);
assert.equal(academicEvents.filter(x=>x.archiveKind==='recordings').length,28);
assert.ok(academicEvents.every(x=>x.role.includes('محمد بنان')&&/^\d{4}-\d{2}-\d{2}$/.test(x.sortDate)));
assert.ok(academicEvents.every((x,i)=>i===0||academicEvents[i-1].sortDate>=x.sortDate));
assert.ok(!academicEvents.some(x=>x.id==='electrical-handover-fceo'));
assert.match(acad,/id="academy-catalog"[\s\S]*فیلم‌های قابل بازبینی[\s\S]*id="academy-materials"[\s\S]*پوستر یا فایل/);
assert.equal(registrationEvents.filter(x=>x.registrationPage).length,2);
assert.ok(!registrationEvents.some(x=>academicEvents.some(y=>x.id===y.id)));
(async()=>{
 const environment=(kind)=>{
  const input={value:'',addEventListener(_,cb){this.changed=cb}},form={querySelector:()=>input,addEventListener(_,cb){this.submit=cb}};
  const list={...element(),replaceChildren(){this.children=[]}},liveStatus={},more={href:''};
  const root={dataset:{homeCatalog:kind},querySelector:s=>({form,ul:list,'[role=status]':liveStatus,'[data-catalog-more]':more})[s]};
  return {input,list,root,more};
 };
 const a=environment('academy'),r=environment('resources');
 vm.runInNewContext(read('home-catalog.js'),{document:{querySelectorAll:()=>[a.root,r.root],createElement:element},URLSearchParams,fetch:async(path)=>({ok:true,json:async()=>path.includes('academy-data')?{events:academicEvents}:curated})});
 await new Promise(setImmediate);
 assert.equal(a.list.children.length,3);assert.equal(r.list.children.length,3);
 const first=a.list.children[0].children[0];assert.match(first.href,/course=revit-tehran/);
 assert.ok(first.children[1].children.some(x=>x.dateTime==='2026-11-04'));
 a.input.value='وال‌پست';a.input.changed();assert.ok(a.list.children.length>0);assert.match(a.more.href,/\?q=/);
 a.input.value='مقایسه ASCE';a.input.changed();assert.ok(a.list.children.length>=1);
 r.input.value='مبحث ۹';r.input.changed();assert.ok(r.list.children.some(li=>li.children[0].href.includes('chapter=9')));
 r.input.value='ناموجود___';r.input.changed();assert.equal(r.list.children.length,0);
 console.log('PASS: homepage live search, dated placeholders, materials and recordings separate.');
})().catch(e=>{console.error(e);process.exitCode=1});

assert.match(acad,/provider:'دسترسی با خرید دوره'/);
assert.match(acad,/public:'رایگان'/);
assert.match(acad,/id="accessFilters"/);
assert.equal(academicEvents.filter(x=>x.thumbnail).length,30);
for(const x of academicEvents.filter(x=>x.thumbnail)){
 const image=x.thumbnail.image.slice(2);assert.match(image,/^assets\/academy\/[a-z0-9-]+\.webp$/);
 assert.match(x.thumbnail.source,/^https:\/\//);assert.ok(x.thumbnail.alt.includes(x.title));
 const bytes=fs.readFileSync(path.join(__dirname,'..',image));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
}
assert.ok(home.includes('./assets/academy/revit-tehran.webp'));
console.log('PASS: approved access labels and 30 real-event thumbnails.');

assert.match(homeCss,/@supports \(grid-template-rows:subgrid\)\{\s*@media\(min-width:800px\)/);
assert.match(homeCss,/\.mb-showcase \.mb-home-catalog\{display:grid;grid-template-rows:subgrid;grid-row:4\/9\}/);
assert.match(homeCss,/\.mb-showcase \.mb-academy-list\{grid-row:4;align-self:start\}/);
