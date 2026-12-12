'use strict';
(function(){
  const types={tools:'ابزارهای مهندسی',standards:'مقررات و دیتایل',resources:'فایل‌ها و منابع',academy:'آکادمی',events:'رویدادها',media:'موشن و گالری'};
  const aliases=[
    [/\b(?:etabs|et\s+abs)\b|(?:ای|ا|ئی|)\s*ت\s*بس/g,'etabs'],
    [/\b(?:revit|revitt)\b|رویت|روی\s+ت/g,'revit'],
    [/\bsafe\b|سیف/g,'safe'],
    [/\bauto\s*cad\b|اتو\s*کد|اتو\s*کاد/g,'autocad'],
    [/\b(?:sap\s*2000|sap)\b|سپ\s*2000|(?<!\p{L})ساپ(?!\p{L})/gu,'sap2000'],
    [/ویرایش\s+(?:چهارم|چهار|4)(?!\d)/g,'ویرایش 4'],
    [/ویرایش\s+(?:پنجم|پنج|5)(?!\d)/g,'ویرایش 5'],
    [/\bidea\s*statica\b|ایده\s*استاتیکا|آیدیا\s*استاتیکا/g,'ideastatica'],
    [/وال\s*پست/g,'والپست']
  ];
  function norm(s){
    let t=String(s??'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک')
      .replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16))
      .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    for(const [a,b] of aliases)t=t.replace(a,b);
    const chapter={اول:1,دوم:2,سوم:3,چهارم:4,پنجم:5,ششم:6,هفتم:7,هشتم:8,نهم:9,دهم:10};
    t=t.replace(/مبحث (اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم)(?![\p{L}\p{N}])/gu,(_,n)=>'مبحث '+chapter[n]);
    return t.replace(/\s+/g,' ').trim();
  }
  const route=(path,params,hash)=>'./'+path+(params?'?'+new URLSearchParams(params):'')+(hash?'#'+hash:'');
  const staticRecords=[
    ['tools','toolbox','جعبه‌ابزار مهندسی','فهرست ابزارهای آماده، تمرین‌ها و اولویت‌های بعدی','toolbox.html','جعبه ابزار کاتالوگ ابزارهای مهندسی برنامه توسعه'],
    ['tools','units','مبدل واحدهای مهندسی','تبدیل طول، مساحت، حجم، جرم، نیرو، لنگر، تنش، بار خطی و چگالی','units.html','تبدیل واحدها kgf kN MPa psi SI نیوتن تن نیرو گشتاور ETABS'],
    ['tools','steel','آزمایشگاه اتصالات فولادی','Banan AI Connection · مدل سه‌بعدی، PDF و DXF','steel-connections.html','اتصال فولادی پیچ فلنج لچکی AISC IDEA StatiCa اتوکد steel connection 4E 4ES 8ES'],
    ['tools','beam','تحلیل تیر و نمودار تغییرمکان','برش، لنگر، عکس‌العمل و خیز تیر','beam.html','تیر خمش نمودار جابجایی ممان برش لنگر'],
    ['tools','seismic','ابزار طراحی لرزه‌ای','طیف طرح، توزیع نیرو و کنترل‌های زلزله','seismic.html','زلزله تحلیل طیف برش پایه 2800 ۲۸۰۰ دریفت'],
    ['tools','quantity','متره و بارگذاری','محاسبهٔ مقادیر و حجم مصالح','quantity.html','متره بتن قالب وزن مصالح بارگذاری'],
    ['tools','supervision','نظارت و گزارش کارگاهی','چک‌لیست و مغایرت‌های اجرایی','field.html?role=supervision','نظارت گزارش بازدید چک لیست'],
    ['tools','construction','ابزارهای اجرا','دیتایل‌های کارگاهی و نکات اجرا','field.html?role=construction','ساخت اجرا قالب بندی'],
    ['tools','files','مرکز فایل مهندسی','باز کردن و بررسی فایل‌های مهندسی','files.html','اتبس etabs safe f2k e2k edb csv'],
    ['tools','calc','میز کار محاسبات','مسیر محاسبات سایت بنان','?mode=calc#advanced','محاسبات سازه'],
    ['resources','guide-beam','تمرین خواندن نمودار تحلیل تیر','تیر ساده، واکنش، لنگر و خیز','guide.html#beam','راهنما تمرین آموزش تحلیل تیر'],
    ['resources','guide-connections','راهنمای تمرین اتصال فولادی RBS','خواندن مدل سه‌بعدی و خروجی آموزشی','guide.html#connections','راهنما تمرین اتصالات فولادی PDF DXF'],
    ['resources','guide-quantity','تمرین مترهٔ بتن و قالب ستون','تشخیص حجم بتن و مساحت قالب','guide.html#quantity','راهنما تمرین آموزش بتن ستون متره'],
    ['resources','guide-seismic','راهنمای خواندن فایل طیف آموزشی','فرمت فایل طیف و ستون‌های T و Sa/g','guide.html#seismic','راهنما تمرین طیف زلزله ETABS نمونه'],
    ['resources','guide-files','تمرین بررسی CSV در مرکز فایل','دادهٔ تمرینی و پیش‌نمایش جدول','guide.html#files','راهنما تمرین فایل اکسل ETABS SAFE'],
    ['resources','guide-field','تمرین ثبت گزارش فرضی نظارت','ساخت و بازیابی گزارش نمونهٔ کارگاهی','guide.html#field','راهنما تمرین چک لیست نظارت اجرا'],
    ['standards','code4','استاندارد ۲۸۰۰؛ ویرایش چهارم','ویرایش چهارم در کتابخانه؛ وضعیت کاربرد را از مرجع رسمی بررسی کنید.','library.html#standard2800','استاندارد زلزله نسخه 4'],
    ['standards','code5','استاندارد ۲۸۰۰؛ ویرایش پنجم','ویرایش پنجم در کتابخانه؛ وضعیت کاربرد را از مرجع رسمی بررسی کنید.','library.html#standard2800','استاندارد زلزله نسخه 5'],
    ['academy','academy-page','آکادمی محمد بنان','دوره‌ها، بازپخش‌ها و فایل‌های آموزشی','academy.html','آموزش دوره ورکشاپ'],
    ['academy','learning-paths','مسیرهای یادگیری بنان','سه مسیر مرحله‌ای برای رویت، زلزله و ابزارهای سازه','paths.html','مسیر یادگیری آموزش گام به گام'],
    ['academy','path-revit','مسیر یادگیری رویت و مدل‌سازی سازه','از آرشیو دانشگاه تهران تا یک مدل تمرینی','paths.html#revit','مسیر یادگیری revit bim دانشگاه تهران'],
    ['academy','path-earthquake','مسیر یادگیری زلزله و استاندارد ۲۸۰۰','مرجع، گفت‌وگوی پیش‌نویس و فرمت فایل طیف آموزشی','paths.html#earthquake','مسیر یادگیری طیف آیین نامه'],
    ['academy','path-steel','مسیر یادگیری تیر و اتصالات فولادی','تحلیل تیر، هندسهٔ RBS و خواندن مرجع','paths.html#steel','مسیر یادگیری مدل اتصال فلزی beam rbs'],
    ['events','event-index','رویدادها و ثبت‌نام','فهرست رویدادهای سایت و لینک برگزارکننده','registration.html#current-events','وبینار سمینار ثبت نام'],
    ['media','motion','موشن استودیو','گالری پروژه‌ها و روایت‌های تصویری مهندسی','#motionStudio','موشن انیمیشن معماری سازه بتن زلزله'],
    ['media','hotel','موشن هتل صولت','نمایش پروژه با هندسهٔ واقعی','#mb-project-motions','سولات صولت هتل IFC'],
    ['media','waterpark','موشن سازهٔ پلهٔ پارک آبی','معرفی سازهٔ پلهٔ پارک آبی شیراز','#mb-project-motions','پارک ابی پله 100 تنی شیراز'],
    ['media','software-motion','موشن نرم‌افزارهای مهندسی','معرفی نرم‌افزارها در گالری سایت','#mb-project-motions','revit etabs safe sap2000 autocad ETABS']
  ].map(([kind,id,title,desc,path,extra])=>({kind,id,title,desc,href:'./'+path,extra}));
  const connectors=[
    ['rbs','RBS · کاهش مقطع تیر'],['ep','4E · ورق انتهایی بدون سخت‌کننده'],['ep2','4ES / 8ES · ورق انتهایی با سخت‌کننده'],
    ['bfp','BFP · اتصال ورق بال پیچی'],['wfp','WFP · اتصال ورق بال جوشی'],['wuf','WUF-W · بال و جان جوشی'],
    ['dt','DT · اتصال دوبل سپری'],['tdrbs','TD-RBS · اتصال از میان دیافراگم با کاهش مقطع تیر'],
    ['tdwuf','TD-WUFW · اتصال از میان دیافراگم با بال و جان جوشی'],['tdwide','TD-Widened · اتصال از میان دیافراگم با بال پهن‌شده'],
    ['sw','SW · اتصالات فولادی'],['cbb','CBB · اتصالات فولادی'],['conxl','ConXL · اتصالات فولادی'],
    ['sideplate','SidePlate · اتصالات فولادی'],['strongframe','Strong Frame · اتصالات فولادی'],['durafuse','DuraFuse · اتصالات فولادی']
  ];
  const sectionTypes={course:'دوره',tutorial:'آموزش ویدئویی',webinar:'وبینار',seminar:'سمینار',conference:'همایش'};
  function build(catalog={},academics={},engineering={},events={}){
    const records=[...staticRecords,...connectors.map(([id,title])=>({id:'connection-'+id,kind:'tools',title,desc:'مدل آموزشی در آزمایشگاه اتصالات؛ نه نقشهٔ ساخت',href:route('steel-connections.html',null,id)}))];
    for(const x of catalog.items||[]){
      if(x.id==='steel-connection-lab'||x.id==='code-ref-2800')continue;
      const isCode=/^code-ref-\d+$/.test(x.id), isVol=/^pub55-\d+$/.test(x.id);
      records.push({id:x.id,kind:isCode||isVol?'standards':'resources',title:x.title,desc:x.desc,
        detail:x.kind,extra:[x.category,...(x.links||[]).map(l=>l.label)].join(' '),
        href:isCode?route('library.html',{chapter:x.id.slice(9)},'national-catalog'):route('library.html',{resource:x.id},'verified-resources')});
    }
    for(const x of academics.events||[]){
      if(!['recordings','materials'].includes(x.archiveKind))continue;
      const materials=x.archiveKind==='materials';
      records.push({id:x.id,kind:'academy',title:x.title,desc:x.desc,detail:[sectionTypes[x.type],x.date,materials?'پوستر یا فایل':x.recording==='provider'?'دسترسی با خرید دوره':'بازپخش عمومی'].filter(Boolean).join(' · '),
        href:route('course.html',{course:x.id}),
        extra:[x.host,x.role,...(x.tags||[])].join(' ')});
    }
    for(const x of engineering.details||[]){
      records.push({id:'detail-'+x.id,kind:'standards',title:x.title,desc:'دیتایل آموزشی و چک‌لیست بازدید',detail:x.ref,
        href:route('library.html',{detail:x.id},'detail'),extra:(x.items||[]).join(' ')});
    }
    for(const x of events.events||[]){
      if(!x.iso||Number.isNaN(Date.parse(x.iso))||!['upcoming','planned'].includes(x.status)||Date.parse(x.iso+'T20:30:00Z')<Date.now())continue;
      records.push({id:'event-'+x.id,kind:'events',title:x.title,desc:x.desc,detail:[x.date,x.status==='planned'?'در حال برنامه‌ریزی':'رویداد'].filter(Boolean).join(' · '),
        href:route('registration.html',null,'current-events'),extra:[x.host,...(x.tags||[])].join(' ')});
    }
    return records.map(r=>{
      const title=norm(r.title), text=norm([r.title,r.desc,r.detail,r.extra,types[r.kind]].join(' '));
      return {...r,searchTitle:title,searchText:text,words:text.split(' '),titleWords:title.split(' '),compact:text.replace(/ /g,'')};
    });
  }
  function search(records,query,kind='all'){
    const phrase=norm(query).slice(0,120), terms=[...new Set(phrase.split(' ').filter(Boolean))];
    if(!terms.length)return [];
    return records.filter(x=>kind==='all'||x.kind===kind).map(x=>{
      let value=x.searchTitle===phrase?100:x.searchTitle.startsWith(phrase)?50:x.searchTitle.includes(phrase)?30:0;
      for(const word of terms){
        if(x.titleWords.includes(word))value+=14;
        else if(x.words.includes(word))value+=5;
        else if(!/^\d+$/.test(word)&&word.length>=3&&x.titleWords.some(w=>w.startsWith(word)))value+=7;
        else if(!/^\d+$/.test(word)&&word.length>=4&&x.compact.includes(word))value+=2;
        else return null;
      }
      return {x,value};
    }).filter(Boolean).sort((a,b)=>b.value-a.value||a.x.title.localeCompare(b.x.title,'fa')).map(({x})=>x);
  }
  if(typeof module==='object'&&module.exports){module.exports={norm,build,search};return}
  const root=document.getElementById('banan-site-search');
  if(!root)return;
  const $=s=>root.querySelector(s), form=$('form'), input=$('input'), filter=$('select'), status=$('[role=status]'), results=$('#site-search-results'),
    suggestions=$('#site-search-suggestions'), more=$('#site-search-more'), clear=$('#site-search-clear'), notice=$('#site-search-notice');
  const number=new Intl.NumberFormat('fa-IR');
  const el=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value)a.textContent=value;return a};
  const get=path=>fetch('./'+path,{credentials:'same-origin',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error(path);return r.json()});
  const fromUrl=()=>{const p=new URLSearchParams(location.search);input.value=(p.get('q')||'').slice(0,100);const k=p.get('kind');filter.value=Object.hasOwn(types,k)?k:'all'};
  fromUrl();
  let records=build(), limit=24, debounce, ready=false;
  const favorites=['۲۸۰۰ ویرایش پنجم','مبحث ۹','اتصالات فولادی','رویت','وال‌پست','ETABS'];
  for(const q of favorites){
    const a=el('a','search-chip',q);a.href='./search.html?'+new URLSearchParams({q});a.addEventListener('click',e=>{
      if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();input.value=q;filter.value='all';limit=24;sync(true);render();input.focus();
    });suggestions.append(a);
  }
  function sync(push=false){
    clearTimeout(debounce);
    const u=new URL(location.href), q=input.value.trim();
    if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');
    if(filter.value!=='all')u.searchParams.set('kind',filter.value);else u.searchParams.delete('kind');
    if(u.href!==location.href)try{history[push?'pushState':'replaceState'](history.state,'',u.href)}catch{}
  }
  function render(){
    const q=input.value.trim(), matches=search(records,q,filter.value);
    clear.disabled=!q&&filter.value==='all';
    results.replaceChildren();
    more.hidden=matches.length<=limit;
    if(!norm(q)){status.textContent='نام یک ابزار، دوره یا آیین‌نامه را وارد کنید.';return}
    status.textContent=matches.length?number.format(matches.length)+' نتیجه'+(!ready?' · در حال تکمیل فهرست…':''):
      ready?'نتیجه‌ای پیدا نشد. عبارت کوتاه‌تر یا دستهٔ «همه» را امتحان کنید.':'در حال بارگیری فهرست عمومی…';
    for(const r of matches.slice(0,limit)){
      const li=el('li','search-result'), a=el('a','search-result-link',r.title);a.href=r.href;
      li.append(el('div','search-badge',types[r.kind]),a);
      const detail=[r.detail,r.desc].filter(Boolean).join(' · ');
      if(detail)li.append(el('p','',detail));results.append(li);
    }
  }
  form.addEventListener('submit',e=>{e.preventDefault();limit=24;sync(true);render()});
  input.addEventListener('input',()=>{limit=24;render();clearTimeout(debounce);debounce=setTimeout(()=>sync(),300)});
  filter.addEventListener('change',()=>{limit=24;sync(true);render()});
  clear.addEventListener('click',()=>{input.value='';filter.value='all';limit=24;sync(true);render();input.focus()});
  more.addEventListener('click',()=>{const first=limit;limit+=24;render();results.children[first]?.querySelector('a')?.focus()});
  addEventListener('popstate',()=>{clearTimeout(debounce);fromUrl();limit=24;render()});
  render();
  Promise.allSettled(['resource-catalog.json','academy-data.json','engineering-data.json','events-data.json'].map(get)).then(parts=>{
    records=build(...parts.map(p=>p.status==='fulfilled'?p.value:{}));ready=true;
    notice.hidden=parts.every(p=>p.status==='fulfilled');render();
  });
})();
