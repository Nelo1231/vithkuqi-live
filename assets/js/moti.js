(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const hero=$('hero'), canvas=$('reshje'), status=$('motiSot'), toggle=$('motiEfekt'), settings=$('weatherSwitch');
  if(!hero||!canvas||!status||!toggle) return;
  const ctx=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=document.documentElement.dataset.compact==='1';
  const demo=new URLSearchParams(location.search).get('moti');
  const url='https://api.open-meteo.com/v1/forecast?latitude=40.52458&longitude=20.58279&current=temperature_2m,weather_code,rain,showers,snowfall,cloud_cover,wind_speed_10m,wind_direction_10m,is_day&timezone=Europe%2FTirane&hourly=snow_depth,snowfall,rain,showers&forecast_days=1';
  const air=document.createElement('div'), mist=document.createElement('canvas');
  air.className='vk-air';
  air.setAttribute('aria-hidden','true');
  air.append(mist);
  // Shtresa mbetet te ekrani edhe kur lexohet arkivi më poshtë.
  const sky=document.createElement('div');
  sky.className='vk-weather-layer';
  sky.setAttribute('aria-hidden','true');
  sky.append(air,canvas);
  document.body.append(sky);
  let weatherDirection=255;
  let enabled=true, mode='', night=window.VKLight.now().phase==='night', clouds=0, cloudCover=0, sun=75;
  let frame=0, last=0, wind=0, intensity=1, w=0, h=0, depth=0, drops=[], gust=0;
  const wet=()=>['snow','rain','storm'].includes(mode);
  try {enabled=localStorage.getItem('vkWeather')!=='off';}catch{}

  // A seamless bank of mist is generated once. Only the compositor moves it.
  function vapour(){
    const W=compact?384:768,H=W/4;
    if(mist.width===W)return;
    const c=mist.getContext('2d'); if(!c)return;
    mist.width=W;mist.height=H;
    const pixels=c.createImageData(W,H),cloud=new Float32Array(W*H);
    const ease=t=>t*t*(3-2*t);
    const mix=(a,b,t)=>a+(b-a)*t;
    for(let layer=0;layer<7;layer++){
      const cols=5<<layer,rows=3<<layer;
      const field=Float32Array.from({length:cols*(rows+1)},()=>Math.random()-.5);
      for(let y=0;y<H;y++){
        const v=y/H*rows,j=Math.floor(v)*cols,fy=ease(v%1);
        for(let x=0;x<W;x++){
          const u=x/W*cols,k=j+Math.floor(u),n=j+(Math.floor(u)+1)%cols,fx=ease(u%1);
          cloud[y*W+x]+=mix(mix(field[k],field[n],fx),mix(field[k+cols],field[n+cols],fx),fy)*.58**layer;
        }
      }
    }
    for(let i=0;i<cloud.length;i++){
      const a=cloud[i], k=i*4, y=Math.floor(i/W)/H;
      pixels.data[k]=208+a*52;
      pixels.data[k+1]=221+a*43;
      pixels.data[k+2]=231+a*35;
      pixels.data[k+3]=Math.max(0,.44+a*1.3)*230*(1-ease(y));
    }
    c.putImageData(pixels,0,0);
  }

  function resize(){
    dirty=true;w=sky.clientWidth;h=sky.clientHeight;
    ripples.length=0;
    if(!w||!h||!ctx||!wet()||!enabled||motion.matches)return;
    const ratio=Math.min(devicePixelRatio||1,compact?1.25:2,3840/w,2160/h,Math.sqrt((compact?1100000:4200000)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const base=Math.min(compact?112:400,Math.max(42,w*h*(compact?.7:1)/(mode==='snow'?3150:2600)));
    const count=Math.min(compact?225:850,Math.round(base*intensity));
    drops=Array.from({length:count},()=>({
      x:Math.random()*w,y:Math.random()*h,z:.22+.78*Math.random()**1.65,
      phase:Math.random()*Math.PI*2,flutter:Math.random()+.6,
      mass:.68+Math.random()*.62,kind:Math.floor(Math.random()*4)
    })).sort((a,b)=>a.z-b.z);
  }
  // Tekstura të vogla të parapërgatitura për tri thellësi fokusi.
  function sprite(width,height,paint){
    const tile=document.createElement('canvas');
    tile.width=width;tile.height=height;
    const c=tile.getContext('2d');
    if(c)paint(c);
    return tile;
  }
  const flakes=Array.from({length:6},(_,i)=>sprite(64,64,c=>{
    const blur=i===5,far=i===4;
    const g=c.createRadialGradient(30,29,0,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(blur?.24:.42,blur?'#f8fdffad':'#f7fbfff2');
    g.addColorStop(.69,blur?'#e2f3ff44':'#e2f3ff88');g.addColorStop(1,'#d4eeff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
    if(blur||far)return;
    c.translate(32,32);c.rotate(i*1.78);c.fillStyle='#fbfdffed';
    c.shadowColor='#ecf7ff';c.shadowBlur=3;
    for(let n=0;n<9;n++){
      c.rotate(2.4);
      c.beginPath();c.ellipse(9+6*Math.sin(n*1.7+i),0,10,4+n%4,.38,0,Math.PI*2);c.fill();
    }
  }));
  const streak=sprite(16,96,c=>{
    const g=c.createLinearGradient(0,0,0,96);
    for(const [p,v] of [[0,'#def3ff00'],[.5,'#d9eeff99'],[.91,'#effafff5'],[1,'#d0efff00']])g.addColorStop(p,v);
    c.fillStyle=g;c.shadowColor='#b3d8ff';c.shadowBlur=3;
    c.beginPath();c.moveTo(7,0);c.lineTo(9,0);c.lineTo(12,92);c.quadraticCurveTo(8,100,4,92);c.fill();
  });
  const bead=sprite(48,48,c=>{
    const g=c.createRadialGradient(19,16,2,24,24,22);
    for(const [p,v] of [[0,'#edfaffaa'],[.36,'#6a93ab33'],[.71,'#15304399'],[.9,'#c6e7f9aa'],[1,'#e8fbff00']])g.addColorStop(p,v);
    c.fillStyle=g;c.fillRect(0,0,48,48);c.fillStyle='#fff';
    c.beginPath();c.ellipse(15,13,6,3,-.55,0,Math.PI*2);c.fill();
    c.beginPath();c.arc(30,36,3,0,Math.PI*2);c.fill();
  });

  // Një profil për skajet e ekspozuara. Maskat qëndrojnë jashtë DOM-it.
  const title=$('heroTitle');
  let edges=[],dirty=true,coverVisible=true;
  const invalidate=()=>{dirty=true;};
  new MutationObserver(invalidate).observe(hero,{attributes:true,attributeFilter:['data-festa','data-fit']});
  const overHero=new IntersectionObserver(([entry])=>{coverVisible=entry.isIntersecting;});
  overHero.observe(hero);
  const sizes=new ResizeObserver(invalidate);
  for(const node of [hero,title,hero.querySelector('.atlas-launch')])if(node)sizes.observe(node);
  if(title)new MutationObserver(invalidate).observe(title,{childList:true,characterData:true,subtree:true});
  new MutationObserver(invalidate).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
  document.fonts?.addEventListener('loadingdone',invalidate);
  const grain=n=>{const r=Math.sin(n*127.1+311.7)*43758.5453;return r-Math.floor(r);};
  function capture(node,isTitle){
    if(!node)return;
    const box=node.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const W=Math.ceil(box.width),H=Math.ceil(box.height),pad=20;
    const surface=document.createElement('canvas');
    surface.width=W;surface.height=H+pad*2;
    const c=surface.getContext('2d',{willReadFrequently:true});
    if(!c)return;
    if(isTitle){
      // Matja e veçantë e secilit fragment ruan edhe vijat e fundit.
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      const range=document.createRange();
      for(let text=walker.nextNode();text;text=walker.nextNode()){
        if(!text.data.trim())continue;
        const style=getComputedStyle(text.parentElement);
        c.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
        c.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
        range.selectNodeContents(text);
        const metrics=c.measureText(text.data),r=range.getBoundingClientRect();
        const baseline=r.top-box.top+pad+(r.height+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2;
        if(!Number.isFinite(baseline)||!metrics.width)continue;
        c.save();c.translate(r.left-box.left,baseline);c.scale(r.width/metrics.width,1);
        c.fillText(text.data,0,0);c.restore();
      }
    }else{
      const r=H*.5;c.beginPath();c.moveTo(r,pad);
      c.arcTo(W,pad,W,pad+H,r);c.arcTo(W,pad+H,0,pad+H,r);
      c.arcTo(0,pad+H,0,pad,r);c.arcTo(0,pad,W,pad,r);c.fill();
    }
    const rgba=c.getImageData(0,0,W,surface.height).data;
    const top=new Float32Array(W),base=new Float32Array(W),load=new Float32Array(W),beads=[];
    for(let x=0;x<W;x++){
      for(let j=x*4+3,y=0;j<rgba.length;y++,j+=4*W){
        if(rgba[j]<112)continue;
        if(!top[x])top[x]=y;
        base[x]=y;
      }
    }
    const peak=isTitle?Math.min(10,Math.max(4,H*.081)):4.7;
    const covered=isTitle&&hero.dataset.festa==='Viti i Ri'?parseFloat(getComputedStyle(node).fontSize)*.63:0;
    let previous=-20;
    for(let x=1;x<W-1;x++){
      if(!top[x])continue;
      const slope=Math.max(Math.abs(top[x-1]-top[x]),Math.abs(top[x]-top[x+1]));
      load[x]=slope>=3||x<covered?0:peak*(.66+.18*Math.sin(x*.18)+.17*Math.sin(x*.052)+.15*grain(x))/(1+.36*slope);
      if(x-previous>(isTitle?14:24)&&Math.abs(base[x-1]-base[x+1])<=3&&grain(x+3)>.57){
        beads.push({x,y:base[x],r:.85+grain(x)*1.45,phase:grain(x-2)});previous=x;
      }
    }
    // E njëjta sipërfaqe tani shërben si teksturë e vogël për shtresën e borës.
    surface.width=W*2;surface.height=(H+2*pad)*2;c.scale(2,2);
    edges.push({node,W,H,pad,surface,c,peak,top,load,beads,built:-1});
  }
  function frost(e,level){
    const {c,W,H,load,top,pad}=e;
    const thin=H<90;
    c.clearRect(0,0,W,H+2*pad);
    c.lineCap='round';
    for(let pass=0;pass<3;pass++){
      c.strokeStyle=['#25547770','#c2dced','#f8fdff'][pass];
      c.lineWidth=(thin?[1.65,2.35,1.7]:[2,2.6,2.1])[pass];
      c.beginPath();
      for(let i=1;i<W-1;i++){
        const d=load[i]*level;
        if(d<.55)continue;
        const y=top[i],hang=grain(i+47);
        c.moveTo(i,y+(pass===0?(thin?1:1.65):pass===1?.65+hang*.55:-d*.32));
        c.lineTo(i,y-(pass===0?0:pass===1?d*.68:d));
      }
      c.stroke();
    }
    c.fillStyle='#ffffffed';
    for(let x=1;x<W-1;x+=2){
      if(load[x]*level<1||grain(x+11)<.52)continue;
      c.beginPath();c.arc(x,top[x]-load[x]*level-.75,grain(x-7)*1.05+.32,0,2*Math.PI);c.fill();
    }
  }
  function droplets(edge,now){
    for(const b of edge.beads){
      const phase=(b.phase+now*(.00014+.00014*b.phase)*intensity)%1;
      const t=Math.max(0,(phase-.945)*3.3);
      const r=b.r*(.45+Math.min(.55,phase*.8));
      const y=b.y+r*phase+460*t*t,x=b.x+t*t*gust;
      ctx.globalAlpha=.9*(1-t*4.5);
      const ry=r*(1+phase*.37+t*2);
      ctx.drawImage(bead,x-r,y-ry,r*2,ry*2);
    }
  }
  function cover(now,snow){
    if(!coverVisible)return [];
    if(dirty){
      edges=[];capture(title,true);capture(hero.querySelector('.atlas-launch'),false);dirty=false;
    }
    for(const e of edges){
      const rect=e.node.getBoundingClientRect();
      e.x=rect.left;e.y=rect.top-e.pad;e.visible=rect.height&&rect.bottom>-25&&rect.top<h+18&&Math.abs(rect.width-e.W)<2;
      if(!e.visible)continue;
      ctx.save();ctx.translate(e.x,e.y);
      if(snow){
        const stage=Math.round(Math.min(1,.38+depth*.059)*20);
        if(e.built!==stage){frost(e,stage/20);e.built=stage;}
        ctx.drawImage(e.surface,0,0,e.W,e.H+2*e.pad);
      }else droplets(e,now);
      ctx.restore();
    }
    return edges;
  }
  function snowBank(dt){
    depth=Math.min(Math.min(w<760?15:27,h*.042),depth+.56*dt*intensity);
    if(depth<.25)return;
    for(let layer=0;layer<2;layer++){
      const g=ctx.createLinearGradient(0,h-depth*(layer?.72:1.14),0,h);
      g.addColorStop(0,'#fff');g.addColorStop(.32,layer?'#f6fbff':'#deedf8');g.addColorStop(1,layer?'#bcd3e7':'#7296b8');
      ctx.globalAlpha=Math.min(.92,depth*.29);ctx.fillStyle=g;
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<w+2;x+=2){
        const u=x+layer*385;
        const bank=.86+.22*Math.sin(u*.013)+.11*Math.cos(u*.048)+.06*Math.sin(u*.12)+.042*grain(u);
        ctx.lineTo(x,h-depth*bank*(layer?.62:1));
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#ffffffe3';ctx.lineWidth=.85;ctx.stroke();
    }
  }
  // Profil i butë i pellgut. Goditjet në sipërfaqe lënë valë dhe pikla.
  const ripples=[];
  function surface(x,t){
    return h-depth*(.82+.11*Math.sin(x*.018+t*.65)+.08*Math.cos(x*.047-t*.8))+
      .55*Math.cos(x*.14+t*3)+.38*Math.sin(t*5-x*.23);
  }
  function impact(x,now,z){
    if(ripples.length>=Math.min(74,Math.ceil(w/24)) || z<.45 || Math.random()>.42)return;
    ripples.push({x,born:now,z,velocity:55+80*z,span:9+Math.random()*14});
  }
  function puddle(now){
    const t=now*.001;
    const g=ctx.createLinearGradient(0,h-depth*1.15,0,h);
    g.addColorStop(0,'#b7e2f6ab');
    g.addColorStop(.24,'#83c0d892');
    g.addColorStop(.58,'#427c9785');
    g.addColorStop(1,'#183744d6');
    ctx.fillStyle=g;ctx.globalAlpha=.86;
    ctx.beginPath();
    for(let x=0;x<=w+4;x+=4)ctx.lineTo(x,surface(x,t));
    ctx.strokeStyle='#cbf0ffa1';ctx.lineWidth=1.2;ctx.stroke();
    ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill();
    for(let i=ripples.length-1;i>=0;i--){
      const s=ripples[i], age=(now-s.born)*.001;
      if(age>.62){ripples.splice(i,1);continue;}
      const at=surface(s.x,t)+Math.min(5,depth*.25), progress=age/.62;
      ctx.globalAlpha=.68*(1-progress)**1.5;
      ctx.strokeStyle='#e1f8ff';ctx.lineWidth=.9;
      ctx.beginPath();
      ctx.ellipse(s.x,at,progress*s.span*1.8,progress*3+.2,0,0,2*Math.PI);
      ctx.stroke();
      // Rënia pas kërcimit ndjek një parabolë me përshpejtim konstant.
      for(const side of [-1,1]){
        const y=at-age*s.velocity*(side<0 ? .81:1)+365*age*age;
        if(y>=at)continue;
        ctx.beginPath();ctx.fillStyle='#e7faff';
        ctx.arc(s.x+side*s.span*age*2,y,.45+s.z*.95,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<(compact?32:w*h>2200000?30:15))return;
    const dt=Math.min(.07,(now-last)/1000);last=now;
    if(!w||!h)return;
    const snow=mode==='snow';
    ctx.clearRect(0,0,w,h);
    if(!snow)depth=Math.min(w<760?11:19,depth+.65*dt*intensity);
    const drift=gust*(1+.16*Math.sin(now/1700)+.08*Math.sin(now/370));
    ctx.lineCap='round';
    const ledges=cover(now,snow);
    for(const p of drops){
      const z=p.z;
      const sway=Math.sin(now*.001*p.flutter+p.phase);
      const eddy=Math.sin(p.y*.009+now*.00084)+.65*Math.cos(p.x*.007-now*.0012);
      const speed=snow?(18+78*z)*p.mass+5*sway:190+810*z*p.mass;
      const dx=snow?(drift*.58+26*sway+17*eddy)*z:drift*(z+.18)+eddy*6;
      const from=p.y;
      p.y+=dt*speed;
      p.x+=dt*dx;
      // Grimcat e planit të mesëm prekin skajin, ato më afër kalojnë përpara.
      if(z>.32&&z<.84&&window.VKLand?.(p.x,from,p.y)){p.y=-26;p.x=Math.random()*w;continue}
      if(z>.32&&z<.84)for(const e of ledges){
        if(!e.visible||p.x<e.x||p.x>=e.x+e.W)continue;
        const i=Math.floor(p.x-e.x),y=e.y+e.top[i];
        if(!e.top[i]||from>y||p.y<y)continue;
        if(snow){
          if(e.load[i]>0){e.load[i]=Math.min(e.peak*1.45,e.load[i]+.62);e.built=-1;}
        }
        p.y=-26;p.x=Math.random()*w;break;
      }
      if(p.y>=(snow?h-depth*.78:surface(p.x,now*.001))){
        if(!snow)impact(p.x,now,z);
        p.y=-26;p.x=Math.random()*w;
      }
      if(p.x>w+12)p.x=-12;
      if(p.x< -12)p.x=w+12;
      const fade=w<700 ? .69-.24*p.y/h : .47+.26*Math.abs(2*p.x/w-1);
      if(snow){
        const near=z>.91;
        const r=(1+4.4*z*z)*p.mass*(near?1.94:1);
        const ry=r*(near?1:.84+.16*sway);
        ctx.globalAlpha=fade*(.58+z*.59)*(near?.5:1)*(.9+.1*sway);
        const tile=flakes[near?5:z<.46?4:p.kind];
        if(z<.46||near)ctx.drawImage(tile,p.x-r,p.y-ry,r*2,ry*2);
        else{
          ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.phase+sway*1.4);
          ctx.drawImage(tile,-r,-ry,r*2,ry*2);ctx.restore();
        }
      }else{
        const length=(.014+.014*z)*Math.hypot(speed,dx);
        const width=(1.48+2.35*z*z)*p.mass;
        ctx.globalAlpha=fade*(.29+.46*z)*(.93+.07*sway);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-Math.atan2(dx,speed));
        ctx.drawImage(streak,-width/2,-length,width,length);
        ctx.restore();
      }
    }
    if(snow)snowBank(dt);else puddle(now);
    ctx.globalAlpha=1;
  }
  function sync(){
    cancelAnimationFrame(frame);
    toggle.hidden=false;
    toggle.textContent=enabled?'Fik efektet':'Ndiz efektet';
    toggle.setAttribute('aria-pressed',String(enabled));
    if(settings){
      settings.setAttribute('aria-checked',String(enabled));
      const label=settings.querySelector('span');
      if(label)label.textContent=enabled?'Aktiv':'Joaktiv';
    }
    window.dispatchEvent(new CustomEvent('vk-weather',{detail:{enabled,mode,night,cloudCover,wind,intensity,direction:weatherDirection}}));
    const on=enabled&&!!mode;
    const visible=!document.body.classList.contains('lock')&&!document.hidden;
    sky.dataset.weather=on?mode:'';
    sky.classList.toggle('weather-night',on&&night);
    hero.dataset.weather=on?mode:'';
    hero.classList.toggle('weather-night',on&&night);
    air.hidden=!on;
    air.style.animationPlayState=visible?'running':'paused';
    if(on){
      if(clouds>0&&(!window.VKPrecipitation||mode==='fog'))vapour();
      mist.style.opacity=String(window.VKPrecipitation&&mode!=='fog'?0:clouds);
      mist.style.animationDuration=Math.max(26,89-wind*2.1)+'s';
      mist.style.animationDirection=gust<0?'reverse':'normal';
      air.style.setProperty('--sun',sun+'%');
    }
    if(!on||!ctx||!wet()||motion.matches){
      depth=0;ripples.length=0;edges=[];dirty=true;canvas.width=canvas.height=1;drops=[];
    }else if(visible){
      if(!drops.length)resize();
      last=performance.now();
      frame=requestAnimationFrame(draw);
    }
  }

  const names={snow:'Borë',rain:'Shi',storm:'Stuhi',fog:'Mjegull',clear:'Kthjellët',cloud:'Vranët',night:'Natë e kthjellët'};
  const kinds={bore:'snow',shi:'rain',stuhi:'storm',mjegull:'fog',diell:'clear',re:'cloud',nate:'night'};
  const signs={
    snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
    rain:'M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 4 4 0 1 1 1 7H5M8 17l-2 4m7-4-2 4m7-4-2 4',
    storm:'M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 4 4 0 1 1 1 7M13 11l-4 6h5l-3 5',
    cloud:'M6 18A5 5 0 1 1 6 8a6 6 0 0 1 11.5 1A4.5 4.5 0 0 1 18 18H6',
    fog:'M4 7h16M2 12h16M6 17h16',
    clear:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    night:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z'
  };
  function show(kind,label){
    if(mode!==kind){dirty=true;depth=kind==='snow'?1:(kind==='rain'||kind==='storm')?3:0;drops=[];}
    mode=kind;
    status.textContent=label;
    if(signs[kind]){
      const icon=document.querySelector('#weatherButton svg:first-child');
      icon?.querySelector('path')?.setAttribute('d',signs[kind]);
      icon?.querySelectorAll('path:not(:first-child)').forEach(path=>path.remove());
    }
    sync();
  }
  function weather(c,stale=''){
    const code=c.weather_code;
    if(!Number.isFinite(c.temperature_2m)||!Number.isFinite(code))throw Error();
    const snow=c.snowfall>0||[71,73,75,77,85,86].includes(code);
    const rain=c.rain>0||c.showers>0||code>=51&&code<=67||code>=80&&code<=82;
    night=window.VKLight.now().altitude<0;
    cloudCover=(c.cloud_cover??(code?70:0))/100;
    weatherDirection=c.wind_direction_10m??255;
    wind=Math.max(0,c.wind_speed_10m||0);
    gust=-Math.sin((c.wind_direction_10m??255)*Math.PI/180)*Math.min(wind,55)*4;
    intensity=window.VKPrecipitation?.(c)??1;
    const kind=snow?'snow':code>=95?'storm':rain?'rain':[45,48].includes(code)?'fog':code>=2?'cloud':night?'night':'clear';
    clouds=kind==='fog'? .72:Math.min(.56,Math.max(0,(c.cloud_cover??(code?70:0))*.0056))*(night? .44:1);
    sun=70+Math.max(0,Math.min(1,(Number(c.time?.slice(11,13)||12)-6)/13))*22;
    const label=code===1?'Kryesisht kthjellët':code===2?'Pjesërisht me re':names[kind];
    status.title=(stale?'Leximi i fundit':'Vithkuq')+' · '+(c.time||'').slice(11,16)+' · Era '+Math.round(wind)+' km/h';
    drops=[];
    show(kind,(stale||'Vithkuq')+' · '+Math.round(c.temperature_2m)+' °C · '+label);
  }
  // Open-Meteo raporton trashësinë në metra në çastin e matjes dhe
  // reshjet e borës në cm për orën para secilës vulë kohore lokale.
  const degrees=$('degrees');
  const snowLabel=document.createElement('span');
  snowLabel.id='vkSnowToday';
  snowLabel.translate=false;
  snowLabel.setAttribute('aria-hidden','true');
  const weatherReadout=document.createElement('span');
  weatherReadout.className='vk-weather-readout';
  degrees.replaceWith(weatherReadout);
  weatherReadout.append(degrees,snowLabel);
  const scrollLabel=snowLabel.cloneNode(false);
  scrollLabel.id='vkSnowScroll';
  document.body.append(scrollLabel);
  const snowPanel=document.createElement('span');
  snowPanel.className='vk-snow-data';
  snowPanel.id='vkSnowDetails';
  $('weatherButton').setAttribute('aria-describedby',snowPanel.id);
  status.after(snowPanel);
  function reading(label){
    const row=document.createElement('span'),name=document.createElement('span'),value=document.createElement('strong');
    name.textContent=label;
    value.translate=false;
    row.append(name,value);
    snowPanel.append(row);
    return value;
  }
  const wetDay=reading('Shi i rënë sot'),daily=reading('Borë e rënë sot'),ground=reading('Shtresa në tokë');
  const note=document.createElement('small');
  snowPanel.append(note);
  const localDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane'}).format(new Date());
  let dateOfReading='';
  const valid=x=>Number.isFinite(x)&&x>=0;
  function snowData(data){
    const now=data?.current?.time,hourly=data?.hourly;
    dateOfReading=localDay();
    let total=null,mm=null,depthCm=null,until='';
    if(typeof now==='string'&&Array.isArray(hourly?.time)){
      const day=now.slice(0,10);
      const done=hourly.time.map((t,i)=>({t,i})).filter(({t})=>typeof t==='string'&&t.startsWith(day+'T')&&t<=now);
      const end=done.at(-1);
      if(end && end.t.slice(11,13)===now.slice(11,13)){
        until=end.t.slice(11,16);
        const metres=hourly.snow_depth?.[end.i];
        if(valid(metres))depthCm=metres*100;
        // Mos përfshi intervalin 23:00–00:00 të ditës së djeshme,
        // orën në vazhdim ose një parashikim për më vonë.
        const hours=done.filter(({t})=>t>day+'T00:00');
        const complete=hours.length>0&&done[0].t.endsWith('T00:00');
        if(complete&&hours.every(({i})=>valid(hourly.rain?.[i])&&valid(hourly.showers?.[i]))){
          mm=hours.reduce((sum,{i})=>sum+hourly.rain[i]+hourly.showers[i],0);
        }
        if(complete&&hours.every(({i})=>valid(hourly.snowfall?.[i]))){
          total=hours.reduce((sum,{i})=>sum+hourly.snowfall[i],0);
        }
      }
    }
    const badges=[];
    for(const [el,value,unit,icon] of [[wetDay,mm,'mm','☂'],[daily,total,'cm','❄'],[ground,depthCm,'cm','']]){
      el.parentElement.hidden=!(value>0);
      el.textContent=value>0?((value<.05?'<0,1':value.toLocaleString('sq-AL',{maximumFractionDigits:1}))+' '+unit):'';
      if(icon&&value>0)badges.push(icon+'\u00a0'+el.textContent.replace(' ','\u00a0'));
    }
    snowPanel.hidden=!(total>0||mm>0||depthCm>0);
    note.textContent=snowPanel.hidden?'':'Vlerësim deri në orën '+until+' · Vithkuq';
    snowLabel.hidden=scrollLabel.hidden=!badges.length;
    snowLabel.textContent=scrollLabel.textContent=badges.join('  ');
    snowLabel.title=badges.join(' · ');
  }
  snowData(null);
  window.addEventListener('vk-snow-data',e=>snowData(e.detail));
  let loading=false,received=0;
  async function refresh(){
    if(loading)return;
    loading=true;
    try{
      const request=window.VKFirstWeather;
      window.VKFirstWeather=null;
      const data=await (request||window.VKForecast?.()||fetch(url).then(r=>r.json()));
      if(!data?.current)throw Error();
      const current=data.current;
      window.dispatchEvent(new CustomEvent('vk-snow-data',{detail:data}));
      weather(current);
      received=Date.now();
      try{localStorage.setItem('vkLastWeather',JSON.stringify({at:received,current,hourly:data.hourly}));}catch{}
    }catch{
      try{
        const previous=JSON.parse(localStorage.getItem('vkLastWeather'));
        const age=Date.now()-previous.at;
        if(age>=0&&age<3600000){
          const day=localDay();
          snowData(previous.current?.time?.startsWith(day+'T')?previous:null);
          weather(previous.current,'Leximi i fundit në '+new Date(previous.at).toLocaleTimeString('sq-AL',{timeZone:'Europe/Tirane',hour:'2-digit',minute:'2-digit'}));
          return;
        }
      }catch{}
      snowData(null);status.title='';show('','Moti në Vithkuq nuk u ngarkua');
    }finally{loading=false;}
  }
  function change(){
    enabled=!enabled;
    try{localStorage.setItem('vkWeather',enabled?'on':'off');}catch{}
    sync();
  }
  toggle.onclick=change;
  if(settings)settings.onclick=change;
  addEventListener('storage',e=>{if(e.key==='vkWeather'){enabled=e.newValue!=='off';sync();}});
  new ResizeObserver(resize).observe(sky);
  let locked=document.body.classList.contains('lock');
  new MutationObserver(()=>{
    const next=document.body.classList.contains('lock');
    if(locked!==next){locked=next;sync()}
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  resize();
  sync();
  if(Object.hasOwn(kinds,demo)){
    night=window.VKLight.now().altitude<0;cloudCover=demo==='nate'||demo==='diell'?0:.87;gust=demo==='stuhi'?175:48;wind=12;
    clouds=demo==='mjegull'? .72:demo==='nate'?0:demo==='diell'? .06:.49;
    intensity=demo==='stuhi'?1.55:1;
    show(kinds[demo],'Provë · '+names[kinds[demo]]);
  }else{
    const checkDate=()=>{
      if(!document.hidden&&dateOfReading!==localDay()){
        snowData(null);
        refresh();
      }
    };
    function applySaved(){
      const saved=window.VKFreshWeather?.();
      if(!saved)return false;
      if(saved.at>received){
        received=saved.at;
        weather(saved.current);
        snowData(saved.current.time?.startsWith(localDay()+'T')?saved:null);
      }
      return true;
    }
    const cached=applySaved();
    const initial=cached?Promise.resolve():refresh();
    const update=()=>{if(!document.hidden&&!applySaved())refresh()};
    addEventListener('storage',e=>{if(e.key==='vkLastWeather')applySaved()});
    document.addEventListener('visibilitychange',update);
    // Pa matje të ruajtur, mos e blloko faqen në një rrjet të ngadaltë.
    if(enabled&&!cached)window.VKWeatherReady=Promise.race([initial,new Promise(done=>setTimeout(done,280))]);
    setInterval(update,60000);addEventListener('online',update);
    setInterval(checkDate,60000);
    document.addEventListener('visibilitychange',checkDate);
  }
})();
