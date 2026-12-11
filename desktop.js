(() => {
  const page = location.pathname.split('/').pop() || 'index.html';
  const params = new URLSearchParams(location.search);
  const kind = ({
    'index.html':'home', 'beam.html':'beam', 'seismic.html':'seismic',
    'quantity.html':'quantity', 'field.html':'field', 'library.html':'library',
    'files.html':'files', 'academy.html':'academy', 'live.html':'live'
  })[page] || 'home';
  document.body.dataset.studio = kind;
  const icons={live:'<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',academy:'<path d="M2 9l10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',files:'<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12h8M8 16h8"/>',home:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2m4 0h2m-8 5h2m4 0h2"/>',supervision:'<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M8 12l2 2 5-5M8 17h8"/>',construction:'<path d="M3 21h18M5 21V9l7-6 7 6v12M9 21v-7h6v7"/>',seismic:'<path d="M2 12h4l3-8 5 16 3-8h5"/>',beam:'<path d="M3 7h18M5 7l-3 7h6zm14 0-3 7h6zM2 17h6m8 0h6"/>',quantity:'<path d="m3 8 9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',library:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3-1 4 15-3 1z"/>',motion:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 8 6 4-6 4z"/>',project:'<path d="M3 7h7l2 2h9v11H3zM3 7V4h7l2 3h9v2"/>'};
  const dashboard=['home','داشبورد','./'];
  const groups=[
    ['calc','محاسبات',[
      ['calc','میز کار محاسبات','./?mode=calc#advanced'],
      ['seismic','زلزله','./seismic.html'], ['beam','تحلیل تیر','./beam.html'],
      ['quantity','متره و بارگذاری','./quantity.html']
    ]],
    ['supervision','نظارت و اجرا',[
      ['supervision','نظارت','./field.html?role=supervision'],
      ['construction','اجرا','./field.html?role=construction'],
      ['project','پرونده‌های بازدید','./field.html?role=supervision#records']
    ]],
    ['academy','آکادمی',[
      ['academy','دوره‌ها و رویدادها','./academy.html'],
      ['live','وبینار و ثبت‌نام','./live.html?event=2800-panel']
    ]],
    ['library','منابع و ابزارها',[
      ['files','مرکز فایل مهندسی','./files.html'],
      ['library','مقررات و دیتایل','./library.html'],
      ['motion','موشن استودیو','./#motionStudio']
    ]]
  ];
  function active(){
    if(kind==='home') return location.hash==='#motionStudio'?'motion':params.get('mode')==='calc'?'calc':'home';
    if(kind==='field') return params.get('role')==='construction'?'construction':location.hash==='#records'?'project':'supervision';
    return kind;
  }
  const nav=document.createElement('aside');
  nav.setAttribute('role','navigation');
  nav.className='mbdesk';
  nav.setAttribute('aria-label','ناوبری دسکتاپ');
  nav.innerHTML='<div class="deskbrand"><span class="deskmark">MB</span><img class="desktelegram" src="./assets/brand/mbanan-telegram.webp" width="31" height="31" alt=""><div><strong>BANAN AI</strong><small>DESKTOP STUDIO / 1.8.5</small></div></div>';
  const links=new Map(), parents=new Map();
  function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>';}
  function link([id,name,href]){
    const a=document.createElement('a');
    a.href=href;
    a.dataset.deskItem=id;
    a.innerHTML=icon(id);
    const label=document.createElement('span');
    label.textContent=name;
    a.append(label);
    links.set(id,a);
    return a;
  }
  nav.append(link(dashboard));
  for(const [id,title,children] of groups){
    const section=document.createElement('details');
    section.className='deskfold';
    section.dataset.deskGroup=id;
    const summary=document.createElement('summary');
    summary.innerHTML=icon(id);
    const label=document.createElement('span');
    label.className='deskfold-title';
    label.textContent=title;
    const chevron=document.createElement('span');
    chevron.className='deskchevron';
    chevron.setAttribute('aria-hidden','true');
    summary.append(label,chevron);
    const body=document.createElement('div');
    body.className='deskchildren';
    for(const child of children){
      body.append(link(child));
      parents.set(child[0],section);
    }
    section.append(summary,body);
    nav.append(section);
  }
  const foot=document.createElement('div');
  foot.className='deskfooter';
  foot.textContent='نسخه آزمایشی · محاسبات نیازمند بازبینی';
  nav.append(foot);
  document.body.prepend(nav);
  function synchronize(){
    const key=active(), parent=parents.get(key);
    const area={
      calc:'calc',seismic:'calc',beam:'calc',quantity:'calc',
      supervision:'supervision',project:'supervision',construction:'construction',
      academy:'academy',live:'academy'
    }[key];
    if(area)document.body.dataset.mbArea=area;
    else delete document.body.dataset.mbArea;
    for(const [id,a] of links){
      if(id===key) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    for(const section of new Set(parents.values())) section.classList.toggle('deskfold-active',section===parent);
    if(parent)parent.open=true;
    if(kind==='field'&&location.hash==='#records'){
      const records=document.getElementById('recordList');
      if(records?.hidden)document.getElementById('records')?.click();
    }
  }
  const preview=params.get('palette');
  let paletteOn=preview==='sections';
  try {
    if(preview==='default')sessionStorage.removeItem('banan-section-palette');
    else if(preview==='sections')sessionStorage.setItem('banan-section-palette','on');
    paletteOn=sessionStorage.getItem('banan-section-palette')==='on';
  } catch {}
  if(paletteOn){
    document.body.dataset.mbPalette='sections';
    const box=document.createElement('div');
    box.className='mb-palette-note';
    const label=document.createElement('span');
    label.textContent='پیش‌نمایش رنگ‌بندی بخش‌ها';
    const reset=document.createElement('a');
    const url=new URL(location.href);
    url.searchParams.set('palette','default');
    reset.href=url.href;
    reset.textContent='بازگشت به رنگ فعلی';
    box.append(label,reset);
    const main=document.querySelector('main');
    if(main)main.prepend(box);
  }
  synchronize();
  addEventListener('hashchange',synchronize);
})();
;(() => {
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('./sw.js').catch(()=>{});
  const notice=document.getElementById('academy-offline');
  if(!notice)return;
  const update=()=>{notice.hidden=navigator.onLine;};
  addEventListener('online',update);addEventListener('offline',update);update();
})();
