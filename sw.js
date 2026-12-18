// Vetëm dosja publike mund të krijojë kopjen e leximit pa internet.
'use strict';
const base=new URL(self.registration.scope);
const prefix='vithkuq-'+base.pathname+'-shell-';
const cacheName=prefix+'01a4b5d9c0969a08ec';
const pages=['index.html','harta.html','fiset.html'];
const onDemand=[
  'assets/js/three.min.js','assets/js/galeria3d.js','assets/img/salla-muze.webp','assets/atlas/materiale-muze.js',
  'assets/atlas/reliev-12.webp','assets/atlas/reliev-14.webp'
];
const essential=[
  'manifest.webmanifest','assets/img/vithkuq.svg','assets/img/icon-192.png','assets/img/icon-512.png',
  'assets/img/ballina.webp','assets/img/logo.webp','assets/img/osum.svg','assets/img/vithkuqi-alfabeti.jpg',
  'data/postime.json','data/materiale.json','data/evetari.json',
  'media/foto/DLdlKyvo762_slide_1.webp',
  ...[1,3,4].map(n=>'media/foto/C-ktRGLsge9_slide_'+n+'.webp'),
  ...['C_kLTjxsdn8','DCBWN0TueSj','DOAd95yCAvl'].map(id=>'assets/atlas/kuader-'+id+'.webp')
];
const pathFor=url=>{
  const u=new URL(url,base);
  if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;
  const file=u.pathname.slice(base.pathname.length)||'index.html';
  if(file.includes('..')||/admin|uploads|_burime|private|session/i.test(file))return null;
  if(pages.includes(file)||essential.includes(file)||onDemand.includes(file))return file;
  if(/^(?:assets\/(?:atlas|js|css|leaflet)|data(?:\/redaksia)?)\/[\w.-]+\.(?:js|css)$/.test(file))return file;
  return null;
};
const local=file=>new URL(file,base).href;
const verified=async(file,resp)=>{
  if(!resp.ok||resp.status!==200||resp.redirected||resp.type==='opaque'||/no-store|private/i.test(resp.headers.get('cache-control')||''))return false;
  const content=await resp.clone().arrayBuffer();
  if(!content.byteLength||content.byteLength>(file==='assets/atlas/materiale-muze.js'?2400000:1600000))return false;
  if(pages.includes(file)||/\.(js|json)$/.test(file)){
    const text=new TextDecoder().decode(content);
    if(/["'](?:admin|recovery)Hash["']\s*:/.test(text))return false;
    if(pages.includes(file))return /<meta\s+name=["']vk-public["']\s+content=["']yes["']\s*\/?\s*>/i.test(text);
    if(/^\s*</.test(text))return false;
  }
  return true;
};
async function install(){
  const files=new Set(essential),docs=[];
  async function get(file){
    const res=await fetch(local(file),{credentials:'omit',cache:'reload',redirect:'error'});
    if(!await verified(file,res))throw Error('Skedari nuk është publik ose është i papërshtatshëm: '+file);
    return res;
  }
  for(const file of pages){
    const res=await get(file);
    docs.push([file,res]);
    const text=await res.clone().text();
    for(const [,src] of text.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)=["']([^"']+)["']/gi)){
      const name=pathFor(src);
      if(name&&!pages.includes(name)&&!onDemand.includes(name))files.add(name);
    }
  }
  const cache=await caches.open(cacheName);
  for(const [file,res] of docs)await cache.put(local(file),res);
  const work=[...files];
  async function runner(){
    while(work.length){
      const file=work.pop();
      await cache.put(local(file),await get(file));
    }
  }
  await Promise.all(Array.from({length:4},runner));
}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||req.headers.has('range')||req.headers.has('authorization'))return;
  const name=pathFor(req.url);
  if(!name)return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const saved=await cache.match(local(name));
    if(onDemand.includes(name)){
      if(saved)return saved;
      const response=await fetch(req);
      if(await verified(name,response))await cache.put(local(name),response.clone()).catch(()=>{});
      return response;
    }
    // Merr kodin e fundit nga Pages edhe kur redaktohet vetëm një skedar në GitHub.
    if(req.mode==='navigate'||/\.(js|css|json)$/.test(name)){
      try{
        const response=await fetch(req,{cache:'no-cache'});
        if(response.ok&&saved)await cache.put(local(name),response.clone()).catch(()=>{});
        return response;
      }catch(error){if(!saved)throw error;}
    }
    if(!saved)return fetch(req);
    return saved;
  })());
});
