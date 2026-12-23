/* Postimet e ditës kanë filtra të pavarur nga arkivi fotografik. */
(() => {
  'use strict';
  const root=document.getElementById('sot');
  if(!root)return;
  const narrow=matchMedia('(max-width:1020px)');
  const kinds={Lajm:'Lajme',Thirrje:'Thirrje',Njoftim:'Njoftime'};
  const admin=()=>document.body.classList.contains('is-admin');
  const day=p=>String(p.date||p.publishAt||'').slice(0,10);
  const fmt=new Intl.DateTimeFormat('sq-AL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const coming=p=>p.visibility==='Së shpejti';
  const hidden=p=>p.visibility==='Fshehur'||p.private||p.draft;
  const DAY_MS=86400000;
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function timestamp(value){
    const str=String(value||'');
    if(!str)return NaN;
    // datetime-local from admin is a Tirana wall-clock time, unlike ISO with offset.
    if(/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?)?$/.test(str)){
      const utc=Date.parse(str.length===10?str+'T00:00:00Z':str+'Z');
      let t=utc;
      for(let n=0;n<3;n++){
        const shown=Date.parse(clock.format(t).replace(' ','T')+'Z');
        t+=utc-shown;
      }
      return t;
    }
    return Date.parse(str);
  }
  const starts=p=>timestamp(p.publishAt||p.publishedAt||p.date);
  const scheduled=p=>starts(p)>Date.now()||!Number.isFinite(starts(p));
  const current=p=>!hidden(p)&&!coming(p)&&!scheduled(p)&&Date.now()<starts(p)+DAY_MS;
  const expired=p=>!hidden(p)&&!coming(p)&&!scheduled(p)&&Date.now()>=starts(p)+DAY_MS;
  function rows(){
    if(!Array.isArray(window.VK.DB.daily))return [];
    return window.VK.visibleItems('daily').filter(p=>p&&p.id&&(admin()||(!hidden(p)&&!scheduled(p))))
      .reverse().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||day(b).localeCompare(day(a))||
        String(b.publishAt||'').localeCompare(String(a.publishAt||'')));
  }
  const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const pin=icon('m15 3 6 6m-5-5-7 4-3-1-2 2 11 11 2-2-1-3 4-7M3 21l7-7');
  const arrow=icon('M5 12h14m-6-6 6 6-6 6');
  const dateIcon=icon('M4 5h16v16H4zM8 3v5m8-5v5M4 11h16');
  function meta(p){
    const date=day(p), stamp=Date.parse(date+'T00:00:00Z');
    const when=Number.isFinite(stamp)?'<time datetime="'+window.VK.esc(date)+'">'+fmt.format(stamp)+'</time>':'';
    const state=hidden(p)?'Fshehur':scheduled(p)?'Planifikuar':coming(p)?'Së shpejti':'';
    return '<div class="sot-meta">'+(p.pinned?'<span class="sot-pin">'+pin+' Fiksuar</span>':'')+
      '<span>'+window.VK.esc(p.kind||'Lajm')+'</span>'+when+(state?'<strong>'+state+'</strong>':'')+'</div>';
  }
  function picture(p){
    const src=p.image;
    if(typeof src!=='string'||!/^(?:https:\/\/|(?:assets|media|materiale)\/|data:image\/(?:png|webp|jpe?g|avif|gif);base64,)/i.test(src))return '';
    return '<img class="sot-photo" src="'+window.VK.esc(src)+'" alt="" loading="lazy" decoding="async">';
  }
  const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const today=()=>calendar.format(new Date());
  function instagram(url){
    const m=String(url||'').match(/^https:\/\/(?:www\.)?instagram\.com\/(?:vithkuqi___\/)?(p|reel|tv)\/([\w-]+)\/?(?:[?#].*)?$/i);
    return m?{code:m[2],reel:m[1]==='reel',url:'https://www.instagram.com/'+m[1]+'/'+m[2]+'/'}:null;
  }
  function media(p){
    const ig=instagram(p.instagramUrl);
    const source=ig&&window.vkChroniclesAPI?.live().find(r=>!r.scheduled&&(r.id===ig.code||instagram(r.url)?.code===ig.code));
    const clip=source?.media?.find(m=>m.t==='vid'&&m.v);
    const image=p.image||source?.thumb||source?.full||'';
    const video=p.video||(!p.image&&clip?.v)||'';
    const pdf=typeof p.attachment==='string'&&/^(?:assets\/uploads\/[\w-]+\.pdf$|data:application\/pdf;base64,)/i.test(p.attachment)?p.attachment:'';
    return {source,ig,pdf,image,video:/^(?:(?:https:\/\/|(?:assets|materiale)\/)[^<>"']+\.mp4(?:[?#].*)?$|data:video\/mp4;base64,|media\/[\w./-]+\.(?:mp4|webm)$|blob:)/i.test(video)?video:''};
  }
  function archive(){
    return rows().filter(expired).map(p=>{
      const {image,video,source,ig,pdf}=media(p);
      const reel=p.format==='Reel'||(!['Video','Foto'].includes(p.format)&&ig?.reel);
      const isVideo=!!(video||reel||p.format==='Video'||(!p.image&&source?.is_video));
      return {manual:'daily',id:p.id,title:p.title,body:p.body,category:p.kind||'Lajm',date:day(p),
        full:image,video,is_video:isVideo,reel:!!reel,mine:true,linked:source?.id,attachment:!!pdf,
        media:!p.image&&!p.video?source?.media:undefined,topics:[...new Set([p.kind||'Lajm',...(source?.topics||[])])]};
    });
  }
  function activeLinks(){return rows().filter(current).map(p=>media(p).source?.id).filter(Boolean);}
  function preview(p){
    const {image,video,ig,pdf}=media(p);
    const label=p.format==='Reel'||(ig?.reel&&p.format!=='Video')?'Reel':video?'Video':pdf?'PDF':'';
    return picture({image})+(label?'<span class="sot-format">'+label+'</span>':'');
  }
  function openDocument(path){
    if(!path.startsWith('data:'))return window.open(path,'_blank','noopener,noreferrer');
    try{
      const bytes=Uint8Array.from(atob(path.split(',')[1]),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      window.open(url,'_blank','noopener,noreferrer');
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    }catch{window.VK.toast('Dokumenti nuk u hap dot.')}
  }
  function open(id,play=false){
    const p=rows().find(row=>String(row.id)===String(id));
    if(!p||(!admin()&&coming(p)))return;
    const V=window.VK;
    const share=!hidden(p)&&!scheduled(p)&&!coming(p)&&window.VKShare?window.VKShare.button('daily',p.id,p.title):'';
    const {source,ig,pdf,image,video}=media(p);
    const player=video?'<video class="sot-photo" controls controlslist="nodownload" playsinline preload="metadata" src="'+V.esc(video)+'"></video>':picture({image});
    const extra=(source?'<button type="button" class="chip" data-album>Hap postimin e plotë</button>':
      ig?'<a class="chip" target="_blank" rel="noopener noreferrer" href="'+V.esc(ig.url)+'">Hap në Instagram ↗</a>':'')+
      (pdf?'<button type="button" class="chip" data-doc>Lexo dokumentin · PDF</button>':'');
    V.openModal('<article class="sot-detail">'+meta(p)+'<h2>'+V.esc(p.title)+'</h2>'+player+
      '<div class="prose"><p>'+V.esc(p.body||'').replace(/\n+/g,'</p><p>')+'</p></div><div class="sot-actions">'+extra+share+'</div></article>','',['daily',p.id]);
    const panel=document.querySelector('.sot-detail');
    panel.querySelector('[data-doc]')?.addEventListener('click',()=>openDocument(pdf));
    panel.querySelector('[data-album]')?.addEventListener('click',()=>{
      V.closeModal();
      window.vkChroniclesAPI.openCinema(source.id);
    });
    const movie=panel.querySelector('video');
    if(movie&&play){
      movie.play().catch(()=>{});
      if(movie.requestFullscreen)movie.requestFullscreen().catch(()=>{});
      else if(movie.webkitEnterFullscreen)movie.addEventListener('loadedmetadata',()=>movie.webkitEnterFullscreen(),{once:true});
    }
    document.querySelector('#modal .modal__close')?.focus({preventScroll:true});
  }
  function search(){
    return rows().filter(p=>admin()||!coming(p)).map(p=>[p.kind||'Lajm',p.title,p.body,()=>open(p.id)]);
  }
  function card(p){
    const esc=window.VK.esc, id=esc(p.id);
    const edit=admin()?'<div class="admin-x"><button type="button" data-aedit="daily" data-id="'+id+'">Redakto</button></div>':'';
    const teaser=coming(p)&&!admin();
    return '<article class="sot-card" data-kind="'+esc(p.kind)+'"'+(p.pinned?' data-pin':'')+'>'+
      (teaser?'':preview(p))+'<div class="sot-copy">'+meta(p)+'<h3>'+esc(p.title)+'</h3>'+
      (teaser?'':'<p>'+esc(p.body)+'</p><button class="sot-read" type="button" data-daily="'+id+
        '" aria-label="Lexo postimin '+esc(p.title)+'">Lexo postimin '+arrow+'</button>')+edit+'</div></article>';
  }
  let kind='',date='',expanded=false,history=false;
  const historyMode=()=>history||!!date||!!kind;
  function showResults(){
    const list=root.querySelector('.sot-grid');
    if(!list)return;
    const posts=rows().filter(p=>((admin()&&historyMode())||current(p))&&(!kind||p.kind===kind)&&(!date||day(p)===date));
    const preview=posts.length;
    const shown=posts;
    list.innerHTML=shown.map(card).join('');
    list.dataset.count=String(shown.length);
    for(const b of root.querySelectorAll('[data-sot-filter]'))b.setAttribute('aria-pressed',String(kind===b.dataset.sotFilter));
    root.querySelector('.sot-clear').hidden=!date&&!kind;
    const toggle=root.querySelector('.sot-history');
    toggle.setAttribute('aria-pressed',String(historyMode()));
    toggle.textContent=historyMode()?'Kthehu te sot':'Të gjitha ditët';
    const status=root.querySelector('.sot-status');
    status.textContent=posts.length?(shown.length+' nga '+posts.length+' postime'):historyMode()?'Asnjë postim për këta filtra.':'Sot nuk ka ende postime.';
    status.classList.toggle('sot-sr',posts.length>0);
    const more=root.querySelector('.sot-more');
    more.hidden=posts.length<=preview;
    more.setAttribute('aria-expanded',String(expanded));
    more.textContent=expanded?'Shfaq më pak':'Shiko më shumë';
  }
  function render(){
    const now=Date.now();
    next=Math.min(Infinity,...(window.VK.DB.daily||[]).flatMap(p=>[starts(p),starts(p)+DAY_MS]).filter(t=>t>now));
    clearTimeout(boundaryTimer);
    if(Number.isFinite(next))boundaryTimer=setTimeout(refresh,Math.min(2147483647,Math.max(1,next-now+10)));
    const list=admin()?rows():rows().filter(current), hasPosts=list.length>0;
    root.hidden=!hasPosts&&!admin();
    for(const link of document.querySelectorAll('a[href="#sot"],a[href="index.html#sot"],a[data-destination="sot"]')){
      link.hidden=root.hidden;
      if(window.VKPages?.key&&link.getAttribute('href')==='#sot')link.href='index.html#sot';
    }
    if(root.hidden){root.replaceChildren();kind=date='';expanded=false;return;}
    root.setAttribute('aria-labelledby','sotTitle');
    const available=Object.keys(kinds).filter(k=>list.some(p=>p.kind===k));
    if(!available.includes(kind))kind='';
    root.innerHTML='<div class="sec__head sec__head--row"><h2 class="sec__title" id="sotTitle">Postimet e <em>ditës</em></h2>'+
      (admin()?'<div class="admin-x"><button type="button" data-aedit="daily">+ Shto postim</button></div>':'')+'</div>';
    if(!hasPosts){
      root.insertAdjacentHTML('beforeend','<p class="fine">Shto lajmin, thirrjen ose njoftimin e parë.</p>');
      return;
    }
    const filters=available.length>1?['',...available].map(k=>'<button type="button" class="chip" data-sot-filter="'+k+'">'+(k?kinds[k]:'Të gjitha')+'</button>').join(''):'';
    root.insertAdjacentHTML('beforeend','<div class="sot-filters" role="group" aria-label="Filtro postimet e ditës"><button type="button" class="chip sot-history">Të gjitha ditët</button>'+filters+
      '<label>'+dateIcon+' Data <input type="date" aria-label="Data e postimit"></label><button type="button" class="sot-clear">Pastro filtrat</button></div>'+
      '<div class="sot-status" role="status"></div><div class="sot-grid" id="sotGrid"></div>'+
      '<button type="button" class="sot-more" aria-controls="sotGrid" hidden></button>');
    root.querySelector('input').value=date;
    if(!admin())root.querySelector('.sot-filters').hidden=true;
    showResults();
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-daily'))return open(b.dataset.daily,true);
    if(b.matches('.sot-history')){
      history=!historyMode();kind=date='';expanded=false;root.querySelector('input').value='';
    }else
    if(b.hasAttribute('data-sot-filter')){kind=b.dataset.sotFilter;expanded=false;}
    else if(b.matches('.sot-clear')){kind=date='';expanded=false;root.querySelector('input').value='';}
    else if(b.matches('.sot-more'))expanded=!expanded;
    else return;
    showResults();
    if(b.hidden)root.querySelector('input')?.focus({preventScroll:true});
    if(b.matches('.sot-more')&&!expanded)root.scrollIntoView({block:'start'});
  });
  root.addEventListener('change',event=>{
    if(!event.target.matches('input[type=date]'))return;
    date=event.target.value;expanded=false;showResults();
  });
  root.addEventListener('error',event=>{if(event.target.matches('.sot-photo'))event.target.hidden=true},true);
  document.getElementById('newsGrid')?.addEventListener('click',e=>{
    const button=e.target.closest('[data-daily]');
    if(button)open(button.dataset.daily,true);
  });
  window.VKDaily={open,search,render,archive,activeLinks};
  let lastDay=today(),next=Infinity,boundaryTimer;
  function refresh(){
    if(document.hidden||!window.VK?.DB)return;
    if(lastDay===today()&&Date.now()<next)return;
    lastDay=today();render();window.vkInjectNews?.();
  }
  addEventListener('vk-archive',()=>{if(window.VK.DB?.daily?.some(p=>p.instagramUrl))render()});
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,30000);
  narrow.addEventListener('change',showResults);
  addEventListener('vk-content',render);
  addEventListener('vk-ready',render,{once:true});
  if(document.body.classList.contains('ready'))render();
})();
