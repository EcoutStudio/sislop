// Funciona sem internet. VERSION muda quando os arquivos mudam (test/afinador.test.js confere).
const VERSION='sistom-1face6e91a';
const FILES=['./','app.css','app.js','pitch.js','tunings.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(FILES.map(file=>new Request(file,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('sistom-')&&key!==VERSION).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==location.origin)return;
 event.respondWith(caches.open(VERSION).then(async cache=>await cache.match(event.request.mode==='navigate'?'./':event.request,{ignoreSearch:true})||fetch(event.request)));
});
