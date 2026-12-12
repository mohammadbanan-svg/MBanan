'use strict';
(function(){
 const gravity=9.80665, lb=.45359237, foot=.3048, inch=.0254, lbf=lb*gravity;
 const groups={
  length:{title:'طول',base:'m',units:{mm:['میلی‌متر',.001],cm:['سانتی‌متر',.01],m:['متر',1],in:['اینچ',inch],ft:['فوت',foot]}},
  area:{title:'مساحت',base:'m²',units:{mm2:['میلی‌متر مربع',1e-6,'mm²'],cm2:['سانتی‌متر مربع',1e-4,'cm²'],m2:['متر مربع',1,'m²'],in2:['اینچ مربع',inch**2,'in²'],ft2:['فوت مربع',foot**2,'ft²']}},
  volume:{title:'حجم',base:'m³',units:{cm3:['سانتی‌متر مکعب',1e-6,'cm³'],l:['لیتر',.001,'L'],m3:['متر مکعب',1,'m³'],ft3:['فوت مکعب',foot**3,'ft³'],yd3:['یارد مکعب',(.9144)**3,'yd³']}},
  mass:{title:'جرم',base:'kg',units:{g:['گرم',.001],kg:['کیلوگرم',1],t:['تن متریک',1000],lb:['پوند جرم',lb,'lb']}},
  force:{title:'نیرو',base:'N',units:{N:['نیوتن',1],kN:['کیلونیوتن',1000],MN:['مگانیوتن',1e6],kgf:['کیلوگرم‌نیرو',gravity],tf:['تن‌نیرو',1000*gravity],lbf:['پوند‌نیرو',lbf],kip:['کیپ',1000*lbf]}},
  moment:{title:'لنگر',base:'N·m',units:{Nm:['نیوتن‌متر',1,'N·m'],kNm:['کیلونیوتن‌متر',1000,'kN·m'],kgfm:['کیلوگرم‌نیرو متر',gravity,'kgf·m'],tfm:['تن‌نیرو متر',1000*gravity,'tf·m'],lbfft:['پوند‌نیرو فوت',lbf*foot,'lbf·ft'],kipft:['کیپ فوت',1000*lbf*foot,'kip·ft']}},
  stress:{title:'تنش و فشار',base:'Pa',units:{Pa:['پاسکال',1],kPa:['کیلوپاسکال',1000],MPa:['مگاپاسکال',1e6],GPa:['گیگاپاسکال',1e9],Nmm2:['نیوتن بر میلی‌متر مربع',1e6,'N/mm²'],kgfcm2:['کیلوگرم‌نیرو بر سانتی‌متر مربع',gravity/1e-4,'kgf/cm²'],bar:['بار',1e5],psi:['پوند‌نیرو بر اینچ مربع',lbf/inch**2],ksi:['هزار psi',1000*lbf/inch**2]}},
  line:{title:'بار گستردهٔ خطی',base:'N/m',units:{NmL:['نیوتن بر متر',1,'N/m'],kNmL:['کیلونیوتن بر متر',1000,'kN/m'],NmmL:['نیوتن بر میلی‌متر',1000,'N/mm'],kgfmL:['کیلوگرم‌نیرو بر متر',gravity,'kgf/m'],lbftL:['پوند‌نیرو بر فوت',lbf/foot,'lbf/ft'],kipftL:['کیپ بر فوت',1000*lbf/foot,'kip/ft']}},
  density:{title:'چگالی جرمی',base:'kg/m³',units:{kgm3:['کیلوگرم بر متر مکعب',1,'kg/m³'],tm3:['تن بر متر مکعب',1000,'t/m³'],lbft3:['پوند جرم بر فوت مکعب',lb/foot**3,'lb/ft³']}},
  specific:{title:'وزن مخصوص',base:'N/m³',units:{nm3:['نیوتن بر متر مکعب',1,'N/m³'],knm3:['کیلونیوتن بر متر مکعب',1000,'kN/m³'],kgfm3:['کیلوگرم‌نیرو بر متر مکعب',gravity,'kgf/m³'],lbfFt3:['پوند‌نیرو بر فوت مکعب',lbf/foot**3,'lbf/ft³']}}
 };
 const presets={stress:['MPa','kgfcm2','25'],force:['tf','kN','1'],moment:['tfm','kNm','2'],line:['kgfmL','kNmL','600'],length:['mm','cm','120'],area:['cm2','mm2','25'],volume:['l','m3','1000'],mass:['t','kg','2.5'],density:['tm3','kgm3','2.4'],specific:['knm3','kgfm3','24']};
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 function parse(s){
  let v=String(s??'').trim().replace(/[۰-۹٠-٩]/g,ch=>String(ch.charCodeAt(0)%16)).replace(/−/g,'-').replace(/٫/g,'.').replace(/٬/g,',');
  if(v.includes(',')){
   if(!/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?(?:[eE][+-]?\d+)?$/.test(v))return null;
   v=v.replace(/,/g,'');
  }
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v))return null;
  const x=Number(v);
  return Number.isFinite(x)&&(x!==0||!/^[+-]?(?=[^eE]*[1-9])/.test(v))?x:null;
 }
 function convert(category,from,to,amount){
  const g=own(groups,category)?groups[category]:null;
  if(!g||!own(g.units,from)||!own(g.units,to)||!Number.isFinite(amount))return null;
  const ratio=g.units[from][1]/g.units[to][1],value=amount*ratio;
  return Number.isFinite(value)&&(value!==0||amount===0)?{value,ratio}:null;
 }
 const mark=(group,id)=>group.units[id][2]||id;
 const printed=x=>String(Number(x.toPrecision(10)));
 const outputFa=x=>{
  if(Math.abs(x)>=1e9||(x!==0&&Math.abs(x)<1e-5))return printed(x);
  return new Intl.NumberFormat('fa-IR',{maximumSignificantDigits:10}).format(x);
 };
 if(typeof module==='object'&&module.exports){module.exports={groups,presets,parse,convert,printed};return}
 const by=id=>document.getElementById(id);
 if(!by('unit-form'))return;
 const cat=by('unit-cat'), from=by('unit-from'), to=by('unit-to'), amount=by('unit-amount'), result=by('unit-result'), label=by('unit-label'), note=by('unit-note'), ascii=by('unit-ascii'), copy=by('unit-copy'), copyStatus=by('unit-copy-status');
 function opts(e,values){e.replaceChildren();for(const [value,text] of values){const op=document.createElement('option');op.value=value;op.textContent=text;e.append(op)}}
 function draw(){
  copyStatus.textContent='';
  const g=groups[cat.value], v=parse(amount.value), answer=v===null?null:convert(cat.value,from.value,to.value,v);
  const empty=!amount.value.trim();
  amount.setAttribute('aria-invalid',String(!answer&&!empty));
  result.textContent=answer?outputFa(answer.value):'—';label.textContent=answer?mark(g,to.value):'';
  ascii.value=answer?printed(answer.value)+' '+mark(g,to.value):'';
  copy.disabled=!answer;
  note.textContent=answer?'ضریب تبدیل: '+printed(answer.ratio)+' · واحد پایه: '+g.base:empty?'مقدار را وارد کنید.':'عدد معتبر نیست یا خارج از بازهٔ نمایش است.';
 }
 function select(key,example=false){
  if(!own(groups,key))key='stress';
  cat.value=key;
  const g=groups[key], p=presets[key], list=Object.entries(g.units).map(([id,x])=>[id,x[0]+' ('+(x[2]||id)+')']);
  opts(from,list);opts(to,list);from.value=p[0];to.value=p[1];
  if(example)amount.value=p[2];draw();
 }
 opts(cat,Object.entries(groups).map(([key,data])=>[key,data.title]));
 const wanted=new URLSearchParams(location.search).get('kind');select(wanted||'stress',true);
 cat.addEventListener('change',()=>select(cat.value));
 from.addEventListener('change',draw);to.addEventListener('change',draw);amount.addEventListener('input',draw);
 by('unit-form').addEventListener('submit',e=>{e.preventDefault();draw()});
 by('unit-swap').addEventListener('click',()=>{
  const old=from.value, v=parse(amount.value), ans=v===null?null:convert(cat.value,from.value,to.value,v);
  from.value=to.value;to.value=old;
  if(ans)amount.value=String(ans.value);draw();
 });
 for(const b of document.querySelectorAll('[data-unit-example]'))b.addEventListener('click',()=>select(b.dataset.unitExample,true));
 copy.addEventListener('click',async()=>{
  if(!ascii.value)return;
  try{await navigator.clipboard.writeText(ascii.value);copyStatus.textContent='نتیجه کپی شد.'}
  catch{ascii.focus();ascii.select();copyStatus.textContent='نتیجه انتخاب شد؛ آن را کپی کنید.'}
 });
})();
