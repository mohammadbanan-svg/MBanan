'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source=read('home-member.js').replace(/\(await import\('[^']+'\)\)\.createClient/,'makeSupabase');
const settle=()=>new Promise(r=>setTimeout(r,15));
async function launch({session=true,verified=true,name='محمد بنان',hold=null,stale=false}={}){
 const handlers={},ticks=[],calls=[],attrs={};const key='sb-fixture-auth-token';const state=new Map(session?[[key,'opaque']]:[]);
 const badge={textContent:'ورود / عضویت',setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]}};
 vm.runInNewContext(source,{
  document:{querySelector:()=>badge},localStorage:{get length(){return state.size},key:i=>[...state.keys()][i],getItem:k=>state.get(k)??null},
  addEventListener:(k,f)=>handlers[k]=f,setTimeout,
  fetch:async()=>{calls.push('config');return {ok:true,json:async()=>({enabled:true,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'})}},
  makeSupabase:(_,__,opts)=>{assert.equal(opts.auth.detectSessionInUrl,false);return {auth:{async getUser(){calls.push('verified session');return {data:{user:{id:'self',email_confirmed_at:verified?'confirmed':null}}}}},from(t){calls.push(t);return {select(fields){assert.equal(fields,'full_name');return this},eq(k,v){assert.equal(k,'id');assert.equal(v,'self');return this},async maybeSingle(){if(hold)await hold;return {data:{full_name:name}}}}}}}
 });
 await settle();
 return {badge,attrs,calls,signout(){state.delete(key);handlers.storage({key})}};
}
(async()=>{
 const anon=await launch({session:false});assert.equal(anon.badge.textContent,'ورود / عضویت');assert.deepEqual(anon.calls,[]);
 const pending=await launch({verified:false});assert.equal(pending.badge.textContent,'ورود / عضویت');assert.ok(!pending.calls.includes('member_profiles'));
 const member=await launch();assert.equal(member.badge.textContent,'محمد بنان');assert.equal(member.attrs['aria-label'],'میز کار محمد بنان');member.signout();assert.equal(member.badge.textContent,'ورود / عضویت');
 const unnamed=await launch({name:''});assert.equal(unnamed.badge.textContent,'میز کار من');
 let finish;const race=await launch({hold:new Promise(r=>finish=r)});race.signout();finish();await settle();assert.equal(race.badge.textContent,'ورود / عضویت');
 assert.match(read('index.html'),/<header><div><a class="mb-register-cta" href="\.\/account\.html"/);
 console.log('PASS homepage: guest without auth requests, verify session before reading own name, sign-out and late-response handling.');
})().catch(e=>{console.error(e);process.exitCode=1});
