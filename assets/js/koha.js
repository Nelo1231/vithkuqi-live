/* Kronologjia mbështetet në objektet e arkivit publik dhe redaktohet atje. */
(() => {
  'use strict';
  const root=document.getElementById('koha');
  if(!root || !window.VK)return;
  if(window.VKPages?.key==='koha'){
    // Faqja e plotë, me hartën dhe boshtin kohor, ngarkohet vetëm te /koha.
    const files=(root.dataset.skedare||'').split(/\s+/).filter(Boolean),done=new Map();
    const add=src=>{
      if(!done.has(src))done.set(src,new Promise((ok,fail)=>{
        const style=/\.css(?:\?|$)/.test(src),el=document.createElement(style?'link':'script');
        if(style){el.rel='stylesheet';el.href=src}else{el.async=false;el.src=src}
        el.onload=ok;el.onerror=()=>{el.remove();done.delete(src);fail(Error(src))};
        document.head.append(el);
      }));
      return done.get(src);
    };
    const pick=(...names)=>names.map(name=>files.find(src=>src.split('?')[0].endsWith('/'+name))).filter(Boolean);
    window.VKKohaFiles={pick,load:(...names)=>Promise.all(pick(...names).map(add))};
    window.VKKohaFiles.load('koha-harta.css','koha.js','gjeo.js','koha-harta.js').catch(()=>{
      root.innerHTML='<h2 class="sec__title">Vithkuqi në kohë</h2><p class="koh-empty">Kronologjia nuk u ngarkua. Kontrollo lidhjen dhe rifresko faqen.</p>';
    });
    return;
  }
  if(window.VKPages?.key)return;
  const V=window.VK, esc=x=>V.esc(String(x??''));
  const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const months='janar shkurt mars prill maj qershor korrik gusht shtator tetor nëntor dhjetor'.split(' ');
  const clock=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit'});
  const today=()=>Object.fromEntries(clock.formatToParts(new Date()).map(x=>[x.type,+x.value]));
  const tabs=['Kronologjia','Kalendari','Kujtesa gojore'];
  const history=[],calendar=[],oral=[];
  let tab=0,filter='',limit=3,now=today(),shown=[];
  const admin=()=>document.body.classList.contains('is-admin');
  const records=col=>V.visibleItems(col).filter(x=>x?.id&&!V.isSampleItem(x,col));
  const dateText=(d,m)=>d+' '+months[m-1];
  const annual=(base,d,m,label,year=0,recurring=true)=>{
    if(!m||!d||new Date(2000,m-1,d).getMonth()!==m-1)return;
    let y=recurring?Math.max(now.year,year):year;
    if(recurring&&(m<now.month||m===now.month&&d<now.day))y++;
    if(recurring&&d===29&&m===2)while(new Date(y,1,29).getMonth()!==1)y++;
    const diff=Date.UTC(y,m-1,d)-Date.UTC(now.year,now.month-1,now.day);
    calendar.push({...base,period:dateText(d,m)+(recurring?'':' '+year),label:(diff===0?'Si sot · ':'')+label,month:m,diff});
  };
  function collect(){
    history.length=calendar.length=oral.length=0;
    now=today();
    for(const f of records('figures')){
      const row={col:'figures',id:f.id,title:f.name,detail:f.short||f.role,year:+f.year,period:f.activeYears||[f.born,f.died].filter(Boolean).join(' – '),label:f.category||'Figurë'};
      if(row.year&&row.period)history.push(row);
      for(const key of ['born','died']){
        const match=String(f[key]||'').match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/);
        if(match)annual(row,+match[1],months.indexOf(match[2].toLowerCase())+1,(key==='born'?'Lindja · ':'Ndarja nga jeta · ')+match[3],+match[3]);
      }
      // Datat e mëposhtme ruhen vetëm kur përmenden në biografinë përkatëse.
      if(f.id==='fg-nikodhimi'&&/(?:çdo 10 korrik kremtohet panairi|festa në Vithkuq kremtohet çdo 10 korrik)/i.test(f.bio))
        annual({...row,title:'Panairi i Shën Nikodhimit',detail:'Festa e fshatit në kishën e Shën Nikodhimit.'},10,7,'Festë e Vithkuqit');
      if(f.id==='fg-jorgji-kroi'&&/25 janar 1945/i.test(f.bio)&&f.died==='1945')annual(row,25,1,'Ndarja nga jeta · 1945',1945);
    }
    for(const b of records('books')){
      if(/^\d{4}$/.test(b.year))history.push({col:'books',id:b.id,title:b.title,label:'Botim',year:+b.year,period:b.year,detail:b.author||b.description});
    }
    const dates=[
      ['broshure-shen-gjergji',4,4,1896,'Kisha e Shën Gjergjit','Data e gdhendjes sipas mbishkrimit të dokumentuar në broshurë.'],
      ['poster-shen-nikolla',20,5,2022,'Kisha e Shën Nikollës','Përurimi i kishës së rindërtuar.'],
      ['broshure-shen-nikodhimi',10,7,0,'Festa e Shën Nikodhimit','Kremtimi i përvitshëm në Vithkuq.'],
      ['poster-kishat-e-tjera',20,7,1938,'Kisha e Profetit Ilia','Në ditën e festës së Profetit Ilia, kisha u hap për shërbesa liturgjike.']
    ];
    for(const [id,d,m,year,title,detail] of dates){
      if(!records('materials').some(x=>x.id===id))continue;
      const row={col:'materials',id,title,year,period:dateText(d,m)+' '+year,label:'Trashëgimi kishtare',detail};
      if(year)history.push(row);
      if(!year&&calendar.some(c=>c.id==='fg-nikodhimi'&&c.month===m))continue;
      annual(row,d,m,year?'Përvjetor · '+year:'Festë e Vithkuqit',year);
    }
    for(const a of records('articles')){
      const tags=norm(a.tags).split(',').map(x=>x.trim());
      const [year,m,d]=String(a.date||'').split('-').map(Number);
      const row={col:'articles',id:a.id,title:a.title,detail:a.excerpt||a.author,period:year||'',year,label:'Ngjarje'};
      if(tags.includes('ngjarje')&&year)history.push(row);
      const event=tags.find(t=>['feste','kalendar','pervjetor','ngjarje'].includes(t));
      if(year&&event)annual(row,d,m,({feste:'Festë',pervjetor:'Përvjetor',kalendar:'Aktivitet',ngjarje:'Ngjarje · '+year})[event],year,event!=='kalendar');
      const subjects=['Kujtesë','Intervistë','Histori gojore','Tradita','Legjenda','Kujtime','Receta','E folmja'];
      const topic=subjects.find(t=>tags.includes(norm(t)));
      if(topic)oral.push({...row,label:topic});
    }
    for(const a of records('music')){
      if(a.visibility==='Së shpejti'||!/^#(?:kujtesë|kujtese)\b/i.test(norm(a.description)))continue;
      oral.push({col:'music',id:a.id,title:a.title,period:a.year,label:'Regjistrim',detail:a.artist});
    }
    history.sort((a,b)=>a.year-b.year);
    oral.sort((a,b)=>(+b.period||0)-(+a.period||0));
    calendar.sort((a,b)=>(a.diff<0)-(b.diff<0)||a.diff-b.diff);
  }
  const century=x=>Math.ceil(x.year/100);
  function render(){
    const state=V.sectionStatus('koha');
    root.hidden=!admin()&&state==='Fshehur';
    const link=document.querySelector('#menu a[href*="koha"]');
    if(link)link.hidden=root.hidden;
    if(!admin()&&state==='Së shpejti'){
      root.innerHTML='<h2 class="sec__title">Koha dhe kujtesa</h2><p class="koh-empty">Së shpejti</p>';return;
    }
    if(root.hidden)return;
    const data=[history,calendar,oral][tab];
    const key=x=>String(tab===0?century(x):tab===1?x.month:x.label);
    const choices=[...new Set(data.map(key))];
    if(tab===1)choices.sort((a,b)=>a-b);
    if(!choices.includes(filter))filter='';
    const filtered=data.filter(x=>!filter||key(x)===filter);
    shown=filtered.slice(0,limit);
    const caption=k=>tab===0?((+k-1)*100+1)+'–'+(+k*100):tab===1?months[+k-1]:k;
    const hint=calendar.find(x=>x.diff>=0);
    const head=hint?(hint.diff===0?'Si sot':'Në kalendar')+' · '+hint.period+' · '+hint.title:'Kalendari i Vithkuqit';
    const cards=shown.map((row,i)=>'<article><button type="button" class="koh-item" data-open="'+i+'"><small>'+esc(row.label)+'</small><strong>'+esc(row.period)+'</strong><b>'+esc(row.title)+'</b><span>'+esc(row.detail)+'</span></button>'+
      (admin()?'<div class="admin-x"><button type="button" data-aedit="'+row.col+'" data-id="'+esc(row.id)+'">Redakto</button></div>':'')+'</article>').join('');
    root.innerHTML='<div class="sec__head"><h2 class="sec__title">Koha dhe kujtesa</h2><button type="button" class="koh-today" data-tab="1">'+esc(head)+' ↗</button></div>'+
      '<div class="koh-bar">'+tabs.map((t,i)=>'<button type="button" data-tab="'+i+'" aria-pressed="'+(tab===i)+'">'+t+'</button>').join('')+
      (choices.length>1?'<select aria-label="Filtro sipas '+['periudhës','muajit','temës'][tab]+'"><option value="">'+['Të gjitha periudhat','Të gjithë muajt','Të gjitha temat'][tab]+'</option>'+choices.map(k=>'<option value="'+esc(k)+'" '+(filter===k?'selected':'')+'>'+esc(caption(k))+'</option>').join('')+'</select>':'')+'</div>'+
      (cards?'<div class="koh-list">'+cards+'</div>':'<p class="koh-empty">'+(tab===2?'Këtu do të mblidhen zërat e Vithkuqit, kujtimet e familjeve, gojëdhënat dhe recetat e trashëguara.':'Ende nuk ka materiale.')+'</p>')+
      (filtered.length>3?'<button type="button" class="koh-more">'+(filtered.length>limit?'Shiko më shumë':'Shfaq më pak')+'</button>':'')+
      (tab===0?'<a class="koh-page" href="'+esc(window.VKAdresa.page('koha'))+'">Vithkuqi në kohë, në hartë 3D <span aria-hidden="true">→</span></a>':'')+
      (admin()?'<details><summary>Shto në arkiv</summary><p>Vendos si datë të artikullit datën e ngjarjes. Etiketa “ngjarje” e shton në kronologji dhe në përvjetorë. “Festë” dhe “përvjetor” përsëriten çdo vit. “Kalendar” shfaq aktivitetin vetëm në datën e caktuar.</p><p>Për kujtesën gojore përdor etiketën “kujtesë”, “intervistë”, “tradita”, “legjenda”, “kujtime”, “receta” ose “e folmja”. Për audio, nis përshkrimin me #kujtesë. Merre pëlqimin përpara publikimit të rrëfimeve.</p><div class="admin-x"><button type="button" data-aedit="articles">+ Artikull</button><button type="button" data-aedit="music">+ Regjistrim</button></div></details>':'');
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-open')){
      const row=shown[Number(b.dataset.open)];
      if(row&&records(row.col).some(x=>x.id===row.id))V.readItem(row.col,row.id);
      return;
    }
    if(b.hasAttribute('data-tab')){
      tab=Number(b.dataset.tab);filter='';limit=3;render();
      root.querySelector('.koh-bar [aria-pressed="true"]').focus({preventScroll:true});
    }else if(b.classList.contains('koh-more')){
      const old=limit;
      limit=shown.length===([history,calendar,oral][tab].filter(x=>!filter||String(tab===0?century(x):tab===1?x.month:x.label)===filter).length)?3:limit+6;render();
      root.querySelector('[data-open="'+(old<limit?old:0)+'"]')?.focus();
    }
  });
  root.addEventListener('change',e=>{
    if(e.target.matches('select')){filter=e.target.value;limit=3;render();root.querySelector('select')?.focus({preventScroll:true})}
  });
  function refresh(){collect();render()}
  addEventListener('vk-content',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today().day!==now.day)refresh()});
  refresh();
})();
