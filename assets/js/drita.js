// Pozicioni i diellit në Vithkuq nga koha UTC, edhe pa lidhje me shërbimin e motit.
(() => {
  'use strict';
  const rad=Math.PI/180,clamp=n=>Math.max(0,Math.min(1,n));
  const demo=new URLSearchParams(location.search).get('moti');
  // Faza mesatare hënore, pa kërkesa në rrjet. Vendndodhja në qiell është ilustrative.
  function moon(ctx,w,h,clouds){
    const age=(Date.now()/86400000+2440587.5-2451550.09765)/29.530588853;
    const angle=(age-Math.floor(age))*2*Math.PI, k=Math.cos(angle);
    if(k>.994||clouds>.94)return;
    const r=Math.max(6,Math.min(w,h)*.022);
    ctx.save();ctx.translate(w*.36,h*.115);
    ctx.globalAlpha=.86*(1-clouds)**1.6;
    const halo=ctx.createRadialGradient(0,0,r*.4,0,0,r*4);
    halo.addColorStop(0,'rgba(196,224,255,'+(.095*(1-k))+')');halo.addColorStop(1,'rgba(154,191,250,0)');
    ctx.fillStyle=halo;ctx.fillRect(-4*r,-4*r,8*r,8*r);
    if(angle>Math.PI)ctx.scale(-1,1);
    ctx.fillStyle='#fff8dc';ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
    for(let j=0;j<=60;j++){
      const a=Math.PI*(.5-j/60);
      ctx.lineTo(r*k*Math.cos(a),r*Math.sin(a));
    }
    ctx.fill();ctx.restore();
  }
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
  // Fotot e ballinës me maskë qielli të përgatitur (_burime/maska_qiellit.py).
  const SCENES={
    'DLdlKyvo762_slide_1.webp':{mask:'assets/img/qielli-ballina.png'},
    'ballina-dimer.webp':{mask:'assets/img/qielli-ballina-dimer.png',exact:true}
  };
  let enabled=true,clouds=0,photo,state,frame=0,scene=null,mask=null;
  try{enabled=localStorage.getItem('vkWeather')!=='off'}catch{}
  const hero=document.getElementById('hero'),bg=document.getElementById('heroImg');
  const layer=document.createElement('canvas');
  layer.className='vk-horizon';layer.setAttribute('aria-hidden','true');
  bg?.append(layer);
  function now(){
    const {hour,altitude}=demo==='nate'?{hour:23,altitude:-30}:demo==='diell'?{hour:12,altitude:45}:solar(new Date());
    return {hour,altitude,enabled,phase:!enabled?'day':altitude< -6?'night':altitude<4?'dusk':'day'};
  }
  // Gjenero yje të qëndrueshme për të njëjtin horizont, pa animacion të vazhdueshëm.
  function stars(ctx,w,h,visibility){
    let seed=15847;
    const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    for(let i=0;i<w*h/1100;i++){
      const x=random()*w,y=random()*h,r=.32+random()**5*1.15;
      ctx.globalAlpha=visibility*(.26+.74*random());
      ctx.fillStyle=i%7===0?'#ffdfa8':'#dfedff';
      if(r>1.2){ctx.shadowBlur=6;ctx.shadowColor='#9fccff'}
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    }
    ctx.globalAlpha=1;
  }
  function skyline(img){
    // file:// ndalon leximin e pikselëve. Profili i manastirit ruhet në përqindje të fotos.
    if(img.src.endsWith('/DLdlKyvo762_slide_1.webp'))return [27,26,30,32,32,27,26,27,27,26,26,22,19,21,22,21,21,21,19,18,18,15,15,14,11,13,14,13,13,13,14,16,17,19,19,17,24,22,25,24,29,31,32];
    try{
      const c=document.createElement('canvas');c.width=180;c.height=120;
      const g=c.getContext('2d');g.drawImage(img,0,0,180,120);
      const pixels=g.getImageData(0,0,180,67).data;
      return Array.from({length:180},(_,x)=>{
        let y=0;
        for(;y<66;y++){
          const i=4*(y*180+x),r=pixels[i],g=pixels[i+1],b=pixels[i+2];
          if(b<110||b<r-5||b<g-6||g<b*.53)break;
        }
        return Math.max(0,y-1)/1.2;
      });
    }catch{return null}
  }
  // The outline locates the ridge. A colour key recovers sky visible between
  // twigs without eroding the canopy or projecting stars onto the mountains.
  let canopy;
  function treeMask(img,outline){
    const c=document.createElement('canvas');
    const w=c.width=Math.min(img.naturalWidth,2400);
    const h=c.height=Math.round(w*img.naturalHeight/img.naturalWidth);
    const g=c.getContext('2d',{willReadFrequently:true});
    if(!g)return outline;
    g.drawImage(outline,0,0,w,h);
    const top=Math.ceil(h*.46);
    if(location.protocol!=='file:'){
      try{
        const matte=g.getImageData(0,0,w,top);
        g.drawImage(img,0,0,w,h);
        const rgb=g.getImageData(0,0,w,top).data,alpha=matte.data;
        const soft=t=>{const a=clamp(t);return a*a*(3-2*a)};
        for(let x=0;x<w;x++){
          let edge=0;
          while(edge<top&&alpha[(edge*w+x)*4+3]>130)edge++;
          const start=Math.max(0,edge-Math.ceil(h*.009));
          const end=Math.min(top,edge+Math.ceil(h*.068));
          for(let y=start;y<end;y++){
            const i=(y*w+x)*4;
            const red=rgb[i],green=rgb[i+1],blue=rgb[i+2];
            const cool=soft((blue-red-4)/26)*soft((blue-green+1)/13);
            const light=soft((blue-78)/80);
            const haze=soft((Math.min(red,green,blue)-157)/63);
            const coverage=Math.max(cool*light,haze);
            const band=1-soft((y-edge-h*.016)/(h*.052));
            alpha[i+3]=Math.round(255*Math.max(alpha[i+3]/255,band*soft(coverage*1.55)));
          }
        }
        g.clearRect(0,0,w,h);g.putImageData(matte,0,0);
        return c;
      }catch{g.clearRect(0,0,w,h);g.drawImage(outline,0,0,w,h)}
    }
    // Local file previews cannot sample pixels. Feather only the skyline.
    g.save();g.globalAlpha=.54;
    g.filter='blur('+Math.max(1,w*.0009)+'px)';
    g.drawImage(outline,0,h*.002,w,h);
    g.globalAlpha=.24;g.filter='blur('+Math.max(2,w*.004)+'px)';
    g.drawImage(outline,0,h*.006,w,h);
    g.restore();
    return c;
  }
  // Vetëm qielli i lidhur me skajin e sipërm. Kjo mbron fasadat dhe borën.
  function coverMask(img){
    const canvas=document.createElement('canvas');
    const w=canvas.width=Math.min(1600,img.naturalWidth);
    const h=canvas.height=Math.max(1,Math.round(w*img.naturalHeight/img.naturalWidth));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx||w<20||h<20)return null;
    const limit=Math.ceil(h*.62);
    ctx.drawImage(img,0,0,w,h);
    let pixels;
    try{pixels=ctx.getImageData(0,0,w,limit).data;}catch{return null;}
    const matte=ctx.createImageData(w,limit);
    const seen=new Uint8Array(w*limit),queue=new Uint32Array(w*limit);
    let front=0,end=0;
    function visit(i){
      if(seen[i])return;
      seen[i]=1;
      const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2];
      const blue=b>110&&b-r>16&&b-g>3&&g>b*.47;
      const cloud=i<w*h*.4&&Math.min(r,g,b)>164&&Math.max(r,g,b)-Math.min(r,g,b)<43;
      if(pixels[j+3]<128||(!blue&&!cloud))return;
      matte.data[j+3]=255;queue[end++]=i;
    }
    for(let x=0;x<w;x++)visit(x);
    while(front<end){
      const i=queue[front++];
      if(i%w)visit(i-1);
      if(i%w<w-1)visit(i+1);
      if(i>=w)visit(i-w);
      if(i+w<seen.length)visit(i+w);
    }
    ctx.clearRect(0,0,w,h);
    // Pa horizont të dallueshëm ruaj foton, për shembull një ikonë ose një portret.
    if(end<w*h*.008||end>seen.length*.93)return canvas;
    ctx.putImageData(matte,0,0);
    const soft=document.createElement('canvas');
    soft.width=w;soft.height=h;
    const out=soft.getContext('2d');
    out.filter='blur('+Math.max(.7,w/1250)+'px)';
    out.drawImage(canvas,0,0);
    return soft;
  }
  let ridge;
  function render(){
    frame=0;
    if(!bg||!photo||!state||state.phase==='day'||hero.dataset.fit==='icon'||!bg.clientWidth){
      layer.hidden=true;return;
    }
    const w=bg.clientWidth,h=bg.clientHeight,d=Math.min(document.documentElement.dataset.compact?1.35:2,devicePixelRatio||1);
    layer.width=Math.round(w*d);layer.height=Math.round(h*d);
    const ctx=layer.getContext('2d');if(!ctx)return;
    ctx.scale(d,d);layer.hidden=false;
    const css=getComputedStyle(bg);
    const crop=window.VKCoverPosition.geometry(w,h,photo.naturalWidth,photo.naturalHeight,Number(bg.dataset.coverZoom)||100,parseFloat(css.backgroundPositionX),parseFloat(css.backgroundPositionY));
    if(!crop){layer.hidden=true;return;}
    const {W,H,ox,oy}=crop;
    if(!scene&&canopy===undefined)canopy=coverMask(photo);
    if(!canopy&&ridge===undefined)ridge=skyline(photo);
    const night=state.phase==='night';
    const light=ctx.createLinearGradient(0,0,0,h*.38);
    light.addColorStop(0,night?'#01040c':'#253358');
    light.addColorStop(.55,night?'#08152d':'#de8960');
    light.addColorStop(1,night?'#344963':'#ffd8ac');
    const outline=ctx.createLinearGradient(0,0,0,h*.22);
    outline.addColorStop(0,'#01040c');outline.addColorStop(1,'#01040c00');
    const masked=!!canopy||(mask?.complete&&mask.naturalWidth>0);
    // Për maskën e saktë mos vizato yje mbi degë a male para ngarkimit.
    if(scene?.exact&&!masked){layer.hidden=true;return}
    if(ridge&&!masked){
      ctx.beginPath();ctx.moveTo(ox,oy);
      ridge.forEach((v,i)=>ctx.lineTo(ox+W*i/(ridge.length-1),oy+H*v/100));
      ctx.lineTo(ox+W,oy);ctx.closePath();ctx.clip();
    }
    ctx.fillStyle=ridge||masked?light:outline;ctx.globalAlpha=night?.97:.55;ctx.fillRect(0,0,w,h);
    if(night){stars(ctx,w,ridge||masked?h*.57:h*.08,(1-clouds)**1.7);moon(ctx,w,h,clouds)}
    ctx.globalAlpha=1;
    if(masked){
      // Maska ndjek çdo degë dhe majë mali; buza e saj është e zbutur që të mos duket prerja.
      ctx.globalCompositeOperation='destination-in';
      canopy ||= scene?.exact?mask:treeMask(photo,mask);
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(canopy,ox,oy,W,H);
      ctx.globalCompositeOperation='source-over';
    }
  }
  function queue(){if(bg&&!frame)frame=requestAnimationFrame(render)}
  function sync(){
    const next=now();
    document.documentElement.dataset.sky=next.phase;
    if(hero)hero.dataset.phase=next.phase;
    if(next.phase!==state?.phase)queue();
    state=next;
    window.dispatchEvent(new CustomEvent('vk-light',{detail:next}));
  }
  window.VKLight={now,stars,cover(img){
    photo=img;ridge=undefined;canopy=undefined;
    const name=decodeURIComponent(img.src.split(/[?#]/)[0].split('/').pop()||'');
    const next=SCENES[name]||null;
    if(next!==scene){
      scene=next;mask=null;
      if(scene?.mask){
        const m=window.VKCanopy?.src.endsWith('/'+scene.mask)?window.VKCanopy:new Image();
        m.decoding='async';m.onload=queue;if(!m.src)m.src=scene.mask;mask=m;
      }
    }
    // Vizato qiellin në të njëjtën kornizë me fotografinë e parë.
    cancelAnimationFrame(frame);render();
  }};
  addEventListener('vk-weather',e=>{
    enabled=e.detail.enabled;
    const n=clamp(e.detail.cloudCover||0);
    if(n!==clouds){clouds=n;queue()}
    sync();
  });
  addEventListener('storage',e=>{if(e.key==='vkWeather'){enabled=e.newValue!=='off';sync()}});
  if(bg)new ResizeObserver(queue).observe(bg);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
  setInterval(()=>{if(!document.hidden)sync()},60000);
  sync();
})();
