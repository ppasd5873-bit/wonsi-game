// 닫힌 주소: 담아 둔 옛 게임을 지운다
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wm-')).map(n=>caches.delete(n)))).then(()=>clients.claim())));
