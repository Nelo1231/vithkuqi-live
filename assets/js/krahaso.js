// Lidhjet ruhen si ID e postimit dhe numri i fotografisë. Mos kopjo skedarë në cilësime.
(()=>{
 'use strict';
 const V=window.VK,root=document.getElementById('krahaso');
 const labels=['Grekasi nga lëmi i Kolacit','Grekasi nga spitali','Saraqi dhe Dukasi nga Miçuçi','Saraqi nga Miçuçi'];
 const seed=labels.map((title,i)=>({title,a:'C-ktRGLsge9:'+i,b:'C-ks6IBsz_e:'+i,color:true,label:'ARKIVI I VANGJUSH MIOS · 1930'}));

 let active='',signature='';
 const pairs=()=>Array.isArray(V.DB.settings.photoPairs)?V.DB.settings.photoPairs.filter(r=>r?.color===true):seed;
 const pictures=()=>window.vkChroniclesAPI?.pictures?.()||new Map();
 const available=(pics,records=pairs())=>records.filter(r=>r?.title&&r.a!==r.b&&pics.has(r.a)&&pics.has(r.b));
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 // Fotot kërkohen vetëm kur korniza afrohet në ekran.
 const near=el=>new Promise(done=>{
   if(!('IntersectionObserver' in window))return done();
   const io=new IntersectionObserver(seen=>{if(seen.some(x=>x.isIntersecting)){io.disconnect();done()}},{rootMargin:'300px 0px'});
   io.observe(el);
 });
 // Dy fotot shfaqen bashkë, vetëm pasi të jenë gati për vizatim.
 const picture=src=>{const img=new Image();img.decoding='async';img.src=src;return img.decode().then(()=>img)};
 function mount(host,rows,pics,start=0){
   host.innerHTML=`<div class="cmp-stage cmp-wait">
     <img alt=""><img alt="">
     <div class="cmp-legend" aria-hidden="true"><span></span><span></span></div>
     <div class="cmp-handle" aria-hidden="true"><i>‹ ›</i></div>
     <input type="range" min="0" max="100" value="50" aria-label="Krahaso fotografitë">
   </div><div class="cmp-side"><small></small><h3></h3><p></p>
   <div class="cmp-controls"><button type="button" aria-label="Çifti i mëparshëm">←</button><output aria-live="polite"></output><button type="button" aria-label="Çifti tjetër">→</button></div></div>`;
   const $=sel=>host.querySelector(sel),tags=host.querySelectorAll('.cmp-legend span');
   const input=$('input'),stage=$('.cmp-stage'),names=['Bardhezi','Me ngjyra'];
   names.forEach((name,i)=>tags[i].textContent=name);
   let imgs=[...host.querySelectorAll('img')],index=start,ask=0;

   // Vija lëviz si në sustë: e ndjek gishtin nga afër dhe ulet butë kur prek diku ose kthehet në mes.
   let at=50,want=50,speed=0,pull=0,brake=0,frame=0,last=0;
   const paint=value=>{at=value;stage.style.setProperty('--split',value.toFixed(2)+'%')};
   function tick(now){
     for(let left=Math.min(.05,(now-last)/1000);left>0;left-=.004){
       const dt=Math.min(left,.004);
       speed+=((want-at)*pull-speed*brake)*dt;at+=speed*dt;
     }
     last=now;
     const done=Math.abs(want-at)<.04&&Math.abs(speed)<.6;
     if(done)speed=0;
     paint(done?want:Math.max(0,Math.min(100,at)));
     frame=done||!stage.isConnected?0:requestAnimationFrame(tick);
   }
   function move(value,soft){
     want=value;input.value=value;
     input.setAttribute('aria-valuetext',names[0]+' '+input.value+'%, '+names[1]+' '+(100-input.value)+'%');
     pull=soft?210:2600;brake=soft?23:102;
     if(calm.matches||value===at){cancelAnimationFrame(frame);frame=speed=0;paint(value)}
     else if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
   }
   input.oninput=()=>move(+input.value);

   // Tërheqja nis kudo mbi foto. Gishti lart e poshtë i mbetet faqes (touch-action), ndaj prekja pret drejtimin.
   let drag=null,tap=null;
   const spot=e=>{const box=stage.getBoundingClientRect();return Math.max(0,Math.min(100,(e.clientX-box.left)/box.width*100))};
   stage.onpointerdown=e=>{
     if(e.button||!e.isPrimary)return;
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
     if(e.pointerType!=='mouse')return;
     stage.setPointerCapture(e.pointerId);input.focus({preventScroll:true});move(spot(e));
   };
   stage.onmousedown=e=>{if(!e.button)e.preventDefault()};
   stage.onpointermove=e=>{
     if(drag?.id!==e.pointerId)return;
     const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
     if(!drag.moved&&(dx<4||e.pointerType!=='mouse'&&dx<=dy))return;
     drag.moved=true;move(spot(e));
   };
   stage.onpointercancel=()=>{drag=tap=null};
   stage.onpointerup=e=>{
     if(drag?.id!==e.pointerId)return;
     const moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10;drag=null;
     const twice=!moved&&tap&&e.timeStamp-tap.time<340&&Math.abs(e.clientX-tap.x)<24;
     tap=moved||twice?null:{time:e.timeStamp,x:e.clientX};
     if(!moved)move(twice?50:spot(e),true);
   };

   function write(r){
     if(host===root)active=r.a;
     imgs.forEach((img,i)=>img.alt=r.title+' · '+names[i]);
     $('h3').textContent=r.title;
     $('small').textContent=r.label||'VITHKUQI · BARDHEZI / ME NGJYRA';
     $('p').textContent='Tërhiq vijën për të krahasuar dy pamjet.';
     stage.classList.toggle('cmp-fit',!r.color);
   }
   async function show(n){
     const first=!stage.dataset.pair,mine=++ask;
     index=(n+rows.length)%rows.length;
     const r=rows[index],photos=[r.a,r.b].map(key=>pics.get(key).src),size=window.VKFoto?.size(photos[0]);
     $('output').textContent=(index+1)+' / '+rows.length;
     $('.cmp-controls').hidden=rows.length===1;
     // Korniza merr raportin e fotove. Dallimet e vogla mes çifteve nuk e lëvizin faqen.
     const ratio=size?size[0]/size[1]:1.35;
     if(first){
       write(r);move(50);
       stage.style.setProperty('--ratio',Math.abs(ratio/1.35-1)<.05?1.35:ratio.toFixed(3));
       const view=window.VKFoto?.blur(photos[1]);if(view)stage.style.backgroundImage='url('+view+')';
       await near(stage);
     }
     const slow=setTimeout(()=>stage.setAttribute('aria-busy','true'),180);
     try{
       const width=(stage.clientWidth||innerWidth)*Math.min(devicePixelRatio||1,2)*.9;
       const pair=await Promise.all(photos.map(src=>picture(window.VKFoto?.best(src,width)||src)));
       if(mine!==ask)return;
       imgs.forEach((img,i)=>img.replaceWith(pair[i]));imgs=pair;
       stage.style.setProperty('--ratio',Math.abs(ratio/1.35-1)<.05?1.35:ratio.toFixed(3));
       write(r);cancelAnimationFrame(frame);frame=speed=0;at=50;move(50);
       stage.dataset.pair=r.a;void stage.offsetWidth;stage.classList.remove('cmp-wait');stage.style.backgroundImage='';
     }catch{if(mine===ask)$('p').textContent='Fotoja nuk u ngarkua.'}
     finally{clearTimeout(slow);if(mine===ask)stage.removeAttribute('aria-busy')}
   }
   $('.cmp-controls button').onclick=()=>show(index-1);
   $('.cmp-controls button:last-child').onclick=()=>show(index+1);
   show(index);
 }
 function render(){
   if(!root||window.VKPages?.key)return;
   const state=V.sectionStatus('krahaso');
   if(state==='Së shpejti'){
     root.hidden=false;root.innerHTML='<h2 class="sec__title">Bardhezi dhe me ngjyra</h2><p>Së shpejti</p>';signature='';return;
   }
   const pics=pictures(),rows=V.sectionStatus('krahaso')==='Publikuar'?available(pics):[];
   const sig=JSON.stringify(rows.map(r=>[r,pics.get(r.a).src,pics.get(r.b).src]));
   root.hidden=!rows.length;
   if(sig===signature)return;
   signature=sig;
   if(!rows.length){root.replaceChildren();return}
   mount(root,rows,pics,Math.max(0,rows.findIndex(r=>r.a===active)));
 }
 function attach(el,links){
   if(V.sectionStatus('krahaso')!=='Publikuar')return;
   const keys=new Set(links.map(s=>s.post.id+':'+(s.originalIndex??s.index)));
   const rows=pairs().filter(r=>keys.has(r.a)&&keys.has(r.b));
   if(!rows.length)return;
   const pics=pictures(),valid=available(pics,rows);
   if(!valid.length)return;
   const host=document.createElement('details'),summary=document.createElement('summary');
   host.className='cmp-inset';
   summary.textContent='Krahaso pamjet · '+valid.length;
   const frame=document.createElement('div');frame.className='cmp';
   host.ontoggle=()=>{if(host.open&&!frame.children.length)mount(frame,valid,pics)};
   host.append(summary,frame);el.append(host);
 }
 window.VKCompare={pairs,pictures,mount,render,seed,available,attach};
 addEventListener('vk-archive',render);
 addEventListener('vk-content',render);
 render();
})();