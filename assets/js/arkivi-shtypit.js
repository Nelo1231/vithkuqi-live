/* Katalog publik i referencave. Asnjë përmbajtje e jashtme nuk futet me innerHTML. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('arkivi-shtypit');
  const jump = $('pressArchiveLink');
  if (!panel || !jump || !window.VKPages) return;
  const route = window.VKAdresa?.page('artikuj', '#arkivi-shtypit') || 'index.html?faqja=artikuj#arkivi-shtypit';
  jump.href = window.VKPages.key === 'artikuj' ? '#arkivi-shtypit' : route;
  if (window.VKPages.key !== 'artikuj') return;
  const catalogUrl = new URL('../../data/arkivi-shtypit.json', document.currentScript.src);
  panel.hidden = false;
  const fields = ['pressSearch','pressYear','pressCountry','pressLanguage','pressType'];
  const list = $('pressRecords');
  const status = $('pressStatus');
  const more = $('pressMore');
  const labels = {
    issue: ['Numër i plotë','Hap numrin e plotë'],
    volume: ['PDF i vëllimit','Hap PDF-në'],
    digital: ['Artikull digjital','Lexo artikullin'],
    document: ['Dokument / artikull PDF','Hap PDF-në'],
    catalog: ['Katalog me kopje të shënuar','Hap katalogun'],
    reference: ['Vetëm referencë','Hap referencën'],
    manuscript: ['Dorëshkrim · katalog','Hap katalogun']
  };
  const months = ['janar','shkurt','mars','prill','maj','qershor','korrik','gusht','shtator','tetor','nëntor','dhjetor'];
  const norm = s => String(s || '').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const yearOf = r => r.date ? r.date.slice(0,4) : (r.dateLabel || 'Pa datë');
  const displayDate = r => {
    if (r.dateLabel) return r.dateLabel;
    const [year,month,day] = (r.date || '').split('-');
    return !year ? 'Pa datë' : !month ? year : (day ? Number(day) + ' ' : '') + months[Number(month)-1] + ' ' + year;
  };
  const link = value => {
    try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; }
    catch { return ''; }
  };
  const element = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  };
  const external = (caption,url) => {
    const a = element('a','btn btn--ghost btn--sm',caption + ' ↗');
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
  };
  // Leximi në dritaren e portalit; përdor të njëjtin lexues si posterat.
  const modal = $('modal');
  const body = $('modalBody');
  const pdfOrigins = new Set(["https://albanianhistory.org","https://albanianorthodox.com","https://biblioteca-digitala.ro","https://dinitrandu.com","https://drtkkorce.com","https://dspace.bcucluj.ro","https://ekolevizja.wordpress.com","https://he.duth.gr","https://luc.devroye.org","https://media.ems.gr","https://mihaiandreialdea.org","https://olympias.lib.uoi.gr","https://orthodoxalbania.org","https://pdf.bjt.ro","https://shqiptarja.com","https://sot.com.al","https://upload.wikimedia.org","https://veteraniobvl.org","https://www.acadsudest.ro","https://www.armanami.org","https://www.byzantinestudies.gr","https://www.miscarea.net","https://www.mod.gov.al","https://www.orthodoxianewsagency.gr","https://www.veteraniobvl.org","https://zhurma.press"]);
  const pdfSource = r => {
    if (!['issue','volume','document','catalog'].includes(r.type)) return '';
    const isPdf = v => /\.pdf(?:[?#]|$)|[?&](?:filename|file)=[^&]*\.pdf(?:[#&]|$)|\/pdf\.php(?:\?|$)/i.test(v || '');
    const source = isPdf(r.url) ? r.url : (isPdf(r.sourceUrl) ? r.sourceUrl : '');
    return source && pdfOrigins.has(new URL(source).origin) ? source : '';
  };
  const originalPage = url => Math.max(1, parseInt(new URL(url).hash.match(/(?:^#|&)page=(\d+)/i)?.[1] || '1',10));
  const isOpenText = r => /domen publik|CC0|faksimile historike/i.test(r.rights || '') || !!r.date && Number(r.date.slice(0,4)) <= 1880;
  let activeReader = null, readerLoad;
  const closeReader = () => { const old = activeReader; activeReader = null; old?.close(); };
  function loadReader() {
    if (window.VKLexues?.open) return Promise.resolve(window.VKLexues);
    if (readerLoad) return readerLoad;
    const paths = (modal?.dataset.skedare || '').split(/\s+/).filter(x=>/lexues-pdf\.(?:js|css)/.test(x));
    if (!paths.some(x=>/\.js(?:\?|$)/.test(x))) return Promise.reject(Error('Lexuesi nuk u gjet'));
    readerLoad = Promise.all(paths.map(path => {
      const css = /\.css(?:\?|$)/.test(path), address = new URL(path,document.baseURI).href;
      const found = Array.from(document.querySelectorAll(css?'link[rel=stylesheet]':'script[src]')).find(x=>(css?x.href:x.src)===address);
      if (css && found?.sheet || !css && window.VKLexues?.open) return Promise.resolve();
      return new Promise((resolve,reject)=>{
        const node = found || document.createElement(css?'link':'script');
        node.addEventListener('load',resolve,{once:true});
        node.addEventListener('error',()=>{if (!found) node.remove();reject(Error('Lexuesi nuk u ngarkua'));},{once:true});
        if (!found) { if (css) { node.rel='stylesheet';node.href=address; } else node.src=address; document.head.append(node); }
      });
    })).then(()=>{if(!window.VKLexues?.open)throw Error('Lexuesi nuk u ngarkua');return window.VKLexues;}).catch(error=>{readerLoad=null;throw error;});
    return readerLoad;
  }
  function citation(r, intro) {
    const cite = [r.author || 'Autor i papërcaktuar', '«' + r.title + '»', r.publication, displayDate(r), r.issue, r.pages].filter(Boolean).join('. ') + '.';
    const div = element('div','press-citation');
    div.append(element('strong','','Citimi bibliografik'),element('p','',cite));
    const source = external('Burimi origjinal · lidhje e jashtme',r.url);
    source.className='press-source-link';
    div.append(source,element('p','press-source-url',r.url));
    if (r.sourceUrl) {
      const second = external('Burimi / katalogu shtesë · lidhje e jashtme',r.sourceUrl);
      second.className='press-source-link';
      div.append(second,element('p','press-source-url',r.sourceUrl));
    }
    intro.append(div);
  }
  function metadata(r,intro) {
    intro.append(element('p','press-badge',labels[r.type][0]),element('h2','',r.title));
    const d = element('dl','press-detail');
    const pair=(key,value)=>d.append(element('dt','',key),element('dd','',value));
    pair('Autori',r.author || 'Autor i papërcaktuar');
    pair('Data e botimit',displayDate(r)); pair('Botimi',r.publication);
    pair('Numri / vëllimi',r.issue || 'I papërcaktuar'); pair('Faqet',r.pages || 'Të papërcaktuara');
    pair('Shteti',r.country || 'I papërcaktuar'); pair('Gjuha',r.language || 'E papërcaktuar');
    if(r.rights)pair('Qasja',r.rights);
    intro.append(d);
    if(r.note)intro.append(element('p','press-description','Shënim i katalogut: '+r.note));
    citation(r,intro);
  }
  function openDetail(r) {
    if (!window.VK?.openModal || !modal || !body) return;
    closeReader();
    window.VK.openModal('<div class="pdfv press-reader"><div class="pdfv__intro press-reader-intro"></div></div>','wide');
    const root = body.querySelector('.press-reader'), intro = root?.querySelector('.press-reader-intro');
    if (!root || !intro) return;
    metadata(r,intro); modal.setAttribute('aria-label',r.title);
    const src = pdfSource(r);
    let leave = null, stateWatch = null, closed = false;
    const live = ()=>!closed && root.isConnected && modal.classList.contains('open');
    const stopPdf=()=>{stateWatch?.disconnect();stateWatch=null;const old=leave;leave=null;old?.();};
    const watcher = new MutationObserver(()=>{if(!live())closeReader();});
    watcher.observe(modal,{attributes:true,attributeFilter:['class']});
    watcher.observe(body,{childList:true});
    activeReader = {close(){if(closed)return;closed=true;watcher.disconnect();stopPdf();}};
    if (!src) {
      const msg = r.type==='digital'
        ? 'Teksti i plotë në pritje të një PDF-je ose të lejes së botuesit. Nuk është riprodhuar nga lidhja e jashtme.'
        : 'Dokumenti origjinal nuk është verifikuar ende në format PDF të hapshëm. Referenca bibliografike ruhet më sipër.';
      intro.append(element('p','press-reader-status',msg));
      modal.querySelector('.modal__close')?.focus({preventScroll:true});
      return;
    }
    const message = element('p','press-reader-status','Po hapet PDF-ja origjinale në lexuesin e faqes…');
    message.setAttribute('role','status'); intro.append(message);
    let fallback = null;
    const showNative = ()=>{
      if (!live()) return;
      stopPdf();root.classList.remove('lexues');root.classList.add('press-native');
      message.textContent='Parapamje e PDF-së origjinale brenda faqes. Nëse botuesi nuk lejon shfaqjen, përdor lidhjen e burimit vetëm nëse dëshiron.';
      fallback?.remove();
      const iframe = element('iframe','press-native-frame');
      iframe.title='PDF-ja origjinale: '+r.title; iframe.referrerPolicy='no-referrer';
      iframe.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads'); iframe.src=src;
      root.replaceChildren(intro,iframe);
    };
    const failed = ()=>{
      if(!live())return;
      message.textContent='PDF-ja nuk u lexua nga lexuesi i faqes. Botuesi mund të kufizojë qasjen ndërmjet faqeve ose për momentin nuk përgjigjet.';
      if(!fallback){fallback=element('button','btn btn--ghost btn--sm','Provo parapamjen e PDF-së këtu');fallback.type='button';fallback.addEventListener('click',showNative);intro.append(fallback);}
    };
    loadReader().then(kit=>{
      if(!live())return;
      leave=kit.open(root,{title:r.title,src:()=>src.split('#')[0],page:1,text:false,menu:()=>false});
      const citedPage=originalPage(src);
      let go;
      if(citedPage>1){
        go=element('button','btn btn--ghost btn--sm','Shko te faqja '+citedPage+' e PDF-së');
        go.type='button';go.disabled=root.dataset.gjendja!=='gati';
        go.addEventListener('click',()=>{const input=root.querySelector('.lexues__nr input');if(input){input.value=String(citedPage);input.dispatchEvent(new Event('change',{bubbles:true}));}});
        intro.append(go);
      }
      // Për tekstet jo të lira, shfaqim vetëm PDF-në e botuesit, jo riprodhim të tekstit.
      if(!isOpenText(r))root.querySelector('button[data-pamja=txt]')?.setAttribute('hidden','');
      stateWatch=new MutationObserver(()=>{
        if(!live())return;
        if(go)go.disabled=root.dataset.gjendja!=='gati';
        if(root.dataset.gjendja==='gabim')failed();
        else if(root.dataset.gjendja==='gati'){message.textContent='PDF-ja origjinale. Përdor numrat e faqeve, kërkimin dhe zmadhimin.';fallback?.remove();fallback=null;}
        else if(root.dataset.gjendja==='ngarkim')message.textContent='Po hapet PDF-ja origjinale në lexuesin e faqes…';
      });
      stateWatch.observe(root,{attributes:true,attributeFilter:['data-gjendja']});
      if(root.dataset.gjendja==='gabim')failed();
    }).catch(failed);
  }
  const listPage = 18;
  let rows = [], collection = 'press', limit = listPage;
  function filtered() {
    const query = norm($('pressSearch').value).trim().split(/\s+/).filter(Boolean);
    const year = $('pressYear').value, country = $('pressCountry').value, language = $('pressLanguage').value, type = $('pressType').value;
    return rows.filter(r => {
      if (r.collection !== collection || (year && yearOf(r) !== year) || (country && r.country !== country) ||
        (language && r.language !== language) || (type && r.type !== type)) return false;
      const haystack = norm([r.title,r.publication,r.author,r.date,displayDate(r),r.country,r.language,r.issue,r.pages,r.note,r.rights].join(' '));
      return query.every(word => haystack.includes(word));
    });
  }
  function options(id, values, first) {
    const control = $(id), value = control.value;
    control.replaceChildren(new Option(first,''));
    for (const [val,title] of values) control.add(new Option(title,val));
    control.value = [...control.options].some(o => o.value === value) ? value : '';
  }
  function setupOptions() {
    const subset = rows.filter(r => r.collection === collection);
    const unique = arr => [...new Set(arr)].filter(Boolean);
    const years = unique(subset.map(yearOf)).sort((a,b) => b.localeCompare(a,'sq',{numeric:true})).map(s=>[s,s]);
    const sorted = key => unique(subset.map(r=>r[key])).sort((a,b)=>a.localeCompare(b,'sq')).map(s=>[s,s]);
    const types = unique(subset.map(r=>r.type)).map(t=>[t,labels[t][0]]);
    options('pressYear',years,'Të gjitha vitet');
    options('pressCountry',sorted('country'),'Të gjitha shtetet');
    options('pressLanguage',sorted('language'),'Të gjitha gjuhët');
    options('pressType',types,'Të gjitha llojet');
  }
  function renderCard(r) {
    const card = element('article','press-card');
    card.id = 'shtypi-' + r.id;
    const meta = element('div','press-meta');
    const badge = element('span','press-badge',labels[r.type][0]);
    badge.dataset.kind = r.type;
    meta.append(badge,element('span','',displayDate(r)));
    card.append(meta,element('h4','',r.title),element('p','press-publication',r.publication));
    if (r.author) card.append(element('p','press-description',r.author));
    const details = element('dl','press-detail');
    const detail = (name,value) => { if (value) details.append(element('dt','',name),element('dd','',value)); };
    detail('Shteti',r.country); detail('Gjuha',r.language); detail('Numri / vëllimi',r.issue);
    detail('Faqet',r.pages); if (r.rights) detail('Qasja',r.rights);
    card.append(details);
    const actions = element('div','press-links');
    const action = element('button','btn btn--ghost btn--sm',pdfSource(r) ? 'Lexo PDF-në këtu' : 'Hap dokumentin');
    action.type = 'button'; action.addEventListener('click',()=>openDetail(r));
    actions.append(action);card.append(actions);
    card.addEventListener('click',e=>{if(!e.target.closest('button,a'))openDetail(r);});
    return card;
  }
  function render() {
    const matches = filtered();
    list.replaceChildren(...matches.slice(0,limit).map(renderCard));
    status.textContent = matches.length ? matches.length + (matches.length === 1 ? ' burim' : ' burime') + ' · Nga më të rejat te më të vjetrat' : 'Asnjë burim nuk përputhet me filtrat.';
    more.hidden = matches.length <= limit;
  }
  function clear() { for (const id of fields) $(id).value = ''; limit = listPage; }
  const tabs = [...panel.querySelectorAll('[data-press-collection]')];
  for (const button of tabs) button.addEventListener('click', () => {
    if (button.dataset.pressCollection === collection) return;
    collection = button.dataset.pressCollection;
    tabs.forEach(b=>b.setAttribute('aria-pressed', String(b === button)));
    clear(); setupOptions(); render();
  });
  for (const id of fields) $(id).addEventListener('input',()=>{limit=listPage;render();});
  $('pressReset').addEventListener('click',()=>{clear();render();});
  more.addEventListener('click',()=>{limit += listPage;render();});
  fetch(catalogUrl,{credentials:'omit',cache:'no-cache'}).then(response=>{
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }).then(data=>{
    if (!Array.isArray(data.records)) throw Error('Katalog i pavlefshëm');
    const seen = new Set(), addresses = new Set();
    for (const row of data.records) {
      if (!row || !/^[a-z0-9-]+$/.test(row.id || '') || seen.has(row.id) || !['press','books'].includes(row.collection) ||
        !Object.hasOwn(labels,row.type) || !row.title || !row.publication || !link(row.url) || addresses.has(row.url)) continue;
      seen.add(row.id); addresses.add(row.url);
      rows.push({...row,url:link(row.url),sourceUrl:link(row.sourceUrl)});
    }
    rows.sort((a,b)=>(b.sortDate||b.date||'').localeCompare(a.sortDate||a.date||'') || a.title.localeCompare(b.title,'sq'));
    $('pressCountIssues').textContent = '(' + rows.filter(r=>r.collection==='press').length + ')';
    $('pressCountBooks').textContent = '(' + rows.filter(r=>r.collection==='books').length + ')';
    setupOptions(); render();
  }).catch(()=>{
    status.textContent = 'Katalogu nuk u ngarkua. Kontrollo lidhjen dhe rifresko faqen.';
  });
  if (location.hash === '#arkivi-shtypit') requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
})();
