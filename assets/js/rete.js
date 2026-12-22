// Re mbi reliev. Raporti i mbulimit dhe era merren për Vithkuqin.
// Vendosja e secilës re është një ilustrim, jo imazh satelitor meteorologjik.
(()=>{
 'use strict';
 const byId=id=>document.getElementById(id);
 const page=byId('pageWeather'),family=page||byId('familyWeather');
 const stage=family||byId('stage'), map=family||byId('map'), mountains=family?Object.assign(document.createElement('div'),{hidden:true}):byId('mountains');
 if(!map||!stage||!mountains)return;
 const sky=document.createElement('div');
 sky.className='vk-clouds';
 sky.setAttribute('aria-hidden','true');
 sky.hidden=true;
 const bearing=byId('north3D');
 const endpoint='https://api.open-meteo.com/v1/forecast?latitude=40.52458&longitude=20.58279&current=temperature_2m,weather_code,rain,showers,snowfall,cloud_cover,wind_speed_10m,wind_direction_10m,is_day&timezone=Europe%2FTirane&hourly=snow_depth,snowfall,rain,showers&forecast_days=1';
 const ttl=900000;
 const compact=innerWidth<760||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4||navigator.connection?.saveData;
 // Shndërrim vizual nga sasia gjatë intervalit. Bora raportohet në cm, shiu në mm.
 function strength(c){
   if(!c)return 0;
   const code=c.weather_code,flake=c.snowfall>0||[71,73,75,77,85,86].includes(code);
   const amount=flake?Number(c.snowfall):(Number(c.rain)||0)+(Number(c.showers)||0);
   if(amount>0){
     const rate=amount*3600/(c.interval>0?c.interval:900);
     return Math.min(2.3,.22+.86*Math.log1p(rate/(flake?.65:1.5)));
   }
   if([51,56,61,66,71,77,80,85].includes(code))return .46;
   if([55,65,67,75,82,86,96,99].includes(code))return 1.85;
   return 1;
 }
 window.VKPrecipitation=strength;
 let power=1;
 let weather=null,lastRead=0,pending=false,enabled=true;
 try{enabled=localStorage.getItem('vkWeather')!=='off';}catch{}
 let seed=624193;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const clamp=v=>Math.min(1,Math.max(0,v));
 const smooth=v=>v*v*(3-2*v);
 const mix=(a,b,t)=>a+(b-a)*t;

 // Tri tekstura të qëndrueshme, me skaje të shpërndara në disa shkallë.
 // Pas vizatimit fillestar, punën e lëvizjes e bën përbërësi i shfletuesit.
 function texture(){
   const w=compact?196:300,h=Math.round(w*272/448), canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');if(!ctx)return '';
   const field=new Float32Array(w*h),raw=ctx.createImageData(w,h);
   for(let octave=0;octave<6;octave++){
     const size=w*.19/2**octave,step=Math.ceil(w/size)+1,gain=.59**octave;
     const noise=Float32Array.from({length:step*(Math.ceil(h/size)+1)},()=>rnd()-.5);
     for(let y=0;y<h;y++){
       const v=y/size,j=Math.floor(v)*step,fy=smooth(v%1);
       for(let x=0;x<w;x++){
         const t=x/size,k=j+Math.floor(t),fx=smooth(t%1);
         field[y*w+x]+=gain*mix(mix(noise[k],noise[k+1],fx),mix(noise[k+step],noise[k+step+1],fx),fy);
       }
     }
   }
   const alpha=new Float32Array(w*h);
   for(let y=0;y<h;y++){
     for(let x=0;x<w;x++){
       const i=y*w+x,u=2*x/w-1,v=2*y/h-1;
       const envelope=clamp(1-u*u-v*v);
       alpha[i]=smooth(clamp(envelope+.84*field[i]-.28))*smooth(clamp(envelope*2));
     }
   }
   for(let y=0;y<h;y++){
     for(let x=0;x<w;x++){
       const i=y*w+x,a=alpha[i];
       const shade=x>32&&y>22?alpha[i-22*w-32]*.42*(1-a):0;
       const strength=a+shade;
       if(!strength)continue;
       const light=clamp(.73+field[i]*.45+(y>12?alpha[i-12*w]-a:0)*.48);
       const lit=a/strength;
       raw.data[i*4]=mix(8,181+74*light,lit);
       raw.data[i*4+1]=mix(34,206+49*light,lit);
       raw.data[i*4+2]=mix(54,220+35*light,lit);
       raw.data[i*4+3]=strength*244;
     }
   }
   ctx.putImageData(raw,0,0);
   return canvas.toDataURL('image/png');
 }
 const bank=document.createElement('div');
 bank.className='vk-bank';
 sky.append(bank);
 const wet=document.createElement('canvas');
 sky.append(wet);
 const ctx=wet.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,snow=false,drift=0,last=0,particles=[];
 function paint(t){
   frame=requestAnimationFrame(paint);
   if(t-last<37)return;
   const dt=Math.min(.07,(t-last)/1000);last=t;
   const w=wet.width,h=wet.height;
   ctx.clearRect(0,0,w,h);
   for(const p of particles){
     const vx=drift*p.z+(snow?Math.sin(p.phase+t/1270)*18:0);
     const vy=snow?18+p.z*44:320+p.z*410;
     p.x+=vx*dt;p.y+=vy*dt;
     if(p.z<.84&&land(p.x,p.y-vy*dt,p.y)){p.x=rnd()*w;p.y=-24;continue}
     if(p.y>h+4){p.x=rnd()*w;p.y=-24;}
     if(p.x>w+20)p.x=-20;
     if(p.x<-20)p.x=w+20;
     ctx.beginPath();
     ctx.globalAlpha=p.z*(snow?.7:.33);
     if(snow){
       ctx.arc(p.x,p.y,.6+p.z*1.75,0,Math.PI*2);
       ctx.fill();
     }else{
       ctx.lineWidth=.53+p.z*.64;
       ctx.moveTo(p.x,p.y);
       ctx.lineTo(p.x+.025*vx,p.y+.025*vy);
       ctx.stroke();
     }
   }
 }
 function precipitation(w,h,dx){
   const code=weather?.weather_code;
   const flakes=weather?.snowfall>0||[71,73,75,77,85,86].includes(code);
   const rain=weather?.rain>0||weather?.showers>0||code>=51&&code<=67||code>=80&&code<=82||code>=95;
   wet.hidden=!!(page&&!document.body.classList.contains('lock'))||!ctx||!enabled||!weather||(!flakes&&!rain)||reduced.matches||document.hidden;
   if(wet.hidden){
     cancelAnimationFrame(frame);frame=0;
     return;
   }
   drift=dx*Math.min(175,weather.wind_speed_10m*(flakes?2:4));
   const count=Math.min(compact?195:380,Math.round(Math.min(170,Math.max(22,w*h/(flakes?11200:7500)))*power));
   if(wet.width!==w||wet.height!==h||flakes!==snow||particles.length!==count){
     wet.width=w;wet.height=h;snow=flakes;
     ctx.fillStyle='#f7fcff';ctx.strokeStyle='#dcf5ff';ctx.lineCap='round';
     particles=Array.from({length:count},()=>({x:rnd()*w,y:rnd()*h,z:.34+rnd()*.66,phase:rnd()*6.28}));
   }
   if(!frame){last=performance.now();frame=requestAnimationFrame(paint);}
 }
 reduced.addEventListener('change',arrange);
 let clouds=[];
 function makeClouds(){
   if(clouds.length)return;
   const total=compact?7:16,variants=reduced.matches?1:compact?2:3;
   const textures=[];
   // Ndaj gjenerimin në kuadro që klikimet dhe vizatimi i parë të mos presin.
   function fill(){
     if(textures.length>=variants)return;
     if(!enabled||!weather?.cloud_cover){if(!textures.length){bank.replaceChildren();clouds=[]}return}
     const index=textures.length;
     textures.push(texture());
     for(let i=index;i<clouds.length;i+=variants)clouds[i].node.style.backgroundImage='url("'+textures[index]+'")';
     if(index===0)for(let i=1;i<clouds.length;i++)clouds[i].node.style.backgroundImage=clouds[0].node.style.backgroundImage;
     if(textures.length<variants)requestAnimationFrame(fill);
   }
   for(let i=0;i<total;i++){
     const node=document.createElement('div');

     node.style.setProperty('--turn',(rnd()-.5)*46+'deg');
     bank.append(node);
     clouds.push({node,side:(((i*7)%total)/total-.5)*.94+(rnd()-.5)*.12,
       phase:(i*.618+.25)%1,size:.38+rnd()*.37,speed:.72+rnd()*.45});
   }
   requestAnimationFrame(fill);
 }
 let pane=null;
 function anchor(){
   if(!pane||!mountains.hidden)return;
   // Kompenso zhvendosjen e Leaflet pa lëvizur etiketat e hartës.
   const shift=pane.style.transform;
   if(!shift){sky.style.transform='none';return;}
   const {m41,m42}=new DOMMatrixReadOnly(shift);
   sky.style.transform='translate3d('+(-m41)+'px,'+(-m42)+'px,0)';
 }
 const pan=new MutationObserver(anchor);
 function mount(){
   if(family){if(!sky.isConnected)family.append(sky);arrange();return;}
   pan.disconnect();
   if(mountains.hidden){
     pane=map.querySelector('.leaflet-map-pane');
     if(!pane)return;
     pane.append(sky);
     pan.observe(pane,{attributes:true,attributeFilter:['style']});
     anchor();
   }else{
     sky.style.transform='none';
     mountains.insertBefore(sky,byId('pins3D'));
   }
   arrange();
 }
// Skajet e dukshme vizatohen në një shtresë të vetme, pa ndryshuar kartelat.
const rim=document.createElement('canvas');
rim.className='vk-rims';rim.setAttribute('aria-hidden','true');
const pen=rim.getContext('2d');
const targets='button,.btn,article,.card,.fig__card,.filters,.mode,#viewport,.person,.chip,.brand,.panel,.modal__sheet,.book,.sheet,.leaflet-control,.atlas-launch,.vkig-card,.sot-card,select,input,textarea';
let effect='',since=0,job=0,lastDraw=0,dirty=true,boxes=[],nextCheck=0;
function land(x,from,to){
  if(!effect||dirty)return false;
  for(const box of boxes){
    const left=box[0],top=box[1],length=box[2];
    if(from<=top&&to>=top&&x>=left&&x<=left+length)return true;
  }
  return false;
}
if(page)window.VKLand=land;
function mark(){dirty=true}
const visible=new Set();
const watcher=new IntersectionObserver(entries=>{
  for(const e of entries)e.isIntersecting?visible.add(e.target):visible.delete(e.target);
  mark();
},{rootMargin:'32px'});
function watch(node,on){
  if(node.nodeType!==1||node===rim)return;
  const track=el=>{if(on)watcher.observe(el);else{watcher.unobserve(el);visible.delete(el)}};
  if(node.matches(targets))track(node);
  node.querySelectorAll(targets).forEach(track);
}
const changes=new MutationObserver(records=>{
  for(const rec of records){
    rec.removedNodes.forEach(node=>watch(node,false));
    rec.addedNodes.forEach(node=>watch(node,true));
  }
});
let tracking=false;
function trackRims(on){
  if(tracking===on)return;
  tracking=on;
  if(on){
    watch(document.body,true);
    changes.observe(document.body,{childList:true,subtree:true});
  }else{
    changes.disconnect();watcher.disconnect();visible.clear();boxes=[];
  }
  dirty=true;
}
function inspect(w,h){
  boxes=[];
  const dialog=document.querySelector('dialog[open]');
  if(dialog){rim.remove();return}
  const root=document.body;
  if(rim.parentNode!==root)root.append(rim);

  const layer=document.querySelector('#modal.open')||root;
  for(const el of visible){
    if(!layer.contains(el))continue;
    const r=el.getBoundingClientRect();
    if(r.width<28||r.height<21||r.top<-3||r.top>h||r.right<0||r.left>w)continue;
    const hit=document.elementFromPoint(Math.max(0,Math.min(w-1,r.left+r.width/2)),r.top+5);
    if(!hit||!el.contains(hit))continue;
    const rad=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,r.width*.44,r.height/2);
    boxes.push([r.left+rad,r.top,r.width-2*rad,rad,r.width]);
    if(boxes.length>=65)break;
  }
}
function rims(now){
  job=0;
  if(!effect||document.hidden)return;
  const flake=effect==='snow',still=reduced.matches;
  const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,compact?1.2:1.6);
  if(dirty||now>=nextCheck){
    if(rim.width!==Math.round(w*d)||rim.height!==Math.round(h*d)){rim.width=Math.round(w*d);rim.height=Math.round(h*d)}
    inspect(w,h);dirty=false;nextCheck=now+(compact?900:550);
  }
  pen.setTransform(d,0,0,d,0,0);pen.clearRect(0,0,w,h);
  const age=still?20:(now-since)/1000,level=Math.min(1,.12+age*power/15);
  for(const [x,y,len,rad,width] of boxes){
    const extra=Math.min(rad*.63,15),span=len+extra*2;
    const lip=u=>y+(rad?rad-Math.sqrt(Math.max(0,rad*rad-Math.max(0,-u,u-len)**2)):0);
    if(flake){
      const high=(width>145?7:4)*level*Math.min(1.25,.45+power*.55);
      const grad=pen.createLinearGradient(0,y-high,0,y+2);
      grad.addColorStop(0,'#ffffff');grad.addColorStop(.63,'#ecf8ff');grad.addColorStop(1,'#96bcd6a8');
      pen.fillStyle=grad;pen.beginPath();
      for(let u=-extra;u<=len+extra;u+=1){
        const v=(u+extra)/span;
        const crest=.71+.16*Math.sin(u*.108+width)+.1*Math.cos(u*.27)+.06*Math.sin(u*1.2);
        pen.lineTo(x+u,lip(u)-high*crest*Math.min(1,v*8,(1-v)*8));
      }
      for(let u=len+extra;u>=-extra;u-=1)pen.lineTo(x+u,lip(u)+1);
      pen.closePath();pen.fill();
    }else{
      for(let n=0;n<Math.ceil(span*Math.min(1.7,power)/26);n++){
        const seed=Math.abs(Math.sin(n*79+width*.8)),t=(age*power*(.17+seed*.14)+seed*9)%1;
        const u=(seed*.9+.05)*span-extra,r=.7+t*2.1,cy=lip(u)+(t>.85?Math.pow((t-.85)/.15,2)*9:0);
        pen.fillStyle='#94cce67a';pen.strokeStyle='#d3efff9c';pen.lineWidth=.6;
        pen.beginPath();pen.ellipse(x+u,cy,r,r*(t>.85?1.55:.82),0,0,Math.PI*2);pen.fill();pen.stroke();
        pen.fillStyle='#ffffffcf';pen.fillRect(x+u-r*.55,cy-r*.6,r*.67,.9);
      }
    }
  }
  lastDraw=now;
  job=setTimeout(()=>rims(performance.now()),still||flake&&level===1||!boxes.length?1100:flake?160:compact?88:55);
}
function refreshRims(){
  const code=weather?.weather_code;
  const kind=enabled&&weather?(weather.snowfall>0||[71,73,75,77,85,86].includes(code)?'snow':
    weather.rain>0||weather.showers>0||code>=51&&code<=67||code>=80&&code<=82||code>=95?'rain':''):'';
  if(kind!==effect){since=performance.now();effect=kind;dirty=true}
  clearTimeout(job);job=0;
  trackRims(!!kind&&!document.hidden&&!!pen);
  if(!tracking){rim.remove();return}
  rims(performance.now());
}
function moved(){
  mark();
  if(!tracking)return;
  clearTimeout(job);job=setTimeout(()=>rims(performance.now()),Math.max(0,33-(performance.now()-lastDraw)));
}
addEventListener('scroll',moved,{passive:true,capture:true});
addEventListener('resize',moved,{passive:true});

 let emitted,hourly,lastClimate;
 function arrange(){
   power=weather?.power??strength(weather);
   const active=enabled?weather:null;
   if(!family&&active!==lastClimate){
     lastClimate=active;
     let state=null;
     if(active){
       const code=active.weather_code;
       const snow=active.snowfall>0||[71,73,75,77,85,86].includes(code);
       const rain=active.rain>0||active.showers>0||code>=51&&code<=67||code>=80&&code<=82||code>=95;
       const fog=code===45||code===48;
       const i=hourly?.time?.findLastIndex(t=>t<=active.time)??-1;
       const cm=i<0?0:Math.max(0,Math.round((hourly.snow_depth?.[i]||0)*100));
       const cloud=clamp(active.cloud_cover/100);
       state={time:active.time?.slice(11,16),temp:active.temperature_2m,cm,cloud,fog:fog?1:0,
         snow:Math.max(1-Math.exp(-cm/7),snow?Math.min(.23,power*.12):0),
         rain:rain?Math.min(1,power*.65):0,
         label:snow?'Borë':code>=95?'Stuhi':rain?'Shi':fog?'Mjegull':cloud>.75?'Vranët':cloud>.25?'Me re':'Kthjellët'};
     }
     window.VKTerrainWeather=state;
     window.dispatchEvent(new Event('vk-terrain-weather'));
   }
   if(!tracking||!enabled||!weather||weather!==lastRimWeather||reduced.matches!==lastReduced){
     lastRimWeather=weather;lastReduced=reduced.matches;refreshRims();
   }
   if(!page&&weather&&weather!==emitted){emitted=weather;window.dispatchEvent(new CustomEvent('vk-snow-data',{detail:{current:weather}}));}
   if(!weather||!enabled){
     sky.hidden=true;precipitation();return;
   }
   const w=stage.clientWidth,h=stage.clientHeight;
   if(!w||!h)return;
   sky.hidden=false;
   if(weather.cloud_cover>0)makeClouds();
   const D=Math.hypot(w,h);
   const rotation=mountains.hidden?0:parseFloat(bearing?.style.transform.match(/rotate\(([-.0-9e+]+)/)?.[1]||'0');
   const heading=weather.wind_direction_10m*Math.PI/180+rotation;
   const dx=-Math.sin(heading),dy=Math.cos(heading)*(mountains.hidden?1:.73);
   const amount=clamp(weather.cloud_cover/100);
   const speed=Math.min(24,Math.max(3,Math.sqrt(weather.wind_speed_10m)*3.7));
   sky.style.width=w+'px';sky.style.height=h+'px';
   sky.classList.toggle('vk-still',speed===0);
   sky.classList.toggle('vk-night',weather.is_day===0);
   precipitation(w,h,dx);
   bank.style.opacity=String((.12+amount*.21)*Math.min(1,amount*6));
   for(const [i,c] of clouds.entries()){
     const {node}=c;
     node.hidden=i>=Math.ceil(2+amount*(clouds.length-2));
     if(node.hidden)continue;
     const length=Math.min(1450,c.size*D),far=(D+length)*.52;
     node.style.width=length+'px';
     node.style.left=(w/2-c.side*D*dy)+'px';
     node.style.top=(h/2+c.side*D*dx)+'px';
     node.style.setProperty('--x',far*dx+'px');
     node.style.setProperty('--y',far*dy+'px');
     const seconds=2*far/(Math.max(1,speed)*c.speed);
     node.style.animationDuration=seconds+'s';
     node.style.animationDelay=(-seconds*c.phase)+'s';
   }
 }
 if(!family)new MutationObserver(mount).observe(map,{childList:true});
 new MutationObserver(mount).observe(mountains,{attributes:true,attributeFilter:['hidden']});
 let previousBearing='',lastRimWeather,lastReduced;
 if(bearing)new MutationObserver(()=>{
   if(mountains.hidden||previousBearing===bearing.style.transform)return;
   previousBearing=bearing.style.transform;
   arrange();
 }).observe(bearing,{attributes:true,attributeFilter:['style']});
 new ResizeObserver(arrange).observe(stage);
 function valid(c){
   return c&&Number.isFinite(c.cloud_cover)&&c.cloud_cover>=0&&c.cloud_cover<=100
     &&Number.isFinite(c.wind_speed_10m)&&c.wind_speed_10m>=0
     &&Number.isFinite(c.wind_direction_10m)&&c.wind_direction_10m>=0&&c.wind_direction_10m<=360;
 }
 function cached(){
   try{
     const item=JSON.parse(localStorage.getItem('vkLastWeather'));
     const age=Date.now()-item.at;
     if(age>=0&&age<ttl&&item.at>lastRead&&valid(item.current)){
       weather=item.current;hourly=item.hourly;
       lastRead=item.at;
     }
   }catch{}
 }
 async function refresh(){
   if(document.hidden||pending||!enabled)return;
   cached();
   if(weather&&Date.now()-lastRead<ttl){arrange();return;}
   pending=true;
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),9000);
   try{
     const res=await fetch(endpoint,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
     if(!res.ok)throw Error();
     const data=await res.json(),current=data.current;
     if(!valid(current))throw Error();
     weather=current;hourly=data.hourly;
     lastRead=Date.now();
     try{localStorage.setItem('vkLastWeather',JSON.stringify({at:lastRead,current,hourly:data.hourly}))}catch{}
   }catch{weather=null;}
   finally{clearTimeout(timer);pending=false;arrange();}
 }
 function state(){
   sky.classList.toggle('vk-paused',document.hidden);
   if(document.hidden){refreshRims();precipitation();return}
   if(enabled&&!page)refresh();else arrange();
 }
 addEventListener('storage',e=>{
   if(e.key==='vkWeather')enabled=e.newValue!=='off';
   if(!page&&(e.key==='vkLastWeather'||e.key==='vkWeather'))state();
 });
 document.addEventListener('visibilitychange',state);
 if(page){
   addEventListener('vk-weather',({detail:v})=>{
     enabled=v.enabled;
     weather=v.mode?{power:v.intensity,cloud_cover:100*v.cloudCover,wind_speed_10m:v.wind||0,wind_direction_10m:v.direction??255,
       is_day:v.night?0:1,weather_code:({rain:61,snow:73,storm:95})[v.mode]||0}:null;
     arrange();
   });
 }else{
   addEventListener('online',refresh);
   setInterval(refresh,60000);
 }
 mount();state();
})();
