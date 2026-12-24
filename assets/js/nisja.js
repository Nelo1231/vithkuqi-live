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
  if(!saved&&!params.has('faqja')&&!params.has('lloji')&&!['#muzeu','#fjalori','#diaspora'].includes(location.hash)){
    const mask=new Image();
    mask.decoding='async';mask.src='assets/img/qielli-ballina-dege.webp';
    window.VKCanopy=mask;
    const hint=document.createElement('link');
    hint.rel='preload';hint.as='image';hint.fetchPriority='high';hint.href='media/foto/DLdlKyvo762_slide_1.webp';
    document.head.append(hint);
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
