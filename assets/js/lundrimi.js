// Në pamjet pa scroll, gjestet e lëvizjes kanë të njëjtin rol.
(()=>{
 const map=document.getElementById('stage');
 const mapButtons='body>header,#layers,#navigation3D,#pitchBox,#stage .tools,#exploreTime,#listToggle,#toolsToggle,#enter';
 const media='.cinema__bar,.cinema__nav,.rbook__bar,.rbook__nav,.viewer__bar,.viewer__nav';
 function attach(root,selector,permanent){
   const controls=[...root.querySelectorAll(selector)];
   if(!controls.length)return;
   let timer=0,dragging=false;
   const held=()=>permanent?.()||controls.some(c=>c.matches(':focus-visible,:has(:focus-visible),:has(select:focus)'));
   const set=hidden=>controls.forEach(c=>{
     c.classList.add('vk-float');c.classList.toggle('vk-faded',hidden)
   });
   const wake=()=>{
     clearTimeout(timer);set(false);
     if(dragging)return;
     timer=setTimeout(()=>{if(!held()&&root.isConnected)set(true)},2100)
   };
   root.addEventListener('pointerdown',()=>{dragging=true;wake()},{passive:true,capture:true});
   for(const ev of ['pointercancel','pointerup'])root.addEventListener(ev,()=>{dragging=false;wake()},{passive:true,capture:true});
   root.addEventListener('pointermove',e=>{if(!dragging&&e.pointerType==='mouse')wake()},{passive:true});
   for(const ev of ['scroll','wheel','keydown','focusin','focusout'])root.addEventListener(ev,wake,{capture:true,passive:true});
   set(false)
 }
 if(map){
   if(!new URLSearchParams(location.search).has('panel')){
     attach(document.body,mapButtons,()=>!!document.querySelector('body.quietMap,#sidebar.open,#timeDock:not([hidden]),#routePanel:not([hidden]),#stage.touring'));
   }
   return
 }
 // Dritarja: fokusi hyn kur hapet, Tab nuk del pas saj dhe në mbyllje kthehet te butoni që e hapi.
 const modal=document.getElementById('modal'),sheet=modal?.querySelector('.modal__sheet');
 if(sheet){
   let from=null,open=false;
   sheet.tabIndex=-1;
   new MutationObserver(()=>{
     const now=modal.classList.contains('open'),at=document.activeElement,inside=modal.contains(at);
     if(now===open)return;
     open=now;
     if(now){from=inside||at===document.body?null:at;if(!inside)sheet.focus({preventScroll:true})}
     else{if(from?.isConnected&&(inside||at===document.body))from.focus({preventScroll:true});from=null}
   }).observe(modal,{attributes:true,attributeFilter:['class']});
   addEventListener('keydown',e=>{
     const at=document.activeElement,inside=modal.contains(at);
     // Një pamje tjetër sipër dritares (foto, libër, ndarje) e mban vetë fokusin.
     if(e.key!=='Tab'||!open||!inside&&at.closest('.open,dialog,[role=dialog]'))return;
     const list=[...sheet.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select,textarea,video[controls],audio[controls],iframe,summary,[tabindex]:not([tabindex="-1"])')].filter(el=>el.checkVisibility({visibilityProperty:true}));
     const first=list[0]||sheet,last=list.at(-1)||sheet;
     if(e.shiftKey?at===first||at===sheet||!inside:at===last||!inside){e.preventDefault();(e.shiftKey?last:first).focus()}
   });
 }
 for(const root of document.querySelectorAll('#cinema,#bookViewer,#viewer')){
   attach(root,media,()=>!!root.querySelector('.cinema__drawer:not([hidden]),.rbook__zoom:not([hidden])'));
   new MutationObserver(()=>{if(root.classList.contains('open'))root.querySelectorAll('.vk-faded').forEach(c=>c.classList.remove('vk-faded'))}).observe(root,{attributes:true,attributeFilter:['class']})
 }
 function connectTour(node){
   if(node?.id==='vkTour')attach(node,'.tour-top,.tour-foot',()=>node.inert||!node.querySelector('.tour-load')?.hidden);
 }
 connectTour(document.getElementById('vkTour'));
 new MutationObserver(changes=>{
   for(const change of changes)for(const node of change.addedNodes)connectTour(node);
 }).observe(document.body,{childList:true});
})();
