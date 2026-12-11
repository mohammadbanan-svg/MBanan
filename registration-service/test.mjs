import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import service from './worker.mjs';
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync(new URL('./migrations/0001.sql',import.meta.url),'utf8'));
const D1={
 prepare(sql){
  return {bind(...values){
   const stmt=db.prepare(sql);
   return {first:()=>stmt.get(...values),run:()=>stmt.run(...values),execute:()=>/^\s*SELECT/i.test(sql)?{results:stmt.all(...values)}:stmt.run(...values)};
  }};
 },
 batch(list){db.exec('BEGIN');try{const output=list.map(x=>x.execute());db.exec('COMMIT');return output}catch(e){db.exec('ROLLBACK');throw e}}
};
const A='https://mohammadbanan-svg.github.io';
const env={DB:D1,REG_ENABLED:'true',RESEND_API_KEY:'re_test_fake',OTP_HMAC_KEY:'test-value-with-at-least-32-bytes-only',RESEND_FROM:'no-reply@example.test',REG_ORIGINS:A,REG_EVENTS_JSON:'{"test":{"open":true,"closesAt":"2099-01-01T00:00:00Z"}}'};
const origNow=Date.now.bind(Date);let at=origNow();Date.now=()=>at;
let deliveries=[],providerFails=false;
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'https://api.resend.com/emails');
 const sent=JSON.parse(options.body);
 assert.match(sent.text,/\d{6}/);
 if(providerFails)return new Response('',{status:503});
 deliveries.push(sent);
 return new Response('{}',{status:200});
};
async function call(path,body,origin=A,state=env){
 const request=new Request('https://worker.example.test'+path,{method:body?'POST':'GET',headers:{origin,'CF-Connecting-IP':'203.0.113.1','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const response=await service.fetch(request,state);return [response.status,await response.json()];
}
const post=email=>({eventId:'test',email,name:'کاربر آزمایشی',consent:true});
let [status,x]=await call('/status?eventId=test',null,A,{...env,REG_ENABLED:'false'});
assert.equal(status,200);assert.equal(x.registrationOpen,false);assert.equal(x.emailReady,false);
assert.equal((await call('/status?eventId=test',null,'https://unrelated.example.test'))[0],403);
[status,x]=await call('/status?eventId=test');
assert.equal(status,200);assert.equal(x.registrationOpen,true);assert.equal(x.emailReady,true);
assert.equal((await call('/otp/request',{...post('pilot@example.test'),consent:false}))[0],400);
[status,x]=await call('/otp/request',post('PiLoT@example.test'));assert.equal(status,200);assert.equal(deliveries.length,1);
const code=deliveries.at(-1).text.match(/\d{6}/)[0];
assert.equal(deliveries.at(-1).to[0],'pilot@example.test');
assert.deepEqual(Object.keys(x).sort(),['challengeId','ok']);
const verify=(challengeId,value=code)=>call('/otp/verify',{eventId:'test',challengeId,code:value});
assert.equal((await call('/otp/request',post('pilot@example.test')))[0],429);
const wrong=code==='000000'?'000001':'000000';
assert.equal((await verify(x.challengeId,wrong))[0],400);
const [first,second]=await Promise.all([verify(x.challengeId),verify(x.challengeId)]);
assert.deepEqual([first[0],second[0]].sort(),[200,400]);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM registrations').get().n,1);
at+=61000;
let [,expired]=await call('/otp/request',post('expiry@example.test'));
const oldCode=deliveries.at(-1).text.match(/\d{6}/)[0];at+=601000;
assert.equal((await verify(expired.challengeId,oldCode))[0],400);
let [,limited]=await call('/otp/request',post('tries@example.test'));const limitedCode=deliveries.at(-1).text.match(/\d{6}/)[0];
const invalid=limitedCode==='000000'?'000001':'000000';
for(let i=0;i<5;i++)assert.equal((await verify(limited.challengeId,invalid))[0],400);
assert.equal((await verify(limited.challengeId,limitedCode))[0],400);
providerFails=true;
assert.equal((await call('/otp/request',post('send-failure@example.test')))[0],503);
assert.equal(db.prepare('SELECT dispatched FROM challenges WHERE email=?').get('send-failure@example.test').dispatched,0);
console.log('PASS: email OTP handler + SQLite with mock email: fail closed, throttle, correct/wrong code, one-time, expiry, verification-attempt cap, and send-failure state.');
