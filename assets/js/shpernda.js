(() => {
  'use strict';
  const groups=['daily','music','articles','books','news','materials','figures','media'];
  const icon=path=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const send=icon('M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2');
  function button(kind,id,title){
    const esc=window.VK.esc;
    return '<button type="button" class="btn btn--ghost btn--sm vk-share" data-share="'+esc(title||'Vithkuqi___')+'" data-kind="'+esc(kind)+'" data-ref="'+esc(id)+'">'+send+'<span>Shpërndaje</span></button>';
  }
  function publicURL({kind,id,slide,original}){
    // Adresa publike kanonike, edhe kur faqja hapet nga GitHub Pages.
    const home=VKAdresa.clean&&document.querySelector('link[rel="canonical"]')?.href;
    const base=home&&/^https:/.test(home)?new URL('/',home).href:'https://vithkuqi.com/';
    const target=new URL(base);
    if(kind==='reference'){
      const el=document.getElementById(id);
      if(!el?.matches('#readingGrid .ref-card'))return '';
      if(target.protocol==='https:'&&document.querySelector('meta[name="vk-public"]')){
        const link=new URL(VKAdresa.page('artikuj'),base);
        link.hash=id;
        return link.href;
      }
      return el.querySelector('a[href^="https://"]')?.href||'';
    }
    // Mos dërgo skedarë lokalë, parametra të panelit apo adresën e serverit të provës.
    const host=target.hostname;
    if(target.protocol==='https:'&&!/^(localhost$|.*\.localhost$|.*\.local$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i.test(host)){
      if(id&&(kind==='post'||groups.includes(kind))){const path=VKAdresa.path(kind,id,slide);if(path)return new URL(path,base).href;}
      const u=new URL('./',base);
      if(id&&(kind==='post'||groups.includes(kind))){
        u.searchParams.set('lloji',kind);u.searchParams.set('id',id);
        if(kind==='post'&&Number.isInteger(slide)&&slide>=0)u.searchParams.set('foto',slide);
      }
      return u.href;
    }
    return '';
  }
  function instagramURL(original){
    try{
      const u=new URL(original);
      if(u.protocol==='https:'&&!u.port&&/^(www\.)?instagram\.com$/.test(u.hostname)&&/^\/(?:vithkuqi___\/)?(p|reel|tv)\/[\w-]+\/?$/.test(u.pathname))return u.origin+u.pathname;
    }catch{}
    return '';
  }

  // Kopertina ruan foton dhe shenjën e faqes; videoja publike vetjake mund të ndahet si skedar.
  async function card(canvas,info,story){
    const w=1080,h=story?1920:1350;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const base=ctx.createLinearGradient(0,0,w,h);
    base.addColorStop(0,window.vkPaletteColor("--vk-remap-296e63","#296e63"));base.addColorStop(.6,window.vkPaletteColor("--vk-remap-142c38","#142c38"));base.addColorStop(1,window.vkPaletteColor("--vk-remap-15182a","#15182a"));
    ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=window.vkPaletteColor("--vk-remap-c3edff-26","#c3edff26");ctx.lineWidth=2;
    for(let i=0;i<30;i++){ctx.beginPath();ctx.ellipse(850,400,270+i*21,140+i*22,-.5,0,Math.PI*2);ctx.stroke()}
    let photo=false;
    if(info.image){
      try{
        const local=await window.VK.fileBlob(info.image);
        const url=new URL(local?URL.createObjectURL(local):info.image,document.baseURI);
        if(!['data:','blob:'].includes(url.protocol)&&(url.origin!==location.origin||url.protocol==='file:'))throw Error();
        const img=new Image();
        try{img.src=url.href;await img.decode()}finally{if(local)URL.revokeObjectURL(url.href)}
        const k=Math.max(w/img.naturalWidth,h/img.naturalHeight),x=k*img.naturalWidth,y=k*img.naturalHeight;
        ctx.drawImage(img,(w-x)/2,(h-y)/2,x,y);photo=true;
      }catch{}
    }
    const shade=ctx.createLinearGradient(0,h*.34,0,h);
    shade.addColorStop(0,window.vkPaletteColor("--vk-remap-02151d-09","#02151d09"));shade.addColorStop(.65,window.vkPaletteColor("--vk-remap-02151d-c9","#02151dc9"));shade.addColorStop(1,window.vkPaletteColor("--vk-remap-02151d-f7","#02151df7"));
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    if(info.video||info.attachment){
      const label=[info.video&&'VIDEO',info.attachment&&'PDF'].filter(Boolean).join('  ·  ');
      ctx.save();ctx.translate(76,h*.16);ctx.font='700 34px sans-serif';ctx.fillStyle=window.vkPaletteColor("--vk-remap-02151d-da","#02151dda");
      const width=ctx.measureText(label).width+119;
      if(ctx.roundRect){ctx.beginPath();ctx.roundRect(0,0,width,84,42);ctx.fill()}
      else ctx.fillRect(0,0,width,84);
      ctx.fillStyle=window.vkPaletteColor("--vk-remap-dcff94","#dcff94");ctx.fillText(label,85,54);
      ctx.beginPath();
      if(info.video){ctx.moveTo(34,23);ctx.lineTo(65,42);ctx.lineTo(34,61);ctx.fill()}
      else{ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3;ctx.strokeRect(30,20,32,44);ctx.fillRect(36,33,20,3);ctx.fillRect(36,44,14,3)}
      ctx.restore();
    }
    ctx.save();ctx.translate(w/2,h/2);ctx.strokeStyle=window.vkPaletteColor("--vk-remap-dcff94","#dcff94");ctx.lineWidth=7;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.shadowColor=window.vkPaletteColor("--vk-remap-071b1b","#071b1b");ctx.shadowBlur=10;
    ctx.beginPath();ctx.moveTo(-59,0);ctx.lineTo(-23,-59);ctx.lineTo(13,0);ctx.lineTo(51,0);ctx.lineTo(18,-50);ctx.lineTo(4,-27);ctx.stroke();
    ctx.textAlign='center';ctx.font='700 48px sans-serif';ctx.fillStyle='white';ctx.fillText('Vithkuqi___',0,60);ctx.restore();
    ctx.font='bold 66px Georgia, serif';ctx.fillStyle='white';
    const lines=[];
    for(const word of info.title.trim().split(/\s+/)){
      if(!lines.length||ctx.measureText(lines.at(-1)+' '+word).width>w-150)lines.push(word);
      else lines[lines.length-1]+=' '+word;
    }
    if(lines.length>3){lines.length=3;lines[2]+='…'}
    lines.forEach((line,i)=>ctx.fillText(line,76,h*.82-80*(lines.length-1-i),w-152));
    ctx.fillStyle=window.vkPaletteColor("--vk-remap-cbf89f","#cbf89f");ctx.font='600 33px sans-serif';ctx.fillText('@vithkuqi___',76,h*.82+66);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
    if(!blob)throw Error();
    return {photo,blob};
  }

  function publicItem(kind,id){
    return window.VK.visibleItems(kind).find(x=>String(x.id)===String(id)&&!x.draft&&!x.private&&
      (!x.visibility||x.visibility==='Publikuar')&&!window.VK.isSampleItem(x,kind)&&
      (!x.publishAt||new Date(x.publishAt).getTime()<=Date.now()));
  }
  const admin=()=>document.body.classList.contains('is-admin');
  async function originalFile(src,video){
    const type=video?'video/mp4':'application/pdf',max=25*1024*1024;
    let blob=await window.VK.fileBlob(src);
    if(!blob){
      const u=new URL(src,document.baseURI),base=new URL('.',document.baseURI);
      if(!/^https?:$/.test(u.protocol)||!u.href.startsWith(base.href)||
        !/^(assets\/uploads|media|materiale)\//.test(u.href.slice(base.href.length))||
        !(video?/\.mp4$/i:/\.pdf$/i).test(u.pathname))throw Error();
      const res=await fetch(u,{credentials:'omit',redirect:'error'});
      if(!res.ok||Number(res.headers.get('Content-Length'))>max)throw Error();
      blob=await res.blob();
    }
    if(!blob.size||blob.size>max||blob.type!==type)throw Error();
    return new File([blob],video?'vithkuqi.mp4':'vithkuqi.pdf',{type});
  }
  function open(info){
    if(document.getElementById('shareSheet'))return;
    const available=()=>info.isPublic?!!info.isPublic():!groups.includes(info.kind)||!!publicItem(info.kind,info.id);
    if(!available())return window.VK.toast('Materiali ende nuk është publik.');
    const original=instagramURL(info.instagramUrl||info.original);
    const url=publicURL({...info,original}),title=String(info.title||'Vithkuqi___');
    const text=title+' · @vithkuqi___';
    const full=[text,url].filter(Boolean).join('\n');
    const el=document.createElement('dialog');
    el.id='shareSheet';el.setAttribute('aria-labelledby','shareHeading');
    el.innerHTML='<header><h2 id="shareHeading">Shpërndaje</h2><button type="button" aria-label="Mbyll">'+icon('M5 5l14 14M19 5 5 19')+'</button></header><p class="sh-title"></p><div class="sh-choices"></div><h3>Lidhje dhe formate të tjera</h3><div class="sh-choices sh-formats"></div><div class="sh-preview"></div><p role="status"></p>';
    const $=s=>el.querySelector(s),status=$('[role=status]');
    $('.sh-title').textContent=title;
    $('header button').onclick=()=>el.close();
    el.onclose=()=>el.remove();
    el.onclick=e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()}};
    el.onkeydown=e=>e.stopPropagation();
    function control(parent,name,svg,action){
      const a=document.createElement(typeof action==='string'?'a':'button');
      a.innerHTML=svg;a.append(document.createTextNode(name));
      if(typeof action==='string'){a.href=action;a.rel='noopener noreferrer';a.target='_blank'}
      else{a.type='button';a.onclick=action}
      parent.append(a);return a;
    }
    const row=$('.sh-choices'),formats=$('.sh-formats'),preview=$('.sh-preview');
    el.addEventListener('click',e=>{
      if(!available()){e.preventDefault();e.stopImmediatePropagation();el.close();window.VK.toast('Materiali nuk është i disponueshëm.')}
    },true);
    const share=async data=>{try{await navigator.share(data)}catch(e){if(e.name!=='AbortError')status.textContent='Pajisja nuk e pranoi ndarjen. Provo kopjimin.'}};
    const copyIcon=icon('M8 8h13v13H8ZM4 15H3V3h12v1');
    async function copy(value){
      try{await navigator.clipboard.writeText(value);status.textContent='U kopjua.';return true}catch{
        const input=document.createElement('textarea');input.readOnly=true;input.value=value;preview.replaceChildren(input);input.select();status.textContent='Kopjo tekstin e zgjedhur.';return false;
      }
    }
    const native=()=>share({title,text,...(url?{url}:{})});
    const ig=icon('M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 7h.1');
    const fb=icon('M14 22V13h3l1-4h-4V7q0-2 2-2h2V2h-4q-4 0-4 5v2H7v4h3v9Z');
    const wa=icon('M4 16a9 9 0 1 1 4 4l-6 2 2-6M9 7q-3 2 1 6t6 1l-2-1-1 1-4-4 1-1Z');
    const messenger=icon('M4 17a9 9 0 1 1 5 4l-5 1v-5ZM7 14l4-5 3 3 4-2-4 5-3-3Z');
    const storyIcon=icon('M6 2h12v20H6ZM10 18h4');
    const canShareFiles=file=>{try{return typeof navigator.share==='function'&&!!navigator.canShare?.({files:[file]})}catch{return false}};
    const prepared=new Map();
    let generation=0;
    const live=()=>el.isConnected&&el.open&&available()&&(!info.isPublic||info.isPublic());
    const ownedVideo=info.kind==='post'&&info.owned===true&&!!info.video;
    function getMedia(story){
      const key=(ownedVideo?'video-':'photo-')+(story?'story':'post');
      if(prepared.has(key))return prepared.get(key);
      const state={result:null,error:null};
      state.promise=(async()=>{
        // Only a public, explicitly owned post may supply its own same-origin MP4.
        // No remote video download. A cover is used when the MP4 cannot be shared.
        if(ownedVideo){
          try{const file=await originalFile(info.video,true);return {file,video:true,story}}
          catch{}
        }
        const canvas=document.createElement('canvas');
        const {photo,blob}=await card(canvas,{...info,title},story);
        const file=new File([blob],story?'vithkuqi-story.jpg':'vithkuqi-post.jpg',{type:'image/jpeg'});
        return {file,canvas,photo,story,coverOnly:!!info.video};
      })().then(result=>{state.result=result;return result},err=>{state.error=err;return null});
      prepared.set(key,state);return state;
    }
    function download(file){
      if(!live())return;
      const object=URL.createObjectURL(file),a=document.createElement('a');
      a.href=object;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(object),30000);
      status.textContent='Skedari u përgatit për shkarkim.';
    }
    function sendMedia(result,target){
      if(!live()||!canShareFiles(result.file))return;
      // File-only for social feed/story targets: adding text can hide media destinations.
      // Messaging apps may accept the cover and caption/link together.
      const data={files:[result.file]},withCaption={...data,title,text:full};
      if(['WhatsApp','Messenger','Tjetër'].includes(target)){
        try{if(navigator.canShare?.(withCaption))Object.assign(data,withCaption)}catch{}
      }
      share(data);
    }
    function present(result,target,auto=false){
      if(!live())return;
      preview.replaceChildren();
      if(result.canvas){result.canvas.setAttribute('aria-label',title);preview.append(result.canvas)}
      const format=result.story?'Story':'Postim';
      const destination=target==='Tjetër'?'aplikacionin e dëshiruar':target;
      if(canShareFiles(result.file)){
        control(preview,result.video?'Shpërndaj videon':'Shpërndaj '+format.toLowerCase(),send,()=>sendMedia(result,target));
        status.textContent=(result.coverOnly?'Videoja nuk u hap si skedar; do të dërgohet kopertina. ':(!result.video&&!result.photo?'Do të dërgohet një kopertinë me titull. ':''))+
          'Zgjidh '+destination+' dhe '+format+' në menynë e telefonit.'+
          (result.video&&result.story?' Raportin e videos e përshtat aplikacioni pritës.':'');
        if(auto)sendMedia(result,target);
      }else{
        status.textContent='Ky shfletues nuk ndan skedarë drejtpërdrejt. Shkarko '+(result.video?'videon':'kopertinën')+' dhe hape në aplikacionin e zgjedhur.';
      }
      control(preview,result.video?'Shkarko videon':'Shkarko kopertinën',icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'),()=>download(result.file));
      if(url)control(preview,'Kopjo titullin dhe lidhjen',copyIcon,()=>copy(full));
      status.scrollIntoView({block:'nearest'});
    }
    function prepare(story,target='Tjetër'){
      if(!live())return;
      const ticket=++generation,state=getMedia(story);
      if(state.result){present(state.result,target,true);return}
      preview.replaceChildren();
      status.textContent='Po përgatitet '+(ownedVideo?'videoja ose kopertina':'kopertina')+'…';
      state.promise.then(result=>{
        if(ticket!==generation||!live())return;
        if(result)present(result,target,false);
        else status.textContent='Nuk u përgatit skedari. Përdor lidhjen me kopertinë ose provo sërish.';
      });
    }
    // In a ready state the first tap opens the OS share menu immediately.
    // If a file needs time, a second explicit tap preserves transient activation.
    control(row,'Instagram · Postim',ig,()=>prepare(false,'Instagram'));
    control(row,'Facebook · Postim',fb,()=>prepare(false,'Facebook'));
    control(row,'Instagram · Story',ig,()=>prepare(true,'Instagram'));
    control(row,'Facebook · Story',fb,()=>prepare(true,'Facebook'));
    control(row,'WhatsApp',wa,()=>prepare(false,'WhatsApp'));
    control(row,'Messenger',messenger,()=>prepare(false,'Messenger'));
    control(row,'Më shumë · Media',send,()=>prepare(false,'Tjetër'));
    control(row,url?'Kopjo lidhjen':'Kopjo tekstin',copyIcon,()=>copy(url||text));
    if(url)control(formats,'Facebook · Lidhje me kopertinë',fb,'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)).className='sh-wide';
    if(navigator.share&&url)control(formats,'Shpërndaj lidhjen',send,native);
    if(url)control(formats,'WhatsApp · Lidhje',wa,'https://wa.me/?text='+encodeURIComponent(full));
    control(formats,'Story · 9:16',storyIcon,()=>prepare(true,'Tjetër'));
    if(original)control(formats,'Shiko në Instagram',ig,original);
    status.textContent='Postim ose Story: dërgohet skedari i medias, jo vetëm teksti. Zgjidh destinacionin në menynë e pajisjes.';
    if(!url)status.textContent='Kjo pamje lokale nuk ka ende adresë publike. Mund të ndash kopertinën.';
    if(admin()&&info.body)control(formats,'Kopjo përshkrimin',copyIcon,()=>admin()&&copy([title,info.body,'@vithkuqi___',url].filter(Boolean).join('\n\n'))).className='sh-wide';
    if(admin()&&navigator.share&&navigator.canShare){
      for(const [src,video] of [[info.video,true],[info.attachment,false]]){
        if(!src)continue;
        const name=video?'videon':'PDF-në';
        control(formats,'Përgatit '+name,send,async()=>{
          if(!admin())return;
          const waiting=document.createElement('span');
          preview.replaceChildren(waiting);status.textContent='Po përgatitet skedari…';
          try{
            const file=await originalFile(src,video);
            if(!waiting.isConnected||!admin()||!available())return;
            if(!navigator.canShare({files:[file]}))throw Error();
            preview.replaceChildren();
            control(preview,'Shpërndaj '+name,send,()=>admin()&&share({files:[file]}));
            status.textContent='Vetëm për administratorin. Do të dërgosh skedarin origjinal pa markë shtesë.';
          }catch{if(waiting.isConnected)status.textContent='Skedari nuk u hap ose pajisja nuk e mbështet. Përdor kartolinën ose lidhjen.'}
          status.scrollIntoView({block:'nearest'});
        });
      }
    }
    (document.fullscreenElement||document.body).append(el);el.showModal();
    // Warm image covers, never prefetch large videos on dialog open.
    if(!ownedVideo){getMedia(false);getMedia(true);}
  }
  function item(el){
    const kind=el.dataset.kind,id=el.dataset.ref;
    const row=groups.includes(kind)&&publicItem(kind,id);
    open({kind,id,title:el.dataset.share,image:row&&(row.cover||row.image||row.photo||row.thumb||(row.type==='photo'?row.src:'')),
      ...(kind==='daily'&&row?{video:row.video,attachment:row.attachment,instagramUrl:row.instagramUrl,body:row.body}:{})});
  }
  window.VKShare={open,button,item};
  addEventListener('vk-ready',()=>{
    for(const ref of document.querySelectorAll('#readingGrid .ref-card[id]')){
      ref.insertAdjacentHTML('beforeend',button('reference',ref.id,ref.querySelector('h3').textContent));
      if(location.hash==='#'+ref.id&&window.VKPages.key==='artikuj')requestAnimationFrame(()=>ref.scrollIntoView({block:'center'}));
    }
    const p=window.VKAdresa.params(),kind=p.get('lloji'),id=p.get('id');
    if(!groups.includes(kind)||!id)return;
    // Pa Worker (kopja pa internet, GitHub Pages) id-ja mund të jetë emri i adresës.
    const row=publicItem(kind,id)||publicItem(kind,VKAdresa.index(kind,window.VK.visibleItems(kind)).find(id)?.row.id);
    if(row)window.VK.readItem(kind,row.id);
    else window.VK.toast('Materiali nuk është i disponueshëm.');
  },{once:true});
})();
