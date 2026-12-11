import {firefox} from '../academy/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const browser=await firefox.launch({headless:true,timeout:14000});
try {
 const page=await browser.newPage({viewport:{width:980,height:850}});
 const outbound=[],errors=[];
 page.on('request',req=>{if(!req.url().startsWith('http://127.0.0.1:8753/')||req.method()!=='GET')outbound.push([req.method(),req.url()]);});
 page.on('pageerror',err=>errors.push(String(err)));
 await page.goto('http://127.0.0.1:8753/viewer.html');
 await page.waitForFunction(()=>window.demoData||window.demoError,{}, {timeout:20000});
 const state=()=>page.evaluate(()=>({data:window.demoData,error:window.demoError,visible:window.visibleMembers,status:document.querySelector('#status').textContent}));
 const initial=await state();
 assert.ok(initial.data,initial.error); assert.deepEqual([initial.data.schema,initial.data.storeys,initial.data.columns,initial.data.beams,initial.data.slabs],['IFC4',2,4,2,2]); assert.equal(initial.visible,8);
 const pixels=()=>page.evaluate(()=>{
  const c=document.querySelector('canvas'), gl=window.demoData.mode==='WebGL 2'?c.getContext('webgl2'):null;
  const buf=gl?new Uint8Array(c.width*c.height*4):c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  if(gl)gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
  let hash=1,green=0,amber=0,blue=0;
  for(let i=0;i<buf.length;i+=4){
   const [r,g,b]=[buf[i],buf[i+1],buf[i+2]];
   if(g>100&&g>r*1.35&&g>b*1.04)green++;
   if(r>100&&r>g*1.18&&g>b*1.13)amber++;
   if(b>109&&b>r*1.25&&b>g*1.15)blue++;
   hash=(Math.imul(hash,31)+r+g*5+b*3)>>>0;
  }
  return {hash,green,amber,blue,w:c.width};
 });
 const all=await pixels(); assert(all.green>100&&all.amber>100&&all.blue>100);
 await page.screenshot({path:'viewer-desktop.png'});
 const slab=page.getByRole('checkbox',{name:/دال/});
 await slab.uncheck();
 assert.equal((await state()).visible,6);
 const filtered=await pixels();assert.notEqual(filtered.hash,all.hash);
 await slab.check();assert.equal((await state()).visible,8);
 const field=await page.locator('canvas').boundingBox();
 await page.mouse.move(field.x+field.width*.51,field.y+field.height*.51);
 await page.mouse.down();await page.mouse.move(field.x+field.width*.62,field.y+field.height*.62,{steps:8});await page.mouse.up();
 const turned=await pixels();assert.notEqual(turned.hash,all.hash);
 await page.getByRole('button',{name:'بزرگ‌نمایی',exact:true}).click();
 const zoomed=await pixels();assert.notEqual(zoomed.hash,turned.hash);
 await page.getByRole('button',{name:'نمای اولیه',exact:true}).click();
 assert.equal((await pixels()).hash,all.hash);
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(140);
 const narrow=await pixels();assert(narrow.w<390&&narrow.green>100&&narrow.amber>100&&narrow.blue>100);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'viewer-narrow.png'});
 await page.locator('#file').setInputFiles('ColumnSample.ifc');
 await page.waitForFunction(()=>window.demoData?.columns===1);
 assert.equal((await state()).visible,1);
 await page.locator('#file').setInputFiles({name:'invalid.ifc',mimeType:'application/octet-stream',buffer:Buffer.from('invalid')});
 await page.waitForFunction(()=>window.demoData===null);
 assert.equal((await state()).visible,0);
 assert.match((await state()).status,/معتبر نیست/);
 assert.deepEqual(outbound,[]);assert.deepEqual(errors,[]);
 console.log({model:initial.data, all,filtered,turned,zoomed,narrow,localImport:true,invalidRejected:true,outbound});
} finally { await browser.close(); }
