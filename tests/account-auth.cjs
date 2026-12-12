'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','account.html'),'utf8');
const geo=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'..','assets/iran-profile-cities.json'),'utf8'));
const source=html.match(/<script type="module">([\s\S]+)<\/script>/)[1]
  .replace(/await import\('[^']+'\)/,'{createClient:mockCreateClient}');
function el(){return {hidden:true,value:'',dataset:{},handlers:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},remove(){this.removed=true},button:{disabled:false,textContent:'send'},addEventListener(n,fn){this.handlers[n]=fn},querySelector(){return this.button},focus(){},options:[],replaceChildren(...children){this.options=children},append(...children){this.options.push(...children)}}}
async function launch(query='',{valid=true,confirmed=true,sendError=null,profile=null,session=false,wrongEmail=false,loginError=null,updateError=null,storedTemp=new Map()}={}){
  const location=new URL('https://mohammadbanan-svg.github.io/MBanan/account.html'+query);
  assert.match(html,/<input id="otpCode"[^>]+autocomplete="one-time-code"/);
  assert.match(html,/<input id="newPassword"[^>]+minlength="8"/);
  const e={},calls=[];
  let active=session, onAuth, persisted=new Map();
  const mockUser=()=>({id:'fake',email:wrongEmail?'other@example.test':'pilot@example.test',email_confirmed_at:confirmed?'now':null});
  const nav=['overview','tools','profile'].map(key=>Object.assign(el(),{dataset:{deskSection:key}}));
  const get=id=>e[id]??(e[id]=el());
  if(profile)get('discipline').options=['','عمران','معماری','سایر'].map(value=>({value}));
  const client={auth:{
    async exchangeCodeForSession(code){calls.push(['exchange',code]);active=valid;return valid?{data:{session:{user:mockUser()}}}:{data:{},error:true}},
    async getUser(){return {data:{user:active?mockUser():null}}},
    async signInWithOtp(opts){calls.push(['send',opts.email,opts.options.emailRedirectTo,opts.options.shouldCreateUser]);return {error:sendError}},
    async verifyOtp(opts){calls.push(['verify',opts.email,opts.token,opts.type]);active=true;onAuth?.('SIGNED_IN');return {data:{session:{}}}},
    async signInWithPassword(opts){calls.push(['password-login',opts.email,opts.password===testPassword]);if(loginError)return {error:loginError};active=true;onAuth?.('SIGNED_IN');return {data:{session:{}}}},
    async updateUser(opts){calls.push(['password-set',opts.password===testPassword]);if(updateError)return {error:updateError};onAuth?.('USER_UPDATED');return {data:{user:mockUser()}}},
    async signOut(opts){calls.push(['signout',opts?.scope]);active=false;onAuth?.('SIGNED_OUT');return {}},
    onAuthStateChange(fn){onAuth=fn}
  },from(name){calls.push(['read',name]);return {select(){return this},eq(){return this},async maybeSingle(){return {data:name==='member_profiles'?profile:null}},async upsert(value){calls.push(['save',value]);profile={...value};return {}}}}};
  await vm.runInNewContext('(async()=>{'+source+'})()',{
    URL,URLSearchParams,TextEncoder,location,history:{replaceState(_,__,path){calls.push(['clean',path])}},
    document:{getElementById:get,querySelectorAll:()=>nav,createElement:el},
    sessionStorage:{getItem:k=>storedTemp.get(k),setItem(k,v){storedTemp.set(k,v)},removeItem(k){storedTemp.delete(k)}},
    localStorage:{setItem(k,v){persisted.set(k,v)},getItem:k=>persisted.get(k)},
    mockCreateClient:(_,__,opts)=>{assert.equal(opts.auth.detectSessionInUrl,false);return client},
    fetch:async(path)=>({ok:true,json:async()=>path.includes('iran-profile-cities')?geo:({enabled:true,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'})}),
    setInterval:()=>1,clearInterval(){},setTimeout
  });
  return {calls,get,nav,persisted,storedTemp,signout(){active=false;onAuth('SIGNED_OUT')}};
}
const testPassword='Az7!pQ2m';
(async()=>{
 const ok=await launch('?v=1837&code=fixture');
 assert.deepEqual(ok.calls.slice(0,2),[['clean','/MBanan/account.html?v=1837'],['exchange','fixture']]);
 assert.equal(ok.get('member').hidden,true);
 assert.equal(ok.get('passwordSetup').hidden,false);
 assert.ok(!ok.calls.some(x=>x[0]==='read'));
 assert.equal(ok.get('admin').hidden,true);
 const bad=await launch('?code=fixture',{valid:false});
 assert.match(bad.get('status').textContent,/لینک ورود معتبر نیست/);
 assert.equal(bad.get('member').hidden,true);
 const denied=await launch('?code=fixture',{confirmed:false});
 assert.equal(denied.get('member').hidden,true);
 assert.ok(!denied.calls.some(x=>x[0]==='read'));
 assert.equal(denied.get('passwordSetup').hidden,true);
 denied.get('newPassword').value=testPassword;denied.get('confirmPassword').value=testPassword;
 await denied.get('passwordSetupForm').handlers.submit({preventDefault(){}});
 assert.ok(!denied.calls.some(x=>x[0]==='password-set'));
 const oldSession=await launch('',{session:true});
 assert.equal(oldSession.get('member').hidden,false);
 assert.equal(oldSession.get('passwordSetup').hidden,true);
 const a=await launch();
 const submit={preventDefault(){}};
 a.get('loginEmail').value='pilot@example.test';
 a.get('openRegistration').onclick();
 assert.equal(a.get('email').value,'pilot@example.test');
 await a.get('loginForm').handlers.submit(submit);
 await a.get('loginForm').handlers.submit(submit);
 assert.equal(a.calls.filter(x=>x[0]==='send').length,1);
 assert.deepEqual(a.calls[0],['send','pilot@example.test','https://mohammadbanan-svg.github.io/MBanan/account.html',true]);
 a.get('otpCode').value='۱۲۳۴۵۶۷';a.get('otpCode').handlers.input();
 await a.get('otpForm').handlers.submit(submit);
 assert.ok(!a.calls.some(x=>x[0]==='verify'));
 a.get('otpCode').handlers.paste({preventDefault(){},clipboardData:{getData:()=> '۰۱۲۳۴۵۶۷'}});
 await a.get('otpForm').handlers.submit(submit);
 assert.deepEqual(a.calls.find(x=>x[0]==='verify'),['verify','pilot@example.test','01234567','email']);
 assert.equal(a.get('member').hidden,true);
 assert.equal(a.get('passwordSetup').hidden,false);
 assert.equal(a.get('email').readOnly,false);
 assert.ok(!a.calls.some(x=>x[0]==='read'));
 a.get('newPassword').value='Az7!pQ2';
 a.get('confirmPassword').value='Az7!pQ2';
 await a.get('passwordSetupForm').handlers.submit(submit);
 assert.ok(!a.calls.some(x=>x[0]==='password-set'));
 a.get('newPassword').value=testPassword;
 a.get('confirmPassword').value='different confirm password';
 await a.get('passwordSetupForm').handlers.submit(submit);
 assert.match(a.get('passwordSetupFeedback').textContent,/یکسان نیستند/);
 assert.ok(!a.calls.some(x=>x[0]==='password-set'));
 a.get('confirmPassword').value=testPassword;
 await a.get('passwordSetupForm').handlers.submit(submit);
 assert.deepEqual(a.calls.find(x=>x[0]==='password-set'),['password-set',true]);
 assert.equal(a.get('passwordSetup').hidden,true);
 assert.equal(a.get('member').hidden,false);
 assert.equal(a.get('newPassword').value,'');
 assert.equal(a.get('confirmPassword').value,'');
 assert.equal(a.storedTemp.size,0);

 const existing=await launch();
 existing.get('loginEmail').value='pilot@example.test';
 existing.get('loginPassword').value=testPassword;
 await existing.get('passwordLogin').handlers.submit(submit);
 assert.deepEqual(existing.calls[0],['password-login','pilot@example.test',true]);
 assert.equal(existing.get('member').hidden,false);
 assert.equal(existing.get('loginPassword').value,'');
 assert.equal(existing.get('passwordSetup').hidden,true);
 const wrong=await launch('',{loginError:{code:'invalid_credentials'}});
 wrong.get('loginEmail').value='pilot@example.test';
 wrong.get('loginPassword').value='no';
 await wrong.get('passwordLogin').handlers.submit(submit);
 assert.match(wrong.get('passwordLoginFeedback').textContent,/بازیابی/);
 assert.equal(wrong.get('member').hidden,true);
 assert.equal(wrong.get('loginPassword').value,'');

 const recovery=await launch();
 recovery.get('openRecovery').onclick();
 recovery.get('email').value='pilot@example.test';
 await recovery.get('loginForm').handlers.submit(submit);
 assert.equal(recovery.calls.find(x=>x[0]==='send')[3],false);
 recovery.get('otpCode').handlers.paste({preventDefault(){},clipboardData:{getData:()=> '٠١٢ ٣٤٥'}});
 await recovery.get('otpForm').handlers.submit(submit);
 assert.deepEqual(recovery.calls.find(x=>x[0]==='verify'),['verify','pilot@example.test','012345','email']);
 assert.equal(recovery.get('passwordSetup').hidden,false);
 assert.match(recovery.get('passwordSetupHeading').textContent,/تنظیم رمز جدید/);
 assert.equal(recovery.get('member').hidden,true);
 const refreshed=await launch('',{session:true,storedTemp:recovery.storedTemp});
 assert.equal(refreshed.get('passwordSetup').hidden,false);
 assert.equal(refreshed.get('member').hidden,true);
 refreshed.get('newPassword').value=testPassword;refreshed.get('confirmPassword').value=testPassword;
 await refreshed.get('passwordSetupForm').handlers.submit(submit);
 assert.equal(refreshed.get('passwordSetup').hidden,true);
 assert.equal(refreshed.get('member').hidden,false);
 const unknown=await launch('',{sendError:{code:'user_not_found',status:422}});
 unknown.get('openRecovery').onclick();
 unknown.get('email').value='pilot@example.test';
 await unknown.get('loginForm').handlers.submit(submit);
 assert.equal(unknown.get('emailFeedback').dataset.state,'success');
 assert.match(unknown.get('emailFeedback').textContent,/اگر حسابی/);
 const mismatch=await launch('',{wrongEmail:true});
 mismatch.get('openRecovery').onclick();
 mismatch.get('email').value='pilot@example.test';
 await mismatch.get('loginForm').handlers.submit(submit);
 mismatch.get('otpCode').handlers.paste({preventDefault(){},clipboardData:{getData:()=> '۰۱۲۳۴۵۶۷'}});
 await mismatch.get('otpForm').handlers.submit(submit);
 assert.equal(mismatch.get('passwordSetup').hidden,true);
 assert.equal(mismatch.get('member').hidden,true);
 assert.deepEqual(mismatch.calls.find(x=>x[0]==='signout'),['signout','local']);
 const weak=await launch('?code=fixture',{updateError:{code:'weak_password'}});
 weak.get('newPassword').value=testPassword;weak.get('confirmPassword').value=testPassword;
 await weak.get('passwordSetupForm').handlers.submit(submit);
 assert.match(weak.get('passwordSetupFeedback').textContent,/قوی‌تر/);
 assert.equal(weak.get('member').hidden,true);
 assert.equal(weak.get('passwordSetup').hidden,false);
 await weak.get('cancelPasswordSetup').onclick();
 assert.deepEqual(weak.calls.find(x=>x[0]==='signout'),['signout','local']);
 assert.equal(weak.storedTemp.size,0);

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
 const p=await launch('',{session:true,profile:{full_name:'کاربر آزمایشی',kind:'engineer',discipline:'عمران',city:'شیراز'}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(Object.keys(geo).length,31);
 assert.equal(p.get('discipline').value,'عمران');
 assert.match(p.get('welcome').textContent,/کاربر آزمایشی/);
 assert.equal(p.get('memberName').textContent,'کاربر آزمایشی');
 assert.equal(p.get('desk-overview').hidden,false);
 assert.equal(p.get('desk-profile').hidden,true);
 const deskClick=(dataset)=>p.get('member').handlers.click({target:{closest:()=>({dataset})}});
 deskClick({deskTool:'beam'});
 assert.equal(p.get('desk-work').hidden,false);
 assert.equal(p.get('desk-overview').hidden,true);
 const frame=p.get('deskFrames').options[0];
 assert.equal(frame.src,'https://mohammadbanan-svg.github.io/MBanan/beam.html');
 assert.match(frame.attrs.sandbox,/allow-downloads/);
 assert.equal(p.get('deskWorkTitle').textContent,'تحلیل تیر');
 assert.equal(p.nav.find(n=>n.dataset.deskSection==='tools').attrs['aria-pressed'],'true');
 p.get('deskBack').onclick();
 assert.equal(frame.hidden,true);
 assert.equal(p.get('resumeTool').hidden,false);
 p.get('resumeTool').onclick();
 assert.equal(p.get('deskFrames').options.length,1);
 deskClick({deskTool:'seismic'});
 assert.equal(p.get('deskFrames').options[1].dataset.workspaceMember,'fake');
 assert.equal(new URL(p.get('deskFrames').options[1].src).search,'');
 deskClick({deskTool:'toString'});
 assert.equal(p.get('deskFrames').options.length,2);
 deskClick({deskSection:'profile'});
 assert.equal(p.get('desk-profile').hidden,false);
 assert.equal(p.get('desk-work').hidden,true);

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
 p.signout();
 await new Promise(resolve=>setTimeout(resolve,8));
 assert.equal(frame.removed,true);
 assert.equal(p.get('member').hidden,true);
 assert.equal(p.get('memberName').textContent,'حساب من');
 console.log('PASS personal desk: verified name, inline tool, back/resume, isolated tool namespace, sign-out teardown.');
 console.log('PASS province/city: all provinces, existing Shiraz restored, province switch clears city, saved selection round-trip.');
 console.log('PASS: PKCE callback cleanup, verified-email and password-setup gates, signup vs recovery, reload, password login, mismatch/weak-password errors, resend lock and Persian eight-digit and Arabic six-digit OTP with mocked auth.');
})().catch(e=>{console.error(e);process.exitCode=1});
