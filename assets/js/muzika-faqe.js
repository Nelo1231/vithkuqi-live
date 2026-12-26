/* Faqja e pavarur e muzikës: përdor vetëm koleksionin publik dhe luajtësin ekzistues. */
(() => {
 'use strict';
 const modal=document.getElementById('modal'), body=document.getElementById('modalBody');
 let previous=null;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rows=kind=>{
   const d=window.VK_DATA;
   if(kind!=='music'||!d||!Array.isArray(d.music)||['Fshehur','Së shpejti'].includes(d.settings?.section_muzika))return [];
   return d.music.filter(r=>r?.id&&!r.private&&!r.draft&&(!r.visibility||r.visibility==='Publikuar')&&(!r.publishAt||Date.parse(r.publishAt)<=Date.now()));
 };
 function close(){
   body.querySelectorAll('audio,video').forEach(m=>{m.pause();m.removeAttribute('src');m.load()});
   body.replaceChildren();modal.classList.remove('open');modal.setAttribute('aria-hidden','true');
   document.body.classList.remove('muz-modal-open');previous?.focus({preventScroll:true});
 }
 function closeWithBack(){ if(history.state?.muzikaModal)history.back();else close(); }
 window.VKPages={key:'muzika',route:'muzika'};
 window.VK={esc,visibleItems:rows,openModal(html){
   previous=document.activeElement;body.innerHTML=html;modal.classList.add('open');modal.setAttribute('aria-hidden','false');
   document.body.classList.add('muz-modal-open');if(!history.state?.muzikaModal)history.pushState({muzikaModal:true},'');
   modal.querySelector('.modal__close')?.focus({preventScroll:true});
 }};
 modal.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeWithBack));
 addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))closeWithBack()});
 addEventListener('popstate',()=>{if(!history.state?.muzikaModal)close()});
 addEventListener('pagehide',()=>{body.querySelectorAll('audio,video').forEach(m=>m.pause())});
 document.addEventListener('DOMContentLoaded',()=>{document.body.classList.add('ready');dispatchEvent(new Event('vk-ready'))},{once:true});
})();

/* Muzika — skedari i zërit ose i videos kërkohet vetëm pas zgjedhjes së këngës. */
(() => {
  'use strict';
  const root=document.getElementById('muzika');
  if(!root)return;
  const admin=()=>document.body.classList.contains('is-admin');
  const esc=s=>window.VK.esc(String(s??''));
  const records=()=>window.VK.visibleItems('music').filter(p=>p&&p.id&&(admin()||p.visibility!=='Fshehur'));
  const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const byline=p=>[p.artist,p.year].filter(Boolean).join(' · ');
  function source(s,type){
    if(typeof s!=='string')return '';
    if(/^(?:https:\/\/|(?:assets|media|materiale)\/)/i.test(s))return s;
    const format={audio:/^data:audio\/(?:mpeg|mp3|mp4|m4a|x-m4a|ogg|wav|x-wav|webm);base64,/i,
      video:/^data:video\/mp4;base64,/i,image:/^data:image\/(?:gif|png|jpe?g|webp|avif);base64,/i};
    return format[type].test(s)?s:'';
  }
  const playable=p=>(admin()||p.visibility!=='Së shpejti')&&(source(p.audio,'audio')||source(p.video,'video'));
  const icons={
    note:'M9 17V5l11-2v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    play:'M7 4l12 8-12 8z',pause:'M8 5v14M16 5v14',sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'
  };
  const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
  const clock=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'–:––';
  const artwork=p=>'<div class="muz-art">'+icon('note')+'</div>';
  function loadCovers(container,items){
    container.querySelectorAll('.muz-art').forEach((el,i)=>{
      const src=source(items[i]?.cover,'image');
      if(!src)return;
      const img=new Image();img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>img.remove();
      el.append(img);img.src=src;
    });
  }
  function open(id){
    const p=records().find(r=>String(r.id)===String(id));
    if(!p||!playable(p))return;
    const video=source(p.video,'video'),audio=source(p.audio,'audio')||video;
    window.VK.openModal('<article class="muz-player"><div class="muz-stage">'+artwork(p)+'</div>'+
      '<h2>'+esc(p.title)+'</h2><p>'+esc(byline(p))+'</p>'+
      (video?'<div class="muz-tabs" role="group" aria-label="Mënyra e dëgjimit"><button type="button" data-mode="audio">Audio</button><button type="button" data-mode="video">Video</button></div>':'')+
      '<div class="muz-controls"><button type="button" class="muz-play"></button><input type="range" min="0" max="0" step="0.1" value="0" aria-label="Pozicioni i këngës" disabled>'+
      '<output aria-live="off">0:00</output><button class="muz-mute" type="button"></button><button class="muz-full" aria-label="Ekran i plotë" type="button" hidden>'+icon('full')+'</button></div>'+
      '<p class="muz-message" role="status"></p><p class="muz-copy">'+esc(p.description)+'</p></article>','',['music',p.id]);
    const panel=document.querySelector('#modalBody .muz-player');
    const $=sel=>panel.querySelector(sel);
    const stage=$('.muz-stage'),seek=$('input'),toggle=$('.muz-play'),sound=$('.muz-mute'),full=$('.muz-full'),message=$('.muz-message');
    loadCovers(stage,[p]);
    let media, mode='',position=0;
    function sync(){
      const duration=media.duration;
      seek.disabled=!Number.isFinite(duration)||duration<=0;
      seek.max=seek.disabled?0:duration;
      seek.value=media.currentTime;
      const label=clock(media.currentTime)+' / '+clock(duration);
      $('output').textContent=label;seek.setAttribute('aria-valuetext',label);
    }
    function buttons(){
      toggle.innerHTML=icon(media.paused?'play':'pause');
      toggle.setAttribute('aria-label',media.paused?'Luaj':'Ndalo');
      sound.innerHTML=icon(media.muted?'muted':'sound');
      sound.setAttribute('aria-label',media.muted?'Aktivizo zërin':'Fik zërin');
    }
    function play(){
      const item=media;
      message.textContent='';
      item.play().catch(error=>{
        if(media!==item||error.name==='AbortError')return;
        message.textContent=error.name==='NotAllowedError'?'Shtyp Luaj për të vazhduar.':'Skedari nuk mund të luhet.';
        buttons();
      });
    }
    function select(next){
      if(mode===next)return;
      const resume=!media||!media.paused;
      const muted=!!media?.muted;
      if(media){
        if(media.readyState>=1)position=media.currentTime;
        media.pause();media.remove();media.removeAttribute('src');media.load();
      }
      mode=next;
      const item=media=document.createElement(mode);
      item.playsInline=true;item.muted=muted;
      message.textContent='';
      $('.muz-art').hidden=mode==='video';
      full.hidden=mode!=='video'||!(panel.requestFullscreen||item.webkitEnterFullscreen);
      panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
      item.onloadedmetadata=()=>{
        if(item!==media)return;
        if(position>0)item.currentTime=Number.isFinite(item.duration)?Math.min(position,item.duration):position;
        sync();
      };
      item.onplay=item.onpause=item.onended=buttons;
      item.ontimeupdate=item.ondurationchange=sync;
      item.onerror=()=>{if(item===media)message.textContent='Skedari nuk mund të luhet.'};
      item.src=mode==='video'?video:audio;
      stage.append(item);buttons();sync();
      if(resume)play();
    }
    panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));
    toggle.onclick=()=>media.paused?play():media.pause();
    seek.oninput=()=>{media.currentTime=Number(seek.value);sync()};
    sound.onclick=()=>{media.muted=!media.muted;buttons()};
    full.onclick=async()=>{
      try{
        if(document.fullscreenElement===panel)await document.exitFullscreen();
        else if(panel.requestFullscreen)await panel.requestFullscreen();
        else media.webkitEnterFullscreen();
      }catch{message.textContent='Ekrani i plotë nuk është i disponueshëm.'}
    };
    select('audio');
    toggle.focus({preventScroll:true});
  }
  function search(){
    return records().filter(playable).map(p=>['Muzikë',p.title,[byline(p),p.description].filter(Boolean).join(' · '),()=>open(p.id),p.id]);
  }
  const fullPage=window.VKPages?.key==='muzika';
  let query='',more=false;
  function results(){
    const matches=records().filter(p=>clean([p.title,p.artist,p.year,p.description].join(' ')).includes(clean(query)));
    const items=fullPage||more?matches:matches.slice(0,3);
    const list=root.querySelector('.muz-list');
    list.innerHTML=items.map(p=>{
      const ready=!!playable(p),id=esc(p.id);
      const tag=ready?'button':'div';
      return '<article><'+tag+' class="muz-track"'+(ready?' type="button" data-track="'+id+'"':'')+'>'+
        artwork(p)+'<span><b>'+esc(p.title)+'</b><small>'+esc(byline(p))+'</small>'+
        (!ready?'<small>Së shpejti</small>':admin()&&p.visibility&&p.visibility!=='Publikuar'?'<small>'+esc(p.visibility)+'</small>':'')+'</span>'+
        (ready?'<span class="muz-start">'+icon('play')+'<span>Luaj</span></span>':'')+'</'+tag+'>'+
        (admin()?'<div class="admin-x"><button type="button" data-aedit="music" data-id="'+id+'">Redakto</button></div>':'')+'</article>';
    }).join('');
    loadCovers(list,items);
    const expand=root.querySelector('.muz-more');
    expand.hidden=fullPage||matches.length<=3;
    expand.setAttribute('aria-expanded',String(more));
    expand.textContent=more?'Shfaq më pak':'Shiko më shumë';
    root.querySelector('.muz-empty').textContent=items.length?'':records().length?'Nuk u gjet asnjë këngë.':'Së shpejti';
  }
  function render(){
    const hasTracks=records().length>0;
    if(!hasTracks){
      query='';more=false;
      if(root.dataset.emptyFor===String(admin())&&root.querySelector('.muz-empty'))return;
    }
    root.dataset.emptyFor=hasTracks?'':String(admin());
    root.setAttribute('aria-labelledby','musicTitle');
    root.innerHTML='<div class="sec__head sec__head--row"><h2 id="musicTitle" class="sec__title">Muzika e Vithkuqit</h2>'+
      (admin()?'<div class="admin-x"><button type="button" data-aedit="music">+ Shto këngë</button></div>':'')+
      (hasTracks?'<input type="search" aria-label="Kërko në muzikë" placeholder="Kënga, interpretuesi, viti…" value="'+esc(query)+'">':'')+'</div>'+
      '<div class="muz-list" id="muzList"></div><p class="muz-empty" role="status"></p><button type="button" aria-controls="muzList" class="muz-more" hidden></button>';
    results();
  }
  root.addEventListener('input',e=>{if(e.target.type==='search'){query=e.target.value;more=false;results()}});
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-track'))open(b.dataset.track);
    if(b.matches('.muz-more')){more=!more;results();if(!more)root.scrollIntoView({block:'start'})}
  });
  window.VKMusic={search,open,render};
  addEventListener('vk-content',render);
  addEventListener('vk-ready',render,{once:true});
  if(document.body.classList.contains('ready'))render();
})();
