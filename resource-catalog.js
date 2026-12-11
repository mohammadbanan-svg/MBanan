(() => {
  const root=document.getElementById('curated-resources');
  if(!root)return;
  const query=root.querySelector('input');
  const filters=root.querySelector('.mb-resource-filters');
  const result=root.querySelector('[role=status]');
  const items=root.querySelector('.mb-resource-grid');
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  const norm=s=>String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک')
    .replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632)))
    .replace(/[\u200c\s]+/g,' ').toLowerCase().trim();
  const params=new URLSearchParams(location.search);
  let category='all',resource=params.get('resource');
  query.value=(params.get('q')||'').slice(0,100);
  fetch('./resource-catalog.json').then(r=>{
    if(!r.ok)throw Error('catalog');
    return r.json();
  }).then(data=>{
    const categories=[{id:'all',title:'همهٔ منابع'},...data.categories];
    function render(){
      const q=norm(query.value);
      const selected=data.items.filter(x=>(!x.id.startsWith('code-ref-')||q||resource)&&(category==='all'||x.category===category)&&(!resource||x.id===resource)&&q.split(/\s+/).every(t=>norm([x.title,x.kind,x.desc].join(' ')).replace(/ /g,'').includes(t)));
      for(const btn of filters.children)btn.setAttribute('aria-pressed',String(category===btn.dataset.c));
      items.replaceChildren();
      if(resource){const reset=node('button','','مشاهدهٔ همهٔ منابع');reset.type='button';reset.onclick=()=>{resource=null;const url=new URL(location.href);url.searchParams.delete('resource');history.replaceState(history.state,'',url);render()};items.append(reset)}
      for(const group of categories.slice(1)){
        const records=selected.filter(x=>x.category===group.id);
        if(!records.length)continue;
        const section=node('details','mb-resource-group');
        section.open=Boolean(q||resource)||category!=='all'||group.id===categories[1].id;
        section.append(node('summary','',group.title+' · '+records.length.toLocaleString('fa-IR')));
        const grid=node('div','grid');
        for(const x of records){
          const card=node('article','card');
          card.append(node('div','tag',x.kind),node('h4','',x.title),node('p','',x.desc));
          const links=node('div','mb-resource-links');
          for(const l of x.links){
            let u;try{u=new URL(l.url)}catch{continue}
            if(u.protocol!=='https:')continue;
            const a=node('a','',l.label+' ↗');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
          }
          if(x.links.length>4){const more=node('details','mb-resource-versions');more.append(node('summary','','فهرست نسخه‌ها و فایل‌ها'),links);card.append(more)}else card.append(links);grid.append(card);
        }
        section.append(grid);items.append(section);
      }
      result.textContent=selected.length?selected.length.toLocaleString('fa-IR')+' منبع':'منبعی با این فیلتر پیدا نشد.';
    }
    for(const group of categories){
      const btn=node('button','',group.title);btn.type='button';btn.dataset.c=group.id;
      btn.onclick=()=>{resource=null;category=group.id;render()};filters.append(btn);
    }
    query.addEventListener('input',()=>{resource=null;render()});
    render();
  }).catch(()=>{result.textContent='فهرست بارگیری نشد؛ پیوندهای منتخب زیر همچنان در دسترس‌اند.';root.querySelector('.mb-resource-fallback').hidden=false});
})();
