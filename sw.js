// 인터넷이 되면 새것을, 안 되면 담아 둔 것을 쓴다
const V='wm-68904428',L=["./", "app.webmanifest", "game.js", "net.js", "link.js", "world.js", "data.js", "bgm.js", "bot.js", "land.js", "img/atlas.js", "img/atlas.webp"];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(L.map(u=>new Request(u,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wm-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||e.request.url.includes('ver.json'))return;e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const q=r.clone();caches.open(V).then(c=>c.put(e.request,q))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
