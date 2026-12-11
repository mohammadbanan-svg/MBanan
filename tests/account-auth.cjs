'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','account.html'),'utf8');
const geo=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'..','assets/iran-profile-cities.json'),'utf8'));
const source=html.match(/<script type="module">([\s\S]+)<\/script>/)[1]
  .replace(/await import\('[^']+'\)/,'{createClient:mockCreateClient}');
function el(){return {hidden:true,value:'',dataset:{},handlers:{},button:{disabled:false,textContent:'send'},addEventListener(n,fn){this.handlers[n]=fn},querySelector(){return this.button},focus(){},options:[],replaceChildren(...children){this.options=children},append(...children){this.options.push(...children)}}}
async function launch(query='',{valid=true,confirmed=true,sendError=null,profile=null}={}){
  const location=new URL('https://mohammadbanan-svg.github.io/MBanan/account.html'+query);
  const count=[...html.matchAll(/aria-label="رقم [0-9]+"/g)].length;
  assert.equal(count,8);
  const e={},digits=Array.from({length:count},el),calls=[];
  let active=false;
  const get=id=>e[id]??(e[id]=el());
  if(profile)get('discipline').options=['','عمران','معماری','سایر'].map(value=>({value}));
  const client={auth:{
    async exchangeCodeForSession(code){calls.push(['exchange',code]);active=valid;return valid?{data:{session:{}}}:{data:{},error:true}},
    async getUser(){return {data:{user:active?{id:'fake',email:'pilot@example.test',email_confirmed_at:confirmed?'now':null}:null}}},
    async signInWithOtp(opts){calls.push(['send',opts.email,opts.options.emailRedirectTo]);return {error:sendError}},
    async verifyOtp(opts){calls.push(['verify',opts.email,opts.token,opts.type]);active=true;return {data:{session:{}}}},
    onAuthStateChange(){}
  },from(name){calls.push(['read',name]);return {select(){return this},eq(){return this},async maybeSingle(){return {data:name==='member_profiles'?profile:null}},async upsert(value){calls.push(['save',value]);profile={...value};return {}}}}};
  await vm.runInNewContext('(async()=>{'+source+'})()',{
    URL,URLSearchParams,location,history:{replaceState(_,__,path){calls.push(['clean',path])}},
    document:{getElementById:get,querySelectorAll:()=>digits,createElement:el},
    mockCreateClient:(_,__,opts)=>{assert.equal(opts.auth.detectSessionInUrl,false);return client},
    fetch:async(path)=>({ok:true,json:async()=>path.includes('iran-profile-cities')?geo:({enabled:true,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'})}),
    setInterval:()=>1,clearInterval(){},setTimeout
  });
  return {calls,get,digits};
}
(async()=>{
 const ok=await launch('?v=1837&code=fixture');
 assert.deepEqual(ok.calls.slice(0,2),[['clean','/MBanan/account.html?v=1837'],['exchange','fixture']]);
 assert.equal(ok.get('member').hidden,false);
 assert.equal(ok.get('admin').hidden,true);
 const bad=await launch('?code=fixture',{valid:false});
 assert.match(bad.get('status').textContent,/لینک ورود معتبر نیست/);
 assert.equal(bad.get('member').hidden,true);
 const denied=await launch('?code=fixture',{confirmed:false});
 assert.equal(denied.get('member').hidden,true);
 assert.ok(!denied.calls.some(x=>x[0]==='read'));
 const a=await launch();
 const submit={preventDefault(){}};
 a.get('email').value='pilot@example.test';
 await a.get('loginForm').handlers.submit(submit);
 await a.get('loginForm').handlers.submit(submit);
 assert.equal(a.calls.filter(x=>x[0]==='send').length,1);
 assert.deepEqual(a.calls[0],['send','pilot@example.test','https://mohammadbanan-svg.github.io/MBanan/account.html']);
 a.digits[0].value='۱۲۳۴۵۶';a.digits[0].handlers.input();
 await a.get('otpForm').handlers.submit(submit);
 assert.ok(!a.calls.some(x=>x[0]==='verify'));
 a.digits[0].handlers.paste({preventDefault(){},clipboardData:{getData:()=> '۰۱۲۳۴۵۶۷'}});
 await a.get('otpForm').handlers.submit(submit);
 assert.deepEqual(a.calls.find(x=>x[0]==='verify'),['verify','pilot@example.test','01234567','email']);
 assert.equal(a.get('member').hidden,false);
 assert.equal(a.get('email').readOnly,false);
 const pilot=await launch();
 pilot.get('email').value='pilot@example.test';
 await pilot.get('loginForm').handlers.submit(submit);
 assert.equal(pilot.get('email').readOnly,true);
 pilot.get('changeEmail').onclick();
 assert.equal(pilot.get('email').readOnly,false);
 const smtp=await launch('',{sendError:{status:500,code:'unexpected_failure'}});
 await smtp.get('loginForm').handlers.submit(submit);
 assert.match(smtp.get('emailFeedback').textContent,/SMTP.*HTTP 500/);
 assert.equal(smtp.get('email').readOnly,false);
 const p=await launch('?code=fixture',{profile:{full_name:'کاربر آزمایشی',kind:'engineer',discipline:'عمران',city:'شیراز'}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(Object.keys(geo).length,31);
 assert.equal(p.get('discipline').value,'عمران');
 assert.equal(p.get('province').value,'فارس');
 assert.equal(p.get('city').value,'شیراز');
 assert.ok(p.get('city').options.some(x=>x.value==='شهر صدرا'));
 assert.ok(!p.get('city').options.some(x=>x.value==='تهران'));
 p.get('province').value='تهران';
 p.get('province').handlers.change();
 assert.equal(p.get('city').value,'');
 assert.ok(p.get('city').options.some(x=>x.value==='تهران'));
 assert.ok(!p.get('city').options.some(x=>x.value==='شیراز'));
 await p.get('profileForm').handlers.submit(submit);
 assert.ok(!p.calls.some(x=>x[0]==='save'));
 p.get('city').value='تهران';
 p.get('city').handlers.change();
 await p.get('profileForm').handlers.submit(submit);
 assert.equal(p.calls.find(x=>x[0]==='save')[1].city,'تهران / تهران');
 console.log('PASS province/city: all provinces, existing Shiraz restored, province switch clears city, saved selection round-trip.');
 console.log('PASS: PKCE callback cleanup and failure, verified-email gate, resend lock and Persian eight-digit OTP with mocked auth.');
})().catch(e=>{console.error(e);process.exitCode=1});
