/* Adresat e faqes: /figurat/naum-veqilharxhi, /lagjet/borisht, /harta.
   I njëjti skedar punon në shfletues dhe te Worker-i, që të dyja palët të japin gjithmonë të njëjtën adresë. */
(root => {
  'use strict';
  // faqja e brendshme → rruga publike
  const PAGES = {lajme:'arkivi',foto:'foto',video:'video',artikuj:'libra',kishat:'kishat-3d',materiale:'materiale',
    alfabeti:'alfabeti',figurat:'figurat',muzeu:'muzeu',fjalori:'fjalori',diaspora:'diaspora',forumi:'agoraja',
    investime:'investime',promovim:'promovim',koha:'koha'};
  // koleksioni i një zëri → rruga publike
  const ITEMS = {figures:'figurat',articles:'artikuj',books:'libra',news:'lajme',post:'arkivi',materials:'materiale',
    music:'muzika',daily:'sot',media:'galeria'};
  // koleksioni → faqja ku kthehet lexuesi
  const PARENT = {figures:'figurat',articles:'artikuj',books:'artikuj',news:'lajme',post:'lajme',materials:'materiale',
    media:'lajme',music:'',daily:''};
  const PLACES = {Lagje:'lagjet',Kisha:'kishat',Manastire:'manastiret',Kroje:'krojet',Ura:'urat',Toponime:'toponimet',
    Objekte:'objektet',HEC:'hidrocentralet',Fshat:'fshatrat','Përrenj':'perrenjte',Lumenj:'lumenjte',Liqene:'liqenet',
    'Rezervuarë':'rezervuaret'};
  const ALIAS = {lajme:'arkivi',artikuj:'libra',biblioteka:'libra',postera:'materiale',agora:'agoraja'};
  // Emra të shkurtër për figurat me emër të gjatë. Fusha "slug" e një zëri ka përparësi.
  const FIXED = {figures:{'fg-jakovi':'shen-jakovi','fg-nikodhimi':'shen-nikodhimi','fg-bimara':'athanas-bimara',
    'fg-evstrat':'evstrat-vithkuqari','fg-cepi':'koste-cepi','fg-petro':'petro-korcari','fg-naum':'naum-veqilharxhi',
    'fg-mihal-turtulli':'mihal-turtulli','fg-gjergj-deti':'gjergj-deti'}};

  const flip = map => Object.fromEntries(Object.entries(map).map(([key, path]) => [path, key]));
  const pageOf = flip(PAGES), itemOf = flip(ITEMS), placeOf = flip(PLACES);

  const slug = text => String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'‘`´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  const day = value => {
    const text = String(value || ''), old = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(text);
    return old ? `${old[3]}-${old[2].padStart(2, '0')}-${old[1].padStart(2, '0')}` : /^\d{4}-\d\d-\d\d/.exec(text)?.[0] || '';
  };
  function base(kind, row) {
    const id = String(row.id ?? '');
    return slug(row.slug) || FIXED[kind]?.[id] ||
      (kind === 'materials' && /^(?:poster|broshure)-[a-z0-9-]+$/.test(id) ? id : slug(row.title || row.name)) || slug(id);
  }
  // Kur dy zëra kanë të njëjtin emër, të dy marrin datën ose id-në. Kështu adresa nuk varet nga renditja.
  function index(kind, rows) {
    const list = rows.filter(row => row?.id !== undefined && row.id !== null).map(row => ({row, base:base(kind, row)}));
    const count = (key, all) => all.reduce((map, item) => map.set(item[key], (map.get(item[key]) || 0) + 1), new Map());
    const first = count('base', list);
    for (const item of list) item.dated = first.get(item.base) > 1 && day(item.row.date) ? item.base + '-' + day(item.row.date) : item.base;
    const second = count('dated', list);
    const byId = new Map(), bySlug = new Map();
    for (const item of list) {
      const path = second.get(item.dated) > 1 ? item.base + '-' + slug(item.row.id) : item.dated;
      byId.set(String(item.row.id), path); bySlug.set(path, item.row);
    }
    return {byId, find(path) {
      if (bySlug.has(path)) return {row:bySlug.get(path), slug:path};
      // Lidhje më e vjetër se një përplasje emrash, ose lidhje me id-në e brendshme.
      const same = list.filter(item => item.base === path).sort((a, b) => day(a.row.date).localeCompare(day(b.row.date)))[0]
        || list.find(item => String(item.row.id) === path || slug(item.row.id) === path);
      return same ? {row:same.row, slug:byId.get(String(same.row.id))} : null;
    }};
  }
  function placeIndex(points) {
    const seen = new Map();
    for (const point of points) {
      const path = PLACES[point?.cat], name = slug(point?.name);
      if (path && name && !seen.has(path + '/' + name)) seen.set(path + '/' + name, point);
    }
    return {find:(cat, name) => seen.get(PLACES[cat] + '/' + name) || null, all:() => [...seen]};
  }
  // "/figurat/x" → {file, page, kind, slug}. null do të thotë se rruga nuk është e faqes.
  function parse(pathname) {
    let parts;
    try { parts = decodeURIComponent(pathname).split('/').filter(Boolean); } catch { return null; }
    if (parts.length > 2 || parts.some(part => part.includes('.'))) return null;
    const [head, name] = parts;
    if (!head) return {file:'index', path:'/'};
    if (head === 'harta' || head === 'fiset') return !name ? {file:head, path:'/' + head} : head === 'fiset' ? {file:'fiset', slug:name, path:'/fiset/' + name} : null;
    if (name) {
      if (itemOf[head]) return {file:'index', kind:itemOf[head], slug:name, path:'/' + head + '/' + name};
      return placeOf[head] ? {file:'harta', cat:placeOf[head], slug:name, path:'/' + head + '/' + name} : null;
    }
    if (pageOf[head]) return {file:'index', page:pageOf[head], path:'/' + head};
    if (placeOf[head]) return {file:'harta', cat:placeOf[head], path:'/' + head};
    return ALIAS[head] ? {redirect:'/' + ALIAS[head]} : null;
  }
  const api = {PAGES, ITEMS, PLACES, PARENT, slug, day, base, index, placeIndex, parse};
  root.VKAdresa = api;

  /* ---------- Vetëm në shfletues ---------- */
  if (typeof document === 'undefined') return;
  // Worker-i e shton këtë shenjë. Pa të (GitHub Pages, skedar lokal) mbeten adresat me "?faqja=".
  const mark = document.querySelector('meta[name="vk-adresa"]');
  const clean = !!mark;
  const own = new URLSearchParams(mark?.content || '');
  for (const [key, value] of new URLSearchParams(location.search)) own.set(key, value);
  let cache = new Map();
  const rowsOf = kind => kind === 'post' ? root.vkChroniclesAPI?.live?.() || [] : (root.VK?.DB || root.VK_DATA)?.[kind] || [];
  function slugOf(kind, id) {
    const rows = rowsOf(kind), stamp = rows.length + '|' + rows.map(row => row?.title || row?.name).join('|');
    let saved = cache.get(kind);
    if (saved?.stamp !== stamp) cache.set(kind, saved = {stamp, index:index(kind, rows)});
    return saved.index.byId.get(String(id));
  }
  function item(kind, id, photo) {
    const name = clean && ITEMS[kind] && slugOf(kind, id), extra = Number.isInteger(photo) && photo > 0 ? photo : null;
    if (name) return '/' + ITEMS[kind] + '/' + name + (extra ? '?foto=' + extra : '');
    const query = new URLSearchParams({lloji:kind, id});
    if (extra) query.set('foto', extra);
    return (clean ? '/?' : 'index.html?') + query;
  }
  function place(name, cat) {
    const key = slug(name), points = [...(root.VK_DATA?.atlasEdits || []), ...(root.VITHKUQ?.points || []),
      ...(root.VITHKUQ?.villages || []).map(v => ({...v, cat:'Fshat'}))].filter(p => !p.deleted && PLACES[p.cat]);
    const point = key && (points.find(p => p.cat === cat && slug(p.name) === key) || points.find(p => slug(p.name) === key) || points.find(p => slug(p.alias) === key));
    return clean && point ? '/' + PLACES[point.cat] + '/' + slug(point.name) : (clean ? '/harta' : 'harta.html') + '?vendi=' + encodeURIComponent(name);
  }
  // Kthen një lidhje të vjetër te forma e re, duke ruajtur çdo parametër tjetër.
  function href(old) {
    if (!clean) return old;
    const match = /^(?:\.?\/)?(index|harta|fiset)?(?:\.html)?(\?[^#]*)?(#.*)?$/.exec(old);
    if (!match || (!match[1] && !match[2])) return old;
    const query = new URLSearchParams(match[2] || ''), hash = match[3] || '';
    const take = key => { const value = query.get(key); query.delete(key); return value; };
    let path = '/';
    if (match[1] === 'harta') {
      path = '/harta';
      if (query.has('panel')) return old;
      if (query.has('vendi')) path = place(query.get('vendi'), query.get('kategoria'));
      else if (PLACES[query.get('kategoria')]) path = '/' + PLACES[query.get('kategoria')];
      if (path !== '/harta') { query.delete('vendi'); query.delete('kategoria'); }
    } else if (match[1] === 'fiset') path = '/fiset' + (query.has('lagjja') ? '/' + slug(take('lagjja')) : '');
    else if (query.has('id') && slugOf(query.get('lloji') || (query.get('faqja') === 'materiale' ? 'materials' : ''), query.get('id'))) {
      path = '/' + ITEMS[query.get('lloji') || 'materials'] + '/' + slugOf(query.get('lloji') || 'materials', query.get('id'));
      for (const key of ['lloji', 'id', 'faqja']) take(key);
    } else if (PAGES[query.get('faqja')]) path = '/' + PAGES[take('faqja')];
    const rest = query.toString();
    return path + (rest ? (path.includes('?') ? '&' : '?') + rest : '') + hash;
  }
  Object.assign(api, {clean, params:() => new URLSearchParams(own), item, place, href,
    page:(id, hash = '') => href('index.html?faqja=' + id) + hash,
    // Cila nga tri faqet është hapur: index, harta apo fiset.
    file:(clean ? parse(location.pathname)?.file : /(harta|fiset)(?:\.html)?$/.exec(location.pathname)?.[1]) || 'index'});
  if (!clean) return;
  // Lidhjet që shkruhen në kod si "harta.html?vendi=…" marrin formën e re para se të preken, kopjohen ose lexohen.
  const tidy = a => { const old = a.getAttribute('href'), now = old && href(old); if (now && now !== old) a.setAttribute('href', now); };
  for (const type of ['pointerover', 'touchstart', 'focusin', 'click'])
    document.addEventListener(type, e => { const a = e.target.closest?.('a[href]'); if (a) tidy(a); }, {capture:true, passive:true});
  addEventListener('vk-ready', () => (root.requestIdleCallback || setTimeout)(() => document.querySelectorAll('a[href*=".html"],a[href^="?"]').forEach(tidy)), {once:true});
})(globalThis);
