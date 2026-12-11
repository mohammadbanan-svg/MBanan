import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const makeFetch=async u=>{let m=new URL(u,'https://local.test'); let d=await readFile(new URL('.'+m.pathname,new URL('./site/',import.meta.url)));return new Response(d,{headers:{'Content-Type':m.pathname.endsWith('.wasm')?'application/wasm':'application/octet-stream'}})};
globalThis.fetch=makeFetch;
globalThis.document={currentScript:null,querySelector:q=>({getAttribute:()=> 'fa'})};
globalThis.window={location:{href:'https://local.test/',origin:'https://local.test'}};
globalThis.location=window.location;
const p=await import('./site/pagefind/pagefind.js');
await p.options({basePath:'https://local.test/pagefind/'});
const fixtures=[0,0,0,0,0,1,1,1,2,2,2,2,2];let i=0;
for (const q of ['ویرایش','ويرايش','استاندارد ۲۸۰۰','استاندارد 2800','استاندارد ٢٨٠٠','مدل‌سازی','مدل سازی','مدلسازی','نکات','نكات','بتن‌آرمه','بتن آرمه','بتنآرمه']){
 const n=process.env.NORMALIZE?q.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)):q; const r=await p.search(n);let h=await Promise.all(r.results.map(v=>v.data())); if(process.env.NORMALIZE)assert(h.some(x=>x.url.endsWith('/fixture-'+fixtures[i]+'.html')),q+': expected fixture missing'); i++; console.log(q,h.length,h.filter(x=>x.url.includes('fixture')).map(x=>x.url).join(' '));
}
