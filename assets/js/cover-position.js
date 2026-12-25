/* Pozicioni i kopertinës: i njëjti model gjeometrik për fotografinë, qiellin dhe parapamjen. */
(()=>{
 'use strict';
 const FALLBACK='assets/img/ballina-dimer.webp';
 const MODES=['Automatike','Qendër','Majtas','Djathtas','Lart','Poshtë','Personalizuar'];
 const PRESETS={'Qendër':[50,50],Majtas:[0,50],Djathtas:[100,50],Lart:[50,0],'Poshtë':[50,100]};
 const number=(v,f,min,max)=>{const n=(typeof v==='number'||(typeof v==='string'&&v.trim()))?Number(v):NaN;return Number.isFinite(n)?Math.max(min,Math.min(max,n)):f};
 const round=n=>Math.round(n*2)/2;
 const customImage=url=>!String(url||'').split(/[?#]/)[0].endsWith(FALLBACK);
 function normalize(item={}){
   const focus=MODES.includes(item.focus)?item.focus:'Automatike';
   return {focus,focusX:number(item.focusX,50,0,100),focusY:number(item.focusY,50,0,100),focusZoom:number(item.focusZoom,100,100,200)};
 }
 function resolve(item={},mobile=false,custom=false){
   const a=normalize(item);
   if(a.focus==='Personalizuar')return {x:a.focusX,y:a.focusY,zoom:a.focusZoom,automatic:false};
   const p=PRESETS[a.focus];
   if(p)return {x:p[0],y:p[1],zoom:100,automatic:false};
   return {x:custom?50:mobile?55:50,y:custom?50:mobile?28:9,zoom:100,automatic:true};
 }
 function geometry(w,h,nw,nh,zoom=100,x=50,y=50){
   if(!(w>0&&h>0&&nw>0&&nh>0))return null;
   const ratio=Math.max(w/nw,h/nh)*number(zoom,100,100,200)/100,W=nw*ratio,H=nh*ratio;
   const overflowX=Math.max(0,W-w),overflowY=Math.max(0,H-h);
   return {ratio,W,H,overflowX,overflowY,ox:-overflowX*number(x,50,0,100)/100,oy:-overflowY*number(y,50,0,100)/100};
 }
 function drag(start,dx,dy,b){
   if(!b)return {...start};
   return {x:b.overflowX>0.5?round(number(start.x-dx*100/b.overflowX,start.x,0,100)):start.x,
           y:b.overflowY>0.5?round(number(start.y-dy*100/b.overflowY,start.y,0,100)):start.y,zoom:start.zoom};
 }
 function serialize(item){
   const a=normalize(item);
   return a.focus==='Personalizuar'?{focus:a.focus,focusX:round(a.focusX),focusY:round(a.focusY),focusZoom:round(a.focusZoom)}:{focus:a.focus==='Automatike'?'':a.focus};
 }
 function mount(form,box,base,onChange){
   const focus=form.elements.focus,iconFit=form.elements.iconFit;
   const stage=document.createElement('div');stage.className='adm-cover-stage';stage.tabIndex=0;stage.setAttribute('role','group');stage.setAttribute('aria-label','Tërhiq fotografinë ose përdor shigjetat për të rregulluar pozicionin');
   const photo=box.querySelector('img');photo.before(stage);stage.append(photo);
   const controls=document.createElement('section');controls.className='adm-cover-adjust';
   controls.innerHTML='<div class="adm-cover-toolbar"><strong>Prerja dhe pozicioni</strong><div class="adm-cover-views" role="group" aria-label="Përmasat e parapamjes"><button type="button" data-cover-view="phone" aria-pressed="false">Telefon</button><button type="button" data-cover-view="desktop" aria-pressed="false">Kompjuter</button></div></div><p class="fine">Tërhiq fotografinë me gisht ose maus. Zmadhoje pak nëse një drejtim nuk ka hapësirë për lëvizje.</p><div class="adm-cover-ranges"><label>Majtas / djathtas <output data-cover-value="x"></output><input type="range" data-cover-axis="x" min="0" max="100" step=".5" aria-label="Pozicioni horizontal"></label><label>Lart / poshtë <output data-cover-value="y"></output><input type="range" data-cover-axis="y" min="0" max="100" step=".5" aria-label="Pozicioni vertikal"></label><label>Zmadhimi <output data-cover-value="zoom"></output><input type="range" data-cover-axis="zoom" min="100" max="200" step="1" aria-label="Zmadhimi i fotos"></label></div><div class="adm-cover-buttons"><button type="button" class="btn btn--primary btn--sm" data-cover-fix>Fikso pozicionin</button><button type="button" class="btn btn--ghost btn--sm" data-cover-reset>Rikthe automatik</button></div><p class="fine" data-cover-status aria-live="polite"></p><p class="fine">Ruaj për të mbajtur pozicionin në pajisjen tënde; Ruaj &amp; Publiko për të njëjtën pamje te vizitorët.</p>';
   box.after(controls);
   let state=normalize(base),mobile=matchMedia('(max-width:650px)').matches,pointer=null;
   const query=s=>controls.querySelector(s),ranges=[...controls.querySelectorAll('[data-cover-axis]')],views=[...controls.querySelectorAll('[data-cover-view]')];
   const getPhoto=()=>stage.querySelector('img');
   const asView=()=>resolve(state,mobile,customImage(getPhoto()?.getAttribute('src')));
   const applyDraft=()=>{form._coverPosition=serialize(state)};
   function refresh(){
     const im=getPhoto(),p=asView(),full=iconFit.checked;
     stage.dataset.view=mobile?'phone':'desktop';stage.dataset.full=String(full);
     stage.dataset.empty=String(!im?.getAttribute('src'));
     focus.disabled=full;focus.value=state.focus;
     for(const b of views){b.setAttribute('aria-pressed',String((b.dataset.coverView==='phone')===mobile));}
     for(const el of ranges){const axis=el.dataset.coverAxis;el.disabled=full;el.value=p[axis];query('[data-cover-value="'+axis+'"]').value=String(round(p[axis]))+'%';}
     query('[data-cover-fix]').disabled=full;query('[data-cover-reset]').disabled=full;
     const status=query('[data-cover-status]');status.textContent=full?'Ikona e plotë ruan formatin; prerja nuk zbatohet.':state.focus==='Personalizuar'?'Pozicioni i fiksuar në parapamje: X '+p.x+'%, Y '+p.y+'%, Zmadhim '+p.zoom+'%.':state.focus==='Automatike'?'Prerja automatike sipas pajisjes.':'Pozicion i zgjedhur: '+state.focus+'.';
     if(im){
       im.draggable=false;
       const b=geometry(stage.clientWidth,stage.clientHeight,im.naturalWidth,im.naturalHeight,p.zoom,p.x,p.y);
       if(full){Object.assign(im.style,{width:'100%',height:'100%',left:'0',top:'0',objectFit:'contain'});}
       else if(b){Object.assign(im.style,{width:b.W+'px',height:b.H+'px',left:b.ox+'px',top:b.oy+'px',objectFit:'fill'});}
       else {Object.assign(im.style,{width:'100%',height:'100%',left:'0',top:'0',objectFit:'cover'});}
     }
     applyDraft();
   }
   function manual(p){state={focus:'Personalizuar',focusX:round(p.x),focusY:round(p.y),focusZoom:round(p.zoom)};refresh();onChange();}
   focus.addEventListener('change',()=>{
     const old=asView();
     state=focus.value==='Personalizuar'?{focus:'Personalizuar',focusX:old.x,focusY:old.y,focusZoom:old.zoom}:normalize({focus:focus.value});
     refresh();onChange();
   });
   iconFit.addEventListener('change',()=>{refresh();onChange()});
   for(const b of views)b.addEventListener('click',()=>{mobile=b.dataset.coverView==='phone';refresh();});
   for(const el of ranges)el.addEventListener('input',()=>{const p=asView();p[el.dataset.coverAxis]=Number(el.value);manual(p);});
   query('[data-cover-fix]').addEventListener('click',()=>manual(asView()));
   query('[data-cover-reset]').addEventListener('click',()=>{state=normalize({});refresh();onChange();});
   stage.addEventListener('pointerdown',e=>{
     const im=getPhoto();if(iconFit.checked||!im?.naturalWidth||e.isPrimary===false||e.button!==0)return;
     const p=asView(),b=geometry(stage.clientWidth,stage.clientHeight,im.naturalWidth,im.naturalHeight,p.zoom,p.x,p.y);
     if(!b)return;
     pointer={id:e.pointerId,x:e.clientX,y:e.clientY,p,b,started:false};
     stage.setPointerCapture(e.pointerId);e.preventDefault();
   });
   stage.addEventListener('pointermove',e=>{
     if(pointer?.id!==e.pointerId)return;
     const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
     if(!pointer.started&&Math.abs(dx)+Math.abs(dy)<4)return;
     pointer.started=true;stage.dataset.drag='true';manual(drag(pointer.p,dx,dy,pointer.b));
   });
   const stop=e=>{if(pointer?.id!==e.pointerId)return;pointer=null;delete stage.dataset.drag;if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);};
   stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);stage.addEventListener('lostpointercapture',stop);
   stage.addEventListener('keydown',e=>{
     const step=e.shiftKey?10:2,delta={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.key];
     if(!delta||iconFit.checked)return;
     e.preventDefault();const p=asView();p.x=number(p.x+delta[0],p.x,0,100);p.y=number(p.y+delta[1],p.y,0,100);manual(p);
   });
   stage.addEventListener('load',refresh,true);
   const observer=new ResizeObserver(()=>{if(!form.isConnected){observer.disconnect();return;}refresh();});
   observer.observe(stage);refresh();
   return {refresh};
 }
 window.VKCoverPosition={FALLBACK,normalize,resolve,geometry,drag,serialize,mount};
})();
