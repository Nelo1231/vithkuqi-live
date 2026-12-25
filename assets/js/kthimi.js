/* Kthim i kufizuar: dritare → koleksion → Kreu. Pa bllokuar daljen e shfletuesit të zakonshëm. */
(()=>{
 'use strict';
 const KEY='vkBackV2', PENDING='vkBackPendingV2', ROOT_TAP='vkRootTapV2';
 const A=window.VKAdresa, clean=!!A?.clean;
 const base=new URL('.',document.baseURI), root=clean?base:new URL('index.html',base);
 const kinds={daily:'lajme',post:'lajme',news:'lajme',media:'lajme',music:'',articles:'artikuj',books:'artikuj',materials:'materiale',figures:'figurat'};
 const pages=new Set(['muzeu','fjalori','diaspora','lajme','foto','video','artikuj','kishat','materiale','alfabeti','figurat','forumi','investime','promovim','koha']);
 const roomHashes=new Set(['muzeu','fjalori','diaspora']);
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const appBack=()=>standalone()||matchMedia('(pointer: coarse) and (hover: none)').matches;
 const readTap=()=>{try{return Number(sessionStorage.getItem(ROOT_TAP)||0)}catch{return 0}};
 const saveTap=(v)=>{try{v?sessionStorage.setItem(ROOT_TAP,String(v)):sessionStorage.removeItem(ROOT_TAP)}catch{}};
 // Me adresa të pastra: /figurat/emri është brenda /figurat, dhe /figurat është brenda kreut.
 function cleanRoute(u){
   const old=/^\/(?:(index|harta|fiset)(?:\.html)?)?$/.exec(u.pathname);
   if(old&&(u.search||u.pathname.endsWith('.html')))u=new URL(A.href((old[1]||'index')+'.html'+u.search+u.hash),base);
   const r=A.parse(u.pathname);if(!r||r.redirect)return null;
   if(r.kind){
     const page=A.PARENT[r.kind],parents=page?[root.href,new URL('/'+A.PAGES[page],base).href]:[root.href];
     return {key:'detail:'+r.kind+':'+r.slug,level:parents.length,parents,url:u.href};
   }
   if(r.file!=='index')return {key:r.file,level:1,parents:[root.href],url:u.href};
   const name=r.page||(roomHashes.has(u.hash.slice(1))?u.hash.slice(1):'');
   return name?{key:'collection:'+name,level:1,parents:[root.href],url:u.href}:{key:'kreu',level:0,parents:[],url:u.href};
 }
 function route(url){
   const u=new URL(url,location.href);
   if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;
   if(clean)return cleanRoute(u);
   const relative=u.pathname.slice(base.pathname.length).replace(/\/$/,'');
   if(!/^(?:index(?:\.html)?|harta(?:\.html)?|fiset(?:\.html)?)?$/.test(relative))return null;
   const p=u.searchParams, kind=p.get('lloji'), collection=p.get('faqja');
   const page=relative.replace(/\.html$/,'');
   const parent=(name)=>{const x=new URL(root);if(name)x.searchParams.set('faqja',name);return x.href};
   if(page==='harta'||page==='fiset')return {key:page,level:1,parents:[root.href],url:u.href};
   if(p.get('id')&&kind&&Object.hasOwn(kinds,kind)){const name=pages.has(collection)?collection:kinds[kind],parents=name?[root.href,parent(name)]:[root.href];return {key:'detail:'+kind+':'+p.get('id'),level:parents.length,parents,url:u.href};}
   const name=pages.has(collection)?collection:roomHashes.has(u.hash.slice(1))?u.hash.slice(1):'';
   return name?{key:'collection:'+name,level:1,parents:[root.href],url:u.href}:{key:'kreu',level:0,parents:[],url:u.href};
 }
 const here=route(location.href);if(!here)return;
 const doc=Math.random().toString(36).slice(2);
 const read=()=>history.state?.[KEY];
 const state=(fields)=>({...history.state,[KEY]:fields});
 const write=(method,fields,url=location.href)=>history[method](state(fields),'',url);
 const pendingGet=()=>{try{const v=JSON.parse(sessionStorage.getItem(PENDING)||'null');sessionStorage.removeItem(PENDING);return v;}catch{return null;}};
 const pendingSet=(v)=>{try{sessionStorage.setItem(PENDING,JSON.stringify(v));}catch{}};
 let old=read(),pending=pendingGet();
 const inherited=old?.kind==='base'&&(old.key===here.key||old.shown===here.key);
 const arrival=pending?.key===here.key&&Date.now()-pending.at<30000;
 let chain=!!(inherited&&old.chain||arrival&&pending.chain);
 let guard=!!(inherited&&old.guard);
 // Lidhja e drejtpërdrejtë fut vetëm prindërit e saj logjikë. Back i radhës kalon te shfletuesi normal.
 if(!inherited&&!arrival&&here.level){
   try{
     for(let n=0;n<here.parents.length;n++)write(n?'pushState':'replaceState',{kind:'parent',url:here.parents[n],level:n},here.parents[n]);
     write('pushState',{kind:'base',doc,key:here.key,level:here.level,chain:true,depth:0},here.url);chain=true;
   }catch{}
 }
 if(here.level)saveTap(0);
 if(!here.level&&appBack()&&!guard){
   try{write('replaceState',{kind:'guard',url:here.url});write('pushState',{kind:'base',doc,key:here.key,level:0,chain:true,depth:0,guard:true});guard=true;}catch{}
 }
 const marker=(depth=0,shown)=>({kind:'base',doc,key:here.key,level:here.level,chain,guard,depth,...(shown?{shown}:{})});
 try{write('replaceState',marker());}catch{}
 // Një zë i hapur mbi faqe (figurë, postim, poster) merr adresën dhe titullin e vet sa kohë që është i hapur.
 let homeURL=here.url;const homeTitle=document.title;
 // Një faqe që ndryshon vetë adresën (p.sh. ngjarja te /koha) e ruan atë edhe pasi mbyllet një dritare sipër saj.
 addEventListener('vk-adresa',e=>{const next=new URL(e.detail,base);if(next.origin===base.origin&&next.pathname===new URL(homeURL).pathname)homeURL=next.href;});
 const face=(items)=>{for(let n=items.length-1;n>=0;n--){const d=items[n].el.dataset;if(d.adresa)return {url:new URL(d.adresa,base).href,title:d.titull};}return null;};
 function showAddress(items){
   const all=routeOverlay?.isConnected?[{el:routeOverlay},...items]:items,now=face(all),s=read();
   const url=now?.url||(routeOverlay||here.key.startsWith('detail:')?location.href:homeURL);
   if(s?.doc===doc&&location.href!==url)try{write('replaceState',marker(Number(s.depth)||0,route(url)?.key),url);}catch{}
   document.title=now?.title&&!(window.VKAdresa?.clean&&url===here.url)?now.title+' · Vithkuqi___':homeTitle;
 }
 let stack=[],moving=false,scheduled=false,restoreScroll=null,routeOverlay=null,routeLeaving=false,last2D='sat';
 const click=(selector,root=document)=>{const x=root.querySelector(selector);if(x){x.click();return true;}return false;};
 const visible=(e)=>e&&e.isConnected&&!e.hidden&&e.getAttribute('aria-hidden')!=='true'&&e.getClientRects().length>0;
 const active=(selector,close,out)=>{for(const e of document.querySelectorAll(selector))if(visible(e))out.push({el:e,close:()=>close(e)});};
 function layers(){
   const out=[];
   active('#weatherDetails:not([hidden])',e=>click('#weatherButton'),out);
   active('#menu.open',e=>click('#burger'),out);
   active('#search.open',e=>click('[data-close-search]',e),out);
   active('#admin.open',e=>click('[data-act="site"],[data-x]',e),out);
   active('#viewer.open',e=>click('#viewerClose',e),out);
   active('#modal.open',e=>click('.modal__close',e),out);
   active('#bookViewer.open',e=>click('#rbookClose',e),out);
   active('#bookViewer.open #rbookZoom:not([hidden])',e=>click('#rbookZoomClose',e),out);
   active('#cinema.open',e=>click('#cinemaClose',e),out);
   active('#cinema.open #cinemaDrawer:not([hidden])',e=>click('#cinemaDrawerClose',e),out);
   active('#mountains:not([hidden])',e=>click('#layers [data-layer="'+last2D+'"]'),out);
   active('#sidebar.open',e=>click('#listToggle'),out);
   active('#timeDock:not([hidden])',e=>click('#closeTime',e),out);
   active('#stage.touring #tripPlayer:not([hidden])',e=>click('#tripStop',e),out);
   active('.leaflet-popup',e=>click('.leaflet-popup-close-button',e),out);
   active('#vkTour',e=>click('[data-do="close"]',e),out);
   active('#vkTour .tour-shade:not([hidden])',e=>click(e.querySelector('.tour-record:not([hidden])')?'[data-do="dismiss"]':'[data-do="return"]',e),out);
   active('.vk-galeri.vk-hapur',e=>click('.pswp__button--close',e),out);
   active('dialog[open]',e=>{if(typeof e.requestClose==='function')e.requestClose();else e.close();},out);
   return out;
 }
 function ordered(now){
   // URL-ja e një artikulli të shpërndarë përfaqëson tashmë vetë artikullin.
   if(here.key.startsWith('detail:')&&!routeOverlay){
     routeOverlay=now.find(x=>x.el.matches('#modal,#bookViewer,#cinema,#viewer'))?.el||null;
   }
   if(routeOverlay)now=now.filter(x=>x.el!==routeOverlay);
   const oldEls=new Set(now.map(x=>x.el)),keep=stack.filter(x=>oldEls.has(x.el)),seen=new Set(keep.map(x=>x.el));
   return keep.concat(now.filter(x=>!seen.has(x.el)));
 }
 function sync(){
   scheduled=false;if(moving||routeLeaving)return;
   const live=layers();
   if(routeOverlay&&!live.some(x=>x.el===routeOverlay)&&!stack.length){
     routeLeaving=true;
     if(chain)history.back();
     else location.replace(here.parents.at(-1)||root.href);
     return;
   }
   const now=ordered(live),s=read(),depth=s?.doc===doc?Number(s.depth)||0:0;
   stack=now;
   try{
     if(now.length>depth){
       if(!depth)restoreScroll={x:scrollX,y:scrollY};
       for(let n=depth+1;n<=now.length;n++){const at=face(now.slice(0,n))?.url||location.href;write('pushState',marker(n,route(at)?.key),at);}
     }else if(now.length<depth){moving=true;history.go(now.length-depth);}
     else if(s?.doc!==doc)write('replaceState',marker(depth));
     if(!moving)showAddress(now);
   }catch{moving=false;}
 }
 const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(sync);}};
 const observer=new MutationObserver(schedule);
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','aria-hidden','data-adresa']});
 addEventListener('popstate',e=>{
   const target=e.state?.[KEY];
   if(target?.kind==='parent'){
     pendingSet({key:route(target.url)?.key,chain:target.level>0,at:Date.now()});
     location.replace(target.url);return;
   }
   if(target?.kind==='guard'&&appBack()){
     moving=false;
     const now=Date.now(),last=readTap();
     if(last&&now-last<=3200){saveTap(0);guard=false;routeLeaving=true;history.back();return;}
     saveTap(now);
     try{write('pushState',marker());history.scrollRestoration='manual';}catch{}
     scrollTo({top:0,behavior:'instant'});location.reload();return;
   }
   // Pas një rifreskimi hyrjet e vjetra i përkasin një faqeje tjetër: lexoje atë nga adresa e saj.
   if(target?.kind==='base'&&target.doc!==doc&&target.key!==here.key){
     routeLeaving=true;pendingSet({key:route(location.href)?.key,chain:!!target.chain,at:Date.now()});location.reload();return;
   }
   if(target?.doc!==doc){moving=false;stack=[];schedule();return;}
   const depth=Number(target.depth)||0;
   const current=ordered(layers());
   moving=true;
   for(let n=current.length-1;n>=depth;n--)try{current[n].close();}catch{}
   stack=ordered(layers());
   moving=false;
   showAddress(stack);
   if(!depth&&restoreScroll){const {x,y}=restoreScroll;restoreScroll=null;requestAnimationFrame(()=>scrollTo({left:x,top:y,behavior:'instant'}));}
   // Mos rikrijo një dritare që është mbyllur: butoni Forward mbetet një hyrje pa dritare.
   if(stack.length<depth)try{write('replaceState',marker(stack.length));}catch{}
 });
 function nav(target,replace){
   pendingSet({key:target.key,chain:true,at:Date.now()});
   if(replace)location.replace(target.url);else location.assign(target.url);
 }
 function go(target){
   const s=read(),depth=s?.doc===doc?Number(s.depth)||0:0;
   // Në një kalim linku mos e ruaj menynë/dritaren si pjesë të historikut.
   if(depth){
     moving=true;
     for(const entry of [...ordered(layers())].reverse())try{entry.close();}catch{}
     // Nëse kemi dritare, hyrja aktuale kthehet në nivelin e faqes, pa prishur URL-në.
     pendingSet({key:target.key,chain:true,at:Date.now()});
     const after=()=>{removeEventListener('popstate',after);navFromBase(target);};
     addEventListener('popstate',after,{once:true});history.go(-depth);return;
   }
   navFromBase(target);
 }
 function navFromBase(target){
   if(target.key===here.key){
     const u=new URL(target.url),before=location.href;
     if(u.hash){try{write('replaceState',marker(),u.href);const id=decodeURIComponent(u.hash.slice(1));document.getElementById(id)?.scrollIntoView({block:'start'});if(id==='kreu')scrollTo({top:0,behavior:'smooth'});if(before!==u.href)dispatchEvent(new HashChangeEvent('hashchange',{oldURL:before,newURL:u.href}));}catch{location.replace(target.url)}return;}
     location.replace(target.url);return;
   }
   const ancestry=here.parents.map(x=>route(x)?.key),anc=ancestry.indexOf(target.key);
   if(anc>=0&&chain){history.go(-(here.level-anc));return;}
   const descendant=target.parents.some(x=>route(x)?.key===here.key);
   nav(target,!descendant&&here.level>0);
 }
 document.addEventListener('click',e=>{
   const layer=e.target.closest?.('#layers [data-layer]')?.dataset.layer;if(layer==='terrain'||layer==='sat')last2D=layer;
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const a=e.target.closest?.('a[href]');if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self'||a.getAttribute('aria-disabled')==='true')return;
   // Me <base>, lidhja "#seksion" duhet lexuar nga faqja e hapur, jo nga rrënja.
   const raw=a.getAttribute('href'),local=clean&&raw[0]==='#'&&location.pathname!==base.pathname;
   const target=route(local?homeURL.replace(/#.*$/,'')+raw:a.href);if(!target)return;
   if(local&&/^#admin(?:-|$)/.test(raw)){e.preventDefault();location.hash=raw;return;}
   if(e.defaultPrevented){
     // Lenis mund ta ketë nisur scroll-in e menusë tashmë: mos e anuloni me pozicionin e mëparshëm.
     if(target.key===here.key&&new URL(target.url).hash)restoreScroll=null;
     return;
   }
   if(target.key===here.key){const u=new URL(target.url);if(!u.hash||/^#admin(?:-|$)/.test(u.hash))return;}
   e.preventDefault();go(target);
 });
 // Hash-inë e faqes e mbajmë si scroll, jo si zinxhir të gjatë klikimesh.
 addEventListener('hashchange',()=>{const r=route(location.href);if(r?.key===here.key&&!moving&&read()?.doc!==doc)try{write('replaceState',marker(stack.length));}catch{}});
 addEventListener('pageshow',()=>{if(!here.level&&readTap()&&Date.now()-readTap()<=10000)scrollTo({top:0,behavior:'instant'});schedule();});schedule();
})();
