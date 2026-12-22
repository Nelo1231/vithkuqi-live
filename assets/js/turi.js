(() => {
 'use strict';
 if(window.VKPages?.key!=='muzeu')return;
 const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
 const arrow=icon('M5 12h14m-6-6 6 6-6 6');
 const entry=document.createElement('button');
 entry.type='button';
 entry.className='tour-invite';
 entry.setAttribute('aria-haspopup','dialog');
 entry.innerHTML='<span>Tur virtual</span><strong>Shëtit në sallat<br>e muzeut</strong><b>Hyr në muze · 3D '+arrow+'</b>';
 document.getElementById('museumRoom').before(entry);
 const {build}=window.VKFloorPlan;
 let wings=[];
 const count=n=>n===1?'1 eksponat':n+' eksponate';
 const occupied=r=>r.items.filter(Boolean).length;
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 const inventoryKey=s=>normalize(s).replace(/^nr\.?\s*inv\.?\s*/,'').replace(/[^\p{L}\p{N}]/gu,'');
 function metadata(item){
   if(item.empty)return '';
   const number=String(item.o?.inventoryNo??'').trim();
   return [number&&'Nr. inv. '+number,String(item.year??'').trim()].filter(Boolean).join(' · ');
 }
 const outlines={
   octagon:'M8 2h8l6 6v8l-6 6H8l-6-6V8Z',
   library:'M6 2h12v20H6Z',
   atrium:'M7 3h10q5 0 5 5v8q0 5-5 5H7q-5 0-5-5V8q0-5 5-5ZM12 7a5 5 0 1 0 .01 0Z',
   fan:'M2 4h20l-4.5 16h-11Z',
   panorama:'M6 6h12l4 4v8H2v-8Z',
   apse:'M8 2h8l6 6v14H2V8Z'
 };
 const badges=[
   'M7 21V8a5 5 0 0 1 10 0v13ZM7 8 2 6v13l5 2m10-13 5-2v13l-5 2M12 8v8m-2-5h4',
   'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9q2-.5 4 .5M15 9.5q2-1 4-.5',
   'M9 3 5 5q2 6-1 8v8h6l2-3 2 3h6v-8q-3-2-1-8l-4-2-3 7Zm3 7v8m-5-4 2 2m8-2-2 2',
   'M5 2h10l4 4v16H5ZM14 2v5h5M8 10h8m-8 4h8m-8 4h5',
   'M2 4h20v16H2ZM2 17l6-6 4 4 3-3 7 7M15 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'
 ];
 const tabs=document.createElement('nav');
 tabs.className='tour-tabs';
 tabs.setAttribute('aria-label','Ekspozitat në muze');
 function makeTab({title,style,id,description},i){
   const tab=document.createElement('a');
   tab.href='index.html?faqja=muzeu&tur=3d&dhoma='+encodeURIComponent(id);
   tab.setAttribute('aria-haspopup','dialog');
   tab.innerHTML=icon(badges[style])+'<span><small></small></span>'+arrow;
   tab.querySelector('span').append(title);
   if(description)tab.title=description;
   tab.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();
     launch(i,tab);
   };
   return tab;
 }
 entry.hidden=tabs.hidden=true;
 entry.after(tabs);
 const scripts=new Map();
 function load(src){
   if(!scripts.has(src))scripts.set(src,new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.async=false;
     script.onload=resolve;
     script.onerror=()=>{scripts.delete(src);script.remove();reject(new Error(src));};
     script.src=src;
     document.head.append(script);
   }));
   return scripts.get(src);
 }
 const ready=document.body.classList.contains('ready')?Promise.resolve():new Promise(done=>addEventListener('vk-ready',done,{once:true}));
 function plan(){
   const items=window.VKDiscover.items().map(item=>{
     if(item.col!=='post')return item;
     return {...item,img:/^media\/foto\/[\w.-]+\.(webp|jpe?g|png)$/i.test(item.o.full)?item.o.full:item.img,kind:window.VKRooms.isSacred(item.o.id)?'Ikona e afreske':'Fotografi',caption:item.o.caption||item.caption};
   });
   const defs=window.VKDiscover.available()?window.VKRooms.rooms(items):[];
   entry.hidden=tabs.hidden=!defs.length;
   if(JSON.stringify(defs)!==JSON.stringify(wings)){
     wings=defs;
     tabs.replaceChildren(...wings.map(makeTab));
   }
   if(!wings.length)return [];
   const rooms=build(items,wings);
   const counts=wings.map(()=>({parts:0,objects:0}));
   rooms.forEach(r=>{counts[r.wing].parts++;counts[r.wing].objects+=occupied(r);});
   counts.forEach(({parts,objects},i)=>{
     tabs.children[i].querySelector('small').textContent=objects?parts+(parts===1?' sallë':' salla')+' · '+count(objects):'Në përgatitje';
   });
   entry.querySelector('span').textContent='Tur virtual · '+rooms.length+(rooms.length===1?' sallë':' salla');
   return rooms;
 }
 addEventListener('vk-archive',()=>{if(!document.querySelector('#vkTour'))plan()});
 addEventListener('vk-content',()=>{
   document.querySelector('#vkTour [data-do=close]')?.click();
   plan();
 });
 function launch(wing=0,opener=entry,part=1){
   if(!window.VKDiscover.available()||!wings[wing]||document.getElementById('vkTour'))return;
   const shell=document.createElement('div');
   shell.id='vkTour';
   shell.setAttribute('role','dialog');
   shell.setAttribute('aria-label','Turi virtual i muzeut');
   shell.setAttribute('aria-modal','true');
   shell.setAttribute('data-lenis-prevent','');
   const btn=(id,title,svg)=>'<button type="button" class="turn" data-do="'+id+'" aria-label="'+title+'" title="'+title+'">'+svg+'</button>';
   const left=icon('M15 6l-6 6 6 6'),right=icon('M9 6l6 6-6 6');
   shell.innerHTML='<canvas tabindex="0" aria-label="Salla e muzeut"></canvas>'+
     '<div class="tour-light" aria-hidden="true"></div>'+
     '<div class="tour-top"><div class="tour-pane tour-room" hidden>'+btn('prevRoom','Salla e mëparshme',left)+
     '<button type="button" data-do="directory" aria-label="Zgjidh sallën ose kërko eksponat" aria-haspopup="dialog" title="Zgjidh sallën ose kërko eksponat">'+icon('M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z')+'<b aria-live="polite"></b></button>'+btn('nextRoom','Salla tjetër',right)+'</div>'+
     btn('close','Mbyll turin',icon('M6 6l12 12M6 18 18 6'))+'</div>'+
     '<div class="tour-foot" hidden><div class="tour-walk tour-pane">'+btn('forward','Ec përpara',icon('M5 15l7-7 7 7'))+btn('back','Ec prapa',icon('M5 9l7 7 7-7'))+'</div>'+
     '<div class="tour-pane tour-plate">'+btn('prev','Eksponati i mëparshëm',left)+'<button type="button" data-do="inspect"><span aria-live="polite"><small></small><strong></strong><small class="tour-meta"></small></span>'+icon('M6 18 18 6M7 6h11v11')+'</button>'+
     btn('info','Kartela e eksponatit',icon('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5m0-9v.4'))+btn('next','Eksponati tjetër',right)+'</div>'+
     '<div class="tour-tip">Tërhiq për të parë rreth e rrotull<span> · Ec me WASD ose me shigjetat</span></div></div>'+
     '<div class="tour-pane tour-load" role="status">Po hapet salla…</div>'+
     '<div class="tour-shade" hidden><div class="tour-pane tour-index" role="dialog" aria-modal="true" aria-label="Sallat e muzeut">'+
     '<div class="tour-caption">Sallat e muzeut'+btn('return','Kthehu në sallë',icon('M6 6l12 12M6 18 18 6'))+'</div>'+
     '<div class="tour-fields"><input type="search" aria-label="Kërko sallë, ekspozitë, eksponat ose numër inventari" placeholder="Titull ose nr. inventari…">'+
     '<select aria-label="Koleksioni"><option value="">Të gjitha koleksionet</option></select></div>'+
     '<div class="tour-results"></div></div>'+
     '<div class="tour-record" role="dialog" aria-modal="true" aria-label="Kartela e eksponatit" hidden>'+
     btn('dismiss','Mbyll kartelën',icon('M6 6l12 12M6 18 18 6'))+
     '<div class="record-body"></div><button type="button" data-do="detail"></button></div></div>';
   document.body.append(shell);
   window.VKTransition?.(shell,true,opener,420);
   document.documentElement.classList.add('tour-open');
   const get=q=>shell.querySelector(q),action=id=>get('[data-do='+id+']');
   const foot=get('.tour-foot'),hint=get('.tour-load'),canvas=get('canvas'),inspect=action('inspect');
   const controller=new AbortController(),signal=controller.signal;
   let gallery,current,rooms,roomIndex=0,failed=false,pending=0,slot,cover;
   const directory=get('.tour-shade'),results=get('.tour-results'),search=get('input'),filter=get('select');
   wings.forEach(({title},i)=>filter.add(new Option(title,String(i))));
   function list(){
     const term=normalize(search.value),code=inventoryKey(term);
     const matches=[];
     function row(r,i,label,detail,place){
       const button=document.createElement('button');
       button.type='button';
       button.innerHTML=icon(place==null?outlines[r.shape]:badges[r.style])+'<span><small></small><b></b></span>'+arrow;
       if(place==null)button.className='tour-outline';
       button.querySelector('small').textContent='Salla '+(i+1)+' · '+detail;
       button.querySelector('b').textContent=label;
       if(i===roomIndex&&(place==null||r.items[place]===current))button.setAttribute('aria-current','true');
       button.onclick=()=>{
         toggle(false);
         if(i!==roomIndex||place!=null)changeRoom(i-roomIndex,place);
       };
       return button;
     }
     rooms.forEach((r,i)=>{
       if(filter.value!==''&&Number(filter.value)!==r.wing)return;
       if(!term||normalize('Salla '+(i+1)+' '+r.title+' '+wings[r.wing].title).includes(term)){
         matches.push([r,i,r.title+(r.parts>1?' · '+r.part+' / '+r.parts:''),count(occupied(r))]);
       }
       if(term)r.items.forEach((item,j)=>{
         if(!item)return;
         const details=metadata(item);
         const text=normalize([item.title,item.kind,item.o?.exhibition,item.o?.place,details].join(' '));
         if(text.includes(term)||(code&&inventoryKey(String(item.o?.inventoryNo??'')).includes(code)))
           matches.push([r,i,item.title,[r.title,details].filter(Boolean).join(' · '),j]);
       });
     });
     results.replaceChildren();
     if(!matches.length)results.textContent='Nuk u gjet asnjë sallë ose eksponat.';
     let offset=0;
     function more(){
       const chunk=matches.slice(offset,offset+40).map(args=>row(...args));
       offset+=chunk.length;
       results.append(...chunk);
       if(offset<matches.length){
         const next=document.createElement('button');
         next.textContent='Shiko më shumë · '+offset+' / '+matches.length;
         next.onclick=()=>{next.remove();more();};
         results.append(next);
       }
       if(offset>40)chunk[0].focus({preventScroll:true});
     }
     more();
     results.scrollTop=0;
   }
   const record=get('.tour-record'),indexPane=get('.tour-index'),info=action('info');
   info.setAttribute('aria-haspopup','dialog');
   function toggle(on,details=false){
     const back=record.hidden?action('directory'):info;
     gallery?.move(0);
     indexPane.hidden=details;
     record.hidden=!details;
     directory.classList.toggle('show-record',details);
     directory.hidden=!on;
     canvas.inert=foot.inert=get('.tour-top').inert=on;
     if(on&&details){
       get('.record-body').innerHTML=window.VKDiscover.label(current,rooms[roomIndex].title);
       action('detail').textContent=current.col==='books'?'Shfleto librin':'Shiko nga afër';
       record.scrollTop=0;
       window.VKTransition?.(record,true,info,180);
     }else if(on){
       search.value=filter.value='';
       list();
       results.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
       window.VKTransition?.(get('.tour-index'),true,action('directory'),230);
     }
     const initial=details?action('dismiss'):matchMedia('(pointer:coarse)').matches?action('return'):search;
     (on?initial:back).focus({preventScroll:true});
   }
   function label(){
     if(!current||current.empty||cover||shell.inert||canvas.inert)return;
     toggle(true,true);
   }
   info.onclick=label;
   action('dismiss').onclick=()=>toggle(false);
   action('detail').onclick=()=>{toggle(false);open(current);};
   action('directory').onclick=()=>{if(!cover)toggle(true);};
   action('return').onclick=()=>toggle(false);
   directory.onclick=e=>{if(e.target===directory)toggle(false);};
   search.oninput=filter.onchange=list;
   search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('button')?.click();};
   const light=get('.tour-light');
   const reduced=matchMedia('(prefers-reduced-motion: reduce)');
   const animate=()=>!reduced.matches&&!!light.animate;
   function reveal(){
     if(!animate())return;
     light.animate([{opacity:1},{opacity:0}],{duration:300,easing:'cubic-bezier(.2,.65,.3,1)'});
   }
   function changeRoom(delta,place){
     if(signal.aborted||failed||!gallery)return;
     pending+=delta;
     slot=place;
     if(cover)return;
     if(!animate()){gallery.room(pending,slot);pending=0;return;}
     gallery.move(0);
     const opacity=getComputedStyle(light).opacity;
     light.getAnimations().forEach(a=>a.cancel());
     cover=light.animate([{opacity},{opacity:1}],{duration:125,easing:'ease-in'});
     cover.onfinish=()=>{
       cover=null;
       if(signal.aborted||failed)return;
       if(pending||slot!=null)gallery.room(pending,slot);
       pending=0;
       reveal();
     };
   }
   function close(){
     if(signal.aborted)return;
     controller.abort();
     viewChanges.disconnect();
     shell.inert=true;
     gallery?.move(0);
     if(!animate())return finish();
     window.VKTransition?.(shell,false,opener,180);
     const exit=shell.animate([{opacity:getComputedStyle(shell).opacity},{opacity:0}],{duration:180,easing:'ease-out'});
     exit.onfinish=exit.oncancel=finish;
   }
   function finish(){
     gallery?.dispose();
     shell.remove();
     document.documentElement.classList.remove('tour-open');
     opener.focus({preventScroll:true});
     if(new URLSearchParams(location.search).get('tur')==='3d'){
       const url=new URL(location.href);
       url.searchParams.delete('tur');
       url.searchParams.delete('salla');
       url.searchParams.delete('dhoma');
       url.searchParams.delete('pjesa');
       try{history.replaceState(history.state,'',url);}catch{/* file:// */}
     }
   }
   function select(item,index,total,room,roomsCount){
     if(failed||signal.aborted)return;
     current=item;
     hint.hidden=true;
     foot.hidden=false;
     roomIndex=room;
     const heading=get('.tour-room b'),r=rooms[room];
     const num=document.createElement('small');
     num.textContent='Salla '+(room+1)+' / '+roomsCount;
     const title=document.createElement('span');
     title.textContent=r.title;
     heading.replaceChildren(num,title);
     action('directory').setAttribute('aria-label',num.textContent+' · '+r.title+'. Zgjidh sallën ose kërko eksponat');
     get('.tour-room').hidden=false;
     if(params.get('tur')==='3d'){
       const url=new URL(location.href);
       url.searchParams.delete('salla');
       url.searchParams.set('dhoma',r.roomId);
       if(r.parts>1)url.searchParams.set('pjesa',r.part);
       else url.searchParams.delete('pjesa');
       if(location.href!==url.href)try{history.replaceState(history.state,'',url);}catch{/* file:// */}
     }
     action('prev').hidden=action('next').hidden=total<2;
     inspect.querySelector('small').textContent=item.empty?'Vend i lirë':(index+1)+' / '+total+'  ·  '+(item.col==='books'?'Shfleto librin':'Shiko nga afër');
     info.hidden=inspect.disabled=!!item.empty;
     const exhibitTitle=item.year&&item.title?.endsWith(' ('+item.year+')')?item.title.slice(0,-String(item.year).length-3):item.title;
     get('strong').textContent=exhibitTitle;
     const details=metadata(item);
     inspect.querySelector('.tour-meta').textContent=details;
     inspect.title=[exhibitTitle,details].filter(Boolean).join(' · ');
   }
   function error(){
     if(signal.aborted)return;
     if(!directory.hidden)toggle(false);
     failed=true;
     hint.hidden=false;
     foot.hidden=get('.tour-room').hidden=true;
     hint.textContent='Turi 3D nuk u hap. Kontrollo lidhjen dhe mbështetjen për WebGL në shfletues.';
     const fallback=document.createElement('button');
     fallback.textContent='Kthehu në muze';
     fallback.onclick=close;
     hint.append(fallback);
   }
   function open(item){
     if(!item||item.empty||shell.inert||cover||canvas.inert)return;
     gallery?.move(0);
     window.VKDiscover.show(item);
   }
   const readers=[...document.querySelectorAll('#modal,#viewer,#bookViewer,#cinema')];
   const viewChanges=new MutationObserver(()=>{
     const active=readers.find(v=>v.classList.contains('open'));
     if(!!active===shell.inert)return;
     shell.inert=!!active;
     (active?.querySelector('button')||inspect).focus({preventScroll:true});
   });
   readers.forEach(v=>viewChanges.observe(v,{attributes:true,attributeFilter:['class']}));
   action('close').onclick=close;
   action('prev').onclick=()=>gallery?.step(-1);
   action('next').onclick=()=>gallery?.step(1);
   action('prevRoom').onclick=()=>changeRoom(-1);
   action('nextRoom').onclick=()=>changeRoom(1);
   inspect.onclick=()=>open(current);
   for(const [id,direction] of [['forward',1],['back',-1]]){
     const button=action(id);
     button.onpointerdown=e=>{
       if(!e.isPrimary||e.button!==0)return;
       button.setPointerCapture(e.pointerId);
       gallery?.move(direction);
     };
     button.onlostpointercapture=()=>gallery?.move(0);
     button.oncontextmenu=e=>e.preventDefault();
     button.onkeydown=e=>{if([' ','Enter'].includes(e.key))gallery?.move(direction);};
     button.onkeyup=button.onblur=()=>gallery?.move(0);
   }
   addEventListener('blur',()=>gallery?.move(0),{signal});
   addEventListener('keydown',e=>{
     if(shell.inert)return;
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&gallery&&!failed){
       e.preventDefault();e.stopImmediatePropagation();
       if(directory.hidden||!record.hidden)toggle(true);
       search.focus();
     }else if(e.key==='Escape'){
       e.stopImmediatePropagation();
       if(directory.hidden)close();else toggle(false);
     }else if(e.key==='Tab'){
       const nodes=[...shell.querySelectorAll('button:not(:disabled),canvas,input,select')].filter(n=>n.offsetWidth&&!n.closest('[inert]'));
       const i=nodes.indexOf(document.activeElement);
       e.preventDefault();
       nodes[(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length]?.focus();
     }
   },{capture:true,signal});
   canvas.focus({preventScroll:true});
   Promise.all([ready,load('assets/js/three.min.js'),load('assets/atlas/materiale-muze.js').catch(()=>{}),load('assets/js/galeria3d.js?v=7')]).then(()=>{
     if(signal.aborted)return;
     rooms=plan();
     if(!rooms.length)return close();
     const start=rooms.findIndex(r=>r.wing===wing&&r.part===(part<=r.parts?part:1));
     gallery=window.VKGallery(canvas,{select,open,label,error,rooms,start:Math.max(0,start)});
     if(!failed)reveal();
   }).catch(error);
 }
 entry.onclick=()=>launch();
 const params=new URLSearchParams(location.search),room=Number(params.get('salla'))-1;
 const part=Number(params.get('pjesa'));
 ready.then(()=>{
   plan();
   const selected=params.has('dhoma')?wings.findIndex(w=>w.id===params.get('dhoma')):wings[room]?room:0;
   if(params.get('tur')==='3d')launch(selected,entry,Number.isSafeInteger(part)&&part>0?part:1);
 });
})();
