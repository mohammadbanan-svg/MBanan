'use strict';
(function(){
  const accessible={public:'رایگان',provider:'دسترسی با خرید دوره',none:'فقط پوستر یا فایل'};
  const types={course:'دوره',tutorial:'آموزش ویدئویی',webinar:'وبینار',seminar:'سمینار',conference:'همایش'};
  const allowed=x=>['recordings','materials'].includes(x.archiveKind)&&Object.hasOwn(accessible,x.recording);
  const titleOf=x=>types[x.type]||'عنوان آموزشی';
  const fa=n=>String(n).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[+x]);
  function safeLink(x){
    if(typeof x?.label!=='string'||typeof x?.url!=='string')return null;
    let u;try{u=new URL(x.url)}catch{return null}
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
    return {label:fa(x.label),href:u.href,host:u.hostname};
  }
  function model(data,id){
    if(typeof id!=='string'||!/^[-a-z0-9]{1,80}$/.test(id))return null;
    const x=(data.events||[]).find(e=>e.id===id&&allowed(e));if(!x)return null;
    const lessons=[],sources=[],seen=new Set();
    function add(list,link){
      const item=safeLink(link);if(!item||seen.has(item.href))return;
      seen.add(item.href);list.push(item);
    }
    if(x.recording==='public'&&x.archiveKind==='recordings')for(const entry of x.materials||[])add(lessons,entry);
    for(const entry of x.links||[])add(sources,entry);
    const practice=x.id==='revit-tehran'?sources.find(l=>l.host==='drive.google.com'&&/تمرین/.test(l.label)):null;
    return {title:x.title,id:x.id,type:titleOf(x),access:x.recording,accessText:accessible[x.recording],desc:x.desc,note:x.note,host:x.host,role:x.role,date:x.date,duration:x.duration,tags:x.tags||[],lessons,sources,practice,
      image:/^\.\/assets\/academy\/[a-z0-9-]+\.webp$/.test(x.thumbnail?.image||'')?x.thumbnail:null};
  }
  if(typeof module==='object'&&module.exports){module.exports={model,allowed,safeLink};return}
  const out=document.getElementById('course-content'), status=document.getElementById('course-status');
  if(!out||!status)return;
  const id=new URLSearchParams(location.search).get('course')||'';
  const el=(n,c,t)=>{const a=document.createElement(n);if(c)a.className=c;if(t)a.textContent=t;return a};
  function a(href,text,{external=false,cls=''}={}){
    const link=el('a',cls,text);link.href=href;
    if(external){link.target='_blank';link.rel='noopener noreferrer'}
    return link;
  }
  const platform=host=>host==='t.me'?'تلگرام':host.endsWith('aparat.com')?'آپارات':host==='drive.google.com'?'Google Drive':host==='my.uupload.ir'?'Uupload':'منبع';
  function card(title,key){
    const section=el('section','ac-card');section.id=key;section.setAttribute('aria-labelledby',key+'-title');
    const heading=el('h2','',title);heading.id=key+'-title';section.append(heading);return section;
  }
  function links(list,klass){
    const ol=el('ul',klass);
    for(const v of list){const li=el('li'),link=a(v.href,v.label,{external:true});link.append(el('span','ac-platform',platform(v.host)));li.append(link);ol.append(li)}
    return ol;
  }
  function show(x){
    document.title=x.title+' | آکادمی بنان';
    document.getElementById('course-crumb').textContent=x.type;
    const hero=el('section','ac-hero'), intro=el('div'), badges=el('div','ac-badges'), access=el('span','ac-badge',x.accessText);
    access.dataset.access=x.access;
    badges.append(el('span','ac-badge',x.type),access);
    if(x.lessons.length)badges.append(el('span','ac-badge',fa(x.lessons.length)+' پیوند فیلم'));
    intro.append(badges,el('h1','',x.title));
    if(x.desc)intro.append(el('p','',x.desc));
    const meta=el('dl','ac-meta');
    for(const [k,v] of [['زمان اعلام‌شده',x.date],['مدت اعلام‌شده',x.duration],['برگزارکننده',x.host],['مدرس / نقش',x.role]]){
      if(!v)continue;
      const column=el('div');column.append(el('dt','',k),el('dd','',v));meta.append(column);
    }
    intro.append(meta);
    const jumps=el('div','ac-jumps');
    if(x.lessons.length)jumps.append(a('#lessons','فهرست جلسه‌ها و فیلم‌ها',{cls:'ac-button ac-primary'}));
    if(x.practice)jumps.append(a(x.practice.href,'پوشهٔ فایل‌های تمرینی',{external:true,cls:'ac-button'}));
    if(!x.lessons.length&&x.sources.length)jumps.append(a('#sources',x.access==='provider'?'اطلاعات دسترسی':'پیوندهای این عنوان',{cls:'ac-button ac-primary'}));
    jumps.append(a('./account.html?'+new URLSearchParams({saveCourse:x.id})+'#learning','ذخیره در فهرست یادگیری',{cls:'ac-button'}));
    intro.append(jumps);hero.append(intro);
    if(x.image){const img=el('img');img.src=x.image.image;img.alt=x.image.alt||'';img.width=480;img.height=270;img.addEventListener('error',()=>img.remove());hero.append(img)}
    const cols=el('div','ac-columns');
    const sessions=card(x.lessons.length?'جلسه‌ها و فیلم‌ها':x.access==='none'?'وضعیت بازپخش':'شیوهٔ دسترسی','lessons');
    if(x.lessons.length){
      sessions.append(el('p','','ترتیب زیر مطابق آرشیو است. هر پیوند در منبع اصلی باز می‌شود.'),links(x.lessons,'ac-lessons'));
    }else if(x.access==='provider'){
      sessions.append(el('p','','دسترسی از طریق برگزارکننده است. خرید و پخش در این سایت انجام نمی‌شود؛ لینک رسمیِ موجود در بخش منابع آمده است.'));
    }else if(x.access==='none'){
      sessions.append(el('p','','برای این رویداد فقط پوستر یا فایل معرفی شده است؛ بازپخش در فهرست موجود نیست.'));
    }else{
      sessions.append(el('p','','برای باز کردن فیلم از پیوند منبع در همین صفحه استفاده کنید.'));
    }
    if(x.note)sessions.append(el('p','ac-note',x.note));
    if(x.tags.length){const tags=el('div','ac-tags');for(const t of x.tags)tags.append(el('span','ac-tag',t));sessions.append(tags)}
    const src=card('فایل‌ها و پیوندهای اصلی','sources');
    if(x.sources.length)src.append(links(x.sources,'ac-sources'));
    else src.append(el('p','','پیوند دیگری در فهرست این عنوان نیست.'));
    cols.append(sessions,src);out.replaceChildren(hero,cols);out.hidden=false;status.hidden=true;
    if(['#lessons','#sources'].includes(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  function error(message){
    status.replaceChildren(el('p','',message),a('./academy.html#academy-catalog','بازگشت به آرشیو آکادمی',{cls:'ac-button'}));
  }
  if(!/^[-a-z0-9]{1,80}$/.test(id)){error('یک عنوان را از فهرست آکادمی انتخاب کنید.');return}
  fetch('./academy-data.json',{credentials:'same-origin',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error('catalog');return r.json()})
    .then(data=>{const x=model(data,id);if(x)show(x);else error('این عنوان در آرشیو آکادمی پیدا نشد.')})
    .catch(()=>error('دریافت اطلاعات آکادمی ممکن نشد. صفحه را دوباره باز کنید.'));
})();
