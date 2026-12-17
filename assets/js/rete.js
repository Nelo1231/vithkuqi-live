// Re mbi reliev. Raporti i mbulimit dhe era merren për Vithkuqin.
// Vendosja e secilës re është një ilustrim, jo imazh satelitor meteorologjik.
(()=>{
 'use strict';
 const byId=id=>document.getElementById(id);
 const family=byId('familyWeather');
 const stage=family||byId('stage'), map=family||byId('map'), mountains=family?Object.assign(document.createElement('div'),{hidden:true}):byId('mountains');
 if(!map||!stage||!mountains)return;
 const sky=document.createElement('div');
 sky.className='vk-clouds';
 sky.setAttribute('aria-hidden','true');
 sky.hidden=true;
 const bearing=byId('north3D');
 const endpoint='https://api.open-meteo.com/v1/forecast?latitude=40.52458&longitude=20.58279&current=cloud_cover,wind_speed_10m,wind_direction_10m,is_day,weather_code,rain,showers,snowfall&timezone=Europe%2FTirane';
 const ttl=900000;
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
   const w=448,h=272, canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');if(!ctx)return '';
   const field=new Float32Array(w*h),raw=ctx.createImageData(w,h);
   for(let octave=0;octave<7;octave++){
     const size=85/2**octave,step=Math.ceil(w/size)+1,gain=.59**octave;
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
   wet.hidden=!ctx||!enabled||!weather||(!flakes&&!rain)||reduced.matches||document.hidden;
   if(wet.hidden){
     cancelAnimationFrame(frame);frame=0;
     return;
   }
   drift=dx*Math.min(175,weather.wind_speed_10m*(flakes?2:4));
   const count=Math.min(380,Math.round(w*h/(flakes?11200:7500)*([65,75,82,86,99].includes(code)?1.52:1)));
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
   const textures=Array.from({length:3},texture);
   for(let i=0;i<16;i++){
     const node=document.createElement('div');
     node.style.backgroundImage='url("'+textures[i%3]+'")';
     node.style.setProperty('--turn',(rnd()-.5)*46+'deg');
     bank.append(node);
     clouds.push({node,side:(((i*7)%16)/16-.5)*.94+(rnd()-.5)*.12,
       phase:(i*.618+.25)%1,size:.38+rnd()*.37,speed:.72+rnd()*.45});
   }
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
 let emitted;
 function arrange(){
   if(weather&&weather!==emitted){emitted=weather;window.dispatchEvent(new CustomEvent('vk-snow-data',{detail:{current:weather}}));}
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
     node.hidden=i>=Math.ceil(3+amount*13);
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
 let previousBearing='';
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
       weather=item.current;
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
     const {current}=await res.json();
     if(!valid(current))throw Error();
     weather=current;
     lastRead=Date.now();
   }catch{weather=null;}
   finally{clearTimeout(timer);pending=false;arrange();}
 }
 function state(){
   sky.classList.toggle('vk-paused',document.hidden);
   if(!enabled||document.hidden)precipitation();
   if(enabled)refresh();else sky.hidden=true;
 }
 addEventListener('storage',e=>{
   if(e.key==='vkWeather')enabled=e.newValue!=='off';
   if(e.key==='vkLastWeather'||e.key==='vkWeather')state();
 });
 document.addEventListener('visibilitychange',state);
 addEventListener('online',refresh);
 setInterval(refresh,60000);
 mount();state();
})();