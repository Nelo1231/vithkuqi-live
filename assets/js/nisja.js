// Zgjidh pamjen para vizatimit të parë, pa pritur për hartën dhe arkivin.
(()=>{
  const root=document.documentElement;
  try{
    const theme=localStorage.getItem('vk_theme'),palette=localStorage.getItem('vk_palette');
    if(theme==='light'||(theme==='auto'&&matchMedia('(prefers-color-scheme:light)').matches))root.dataset.theme='light';
    if(['river','iris','rose','amber','mint'].includes(palette))root.dataset.palette=palette;
  }catch{}
  const month=Number(new Intl.DateTimeFormat('en',{month:'numeric',timeZone:'Europe/Tirane'}).format(new Date()));
  root.dataset.season=['winter','spring','summer','autumn'][Math.floor(month%12/3)];
  const saved=navigator.connection?.saveData;
  if(saved||/2g|3g/.test(navigator.connection?.effectiveType)||navigator.deviceMemory<=4||
    navigator.hardwareConcurrency<=4||matchMedia('(pointer:coarse)').matches)root.dataset.compact='1';
  const params=window.VKAdresa.params();
  // Pozicioni i diellit në Vithkuq nga koha UTC. Përdoret këtu dhe te drita.js.
  const rad=Math.PI/180;
  function solar(date){
    const t=date.getTime()/86400000-10957.5;
    const anomaly=(357.529+.98560028*t)*rad;
    const mean=280.459+.98564736*t;
    const longitude=(mean+1.915*Math.sin(anomaly)+.02*Math.sin(2*anomaly))*rad;
    const tilt=(23.439-.00000036*t)*rad;
    const dec=Math.asin(Math.sin(tilt)*Math.sin(longitude));
    const asc=Math.atan2(Math.cos(tilt)*Math.sin(longitude),Math.cos(longitude))/rad;
    const hour=(date.getUTCHours()+date.getUTCMinutes()/60+(20.58279+mean-asc)/15+24)%24;
    const lat=40.52458*rad;
    const altitude=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos((hour-12)*15*rad))/rad;
    return {hour,altitude};
  }
  const demo=params.get('moti');
  window.VKSun=()=>{
    const {hour,altitude}=demo==='nate'?{hour:23,altitude:-30}:demo==='diell'?{hour:12,altitude:45}:solar(new Date());
    return {hour,altitude,phase:altitude< -6?'night':altitude<4?'dusk':'day'};
  };
  // Gjerësia e fotos që mbush kreun, e njëjtë te pamja.js, që fotoja të shkarkohet vetëm një herë.
  window.VKHeroWidth=()=>Math.max(innerWidth,innerHeight*.9*1.4)*Math.min(devicePixelRatio||1,root.dataset.compact?1.15:2);
  if(!params.has('faqja')&&!params.has('lloji')&&!['#muzeu','#fjalori','#diaspora'].includes(location.hash)&&document.querySelector('meta[name=vk-public]')){
    root.dataset.front='1';
    let effects=true,cover='';
    try{effects=localStorage.getItem('vkWeather')!=='off';cover=localStorage.getItem('vk_ballina')||''}catch{}
    const width=window.VKHeroWidth(),copy=[960,1200,1440].find(n=>n>=width)||1440;
    const photo=/^(?:assets|media|materiale)\/[\w./-]+$/.test(cover)?cover:'assets/foto/dldlkyvo762_slide_1-f38c-'+copy+'.webp';
    const style=document.createElement('style');
    style.textContent='html[data-front] #kreu #hero:not([data-fit=icon]) #heroImg{background-image:url("'+photo+'")}';
    document.head.append(style);
    if(!saved){
      const hint=document.createElement('link');
      hint.rel='preload';hint.as='image';hint.fetchPriority='high';hint.href=photo;
      document.head.append(hint);
      if(!cover){
        const mask=new Image();
        mask.decoding='async';mask.src='assets/img/qielli-ballina-dege.webp';
        window.VKCanopy=mask;
      }
    }
    // Kreu vizatohet sapo mbërrin HTML-ja, me dritën e orës, pa pritur skriptet.
    const early=new MutationObserver(()=>{
      document.body?.classList.add('front');
      const hero=document.getElementById('hero');
      if(hero){hero.dataset.phase=effects?window.VKSun().phase:'day';early.disconnect()}
    });
    early.observe(root,{childList:true,subtree:true});
  }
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
