'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const page=read('toolbox.html');
const name='ابزارهای مهندسی بنان';
assert.ok(page.includes('<h1 id="toolbox-heading">'+name+'</h1>'));
assert.ok(page.includes('<title>'+name+' | Banan AI</title>'));
assert.match(page,/<meta name="description" content="ابزارهای مهندسی بنان:/);
for(const f of ['index.html','account.html','guide.html','units.html'])assert.ok(read(f).includes('href="./toolbox.html">'+name+'</a>'),f);
assert.ok(read('desktop.js').includes("['toolbox','"+name+"','./toolbox.html']"));
for(const f of ['toolbox.html','index.html','account.html','guide.html','units.html','desktop.js'])
 assert.doesNotMatch(read(f),/جعبه[‌ ]ابزار مهندسی/,f);
const search=require('../site-search.js');
const found=search.build().find(r=>r.id==='toolbox');
assert.equal(found.title,name);
assert.equal(found.href,'./toolbox.html');
assert.equal(search.search([found],'جعبه‌ابزار مهندسی','tools').length,1);

assert.match(page,/<html lang="fa" dir="rtl">/);
assert.match(page,/data-tool-filters hidden/);
assert.match(page,/مدل سه‌بعدی و PDF یا DXF به معنی طراحی تأییدشده یا نقشهٔ ساخت نیست/);
const live=page.split('<div class="mb-tool-grid" id="toolbox-cards">')[1].split('</section>')[0];
const pending=page.split('id="next-tools"')[1].split('</section>')[0];
const ready=live.includes('href="./units.html"');
const expectedTools=(ready?8:7)+Number(live.includes('id="banan-media"'))+1;
assert.match(live,/id="wan-video"[\s\S]*?href="\.\/wan-video\.html"/);
assert.equal((live.match(/<article\b/g)||[]).length,expectedTools);
assert.equal(ready,pending.includes('data-release-slot="units"')===false);
if(!ready)assert.match(pending,/data-release-status="pending"[\s\S]*?هنوز منتشر نشده/);
assert.ok(!/href="\.\/units\.html"/.test(pending));
assert.equal((pending.match(/پیشنهادی · منتشر نشده/g)||[]).length,3);
for(const value of page.matchAll(/\bhref="([^"]+)"/g)){
 const u=new URL(value[1],'https://example.test/toolbox.html');
 if(u.origin!=='https://example.test'){assert.ok(['https://drive.google.com','https://t.me'].includes(u.origin),value[1]);continue;}
 const target=u.pathname.slice(1)||'index.html';
 assert.ok(fs.existsSync(path.join(root,target)),value[1]);
 if(u.hash)assert.ok(read(target).includes('id="'+u.hash.slice(1)+'"'),value[1]);
}
const rows=[...live.matchAll(/<article[^>]+data-category="([^"]+)" data-keywords="([^"]+)">([\s\S]*?)<\/article>/g)];
assert.equal(rows.length,expectedTools);
const mk=(props={})=>({...props,hidden:false,events:{},addEventListener(key,fn){this.events[key]=fn},focus(){this.focused=true}});
function render(url){
 const form=mk({hidden:true}),query=mk({value:''}),area=mk({value:'all',options:['all','calc','file','field','reference'].map(value=>({value}))});
 const clear=mk(),status=mk(),cards=rows.map(([,category,keywords,textContent])=>mk({dataset:{category,keywords},textContent}));
 const map={'[data-tool-filters]':form,'#toolbox-query':query,'#toolbox-area':area,'#toolbox-reset':clear,'#toolbox-count':status};
 const box={querySelector:s=>map[s],querySelectorAll:()=>cards};
 vm.runInNewContext(read('assets/toolbox.js'),{document:{getElementById:()=>box},location:new URL('https://example.test/toolbox.html'+url),URLSearchParams,Intl});
 const visible=()=>cards.filter(c=>!c.hidden);
 return {form,query,area,clear,status,visible};
}
const a=render('?q=اتبس&area=file');
assert.equal(a.form.hidden,false);assert.equal(a.visible().length,ready?2:1);assert.ok(a.visible().some(c=>/مرکز فایل مهندسی/.test(c.textContent)));
a.query.value='سیف';a.query.events.input();assert.equal(a.visible().length,ready?2:1);
a.area.value='field';a.query.value='';a.area.events.change();assert.equal(a.visible().length,2);
a.query.value='هیچ نتیجه تست';a.query.events.input();assert.equal(a.visible().length,0);assert.match(a.status.textContent,/پیدا نشد/);
a.clear.events.click();assert.equal(a.visible().length,expectedTools);assert.equal(a.query.focused,true);
const wan=render('?q=Wan&area=file');assert.equal(wan.visible().length,1);assert.match(wan.visible()[0].textContent,/ویدئوساز Wan/);
const b=render('?q=٢٨٠٠');assert.ok(b.visible().some(c=>/اولویت/.test(c.textContent)===false&&c.dataset.category==='reference'));
assert.ok(b.visible().length>=2);
assert.match(read('assets/toolbox.css'),/@media\(max-width:640px\)/);
console.log('PASS toolbox: live tool/guide links, safe limitations, planned status, responsive filter, ETABS/SAFE aliases, Persian/Arabic digits, and empty/reset states.');
