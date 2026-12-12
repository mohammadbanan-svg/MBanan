'use strict';
(() => {
  const box=document.getElementById('live-tools');
  if(!box)return;
  const form=box.querySelector('[data-tool-filters]');
  const query=box.querySelector('#toolbox-query');
  const area=box.querySelector('#toolbox-area');
  const clear=box.querySelector('#toolbox-reset');
  const result=box.querySelector('#toolbox-count');
  const cards=[...box.querySelectorAll('#toolbox-cards > article')];
  if(!form||!area||!query||!clear||!result||!cards.length)return;
  const valid=new Set([...area.options].map(e=>e.value));
  const fa=new Intl.NumberFormat('fa-IR');
  const clean=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/ك/g,'ک').replace(/[يى]/g,'ی')
    .replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16))
    .replace(/ایتبس|اتبس|ایتبز|اتبز/g,'etabs').replace(/سیف/g,'safe')
    .replace(/روی\s*ت/g,'revit').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const items=cards.map(card=>({card,areas:card.dataset.category.split(/\s+/),text:clean(card.textContent+' '+card.dataset.keywords)}));
  const first=new URLSearchParams(location.search);
  query.value=(first.get('q')||'').slice(0,100);
  if(valid.has(first.get('area')))area.value=first.get('area');
  function show(){
    const terms=clean(query.value).split(/\s+/).filter(Boolean);
    let matches=0;
    for(const entry of items){
      const inArea=area.value==='all'||entry.areas.includes(area.value);
      const hasTerms=terms.every(t=>/^\d+$/.test(t)?entry.text.split(' ').includes(t):entry.text.includes(t));
      const visible=inArea&&hasTerms;
      entry.card.hidden=!visible;
      if(visible)matches++;
    }
    result.textContent=matches?fa.format(matches)+' ابزار':'ابزاری با این عبارت پیدا نشد. عبارت یا حوزه را تغییر دهید.';
    clear.disabled=area.value==='all'&&!query.value;
  }
  query.addEventListener('input',show);
  area.addEventListener('change',show);
  clear.addEventListener('click',()=>{query.value='';area.value='all';show();query.focus()});
  show();form.hidden=false;
})();
