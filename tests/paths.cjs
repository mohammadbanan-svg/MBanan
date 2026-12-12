'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const page=read('paths.html');
const academy=JSON.parse(read('academy-data.json'));
const books=JSON.parse(read('engineering-data.json')).books;
assert.match(page,/<html lang="fa" dir="rtl">/);
assert.match(page,/<link rel="stylesheet" href="\.\/assets\/paths.css/);
assert.match(read('assets/paths.css'),/@media\(max-width:710px\)\{\.path-grid\{grid-template-columns:minmax\(0,1fr\)\}\}/);
const allIds=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(allIds.length,new Set(allIds).size);
for(const expected of ['revit','earthquake','steel']){
 const section=page.match(new RegExp('<article id="'+expected+'"[\\s\\S]*?</article>'))?.[0];
 assert.ok(section,expected);
 assert.equal((section.match(/<li>/g)||[]).length,3);
 assert.match(section,/<details><summary>خودآزمایی:/);
}
for(const match of page.matchAll(/\bhref="([^"]+)"/g)){
 const value=match[1],u=new URL(value,'https://example.test/paths.html');
 assert.equal(u.origin,'https://example.test');
 const target=u.pathname.slice(1)||'index.html';
 assert.ok(fs.existsSync(path.join(root,target)),value);
 const topic=u.searchParams.get('topic'),course=u.searchParams.get('course'),chapter=u.searchParams.get('chapter');
 if(topic)assert.ok(academy.categories.some(c=>c.id===topic),value);
 if(chapter)assert.ok(books.some(b=>Number(b.number)===Number(chapter)),value);
 if(course){
  const event=academy.events.find(e=>e.id===course);assert.equal(event?.recording,'public');
  if(course==='revit-tehran'){assert.equal(event.materials.length,11);assert.ok(event.links.some(l=>l.label.includes('فایل‌های تمرینی')))}
 }
 if(u.hash){
  const anchor=u.hash.slice(1);
  if(target==='course.html')assert.match(read('course.js'),new RegExp("['\"]#"+anchor+"['\"]"));
  else assert.ok(read(target).includes('id="'+anchor+'"'),value);
 }
}
for(const f of ['index.html','academy.html','guide.html'])assert.ok(read(f).includes('href="./paths.html"'));
const search=require('../site-search.js');
const list=search.build(JSON.parse(read('resource-catalog.json')),academy,JSON.parse(read('engineering-data.json')),JSON.parse(read('events-data.json')));
for(const [query,id,link] of [
 ['مسیرهای یادگیری','learning-paths','paths.html'],['مسیر یادگیری رویت','path-revit','paths.html#revit'],
 ['مسیر زلزله ۲۸۰۰','path-earthquake','paths.html#earthquake'],['مسیر یادگیری اتصال فولادی','path-steel','paths.html#steel']
]){
 const found=search.search(list,query,'academy').find(x=>x.id===id);
 assert.equal(found?.href,'./'+link,query);
}
assert.match(read('sw.js'),/'paths\.html','assets\/paths\.css'/);
assert.match(JSON.parse(read('site-version.json')).version,/^1\.8\.[0-9]+$/);
console.log('PASS learning paths: three step sequences, actual public source records, internal links and anchors, searchable deep links, responsive layout and offline assets.');
