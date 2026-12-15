const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ids=[...read('wan-video.html').matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
const byId=Object.fromEntries(ids.map(x=>[x,{addEventListener(e,fn){this[e]=fn;},focus(){this.focused=true;}}]));
const select=(id,value,text)=>Object.assign(byId[id],{value,selectedOptions:[{text}]});
select('duration','5','۵ ثانیه');select('resolution','720P','۷۲۰p');select('ratio','16:9','افقی ۱۶:۹');
byId['first-frame'].files=[];
let seen=[];
vm.runInNewContext(read('assets/wan-video.mjs'),{document:{getElementById(id){assert.ok(byId[id],id);return byId[id];}},
 fetch:async u=>{seen.push(u);return {json:async()=>JSON.parse(read('wan-config.json'))};}});
byId.example.click();assert.match(byId.prompt.value,/حرکت نرم/);assert.ok(byId.prompt.focused);
byId.generator.submit({preventDefault(){}});
assert.match(byId.status.textContent,/۵ ثانیه.*۷۲۰p.*هیچ درخواستی ارسال نشد/);
assert.deepEqual(seen,['./wan-config.json']);
console.log('PASS: sample architectural prompt, dimensions and no external submission in preview.');
