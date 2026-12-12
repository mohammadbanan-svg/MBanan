(() => {
  const root=document.getElementById('curated-resources');
  if(!root)return;
  const query=root.querySelector('input'), filter=root.querySelector('select');
  const modeButtons=[...root.querySelectorAll('[data-resource-view]')];
  const reset=root.querySelector('[data-resource-reset]');
  const result=root.querySelector('[role=status]'), items=root.querySelector('.mb-resource-grid');
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  const norm=s=>String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک')
    .replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632)))
    .replace(/[\u064b-\u065f\u0670\u0640]/g,'')
    .replace(/[^\p{L}\p{N}]+/gu,' ').toLowerCase().trim();
  const tokens=s=>norm(s).split(' ').filter(Boolean);
  const number=new Intl.NumberFormat('fa-IR');
  const params=new URLSearchParams(location.search);
  let resource=params.get('resource'), mode=params.get('view')==='cards'?'cards':'list';
  query.value=(params.get('q')||'').slice(0,100);
  fetch('./resource-catalog.json').then(r=>{
    if(!r.ok)throw Error('catalog');
    return r.json();
  }).then(data=>{
    const groups=data.categories;
    const saved=params.get('category');
    let category=!resource&&groups.some(g=>g.id===saved)?saved:'all';
    filter.append(node('option','','همهٔ منابع'));
    filter.firstElementChild.value='all';
    for(const g of groups){const opt=node('option','',g.title);opt.value=g.id;filter.append(opt)}
    filter.value=category;
    const catalog=data.items.map(x=>{
      const g=groups.find(g=>g.id===x.category);
      const text=norm([x.title,x.kind,x.desc,g?.title,...x.links.map(l=>l.label)].join(' '));
      return {...x,text,compact:text.replace(/ /g,'')};
    });
    function updateUrl(){
      const url=new URL(location.href);
      for(const [key,value] of [['q',query.value.trim()],['category',category==='all'?'':category],['view',mode==='list'?'':mode],['resource',resource]]){
        if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
      }
      if(url.href!==location.href)try{history.replaceState(history.state,'',url.href)}catch{}
    }
    function render(){
      const terms=tokens(query.value), q=terms.length>0;
      const selected=catalog.filter(x=>{
        if(resource)return x.id===resource;
        if(category!=='all'&&x.category!==category)return false;
        if(category==='all'&&!q&&x.id.startsWith('code-ref-'))return false;
        return terms.every(t=>/^\d+$/.test(t)?x.text.split(' ').includes(t):x.compact.includes(t));
      });
      modeButtons.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.resourceView)));
      items.dataset.layout=mode;
      reset.disabled=!resource&&!query.value&&category==='all';
      items.replaceChildren();
      for(const group of groups){
        const records=selected.filter(x=>x.category===group.id);
        if(!records.length)continue;
        const section=node('details','mb-resource-group');
        section.open=q||Boolean(resource)||category!=='all'||group.id===groups[0].id;
        section.append(node('summary','',group.title+' · '+number.format(records.length)));
        const grid=node('div','mb-resource-results');
        for(const x of records){
          const card=node('article','card mb-resource-item');
          const body=node('div','mb-resource-item-body');
          body.append(node('div','mb-resource-kind',x.kind),node('h4','',x.title),node('p','',x.desc));
          const links=node('div','mb-resource-links');
          for(const l of x.links){
            let u;try{u=new URL(l.url)}catch{continue}
            if(u.protocol!=='https:')continue;
            const a=node('a','',l.label+' ↗');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
          }
          card.append(body);
          if(links.children.length>2){const more=node('details','mb-resource-versions');more.append(node('summary','','نسخه‌ها و پیوندها ('+number.format(links.children.length)+')'),links);card.append(more)}else if(links.children.length)card.append(links);
          grid.append(card);
        }
        section.append(grid);items.append(section);
      }
      if(!selected.length)items.append(node('p','mb-resource-empty',resource?'این منبع در فهرست فعلی نیست. «پاک کردن فیلترها» را بزنید.':'جست‌وجو را کوتاه‌تر کنید یا دسته را روی «همهٔ منابع» بگذارید.'));
      result.textContent=selected.length?number.format(selected.length)+' منبع':'منبعی با این فیلتر پیدا نشد.';
    }
    const change=()=>{updateUrl();render()};
    let debounce;
    query.addEventListener('input',()=>{
      resource=null;clearTimeout(debounce);render();
      debounce=setTimeout(updateUrl,240);
    });
    filter.addEventListener('change',()=>{resource=null;category=filter.value;change()});
    modeButtons.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.resourceView;change()}));
    reset.addEventListener('click',()=>{resource=null;query.value='';filter.value=category='all';change();query.focus()});
    filter.disabled=false;
    modeButtons.forEach(b=>b.disabled=false);
    render();
  }).catch(()=>{result.textContent='فهرست بارگیری نشد؛ پیوندهای منتخب زیر همچنان در دسترس‌اند.';root.querySelector('.mb-resource-fallback').hidden=false});
})();
