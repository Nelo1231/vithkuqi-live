/* Fletët e vendeve hapen vetëm nga kartat e zbulimit. */
(() => {
  'use strict';
  const names = {Lagje:'Lagjet',Kisha:'Kishat',Manastire:'Manastiret',Kroje:'Krojet',Ura:'Urat',Toponime:'Toponimet'};
  const current = new Map([['Saraq','Saraqi'],['Dukas','Dukasi'],['Grekas (Krekas)','Grekasi']]);
  const historical = new Map([['Cilia','Prençka (Cilia)'],['Kallogjerkas','Koligjergjas (Kallogjerkas)']]);
  const period = {current:'Aktuale',old:'E vjetër',both:'Historike dhe aktuale'};
  // Lidhjet e dokumentuara në harta.js dhe udhetim.js.
  const photos = new Map([
    ['Manastiri i Apostujve Pjetër dhe Pavël','DLdlKyvo762_slide_1'],
    ['Kisha e Shën Gjergjit','CrWQbXyMmlM_slide_1'],['Nasto Kroi','C0ZjgmzskC3'],
    ['Ura e Zotos','C6mIYBiMTlG'],['Kisha e Shën Parashqevisë','C-ktRGLsge9_slide_3'],
    ['Varri i Pagëzimit','C-qgf6aOwYR_slide_1']
  ]);
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const visible = row => row && !row.private && !row.draft && (!row.visibility || row.visibility==='Publikuar')
    && (!row.publishAt || Date.parse(row.publishAt)<=Date.now());
  const tag = (root,type,text,cls) => {
    const el=document.createElement(type);
    if (text) el.textContent=text;
    if (cls) el.className=cls;
    root.append(el);
    return el;
  };
  const mapLink = (category,place) => 'harta.html?kategoria='+category+(place?'&vendi='+encodeURIComponent(place):'');
  function places(db,category) {
    const items=new Map();
    for(const p of window.VITHKUQ.points) {
      const q=p.cat==='Lagje';
      const id=p.id||'p-'+p.u+'-'+p.v;
      const era=q?(current.has(p.name)?'current':'old'):p.name==='Ura e Liasit'?'old':p.name==='Ura e Zotos'?'both':'';
      items.set(id,{...p,...db.quarters?.[p.name],alias:p.name,
        name:current.get(p.name)||historical.get(p.name)||p.name,period:era,cat:/^HEC\b/i.test(p.name)?'HEC':p.cat});
    }
    for(const edit of db.atlasEdits||[]) {
      if(edit?.deleted===true&&edit.cat==='Toponime'){
        const old=items.get(edit.id);if(old?.cat==='Toponime')items.delete(edit.id);continue;
      }
      if(!edit?.id || !edit.name || !Array.isArray(edit.xy) || edit.xy.length!==2 || !edit.xy.every(Number.isFinite))continue;
      const old=items.get(edit.id);
      const cat=old?.cat==='Lagje'?'Lagje':edit.cat==='Lagje'?'Toponime':edit.cat;
      const base=old?.cat===cat?old:{};
      const row={...base,...edit,cat};
      if(cat==='Lagje') {
        row.period=base.period||'old';
        if(edit.name===base.alias)row.name=base.name;
      }
      items.set(edit.id,row);
    }
    const blocked=new Set([...(db._withheld?.posts||[]),...(db.ig?.del||[])]);
    for(const [id,ov] of Object.entries(db.ig?.ov||{})) if(!visible(ov))blocked.add(id);
    const safePhoto = ph => {
      const src=ph?.src;
      if(typeof src!=='string' || src.includes('..') || !/^(?:(?:media|assets|materiale)\/|https:\/\/|data:image\/(?:jpeg|webp|png|gif);base64,)/i.test(src))return false;
      const post=src.match(/(?:^|\/)foto\/([\w-]{11})(?:_slide_\d+)?\./);
      return !post || !blocked.has(post[1]);
    };
    const docs=window.VK.visibleItems('materials').filter(visible);
    const list=[];
    for(const p of items.values()) {
      if(p.cat!==category || !visible(p))continue;
      const church=(category==='Kisha'||category==='Manastire') && db.churches?.find(c=>visible(c) && c.name===p.name);
      const file=photos.get(p.name);
      p.images=[...(p.photos||[])];
      if(file)p.images.push({src:'media/foto/'+file+'.webp',caption:p.name});
      if(church?.cover)p.images.push({src:church.cover,caption:p.name});
      p.images=p.images.filter(safePhoto);
      p.document=p.slug && ['poster-','broshure-'].map(prefix=>docs.find(m=>m.id===prefix+p.slug && m.tekst)).find(Boolean);
      if(!p.document&&/Shën (Athanasit|Kostandinit|Nikodhimit|Parashqevisë|Pandeleimonit)|Profetit Ilia/i.test(p.name))p.document=docs.find(m=>m.id==='poster-kishat-e-tjera');
      p.text=[p.history,church?.description||church?.short,p.notes].filter(Boolean);
      p.label=p.name==='Nasto Kroi'?'Kroi i Nastos':p.name;
      list.push(p);
    }
    return list.sort((a,b)=>Number(b.period==='current')-Number(a.period==='current') || a.label.localeCompare(b.label,'sq'));
  }
  // Të njëjtat vende dhe rregulla dukshmërie për kerko.js.
  window.VKPlaces=category=>places(window.VK?.DB||window.VK_DATA,category);
  let materialData;
  async function histories(list,db) {
    if(!list.some(p=>p.document))return;
    materialData ||= window.vkLocalData?.materiale || fetch('data/materiale.json?v='+encodeURIComponent(db._published||2))
      .then(r=>r.ok?r.json():[]).catch(()=>[]);
    const docs=await materialData;
    for(const p of list) {
      if(!p.document)continue;
      const sections=docs.find(d=>d.id===p.document.tekst)?.tekst;
      const i=sections?.sq?.findIndex(s=>s.h==='Historiku'||norm(s.h)===norm(p.name));
      if(i>=0) {
        const section=document.documentElement.lang==='en' && sections.en?.[i] || sections.sq[i];
        p.text.push(...section.p);
      }
    }
  }

  function details(box,p) {
    const actions=tag(box,'nav','','vk-place-actions');
    tag(actions,'a','Shiko në hartë ↗').href=mapLink(p.cat,p.name);
    if(window.VK.sectionStatus('muzeu')==='Publikuar'&&['Kisha','Manastire','Lagje'].includes(p.cat))tag(actions,'a','Në muze ↗').href='index.html?faqja=muzeu&vendi='+encodeURIComponent(p.name);
    if(p.cat==='Lagje')tag(actions,'a','Pemët familjare ↗').href='fiset.html?lagjja='+encodeURIComponent(p.name);
    if(p.document)tag(actions,'a','Lexo dokumentin ↗').href='index.html?faqja=materiale&lloji=materials&id='+encodeURIComponent(p.document.id);
    const extraChurch=/Shën (Athanasit|Kostandinit|Nikodhimit|Parashqevisë|Pandeleimonit)|Profetit Ilia/i.test(p.name);
    const extra=extraChurch&&window.VK.visibleItems('materials').find(m=>m.id==='poster-kishat-e-tjera');
    if(extra&&p.document?.id!==extra.id)tag(actions,'a','Kishat e tjera ↗').href='index.html?faqja=materiale&lloji=materials&id='+extra.id;
    const terms=[p.name,p.alias,p.alias?.split(' (')[0]].filter(x=>x?.length>=4).map(norm);
    const hasName=value=>{
      const text=' '+norm(value).replace(/[^a-z0-9]+/g,' ')+' ';
      return terms.some(t=>['','i','it','t','s'].some(end=>text.includes(' '+t+end+' ')));
    };
    const refs=[];
    for(const [key,route] of [['figures','figurat'],['articles','artikuj'],['books','artikuj']]){
      for(const row of window.VK.visibleItems(key)){
        if(!visible(row)||window.VK.isSampleItem(row,key))continue;
        const explicit=p.document&&p.document.id!=='poster-kishat-e-tjera'&&row.materials?.some(id=>id===p.document.id||p.slug&&id.endsWith('-'+p.slug));
        if(!explicit&&!hasName([row.name,row.title,row.short,row.bio,row.body,row.tags,row.excerpt].filter(Boolean).join(' ')))continue;
        refs.push([row.name||row.title,'index.html?faqja='+route+'&lloji='+key+'&id='+encodeURIComponent(row.id)]);
      }
    }
    if(refs.length){
      tag(box,'h3','Figura dhe botime të lidhura');
      const links=tag(box,'nav','','vk-place-actions');
      for(const [label,url] of refs)tag(links,'a',label+' ↗').href=url;
    }
    if(p.xy?.every(Number.isFinite))tag(box,'small',p.xy[1].toFixed(5)+'° N · '+p.xy[0].toFixed(5)+'° E').translate=false;
    if(p.images.length) {
      const gallery=tag(box,'div','','vk-place-gallery');
      for(const photo of p.images) {
        const fig=tag(gallery,'figure');
        const img=tag(fig,'img');
        img.loading='lazy';img.alt=photo.caption||p.label;
        img.onerror=()=>fig.remove();
        img.src=photo.src;
        if(photo.caption && photo.caption!==p.label)tag(fig,'figcaption',photo.caption);
      }
    }
    const album=tag(box,'div');
    album.dataset.album=p.name;album.dataset.subject=p.cat;album.hidden=true;
    window.VKFillAlbum?.(album);
    const story=tag(box,'div');
    const paint=()=>{
      story.replaceChildren();
      for(const text of p.text)tag(story,'p',text);
    };
    paint();
    return paint;
  }

  function show(category,card) {
    const db=window.VK?.DB || window.VK_DATA;
    const list=places(db,category);
    const dlg=tag(document.body,'dialog','','vk-places');
    dlg.setAttribute('aria-labelledby','vkPlaceTitle');
    dlg.setAttribute('closedby','any');
    const head=tag(dlg,'header');
    const title=tag(head,'h2',card.querySelector('span')?.textContent||names[category]);
    title.id='vkPlaceTitle';
    tag(head,'a','Harta ↗').href=mapLink(category);
    const close=tag(head,'button','×');
    close.setAttribute('aria-label','Mbyll');
    close.autofocus=true;
    close.onclick=()=>dlg.close();
    const tools=tag(head,'div');
    const q=tag(tools,'input');
    q.type='search';q.placeholder='Kërko në emra dhe historik…';
    q.setAttribute('aria-label',q.placeholder);
    const filters=category==='Lagje'||category==='Ura';
    const era=filters && tag(tools,'select');
    if(era) {
      era.setAttribute('aria-label','Periudha');
      for(const [key,text] of [['','Të gjitha'],['current','Aktuale'],['old','Të vjetra']])era.add(new Option(text,key));
      if(category==='Ura')era.add(new Option('Pa klasifikuar','unknown'));
    }
    const status=tag(head,'small');
    status.setAttribute('role','status');
    const rows=tag(dlg,'div','','vk-place-list');
    const entries=list.map(p=>{
      const item=tag(rows,'details');
      const summary=tag(item,'summary');
      tag(summary,'strong',p.label).translate=false;
      if(filters && period[p.period])tag(summary,'small',period[p.period]);
      const entry={item,p};
      item.ontoggle=()=>{
        if(!item.open)return;
        if(!entry.paint)entry.paint=details(tag(item,'article'),p);
        for(const other of entries) if(other.item!==item)other.item.open=false;
        if(item.getBoundingClientRect().top<rows.getBoundingClientRect().top)rows.scrollTop+=item.getBoundingClientRect().top-rows.getBoundingClientRect().top;
      };
      return entry;
    });
    function search(reset) {
      const terms=norm(q.value.trim()).split(/\s+/);
      const selected=era?.value;
      let count=0;
      for(const {item,p} of entries) {
        const text=norm([p.label,p.name,p.alias,...p.text].join(' '));
        const when=!selected || (p.period||'unknown')===selected || (p.period==='both' && selected!=='unknown');
        item.hidden=!when || !terms.every(t=>text.includes(t));
        if(item.hidden)item.open=false;
        else count++;
      }
      status.textContent=count?count+' / '+list.length+' vende':'Asnjë rezultat. Provo një emër tjetër.';
      if(reset)rows.scrollTop=0;
    }
    q.oninput=()=>search(true);
    if(era)era.onchange=()=>search(true);
    search(false);
    dlg.onclose=()=>{if(dlg.dataset.albumOpen){delete dlg.dataset.albumOpen;return}dlg.remove()};
    dlg.showModal();
    histories(list,db).then(()=>{
      if(!dlg.isConnected)return;
      for(const entry of entries)entry.paint?.();
      if(q.value)search(false);
    });
  }

  for(const card of document.querySelectorAll('a.destination[href*="kategoria="]')) {
    const category=new URLSearchParams(card.search).get('kategoria');
    if(!Object.hasOwn(names,category) || !window.HTMLDialogElement)continue;
    card.setAttribute('aria-haspopup','dialog');
    card.addEventListener('click',e=>{
      if(e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !window.VITHKUQ?.points)return;
      show(category,card);
      e.preventDefault();
    });
  }
})();
