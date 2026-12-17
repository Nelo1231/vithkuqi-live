// Tinguj sintetikë. Konteksti krijohet vetëm me pëlqimin e vizitorit.
(() => {
  'use strict';
  const Audio=window.AudioContext||window.webkitAudioContext;
  const map=document.getElementById('mapAudio');
  const button=map?document.createElement('button'):document.getElementById('soundToggle');
  if(!button)return;
  if(map){
    button.type='button';button.id='soundToggle';button.setAttribute('aria-label','Tingujt e natyrës');
    map.append(button);
  }
  let engine=null,on=false,busy=false,suspended=false,scene='',night=false,wet=false,storm=false,snow=false,speed=5;
  let nextBird=0,nextBell=0,lastBell=-Infinity;
  const chance=(low,high)=>low+(high-low)*Math.random();
  const icon=active=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2Z"/><path d="'+(active?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
  const status=document.createElement('span');
  const caption=document.createElement('span');
  caption.textContent='Tingujt e natyrës';
  if(!map){
    if(!button.textContent.trim())button.append(caption);
    status.style.cssText='margin-inline-start:.6em;opacity:.9';
    button.append(status);
  }
  function ui(){
    button.setAttribute('aria-pressed',String(on));
    if(button.getAttribute('role')==='switch')button.setAttribute('aria-checked',String(on));
    button.title=on?'Fik tingujt e natyrës':'Aktivizo tingujt e natyrës';
    if(map){button.innerHTML=icon(on);button.style.color=on?'var(--accent)':'';}
    else status.textContent=on?'Aktiv':'Fikur';
  }
  ui();
  if(!Audio){button.disabled=true;button.title='Pajisja nuk mbështet Web Audio';return;}
  function create(){
    const ctx=new Audio(),master=ctx.createGain();
    master.gain.value=0;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-18;limiter.ratio.value=6;
    master.connect(limiter).connect(ctx.destination);
    const buffer=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate);
    for(let c=0;c<2;c++){
      const samples=buffer.getChannelData(c);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    function bed(freq,q,wobble){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),out=ctx.createGain();
      src.buffer=buffer;src.loop=true;
      filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;
      src.connect(filter).connect(out).connect(master);out.gain.value=0;
      const lfo=ctx.createOscillator(),depth=ctx.createGain();
      lfo.frequency.value=wobble;depth.gain.value=freq*.27;
      lfo.connect(depth).connect(filter.frequency);
      lfo.start();src.start(0,chance(0,3));
      return out.gain;
    }
    const wind=bed(325,.85,.084),river=bed(1240,.68,.17),rain=bed(4310,.52,.31);
    function note(start,freq,end,tone,duration,amplitude,pan){
      const osc=ctx.createOscillator(),gain=ctx.createGain(),stereo=ctx.createStereoPanner?.();
      osc.type=tone;osc.frequency.setValueAtTime(freq,start);
      osc.frequency.exponentialRampToValueAtTime(end,start+duration*.76);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(amplitude,start+Math.min(.024,duration/6));
      gain.gain.exponentialRampToValueAtTime(.00001,start+duration);
      if(stereo){stereo.pan.value=pan;osc.connect(gain).connect(stereo).connect(master);}
      else osc.connect(gain).connect(master);
      osc.start(start);osc.stop(start+duration+.02);
    }
    return {ctx,master,wind,river,rain,note};
  }
  const water=()=>['Kroje','Ura'].includes(scene);
  const church=()=>['Kisha','Manastire'].includes(scene);
  const hush=()=>document.hidden||Array.from(document.querySelectorAll('audio,video')).some(m=>!m.paused&&!m.ended&&!m.muted&&m.volume>0);
  function mix(){
    if(!engine)return;
    const {ctx,master,wind,river,rain}=engine,t=ctx.currentTime;
    const target=(a,v,s=.8)=>a.setTargetAtTime(v,t,s);
    target(master.gain,on&&!hush()?.27:0,.09);
    target(wind,.13+Math.min(.24,speed*.005)+(storm?.09:0));
    target(river,water()?.22:church()?.027:.048);
    target(rain,storm?.19:wet?.113:0);
  }
  function tick(){
    if(!engine||!on||hush()||engine.ctx.state!=='running')return;
    const {ctx,note}=engine,t=ctx.currentTime;
    if(church()&&t>=nextBell&&t-lastBell>6){
      lastBell=t;nextBell=t+chance(26,49);
      for(const [ratio,gain] of [[.5,.025],[1,.064],[1.2,.014],[2.02,.031],[2.73,.012],[3.09,.009]]){
        note(t,ratio*394,ratio*393,'sine',6/Math.sqrt(ratio),gain,-.26);
      }
    }
    if(!wet&&!snow&&!night&&t>=nextBird){
      nextBird=t+chance(4,13);
      const pan=chance(-.82,.82),freq=chance(1720,2480);
      for(let j=0;j<3;j++)note(t+j*.147,freq*(j===1?1.32:.94),freq*(j===1?.88:1.36),'sine',chance(.12,.21),.027,pan);
    }
    if((wet||water())&&Math.random()<.56){
      const f=chance(520,1240);note(t,f,f*1.55,'sine',chance(.045,.11),water()?.022:.014,chance(-.9,.9));
    }
  }
  let timer;
  async function enable(){
    if(busy||on)return;
    busy=true;
    try{
      engine??=create();await engine.ctx.resume();
      on=true;suspended=false;
      nextBird=engine.ctx.currentTime+.9;
      timer=setInterval(tick,275);mix();tick();
    }catch{
      on=false;await engine?.ctx.close().catch(()=>{});engine=null;
    }finally{busy=false;ui();}
  }
  function disable(){
    on=false;clearInterval(timer);mix();ui();
    const previous=engine;engine=null;
    if(previous)setTimeout(()=>previous.ctx.close().catch(()=>{}),420);
  }
  button.addEventListener('click',()=>{if(on)disable();else enable();});
  addEventListener('vk-place',e=>{
    scene=e.detail?.cat||'';
    if(church())nextBell=0;
    mix();tick();
  });
  function weather(mode,dark){
    wet=['rain','storm'].includes(mode);storm=mode==='storm';snow=mode==='snow';night=dark;
    mix();
  }
  function observed(c){
    if(!c)return;
    const code=Number(c.weather_code);
    speed=Math.max(0,Number(c.wind_speed_10m)||0);
    weather(code>=95?'storm':c.snowfall>0||[71,73,75,77,85,86].includes(code)?'snow':c.rain>0||c.showers>0||code>=51&&code<=67||code>=80&&code<=82?'rain':'',c.is_day===0);
  }
  try{
    const last=JSON.parse(localStorage.getItem('vkLastWeather'));
    if(last&&Date.now()-last.at<60*60*1000)observed(last.current);
  }catch{}
  const hero=document.getElementById('hero');
  if(hero?.dataset.weather)weather(hero.dataset.weather,hero.classList.contains('weather-night'));
  addEventListener('vk-weather',e=>weather(e.detail.mode,e.detail.night));
  addEventListener('vk-snow-data',e=>observed(e.detail?.current));
  for(const event of ['play','pause','ended','volumechange','emptied'])document.addEventListener(event,mix,true);
  document.addEventListener('visibilitychange',()=>{
    if(!on||!engine)return;
    if(document.hidden){suspended=true;engine.ctx.suspend().catch(()=>{});}
    else if(suspended){suspended=false;engine.ctx.resume().catch(disable);}
    mix();
  });
  addEventListener('pagehide',disable);
})();
