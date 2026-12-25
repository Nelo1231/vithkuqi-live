// Vetëm dosja publike mund të krijojë kopjen e leximit pa internet.
'use strict';
importScripts('assets/js/adresat.js');
const base=new URL(self.registration.scope);
const prefix='vithkuq-'+base.pathname+'-shell-';
const cacheName=prefix+'k-dd1caf9132d5';
const pages=['index.html','harta.html','fiset.html'];
const PLACES=/^(?:harta$|(?:lagjet|kishat|manastiret|krojet|urat|toponimet|objektet|hidrocentralet|fshatrat|perrenjte|lumenjte|liqenet|rezervuaret)(?:\/|$))/;
const SECTIONS=/^(?:arkivi|foto|video|libra|artikuj|kishat-3d|dokumente|postime|alfabeti|figurat|muzeu|fjalori|diaspora|agoraja|investime|promovim|koha|lajme|muzika|sot)(?:\/|$)/;
const onDemand=[
  'assets/js/three.min.js','assets/js/galeria3d.js','assets/img/salla-muze.webp','assets/atlas/materiale-muze.js',
  'assets/atlas/reliev-12.webp','assets/atlas/reliev-14.webp'
];
const PLAIN=/^(?:|(?:index|harta|fiset)(?:\.html)?)$/;
const essential=[
  'manifest.webmanifest','assets/img/vithkuq.svg','assets/img/icon-192.png','assets/img/icon-512.png',
  'assets/img/ballina.webp','assets/foto/ballina-dimer-a8c0-1200.webp','assets/img/qielli-ballina-dimer.webp','assets/img/logo.webp','assets/img/osum.svg','assets/img/vithkuqi-alfabeti.jpg',
];
const pathFor=url=>{
  const u=new URL(url,base);
  if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;
  let file=u.pathname.slice(base.pathname.length)||'index.html';
  // Pa internet, /figurat/… dhe /lagjet/… hapen nga kopja e faqes që i shfaq.
  if(!/\.\w+$/.test(file))file=PLACES.test(file)?'harta.html':/^fiset(\/|$)/.test(file)?'fiset.html':SECTIONS.test(file)?'index.html':file;
  if(file.includes('..')||/admin|uploads|_burime|private|session/i.test(file))return null;
  // Mos përdor kopje të vjetra të përmbajtjes pasi administratori ndryshon qasjen.
  if(['assets/js/data.js','data/pamje-lokale.js'].includes(file))return null;
  if(pages.includes(file)||essential.includes(file)||onDemand.includes(file))return file;
  if(/^(?:assets\/(?:atlas|js|css|leaflet|vendor)|data(?:\/redaksia)?)\/[\w.-]+\.(?:js|css)$/.test(file))return file;
  return null;
};
const local=file=>new URL(file,base).href;
// Pa Worker-in, /figurat/emri kërkon skedarët te /figurat/. Forma e vjetër me ? hapet nga rrënja dhe gjen të njëjtin zë.
const plain=url=>{
  const u=new URL(url),A=self.VKAdresa,r=A.parse('/'+u.pathname.slice(base.pathname.length)),q=u.searchParams;
  if(!r||!(r.kind||r.page||r.cat||r.slug))return null;
  if(r.kind){if(A.PARENT[r.kind])q.set('faqja',A.PARENT[r.kind]);q.set('lloji',r.kind);q.set('id',r.slug);}
  else if(r.page)q.set('faqja',r.page);
  else if(r.cat)q.set(r.slug?'vendi':'kategoria',r.slug||r.cat);
  else q.set('lagjja',r.slug);
  return local(r.file+'.html?'+q)+u.hash;
};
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
  const files=new Map(essential.map(path=>[path,path])),docs=[];
  async function get(file,src=file){
    const res=await fetch(local(src),{credentials:'omit',cache:pages.includes(file)?'no-cache':'default',redirect:'error'});
    if(!await verified(file,res))throw Error('Skedari nuk është publik ose është i papërshtatshëm: '+file);
    return res;
  }
  for(const file of pages){
    const res=await get(file);
    docs.push([file,res]);
    const text=await res.clone().text();
    const later=[...text.matchAll(/data-skedare="([^"]*(?:dem-12|kerko\.js|shtigje\.js)[^"]*)"/g)].flatMap(m=>m[1].split(' '));
    for(const src of later){const name=pathFor(src);if(name)files.set(name,src)}
    for(const [,src] of text.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)=["']([^"']+)["']/gi)){
      const name=pathFor(src);
      if(name&&!pages.includes(name)&&!onDemand.includes(name))files.set(name,src);
    }
  }
  const cache=await caches.open(cacheName);
  for(const [file,res] of docs)await cache.put(local(file),res);
  const work=[...files];
  async function runner(){
    while(work.length){
      const [file,src]=work.pop();
      await cache.put(local(file),await get(file,src));
    }
  }
  await Promise.all(Array.from({length:4},runner));
}
// Aktivizo vetëm pasi të jetë gati e gjithë kopja e leximit.
self.addEventListener('install',e=>e.waitUntil(install().then(()=>self.skipWaiting())));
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
      // Një tur i ruajtur për ?v=4 nuk zëvendëson dot kodin e ?v=5.
      if(saved&&saved.url===req.url)return saved;
      const response=await fetch(req);
      if(await verified(name,response))await cache.put(local(name),response.clone()).catch(()=>{});
      return response;
    }
    // Merr kodin e fundit nga Pages edhe kur redaktohet vetëm një skedar në GitHub.
    if(req.mode==='navigate'||/\.(js|css|json)$/.test(name)){
      try{
        const refresh=req.mode==='navigate'||name.startsWith('data/redaksia/');
        const response=await fetch(req,{cache:refresh?'no-cache':'default'});
        // Faqja e një zëri ka titullin dhe adresën e vet: mos e ruaj në vend të kreut.
        if(response.ok&&saved&&(req.mode!=='navigate'||PLAIN.test(new URL(req.url).pathname.slice(base.pathname.length))))await cache.put(local(name),response.clone()).catch(()=>{});
        return response;
      }catch(error){
        if(!saved)throw error;
        const to=req.mode==='navigate'&&plain(req.url);
        if(to)return Response.redirect(to,302);
      }
    }
    if(!saved)return fetch(req);
    return saved;
  })());
});
