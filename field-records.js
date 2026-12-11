/* Local-only field records. Restore by exact identity, never by checklist position. */
(() => {
  'use strict';
  function csvCell(value){
    let text=String(value??'');
    if(/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]/u.test(text)||/^[\t\r\n]/.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  }
  function restore(items,states,current){
    const stored=new Map(), counts=new Map();
    if(!Array.isArray(items))items=[];
    if(!Array.isArray(states))states=[];
    items.forEach((label,i)=>{if(typeof label==='string')stored.set(label,stored.has(label)?null:(typeof states[i]==='string'?states[i]:null));});
    current.forEach(label=>counts.set(label,(counts.get(label)||0)+1));
    return current.map(label=>counts.get(label)===1 ? (stored.get(label)??null) : null);
  }
  globalThis.bananFieldRecords={csvCell,restore};
})();
