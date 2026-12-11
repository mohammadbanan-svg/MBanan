import {firefox} from '../academy/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const browser=await firefox.launch({headless:true,timeout:14000,firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false}});
try{
 const page=await browser.newPage({viewport:{width:980,height:760}});
 const outgoing=[], errors=[];
 page.on('request',req=>{if(!req.url().startsWith('http://127.0.0.1:8753/'))outgoing.push(req.url());});
 page.on('pageerror',err=>errors.push(String(err)));
 await page.goto('http://127.0.0.1:8753/viewer.html');
 await page.waitForFunction(()=>window.demoData||window.demoError,{},{timeout:20000}).catch(()=>{});
 const state=await page.evaluate(()=>({data:window.demoData,error:window.demoError,status:document.querySelector('#status').textContent}));
 console.log({state,outgoing,errors});assert.ok(state.data,state.error);
 const {mode,...facts}=state.data;assert.deepEqual(facts,{schema:'IFC4',columns:1,storeys:1,meshes:1,tris:12});
 const pixels=()=>page.evaluate(()=>{
  const c=document.querySelector('canvas'), gl=window.demoData.mode==='WebGL 2'?c.getContext('webgl2'):null;
  const buf=gl?new Uint8Array(c.width*c.height*4):c.getContext('2d').getImageData(0,0,c.width,c.height).data;if(gl)gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
  let green=0,hash=1;
  for(let i=0;i<buf.length;i+=4){if(buf[i+1]>105 && buf[i+1]>buf[i]*1.3 && buf[i+1]>buf[i+2]*1.05)green++;
   hash=(Math.imul(hash,31)+buf[i]+buf[i+1]*5+buf[i+2]*3)>>>0;}
  return {green,hash,width:c.width,height:c.height,mode:window.demoData.mode};
 });
 const first=await pixels(); assert.ok(first.green>1000);
 await page.screenshot({path:'viewer-desktop.png'});
 const box=await page.locator('canvas').boundingBox();
 await page.mouse.move(box.x+box.width*.5,box.y+box.height*.52);await page.mouse.down();await page.mouse.move(box.x+box.width*.66,box.y+box.height*.6,{steps:8});await page.mouse.up();
 const turned=await pixels();assert.notEqual(first.hash,turned.hash);assert.ok(turned.green>1000);
 await page.mouse.wheel(0,-170);await page.waitForTimeout(100);
 const zoom=await pixels();assert.notEqual(turned.hash,zoom.hash);
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
 const mobile=await pixels();assert.ok(mobile.green>500);assert.ok(mobile.width<390);
 await page.screenshot({path:'viewer-narrow.png'});
 await page.locator('#file').setInputFiles('ColumnSample.ifc');
 await page.waitForFunction(()=>window.demoData?.tris===12);
 assert.deepEqual(outgoing,[]); assert.deepEqual(errors,[]);
 console.log({first,turned,zoom,mobile,outgoing,closedLoop:true});
}finally{await browser.close();}
