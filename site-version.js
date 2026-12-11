'use strict';
(() => {
  let lookup;
  function refresh(){
    if(lookup)return lookup;
    lookup=Promise.resolve().then(()=>fetch('./site-version.json',{cache:'no-cache'})).then(r=>{
      if(!r.ok)throw Error('release');return r.json();
    }).then(data=>{
      if(typeof data.version!=='string'||!/^\d{1,3}\.\d{1,3}\.\d{1,4}$/.test(data.version))return;
      for(const el of document.querySelectorAll('[data-site-version]')){
        el.textContent=el.dataset.siteVersion==='fa' ? data.version.replace(/[0-9.]/g,c=>c==='.'?'٫':'۰۱۲۳۴۵۶۷۸۹'[c]) : data.version;
      }
    }).catch(()=>{}).finally(()=>{lookup=null});
    return lookup;
  }
  refresh();
  addEventListener('pageshow',event=>{if(event.persisted)refresh()});
  addEventListener('online',refresh);
})();
