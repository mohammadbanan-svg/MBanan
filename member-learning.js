'use strict';
(function(){
  const prefix='banan-learning-v1:';
  const validKey=x=>typeof x==='string'&&/^[-A-Za-z0-9_]{1,100}$/.test(x);
  const validPhoto=x=>typeof x==='string'&&x.length<120000&&/^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/i.test(x);
  const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک')
    .replace(/[\u064b-\u065f\u0640]/g,'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16))
    .replace(/رو[یي]ت/g,'revit').replace(/وال[\s\u200c]*پست/g,'والپست').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  function clean(value){
    const courses=Object.create(null);
    if(value?.courses&&typeof value.courses==='object'){
      for(const [id,progress] of Object.entries(value.courses).slice(0,80)){
        if(!validKey(id))continue;
        courses[id]=Array.isArray(progress)?[...new Set(progress.filter(x=>typeof x==='string'&&x.length<=450&&x.startsWith('https://')))].slice(0,100):[];
      }
    }
    return {courses,photo:validPhoto(value?.photo)?value.photo:''};
  }
  function get(storage,id){
    if(!validKey(id))return clean(null);
    try{return clean(JSON.parse(storage.getItem(prefix+id)||'null'))}catch{return clean(null)}
  }
  function set(storage,id,value){
    if(!validKey(id))return false;
    try{storage.setItem(prefix+id,JSON.stringify(clean(value)));return true}catch{return false}
  }
  function listCatalog(data){
    return (Array.isArray(data?.events)?data.events:[]).filter(x=>validKey(x.id)&&['recordings','materials'].includes(x.archiveKind)).map(x=>{
      const seen=new Set();
      const lessons=x.archiveKind==='recordings'&&x.recording==='public'&&Array.isArray(x.materials)?x.materials.slice(0,100).flatMap(v=>{
        let url;try{url=new URL(v.url)}catch{return []}
        if(url.protocol!=='https:'||url.username||url.password||seen.has(url.href))return [];
        seen.add(url.href);return [{label:String(v.label||'پیوند فیلم'),url:url.href}];
      }):[];
      return {id:x.id,title:String(x.title||''),date:String(x.date||''),access:x.recording==='provider'?'دسترسی با خرید دوره':x.recording==='none'?'پوستر یا فایل':'رایگان',
        search:norm([x.title,x.desc,x.date,...(x.tags||[])].join(' ')),lessons};
    });
  }
  const match=(catalog,q)=>norm(q).split(' ').filter(Boolean).reduce((r,t)=>r.filter(x=>x.search.includes(t)),catalog);
  if(typeof module==='object'&&module.exports){module.exports={get,set,clean,listCatalog,match};return}
  const byId=id=>document.getElementById(id);
  const picture=byId('memberPhotoInput'), root=byId('desk-learning');
  if(!root||!picture)return;
  const state=byId('learningStatus'), photoStatus=byId('memberPhotoStatus'), photoRemove=byId('memberPhotoRemove'), avatar=byId('deskAvatar');
  const finder=byId('learningQuery'), choose=byId('learningPicker'), add=byId('learningAdd'), display=byId('learningSaved');
  const summary=byId('learningSummary'), refresh=byId('learningReload');
  const el=(name,cls,text)=>{const a=document.createElement(name);if(cls)a.className=cls;if(text)a.textContent=text;return a};
  const n=new Intl.NumberFormat('fa-IR');
  let member='', local=clean(null), catalog=null, promise=null, generation=0;
  let selection=new URLSearchParams(location.search).get('saveCourse')||'';
  const storage={
    getItem:key=>localStorage.getItem(key),
    setItem:(key,val)=>localStorage.setItem(key,val)
  };
  const scoped=()=>new Map((catalog||[]).map(x=>[x.id,x]));
  const courseUrl=id=>'./course.html?'+new URLSearchParams({course:id});
  const url=(href,text,other=false)=>{
    const link=el('a','',text);link.href=href;
    if(other){link.target='_blank';link.rel='noopener noreferrer'}
    return link;
  };
  function persist(next){
    if(!member||!set(storage,member,next))return false;
    local=clean(next);return true;
  }
  function fillAvatar(){
    avatar.style.backgroundImage=local.photo?'url("'+local.photo+'")':'';
    avatar.classList.toggle('has-member-photo',Boolean(local.photo));
    photoRemove.disabled=!local.photo;
  }
  function setMember(id){
    if(member===id)return;
    member=validKey(id)?id:'';
    generation++;
    local=member?get(storage,member):clean(null);
    finder.value='';picture.value='';state.textContent='';photoStatus.textContent='';
    fillAvatar();render();
    if(member&&root.hidden===false)open();
  }
  function startRequest(){
    if(catalog)return Promise.resolve(catalog);
    if(!promise)promise=fetch('./academy-data.json',{referrerPolicy:'no-referrer',credentials:'same-origin'}).then(r=>{
      if(!r.ok)throw Error('catalog');return r.json();
    }).then(r=>{catalog=listCatalog(r);return catalog}).finally(()=>{promise=null});
    return promise;
  }
  function open(){
    if(!member)return;
    const g=generation;
    if(!catalog)state.textContent='در حال دریافت فهرست آکادمی…';
    startRequest().then(()=>{if(g!==generation)return;state.textContent='';refresh.hidden=true;render()})
      .catch(()=>{if(g!==generation)return;state.textContent='فهرست آکادمی باز نشد. دوباره تلاش کنید.';refresh.hidden=false});
  }
  function renderPicker(){
    const index=scoped();
    const desired=selection&&index.has(selection)&&!Object.hasOwn(local.courses,selection)?selection:choose.value;
    const choices=match(catalog||[],finder.value).filter(x=>!Object.hasOwn(local.courses,x.id));
    if(desired&&!finder.value&&!choices.some(x=>x.id===desired))selection='';
    const first=el('option','',choices.length?'یک عنوان انتخاب کنید':'عنوان تازه‌ای پیدا نشد');first.value='';
    choose.replaceChildren(first);
    for(const x of choices){const opt=el('option','',x.title+' · '+x.access);opt.value=x.id;choose.append(opt)}
    choose.value=choices.some(x=>x.id===desired)?desired:'';
    choose.disabled=!member||!choices.length;add.disabled=!member||!choose.value;
  }
  function courseRow(x,completed,openIds){
    const card=el('article','learning-card');
    const detailsId=x.id;
    const title=el('h3','',x.title), status=el('p','muted',[x.access,x.date].filter(Boolean).join(' · '));
    const actions=el('div','learning-actions');const visit=url(courseUrl(x.id),'صفحهٔ دوره');actions.append(visit);
    const remove=el('button','desk-secondary','حذف از فهرست');remove.type='button';
    remove.addEventListener('click',()=>{
      const courses={...local.courses};delete courses[x.id];
      if(!persist({...local,courses})){state.textContent='تغییر در مرورگر ذخیره نشد.';return}
      state.textContent='عنوان از فهرست این مرورگر برداشته شد.';render();finder.focus();
    });actions.append(remove);card.append(title,status,actions);
    if(!x.lessons.length)return card;
    const done=new Set(completed.filter(key=>x.lessons.some(l=>l.url===key)));
    const progress=el('progress');progress.max=x.lessons.length;progress.value=done.size;
    progress.setAttribute('aria-label','جلسه‌های علامت‌خورده: '+x.title);
    const caption=el('p','learning-caption',n.format(done.size)+' از '+n.format(x.lessons.length)+' جلسه علامت خورده');
    card.append(caption,progress);
    const next=x.lessons.findIndex(l=>!done.has(l.url));
    if(next>=0)card.append(url(x.lessons[next].url,'باز کردن جلسهٔ بعدیِ علامت‌نخورده',true));
    const details=el('details','learning-lessons');details.dataset.courseId=detailsId;
    details.open=openIds.has(detailsId);
    details.append(el('summary','','ثبت دستی جلسه‌ها'));
    for(const [i,lesson] of x.lessons.entries()){
      const row=el('div','learning-lesson'), input=el('input');input.type='checkbox';input.checked=done.has(lesson.url);
      input.setAttribute('aria-label','تماشا کردم: '+lesson.label);
      input.addEventListener('change',()=>{
        const stages=new Set(local.courses[x.id]||[]);if(input.checked)stages.add(lesson.url);else stages.delete(lesson.url);
        if(!persist({...local,courses:{...local.courses,[x.id]:[...stages]}})){
          input.checked=!input.checked;state.textContent='تغییر در مرورگر ذخیره نشد.';return;
        }
        state.textContent='علامت جلسه ذخیره شد.';render({id:x.id,lesson:i});
      });
      input.dataset.lesson=String(i);row.append(input,url(lesson.url,lesson.label,true));details.append(row);
    }
    card.append(details);return card;
  }
  function render(restore){
    const count=Object.keys(local.courses).length;
    summary.textContent=member&&count?n.format(count)+' عنوان ذخیره‌شده در این مرورگر':'هنوز عنوانی در این مرورگر ذخیره نکرده‌ای.';
    const openIds=new Set([...display.querySelectorAll('details[open]')].map(d=>d.dataset.courseId));
    display.replaceChildren();
    if(!member){choose.replaceChildren();choose.disabled=true;add.disabled=true;return}
    renderPicker();const index=scoped();
    for(const [id,marks] of Object.entries(local.courses).reverse()){
      const x=index.get(id);
      if(x){const card=courseRow(x,marks,openIds);display.append(card);if(restore?.id===id)card.querySelector('[data-lesson="'+restore.lesson+'"]')?.focus()}
    }
    if(!count)display.append(el('p','muted','برای شروع یک عنوان از آکادمی انتخاب و ذخیره کن.'));
    else if(catalog&&display.children.length<count)display.append(el('p','muted','بعضی عنوان‌های ذخیره‌شده در آرشیو فعلی در دسترس نیستند.'));
  }
  finder.addEventListener('input',()=>{selection='';renderPicker()});
  choose.addEventListener('change',()=>{selection=choose.value;add.disabled=!choose.value});
  add.addEventListener('click',()=>{
    const id=choose.value;if(!member||!scoped().has(id)||Object.hasOwn(local.courses,id))return;
    if(Object.keys(local.courses).length>=80){state.textContent='حداکثر ۸۰ عنوان در این مرورگر قابل ذخیره است.';return}
    if(!persist({...local,courses:{...local.courses,[id]:[]}})){state.textContent='ذخیره در مرورگر ممکن نشد.';return}
    selection='';finder.value='';state.textContent='عنوان به فهرست یادگیری اضافه شد.';render();finder.focus();
  });
  refresh.addEventListener('click',open);
  photoRemove.addEventListener('click',()=>{
    if(!persist({...local,photo:''})){photoStatus.textContent='حذف عکس ممکن نشد.';return}
    fillAvatar();photoStatus.textContent='عکس این مرورگر حذف شد.';picture.focus();
  });
  picture.addEventListener('change',async()=>{
    const file=picture.files?.[0], g=generation;picture.value='';
    if(!member||!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){
      photoStatus.textContent='یک تصویر JPG، PNG یا WebP تا ۵ مگابایت انتخاب کنید.';return
    }
    let bitmap;
    try{
      bitmap=await createImageBitmap(file);
      if(g!==generation)return;
      const side=Math.min(bitmap.width,bitmap.height);
      if(!side)throw Error('size');
      const canvas=el('canvas');canvas.width=canvas.height=192;
      const ctx=canvas.getContext('2d');if(!ctx)throw Error('canvas');
      ctx.fillStyle='#152a43';ctx.fillRect(0,0,192,192);
      ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,192,192);
      const data=canvas.toDataURL('image/jpeg',.8);
      if(!validPhoto(data)||!persist({...local,photo:data}))throw Error('storage');
      fillAvatar();photoStatus.textContent='عکس فقط در همین مرورگر ذخیره شد.';
    }catch{if(g===generation)photoStatus.textContent='این تصویر ذخیره نشد. یک عکس کوچک‌تر امتحان کنید.'}
    finally{bitmap?.close?.()}
  });
  addEventListener('storage',e=>{if(member&&e.key===prefix+member){local=get(storage,member);fillAvatar();render()}});
  const selectTitle=id=>{if(member&&validKey(id)){selection=id;finder.value='';renderPicker()}};
  window.bananLearning={setMember,open,selectTitle};
})();
