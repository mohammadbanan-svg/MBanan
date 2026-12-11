'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const root=join(__dirname,'..');
const script=readFileSync(join(root,'site-version.js'),'utf8');
const host='https://mohammadbanan-svg.github.io';
async function simulate({config={goatcounterSite:'banan-test'},page='/MBanan/',origin=host,referrer='',frame=false,navigator={},prerendering=false}={}){
 const requests=[],events={},domEvents={};
 const element={textContent:'',dataset:{siteVersion:'fa'}};
 const w={};w.self=w;w.top=frame?{}:w;
 const document={referrer,prerendering,querySelectorAll:()=>[element],addEventListener:(n,cb)=>domEvents[n]=cb};
 vm.runInNewContext(script,{
  document,location:{origin,pathname:page,search:'?secret=email@example.com',hash:'#secret'},window:w,navigator,
  URL,URLSearchParams,addEventListener:(n,cb)=>events[n]=cb,
  fetch:async (url,opts)=>{
   if(url==='./site-version.json')return{ok:true,json:async()=>({version:'1.8.30',analytics:config})};
   requests.push({url,opts});return{};
  }
 });
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 await flush();
 if(prerendering){assert.equal(requests.length,0);document.prerendering=false;domEvents.prerenderingchange();await flush();}
 events.pageshow({persisted:true});await flush();
 events.online();await flush();
 assert.equal(element.textContent,'۱٫۸٫۳۰');
 return requests;
}
(async()=>{
 const [req,...other]=await simulate({page:'/MBanan/index.html',referrer:'https://t.me/MBanan/891?private=x'});
 assert.equal(other.length,0);
 const url=new URL(req.url);
 assert.equal(url.origin,'https://banan-test.goatcounter.com');
 assert.equal(url.pathname,'/count');
 assert.deepEqual([...url.searchParams],[['p','/MBanan/'],['r','https://t.me']]);
 assert.equal(req.opts.credentials,'omit');assert.equal(req.opts.referrerPolicy,'no-referrer');
 for(const args of [{config:null},{config:{goatcounterSite:'bad.com/x'}},{origin:'http://localhost:8000'},
  {page:'/MBanan/registration.html'},{page:'/MBanan/offline.html'},{page:'/other/'},{frame:true},
  {navigator:{globalPrivacyControl:true}},{navigator:{doNotTrack:'1'}},{navigator:{webdriver:true}}])
  assert.deepEqual(await simulate(args),[],JSON.stringify(args));
 const [files]=await simulate({page:'/MBanan/files.html',referrer:host+'/MBanan/?private=yes',prerendering:true});
 const fileURL=new URL(files.url);
 assert.deepEqual([...fileURL.searchParams],[['p','/MBanan/files.html']]);
 const production=JSON.parse(readFileSync(join(root,'site-version.json')));
 if(production.analytics!==undefined) assert.match(production.analytics.goatcounterSite,/^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/);
 assert.ok(readFileSync(join(root,'index.html'),'utf8').includes('./privacy.html'));
 console.log('Analytics pilot: opt-outs, disabled default, routes, referrer minimization and no duplicate requests passed');
})().catch(e=>{console.error(e);process.exitCode=1});
