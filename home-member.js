// Homepage account label: never use an unverified local profile or send identity to analytics.
const badge=document.querySelector('header .mb-register-cta');
if(badge){
  const original=badge.textContent;
  const sessionKey=/^sb-[a-z0-9]+-auth-token$/;
  let makeClient, client, projectKey='', generation=0, request;
  function guest(){
    badge.textContent=original;badge.removeAttribute('data-member');badge.removeAttribute('aria-label');badge.removeAttribute('title');
  }
  const hasLocalSession=()=>{
    try{
      if(projectKey)return localStorage.getItem(projectKey)!==null;
      for(let i=0;i<localStorage.length;i++)if(sessionKey.test(localStorage.key(i)??''))return true;
    }catch{}
    return false;
  };
  async function refresh(){
    const run=++generation;
    if(!hasLocalSession()){guest();return}
    try{
      if(!request)request=(async()=>{
        const res=await fetch('./account-config.json',{cache:'no-store'});
        if(!res.ok)return null;
        const cfg=await res.json();
        const ref=/^https:\/\/([a-z0-9]+)\.supabase\.co$/.exec(cfg.url??'')?.[1];
        if(!cfg.enabled||!ref||!/^sb_publishable_/.test(cfg.publishableKey??''))return null;
        projectKey='sb-'+ref+'-auth-token';
        if(!hasLocalSession())return null;
        makeClient??=(await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')).createClient;
        return makeClient(cfg.url,cfg.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:false,autoRefreshToken:false}});
      })();
      client=await request;
      if(run!==generation)return;
      if(!client||!hasLocalSession()){request=null;guest();return}
      const {data,error}=await client.auth.getUser();
      if(run!==generation)return;
      if(error||!data?.user?.id||!data.user.email_confirmed_at||!hasLocalSession()){guest();return}
      const profile=await client.from('member_profiles').select('full_name').eq('id',data.user.id).maybeSingle();
      if(run!==generation||!hasLocalSession())return;
      const full=profile.error?'':String(profile.data?.full_name??'').trim().slice(0,120);
      badge.textContent=full||'میز کار من';badge.setAttribute('data-member','true');
      badge.setAttribute('aria-label',full?'میز کار '+full:'میز کار من');
      if(full)badge.title=full;else badge.removeAttribute('title');
    }catch{if(run===generation){request=null;guest()}}
  }
  addEventListener('storage',e=>{
    if(e.key===null||(projectKey?e.key===projectKey:sessionKey.test(e.key??''))){
      guest();setTimeout(refresh,0);
    }
  });
  addEventListener('pageshow',e=>{if(e.persisted){guest();void refresh()}});
  void refresh();
}
