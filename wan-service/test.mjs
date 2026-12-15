import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{buildBody} from './worker.mjs';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8')+readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const env={WAN_ENABLED:'true',DASHSCOPE_API_KEY:'fake-provider-secret',WAN_ENDPOINT:'https://test.ap-southeast-1.maas.aliyuncs.com',
 SUPABASE_PUBLISHABLE_KEY:'fake-public',WAN_OWNER_ID:'12345678-0000-0000-0000-000000000000',
 DB:{prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args),run:async()=>({meta:s.run(...args)})}}}}}};
let submitted=[], returned='https://test.oss-cn-beijing.aliyuncs.com/test.mp4', outage=false;
globalThis.fetch=async (url,options)=>{
 if(url.includes('supabase.co'))return Response.json({id:options.headers.authorization.includes('other')?'other':env.WAN_OWNER_ID});
 assert.equal(options.headers.Authorization,'Bearer fake-provider-secret');
 if(options.method==='POST'){
  submitted.push(JSON.parse(options.body));
  if(outage)throw Error('offline');
  return Response.json({output:{task_id:'task-'+submitted.length}});
 }
 return Response.json({output:{task_status:'SUCCEEDED',video_url:returned}});
};
const input={prompt:'حرکت آرام دوربین',duration:5,resolution:'720P',ratio:'16:9'};
const id=n=>'12345678-0000-0000-0000-'+String(n).padStart(12,'0');
const run=(path,body,opt={})=>worker.fetch(new Request('https://worker.test'+path,{method:body?'POST':'GET',headers:{
 Origin:opt.origin??'https://mohammadbanan-svg.github.io','Content-Type':'application/json',Authorization:'Bearer '+(opt.token??'x'.repeat(40))},...(body?{body:JSON.stringify(body)}:{})}),opt.env??env);
assert.equal((await run('/health',null,{env:{}})).status,200);
assert.equal((await (await run('/health',null,{env:{}})).json()).enabled,false);
assert.equal((await run('/jobs',{...input,requestId:id(1)},{origin:'https://other.invalid'})).status,403);
assert.equal((await run('/jobs',{...input,requestId:id(1)},{token:'other'.repeat(8)})).status,403);
assert.equal((await run('/jobs',{...input,requestId:id(1)},{token:''})).status,401);
assert.equal((await run('/jobs',{...input,requestId:id(1),image:'https://server.invalid/a.jpg'})).status,400);
assert.equal((await run('/jobs',{...input,requestId:id(1),image:'data:image/png;base64,abcdefghijklmn=='})).status,400);
assert.equal((await run('/jobs',{...input,requestId:id(1),duration:99})).status,400);
const good=await run('/jobs',{...input,requestId:id(1)});assert.equal(good.status,202);
assert.equal((await good.json()).task,'task-1');
assert.deepEqual(submitted[0],buildBody(input));
assert.equal((await run('/jobs',{...input,requestId:id(1)})).status,200);
assert.equal(submitted.length,1);
assert.deepEqual(await (await run('/jobs/task-1')).json(),{status:'SUCCEEDED',url:returned});
assert.equal((await run('/jobs/foreign')).status,404);
returned='https://malicious.test/video.mp4';
assert.equal((await run('/jobs/task-1')).status,502);
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
assert.equal((await run('/jobs',{...input,requestId:id(2),image})).status,202);
assert.deepEqual(submitted[1].input.media,[{type:'first_frame',url:image}]);
outage=true;
assert.deepEqual(await (await run('/jobs',{...input,requestId:id(3)})).json(),{code:'SUBMIT_UNKNOWN'});
assert.equal((await run('/jobs',{...input,requestId:id(3)})).status,409);
assert.equal((await run('/jobs',{...input,requestId:id(4)})).status,429);
assert.equal(submitted.length,3);
console.log('PASS: disabled health, origin and owner isolation, text and first-frame submission, payload validation, atomic quota, deduplication, task ownership, safe result and uncertain retry protection.');
