/* Çdo koleksion ka adresën e vet, me të njëjtët lexues, arkiv e panel redaktimi. */
(() => {
 'use strict';
 const get=id=>document.getElementById(id);
 const pages={muzeu:'Muzeu digjital',fjalori:'Fjalori',diaspora:'Diaspora',lajme:'Arkivi',foto:'Foto',video:'Video dhe Reels',artikuj:'Libra dhe artikuj',kishat:'Kishat 3D',materiale:'Postera & broshura',alfabeti:'Alfabeti i Vithkuqit',koha:'Vithkuqi në kohë',figurat:'Figurat e shquara',forumi:'Agoraja e Vithkuqit',investime:'Investime',promovim:'Promovim'};
 const params=window.VKAdresa.params();
 const rooms=['muzeu','fjalori','diaspora'];
 const hashRoom=!params.has('faqja')&&rooms.includes(location.hash.slice(1));
 if(hashRoom)params.set('faqja',location.hash.slice(1));
 addEventListener('hashchange',()=>{
   const id=location.hash.slice(1);
   if(rooms.includes(id)&&id!==key)location.replace(url(id));
   else if(hashRoom&&id!==key)location.reload();
 });
 if(params.get('faqja')==='biblioteka')params.set('faqja','artikuj');
 const route=Object.hasOwn(pages,params.get('faqja'))?params.get('faqja'):'';
 const key=['foto','video'].includes(route)?'lajme':route;
 const current=get(key);
 const url=id=>VKAdresa.page(id);
 const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const dateKey=value=>{
   const s=String(value||'').trim(),rev=s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
   return rev?rev[3]+'-'+rev[2].padStart(2,'0')+'-'+rev[1].padStart(2,'0'):s.match(/^\d{4}(?:-\d\d-\d\d)?/)?.[0]||'';
 };
 const link=(id,label)=>{
   const a=document.createElement('a');a.href=url(id);a.textContent=label;
   if(route===id)a.setAttribute('aria-current','page');
   return a;
 };
 const narrow=matchMedia('(max-width:1020px)');
 const grids={lajme:'newsGrid',artikuj:'readingGrid',kishat:'churchGrid',materiale:'matGrid',figurat:'figTimeline',forumi:'forumList',investime:'investGrid',promovim:'promoGrid'};
 const body=document.body;
 body.classList.add(key?'collection':'front');
 body.dataset.page=route||'kreu';
 for(const a of document.querySelectorAll('#pillnav a,#menuLinks a,.brand[href]')){
   const id=a.getAttribute('href').slice(1);
   if(Object.hasOwn(pages,id)){
     a.dataset.destination=id;a.href=url(id);
     if(id===key)a.setAttribute('aria-current','page');
   }else if(id==='kreu')key?a.href=VKAdresa.href('index.html'):a.setAttribute('aria-current','page');
 }
 const archiveLinks=document.createElement('nav');archiveLinks.className='archive-links';
 for(const id of ['lajme','foto','video'])if(key||id!=='lajme')archiveLinks.append(link(id,pages[id]));
 get('lajme').querySelector('h2').after(archiveLinks);
 const isArchive=key==='lajme';
 let from,until,sort,q,counter,dates,types;
 const refresh=()=>key==='artikuj'?readingList():isArchive?window.vkInjectNews?.():window.VK?.renderCollection?.(key);
 function filter(records,findDate,findText=()=>'',findType=()=>true){
   const terms=norm(q?.value).trim().split(/\s+/).filter(Boolean);
   const lo=from?.value,hi=until?.value;
   const rows=records.filter(row=>{
     const stamp=key==='artikuj'?findDate(row).slice(0,4):findDate(row);
     if((lo||hi)&&(!stamp||lo&&stamp<lo||hi&&stamp>hi))return false;
     return findType(row)&&(!terms.length||terms.every(t=>norm(findText(row)).includes(t)));
   });
   if(sort?.value){
     const sign=sort.value==='asc'?1:-1;
     rows.sort((a,b)=>{
       const x=findDate(a),y=findDate(b);
       return x&&y?sign*x.localeCompare(y):Number(!!y)-Number(!!x);
     });
   }
   return rows;
 }
 if(key){
   const family=document.querySelector('.room-family');if(family)family.hidden=true;
   for(const el of document.querySelectorAll('#kreu>section'))if(el!==current)el.classList.add('other-page');
   current.classList.add('current-page');
   const heading=current.querySelector('h2');
   if(route==='foto'||route==='video')heading.textContent=pages[route];
   // Worker-i e ka shkruar tashmë titullin e plotë të adresës.
   if(!VKAdresa.clean||hashRoom)document.title=pages[route]+' · Vithkuqi___';
   const trail=document.createElement('nav');
   trail.className='trail';trail.innerHTML='<a href="'+VKAdresa.href('index.html')+'#'+(rooms.includes(key)?'collections':key)+'">← Kreu</a><span aria-hidden="true">/</span><span>'+pages[route]+'</span>';
   current.before(trail);
   if(!['alfabeti','muzeu','fjalori','diaspora','koha'].includes(key)){
     const head=current.querySelector('.sec__head');
     let controls=document.createElement('div');
     controls.className='collection-controls';
     const year=['artikuj','figurat'].includes(key);
     const dt=year?'number" min="1" max="9999" placeholder="Viti':'date';
     dates=year||['lajme','artikuj','materiale','forumi'].includes(key);
     controls.innerHTML=(isArchive||key==='figurat'?'':'<input type="search" id="localQuery" aria-label="Kërko" placeholder="Kërko këtu…" autocomplete="off">')
       +(dates?'<label>Nga<input id="startDate" type="'+dt+'"></label><label>Deri<input id="endDate" type="'+dt+'"></label><select id="sortDate" aria-label="Renditja"><option value="">Renditja fillestare</option><option value="desc">Më të rejat</option><option value="asc">Më të vjetrat</option></select>':'')
       +(key==='artikuj'?'<select id="bookType" aria-label="Lloji"><option value="book" selected>Libra</option><option value="article">Artikuj</option><option value="study">Studime</option><option value="ref">Referenca</option><option value="">Të gjitha</option></select>':'')
       +'<button id="resetPage" type="button">Pastro filtrat</button>';
     if(isArchive)controls.prepend(get('archiveSearch'),get('archiveTopic'));
     if(key==='figurat')controls.prepend(get('figQuery'));
     const chips=head.querySelector('.chips,.seg');
     if(chips)chips.before(controls);else head.append(controls);
     q=get('localQuery');from=get('startDate');until=get('endDate');sort=get('sortDate');types=get('bookType');
     if(types){
       const category=params.get('lloji');
       types.value=location.hash&&get(location.hash.slice(1))?.matches('.ref-card')?'ref':
         category!==null&&Array.from(types.options).some(o=>o.value===category)?category:'book';
     }
     for(const el of [q,from,until,sort,types])el?.addEventListener('input',refresh);
     counter=document.createElement('p');counter.className='collection-count';counter.setAttribute('role','status');head.append(counter);
     get('resetPage').onclick=()=>{
       controls.querySelectorAll('input,select').forEach(el=>el.value='');
       if(types)types.value='book';
       const first=head.querySelector('[data-mcat],[data-fcat],[data-ncat],#forumSeg button');
       if(isArchive)window.vkInjectNews(window.VKPages.format);
       else if(first)first.click();else refresh();
     };
   }
 }else{
   for(const [id,grid] of Object.entries(grids)){
     const sec=get(id);
     const more=link(id,'Shiko më shumë');more.className='open-collection';
     more.setAttribute('aria-label','Shiko më shumë · '+pages[id]);
     sec.append(more);
   }
   const glyphLink=link('alfabeti','Shiko më shumë');glyphLink.className='open-collection';
   get('alfabeti').append(glyphLink);
 }
 function readingList(){
   const records=[];
   for(const [section,col,kind] of [['articlesGrid','articles','article'],['shelf','books','book']]){
     const data=new Map((window.VK?.DB?.[col]||[]).map(item=>[String(item.id),item]));
     for(const el of get(section).children){
       if(el.matches('.empty')){el.hidden=true;continue;}
       const id=el.dataset[kind]||el.querySelector('[data-'+kind+']')?.dataset[kind];
       const item=data.get(id)||{};
       records.push({el,kind,access:'read',date:dateKey(item.date||item.year),
         text:[el.textContent,item.title,item.body,item.tags,item.description,item.author,item.year].join(' ')});
     }
   }
   const refs=[...get('readingGrid').querySelectorAll('.ref-card')];
   for(const el of refs)records.push({el,kind:el.dataset.kind,access:'ref',date:el.dataset.year||'',text:el.textContent});
   if(!key){
     const books=records.filter(r=>r.kind==='book'&&r.access==='read');
     const preview=(books.length?books:records).slice(0,narrow.matches?2:3);
     records.forEach(r=>r.el.hidden=!preview.includes(r));
     return;
   }
   const chosen=types.value;
   get('artikuj').dataset.reading=chosen;
   const result=filter(records,r=>r.date,r=>r.text,r=>chosen==='book'?r.kind==='book'&&r.access==='read':!chosen||r.kind===chosen||r.access===chosen);
   records.forEach(r=>r.el.hidden=true);
   result.forEach((r,i)=>{r.el.hidden=false;r.el.style.order=String(i);});
   counter.textContent=result.length?result.length+(result.length===1?' rezultat':' rezultate'):'Asnjë rezultat. Provo të ndryshosh filtrat.';
 }
 const bindings={materiale:['materials','mat'],figurat:['figures','figure'],kishat:['churches','church'],investime:['investments','invest'],promovim:['promos','promo'],forumi:['forum','thread']};
 function attach(id){
   const grid=get(grids[id]);
   if(id==='artikuj'){
     const observer=new MutationObserver(readingList);
     for(const section of ['articlesGrid','shelf'])observer.observe(get(section),{childList:true});
     if(!key)narrow.addEventListener('change',readingList);
     readingList();return;
   }
   function update(){
     const cards=[...grid.children].filter(el=>!el.matches('.empty,.vkig-queue,.vkig-note'));
     if(!key){
       const max=(narrow.matches||id==='figurat')?2:3;
       cards.forEach((el,i)=>el.hidden=i>=max);
       return;
     }
     if(id!==key||isArchive)return;
     const [col,attr]=bindings[id],data=window.VK?.DB?.[col]||[];
     const records=cards.map(el=>{
       const value=el.dataset[attr]||el.querySelector('[data-'+attr+']')?.dataset[attr];
       const item=data.find(e=>String(e.id)===value)||{};
       const d=item.year||item.date||item.born;
       return {el,date:dateKey(d),text:[el.textContent,item.title,item.body,item.tags,item.description,item.author].join(' ')};
     });
     const result=filter(records,r=>r.date,r=>r.text);
     records.forEach(r=>{r.el.hidden=!result.includes(r);r.el.style.order='';});
     result.forEach((r,i)=>r.el.style.order=String(i));
     const empty=grid.querySelector('.empty');if(empty)empty.hidden=true;
     counter.textContent=result.length?result.length+(result.length===1?' rezultat':' rezultate'):'Asnjë rezultat. Provo të ndryshosh filtrat.';
   }
   new MutationObserver(update).observe(grid,{childList:true});update();
   if(!key)narrow.addEventListener('change',update);
 }
 for(const id in grids)if(!key||id===key)attach(id);
 if(key==='materiale'&&params.has('id'))addEventListener('vk-ready',()=>{
   const id=params.get('id');
   if(params.has('lloji'))return; // shpernda.js e hap
   const item=window.VK.visibleItems('materials').find(m=>m.id===id&&m.tekst&&!m.private);
   if(item)window.VK.readItem('materials',item.id);
   else window.VK.toast('Ky material nuk është i disponueshëm.');
 },{once:true});
 window.VKPages={key,route,dateKey,
   format:route==='foto'?'Foto':route==='video'?'Video':'Të gjitha',
   archive(rows){return isArchive?filter(rows,p=>dateKey(p.date)):rows;},
   count(n){if(isArchive&&counter)counter.textContent=n+(n===1?' rezultat':' rezultate');}};
})();
