/* Prerja e kopertinave të kartave. Fotot origjinale dhe galeritë nuk ndryshohen. */
(()=>{
'use strict';
const specs=[
  ['news','image','article[data-news]','.media-fill img',c=>c.dataset.news],
  ['articles','cover','article[data-article]','.media-fill img',c=>c.dataset.article],
  ['churches','cover','article[data-church]','.media-fill img',c=>c.dataset.church],
  ['figures','portrait','article[data-figure]','.fig__img img',c=>c.dataset.figure],
  ['books','cover','div[data-book]','.book__cover img',c=>c.dataset.book],
  ['daily','image','.sot-card','img.sot-photo',c=>c.querySelector('[data-daily]')?.dataset.daily],
  ['materials','cover','article[data-mat]','.mat__paper img',c=>c.dataset.mat],
  ['music','cover','#muzika article:has([data-track])','.muz-art img',c=>c.querySelector('[data-track]')?.dataset.track],
  ['investments','image','article[data-investment]','.media-fill img',c=>c.dataset.investment],
  ['promos','image','article[data-promo]','.media-fill img',c=>c.dataset.promo],
  ['post','thumb','article.vk-kronike-card[data-vkig]','img.vk-kronike-media',c=>c.dataset.vkig]
];
const keyPattern=/^(news\/image|articles\/cover|churches\/cover|figures\/portrait|books\/cover|daily\/image|materials\/cover|music\/cover|investments\/image|promos\/image|post\/thumb)\/[\w.-]{1,160}$/;
const validKey=k=>keyPattern.test(k), visible=r=>r&&!r.private&&!r.draft&&r.visibility!=='Fshehur'&&r.visibility!=='Së shpejti'&&(!r.publishAt||Date.parse(r.publishAt)<=Date.now());
const inRange=(n,f,min,max)=>typeof n==='number'&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):f;
const safe=v=>({x:inRange(v?.x,50,0,100),y:inRange(v?.y,50,0,100),z:inRange(v?.z,100,100,200)});
const origin=src=>window.VKFoto?.origin?.(src)??src; // kopja e vogël dhe origjinali janë e njëjta foto
const sameSource=(a,b)=>{a=origin(a);b=origin(b);if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;try{return new URL(a,location.href).href===new URL(b,location.href).href}catch{return false}};
const position=(db,key)=>db?.settings?.photoPositions?.[key];
let publicPosts=null,loadingPosts=false;
function row(db,key,posts=publicPosts){
 if(!validKey(key))return null;const [col,field,id]=key.split('/');
 const section={news:'lajme',post:'lajme',articles:'artikuj',books:'artikuj',churches:'kishat',figures:'figurat',daily:'sot',materials:'materiale',music:'muzika',investments:'investime',promos:'promovime'}[col];
 if(section&&db?.settings?.['section_'+section]&&db.settings['section_'+section]!=='Publikuar')return null;
 if(col==='post'){
   if(!Array.isArray(posts)||db?.ig?.del?.includes(id))return null;
   const ov=db?.ig?.ov?.[id];if(ov&&!visible(ov))return null;
   const raw=posts.find(r=>String(r.id)===id&&r.imja===true&&!r.prit&&visible(r));
   const thumb=raw?.mini||raw?.foto||raw?.m?.[0]?.s;
   if(!thumb||typeof thumb!=='string')return null;
   return {item:{id,thumb,sources:[raw.mini,raw.foto,raw.m?.[0]?.s].filter(x=>typeof x==='string'&&x)},field:'thumb'};
 }
 const item=db?.[col]?.find(r=>String(r.id)===id&&visible(r));if(!item||typeof item[field]!=='string'||!item[field])return null;return {item,field};
}
function loadPosts(){
 if(publicPosts||loadingPosts||!document.querySelector('article.vk-kronike-card[data-vkig]'))return;
 loadingPosts=true;
 fetch('data/postime.json',{cache:'no-store',credentials:'omit'}).then(r=>{if(!r.ok)throw Error('Postimet nuk u lexuan.');return r.json()}).then(rows=>{if(Array.isArray(rows))publicPosts=rows;schedule()}).catch(()=>{}).finally(()=>{loadingPosts=false;});
}
function matchesSource(im,r){const src=im.getAttribute('src');return sameSource(src,r.item[r.field])||(r.field==='thumb'&&r.item.sources?.some(v=>sameSource(src,v)));}
function livePost(key,im){
 if(!key.startsWith('post/'))return true;
 const id=key.split('/')[2],p=window.vkChroniclesAPI?.live?.().find(x=>String(x.id)===id&&x.mine===true&&visible(x)&&!x.scheduled&&!x.prit&&(!x.visibility||x.visibility==='Publikuar'));
 return !!(p&&[p.thumb,p.full].some(x=>sameSource(im.getAttribute('src'),x)));
}
function publicData(){let d=window.VK_DATA;try{if(window.VKEditorial?.rawData)d=JSON.parse(window.VKEditorial.rawData)}catch{}return d;}
let active=()=>false,save=()=>{},pending=false,used=false;
const managed=new WeakMap();
const style=document.createElement('style');style.textContent=
 '.vk-photo-host{position:relative!important;overflow:hidden!important}'+
 '.vk-photo-wrap{position:relative;overflow:hidden;min-width:0;width:100%;line-height:0}'+
 '.vkig-gal>.vk-photo-wrap{flex:0 0 100%;scroll-snap-align:center}'+
 '#sot .sot-card .vk-photo-wrap+.sot-format{position:absolute;top:0;left:0;z-index:2}'+
 '#sot .sot-grid[data-count="1"] .vk-photo-wrap{min-height:230px;max-height:370px}'+
 '.vk-photo-controls{position:absolute;z-index:12;right:5px;top:5px;display:grid;grid-template:repeat(3,27px)/repeat(3,27px);gap:2px;padding:4px;border-radius:10px;background:rgba(11,34,56,.90);border:1px solid #bddfff88;box-shadow:0 3px 12px #0005}'+
 'body:not(.is-admin) .vk-photo-controls,.vk-photo-controls[hidden]{display:none!important}'+
 '.vk-photo-controls button{padding:0;margin:0;min-width:0;min-height:0;width:27px;height:27px;border-radius:6px;border:1px solid #aacde088;background:#ffffff23;color:#f2f8ff;font:700 18px/1 system-ui;cursor:pointer;touch-action:manipulation}'+
 '.vk-photo-controls button:active{background:#badcff;color:#102b46}'+
 '.vk-photo-controls [data-move="up"]{grid-area:1/2}.vk-photo-controls [data-move="left"]{grid-area:2/1}.vk-photo-controls [data-move="reset"]{grid-area:2/2}.vk-photo-controls [data-move="right"]{grid-area:2/3}.vk-photo-controls [data-move="down"]{grid-area:3/2}.vk-photo-controls [data-move="minus"]{grid-area:3/1}.vk-photo-controls [data-move="plus"]{grid-area:3/3}';
document.head.append(style);
function apply(im,v){
 const old=managed.get(im)||{};
 if(!v){if(old.applied){im.style.removeProperty('object-position');im.style.removeProperty('transform');im.style.removeProperty('transform-origin');old.applied=false;managed.set(im,old);}return;}
 const p=safe(v);im.style.setProperty('object-position',p.x+'% '+p.y+'%','important');im.style.setProperty('transform','scale('+p.z/100+')','important');im.style.setProperty('transform-origin',p.x+'% '+p.y+'%','important');old.applied=true;managed.set(im,old);
}
function move(im,key,act){
 if(!active())return;const local=row(window.VK.DB,key),published=row(publicData(),key);if(!local||!published||!sameSource(local.item[local.field],published.item[published.field])||!matchesSource(im,local)||!livePost(key,im))return;
 const db=window.VK.DB,p=safe(position(db,key)),g=window.VKCoverPosition.geometry(im.clientWidth,im.clientHeight,im.naturalWidth,im.naturalHeight,p.z,p.x,p.y);
 if(!g)return;
 const settings=db.settings.photoPositions||(db.settings.photoPositions={});
 if(act==='reset'){delete settings[key];apply(im,null);}
 else{
   if((['up','down'].includes(act)&&g.overflowY<1)||(['left','right'].includes(act)&&g.overflowX<1))p.z=Math.min(200,p.z+10);
   if(act==='left')p.x=Math.min(100,p.x+5);if(act==='right')p.x=Math.max(0,p.x-5);
   if(act==='up')p.y=Math.min(100,p.y+5);if(act==='down')p.y=Math.max(0,p.y-5);
   if(act==='plus')p.z=Math.min(200,p.z+10);if(act==='minus')p.z=Math.max(100,p.z-10);
   settings[key]=p;apply(im,p);
 }
 db._v=Date.now();save();
}
function controls(host,im,key,enabled){
 let box=host.querySelector(':scope > .vk-photo-controls');
 if(!enabled){if(box)box.hidden=true;return;}
 if(!box){box=document.createElement('div');box.className='vk-photo-controls';box.setAttribute('role','group');box.setAttribute('aria-label','Pozicioni i fotografisë');box.innerHTML='<button type="button" data-move="up" aria-label="Lart">↑</button><button type="button" data-move="left" aria-label="Majtas">←</button><button type="button" data-move="reset" aria-label="Rikthe automatik">⟳</button><button type="button" data-move="right" aria-label="Djathtas">→</button><button type="button" data-move="down" aria-label="Poshtë">↓</button><button type="button" data-move="minus" aria-label="Zvogëlo">−</button><button type="button" data-move="plus" aria-label="Zmadho">+</button>';box.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const act=e.target.closest('[data-move]')?.dataset.move;if(act)move(im,key,act)});host.append(box);}
 box.hidden=false;
}
function refresh(){
 pending=false;const db=window.VK?.DB;if(!db?.settings)return;
 const editing=active();
 // Pa pozicione të ruajtura dhe pa administrator nuk ka asgjë për të matur te kartat.
 if(!editing&&!used&&!Object.keys(db.settings.photoPositions||{}).length)return;
 used=true;const published=editing?publicData():null;if(editing||Object.keys(db.settings.photoPositions||{}).some(k=>k.startsWith('post/thumb/')))loadPosts();
 for(const [col,field,selector,photo,idOf] of specs)for(const card of document.querySelectorAll(selector)){
   const id=idOf(card),key=col+'/'+field+'/'+id,im=card.querySelector(photo),r=row(db,key);
   if(!im||!r||!matchesSource(im,r)||!livePost(key,im)){const old=card.querySelector('.vk-photo-controls');if(old)old.hidden=true;continue;}
   if(getComputedStyle(im).objectFit!=='cover')continue; // mos prek skanimet dhe ikonat e plota
   let host=im.parentElement;
   const v=position(db,key),publicRow=editing&&row(published,key),enabled=!!(publicRow&&sameSource(publicRow.item[publicRow.field],r.item[field]));
   if(((col==='daily'&&host===card)||(col==='post'&&(host===card||host.classList.contains('vkig-gal'))))&&(v||enabled)){const wrap=document.createElement('div');wrap.className='vk-photo-wrap';im.before(wrap);wrap.append(im);host=wrap;}
   if(!host||host===card)continue;
   const panelHost=col==='music'?card:host;
   if(v||enabled){host.classList.add('vk-photo-host');if(col==='music')card.classList.add('vk-photo-host');apply(im,v);controls(panelHost,im,key,enabled);}
   else{apply(im,null);controls(panelHost,im,key,false);}
 }
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
window.VKPhotoPosition={validKey,row,safe,position,configure(a,s){active=a;save=s;schedule()},refresh:schedule};
new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true});
new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('load',e=>{if(e.target.tagName==='IMG')schedule()},true);
addEventListener('vk-ready',schedule);addEventListener('resize',schedule,{passive:true});schedule();
})();