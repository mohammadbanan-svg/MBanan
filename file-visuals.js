'use strict';
globalThis.bananFileVisuals=(()=>{
  const nfmt=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
  const num=n=>nfmt.format(n);
  const pairs=obj=>Object.entries(obj||{}).filter((x)=>Number.isFinite(x[1])&&x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const limit='این گزارش برای مرور فایل است؛ تحلیل سازه، متره یا تأیید آیین‌نامه‌ای نیست.';
  function summary(report){
    const a=report.analysis||{},facts=[], rows=[];let title='', unit='', meaning='';
    const metric=(k,v)=>{if(v!==undefined&&v!==null)facts.push([k,typeof v==='number'?num(v):String(v)])};
    const bars=(t,u,data,m)=>{title=t;unit=u;rows.push(...data);meaning=m};
    switch(a.type){
      case 'ifc-record-inventory':
        metric('نسخهٔ IFC',a.schema);metric('شناسهٔ یکتا',a.uniqueIds);metric('شناسهٔ تکراری',a.duplicateIds);
        bars('پرتکرارترین نوع رکورد IFC','رکورد',pairs(a.entityCounts),'تعداد رکوردهای STEP است، نه تعداد قطعی اعضای فیزیکی.');
        break;
      case 'dxf-partial-inventory':
        metric('رکورد LINE',a.lineRecords);
        bars('رکوردهای پرتکرار DXF','رکورد',pairs(a.entityCounts),'فقط بخش ENTITIES؛ بلوک‌ها و هندسهٔ کامل تفسیر نمی‌شوند.');
        break;
      case 'text-inventory':
        metric('تعداد خطوط',a.lines);metric('تعداد نویسه‌ها',a.characters);
        bars('پرتکرارترین بخش‌های شناسایی‌شده','عنوان',pairs(a.sections),'فراوانی عنوان در متن؛ این نمودار نتیجهٔ تحلیل یا طراحی ETABS و SAFE نیست.');
        break;
      case 'table':
        metric('ردیف داده',a.rows);metric('ستون',a.columns.length);metric('ردیف با تعداد ستون متفاوت',a.mismatchedRows);
        bars('پوشش دادهٔ عددی در ستون‌ها','سلول عددی',(a.numericStats||[])
          .map((x,i)=>[x.column||'ستون '+num(i+1),x.count]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).slice(0,8),
          'تعداد سلول‌های عددی؛ کمیت‌ها و واحدهای متفاوت با هم مقایسه نشده‌اند.');
        break;
      case 'excel-preview':
        metric('تعداد شیت',a.sheets.length);metric('شیت نمایش‌داده‌شده',a.sheet);metric('ردیف ذخیره‌شده',a.storedRows);
        break;
      case 'word-preview':
        metric('بند متن',a.paragraphCount);metric('جدول',a.tableCount);
        break;
      case 'xml-inventory':
        metric('عنصر ریشه',a.root);bars('پرتکرارترین عناصر XML','عنصر',pairs(a.counts),'شمارش عناصر، بدون تفسیر روابط و واحدها.');
        break;
      case 'json':
        metric('نوع دادهٔ ریشه',a.rootType);metric('کلیدهای نشان‌داده‌شده',a.rootKeys.length);
        break;
      case 'metadata-only':
        metric('فرمت فایل',report.format?.toUpperCase());metric('اندازهٔ فایل',num(report.bytes/1024)+' KiB');
        break;
    }
    return {facts,rows,title,unit,meaning,limit};
  }
  function render(root,report,doc=document){
    const {facts,rows,title,unit,meaning}=summary(report);
    root.replaceChildren();
    if(!facts.length&&!rows.length&&!report.error){root.hidden=true;return}
    root.hidden=false;
    const tag=(t,cls,value)=>{const el=doc.createElement(t);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el};
    const header=tag('h3','',report.error?'مشخصات فایل؛ بررسی محتوا انجام نشد':'خلاصهٔ فایل در یک نگاه');
    root.append(header);
    const cards=tag('dl','mbfv-facts');
    for(const [key,val] of facts){const card=tag('div');card.append(tag('dt','',key),tag('dd','',val));cards.append(card)}
    if(facts.length)root.append(cards);
    if(rows.length){
      const chart=tag('figure','mbfv-chart');chart.append(tag('figcaption','',title));
      const list=tag('ul','mbfv-bars');const max=Math.max(...rows.map(x=>x[1]));
      for(const [key,value] of rows){
        const li=tag('li','mbfv-bar'),heading=tag('div','mbfv-bar-heading');
        const name=tag('span','',key);name.dir='auto';heading.append(name,tag('b','',num(value)+' '+unit));
        const track=tag('div','mbfv-track');track.setAttribute('aria-hidden','true');
        const fill=tag('span','mbfv-fill');fill.style.inlineSize=100*value/max+'%';track.append(fill);
        li.append(heading,track);list.append(li);
      }
      chart.append(list,tag('p','mbfc-note',meaning));root.append(chart);
    }
  }
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function html(report){
    const {facts,rows,title,unit,meaning}=summary(report),max=Math.max(1,...rows.map(x=>x[1]));
    const summaries=facts.map(([k,v])=>'<div class="stat"><small>'+escape(k)+'</small><b dir="auto">'+escape(v)+'</b></div>').join('');
    const graph=rows.length?'<h2>'+escape(title)+'</h2><ul>'+rows.map(([k,v])=>'<li><div class="level"><b dir="auto">'+escape(k)+'</b><span>'+num(v)+' '+escape(unit)+'</span></div><div class="track" aria-hidden="true"><span style="inline-size:'+(100*v/max)+'%"></span></div></li>').join('')+'</ul><p>'+escape(meaning)+'</p>':'';
    return '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>گزارش فایل · Banan AI</title><style>*{box-sizing:border-box}body{background:#f0f5f7;margin:0;color:#172f40;font:16px/1.7 Tahoma,Arial}main{max-width:760px;margin:auto;padding:24px}article{background:#fff;border:1px solid #c6d9df;border-radius:16px;padding:20px}header{border-bottom:2px solid #227b75;margin-bottom:14px}h1{font-size:23px}h2{font-size:18px}b,small{display:block;overflow-wrap:anywhere}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px}.stat{background:#e9f4f2;border-radius:8px;padding:8px}.level{display:flex;justify-content:space-between;gap:8px}.track{background:#deecec;height:9px;border-radius:8px;overflow:hidden}.track span{display:block;height:100%;background:#227b75}li{margin-bottom:8px}ul{list-style:none;padding:0}p{font-size:14px;overflow-wrap:anywhere}@media print{body{background:#fff}main{padding:0}article{border:0}}</style><main><article><header><small>Banan AI · گزارش مرور فایل</small><h1 dir="auto">'+escape(report.file)+'</h1><p>'+escape(String(report.format||'').toUpperCase())+' · '+num(report.bytes/1024)+' KiB</p></header><div class="stats">'+summaries+'</div>'+graph+'<p>'+escape(report.capability)+'</p>'+(report.error?'<p>بررسی محتوا انجام نشد: '+escape(report.error)+'</p>':'')+'<p>'+escape(limit)+'</p></article></main></html>';
  }
  return {summary,render,html};
})();
