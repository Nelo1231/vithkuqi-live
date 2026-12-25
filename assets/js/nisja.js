// Zgjidh pamjen para vizatimit të parë, pa pritur për hartën dhe arkivin.
(()=>{
  const root=document.documentElement;
  try{
    const theme=localStorage.getItem('vk_theme');
    if(theme==='light'||(theme==='auto'&&matchMedia('(prefers-color-scheme:light)').matches))root.dataset.theme='light';
  }catch{}
  // Ora dimërore e Tiranës mjafton për stinën, pa ngarkuar të dhënat e kalendarit.
  const month=new Date(Date.now()+3600000).getUTCMonth()+1;
  root.dataset.season=['winter','spring','summer','autumn'][Math.floor(month%12/3)];
  const saved=navigator.connection?.saveData;
  if(saved||/2g|3g/.test(navigator.connection?.effectiveType)||navigator.deviceMemory<=4||
    navigator.hardwareConcurrency<=4||matchMedia('(pointer:coarse)').matches)root.dataset.compact='1';
  const params=window.VKAdresa.params();
  // Gjerësia e fotos që mbush kreun, e njëjtë te pamja.js, që fotoja të shkarkohet vetëm një herë.
  window.VKHeroWidth=()=>Math.max(innerWidth,innerHeight*.9*1.4)*Math.min(devicePixelRatio||1,root.dataset.compact?1.15:2);
  if(!params.has('faqja')&&!params.has('lloji')&&!['#muzeu','#fjalori','#diaspora'].includes(location.hash)&&document.querySelector('meta[name=vk-public]')){
    root.dataset.front='1';
    let effects=true,cover='',cut=[];
    try{effects=localStorage.getItem('vkWeather')!=='off';cover=localStorage.getItem('vk_ballina')||'';cut=(localStorage.getItem('vk_ballina_prerja')||'').split(' ').map(Number)}catch{}
    // Prerja e zgjedhur te paneli: x%, y%, zmadhimi dhe raporti i fotos.
    if(cut.length!==4||!cut.every(Number.isFinite)||!(cut[2]>=100&&cut[3]>0))cut=null;
    const width=window.VKHeroWidth()*(cut?cut[2]/100:1),copy=[960,1200,1672].find(n=>n>=width)||1672;
    const photo=/^(?:assets|media|materiale)\/[\w./-]+$/.test(cover)?cover:'assets/foto/ballina-dimer-a8c0-'+copy+'.webp';
    const style=document.createElement('style');
    style.textContent='html[data-front] #kreu #hero:not([data-fit=icon]) #heroImg{background-image:url("'+photo+'")'+(cut?';background-position:'+cut[0]+'% '+cut[1]+'%':'')+(cover?';inset:0':'')+'}';
    document.head.append(style);
    if(!saved){
      const hint=document.createElement('link');
      hint.rel='preload';hint.as='image';hint.fetchPriority='high';hint.href=photo;
      document.head.append(hint);
      if(!cover){
        const mask=new Image();
        mask.decoding='async';mask.src='assets/img/qielli-ballina-dimer.webp';
        window.VKCanopy=mask;
      }
    }
    // Kreu vizatohet sapo mbërrin HTML-ja, me dritën e orës, pa pritur skriptet.
    const early=new MutationObserver(()=>{
      document.body?.classList.add('front');
      const hero=document.getElementById('hero'),view=document.getElementById('heroImg');
      if(!hero)return;
      hero.dataset.phase=effects?window.VKSun().phase:'day';
      if(cut?.[2]>100){
        if(!view)return;
        // Matet para çdo vizatimi, deri sa ta marrë përsipër pamja.js.
        window.VKCut=new ResizeObserver(()=>{const W=Math.max(view.clientWidth,view.clientHeight*cut[3])*cut[2]/100;view.style.backgroundSize=W+'px '+W/cut[3]+'px'});
        window.VKCut.observe(view);
      }
      early.disconnect();
    });
    early.observe(root,{childList:true,subtree:true});
  }else root.dataset.faqe='1';
  // Një kërkesë për vizitë. Moti dhe fotografia përgatiten paralelisht.
  const forecast='https://api.open-meteo.com/v1/forecast?latitude=40.52458&longitude=20.58279&current=temperature_2m,weather_code,rain,showers,snowfall,cloud_cover,wind_speed_10m,wind_direction_10m,is_day&timezone=Europe%2FTirane&hourly=snow_depth,snowfall,rain,showers&forecast_days=1';
  let pending;
  window.VKForecast=()=>{
    if(pending)return pending;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    pending=fetch(forecast,{signal:controller.signal}).then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>{clearTimeout(timer);pending=null});
    return pending;
  };
  window.VKFreshWeather=()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('vkLastWeather')),age=Date.now()-saved.at;
      if(age>=0&&age<900000&&saved.hourly&&Number.isFinite(saved.current?.temperature_2m)&&Number.isFinite(saved.current.weather_code))return saved;
    }catch{}
    return null;
  };
  if(!window.VKFreshWeather()&&!['nate','diell','re','shi','bore','stuhi','mjegull'].includes(params.get('moti'))){
    window.VKFirstWeather=window.VKForecast();
  }
  // Kur shfletuesi e ndërpret kalimin mes dy faqeve, faqja hapet normalisht dhe nuk ka gabim për t'u shënuar.
  for(const name of ['pagereveal','pageswap'])addEventListener(name,e=>{const move=e.viewTransition;if(move)for(const part of ['ready','finished','updateCallbackDone'])move[part]?.catch(()=>{})});
})();
