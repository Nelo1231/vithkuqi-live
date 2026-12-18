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
  const scheduled=p=>p.publishAt&&!(Date.parse(p.publishAt)<=Date.now());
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
  function open(id){
    const p=rows().find(row=>String(row.id)===String(id));
    if(!p||(!admin()&&coming(p)))return;
    const V=window.VK;
    const share=!hidden(p)&&!scheduled(p)&&!coming(p)&&window.VKShare?window.VKShare.button('daily',p.id,p.title):'';
    V.openModal('<article class="sot-detail">'+meta(p)+'<h2>'+V.esc(p.title)+'</h2>'+picture(p)+
      '<div class="prose"><p>'+V.esc(p.body).replace(/\n+/g,'</p><p>')+'</p></div>'+share+'</article>');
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
      (teaser?'':picture(p))+'<div class="sot-copy">'+meta(p)+'<h3>'+esc(p.title)+'</h3>'+
      (teaser?'':'<p>'+esc(p.body)+'</p><button class="sot-read" type="button" data-daily="'+id+
        '" aria-label="Lexo postimin '+esc(p.title)+'">Lexo postimin '+arrow+'</button>')+edit+'</div></article>';
  }
  let kind='',date='',expanded=false;
  function showResults(){
    const list=root.querySelector('.sot-grid');
    if(!list)return;
    const posts=rows().filter(p=>(!kind||p.kind===kind)&&(!date||day(p)===date));
    const preview=narrow.matches?2:3;
    const shown=expanded?posts:posts.slice(0,preview);
    list.innerHTML=shown.map(card).join('');
    list.dataset.count=String(shown.length);
    for(const b of root.querySelectorAll('[data-sot-filter]'))b.setAttribute('aria-pressed',String(kind===b.dataset.sotFilter));
    root.querySelector('.sot-clear').hidden=!date&&!kind;
    const status=root.querySelector('.sot-status');
    status.textContent=posts.length?(shown.length+' nga '+posts.length+' postime'):'Asnjë postim për këta filtra.';
    status.classList.toggle('sot-sr',posts.length>0);
    const more=root.querySelector('.sot-more');
    more.hidden=posts.length<=preview;
    more.setAttribute('aria-expanded',String(expanded));
    more.textContent=expanded?'Shfaq më pak':'Shiko më shumë';
  }
  function render(){
    const list=rows(), hasPosts=list.length>0;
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
    root.insertAdjacentHTML('beforeend','<div class="sot-filters" role="group" aria-label="Filtro postimet e ditës">'+filters+
      '<label>'+dateIcon+' Data <input type="date" aria-label="Data e postimit"></label><button type="button" class="sot-clear">Pastro filtrat</button></div>'+
      '<div class="sot-status" role="status"></div><div class="sot-grid" id="sotGrid"></div>'+
      '<button type="button" class="sot-more" aria-controls="sotGrid" hidden></button>');
    root.querySelector('input').value=date;
    showResults();
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-daily'))return open(b.dataset.daily);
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
  window.VKDaily={open,search,render};
  narrow.addEventListener('change',showResults);
  addEventListener('vk-content',render);
  addEventListener('vk-ready',render,{once:true});
  if(document.body.classList.contains('ready'))render();
})();
