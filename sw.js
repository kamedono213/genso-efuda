// ページ・js・css は必ずネットの新しい物を先に見る(古い版が残って白い画面になるのを防ぐ)。ネットが無い時だけ控えを使う。
// VRの試作(vr/)は、控えに入れない(本体のページの控えと入れかわるのを防ぐ)
// 絵と効果音は控えをすぐ出し、裏で新しい物に入れかえる。BGMは大きいのとiPhoneの部分読みのため、さわらない
const C='genso-efuda-1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.add(new Request('./',{cache:'reload'}))).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('genso-efuda-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const html=r=>(r.headers.get('content-type')||'').includes('text/html');
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/bgm/')||u.pathname.includes('/tv/')||u.pathname.includes('/vr/')||q.headers.has('range'))return;
 const page=q.mode==='navigate',code=/\.(js|css|webmanifest)$/.test(u.pathname),key=page?'./':code?u.pathname:u.pathname+u.search;/* 絵は ?v= が変わったら、別の物としてすぐ新しい方を出す */
 const net=async()=>{const r=await fetch(page?u.href:q.url,{cache:page||code?'no-store':'no-cache'});if(r.ok&&r.status===200&&page===html(r)){const c=await caches.open(C);await c.put(key,r.clone())}return r};
 if(page||code)e.respondWith(net().catch(async()=>await caches.match(key)||Response.error()));
 else e.respondWith(caches.match(key).then(h=>{const n=net();if(h){e.waitUntil(n.catch(()=>{}));return h}return n.catch(async()=>await caches.match(u.pathname,{ignoreSearch:true})||Response.error())}))});
self.addEventListener('message',e=>{if(Array.isArray(e.data))e.waitUntil(caches.open(C).then(c=>Promise.all(e.data.map(async p=>{if(!await c.match(p)){const r=await fetch(p,{cache:'no-cache'});if(r.ok&&!html(r))await c.put(p,r)}}))).catch(()=>{}))});
