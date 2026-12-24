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
    // Adresa kanonike vjen nga Worker-i. GitHub Pages dërgon gjithmonë te faqja kryesore.
    const home=VKAdresa.clean&&document.querySelector('link[rel="canonical"]')?.href;
    const base=home?new URL('/',home).href:'https://www.vithkuqi.workers.dev/';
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
      if(id&&VKAdresa.clean&&(kind==='post'||groups.includes(kind)))return new URL(VKAdresa.item(kind,id,slide),base).href;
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

  // Kartolina ka gjithmonë markën në qendër. Origjinali nuk dërgohet.
  async function card(canvas,info,story){
    const w=1080,h=story?1920:1350;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const base=ctx.createLinearGradient(0,0,w,h);
    base.addColorStop(0,'#296e63');base.addColorStop(.6,'#142c38');base.addColorStop(1,'#15182a');
    ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#c3edff26';ctx.lineWidth=2;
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
    shade.addColorStop(0,'#02151d09');shade.addColorStop(.65,'#02151dc9');shade.addColorStop(1,'#02151df7');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    if(info.video||info.attachment){
      const label=[info.video&&'VIDEO',info.attachment&&'PDF'].filter(Boolean).join('  ·  ');
      ctx.save();ctx.translate(76,h*.16);ctx.font='700 34px sans-serif';ctx.fillStyle='#02151dda';
      const width=ctx.measureText(label).width+119;
      if(ctx.roundRect){ctx.beginPath();ctx.roundRect(0,0,width,84,42);ctx.fill()}
      else ctx.fillRect(0,0,width,84);
      ctx.fillStyle='#dcff94';ctx.fillText(label,85,54);
      ctx.beginPath();
      if(info.video){ctx.moveTo(34,23);ctx.lineTo(65,42);ctx.lineTo(34,61);ctx.fill()}
      else{ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3;ctx.strokeRect(30,20,32,44);ctx.fillRect(36,33,20,3);ctx.fillRect(36,44,14,3)}
      ctx.restore();
    }
    ctx.save();ctx.translate(w/2,h/2);ctx.strokeStyle='#dcff94';ctx.lineWidth=7;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.shadowColor='#071b1b';ctx.shadowBlur=10;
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
    ctx.fillStyle='#cbf89f';ctx.font='600 33px sans-serif';ctx.fillText('@vithkuqi___',76,h*.82+66);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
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
    const available=()=>!groups.includes(info.kind)||!!publicItem(info.kind,info.id);
    if(!available())return window.VK.toast('Materiali ende nuk është publik.');
    const original=instagramURL(info.instagramUrl||info.original);
    const url=publicURL({...info,original}),title=String(info.title||'Vithkuqi___');
    const text=title+' · @vithkuqi___';
    const full=[text,url].filter(Boolean).join('\n');
    const el=document.createElement('dialog');
    el.id='shareSheet';el.setAttribute('aria-labelledby','shareHeading');
    el.innerHTML='<header><h2 id="shareHeading">Shpërndaje</h2><button type="button" aria-label="Mbyll">'+icon('M5 5l14 14M19 5 5 19')+'</button></header><p class="sh-title"></p><div class="sh-choices"></div><h3>Instagram · Facebook</h3><div class="sh-choices sh-formats"></div><div class="sh-preview"></div><p role="status"></p>';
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
    const mobile=navigator.share&&matchMedia('(pointer:coarse)').matches;
    const ig=icon('M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 7h.1');
    const messenger=icon('M4 17a9 9 0 1 1 5 4l-5 1v-5ZM7 14l4-5 3 3 4-2-4 5-3-3Z');
    control(row,'Instagram',ig,()=>prepare(false,'Instagram'));
    if(url||mobile)control(row,'Facebook',icon('M14 22V13h3l1-4h-4V7q0-2 2-2h2V2h-4q-4 0-4 5v2H7v4h3v9Z'),mobile?native:'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url));
    control(row,'WhatsApp',icon('M4 16a9 9 0 1 1 4 4l-6 2 2-6M9 7q-3 2 1 6t6 1l-2-1-1 1-4-4 1-1Z'),'https://wa.me/?text='+encodeURIComponent(full));
    control(row,'Messenger',messenger,navigator.share?native:async()=>{
      preview.replaceChildren();
      if(await copy(full))status.textContent='U kopjua. Hape Messenger dhe ngjite në bisedë.';
      control(preview,'Hap Messenger',messenger,'https://www.messenger.com/');
    });
    if(navigator.share)control(row,'Më shumë',send,native);
    control(row,url?'Kopjo lidhjen':'Kopjo tekstin',copyIcon,()=>copy(url||text));
    if(original)control(row,'Shiko në Instagram',ig,original).className='sh-wide';
    if(navigator.share)status.textContent='Zgjidh aplikacionin në menynë e pajisjes.';
    if(!url)status.textContent='Kjo pamje lokale nuk ka ende adresë publike. Mund të ndash tekstin ose kartolinën.';
    async function prepare(story,target){
      const canvas=document.createElement('canvas');canvas.setAttribute('aria-label',title);
      preview.replaceChildren(canvas);status.textContent='Po përgatitet kartolina…';
      try{
        const {photo,blob}=await card(canvas,{...info,title},story);
        if(!canvas.isConnected)return;
        const file=new File([blob],story?'vithkuqi-story.png':'vithkuqi-post.png',{type:'image/png'});
        const hint=photo?'':'Kartolinë me titullin e materialit. ';
        if(navigator.share&&navigator.canShare?.({files:[file]})){
          control(preview,'Shpërndaj kartolinën',send,()=>share({files:[file]}));
          status.textContent=hint+(target?'Shtyp “Shpërndaj kartolinën” dhe zgjidh Instagram në menynë e pajisjes.':'Zgjidh aplikacionin dhe destinacionin nga menyja e pajisjes.');
        }else if(navigator.clipboard?.write&&window.ClipboardItem){
          control(preview,'Kopjo kartolinën',send,async()=>{
            try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);status.textContent='Kartolina u kopjua.'}
            catch{status.textContent='Shfletuesi nuk lejoi kopjimin e figurës.'}
          });
          status.textContent=hint+'Ngjite kartolinën në aplikacionin ku do ta publikosh.';
        }else status.textContent=hint+'Shfletuesi nuk e mbështet ndarjen e figurave. Përdor lidhjen ose tekstin.';
        if(target)control(preview,'Hap Instagram',ig,'https://www.instagram.com/');
        status.scrollIntoView({block:'nearest'});
      }catch{if(canvas.isConnected)status.textContent='Kartolina nuk u krijua. Provo ndarjen si tekst.'}
    }
    control(formats,'Story · 9∶16',icon('M6 2h12v20H6ZM10 18h4'),()=>prepare(true));
    control(formats,'Postim · 4∶5',icon('M4 2h16v20H4ZM4 16l5-6 4 5 3-3 4 5'),()=>prepare(false));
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
      ref.insertAdjacentHTML('beforeend',button('reference',ref.id,ref.querySelector('h4').textContent));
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
