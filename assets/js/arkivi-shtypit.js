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
    if (r.note) card.append(element('p','press-description',r.note));
    const actions = element('div','press-links');
    actions.append(external(labels[r.type][1],r.url));
    if (r.sourceUrl) actions.append(external('Burimi / katalogu',r.sourceUrl));
    card.append(actions);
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
