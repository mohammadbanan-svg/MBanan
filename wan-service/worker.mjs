const MAX_BYTES = 2_900_000;
const TASK = /^[a-zA-Z0-9_-]{1,100}$/;
const ORIGIN = 'https://mohammadbanan-svg.github.io';
const SUPABASE = 'https://qecktxhwoeqmbmppiesz.supabase.co';
const WORKSPACE = /^https:\/\/[a-z0-9-]+\.(?:ap-southeast-1|cn-beijing|us-east-1|ap-northeast-1|eu-central-1|cn-hongkong)\.maas\.aliyuncs\.com$/i;
const STATES = new Set(['PENDING','RUNNING','SUCCEEDED','FAILED','CANCELED','UNKNOWN']);
class Problem extends Error {
  constructor(status, code) { super(code); this.status=status; this.code=code; }
}
const fail = (status,code) => { throw new Problem(status,code); };
const timed = (url, options={}) => fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(22000)});
const safeLink = value => {
  try { const u=new URL(value); return u.protocol === 'https:' && !u.username && !u.password && u.hostname.endsWith('.aliyuncs.com') ? u.href : null; }
  catch { return null; }
};
export function buildBody(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400,'INPUT');
  const prompt = typeof data.prompt==='string' ? data.prompt.trim() : '';
  if (!prompt || prompt.length>1500 || ![3,5,8].includes(data.duration) ||
      !['480P','720P','1080P'].includes(data.resolution) || !['16:9','9:16','1:1'].includes(data.ratio)) fail(400,'INPUT');
  const input={prompt};
  if (data.image != null) {
    if (typeof data.image !== 'string' || data.image.length > 2_796_230 ||
        !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(data.image)) fail(400,'IMAGE');
    const [mime, bytes]=data.image.split(',');
    const head=atob(bytes.slice(0,16));
    if (
      (mime.includes('/jpeg') && !head.startsWith('\xFF\xD8\xFF')) ||
      (mime.includes('/png') && !head.startsWith('\x89PNG\r\n\x1a\n')) ||
      (mime.includes('/webp') && !(head.startsWith('RIFF') && head.slice(8)==='WEBP'))
    ) fail(400,'IMAGE');
    input.media=[{type:'first_frame',url:data.image}];
  }
  return {model:'wan3.0-video',input,parameters:{duration:data.duration,resolution:data.resolution,ratio:data.ratio,prompt_extend:false}};
}
async function readLimited(req) {
  if (!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) fail(415,'INPUT');
  if (Number(req.headers.get('Content-Length'))>MAX_BYTES || !req.body) fail(413,'IMAGE');
  const decoder=new TextDecoder(), reader=req.body.getReader();
  let total=0, json='';
  for (;;) {
    const {value,done}=await reader.read();
    if (done) break;
    total+=value.byteLength;
    if (total>MAX_BYTES) {await reader.cancel(); fail(413,'IMAGE');}
    json+=decoder.decode(value,{stream:true});
  }
  try {return JSON.parse(json+decoder.decode());} catch {fail(400,'INPUT');}
}
async function owner(req,env) {
  const token=req.headers.get('Authorization');
  if (!token || !/^Bearer [\w.-]{30,2500}$/.test(token)) fail(401,'LOGIN');
  const r=await timed(SUPABASE+'/auth/v1/user',{headers:{authorization:token,apikey:env.SUPABASE_PUBLISHABLE_KEY}});
  if (!r.ok) fail(r.status>=500?503:401,r.status>=500?'UNAVAILABLE':'LOGIN');
  const u=await r.json();
  if (u.id !== env.WAN_OWNER_ID) fail(403,'OWNER');
}
async function provider(env,path,body) {
  let r;
  try {
    r=await timed(env.WAN_ENDPOINT+path,{method:body?'POST':'GET',headers:{
       Authorization:'Bearer '+env.DASHSCOPE_API_KEY,
       ...(body?{'Content-Type':'application/json','X-DashScope-Async':'enable'}:{})
    },...(body?{body:JSON.stringify(body)}:{})});
  } catch {fail(502,body?'SUBMIT_UNKNOWN':'UPSTREAM');}
  if (!r.ok) fail(502,r.status===401||r.status===403?'PROVIDER_ACCESS':body&&r.status>=500?'SUBMIT_UNKNOWN':'UPSTREAM');
  try {return await r.json();} catch {fail(502,body?'SUBMIT_UNKNOWN':'UPSTREAM');}
}
function configured(env) {
  return env.WAN_ENABLED==='true' && WORKSPACE.test(env.WAN_ENDPOINT||'') &&
    !!env.DASHSCOPE_API_KEY && !!env.SUPABASE_PUBLISHABLE_KEY &&
    /^[0-9a-f-]{36}$/i.test(env.WAN_OWNER_ID||'') && !!env.DB;
}
export default {
  async fetch(req,env) {
    const allowed=req.headers.get('Origin')===ORIGIN;
    const h={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',
      ...(allowed?{'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers':'Authorization,Content-Type'}:{})};
    const out=(status,data)=>new Response(JSON.stringify(data),{status,headers:h});
    if (!allowed) return out(403,{code:'ORIGIN'});
    if (req.method==='OPTIONS') return new Response(null,{status:204,headers:h});
    const {pathname}=new URL(req.url);
    const ready=configured(env);
    if (pathname==='/health' && req.method==='GET') return out(200,{enabled:ready});
    try {
      if (!ready) fail(503,'DISABLED');
      await owner(req,env);
      if (pathname==='/jobs' && req.method==='POST') {
        const payload=await readLimited(req);
        if (!/^[0-9a-f-]{36}$/i.test(payload?.requestId||'')) fail(400,'INPUT');
        const body=buildBody(payload);
        const existing=await env.DB.prepare('SELECT task FROM jobs WHERE id=?').bind(payload.requestId).first();
        if (existing?.task) return out(200,{task:existing.task});
        if (existing) fail(409,'SUBMIT_UNKNOWN');
        // Reserve budget before submitting, atomically, and never retry an uncertain create.
        const reserve=await env.DB.prepare(
          "INSERT INTO jobs(id,day) SELECT ?,date('now') WHERE (SELECT COUNT(*) FROM jobs WHERE day=date('now')) < 3 ON CONFLICT(id) DO NOTHING"
        ).bind(payload.requestId).run();
        if (!reserve.meta.changes) fail(429,'LIMIT');
        const result=await provider(env,'/api/v1/services/aigc/video-generation/video-synthesis',body);
        const task=result?.output?.task_id;
        if (typeof task!=='string' || !TASK.test(task)) fail(502,'SUBMIT_UNKNOWN');
        await env.DB.prepare('UPDATE jobs SET task=? WHERE id=?').bind(task,payload.requestId).run();
        return out(202,{task});
      }
      const m=/^\/jobs\/([a-zA-Z0-9_-]{1,100})$/.exec(pathname);
      if (req.method==='GET' && m) {
        const task=m[1];
        const exists=await env.DB.prepare("SELECT 1 AS yes FROM jobs WHERE task=? AND created_at>=datetime('now','-24 hours')").bind(task).first();
        if (!exists) fail(404,'NOT_FOUND');
        const r=await provider(env,'/api/v1/tasks/'+task);
        const status=r?.output?.task_status;
        if (!STATES.has(status)) fail(502,'UPSTREAM');
        const link=status==='SUCCEEDED'?safeLink(r.output.video_url):null;
        if (status==='SUCCEEDED' && !link) fail(502,'UPSTREAM');
        return out(200,{status,url:link});
      }
      fail(404,'NOT_FOUND');
    } catch (e) {return e instanceof Problem?out(e.status,{code:e.code}):out(503,{code:'UNAVAILABLE'});}
  },
  async scheduled(_event,env) {
    await env.DB.prepare("DELETE FROM jobs WHERE created_at<datetime('now','-2 days')").run();
  }
};
