// Vetëm në kopjen private të redaksisë. Skedarët e agjentit nuk ngarkohen automatikisht.
window.VKAgentPanel = function(root,V,isIn){
  'use strict';
  const connected=()=>isIn()&&root.isConnected;
  if(!connected())return;
  const add=(parent,tag,name,cls='')=>{
    const el=document.createElement(tag);
    el.textContent=name;el.className=cls;parent.append(el);return el;
  };
  root.replaceChildren();
  const box=add(root,'div','','adm-card');
  add(box,'h2','Agjenti & Instagram');
  add(box,'p','Zgjidh skedarët .vk.json nga _burime/agjent/inbox. Rishiko çdo postim, materialet dhe autorësinë para miratimit.');
  add(box,'p','Miratimi e shton postimin në arkivin e këtij shfletuesi. Publikimi i faqes ndjek cilësimet e tua të publikimit. Këtu nuk dërgohet asgjë në Instagram.');
  const input=add(box,'input','');
  input.type='file';input.multiple=true;input.accept='.json,application/json';input.setAttribute('aria-label','Importo propozimet');
  const status=add(box,'p','');status.setAttribute('role','status');
  const list=add(root,'div','');
  function valid(ok){if(!ok)throw Error('Skedari nuk ka formatin e kërkuar.');}
  function parse(p){
    valid(p?.schema==='vithkuqi-post-1'&&typeof p.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)&&!(p.id in Object.prototype));
    valid(typeof p.revision==='string'&&/^[a-f0-9]{20}$/.test(p.revision));
    valid(['web','ig'].includes(p.origin)&&Array.isArray(p.m)&&p.m.length>0&&p.m.length<=20);
    for(const [k,n] of Object.entries({title:180,caption:12000,credit:180,place:120,date:10,category:80,url:300})){
      valid(typeof p[k]==='string'&&p[k].length<=n);
    }
    valid(/^\d\d\.\d\d\.\d{4}$/.test(p.date));
    if(p.origin==='ig'){
      const url=/^https:\/\/(?:www\.)?instagram\.com\/(?:vithkuqi___\/)?(?:reel|p|tv)\/([\w-]+)\/?$/.exec(p.url);
      valid(url&&url[1]===p.id);
    }else valid(/^web-[0-9a-f]{16}$/.test(p.id)&&!p.url);
    const m=p.m.map(({t,s,v})=>{
      valid(['img','vid'].includes(t)&&typeof s==='string'&&typeof v==='string');
      valid(/^data:image\/(?:jpeg|png|webp);base64,[\w+/]+={0,2}$/.test(s));
      valid(t==='img'?!v:/^data:video\/mp4;base64,[\w+/]+={0,2}$/.test(v));
      return {t,s,v};
    });
    return {...p,m};
  }
  let busy=false;
  function review(p){
    const node=add(list,'section','','adm-card');
    const id=p.id;
    const previous=window.vkChroniclesAPI?.all().find(v=>v.id===id);
    add(node,'small',(previous?'Përditësim':'Postim i ri')+' · '+(p.origin==='ig'?'@vithkuqi___':'Faqja')+' · '+p.date);
    if(previous){
      const detail=add(node,'details','');
      add(detail,'summary','Krahaso me tekstin aktual');
      add(detail,'p',previous.title);add(detail,'p',previous.caption);
    }
    const gallery=add(node,'div','','adm-img');
    gallery.style.cssText='gap:10px;overflow:auto;display:flex;align-items:center';
    for(const [i,slide] of p.m.entries()){
      const media=add(gallery,slide.v?'video':'img','');
      media.style.cssText='object-fit:contain;width:175px;height:175px;flex:0 0 auto';
      if(slide.v){media.controls=true;media.preload='metadata';media.poster=slide.s;media.src=slide.v;}
      else{media.alt='Foto '+(i+1);media.src=slide.s;}
    }
    add(node,'p',p.m.length+' materiale · Kontrollo të gjithë albumin.');
    const form=add(node,'div','','adm-form'),fields={};
    for(const [key,label,length] of [['title','Titulli',180],['caption','Teksti',12000],['place','Vendi ose lagjja',120],['category','Kategoria',80],['credit','Autori dhe burimi',180]]){
      const field=add(add(form,'label',label),key==='caption'?'textarea':'input','');
      field.maxLength=length;field.value=p[key];fields[key]=field;
      if(key==='caption')field.rows=6;
    }
    const msg=add(node,'p','');msg.setAttribute('role','status');
    const buttons=add(node,'div','','adm-actions');
    const yes=add(buttons,'button','Mirato në arkivin lokal','btn btn--primary');
    const no=add(buttons,'button','Lëre për më vonë','btn btn--ghost');
    no.onclick=()=>{if(!busy)node.remove();};
    yes.onclick=async()=>{
      if(busy||!connected()||!node.isConnected)return;
      const db=V.DB;
      const {title,caption,place,category,credit}=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,input.value.trim()]));
      if(!title&&!caption){msg.textContent='Shkruaj titullin ose tekstin.';return;}
      if(!credit||!category){msg.textContent='Plotëso kategorinë dhe autorin.';return;}
      const ig=db.ig||{},custom=ig.custom||[],existing=custom.find(item=>item.id===id);
      if(ig.del?.includes(id)){msg.textContent='Ky postim është hequr nga arkivi. Kontrolloje te kronikat.';return;}
      const ov=ig.ov?.[id]||{};
      if(existing?.revision===p.revision){msg.textContent='Ky version është miratuar më parë.';return;}
      if(!confirm(existing||previous?'Të zëvendësohen teksti dhe të gjitha materialet e këtij postimi në arkivin lokal?':'Të shtohet postimi në arkivin lokal?'))return;
      busy=true;yes.disabled=true;input.disabled=true;
      try{
        const version=db._v;
        const stored=await V.Store.get('vk_data');
        if(!connected()||db!==V.DB||version!==db._v||(stored?._v||0)>Math.max(version||0,db._published||0)){
          throw Error('Arkivi ka ndryshuar. Rifresko faqen para miratimit.');
        }
        const preview=p.m[0].s;
        const item={...existing,id,imja:true,isCustom:true,lloji:p.origin,burimi:p.origin==='ig'?'@vithkuqi___':credit,
          category,topics:[category,place].filter(Boolean),place,tekst:caption,customTitle:title,url:p.url,data:p.date,
          m:p.m,mini:preview,foto:preview,video:p.m.some(v=>v.v),revision:p.revision};
        const entry={...ov,citimi:credit};
        for(const k of ['category','customTitle','caption','date','media','gallery','thumb','full','is_video']) delete entry[k];
        const next={...db,_v:Date.now(),ig:{...ig,custom:[item,...custom.filter(c=>c.id!==id)],ov:{...ig.ov,[id]:entry}}};
        await V.Store.set('vk_data',next);
        if((await V.Store.get('vk_data'))?._v!==next._v)throw Error('Ruajtja lokale nuk u konfirmua.');
        db.ig=next.ig;db._v=next._v;V.renderAll();
        node.replaceChildren();add(node,'h3','U miratua në arkivin lokal');add(node,'p',title||caption.slice(0,120));
      }catch(e){msg.textContent=e.message||'Kontrollo hapësirën e shfletuesit.';}
      finally{busy=false;input.disabled=false;yes.disabled=false;}
    };
  }
  input.onchange=async()=>{
    const selected=[...input.files];input.value='';
    if(selected.length>30||selected.reduce((n,f)=>n+f.size,0)>150*1024*1024){status.textContent='Zgjidh deri në 30 skedarë dhe 150 MB njëherësh.';return;}
    list.replaceChildren();input.disabled=true;
    for(const f of selected){
      if(!connected())break;
      try{review(parse(JSON.parse(await f.text())));}
      catch{add(list,'p',f.name+' nuk u pranua. Kontrollo formatin e propozimit.');}
    }
    status.textContent='Skedarë të shqyrtuar · '+selected.length;
    input.disabled=false;
  };
};
