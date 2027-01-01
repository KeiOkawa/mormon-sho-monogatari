// 一度 ダウンロードした ゲームを、次からは 端末の中の データで 動かす。
// 同じ github.io の ほかの アプリは、Cache Storage を まとめて 消す ことが あるので、IndexedDB に しまう。
const LIST='648e29cfb309cc2a';
const scope=new URL(registration.scope),TYPE={html:'text/html;charset=utf-8',json:'application/json',webp:'image/webp',png:'image/png',mp3:'audio/mpeg'};
let opening=null,lst=null;
const db=()=>opening||=new Promise((y,n)=>{const r=indexedDB.open('mormon-sho',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{r.result.onclose=r.result.onversionchange=()=>{r.result.close();opening=null};y(r.result)};r.onerror=()=>{opening=null;n(r.error)}});
const act=async(mode,f)=>{const d=await db();return new Promise((y,n)=>{const t=d.transaction('f',mode),q=f(t.objectStore('f'));t.oncomplete=()=>y(q&&q.result);t.onerror=t.onabort=()=>n(t.error)})};
const get=k=>act('readonly',s=>s.get(k)),put=(k,v)=>act('readwrite',s=>s.put(v,k)),keys=()=>act('readonly',s=>s.getAllKeys());
const hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
// とどいた 中身を たしかめてから しまう
async function load(p,h){const r=await fetch(new URL(p+'?h='+h,scope),{cache:'no-store'});if(!r.ok)throw Error(p+' '+r.status);const b=await r.arrayBuffer();if(await hex(b)!=h)throw Error(p+' ちがう 中身');await put(p+'@'+h,b);return b}
const list=async()=>lst||=await get('list');
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const b=await load('files.json',LIST),n=JSON.parse(new TextDecoder().decode(b)),have=new Set(await keys()),full=await get('full');
  // 全部 ダウンロードした 人は、新しい 版でも 変わった ものだけを そろえてから 切りかえる
  const todo=Object.entries(n.f).filter(([p,[h]])=>(full||p=='index.html')&&!have.has(p+'@'+h));
  await Promise.all(Array.from({length:6},async()=>{for(let j;j=todo.shift();)await load(j[0],j[1][0])}));
  await put('next',n);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const n=await get('next');if(n){await put('list',n);lst=n}
  const ok=new Set(Object.entries(lst.f).map(([p,[h]])=>p+'@'+h)),old=(await keys()).filter(k=>k.includes('@')&&!ok.has(k));
  await act('readwrite',s=>{for(const k of old)s.delete(k)});await self.clients.claim()})()));
// 音声は 「何バイト目から」と きかれる ことが ある
function answer(q,b,type){const m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range')||''),H={'Content-Type':type,'Accept-Ranges':'bytes'},n=b.byteLength;
  if(!m||!m[1]&&!m[2])return new Response(b,{headers:{...H,'Content-Length':n}});
  const a=m[1]?+m[1]:Math.max(0,n-m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  if(a>z)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(a,z+1),{status:206,headers:{...H,'Content-Length':z-a+1,'Content-Range':`bytes ${a}-${z}/${n}`}})}
async function font(q){const k='font:'+q.url,c=await get(k).catch(()=>null);if(c)return new Response(c.b,{headers:{'Content-Type':c.t,'Access-Control-Allow-Origin':'*'}});
  const r=await fetch(q.url,{mode:'cors',credentials:'omit'});if(!r.ok)return r;const t=r.headers.get('content-type')||'',b=await r.arrayBuffer();await put(k,{b,t}).catch(()=>{});return new Response(b,{headers:{'Content-Type':t,'Access-Control-Allow-Origin':'*'}})}
async function mine(q,p){let L;try{L=await list()}catch(e){}
  if(p=='files.json'&&L)return new Response(JSON.stringify(L),{headers:{'Content-Type':TYPE.json}});
  const f=L&&Object.hasOwn(L.f,p)&&L.f[p];if(!f)return fetch(q);
  let b=await get(p+'@'+f[0]).catch(()=>null);if(!b)try{b=await load(p,f[0])}catch(e){return fetch(q)}
  return answer(q,b,TYPE[p.split('.').pop()]||'application/octet-stream')}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!='GET')return;
  if(u.hostname=='fonts.googleapis.com'||u.hostname=='fonts.gstatic.com')return e.respondWith(font(q));
  if(u.origin!=scope.origin||!u.pathname.startsWith(scope.pathname))return;
  const p=decodeURIComponent(u.pathname.slice(scope.pathname.length))||'index.html';if(p!='sw.js')e.respondWith(mine(q,p))});
