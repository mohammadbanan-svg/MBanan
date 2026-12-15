const $ = id => document.getElementById(id);
const form=$('generator'), status=$('status'), picker=$('first-frame'), generate=$('generate');
const example='یک حرکت نرم و آهستهٔ دوربین به‌سمت ورودی. خطوط نما و مصالح مطابق رندر بمانند. نور طبیعی عصر، بدون تغییر شکل سازه و بدون نوشته روی تصویر.';
const messages={
 LOGIN:'ابتدا در حساب کاربری سایت وارد شوید.',OWNER:'نسخهٔ آزمایشی فقط برای حساب مدیر فعال است.',
 IMAGE:'یک تصویر JPEG، PNG یا WebP تا ۲ مگابایت انتخاب کنید.',LIMIT:'سقف سه درخواست آزمایشی امروز پر شده است.',
 SUBMIT_UNKNOWN:'نتیجهٔ ثبت قطعی نیست و ممکن است درخواست ثبت شده باشد. دوباره ارسال نکنید.',DISABLED:'اتصال زنده فعال نیست.',
 PROVIDER_ACCESS:'سرویس Alibaba دسترسی این پروژه را نپذیرفت.',NOT_FOUND:'این درخواست پیدا نشد یا مهلت پیگیری آن گذشته است.',
 INPUT:'ورودی‌ها را بررسی کنید.',UPSTREAM:'ارتباط با Alibaba به نتیجه نرسید.',UNAVAILABLE:'سرویس موقتاً در دسترس نیست.'
};
let api='', auth, objectUrl, busy=false;
const tell=s=>{status.textContent=s;};
$('example').addEventListener('click',()=>{$('prompt').value=example;$('prompt').focus();});
picker.addEventListener('change',()=>{
 if(objectUrl) URL.revokeObjectURL(objectUrl);
 $('image-preview').hidden=true;$('empty').hidden=!$('output').hidden;
 const image=picker.files[0]; if(!image)return;
 if(image.size>2*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(image.type)){picker.value='';tell(messages.IMAGE);return;}
 objectUrl=URL.createObjectURL(image);$('image-preview').src=objectUrl;$('image-preview').hidden=!$('output').hidden;$('empty').hidden=true;
});
const validOrigin = v => typeof v==='string' && /^https:\/\/[a-z\d-]+\.[a-z\d-]+\.workers\.dev$/i.test(v);
const asData = file => new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file);});
const taskPattern=/^[a-zA-Z0-9_-]{1,100}$/;
const savedKey='mb-wan-active-job-v1', requestKey='mb-wan-pending-request-v1';
async function request(path,method='GET',body){
 const {data}=await auth.getSession(); if(!data?.session)throw Error('LOGIN');
 const r=await fetch(api+path,{method,headers:{Authorization:'Bearer '+data.session.access_token,...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(28000)});
 const resp=await r.json();if(!r.ok)throw Error(resp.code||'UNAVAILABLE');return resp;
}
async function track(task){
 $('output').hidden=true;$('output').removeAttribute('src');$('download').hidden=true;$('image-preview').hidden=true;$('empty').hidden=false;
 for(let i=0;i<80;i++){
  const result=await request('/jobs/'+task);
  if(result.status==='SUCCEEDED'){
    const url=new URL(result.url);if(url.protocol!=='https:' || !url.hostname.endsWith('.aliyuncs.com') || url.username || url.password)throw Error('UPSTREAM');
    $('output').src=url.href;$('output').hidden=false;$('empty').hidden=true;$('download').href=url.href;$('download').hidden=false;
    localStorage.removeItem(savedKey);tell('ویدئو آماده است. لینک خروجی موقتی است؛ فایل را ذخیره کنید.');return;
  }
  if(!['PENDING','RUNNING'].includes(result.status)){localStorage.removeItem(savedKey);tell('ویدئو تولید نشد. وضعیت درخواست: '+result.status);return;}
  tell(result.status==='PENDING'?'در صف ارسال به مدل…':'Wan در حال ساخت ویدئوست…');await new Promise(r=>setTimeout(r,15000));
 }
 tell('ساخت هنوز کامل نشده است. همین صفحه را دوباره باز کنید تا وضعیت همان درخواست پیگیری شود.');
}
function run(action, fallback='UNAVAILABLE'){
 if(busy)return;busy=true;generate.disabled=true; form.setAttribute('aria-busy','true');
 action().catch(e=>tell(messages[e.message]||messages[fallback])).finally(()=>{busy=false;generate.disabled=false;form.setAttribute('aria-busy','false');});
}
form.addEventListener('submit',e=>{
 e.preventDefault();
 const prompt=$('prompt').value.trim();if(!prompt){tell(messages.INPUT);return;}
 const body={prompt,duration:Number($('duration').value),resolution:$('resolution').value,ratio:$('ratio').value};
 if(!api){tell('پیش‌نمایش: '+$('duration').selectedOptions[0].text+'، '+$('resolution').selectedOptions[0].text+'، '+$('ratio').selectedOptions[0].text+'؛ '+(picker.files.length?'با تصویر آغازین.':'فقط متن.')+' هیچ درخواستی ارسال نشد.');return;}
 const existing=localStorage.getItem(savedKey);
 if(existing && taskPattern.test(existing)){run(()=>track(existing));return;}
 if(!$('billing').checked){tell('پیش از ساخت، ارسال ورودی و احتمال هزینه را تأیید کنید.');return;}
 run(async()=>{
  if(picker.files[0]) body.image=await asData(picker.files[0]);
  const pending=JSON.parse(localStorage.getItem(requestKey)||'null');
  body.requestId=pending?.id && Date.now()-pending.at < 86400000 ? pending.id : crypto.randomUUID();
  localStorage.setItem(requestKey,JSON.stringify({id:body.requestId,at:pending?.id===body.requestId?pending.at:Date.now()}));
  tell('در حال ثبت درخواست…');
  let task;
  try {({task}=await request('/jobs','POST',body));} catch(e){
    if(['LOGIN','OWNER','INPUT','IMAGE','LIMIT','DISABLED'].includes(e.message))localStorage.removeItem(requestKey);
    throw e;
  }
  if(typeof task!=='string'||!taskPattern.test(task))throw Error('SUBMIT_UNKNOWN');
  localStorage.setItem(savedKey,task);localStorage.removeItem(requestKey);$('billing').checked=false;await track(task);
 },'SUBMIT_UNKNOWN');
});
(async()=>{
 try{
  const c=await fetch('./wan-config.json',{cache:'no-store'}).then(r=>r.json());
  if(!validOrigin(c.api))return;
  const h=await fetch(c.api+'/health',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)}).then(r=>r.json());
  if(h.enabled!==true)return;
  const cfg=await fetch('./account-config.json',{cache:'no-store'}).then(r=>r.json());
  if(!cfg.enabled||cfg.url!=='https://qecktxhwoeqmbmppiesz.supabase.co'||!cfg.publishableKey?.startsWith('sb_publishable_'))return;
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  auth=createClient(cfg.url,cfg.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:false}});
  api=c.api;$('service').textContent='سرویس Wan فعال است. ساخت ویدئو فقط برای مدیر سایت مجاز است.';$('billing-box').hidden=false;
  generate.textContent='ساخت ویدئو';
  const existing=localStorage.getItem(savedKey);
  if(existing&&taskPattern.test(existing))run(()=>track(existing));
 }catch{/* Keep the local preview and never send project data. */}
})();
