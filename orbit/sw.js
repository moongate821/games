const version="orbit-cdb155c2d51f485c";
const files=["vocal.js", "orbit-plus.js", "orbit.webmanifest", "orbit-192.png", "orbit-512.png", "index.html", "style.css", "app.js", "music.js", "synthesis.js", "tarot-data.js", "tarot.js", "lenormand-data.js", "rune-data.js", "deck.js", "iching-data.js", "iching.js", "world.js", "guide.js", "star.js", "reference-data.js", "astronomy.browser.min.js", "lunar.js", "lunar-LICENSE", "iztro.min.js", "iztro-LICENSE", "art/plate-0.webp", "art/plate-1.webp", "art/plate-2.webp", "art/plate-3.webp", "art/sign-0.svg", "art/sign-1.svg", "art/sign-2.svg", "art/sign-3.svg", "art/tarot/00.webp", "art/tarot/01.webp", "art/tarot/02.webp", "art/tarot/03.webp", "art/tarot/04.webp", "art/tarot/05.webp", "art/tarot/06.webp", "art/tarot/07.webp", "art/tarot/08.webp", "art/tarot/09.webp", "art/tarot/10.webp", "art/tarot/11.webp", "art/tarot/12.webp", "art/tarot/13.webp", "art/tarot/14.webp", "art/tarot/15.webp", "art/tarot/16.webp", "art/tarot/17.webp", "art/tarot/18.webp", "art/tarot/19.webp", "art/tarot/20.webp", "art/tarot/21.webp", "art/tarot/22.webp", "art/tarot/23.webp", "art/tarot/24.webp", "art/tarot/25.webp", "art/tarot/26.webp", "art/tarot/27.webp", "art/tarot/28.webp", "art/tarot/29.webp", "art/tarot/30.webp", "art/tarot/31.webp", "art/tarot/32.webp", "art/tarot/33.webp", "art/tarot/34.webp", "art/tarot/35.webp", "art/tarot/36.webp", "art/tarot/37.webp", "art/tarot/38.webp", "art/tarot/39.webp", "art/tarot/40.webp", "art/tarot/41.webp", "art/tarot/42.webp", "art/tarot/43.webp", "art/tarot/44.webp", "art/tarot/45.webp", "art/tarot/46.webp", "art/tarot/47.webp", "art/tarot/48.webp", "art/tarot/49.webp", "art/tarot/50.webp", "art/tarot/51.webp", "art/tarot/52.webp", "art/tarot/53.webp", "art/tarot/54.webp", "art/tarot/55.webp", "art/tarot/56.webp", "art/tarot/57.webp", "art/tarot/58.webp", "art/tarot/59.webp", "art/tarot/60.webp", "art/tarot/61.webp", "art/tarot/62.webp", "art/tarot/63.webp", "art/tarot/64.webp", "art/tarot/65.webp", "art/tarot/66.webp", "art/tarot/67.webp", "art/tarot/68.webp", "art/tarot/69.webp", "art/tarot/70.webp", "art/tarot/71.webp", "art/tarot/72.webp", "art/tarot/73.webp", "art/tarot/74.webp", "art/tarot/75.webp", "art/tarot/76.webp", "art/tarot/77.webp", "art/tarot/78.webp", "art/lenormand/01.webp", "art/lenormand/02.webp", "art/lenormand/03.webp", "art/lenormand/04.webp", "art/lenormand/05.webp", "art/lenormand/06.webp", "art/lenormand/07.webp", "art/lenormand/08.webp", "art/lenormand/09.webp", "art/lenormand/10.webp", "art/lenormand/11.webp", "art/lenormand/12.webp", "art/lenormand/13.webp", "art/lenormand/14.webp", "art/lenormand/15.webp", "art/lenormand/16.webp", "art/lenormand/17.webp", "art/lenormand/18.webp", "art/lenormand/19.webp", "art/lenormand/20.webp", "art/lenormand/21.webp", "art/lenormand/22.webp", "art/lenormand/23.webp", "art/lenormand/24.webp", "art/lenormand/25.webp", "art/lenormand/26.webp", "art/lenormand/27.webp", "art/lenormand/28.webp", "art/lenormand/29.webp", "art/lenormand/30.webp", "art/lenormand/31.webp", "art/lenormand/32.webp", "art/lenormand/33.webp", "art/lenormand/34.webp", "art/lenormand/35.webp", "art/lenormand/36.webp", "art/lenormand/back.webp", "art/rune/stone.webp"];
const base=self.registration.scope;
const paths=new Set(files.map(name=>new URL(name,base).pathname));
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(files.map(name=>new Request(new URL(name,base),{cache:"reload"})));
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith("orbit-") && id!==version)await caches.delete(id);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET"||!url.href.startsWith(base))return;
 const home=url.pathname===new URL(base).pathname || url.pathname===new URL("index.html",base).pathname;
 if(!home&&!paths.has(url.pathname))return;
 event.respondWith((async()=>{
   const cache=await caches.open(version);
   if(home){
     // Keep the document and its scripts on one release, even during an update.
     return await cache.match(new URL("index.html",base)) || fetch(event.request);
   }
   return await cache.match(event.request,{ignoreSearch:true}) || fetch(event.request);
 })());
});
