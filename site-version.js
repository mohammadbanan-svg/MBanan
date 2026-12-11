'use strict';
(() => {
  let lookup, counted=false;
  const scope='/MBanan/';
  const pages=new Set(['','index.html','academy.html','beam.html','field.html','files.html',
    'library.html','live.html','quantity.html','seismic.html']);
  function countVisit(analytics){
    if(counted||typeof analytics?.goatcounterSite!=='string'||
        !/^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/.test(analytics.goatcounterSite))return;
    if(window.top!==window.self||location.origin!=='https://mohammadbanan-svg.github.io'||
        !location.pathname.startsWith(scope)||document.prerendering||navigator.webdriver||
        navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
    const page=location.pathname.slice(scope.length);
    if(!pages.has(page))return;
    const params=new URLSearchParams({p:scope+(page==='index.html'?'':page)});
    if(document.referrer){
      try{
        const ref=new URL(document.referrer);
        if(ref.origin!==location.origin&&['https:','http:'].includes(ref.protocol))
          params.set('r',ref.origin);
      }catch{}
    }
    counted=true;
    fetch('https://'+analytics.goatcounterSite+'.goatcounter.com/count?'+params,
      {mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true,redirect:'error'}).catch(()=>{});
  }
  function refresh(){
    if(lookup)return lookup;
    lookup=Promise.resolve().then(()=>fetch('./site-version.json',{cache:'no-cache'})).then(r=>{
      if(!r.ok)throw Error('release');return r.json();
    }).then(data=>{
      if(typeof data.version!=='string'||!/^\d{1,3}\.\d{1,3}\.\d{1,4}$/.test(data.version))return;
      countVisit(data.analytics);
      for(const el of document.querySelectorAll('[data-site-version]')){
        el.textContent=el.dataset.siteVersion==='fa' ? data.version.replace(/[0-9.]/g,c=>c==='.'?'٫':'۰۱۲۳۴۵۶۷۸۹'[c]) : data.version;
      }
    }).catch(()=>{}).finally(()=>{lookup=null});
    return lookup;
  }
  refresh();
  addEventListener('pageshow',event=>{if(event.persisted)refresh()});
  addEventListener('online',refresh);
  if(document.prerendering)document.addEventListener('prerenderingchange',refresh,{once:true});
})();
