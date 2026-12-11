const TTL=600, GAP=60, WINDOW=3600, MAX_TRIES=5, MAX_BODY=4096;
const enc=new TextEncoder();
const eventIdValid=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(s);
const seconds=()=>Math.floor(Date.now()/1000);
const emailOf=s=>typeof s==='string'?s.trim().toLowerCase():'';
function emailValid(s){return s.length<=254&&/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(s)&&!s.includes('..')&&!s.startsWith('.')&&!s.split('@')[0].endsWith('.');}
function randomCode(){const b=new Uint32Array(1),bound=Math.floor(2**32/1e6)*1e6;do{crypto.getRandomValues(b)}while(b[0]>=bound);return String(b[0]%1e6).padStart(6,'0');}
async function key(env){return crypto.subtle.importKey('raw',enc.encode(env.OTP_HMAC_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);}
async function mac(k,...parts){const sig=await crypto.subtle.sign('HMAC',k,enc.encode(JSON.stringify(parts)));return Array.from(new Uint8Array(sig),v=>v.toString(16).padStart(2,'0')).join('');}
function originAllowed(origin,env){if(!origin)return false;try{const u=new URL(origin);return u.protocol==='https:'&&u.origin===origin&&(env.REG_ORIGINS||'').split(',').map(x=>x.trim()).includes(origin);}catch{return false;}}
function eventOpen(env,id,t){if(!eventIdValid(id))return false;try{const events=JSON.parse(env.REG_EVENTS_JSON||'{}');if(!Object.hasOwn(events,id))return false;const e=events[id],start=e?.opensAt?Date.parse(e.opensAt):0,end=Date.parse(e?.closesAt||'');return e?.open===true&&Number.isFinite(start)&&Number.isFinite(end)&&t*1000>=start&&t*1000<end;}catch{return false;}}
function configured(env){return Boolean(env.REG_ENABLED==='true'&&env.DB&&typeof env.OTP_HMAC_KEY==='string'&&enc.encode(env.OTP_HMAC_KEY).length>=32&&typeof env.RESEND_API_KEY==='string'&&env.RESEND_API_KEY.startsWith('re_')&&typeof env.RESEND_FROM==='string'&&env.RESEND_FROM.includes('@'));}
async function body(req){
 if((req.headers.get('content-type')||'').toLowerCase().split(';')[0].trim()!=='application/json'||!req.body)throw Error();
 const rd=req.body.getReader(),bytes=new Uint8Array(MAX_BODY);let n=0;
 for(;;){const p=await rd.read();if(p.done)break;if(n+p.value.length>MAX_BODY){await rd.cancel();throw Error();}bytes.set(p.value,n);n+=p.value.length;}
 const obj=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n)));if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error();return obj;
}
const reserveSQL=`INSERT INTO challenges(id,event_id,email,name,email_key,ip_key,digest,issued,expires)
 SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9
 WHERE NOT EXISTS(SELECT 1 FROM challenges WHERE email_key=?5 AND issued>?8-?10)
 AND (SELECT COUNT(*) FROM challenges WHERE email_key=?5 AND issued>?8-?11)<5
 AND (SELECT COUNT(*) FROM challenges WHERE ip_key=?6 AND issued>?8-?11)<20
 AND (SELECT COUNT(*) FROM challenges WHERE issued>?8-?11)<100
 AND (SELECT COUNT(*) FROM challenges WHERE issued>?8-86400)<250 RETURNING id`;
const claimSQL=`UPDATE challenges SET attempts=attempts+1, claim=CASE WHEN digest=?1 THEN ?2 ELSE NULL END
 WHERE id=?3 AND event_id=?4 AND dispatched=1 AND claim IS NULL AND expires>?5 AND attempts<?6
 AND NOT EXISTS(SELECT 1 FROM challenges n WHERE n.email_key=challenges.email_key AND n.event_id=?4 AND n.issued>challenges.issued AND n.dispatched=1)`;
const regSQL=`INSERT OR IGNORE INTO registrations(id,event_id,email,name,verified_at)
 SELECT ?1,event_id,email,name,?2 FROM challenges WHERE id=?3 AND claim=?4`;
const getSQL=`SELECT r.id FROM registrations r JOIN challenges c ON c.event_id=r.event_id AND c.email=r.email WHERE c.id=?1 AND c.claim=?2`;
const cleanSQL='DELETE FROM challenges WHERE issued <= ?1';
export { reserveSQL,claimSQL,regSQL,getSQL,randomCode,eventOpen,originAllowed };
export default {
 async fetch(req,env){
  const origin=req.headers.get('origin'),headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  const allowed=originAllowed(origin,env);if(allowed)headers['Access-Control-Allow-Origin']=origin;
  const reply=(obj,status=200)=>Response.json(obj,{status,headers});
  const no=(status,message)=>reply({ok:false,message},status);
  const u=new URL(req.url),path=u.pathname,t=seconds();
  if(!allowed)return no(403,'دسترسی مجاز نیست.');
  if(req.method==='OPTIONS'&&['/status','/otp/request','/otp/verify'].includes(path))return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'300'}});
  const ready=configured(env);
  if(req.method==='GET'&&path==='/status')return reply({ok:true,registrationOpen:ready&&eventOpen(env,u.searchParams.get('eventId'),t),emailReady:ready});
  if(req.method!=='POST'||!['/otp/request','/otp/verify'].includes(path))return no(404,'مسیر یافت نشد.');
  let p;try{p=await body(req)}catch{return no(400,'درخواست معتبر نیست.');}
  if(!ready||!eventOpen(env,p.eventId,t))return no(503,'ثبت‌نام فعال نیست.');
  try{
   const d=env.DB,k=await key(env);
   if(path==='/otp/request'){
    const email=emailOf(p.email),name=typeof p.name==='string'?p.name.trim().normalize('NFC'):'';
    if(!emailValid(email)||name.length<3||name.length>100||/[\u0000-\u001f\u007f]/.test(name)||p.consent!==true)return no(400,'نام، ایمیل و رضایت معتبر لازم است.');
    const ip=req.headers.get('CF-Connecting-IP');if(!ip)return no(503,'ارسال کد فعلاً فعال نیست.');
    const id=crypto.randomUUID(),code=randomCode(),[ek,ik,digest]=await Promise.all([mac(k,'email',email),mac(k,'ip',ip),mac(k,'otp',p.eventId,id,code)]);
    const booked=await d.prepare(reserveSQL).bind(id,p.eventId,email,name,ek,ik,digest,t,t+TTL,GAP,WINDOW).first();
    if(!booked)return no(429,'تعداد درخواست زیاد است؛ بعداً دوباره تلاش کنید.');
    const upstream=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'banan-otp/'+id},signal:AbortSignal.timeout(8000),body:JSON.stringify({from:env.RESEND_FROM,to:[email],subject:'کد تأیید ثبت‌نام آکادمی بنان',text:'کد تأیید شما: '+code+'\nاین کد ۱۰ دقیقه معتبر است. اگر خودتان درخواست نداده‌اید، این پیام را نادیده بگیرید.'})});
    if(!upstream.ok)return no(503,'ارسال ایمیل تأیید فعلاً ممکن نیست.');
    await d.prepare('UPDATE challenges SET dispatched=1 WHERE id=?').bind(id).run();
    return reply({ok:true,challengeId:id});
   }
   if(typeof p.challengeId!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.challengeId)||typeof p.code!=='string'||!/^\d{6}$/.test(p.code))return no(400,'کد یا شناسه معتبر نیست.');
   const digest=await mac(k,'otp',p.eventId,p.challengeId,p.code),token=crypto.randomUUID();
   const result=await d.batch([d.prepare(claimSQL).bind(digest,token,p.challengeId,p.eventId,t,MAX_TRIES),d.prepare(regSQL).bind(crypto.randomUUID(),t,p.challengeId,token),d.prepare(getSQL).bind(p.challengeId,token)]);
   const receipt=result[2]?.results?.[0]?.id;if(!receipt)return no(400,'کد نامعتبر است، منقضی شده یا قبلاً استفاده شده است.');
   return reply({ok:true,registrationId:receipt});
  }catch{return no(503,'سرویس ثبت‌نام موقتاً در دسترس نیست.');}
 },
 async scheduled(_event,env,ctx){if(env.DB)ctx.waitUntil(env.DB.prepare(cleanSQL).bind(seconds()-86400).run());}
};
