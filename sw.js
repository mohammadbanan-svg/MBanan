const CACHE='banan-ai-v18-55';
const SHELL=['index.html','site-version.json','site-version.js','registration.html','academy.html','academy-data.json','events-data.json','home-catalog.js','home-member.js','files.html','desktop.js','search.html','site-search.js','assets/site-search.css','course.html','course.js','assets/course.css','member-learning.js','assets/member-learning.css','guide.html','assets/guide.css','assets/guide-sample.csv','toolbox.html','assets/toolbox.css','assets/toolbox.js','units.html','units.js','assets/units.css','paths.html','assets/paths.css','assets/home-start.css','assets/academy-posters.css','assets/academy-posters.js',
  'desktop.css','assets/home-motion.css','assets/home-motion.js','assets/brand/mbanan-telegram.webp','assets/brand/site-icon-192.png','assets/brand/site-icon-512.png','media/mbanan-solat-poster.webp','media/mbanan-stair-poster.webp','media/mbanan-software-poster.webp','media/mbanan-github-poster.webp','assets/vazir.css','assets/fonts/Vazir-Regular.woff','assets/fonts/Vazir-Bold.woff','office-reader.js','file-visuals.js','file-center.js','assets/file-center.css','field-records.js','quantity.html','motion-catalog.json','manifest.webmanifest',
  'icon.svg','seismic.html','beam.html','field.html','library.html','assets/iran-profile-cities.json','steel-connections.html','engineering-data.json','resource-catalog.json','resource-catalog.js','assets/library-catalog.css','offline.html','privacy.html'];
const scope=new URL(self.registration.scope);
const canonical=name=>new URL(name,scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(SHELL.map(name=>new Request(canonical(name),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('banan-ai-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  const page=u.pathname.slice(scope.pathname.length)||'index.html';
  // Never serve stale live-registration pages or intercept any API request.
  if(page==='live.html'&&req.mode==='navigate'){
    event.respondWith(fetch(req,{cache:'no-cache'}).catch(async()=>await (await caches.open(CACHE)).match(canonical('offline.html'))||Response.error()));
    return;
  }
  if(!SHELL.includes(page))return;
  event.respondWith((async()=>{
    const c=await caches.open(CACHE),key=canonical(page);
    try {
      // Revalidate pages and app code while online; retain the local shell on network failure.
      const refresh=req.mode==='navigate'||/\.(?:html|css|js|json|webmanifest)$/.test(page);
      const res=await (refresh?fetch(req,{cache:'no-cache'}):fetch(req));
      if(res.ok&&res.type==='basic'){try{await c.put(key,res.clone());}catch{}}
      return res;
    } catch {
      return await c.match(key)||Response.error();
    }
  })());
});
