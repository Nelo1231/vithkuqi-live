/* Postimet e ditës: gjëja e parë pas kreut. Një postim qëndron këtu 24 orë nga çasti i botimit, përveç postimeve të fiksuara me afat, pastaj kalon vetë në arkiv (insta.js, archiveRows).
   Kutia ku posto administratori është te sot-admin.js dhe vendoset te .sot-posto. */
(() => {
  'use strict';
  const root=document.getElementById('sot');
  if(!root)return;
  const kinds={Lajm:'Lajme',Thirrje:'Thirrje',Njoftim:'Njoftime'};
  const admin=()=>document.body.classList.contains('is-admin');
  const day=p=>String(p.date||p.publishAt||'').slice(0,10);
  // Shumë shfletues nuk i kanë muajt dhe ditët në shqip: shkruhen këtu, që data të dalë kudo njësoj.
  const MONTHS='janar shkurt mars prill maj qershor korrik gusht shtator tetor nëntor dhjetor'.split(' ');
  const DAYS=['e diel','e hënë','e martë','e mërkurë','e enjte','e premte','e shtunë'];
  const written=(iso,year=true)=>{const [y,m,d]=iso.split('-').map(Number);return d+' '+MONTHS[m-1]+(year?' '+y:'');};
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
  // Një postim i fiksuar me afat mund të qëndrojë në ballinë më gjatë se 24 orë.
  const pinUntil=p=>p.pinned?timestamp(p.pinUntil):NaN;
  const pinned=p=>!!p.pinned&&(!p.pinUntil||Date.now()<pinUntil(p));
  const ends=p=>Math.max(starts(p)+DAY_MS,Number.isFinite(pinUntil(p))?pinUntil(p):-Infinity);
  const current=p=>!hidden(p)&&!coming(p)&&!scheduled(p)&&Date.now()<ends(p);
  const expired=p=>!hidden(p)&&!coming(p)&&!scheduled(p)&&Date.now()>=ends(p);
  function rows(){
    if(!Array.isArray(window.VK.DB.daily))return [];
    return window.VK.visibleItems('daily').filter(p=>p&&p.id&&(admin()||(!hidden(p)&&!scheduled(p))))
      .reverse().sort((a,b)=>Number(pinned(b))-Number(pinned(a))||(starts(b)||0)-(starts(a)||0)); // më i riu i pari
  }
  const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const pin=icon('m15 3 6 6m-5-5-7 4-3-1-2 2 11 11 2-2-1-3 4-7M3 21l7-7');
  const dateIcon=icon('M4 5h16v16H4zM8 3v5m8-5v5M4 11h16');
  const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const hour=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const today=()=>calendar.format(new Date());
  // «Sot, 14:30» ose «Dje, 18:20»; për datat e tjera, ose kur ora nuk dihet, vetëm data.
  function moment(t){
    const n=(Date.parse(calendar.format(t))-Date.parse(today()))/DAY_MS;
    return ({'-1':'Dje','0':'Sot','1':'Nesër'})[n]?({'-1':'Dje','0':'Sot','1':'Nesër'})[n]+', '+hour.format(t):written(calendar.format(t));
  }
  function meta(p){
    const date=day(p), stamp=Date.parse(date+'T00:00:00Z'), exact=p.publishAt||p.publishedAt, t=starts(p);
    const when=exact&&Number.isFinite(t)?'<time datetime="'+new Date(t).toISOString()+'">'+moment(t)+'</time>':
      Number.isFinite(stamp)?'<time datetime="'+window.VK.esc(date)+'">'+written(date)+'</time>':'';
    const state=hidden(p)?'Fshehur':scheduled(p)?'Planifikuar':coming(p)?'Së shpejti':'';
    return '<div class="sot-meta">'+(pinned(p)?'<span class="sot-pin">'+pin+' Fiksuar</span>':'')+
      '<span>'+window.VK.esc(p.kind||'Lajm')+'</span>'+when+(state?'<strong>'+state+'</strong>':'')+'</div>';
  }
  // Vetëm administratori e sheh se deri kur qëndron postimi këtu.
  const stay=p=>current(p)?'Këtu deri '+moment(ends(p)).toLowerCase()+' · pastaj në arkiv':expired(p)?'Në arkiv':'';
  const PHOTO=/^(?:https:\/\/|(?:assets|media|materiale)\/|data:image\/(?:png|webp|jpe?g|avif|gif);base64,)/i;
  const MOVIE=/^(?:(?:https:\/\/|(?:assets|materiale)\/)[^<>"']+\.mp4(?:[?#].*)?$|data:video\/mp4;base64,|media\/[\w./-]+\.(?:mp4|webm)$|blob:)/i;
  function picture(p,name=''){
    const src=p.image;
    if(typeof src!=='string'||!PHOTO.test(src))return '';
    return '<img class="sot-photo" src="'+window.VK.esc(src)+'" alt="'+window.VK.esc(name)+'" loading="lazy" decoding="async">';
  }
  // Fotot e tjera të një postimi me disa foto: [{image, caption}].
  const album=p=>(Array.isArray(p.photos)?p.photos:[]).filter(x=>typeof x?.image==='string'&&!MOVIE.test(x.image)&&PHOTO.test(x.image));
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
    return {source,ig,pdf,image,video:MOVIE.test(video)?video:''};
  }
  function archive(){
    return rows().filter(expired).map(p=>{
      const {image,video,source,ig,pdf}=media(p);
      const reel=p.format==='Reel'||(!['Video','Foto'].includes(p.format)&&ig?.reel);
      const isVideo=!!(video||reel||p.format==='Video'||(!p.image&&source?.is_video));
      return {manual:'daily',id:p.id,title:p.title,body:p.body,category:p.kind||'Lajm',date:day(p),
        full:image,video,is_video:isVideo,reel:!!reel,mine:true,linked:source?.id,attachment:!!pdf,photos:video?0:(p.image?1:0)+album(p).length,
        media:!p.image&&!p.video?source?.media:undefined,topics:[...new Set([p.kind||'Lajm',...(source?.topics||[])])]};
    });
  }
  function activeLinks(){return rows().filter(current).map(p=>media(p).source?.id).filter(Boolean);}
  function preview(p){
    const {image,video,ig,pdf}=media(p);
    const many=album(p).length+(image?1:0);
    const label=p.format==='Reel'||(ig?.reel&&p.format!=='Video')?'▶ Reel':video?'▶ Video':many>1?many+' foto':pdf?'PDF':'';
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
    const zoom=(src,caption)=>window.VKFoto.open(src,picture({image:src},caption||p.title),{caption:caption||p.title});
    const player=video?'<video class="sot-photo" controls controlslist="nodownload" playsinline preload="metadata"'+(PHOTO.test(image)?' poster="'+V.esc(image)+'"':'')+' src="'+V.esc(video)+'"></video>':
      picture({image})&&zoom(image);
    const others=album(p), more=others.length?'<div class="sot-album">'+others.map(x=>'<figure>'+zoom(x.image,x.caption)+(x.caption?'<figcaption>'+V.esc(x.caption)+'</figcaption>':'')+'</figure>').join('')+'</div>':'';
    const extra=(source?'<button type="button" class="chip" data-album>Hap postimin e plotë</button>':
      ig?'<a class="chip" target="_blank" rel="noopener noreferrer" href="'+V.esc(ig.url)+'">Hap në Instagram ↗</a>':'')+
      (pdf?'<button type="button" class="chip" data-doc>Lexo dokumentin · PDF</button>':'');
    V.openModal('<article class="sot-detail">'+meta(p)+'<h2>'+V.esc(p.title)+'</h2>'+player+
      (p.body?'<div class="prose"><p>'+V.esc(p.body).replace(/\n+/g,'</p><p>')+'</p></div>':'')+more+'<div class="sot-actions">'+extra+share+'</div></article>','',['daily',p.id]);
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
    return rows().filter(p=>admin()||!coming(p)).map(p=>[p.kind||'Lajm',p.title,p.body,()=>open(p.id),p.id]);
  }
  function card(p){
    const esc=window.VK.esc, id=esc(p.id), teaser=coming(p)&&!admin();
    const edit=admin()?'<div class="sot-ndrysho"><small>'+stay(p)+'</small><span><button type="button" data-aedit="daily" data-id="'+id+'" aria-label="Redakto: '+esc(p.title)+'">Redakto</button>'+
      '<button type="button" data-adel="daily" data-id="'+id+'" aria-label="Fshi: '+esc(p.title)+'">Fshi</button></span></div>':'';
    return '<article class="sot-card" data-kind="'+esc(p.kind||'Lajm')+'"'+(pinned(p)?' data-pin':'')+'>'+
      (teaser?'':preview(p))+'<div class="sot-copy">'+(admin()?meta(p):'')+
      '<h3>'+(teaser?esc(p.title):'<button class="sot-read" type="button" data-daily="'+id+'">'+esc(p.title)+'</button>')+'</h3>'+
      edit+'</div></article>';
  }
  /* Vizitori sheh vetëm postimet e sotme. Administratori ka kutinë për të postuar dhe, me një prekje, të gjitha ditët:
     të kaluarat, të planifikuarat dhe të fshehurat, me filtër sipas llojit dhe datës. */
  let kind='',date='',history=false;
  const parts={};
  function build(){
    for(const [name,tag] of [['koka','div'],['posto','div'],['trupi','div']]){
      const box=document.createElement(tag);box.className='sot-'+name;parts[name]=box;root.append(box);
    }
  }
  function showResults(){
    const all=admin()&&history, list=parts.trupi.querySelector('.sot-grid');
    if(!list)return;
    const posts=rows().filter(p=>all?(!kind||p.kind===kind)&&(!date||day(p)===date):current(p));
    list.innerHTML=posts.map(card).join('');
    list.dataset.count=String(posts.length);
    list.hidden=!posts.length;
    for(const b of parts.trupi.querySelectorAll('[data-sot-filter]'))b.setAttribute('aria-pressed',String(kind===b.dataset.sotFilter));
    const clear=parts.trupi.querySelector('.sot-clear');
    if(clear)clear.hidden=!date&&!kind;
    const status=parts.trupi.querySelector('.sot-status');
    status.textContent=posts.length?posts.length+(posts.length===1?' postim':' postime'):all?'Asnjë postim për këta filtra.':'';
    status.classList.toggle('sot-sr',!!posts.length);
  }
  function render(){
    const now=Date.now();
    next=Math.min(Infinity,...(window.VK.DB.daily||[]).flatMap(p=>[starts(p),ends(p),pinUntil(p)]).filter(t=>t>now));
    clearTimeout(boundaryTimer);
    if(Number.isFinite(next))boundaryTimer=setTimeout(refresh,Math.min(2147483647,Math.max(1,next-now+10)));
    const boss=admin(), list=rows(), hasPosts=list.some(current);
    if(!boss){history=false;kind=date='';}
    root.hidden=!hasPosts&&!boss;
    for(const link of document.querySelectorAll('a[href$="#sot"],a[data-destination="sot"]')){
      link.hidden=root.hidden;
      if(window.VKPages?.key&&link.getAttribute('href')==='#sot')link.href='index.html#sot';
    }
    if(!parts.koka)build();
    parts.posto.hidden=!boss;
    if(boss)window.VKPosto?.(parts.posto);
    if(root.hidden){parts.koka.replaceChildren();parts.trupi.replaceChildren();return;}
    root.setAttribute('aria-labelledby','sotTitle');
    const available=Object.keys(kinds).filter(k=>list.some(p=>p.kind===k));
    if(!available.includes(kind))kind='';
    if(!list.length)history=false;
    parts.koka.innerHTML='<h2 class="sec__title" id="sotTitle">Postimet e <em>ditës</em></h2>'+
      (boss?'<div class="sot-lidhje">'+(list.length?'<button type="button" class="sot-history" aria-pressed="'+history+'">'+(history?'Vetëm sot':'Të gjitha ditët')+'</button>':'')+
        '<button type="button" data-aedit="daily">Formulari i plotë</button></div>':'<time datetime="'+today()+'">'+DAYS[new Date(today()+'T00:00:00Z').getUTCDay()]+', '+written(today(),false)+'</time>');
    const chips=available.length>1?['',...available].map(k=>'<button type="button" class="chip" data-sot-filter="'+k+'">'+(k?kinds[k]:'Të gjitha')+'</button>').join(''):'';
    parts.trupi.innerHTML=(history?'<div class="sot-filters" role="group" aria-label="Filtro postimet e ditës">'+chips+
      '<label>'+dateIcon+' Data <input type="date" aria-label="Data e postimit"></label><button type="button" class="sot-clear">Pastro filtrat</button></div>':'')+
      '<div class="sot-status" role="status"></div><div class="sot-grid" id="sotGrid"></div>';
    if(history)parts.trupi.querySelector('input').value=date;
    showResults();
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-daily'))return open(b.dataset.daily,true);
    if(b.matches('.sot-history')){
      history=!history;kind=date='';render();parts.koka.querySelector('.sot-history')?.focus({preventScroll:true});
    }else if(b.hasAttribute('data-sot-filter')){kind=b.dataset.sotFilter;showResults();}
    else if(b.matches('.sot-clear')){
      const input=parts.trupi.querySelector('input');
      kind=date='';input.value='';showResults();input.focus({preventScroll:true});
    }
  });
  root.addEventListener('change',event=>{
    if(!event.target.matches('.sot-filters input[type=date]'))return;
    date=event.target.value;showResults();
  });
  root.addEventListener('error',event=>{if(event.target.matches('.sot-photo'))event.target.hidden=true},true);
  document.getElementById('newsGrid')?.addEventListener('click',e=>{
    const button=e.target.closest('[data-daily]');
    if(button)open(button.dataset.daily,true);
  });
  window.VKDaily={open,search,render,archive,activeLinks,written};
  let lastDay=today(),next=Infinity,boundaryTimer;
  function refresh(){
    if(document.hidden||!window.VK?.DB)return;
    if(lastDay===today()&&Date.now()<next)return;
    lastDay=today();render();window.vkInjectNews?.();
  }
  addEventListener('vk-archive',()=>{if(window.VK.DB?.daily?.some(p=>p.instagramUrl))render()});
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,30000);
  addEventListener('vk-content',render);
  addEventListener('vk-ready',render,{once:true});
  if(document.body.classList.contains('ready'))render();
})();
