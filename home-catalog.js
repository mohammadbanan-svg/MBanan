'use strict';
(()=>{
 const normalize=s=>String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک')
  .replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/[\u200c\s]+/g,' ').toLowerCase().trim();
 const kindNames={course:'دوره',tutorial:'آموزش ویدئویی',webinar:'وبینار',seminar:'سمینار',conference:'همایش'};
 const pin=['code-ref-2800','2800-checklist','pub55-3'];
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
 for(const root of document.querySelectorAll('[data-home-catalog]')){
  const isAcademy=root.dataset.homeCatalog==='academy',form=root.querySelector('form'),input=form.querySelector('input'),list=root.querySelector('ul'),status=root.querySelector('[role=status]'),more=root.querySelector('[data-catalog-more]');
  const href=(path,params,fragment)=>{const qs=new URLSearchParams(params).toString();return path+(qs?'?'+qs:'')+'#'+fragment};
  const detail=x=>{
   if(isAcademy)return href('./academy.html',{event:x.id},x.archiveKind==='materials'?'academy-materials':'academy-catalog');
   if(x.id==='code-ref-2800')return './library.html#standard2800';
   if(/^code-ref-\d+$/.test(x.id))return href('./library.html',{chapter:x.id.slice('code-ref-'.length)},'national-catalog');
   return href('./library.html',{resource:x.id},'verified-resources');
  };
  const moreLink=(q,materialsOnly=false)=>href(isAcademy?'./academy.html':'./library.html',q?{q}:{},isAcademy?(materialsOnly?'academy-materials':'academy-catalog'):'verified-resources');
  form.addEventListener('submit',e=>{e.preventDefault();location.assign(more.href)});
  fetch(isAcademy?'./academy-data.json':'./resource-catalog.json').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{
   let all=isAcademy?data.events.filter(x=>['recordings','materials'].includes(x.archiveKind)).sort((a,b)=>b.sortDate.localeCompare(a.sortDate)):data.items;
   function render(){
    const q=input.value.trim(),terms=normalize(q).split(/\s+/).filter(Boolean);
    const found=terms.length?all.filter(x=>terms.every(t=>normalize([x.title,x.desc,x.date,x.kind,x.host,...(x.tags||[])].join(' ')).replace(/ /g,'').includes(t))):isAcademy?all.filter(x=>x.archiveKind==='recordings'):pin.map(id=>all.find(x=>x.id===id)).filter(Boolean);
    list.replaceChildren();
    for(const x of found.slice(0,3)){
     const li=el('li'),a=el('a');a.href=detail(x);
     let icon;if(isAcademy&&/^\.\/assets\/academy\/[a-z0-9-]+\.webp$/.test(x.thumbnail?.image||'')){icon=el('img','mb-catalog-photo');icon.src=x.thumbnail.image;icon.alt='';icon.loading='lazy';icon.decoding='async';icon.onerror=()=>icon.remove()}else if(!isAcademy){icon=el('span','mb-academy-icon','▤');icon.setAttribute('aria-hidden','true')}else{icon=el('span','mb-catalog-no-photo');icon.setAttribute('aria-hidden','true')}
     const info=el('span','mb-catalog-text');
     if(isAcademy){info.append(el('small','',x.archiveKind==='materials'?kindNames[x.type]+' · پوستر یا فایل':kindNames[x.type]+' · '+(x.recording==='provider'?'دسترسی با خرید دوره':'رایگان')))}
     else info.append(el('small','',x.kind));
     info.append(el('strong','',x.title));
     if(isAcademy){const time=el('time','mb-catalog-date',x.date);time.dateTime=x.sortDate;info.append(time)}
     if(x.desc)info.append(el('span','mb-catalog-description',x.desc));
     const arrow=el('span','mb-academy-arrow','↗');arrow.setAttribute('aria-hidden','true');
     a.append(icon,info,arrow);li.append(a);list.append(li);
    }
    status.textContent=terms.length?(found.length?found.length.toLocaleString('fa-IR')+' نتیجه':'نتیجه‌ای پیدا نشد.'):'';
    more.href=moreLink(q,isAcademy&&terms.length>0&&found.length>0&&found.every(x=>x.archiveKind==='materials'));
   }
   input.addEventListener('input',render);render();
  }).catch(()=>{status.textContent='جست‌وجوی این کارت در دسترس نیست. از «مشاهدهٔ بیشتر» استفاده کنید.'});
 }
})();
