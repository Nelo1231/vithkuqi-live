(() => {
  const get = id => document.getElementById(id);
  const hero=get('hero'),bg=get('heroImg'),badge=get('coverMark');

  const fallback=window.VKCoverPosition.FALLBACK;
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const usable=s=>typeof s==='string'&&/^(?:data:image\/(?:png|webp|jpeg|gif);base64,|(?:assets|media|materiale)\/[^"'()\\]+$|https:\/\/[^"'()\\]+$)/i.test(s);
  function holiday(day){
    const d=day.slice(5);
    if(d>='12-24'&&d<='12-26')return 'Krishtlindje';
    if(d==='12-31'||d<='01-02')return 'Viti i Ri';
    if(d==='01-06')return 'Theofania';
    return ''
  }
  let day='',serial=0,coverPhoto=null,coverZoom=100,coverSource='',coverItemId='';
  function sizeCover(){
    if(!coverPhoto||coverZoom===100||hero.dataset.fit==='icon'){bg.style.backgroundSize='';return;}
    const b=window.VKCoverPosition.geometry(bg.clientWidth,bg.clientHeight,coverPhoto.naturalWidth,coverPhoto.naturalHeight,coverZoom);
    if(b)bg.style.backgroundSize=b.W+'px '+b.H+'px';
  }
  if(bg)new ResizeObserver(sizeCover).observe(bg);
  window.VKHomeCover={
    state(){if(!coverPhoto||!bg)return null;const css=getComputedStyle(bg).backgroundPosition.split(/\s+/).map(parseFloat);return {source:coverSource,itemId:coverItemId,x:Number.isFinite(css[0])?css[0]:50,y:Number.isFinite(css[1])?css[1]:50,zoom:coverZoom,w:bg.clientWidth,h:bg.clientHeight,nw:coverPhoto.naturalWidth,nh:coverPhoto.naturalHeight,full:hero.dataset.fit==='icon'};},
    apply(item){if(!coverPhoto||hero.dataset.fit==='icon')return;const q=window.VKCoverPosition.resolve(item,matchMedia('(max-width:650px)').matches,bg.dataset.custom==='true');coverZoom=q.zoom;bg.dataset.coverZoom=String(q.zoom);bg.style.backgroundPosition=q.automatic?'':q.x+'% '+q.y+'%';sizeCover();window.VKLight.cover(coverPhoto);dispatchEvent(new Event('vk-cover-ready'));}
  };
  const previewTheme=new Map([
    ['krishtlindje','Krishtlindje'],['viti-ri','Viti i Ri'],
    ['theofania','Theofania'],['fshati','Festë e fshatit']
  ]).get(new URLSearchParams(location.search).get('festa'));
  async function refresh(){
    if(!document.body.classList.contains('front'))return;
    const id=++serial,s=window.VK.DB.settings;
    day=date.format(new Date());
    const item=(window.VK.DB.covers||[]).find(c=>!c.private&&!c.draft&&usable(c.image))||{};
    const photo=new Image();
    photo.fetchPriority='high';
    // Në telefon mjafton kopja që mbush lartësinë e ekranit.
    const chosen=item.image||(usable(s.heroImage)&&s.heroImage!=='assets/img/ballina.webp'?s.heroImage:fallback);
    const wide=window.VKHeroWidth()*(item.iconFit?1:window.VKCoverPosition.resolve(item).zoom/100);
    photo.src=window.VKFoto.best(chosen,wide);
    let failed=false;
    try{await photo.decode()}catch{
      if(id!==serial)return;
      failed=true;photo.src=window.VKFoto.best(fallback,1200); // kopja që sw.js e mban edhe pa internet
      try{await photo.decode()}catch{return}
    }
    if(id!==serial)return;
    // Qielli i natës vizatohet menjëherë. Retë e motit shtohen sapo vjen matja.
    const waits=[];
    if(window.VKLight.now().phase!=='day'&&window.VKCanopy&&/\/ballina-dimer/i.test(photo.src)){
      waits.push(Promise.race([window.VKCanopy.decode().catch(()=>{}),new Promise(done=>setTimeout(done,350))]));
    }
    await Promise.all(waits);
    if(id!==serial)return;
    const theme=previewTheme||(item.theme==='Pa festë'?'':item.theme)||(item.theme==='Pa festë'||s.hideHolidayIcons?'':holiday(day));
    const icon=window.VKFestat?.(theme)||'';
    hero.dataset.festa=icon?theme:'';
    badge.innerHTML=icon;badge.hidden=!icon;
    badge.setAttribute('aria-label',icon?theme:'');
    hero.querySelector('.cover-icon')?.remove();
    const fit=item.iconFit&&!failed;
    if(fit){
      hero.dataset.fit='icon';
      photo.className='cover-icon';photo.alt=item.title||'Ikonë';photo.draggable=false;
      hero.querySelector('.hero__content').before(photo);
    }else delete hero.dataset.fit;
    const main=chosen===fallback||failed;
    bg.dataset.custom=String(!main);
    bg.style.backgroundImage='url("'+photo.src+'")';
    const crop=window.VKCoverPosition.resolve(failed?{}:item,matchMedia('(max-width:650px)').matches,bg.dataset.custom==='true');
    window.VKCut?.disconnect();
    coverSource=failed?fallback:chosen;coverItemId=failed?'':item.id||'';
    coverPhoto=photo;coverZoom=fit?100:crop.zoom;bg.dataset.coverZoom=String(coverZoom);
    // Hapja tjetër e nis kreun direkt me kopertinën dhe prerjen që ka zgjedhur redaksia (nisja.js).
    const plain=fit||photo.src.length>300,keep=(key,value)=>{try{value?localStorage.setItem(key,value):localStorage.removeItem(key)}catch{}};
    keep('vk_ballina',!main&&!plain&&window.VKFoto.best(chosen,wide));
    keep('vk_ballina_prerja',!plain&&!(main&&crop.automatic)&&[crop.x,crop.y,crop.zoom,(photo.naturalWidth/photo.naturalHeight).toFixed(4)].join(' '));
    bg.style.backgroundPosition=fit?'center':crop.automatic?'':crop.x+'% '+crop.y+'%';
    sizeCover();
    bg.setAttribute('role','img');
    bg.setAttribute('aria-label',main?'Panoramë dimërore e Vithkuqit':item.title||'Vithkuqi');
    window.VKLight.cover(photo);dispatchEvent(new Event('vk-cover-ready'));
  }
  addEventListener('vk-covers',refresh);
  if(document.body.classList.contains('ready'))refresh();
  else addEventListener('vk-ready',refresh,{once:true});
  if(document.body.classList.contains('front')){
    const clock=()=>{if(!document.hidden&&day!==date.format(new Date()))refresh()};
    setInterval(clock,60000);document.addEventListener('visibilitychange',clock)
  }
  const weather = get('weatherButton'), panel=get('weatherDetails');
  function openWeather(value) {
    panel.hidden=!value;
    weather.setAttribute('aria-expanded',String(value));
  }
  weather.onclick=()=>openWeather(panel.hidden);
  document.addEventListener('click',e=>{if (!e.target.closest('.weather')) openWeather(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')openWeather(false);});
  function updateWeather() {
    const value=get('motiSot').textContent.match(/-?\d+\s*°C/);
    get('degrees').textContent=value && !get('motiSot').textContent.startsWith('Leximi') ? value[0] : 'Moti';
    // Emri i butonit përmban edhe tekstin që shihet, që komanda me zë ta gjejë.
    const text=get('degrees').textContent,full=get('motiSot').textContent;
    weather.setAttribute('aria-label',full.includes(text)?full:text+' · '+full);
  }
  new MutationObserver(updateWeather).observe(get('motiSot'),{childList:true});
  updateWeather();
})();

(() => {
  const tools=document.getElementById('floatTools'),up=document.getElementById('goUp');
  const topBar=document.getElementById('top');
  function placeTools(){
    const action=document.querySelector('#hero .atlas-launch')?.getBoundingClientRect();
    const near=action?.width>0&&action.bottom>innerHeight-140&&action.top<innerHeight;
    tools.style.bottom=near?Math.round(innerHeight-action.top+12)+'px':'';
  }
  addEventListener('resize',placeTools,{passive:true});
  let idle,hovering=false,placing=0;
  function reveal(event){
    if(document.documentElement.classList.contains('tour-open'))return;
    up.hidden=scrollY<80;
    if(!placing)placing=requestAnimationFrame(()=>{placing=0;placeTools()});
    if(event?.type==='scroll'||event?.type==='wheel')tools.classList.toggle('moving',scrollY>2);
    topBar.classList.remove('idle');
    topBar.classList.add('moving');
    clearTimeout(idle);
    if(!hovering)idle=setTimeout(()=>{
      topBar.classList.remove('moving');
      topBar.classList.toggle('idle',scrollY>2);
      tools.classList.remove('moving');
    },event?1550:2700);
  }
  addEventListener('scroll',reveal,{passive:true});
  addEventListener('wheel',reveal,{passive:true});
  // Riktheje menunë edhe në një faqe që nuk ka vend për të lëvizur.
  addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&e.clientY<64&&topBar.classList.contains('idle'))reveal(e);
  },{passive:true});
  addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'&&!document.body.classList.contains('lock')&&(e.clientY<90||document.documentElement.scrollHeight<=innerHeight))reveal(e);
  },{passive:true});
  for(const el of [tools,...topBar.children]){
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;clearTimeout(idle)}});
    el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovering=false;reveal(e)}});
  }
  addEventListener('pageshow',()=>reveal());
  reveal();
  up.onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
    let frame;
    document.addEventListener('pointermove',e=>{
      const tile=e.target.closest('.vk-kronike-card,.fig__card,.ref-card,.mat,.book-showcase,.acard,.destination');
      if(!tile||frame)return;
      frame=requestAnimationFrame(()=>{
        const r=tile.getBoundingClientRect();
        tile.style.setProperty('--gx',Math.round(e.clientX-r.left)+'px');
        tile.style.setProperty('--gy',Math.round(e.clientY-r.top)+'px');
        frame=0;
      });
    },{passive:true});
  }
})();
