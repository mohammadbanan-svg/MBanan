/* Bounded, read-only previews for Office Open XML. No macros, formulas, or links are run. */
(() => {
  'use strict';
  const MiB=1024*1024, MAX_PART=8*MiB, MAX_TOTAL=24*MiB;
  const fail=msg=>{throw Error(msg)};
  const invalid=()=>fail('بستهٔ Office معتبر نیست یا فرمت ZIP آن پشتیبانی نمی‌شود.');
  const children=(root,name)=>Array.from(root?.children||[]).filter(el=>el.localName===name);
  const one=(root,name)=>children(root,name)[0];
  const descendants=(root,name)=>Array.from(root.getElementsByTagNameNS('*',name));
  function unzip(buffer) {
    const b=new Uint8Array(buffer), v=new DataView(buffer), u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
    let e=b.length-22;
    for(;e>=Math.max(0,b.length-65557);e--) if(u32(e)===0x06054b50&&e+22+u16(e+20)===b.length)break;
    if(e<Math.max(0,b.length-65557)||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10)||u16(e+10)>3000)invalid();
    const end=u32(e+16)+u32(e+12), entries=new Map(), text=new TextDecoder();
    let pos=u32(e+16), spent=0;
    if(end>e)invalid();
    for(let i=0;i<u16(e+10);i++){
      if(pos+46>end||u32(pos)!==0x02014b50)invalid();
      const n=u16(pos+28), next=pos+46+n+u16(pos+30)+u16(pos+32);
      if(next>end)invalid();
      const name=text.decode(b.subarray(pos+46,pos+46+n));
      if(entries.has(name))invalid();
      entries.set(name,{method:u16(pos+10),flag:u16(pos+8),size:u32(pos+24),compressed:u32(pos+20),start:u32(pos+42)});
      pos=next;
    }
    return async function part(name,optional=false) {
      const info=entries.get(name);
      if(!info){if(optional)return null;fail('بخش مورد نیاز در فایل پیدا نشد.');}
      const {method,flag,size,compressed,start}=info;
      if(flag&1||start+30>end||u32(start)!==0x04034b50)invalid();
      if(size>MAX_PART||spent+size>MAX_TOTAL)fail('یکی از بخش‌های فشرده برای پیش‌نمایش بیش از حد بزرگ است.');
      const offset=start+30+u16(start+26)+u16(start+28);
      if(offset+compressed>end)invalid();
      let bytes=b.subarray(offset,offset+compressed);
      if(method===8){
        let ds;try{ds=new DecompressionStream('deflate-raw')}catch{fail('این مرورگر بازکردن فایل Office را پشتیبانی نمی‌کند؛ CSV یا TXT را امتحان کنید.');}
        const reader=new Blob([bytes]).stream().pipeThrough(ds).getReader(), parts=[];
        let count=0;
        try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>size){await reader.cancel();invalid();}parts.push(value);}}
        finally{reader.releaseLock();}
        if(count!==size)invalid();
        bytes=new Uint8Array(size);let p=0;for(const value of parts){bytes.set(value,p);p+=value.length;}
      } else if(method!==0||bytes.length!==size)invalid();
      spent+=size;
      const xml=text.decode(bytes);
      if(/<!DOCTYPE|<!ENTITY/i.test(xml))invalid();
      const doc=new DOMParser().parseFromString(xml,'application/xml');
      if(doc.querySelector('parsererror'))invalid();
      return doc.documentElement;
    };
  }
  function str(root) {
    return children(root,'t').concat(children(root,'r').flatMap(r=>children(r,'t'))).map(t=>t.textContent).join('');
  }
  function targetPath(target) {
    if(typeof target!=='string'||/[\\?#%:]/.test(target)||target.startsWith('//'))return null;
    const norm=[];
    for(const piece of (target.startsWith('/')?target.slice(1):'xl/'+target).split('/')){
      if(piece==='..'){if(!norm.length)return null;norm.pop();}else if(piece&&piece!=='.')norm.push(piece);
    }
    const path=norm.join('/');
    return /^xl\/worksheets\/[^/]+\.xml$/.test(path)?path:null;
  }
  async function workbook(buffer) {
    const part=unzip(buffer), main=await part('xl/workbook.xml'), rel=await part('xl/_rels/workbook.xml.rels');
    const ss=await part('xl/sharedStrings.xml',true), strings=ss?children(ss,'si').map(str):[];
    const targets=new Map(children(rel,'Relationship').filter(r=>r.getAttribute('TargetMode')!=='External'&&(r.getAttribute('Type')||'').endsWith('/worksheet')).map(r=>[r.getAttribute('Id'),targetPath(r.getAttribute('Target'))]));
    const sheets=children(one(main,'sheets'),'sheet').map(s=>({title:s.getAttribute('name')||'Sheet',path:targets.get(Array.from(s.attributes).find(a=>a.localName==='id')?.value)})).filter(s=>s.path);
    if(!sheets.length)fail('شیت قابل پیش‌نمایش پیدا نشد.');
    const sheet=sheets[0], source=await part(sheet.path);
    const all=children(one(source,'sheetData'),'row'), rows=[];
    for(const row of all.slice(0,60)){
      const values=new Array(16).fill('');let next=0;
      for(const cell of children(row,'c')){
        const address=cell.getAttribute('r')||'', letters=address.match(/^([A-Z]+)/)?.[1];
        const i=letters?Array.from(letters).reduce((a,c)=>26*a+c.charCodeAt(0)-64,0)-1:next;
        next=i+1;if(i<0||i>=16)continue;
        const type=cell.getAttribute('t'), raw=one(cell,'v')?.textContent, formula=one(cell,'f');
        let value=raw??'';
        if(type==='s'&&raw!==undefined)value=strings[Number(raw)]??'';
        if(type==='inlineStr')value=str(one(cell,'is'));
        if(type==='b'&&raw!==undefined)value=raw==='1'?'TRUE':'FALSE';
        if(formula&&(raw===undefined||raw===''))value='[فرمول بدون مقدار ذخیره‌شده]';
        values[i]=value.slice(0,500);
      }
      rows.push([row.getAttribute('r')||String(rows.length+1),...values]);
    }
    while(rows.length && rows[0].length>2 && rows.every(row=>row.at(-1)===''))for(const row of rows)row.pop();
    return {type:'excel-preview',sheets:sheets.map(s=>s.title),sheet:sheet.title,storedRows:all.length,rows};
  }
  async function documentPreview(buffer) {
    const part=unzip(buffer), doc=await part('word/document.xml'), body=one(doc,'body');
    if(!body)invalid();
    const paragraphs=descendants(body,'p'), tables=descendants(body,'tbl').length;
    const excerpt=paragraphs.slice(0,120).map(p=>descendants(p,'t').map(t=>t.textContent).join('')).filter(Boolean).join('\n').slice(0,18000);
    return {type:'word-preview',paragraphCount:paragraphs.length,tableCount:tables,excerpt};
  }
  globalThis.bananOffice={workbook,documentPreview};
})();
