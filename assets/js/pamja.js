(() => {
  const get = id => document.getElementById(id);
  const hero=get('hero'),bg=get('heroImg'),badge=get('coverMark');

  const fallback=window.VK_DATA?._withheld?.posts?.includes('DLdlKyvo762')?'assets/img/ballina.webp':'media/foto/DLdlKyvo762_slide_1.webp';
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const usable=s=>typeof s==='string'&&/^(?:data:image\/(?:png|webp|jpeg|gif);base64,|(?:assets|media|materiale)\/[^"'()\\]+$|https:\/\/[^"'()\\]+$)/i.test(s);
  function holiday(day){
    const d=day.slice(5);
    if(d>='12-24'&&d<='12-26')return 'Krishtlindje';
    if(d==='12-31'||d<='01-02')return 'Viti i Ri';
    if(d==='01-06')return 'Theofania';
    return ''
  }
  let day='',serial=0;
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
    photo.src=window.VKFoto.best(chosen,window.VKHeroWidth());
    let failed=false;
    try{await photo.decode()}catch{
      if(id!==serial)return;
      failed=true;photo.src=fallback;
      try{await photo.decode()}catch{return}
    }
    if(id!==serial)return;
    // Qielli i natës vizatohet menjëherë. Retë e motit shtohen sapo vjen matja.
    const waits=[];
    if(window.VKLight.now().phase!=='day'&&window.VKCanopy&&/\/dldlkyvo762_slide_1/i.test(photo.src)){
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
    // Hapja tjetër e nis kreun direkt me kopertinën që ka zgjedhur redaksia.
    try{if(main||fit||photo.src.length>300)localStorage.removeItem('vk_ballina');else localStorage.setItem('vk_ballina',window.VKFoto.best(chosen,window.VKHeroWidth()))}catch{}
    bg.style.backgroundImage='url("'+photo.src+'")';
    bg.style.backgroundPosition=fit?'center':({'Majtas':'0% 50%','Djathtas':'100% 50%','Lart':'50% 0%','Poshtë':'50% 100%','Qendër':'50% 50%'})[item.focus]||'';
    bg.setAttribute('role','img');
    bg.setAttribute('aria-label',main?'Manastiri i Apostujve Pjetër dhe Pavël':item.title||'Vithkuqi');
    window.VKLight.cover(photo);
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
