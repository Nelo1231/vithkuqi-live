(() => {
 'use strict';
 const V=window.VK,E=V.esc,db=()=>V.DB,$=id=>document.getElementById(id);
 const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const encode=encodeURIComponent;
 const name=q=>({'Grekas (Krekas)':'Grekasi',Saraq:'Saraqi',Dukas:'Dukasi','Nasto Kroi':'Kroi i Nastos'})[q]||q;
 const placeData=()=>[...new Set([...Object.keys(db().quarters||{}),...VITHKUQ.points.map(p=>p.name),...(db().atlasEdits||[]).map(p=>p.name)].filter(Boolean).map(name))];
 const alias={Grekasi:['grekas','krekas','lagjja grekas','lagjen grekas'],Dukasi:['dukas'],Saraqi:['saraq'],'Kroi i Nastos':['nasto kroi','nastokroi'],'Manastiri i Apostujve Pjetër dhe Pavël':['apostujve','pjetrit dhe pavlit'],'Kisha e Anargjendëve Kozma dhe Damian':['anargjend'],'Kisha e Kryeengjëjve Mikael dhe Gabriel':['kryeengjej']};
 const canonical=p=>placeData().find(n=>[norm(n),...(alias[n]||[])].includes(norm(name(p))))||name(p);
 const rel=(p,t)=>{
   const n=norm(p),terms=[n,...(alias[p]||[])];
   if(/^kisha|^manastiri/.test(n))terms.push(n.replace(/^(kisha e |manastiri i )/,''));
   return terms.some(q=>q&&(' '+t+' ').includes(' '+q));
 };
 const safe=(v,type='image')=>typeof v==='string'&&(/^(media|materiale|assets)\/(?!.*\.\.)/.test(v)||new RegExp('^data:'+type+'/(jpeg|webp|gif|png|mpeg|wav|mp4|ogg|webm);base64,','i').test(v))?E(v):'';
 const audio=t=>safe(t,'audio')?'<audio controls controlslist="nodownload" preload="none" src="'+safe(t,'audio')+'"></audio>':'';
 const placeURL=p=>'index.html?faqja=muzeu&vendi='+encode(p);
 const available=()=>document.body.classList.contains('is-admin')||(V.sectionStatus?.('muzeu')??'Publikuar')==='Publikuar';
 const placeLink=p=>p&&available()?'<a class="vk-tie" href="'+placeURL(p)+'">'+E(p)+' ↗</a>':'';
 const published=o=>!o.private&&!o.draft&&(!o.visibility||o.visibility==='Publikuar');
 const listed=key=>key==='museum'&&!available()?[]:(V.visibleItems(key)||[]).filter(published);
 const yearBook={'C_XvMVnu6k8':1697,DIpOZUpq6GR:1773,DRzAGYFCPYS:1908,'C-ktRGLsge9':1930,'C-ks6IBsz_e':1930,'C-qgf6aOwYR':1930};
 const labels={'C_XvMVnu6k8':'Ungjilli i kishës së Kryeengjëjve',DIpOZUpq6GR:'Zbritja në Hadh',DRzAGYFCPYS:'Valët e Detit · Spiro Dine','C-ktRGLsge9':'Vithkuqi në objektivin e Vangjush Mios','C-ks6IBsz_e':'Lagjet e Vithkuqit nga Miçuçi','C-qgf6aOwYR':'Pamje të Vithkuqit, 1930–1935'};
 let docs=window.vkLocalData?.materiale||[],all=[],worldTask;
 const excerpt=o=>[o.body,o.short,o.description,o.excerpt,o.caption,o.bio,o.source,o.author].filter(Boolean).join(' ');
 function items(){
   if(!available())return [];
   const records=[];
   const append=(col,o,kind,title,img,year,extra='')=>{
     const text=[title,o.name,excerpt(o),o.place,...(o.topics||[]),extra].filter(Boolean).join(' ');
     records.push({id:col+'/'+o.id,col,o,kind,title:title||kind,img:safe(img),year:String(year||''),text:norm(text),caption:o.body||o.short||o.description||o.excerpt||'',links:[]});
   };
   for(const o of listed('museum'))append('museum',o,o.category,o.title,o.image,o.year,[o.exhibition,o.inventoryNo,norm(o.inventoryNo).replaceAll(' ','')].join(' '));
   for(const o of window.vkChroniclesAPI?.live()||[]){
     if(o.scheduled||o.prit)continue;
     append('post',o,o.category||'Kronikë',labels[o.id]||o.title,o.thumb||o.full,yearBook[o.id],o.caption);
   }
   for(const o of listed('materials')){
     if(!['Poster','Fletëpalosje','Broshurë'].includes(o.kind))continue;
     const d=docs.find(e=>e.id===o.tekst);
     append('materials',o,'Postera dhe broshura',o.title+' · '+(o.kind==='Fletëpalosje'?'Broshurë':o.kind),o.cover,'',JSON.stringify(d?.tekst?.sq||''));
   }
   for(const o of listed('figures'))append('figures',o,'Figura',o.name,o.portrait,o.born);
   for(const o of listed('articles'))append('articles',o,'Artikuj',o.title,o.cover,o.year);
   for(const o of listed('books'))append('books',o,'Libra',o.title,o.cover,o.year);
   for(const link of db().links||[]){
     const r=records.find(r=>r.id===link.subject);
     if(r){r.links.push(link);if(link.year)r.year=String(link.year);}
   }
   return records;
 }
 // Përmbledhja përdoret si në vitrinë, ashtu edhe në katalog.
 function labelData(item){
   const {o,kind,title,year}=item;
   const inventory=String(o.inventoryNo??'').trim();
   const author=String(o.author||'').trim();
   const heading=year&&title.endsWith(' ('+year+')')?title.slice(0,-year.length-3):title;
   const facts=[author,o.place].filter(Boolean).join(' · ');
   const meta=[kind,year,inventory&&'Nr. inv. '+inventory].filter(Boolean).join('   ·   ');
   const description=String(o.short||o.description||o.excerpt||item.caption||o.caption||o.body||'').replace(/\s+/g,' ').trim();
   const summary=description.length<=240?description:description.slice(0,239).replace(/\s+\S*$/,'')+'…';
   return {heading,meta,facts,summary:description===title?'':summary};
 }
 function label(item,room){
   const {heading,meta,facts,summary}=labelData(item);
   const where=item.o.exhibition||room;
   return '<span class="exhibit-label"><small>'+E(meta)+'</small><b>'+E(heading)+'</b>'+
     (facts?'<em>'+E(facts)+'</em>':'')+
     (summary?'<span class="exhibit-text">'+E(summary)+'</span>':'')+
     (where&&where!==item.kind?'<span class="exhibit-room">'+E(where)+'</span>':'')+'</span>';
 }
 function show(item){
   if(!item||!available()||!published(item.o))return;
   const {col,o}=item;
   if(col==='post')return o.is_video?window.vkChroniclesAPI.openCinema(o.id):window.vkChroniclesAPI.openPost(o.id);
   if(col==='museum'){
     const details=[['Nr. i inventarit',o.inventoryNo],['Viti',o.year],['Ekspozita',o.exhibition]].filter(([,v])=>v);
     const meta=details.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+E(v)+'</dd></div>').join('');
     V.openModal('<div class="curated"><small>'+E(o.category)+'</small><h2>'+E(o.title)+'</h2>'+
       (meta?'<dl class="museum-record">'+meta+'</dl>':'')+
       (safe(o.image)?'<img src="'+safe(o.image)+'" alt="'+E(o.title)+'">':'')+audio(o.audio)+
       (o.body?'<h3>Historiku</h3><p>'+E(o.body)+'</p>':'')+
       (document.body.classList.contains('is-admin')&&o.source?'<small>'+E(o.source)+'</small>':'')+placeLink(o.place)+'</div>','',['museum',o.id]);
     if(o.gallerySlot && safe(o.image)) window.VKObjectView?.(o,safe(o.imageBack)?o.imageBack:'');
   }else V.readItem(col,o.id);
 }
 function onPlace(p){
   const key=Object.keys(db().quarters||{}).find(q=>name(q)===p);
   const q=db().quarters?.[key];
   const edit=db().atlasEdits?.find(e=>name(e.name)===p);
   const history=edit?.history||q?.history||'';
   const links={Grekasi:['Kroi i Nastos'],Saraqi:['Manastiri i Shën Nikollës'],Dukasi:['Kisha e Shën Parashqevisë'],Borisht:['Manastiri i Apostujve Pjetër dhe Pavël'],'Kroi i Nastos':['Grekasi']};
   const linked=links[p]||[];
   const titles=linked.map(placeLink).join('');
   const words=listed('words').filter(w=>w.place===p);
   const world=listed('diaspora').filter(w=>w.place===p);
   return '<div class="local-context"><h3>'+E(p)+'</h3><p>'+E(history)+'</p><div><a class="vk-tie" href="harta.html?vendi='+encode(p==='Kroi i Nastos'?'Nasto Kroi':p)+'">Shiko në hartë ↗</a>'+
     (q||edit?.cat==='Lagje'?'<a class="vk-tie" href="fiset.html?lagjja='+encode(p)+'">Familjet e lagjes ↗</a>':'')+titles+
     (words.length?'<a class="vk-tie" href="index.html?faqja=fjalori&vendi='+encode(p)+'">Fjalori i vendit ↗</a>':'')+
     (world.length?'<a class="vk-tie" href="index.html?faqja=diaspora&id='+encode(world[0].id)+'">Diaspora ↗</a>':'')+'</div></div>';
 }
 function museum(){
   const box=$('museumRoom'),params=window.VKAdresa.params();
   let place=canonical(params.get('vendi')||''),limit=9;
   const places=placeData();
   const pOptions=places.sort((a,b)=>a.localeCompare(b,'sq')).map(n=>'<option>'+E(n)+'</option>').join('');
   box.innerHTML='<div class="exhibits"></div><div class="collection-controls"><input type="search" id="museumSearch" aria-label="Kërko në muze" placeholder="Kërko emër, dokument ose fjalë në tekst…"><select id="museumPlace" aria-label="Vendi"><option value="">Të gjitha vendet</option>'+pOptions+'</select><select id="museumKind" aria-label="Koleksioni"></select><select id="museumTime" aria-label="Periudha"><option value="">Çdo periudhë</option><option value="1">Deri më 1799</option><option value="2">1800 – 1911</option><option value="3">1912 – 1944</option><option value="4">Pas vitit 1944</option></select><button class="vk-tie" id="clearGallery">Pastro filtrat</button></div><div id="context"></div><p role="status" class="collection-count" id="museumCount"></p><div class="object-grid" id="museumList"></div><button id="moreObjects" class="open-collection">Shfaq të tjera</button>';
   const sel=$('museumPlace'),kind=$('museumKind'),query=$('museumSearch'),era=$('museumTime');
   query.placeholder='Kërko emër, nr. inventari ose ekspozitë…';
   sel.value=place;query.value=params.get('q')||'';
   const series=[['C_XvMVnu6k8','Dokumente historike','Fletët e historisë'],['DIpOZUpq6GR','Ikona e afreske','Arti i shenjtë'],['C-ktRGLsge9','Foto historike','Kujtesa në fotografi']];
   function catalog(){
     box.hidden=!available();
     if(box.hidden){all=[];$('museumList').replaceChildren();return;}
     const before=kind.value;
     all=items();
     const rooms=window.VKRooms.rooms(all);
     const pages=window.VKFloorPlan.build(all,rooms);
     const used=new Set();
     let position=0;
     for(const page of pages)for(const r of page.items){
       if(!r)continue;
       used.add(page.roomId);
       r.room=rooms[page.wing];
       r.position=position++;
       r.text+=' '+norm(r.room.title+' '+(r.room.description||''));
     }
     const kinds=[...new Set(all.flatMap(r=>[r.kind,...(r.o.topics||[])]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'sq'));
     kind.replaceChildren(new Option('Të gjitha koleksionet',''),...kinds.map(n=>new Option(n,n)));
     if(used.size){
       const group=document.createElement('optgroup');
       group.label='Dhomat e muzeut';
       for(const room of rooms)if(used.has(room.id))group.append(new Option(room.title,'room:'+room.id));
       kind.add(group,1);
     }
     if([...kind.options].some(option=>option.value===before))kind.value=before;
     box.querySelector('.exhibits').innerHTML=series.map(([id,k,t])=>{
       const r=all.find(r=>r.o.id===id);return r?.img?'<button data-series="'+E(k)+'"><img src="'+r.img+'" alt=""><span>'+E(t)+'</span><i>↗</i></button>':'';
     }).join('');
     draw();
   }
   function draw(){
     place=sel.value;
     const words=norm(query.value).split(' ').filter(Boolean);
     const core=['Grekasi','Saraqi','Dukasi'].includes(place);
     const rows=all.filter(r=>{
       if(place&&!r.links.some(l=>l.place===place)&&!rel(place,r.text)&&!(core&&r.o.id==='fg-vangjush-mio')&&!(place==='Bredhas'&&r.o.id==='fg-naum'))return false;
       if(kind.value.startsWith('room:')){
         if(r.room?.id!==kind.value.slice(5))return false;
       }else if(kind.value&&kind.value!==r.kind&&!r.o.topics?.includes(kind.value))return false;
       if(era.value){
         const year=Number(r.year.match(/\d{4}/)?.[0]);
         if(!year||String(year<1800?1:year<1912?2:year<1945?3:4)!==era.value)return false;
       }
       return words.every(w=>r.text.includes(w)||r.year.includes(w));
     });
     rows.sort((a,b)=>(a.position??Infinity)-(b.position??Infinity)||Number(!!b.links.length)-Number(!!a.links.length)||Number(!!b.year)-Number(!!a.year));
     $('context').innerHTML=place?onPlace(place):'';
     box.querySelector('.exhibits').hidden=!!place;
     for(const b of box.querySelectorAll('[data-series]'))b.setAttribute('aria-pressed',String(kind.value===b.dataset.series));
     $('museumCount').textContent=rows.length?rows.length+' materiale'+(era.value?' me datim historik':''):'Nuk ka materiale për këto filtra.';
     $('museumList').innerHTML=rows.slice(0,limit).map(r=>{
       const link=r.links.find(l=>l.place===place);
       return '<button class="museum-card" data-item="'+E(r.id)+'">'+(r.img?'<img loading="lazy" decoding="async" src="'+r.img+'" alt="">':'')+label(r,link?.title||r.room?.title)+'</button>';
     }).join('');
     $('moreObjects').hidden=limit>=rows.length;
   }
   $('moreObjects').onclick=()=>{limit+=9;draw();};
   for(const field of [sel,kind,query,era])field.oninput=()=>{limit=9;draw();};
   $('clearGallery').onclick=()=>{sel.value=kind.value=query.value=era.value='';limit=9;draw();};
   box.onclick=e=>{
     const b=e.target.closest('button');if(!b)return;
     if(b.dataset.series){kind.value=kind.value===b.dataset.series?'':b.dataset.series;limit=9;draw();}
     if(b.dataset.item)show(all.find(r=>r.id===b.dataset.item));
   };
   let queued=false;
   function scheduleCatalog(){
     if(queued)return;
     queued=true;
     requestAnimationFrame(()=>{queued=false;catalog()});
   }
   scheduleCatalog();
   window.addEventListener('vk-archive',scheduleCatalog);
   window.addEventListener('vk-ready',scheduleCatalog);
   window.addEventListener('vk-content',scheduleCatalog);
   if(!docs.length)fetch('data/materiale.json').then(r=>r.json()).then(d=>{docs=d;catalog();}).catch(()=>{});
 }

 function words(){
   const box=$('wordRoom'),place=window.VKAdresa.params().get('vendi');
   box.innerHTML='<div class="word-studio"><div><h3>Shkruaj me alfabetin e Naumit</h3><textarea id="scriptText" maxlength="320" rows="2" placeholder="Shkruaj një emër…" aria-label="Tekst në shqip" translate="no">Vithkuqi</textarea><div class="script-preview" translate="no" aria-live="polite"></div><div class="keyline"><button class="vk-tie" id="copyScript">Kopjo shkrimin</button><a class="vk-tie" href="index.html?faqja=alfabeti">Abetarja ↗</a></div><small id="scriptNote"></small></div><div class="virtualKeys" translate="no"></div></div><div class="collection-controls"><input type="search" aria-label="Kërko në fjalor" id="lookupWord" placeholder="Kërko fjalën ose kuptimin…"><select id="whereWord" aria-label="Vendi"></select></div><p class="collection-count">Fjalë të përdorura në dëshmitë e Vithkuqit. Përzgjidh një fjalë për shembullin dhe burimin.</p><div id="wordCards"></div>';
   const latin='a b c ç d dh e ë f g h i j k l ll m n nj o p q r s sh t th u v x y z gj zh rr xh'.split(' ');
   const codes=[0,1,3,4,5,6,7,8,9,10,12,14,16,17,18,19,20,21,22,23,24,25,26,28,29,30,31,32,33,34,36,37];
   const input=$('scriptText'),view=box.querySelector('.script-preview'),keyboard=box.querySelector('.virtualKeys'),copy=$('copyScript');
   function convert(){
     const tokens=input.value.match(/dh|ll|nj|sh|th|gj|zh|rr|xh|[\s\S]/giu)||[];
     let extra=false;
     view.replaceChildren();
     for(const token of tokens){
       const k=latin.indexOf(token.toLowerCase());
       if(k===-1)view.append(token);
       else if(k>=codes.length){
         extra=true;
         const symbol=$('alphaGrid').querySelector('[data-letter="'+(k+3)+'"] svg')?.cloneNode(true);
         if(symbol){symbol.setAttribute('class',token[0]===token[0].toLowerCase()?'minor':'major');view.append(symbol);}
         else view.append(token);
       }else view.append(String.fromCodePoint(0x10570+codes[k]+(token[0]===token[0].toLowerCase()?39:0)));
     }
     copy.hidden=extra||!tokens.length;
     $('scriptNote').textContent=extra?'Gj, Zh, Rr dhe Xh shfaqen si vizatime plotësuese.':'Transliterim sipas tabelës së koleksionit.';
   }
   keyboard.innerHTML=latin.map((v,i)=>'<button type="button" data-letter-key="'+v+'">'+($('alphaGrid').querySelector('[data-letter="'+([0,1,3,4,5,6,7,8,9,10,11,13,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38][i])+'"] span')?.innerHTML||'')+'<small>'+v+'</small></button>').join('')+'<button data-letter-key=" ">␣</button><button data-letter-key="del">⌫</button>';
   keyboard.onclick=e=>{
     const key=e.target.closest('button')?.dataset.letterKey;if(!key)return;
     const a=input.selectionStart,b=input.selectionEnd;
     if(key==='del')input.setRangeText('',a===b?Math.max(0,a-1):a,b,'end');
     else if(input.value.length+key.length-(b-a)<=320)input.setRangeText(key,a,b,'end');
     convert();
   };
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(view.innerText);V.toast('Shkrimi u kopjua');}catch{getSelection().selectAllChildren(view);V.toast('Kopjo shkrimin e përzgjedhur');}};
   input.oninput=convert;convert();
   const list=listed('words'),where=$('whereWord'),q=$('lookupWord');
   where.replaceChildren(new Option('Çdo vend',''),...[...new Set(list.map(x=>x.place).filter(Boolean))].map(x=>new Option(x,x)));
   if(place)where.value=place;
   function define(){
     const filtered=list.filter(x=>(!where.value||x.place===where.value)&&norm([x.title,x.body,x.origin,x.example].join(' ')).includes(norm(q.value))).sort((a,b)=>a.title.localeCompare(b.title,'sq'));
     $('wordCards').innerHTML=filtered.map(x=>'<details class="word-card"><summary><b>'+E(x.title)+'</b><span>'+E(x.body)+'</span></summary><div><p>'+E(x.example)+'</p>'+audio(x.audio)+'<p>'+E(x.origin)+'</p>'+(document.body.classList.contains('is-admin')&&x.source?'<small>'+E(x.source)+'</small>':'')+placeLink(x.place)+V.editAction('words',x.id)+'</div></details>').join('')||'<p>Nuk u gjet asnjë fjalë.</p>';
   }
   where.onchange=q.oninput=define;define();
 }
 function diaspora(){
   if(!window.VKWorld){
     if(!worldTask){worldTask=document.createElement('script');worldTask.src='assets/atlas/bota.js';worldTask.onload=diaspora;document.head.append(worldTask);}
     return;
   }
   const box=$('worldRoom'),entries=listed('diaspora');
   const list=entries.filter(e=>e.city&&String(e.lat).trim()&&String(e.lon).trim()&&Math.abs(+e.lat)<=90&&Math.abs(+e.lon)<=180);
   const params=window.VKAdresa.params();
   let selected=list.find(x=>x.id===params.get('id'))||list[0];
   const point=([x,y])=>[(x+180)*3,(90-y)*3];
   const shape=window.VKWorld.map(ring=>'M'+ring.map(point).map(p=>p.join(',')).join('L')+'Z').join('');
   const [a,b]=point([20.58,40.52]);
   box.innerHTML='<div class="geo-scene"><svg id="sphere" viewBox="0 0 1080 490" aria-label="Harta e kontributeve" role="img"><path fill-rule="evenodd" d="'+shape+'"/><g id="arcs"></g></svg><div id="biopic"></div><small class="ne" translate="no">Natural Earth · 1:110m</small></div><div class="collection-controls"><input type="search" id="citySearch" aria-label="Kërko një qytet ose emër" placeholder="Kërko qytet, emër ose shoqatë…"></div><div class="citylist" id="citylist"></div>';
   const q=$('citySearch');
   function draw(){
     const rows=list.filter(o=>norm([o.city,o.title,o.country,o.body,o.year].join(' ')).includes(norm(q.value)));
     if(!rows.includes(selected))selected=rows[0];
     $('arcs').innerHTML=rows.map((o,i)=>{
       const [x,y]=point([+o.lon,+o.lat]);
       return '<g data-city="'+i+'" class="'+(o===selected?'lit':'')+'"><path d="M'+a+' '+b+' Q'+(x+a)/2+' '+(Math.min(b,y)-Math.min(95,Math.abs(x-a)*.27+22))+' '+x+' '+y+'"/><circle cx="'+x+'" cy="'+y+'" r="5"><title>'+E(o.city)+'</title></circle></g>';
     }).join('')+'<circle cx="'+a+'" cy="'+b+'" r="4"/>';
     $('citylist').innerHTML=rows.map((o,i)=>'<button data-city="'+i+'" aria-pressed="'+(o===selected)+'"><span>'+E(o.year)+'</span><b>'+E(o.city)+'</b><span>'+E(o.title)+'</span></button>').join('');
     const o=selected;
     $('biopic').innerHTML=o?'<small>'+E(o.city)+' · '+E(o.country)+' · '+E(o.year)+'</small><h3>'+E(o.title)+'</h3><p>'+E(o.body)+'</p>'+(document.body.classList.contains('is-admin')&&o.source?'<small>'+E(o.source)+'</small>':'')+'<div>'+(listed('figures').some(x=>x.id===o.figure)?'<button class="vk-tie" data-figure="'+E(o.figure)+'">Biografia ↗</button>':'')+placeLink(o.place)+V.editAction('diaspora',o.id)+'</div>':'Nuk ka rezultate.';
     for(const el of box.querySelectorAll('[data-city]'))el.onclick=()=>{selected=rows[+el.dataset.city];draw();};
   }
   q.oninput=draw;draw();
 }
 // Për kerko.js: [lloji, titulli, teksti, hapja ose null, id, adresa, fotoja].
 function search(){
   const page=(id,query)=>VKAdresa.href('index.html?faqja='+id+'&'+query);
   return [...listed('words').map(o=>['Fjalori',o.title,o.body,null,o.id,page('fjalori','q='+encode(o.title))]),
     ...listed('museum').map(o=>['Muzeu',o.title,[o.inventoryNo,o.year,o.exhibition,o.body].filter(Boolean).join(' · '),()=>show({col:'museum',o}),o.id,page('muzeu','q='+encode(o.title)),safe(o.image)&&o.image]),
     ...listed('diaspora').map(o=>['Diaspora',o.title,[o.city,o.country,o.year,o.body].filter(Boolean).join(' · '),null,o.id,page('diaspora','id='+encode(o.id))])];
 }
 window.VKDiscover={items,places:placeData,search,show,available,labelData,label};
 function render(){
   if(VKPages.key==='fjalori'){words();const q=window.VKAdresa.params().get('q');if(q){$('lookupWord').value=q;$('lookupWord').oninput();}}
   if(VKPages.key==='diaspora')diaspora();
 }
 if(VKPages.key==='muzeu')museum();
 if(document.body.classList.contains('ready'))render();
 window.addEventListener('vk-ready',render);
 window.addEventListener('vk-content',render);
})();
