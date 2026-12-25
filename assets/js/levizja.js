// Qendra e efektit ndiqet nga komanda që e hapi, edhe kur ekrani rrotullohet.
(()=>{
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const history=new WeakMap(),active=new WeakMap();
 let trigger,clicked,at=-1e4;
 addEventListener('click',e=>{
   const el=e.target.closest('button,a,[role=button],summary,article,.card,.book,[data-figure],.place-pin,.tour-invite');
   trigger=el;clicked=center(el);at=performance.now()
 },true);
 function center(source){
   if(!source?.isConnected)return;
   const r=source.getBoundingClientRect();
   if(!r.width||!r.height)return;
   return {x:r.left+r.width/2,y:r.top+r.height/2}
 }
 function origin(el,open,button){
   const old=history.get(el);
   const src=open?(button||(performance.now()-at<750?trigger:null)):old?.src;
   const point=open?(src&&src===trigger&&performance.now()-at<750&&clicked||center(src)):(center(src)||old?.point);
   const r=el.getBoundingClientRect();
   const x=point?point.x-r.left:r.width/2;
   const y=point?point.y-r.top:r.height/2;
   if(open)history.set(el,{src,point});
   el.style.setProperty('--vx',x+'px');el.style.setProperty('--vy',y+'px');
   if(!el.closest('#kreu')&&el.matches('#weatherDetails,#sidebar,#timeDock,dialog'))el.style.transformOrigin=x+'px '+y+'px';
   return {x,y,radius:Math.ceil(Math.hypot(Math.max(x,r.width-x),Math.max(y,r.height-y)))+2,point}
 }
 function transition(el,open,button,ms){
   const old=active.get(el);
   const previous=old?.effect.getComputedTiming().progress;
   const start=previous==null?(open?0:1):old.start+previous*(old.end-old.start);
   if(old){old.onfinish=null;old.cancel();active.delete(el)}
   el.classList.remove('vk-leaving');
   if(reduced.matches||!el.animate)return;
   if(!open)el.classList.add('vk-leaving');
   const {x,y,radius,point}=origin(el,open,button);
   const circle=k=>'circle('+Math.max(0,k*radius)+'px at '+x+'px '+y+'px)';
   const end=open?1:0;
   const motion=el.animate(point?[{clipPath:circle(start)},{clipPath:circle(end)}]:[{opacity:start},{opacity:end}],{
     duration:ms||Math.max(95,(open?460:290)*Math.abs(end-start)),
     easing:open?'cubic-bezier(.16,.68,.21,1)':'cubic-bezier(.48,0,.76,.52)'
   });
   motion.start=start;motion.end=end;active.set(el,motion);
   motion.onfinish=()=>{if(active.get(el)===motion){active.delete(el);el.classList.remove('vk-leaving')}};
 }
 function bind(id,buttonId){
   const el=document.getElementById(id);
   if(!el)return;
   let open=el.classList.contains('open');
   new MutationObserver(()=>{
     const now=el.classList.contains('open');
     if(open===now)return;
     open=now;
     const btn=buttonId&&document.getElementById(buttonId);
     transition(el,now,btn);
   }).observe(el,{attributes:true,attributeFilter:['class']})
 }
 bind('menu','burger');bind('search','searchBtn');
 for(const id of ['viewer','cinema','bookViewer','modal'])bind(id);
 // Dritaret vendore kanë koordinata relative ndaj panelit të tyre.
 for(const el of document.querySelectorAll('#weatherDetails,#sidebar,#timeDock,dialog')){
   const show=()=>el.matches('dialog[open],#sidebar.open,#timeDock:not([hidden]),#weatherDetails:not([hidden])');
   let open=show();
   new MutationObserver(()=>{
     const value=show();
     if(value===open)return;
     open=value;
     if(open)origin(el,true,document.getElementById(({weatherDetails:'weatherButton',sidebar:'listToggle',timeDock:'exploreTime'})[el.id]));
   }).observe(el,{attributes:true,attributeFilter:['class','hidden','open']})
 }
 // Kartat që ndërrohen nga filtrat futen në të njëjtin ritëm me kartat e para.
 const main=document.getElementById('kreu');
 if(main&&'IntersectionObserver' in window&&!reduced.matches){
   const selector='.destination,.room,.vk-kronike-card,.museum-card,.ref-card';
   const observed=new WeakSet();
   const io=new IntersectionObserver(entries=>{
     let index=0;
     for(const {target,isIntersecting} of entries){
       if(!isIntersecting)continue;
       io.unobserve(target);
       if(reduced.matches||!target.isConnected)continue;
       target.style.setProperty('--stagger',Math.min(120,index++*34)+'ms');
       target.classList.add('vk-appear')
     }
   },{rootMargin:'0px 0px 22px',threshold:0});
   function watch(node){
     if(node.nodeType!==1)return;
     const observe=el=>{if(!observed.has(el)&&!el.hasAttribute('data-reveal')){
       observed.add(el);io.observe(el)
     }};
     if(node.matches(selector))observe(node);
     node.querySelectorAll(selector).forEach(observe)
   }
   watch(main);
   new MutationObserver(records=>{
     for(const record of records){
       for(const el of record.removedNodes)if(el.nodeType===1&&!el.isConnected){
         if(el.matches(selector))io.unobserve(el);
         el.querySelectorAll(selector).forEach(n=>io.unobserve(n))
       }
       record.addedNodes.forEach(watch)
     }
   }).observe(main,{subtree:true,childList:true})
 }
 window.VKTransition=transition;
})();

// Paleta ruhet veçmas nga pamja e çelët, e errët ose automatike.
(()=>{
 'use strict';
 const root=document.documentElement,group=document.getElementById('paletteSeg');
 const names=new Map([['forest','Pyll'],['river','Blu & bardhë'],['iris','Vjollcë'],['rose','Trëndafil'],['amber','Qelibar'],['mint','Mente']]);
 const key='vk_palette';
 function apply(value){
   const choice=names.has(value)?value:(window.VK_DEFAULT_PALETTE||'river');
   if(choice==='forest')delete root.dataset.palette;
   else root.dataset.palette=choice;
   for(const b of group?.querySelectorAll('button[data-swatch]')||[]){
     b.setAttribute('aria-pressed',String(b.dataset.swatch===choice));
   }
 }
 if(group){
   const label=document.createElement('span');
   label.className='settings__lbl';label.textContent='Ngjyra e faqes';
   group.append(label);
   for(const [id,name] of names){
     const b=document.createElement('button');
     b.type='button';b.dataset.swatch=id;b.textContent=name;
     b.addEventListener('click',()=>{
       if(b.getAttribute('aria-pressed')==='true')return;
       const select=()=>{
         apply(id);
         try{localStorage.setItem(key,id)}catch{}
       };
       if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(select).ready.catch(()=>{});
       else select();
     });
     group.append(b);
   }
 }
 let saved;
 try{saved=localStorage.getItem(key)}catch{}
 apply(saved);
 addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(e.newValue)});
})();
