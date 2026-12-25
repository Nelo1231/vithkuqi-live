/* Kërkimi i faqes dhe "Të lidhura": një indeks i vetëm mbi gjithçka që vizitori mund të hapë.
   app.js e ngarkon kur hapet kërkimi ose një material (#search[data-skedare]). Pa bibliotekën e indeksit
   (assets/vendor/kerkim.js) punon me përputhje të thjeshtë. */
(() => {
  'use strict';
  const V = window.VK, A = window.VKAdresa, root = document.getElementById('search');
  const input = document.getElementById('searchInput'), box = document.getElementById('searchResults');
  if (!V || !A || !root || !input || !box) return;
  // Rrënja e faqes: kur hapet një dritare, adresa bëhet /figurat/emri dhe shtigjet relative nuk do të gjendeshin.
  const SITE = new URL('../../', document.currentScript.src);
  const admin = () => document.body.classList.contains('is-admin');
  const isOpen = () => root.classList.contains('open');

  /* ---------- Fjalët ---------- */
  const plain = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const fold = text => plain(text).toLowerCase();
  const WORD = /[\p{L}\p{M}\p{N}]+(?:['’‘`´ʼ][\p{L}\p{M}\p{N}]+)*/gu;
  const words = text => String(text ?? '').normalize('NFC').match(WORD) || [];
  const key = word => fold(word).replace(/[^\p{L}\p{N}]/gu, '');
  const STOP = new Set('e i u te se dhe ne me per nga nje qe si ka ose tek ky kjo eshte jane ishte ishin edhe por'.split(' '));
  // Trajta të së njëjtës fjalë ku ndryshon rrënja. Shën Mëria, Shën Maria dhe Shën Marisë gjenden të trija në tekstet e faqes.
  const FAMILY = [/^m[ea]ri(?:a|se)?$/, /^kr(?:ua|oi|oin|oit|oje|ojet|ojeve)$/, /^kish(?:e|a|es|en|at|ave)$/, /^lagjj?(?:a|e|es|en|et|eve)$/,
    /^ur(?:e|a|en|es|at|ave)$/, /^lib(?:er|ri|rin|rit|ra|rat|rave)$/, /^pjet(?:er|ri|rin|rit)$/, /^pav(?:el|li|lin|lit)$/];
  const family = term => { const n = FAMILY.findIndex(rule => rule.test(term)); return n < 0 ? '' : '§' + n; };
  // Një fjalë e tekstit → çelësat e saj në indeks.
  function terms(word) {
    const term = key(word);
    if (!term || STOP.has(term) || (term.length < 2 && !/\d/.test(term))) return [];
    const kin = family(term), parts = /['’‘`´ʼ]/.test(word) ? word.split(/['’‘`´ʼ]/).map(key).filter(part => part.length > 2) : [];
    return [term, ...parts, ...(kin ? [kin] : [])];
  }
  // Fjalët e kërkuara. Lidhëzat hiqen vetëm kur mbetet diçka tjetër për të kërkuar.
  function asked(query) {
    const all = [...new Set(words(String(query ?? '').slice(0, 160)).map(key).filter(Boolean))], useful = all.filter(term => !STOP.has(term) && (term.length > 1 || /\d/.test(term)));
    return (useful.length ? useful : all).slice(0, 10);
  }
  const tidy = text => String(text ?? '').normalize('NFC').replace(/^## /gm, '').replace(/#[\p{L}\p{N}_]+/gu, ' ').replace(/\s+/g, ' ').trim();

  /* ---------- Çfarë kërkohet ---------- */
  const GROUPS = ['Faqe', 'Figura', 'Vende', 'Dokumente', 'Libra', 'Artikuj', 'Arkivi', 'Lajme', 'Muzikë', 'Muzeu', 'Fjalori', 'Diaspora', 'Kisha 3D', 'Agoraja', 'Investime', 'Promovim'];
  const WEIGHT = {Faqe:1.3, Figura:1.3, Vende:1.25, Dokumente:1.1, Libra:1.2, Artikuj:1.1, Arkivi:.72};
  const PLACE = {
    Lagje:['Lagje', 'lagje lagja lagjja lagjet', 'Lagjet e Vithkuqit'],
    Kisha:['Kishë', 'kishë kisha', 'Kishat e Vithkuqit'],
    Manastire:['Manastir', 'manastir manastiri', 'Manastiret e Vithkuqit'],
    Kroje:['Krua', 'krua kroi krojet burim burimi çezmë', 'Krojet dhe burimet e Vithkuqit'],
    Ura:['Urë', 'urë ura', 'Urat e Vithkuqit'],
    Toponime:['Toponim', 'toponim toponimi', 'Toponimet e Vithkuqit'],
    Shtigje:['Shteg', 'shteg shtegu shtigjet rrugë ecje', 'Rrugët dhe shtigjet e Vithkuqit'],
    Objekte:['Objekt', 'objekt', ''], HEC:['Hidrocentral', 'hidrocentral', ''], Fshat:['Fshat', 'fshat fshati', '']
  };
  // Titulli dhe fjalët ndihmëse të çdo faqeje. Vetë lidhja merret nga menyja: aty nuk ka adresë për seksionet e mbyllura.
  const PAGE = {
    harta:['Harta interaktive', 'atlas atlasi harte vende 3D reliev', 'Lagjet, kishat, krojet, urat dhe toponimet në hartë.'],
    muzeu:['Muzeu digjital', 'muze salla objekte ekspozite', 'Sallat dhe objektet e muzeut.'],
    fjalori:['Fjalori', 'fjale e folme', 'Fjalë të së folmes së Vithkuqit.'],
    diaspora:['Diaspora', 'vithkuqare ne bote mergim', 'Vende ku vithkuqarët lanë gjurmë.'],
    sot:['Postimet e ditës', 'njoftime thirrje', 'Lajmet, thirrjet dhe njoftimet e ditës.'],
    koha:['Koha dhe kujtesa', 'kronologji kalendar data ngjarje festa', 'Kronologjia, kalendari dhe kujtesa gojore.'],
    muzika:['Muzika e Vithkuqit', 'kenge melodi', 'Këngë dhe regjistrime.'],
    lajme:['Arkivi', 'kronika postime fotografi video', 'Kronika, fotografi dhe video sipas temës dhe datës.'],
    foto:['Foto', 'fotografi albume pamje', 'Fotografi nga fshati, kishat dhe natyra.'],
    video:['Video dhe Reels', 'pamje filmike', 'Pamje filmike nga Vithkuqi.'],
    artikuj:['Libra dhe artikuj', 'botime studime biblioteka referenca', 'Botime, artikuj, studime dhe referenca.'],
    kishat:['Kishat 3D', 'prezantime modele', 'Prezantime interaktive të kishave.'],
    materiale:['Postera dhe broshura', 'dokumente poster fletepalosje', 'Postera, fletëpalosje dhe studime.'],
    fiset:['Fiset Vithkuqare', 'familje mbiemra peme familjare', 'Regjistri familjar i Vithkuqit.'],
    alfabeti:['Alfabeti i Vithkuqit', 'abetare shkronja germa evetar shkruaj', 'Shkronjat e Naum Veqilharxhit dhe mjeti për të shkruar me to.'],
    figurat:['Figurat e shquara', 'njerez personalitete biografi', 'Biografitë e vithkuqarëve të shquar.'],
    forumi:['Agoraja e Vithkuqit', 'forum pyetje debat', 'Hapësira e bashkëbisedimit.'],
    investime:['Investime', 'projekte thirrje', 'Thirrje për investim.'],
    promovim:['Promovim', 'prodhime sherbime bujtina', 'Prodhime dhe shërbime nga Vithkuqi.']
  };
  const image = src => typeof src === 'string' && !src.includes('..') && /^(?:(?:assets|media|materiale)\/|https:\/\/|data:image\/(?:png|jpe?g|webp|gif|avif);base64,)/i.test(src) ? src : '';
  const isEvetari = b => b.flipbook === 'evetari-1844' || b.id === 'b1' || /[eë]vetar/i.test(b.title || '');

  function pages() {
    const out = [];
    for (const a of document.querySelectorAll('#menuLinks a[href]')) {
      if (a.hidden || a.getAttribute('aria-disabled') === 'true' || a.classList.contains('coming-link')) continue;
      const url = new URL(a.getAttribute('href'), SITE), route = A.clean && A.parse(url.pathname);
      const id = a.dataset.destination || url.searchParams.get('faqja') || (route && (route.page || (route.file !== 'index' && route.file))) ||
        /(harta|fiset)\.html$/.exec(url.pathname)?.[1] || url.hash.slice(1);
      if (!PAGE[id] || (!admin() && V.sectionStatus(id) !== 'Publikuar') || out.some(doc => doc.ref === id)) continue;
      const [title, extra, text] = PAGE[id];
      out.push({col:'page', ref:id, group:'Faqe', kind:'Faqe', title, tags:extra, lead:text, short:text, href:A.href(a.getAttribute('href'))});
    }
    return out;
  }
  function places() {
    const out = [], db = V.DB;
    if (!window.VITHKUQ?.points) return out;
    for (const [cat, [kind, extra, all]] of Object.entries(PLACE)) {
      const rows = cat === 'Fshat' ? (window.VITHKUQ.villages || []).map(v => ({name:v.name, label:v.name})) : cat === 'Shtigje' ? A.trails(db).map(v => ({name:v.name, label:v.name, text:v.notes ? [v.notes] : []})) : window.VKPlaces?.(cat) || [];
      if (all && rows.length) out.push({col:'page', ref:cat, group:'Faqe', kind:'Harta', title:all, lloji:extra, lead:rows.length + ' vende në hartë', href:A.href('harta.html?kategoria=' + cat)});
      for (const p of rows) {
        let href = A.place(p.name, cat);
        // Emri i sotëm (Saraqi) mund të jetë trajtë e emrit në atlas (Saraq): adresa ndjek atlasin.
        if (/[?&]vendi=/.test(href) && p.alias && p.alias !== p.name) href = A.place(p.alias, cat);
        out.push({col:'place', ref:cat + '/' + p.name, group:'Vende', kind, cat, title:p.label || p.name, alias:[p.name, p.alias].filter(name => name && name !== p.label).join(' '), lloji:extra,
          text:(p.text || []).join('\n'), lead:p.text?.[0] || '', thumb:image(p.images?.[0]?.src), document:p.document?.id, href});
      }
    }
    return out;
  }
  // Çdo burim zbaton vetë rregullat e dukshmërisë: visibleItems, sectionStatus dhe listat publike të arkivit, muzeut e muzikës.
  function gather() {
    const out = [...pages(), ...places()];
    const add = (col, row, doc) => out.push({col, ref:String(row.id), href:A.item(col, row.id), open:() => V.readItem(col, row.id), ...doc});
    for (const f of V.visibleItems('figures')) add('figures', f, {group:'Figura', kind:'Figurë', title:f.name, alias:f.alias, lloji:'figurë', lead:f.short || f.role,
      short:[f.role, f.category, f.short].filter(Boolean).join('. '), text:[f.bio, f.legacy, f.quote].filter(Boolean).join('\n'), tags:[f.born, f.died, f.activeYears].join(' '), thumb:f.portrait, materials:f.materials});
    // Posteri dhe broshura e së njëjtës temë hapen në një dritare, ndaj janë një rezultat.
    const topics = new Map();
    for (const m of V.visibleItems('materials')) topics.set(V.matTopic(m), [...(topics.get(V.matTopic(m)) || []), m]);
    for (const set of topics.values()) {
      set.sort((a, b) => Number(b.kind === 'Poster') - Number(a.kind === 'Poster'));
      const [m] = set, label = k => k === 'Fletëpalosje' ? 'Broshurë' : k === 'Studime në PDF' ? 'Studim' : k || 'Dokument';
      add('materials', m, {group:'Dokumente', kind:set.length > 1 ? 'Poster dhe broshurë' : label(m.kind), ids:set.map(x => x.id), sources:set.map(x => x.tekst).filter(Boolean),
        title:m.title, alias:[...set.slice(1).map(x => x.title), ...set.filter(x => x.tekst).map(x => x.description)].join(' '), lloji:'dokument ' + set.map(x => label(x.kind)).join(' '),
        lead:m.tekst ? m.about : m.description || m.about, short:[...new Set(set.map(x => x.about))].join(' '), text:m.tekst ? '' : [m.description, ...set.flatMap(x => x.materialData?.rawText || []).flatMap(part => part.p || [])].filter(Boolean).join('\n'), thumb:m.cover});
    }
    for (const b of V.visibleItems('books')) {
      add('books', b, {group:'Libra', kind:'Libër', title:b.title, lloji:'libër botim', lead:[b.author, b.year].filter(Boolean).join(' · '), short:b.author, author:b.author, text:b.description, tags:b.year,
        thumb:b.cover || (isEvetari(b) ? 'materiale/kopertina/evetari-1844.webp' : '')});
      if (isEvetari(b) && !out.some(doc => doc.ref === 'parathenia')) add('books', b, {ref:'parathenia', group:'Libra', kind:'Parathënie', title:'Fare i ri (1845) — Për djemtë e rinj shqiptarë!',
        lead:'Naum Panajot Veqilharxhi · Bredhasi', short:'Naum Panajot Veqilharxhi · Bredhasi', tags:'parathënia ëvetari', open:() => V.openRealBook('preface')});
    }
    const byline = a => admin() || !/^(?:Redaksia|Arkivi)(?:\s|$)/i.test(a.author || '') ? String(a.author || '').replace(/\s*·\s*(?:Redaksia|Arkivi)(?:\s+.*)?$/i, '') : '';
    for (const a of V.visibleItems('articles')) add('articles', a, {group:'Artikuj', kind:'Artikull', title:a.title, lloji:'artikull', lead:a.excerpt, short:[a.excerpt, byline(a)].join(' '), text:a.body, tags:a.tags, materials:[V.studyFiles?.get(a.id)].filter(Boolean), thumb:a.cover || a.attachments?.[0]?.image});
    for (const n of V.visibleItems('news')) add('news', n, {group:'Lajme', kind:'Lajm', title:n.title, lead:n.summary, short:n.summary, text:n.body, tags:n.category, date:n.date, thumb:n.image});
    for (const m of V.visibleItems('media')) add('media', m, {group:'Arkivi', kind:m.type === 'video' ? 'Video' : 'Foto', title:m.title, lead:m.caption, text:m.caption, date:m.date, thumb:m.thumb || (m.type === 'photo' ? m.src : '')});
    for (const p of window.vkChroniclesAPI?.live?.() || []) {
      if (!admin() && (p.scheduled || p.prit || p.visibility !== 'Publikuar')) continue;
      add('post', p, {group:'Arkivi', kind:p.is_video ? 'Video' : 'Kronikë', title:p.title, lead:tidy(p.body) || p.category, text:p.body, date:p.date, topics:p.topics,
        tags:[...new Set(p.topics), p.date, p.citimi, ...(String(p.caption || '').match(/#[\p{L}\p{N}_]+/gu) || [])].join(' ').replaceAll('#', ''), thumb:p.thumb || p.full,
        open:() => p.is_video ? window.vkChroniclesAPI.openCinema(p.id) : window.vkChroniclesAPI.openPost(p.id)});
    }
    const extra = (col, group, rows) => { for (const [kind, title, text, open, id, href, thumb] of rows || [])
      out.push({col, ref:String(id), group, kind, title, lead:text, text, thumb, open, href:href || A.item(col, id)}); };
    extra('daily', 'Lajme', window.VKDaily?.search()); extra('music', 'Muzikë', window.VKMusic?.search());
    for (const row of window.VKDiscover?.search() || []) if (row[4]) extra('room', row[0], [row]);
    const section = (col, page, group, kind, title, text, open) => { for (const x of V.visibleItems(col)) out.push({col, ref:String(x.id), group, kind, title:x[title], lead:x[text], text:x[text], thumb:x.cover || x.image, href:A.page(page), open:open && (() => V.readItem(col, x.id))}); };
    section('churches', 'kishat', 'Kisha 3D', 'Kishë', 'name', 'short', true);
    section('investments', 'investime', 'Investime', 'Investim', 'title', 'description');
    section('promos', 'promovim', 'Promovim', 'Promovim', 'name', 'description');
    for (const t of V.threads?.() || []) out.push({col:'forum', ref:String(t.id), group:'Agoraja', kind:{forum:'Forum', pyetje:'Pyetje', debat:'Debat', thirrje:'Thirrje'}[t.type] || 'Forum', title:t.title, lead:t.body, text:t.body, href:A.page('forumi'), open:() => V.readItem('forum', t.id)});
    for (const doc of out) { doc.id = doc.col + '/' + doc.ref; doc.title = String(doc.title || ''); doc.thumb = image(doc.thumb); }
    return [...new Map(out.filter(doc => doc.title && doc.href).map(doc => [doc.id, doc])).values()];
  }

  /* ---------- Indeksi ---------- */
  const FIELDS = ['title', 'alias', 'lloji', 'short', 'text', 'tags'], BOOST = {title:5, alias:4, lloji:2, short:1.5, text:1, tags:.8};
  let docs = new Map(), mini = null, task = null, dirty = true, forAdmin = false, version = 0, stats = {}, surface = new Map(), scripts = null, full = Promise.resolve();
  const breathe = () => new Promise(done => isOpen() || !window.requestIdleCallback ? setTimeout(done) : requestIdleCallback(done, {timeout:120}));
  // Tekstet e plota të posterave dhe broshurave (i njëjti skedar që lexon dritarja e tyre).
  const texts = () => scripts ||= (window.vkLocalData ? Promise.resolve(window.vkLocalData.materiale) :
    fetch(new URL('data/materiale.json?v=' + (V.DB._published || 2) + '-22-audit', SITE)).then(r => r.ok ? r.json() : [])).then(rows => new Map((rows || []).map(row => [row.id, row]))).catch(() => { scripts = null; return new Map(); });
  const english = () => window.VKLanguage?.current() === 'en';
  function script(doc, all) {
    if (!doc.sources?.length || doc.text) return false;
    const rows = doc.sources.map(id => all.get(id)).filter(Boolean), read = lang => rows.flatMap(row => row.tekst?.[lang] || []).flatMap(part => [part.h, ...(part.p || [])]).filter(Boolean).join('\n');
    doc.text = read('sq') + (english() ? '\n' + read('en') : '');
    return !!doc.text;
  }
  async function build() {
    const mine = ++version, admins = admin(), started = performance.now(), Mini = window.VKMiniSearch?.MiniSearch, next = new Map(), seen = new Map();
    dirty = false; forAdmin = admins;
    let slice = performance.now(), busy = 0, longest = 0;
    const rest = async force => {
      const spent = performance.now() - slice;
      if (!force && spent < 9) return true;
      busy += spent; longest = Math.max(longest, spent); await breathe(); slice = performance.now();
      return mine === version;
    };
    const index = Mini && new Mini({fields:FIELDS, idField:'id', tokenize:words, processTerm:word => {
      const list = terms(word); if (list.length && !seen.has(list[0])) seen.set(list[0], word); return list.length ? list : null;
    }});
    const list = gather();
    if (!await rest(true)) return task;
    for (const doc of list) { next.set(doc.id, doc); index?.add(doc); if (!await rest()) return task; }
    busy += performance.now() - slice;
    docs = next; mini = index || null; surface = seen; graph = null;
    stats = {zera:docs.size, terma:index?.termCount || 0, pune_ms:Math.round(busy), copa_ms:Math.round(longest), gjithsej_ms:Math.round(performance.now() - started)};
    full = texts().then(async all => {
      if (mine !== version) return;
      slice = performance.now(); let more = 0;
      for (const doc of [...docs.values()]) if (script(doc, all)) { more++; if (mini) { mini.discard(doc.id); mini.add(doc); } if (!await rest()) return; }
      if (more) { stats.tekste_ms = Math.round(performance.now() - slice); graph = null; if (isOpen() && input.value.trim()) paint(); }
    });
  }
  // Ndryshimet e përmbajtjes vetëm e shënojnë indeksin si të vjetër. Rindërtohet kur duhet.
  function ready() {
    if (dirty || forAdmin !== admin() || !task) task = build().catch(error => { dirty = true; task = null; throw error; });
    return task;
  }

  /* ---------- Kërkimi ---------- */
  const NONE = {rows:[], loose:false};
  function simple(list) {
    const rows = [];
    for (const doc of docs.values()) {
      const title = fold(doc.title + ' ' + (doc.alias || '')), all = title + ' ' + fold([doc.lloji, doc.short, doc.text, doc.tags].join(' '));
      if (list.every(term => all.includes(term))) rows.push({doc, score:list.every(term => title.includes(term)) ? 2 : 1, terms:null, words:list});
    }
    return {rows:rows.sort((a, b) => b.score - a.score), loose:false};
  }
  function find(query) {
    const list = asked(query);
    if (!list.length) return NONE;
    if (!mini) return simple(list);
    const single = list.length === 1 && list[0].length < 2;
    const run = (combineWith, fuzzy) => mini.search({combineWith, queries:list.map(term => ({combineWith:'OR', queries:[term, ...(family(term) ? [family(term)] : [])]}))}, {
      tokenize:text => [text], processTerm:term => term, boost:BOOST, fields:single ? ['title', 'alias'] : FIELDS, weights:{prefix:.5, fuzzy:.3},
      prefix:term => term[0] !== '§' && (single || term.length > 1), fuzzy:term => term[0] !== '§' && !/^\d+$/.test(term) && fuzzy(term.length)
    });
    // Së pari të gjitha fjalët, pastaj të gjitha me gabime shkrimi, në fund disa prej tyre.
    let loose = false, hits = run('AND', size => size > 4 && .2);
    if (!hits.length) hits = run('AND', size => size > 4 ? .3 : size > 3 && 1);
    if (!hits.length && list.length > 1) {
      loose = true; hits = run('OR', size => size > 4 && .2);
      const found = hit => new Set(hit.queryTerms.map(term => term[0] === '§' ? list.find(word => family(word) === term) : term)).size, best = Math.max(0, ...hits.map(found));
      hits = hits.filter(hit => found(hit) >= Math.min(best, 2)); for (const hit of hits) hit.score *= found(hit) ** 2;
    }
    // Fraza krahasohet me trajtat e përbashkëta: "shen meria" është e njëjtë me "Shën Marisë".
    const same = text => asked(text).map(term => family(term) || term).join(' '), phrase = same(query);
    return {loose, rows:hits.map(hit => {
      const doc = docs.get(hit.id), title = doc.name ??= same(doc.title), also = doc.also ??= same(doc.alias);
      const whole = title === phrase || also === phrase ? 2.6 : title.startsWith(phrase) ? 1.5 : (' ' + title + ' ').includes(' ' + phrase + ' ') ? 1.5 : 1;
      const found = new Set(hit.terms), named = new Set(words(doc.title + ' ' + (doc.alias || '')).filter(word => terms(word).some(term => found.has(term))).map(word => family(key(word)) || key(word)));
      return {doc, score:hit.score * (WEIGHT[doc.group] || 1) * whole * (1 + Math.min(1, named.size / list.length)) * (doc.col === 'figures' && named.size >= list.length ? 2 : 1), terms:found, words:list};
    }).sort((a, b) => b.score - a.score)};
  }
  const hitWord = (row, word) => row.terms ? terms(word).some(term => row.terms.has(term)) : row.words.some(term => key(word).includes(term));
  // Pjesa e tekstit rreth fjalës së parë të gjetur.
  function snippet(row, size = 150) {
    const {doc} = row, lead = tidy(doc.lead);
    if (!row.words) return cut(lead, size);
    // Paragrafi që ka më shumë nga fjalët e kërkuara; i pari kur janë njësoj.
    let best = '', at = -1, most = 0;
    for (const part of [lead, doc.short, ...String(doc.text || '').split('\n')]) {
      const field = tidy(part), found = new Set(); let first = -1;
      for (const m of field.matchAll(WORD)) if (hitWord(row, m[0])) { if (first < 0) first = m.index; found.add(family(key(m[0])) || key(m[0]).slice(0, 5)); }
      if (found.size > most && field !== doc.title) { best = field; at = first; most = found.size; if (most >= row.words.length) break; }
    }
    if (!most) return cut(lead, size);
    return at < size * .6 ? cut(best, size) : '…' + cut(best.slice(best.lastIndexOf(' ', at - size * .35) + 1), size);
  }
  const cut = (text, size) => text.length <= size ? text : text.slice(0, size).replace(/\s+\S*$/, '') + '…';
  function suggest(query) {
    if (!mini) return [];
    const list = asked(query), out = new Set();
    for (const term of list) for (const row of mini.autoSuggest(term, {tokenize:text => [text], processTerm:word => word, prefix:true, fuzzy:part => part.length > 3 && .45, fields:['title', 'alias', 'short'], boost:BOOST}).slice(0, 4))
      if (row.suggestion[0] !== '§' && !list.includes(row.suggestion)) out.add(surface.get(row.suggestion) || row.suggestion);
    return [...out].slice(0, 5);
  }
  const outward = row => ({id:row.doc.id, kind:row.doc.kind, group:row.doc.group, title:row.doc.title, text:snippet(row), href:row.doc.href, thumb:row.doc.thumb, open:row.doc.open || (() => location.assign(row.doc.href))});
  async function search(query, {limit = 30} = {}) { await ready(); return find(query).rows.slice(0, limit).map(outward); }

  /* ---------- Të lidhura: vetëm nga të dhënat ---------- */
  let graph = null;
  const escapeRe = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = word => word.length > 4 ? word.replace(/(?:it|in|es|ve|[aeiu])$/, '') : word;
  // Emri i një figure në trajtat që përdorin tekstet: "Naum Veqilharxhit", "Vangjush Mios", "Shën Nikodhimi".
  function person(doc) {
    const full = plain(doc.title), inside = /\(([^)]+)\)/.exec(full)?.[1] || '', atEnd = /\)\s*$/.test(full);
    const bare = text => words(text.replace(/\([^)]*\)/g, ' ').replace(/\b(?:Dr|Ate|Haxhi|Dhaskal)\b\.?/g, ' ').replace(/ nga Vithkuqi\b/, '')), main = bare(full), other = bare(inside);
    const names = [main, ...(other.length > 1 ? [other] : other.length ? [atEnd ? [main[0], other[0]] : [other[0], main.at(-1)]] : []), ...(doc.alias ? [bare(plain(doc.alias))] : [])].filter(name => name.length > 1);
    return names.length ? new RegExp('(?:^|[^a-z0-9])(?:' + names.map(name => escapeRe(name[0].toLowerCase()) + '[a-z]{0,3}\\s+(?:\\S+\\s+)?' + escapeRe(stem(name.at(-1).toLowerCase())) + '[a-z]{0,4}').join('|') + ')(?![a-z0-9])') : null;
  }
  // Emri i një vendi. Toponimet me një fjalë të zakonshme (Qafa, Pusi, Stena) nuk mjaftojnë për një lidhje.
  function spot(doc) {
    const name = fold(doc.title).replace(/\s*\([^)]*\)/g, '').trim(), core = name.replace(/^(?:kisha|manastiri) (?:e|i) /, ''), parts = core.split(/\s+/);
    if (doc.cat === 'Lagje') return new RegExp('(?:^|[^a-z0-9])' + (name.length > 5 ? '' : 'lagj[a-z]{0,4}\\s+(?:(?:e|se|te)\\s+)?') + escapeRe(stem(name)) + '(?:i|it|in|u|ut|a|es|en)?(?![a-z0-9])');
    if (parts.length < 2 || !['Kisha', 'Manastire', 'Ura', 'Kroje', 'Toponime'].includes(doc.cat)) return null;
    const holy = parts[0] === 'shen' && ['Kisha', 'Manastire'].includes(doc.cat);
    return new RegExp('(?:^|[^a-z0-9])' + parts.map(part => /^m[ea]ri/.test(part) && holy ? 'm[ea]ri(?:a|se)?' : ['e', 'i', 'te', 'dhe'].includes(part) ? '(?:e|i|te|se|dhe)' : escapeRe(stem(part)) + '[a-z]{0,4}').join('\\s+') + '(?![a-z0-9])');
  }
  function relations() {
    if (graph) return graph;
    const hay = new Map(), names = [];
    for (const doc of docs.values()) {
      // Toponimi "Kisha e shën Marisë" është një vend tjetër nga kisha me të njëjtin emër: emri nuk mjafton për t'i lidhur.
      if (doc.col === 'page' || (doc.cat === 'Toponime' && /^(?:kisha|manastiri)\s/.test(fold(doc.title)))) continue;
      // Shkolla ose rruga që mban një emër nuk flet për vetë njeriun.
      hay.set(doc.id, {title:fold(doc.title + ' ' + (doc.alias || '')).replace(/[^\p{L}\p{N}]+/gu, ' '), all:fold([doc.title, doc.alias, doc.short, doc.text, doc.tags].join(' ')).replace(/(?:shkoll|rrug)[a-z]*\s+(?:e\s+mesme\s+)?[«“"][^»”"]*[»”"]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ')});
      const rule = doc.col === 'figures' ? person(doc) : doc.col === 'place' ? spot(doc) : null;
      if (rule) names.push({doc, rule, near:new Map()});
    }
    for (const name of names) {
      // I njëjti emër mund të jetë kishë dhe manastir: lidhja mbetet te secili vend.
      for (const [id, text] of hay) if (id !== name.doc.id && name.rule.test(text.all)) name.near.set(id, name.rule.test(text.title) ? 2 : 1);
      // Brenda një familjeje teksti shkruan vetëm emrin: "i vëllai, Vangjushi".
      if (name.doc.col === 'figures') { const first = new RegExp(' ' + escapeRe(key(words(name.doc.title)[0])) + '(?:i|it|in|a|es|en)? ');
        for (const other of docs.values()) if (other.col === 'figures' && other !== name.doc && !name.near.has(other.id) && surname(other) === surname(name.doc) && first.test(' ' + hay.get(other.id).all + ' ')) name.near.set(other.id, 1); }
      name.rare = 1 / (1 + Math.log2(1 + name.near.size) / 3);
    }
    return graph = {names};
  }
  const surname = doc => key(plain(doc.title).replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).at(-1));
  function docOf(col, id) { return docs.get(col + '/' + id) || [...docs.values()].find(doc => doc.col === col && doc.ids?.includes(String(id))); }
  function similar(doc) {
    if (!mini) return new Map();
    const list = [...new Set(words([doc.title, doc.short, tidy(doc.text).slice(0, 1500)].join(' ')).map(key))].filter(term => term.length > 3 && !STOP.has(term) && !/^\d+$/.test(term)).slice(0, 90);
    const hits = mini.search({combineWith:'OR', queries:list}, {tokenize:text => [text], processTerm:term => term, fields:['title', 'short', 'text'], boost:{title:2}}), self = hits.find(hit => hit.id === doc.id)?.score || Infinity;
    return new Map(hits.map(hit => [hit.id, hit.score / self]));
  }
  async function related(col, id, {limit = 4, skip = () => false} = {}) {
    await ready();
    // Pa tekstet e plota të dokumenteve lidhjet do të ishin të mangëta.
    await Promise.race([full, new Promise(done => setTimeout(done, 2500))]);
    const doc = docOf(col, id);
    if (!doc) return [];
    const {names} = relations(), score = new Map(), add = (other, n) => { if (other && other !== doc.id && docs.has(other)) score.set(other, (score.get(other) || 0) + n); };
    // Lidhje të shënuara në të dhëna: materialet e figurës, dokumenti i një vendi, lidhjet e panelit.
    for (const ref of doc.materials || []) add(docOf('materials', ref)?.id, 12);
    if (doc.ids) for (const other of docs.values()) if (other.materials?.some(ref => doc.ids.includes(ref)) || (other.document && doc.ids.includes(other.document) && !(doc.ids.length === 1 && doc.ids[0] === 'poster-kishat-e-tjera'))) add(other.id, 12);
    if (doc.author) for (const other of docs.values()) if (other.author === doc.author) add(other.id, 4);
    for (const link of V.DB.links || []) if (link.subject === doc.id) for (const place of docs.values()) if (place.col === 'place' && [place.title, place.alias].includes(link.place)) add(place.id, 12);
    // Emra njerëzish dhe vendesh: kush përmend kë, dhe kush përmend të njëjtin emër.
    for (const name of names) {
      const figure = name.doc.col === 'figures', worth = figure ? 5 : 3.2;
      if (name.doc === doc) { for (const [other, where] of name.near) add(other, worth * where * (.5 + name.rare / 2)); continue; }
      const mine = name.near.get(doc.id);
      if (!mine) continue;
      add(name.doc.id, worth * mine);
      for (const [other, where] of name.near) add(other, (figure ? 2.4 : 1.6) * Math.min(mine, where) * name.rare * (mine === 2 && where === 2 ? 1.6 : 1));
    }
    for (const [other, near] of similar(doc)) {
      const known = score.has(other);
      // Pa asnjë emër të përbashkët, vetëm një ngjashmëri e fortë teksti pranohet.
      if (known || near >= .4) add(other, near * (known ? 5 : 9));
    }
    const count = {}, room = {Arkivi:2, Vende:2}, out = [];
    for (const [other, n] of [...score].sort((a, b) => b[1] - a[1])) {
      const row = docs.get(other);
      if (n < 3 || row.col === 'page' || row.ref === 'parathenia' || skip(row)) continue;
      if ((count[row.group] = (count[row.group] || 0) + 1) > (room[row.group] || limit)) continue;
      out.push({id:row.id, kind:row.kind, title:row.title, href:row.href, thumb:row.thumb, score:Math.round(n * 10) / 10, open:row.open || (() => location.assign(row.href))});
      if (out.length === limit) break;
    }
    return out;
  }

  /* ---------- Pamja ---------- */
  const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text !== undefined) node.textContent = text; return node; };
  const ICON = {Vende:'M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', Figura:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
    Faqe:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', '':'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7'};
  function picture(doc, width) {
    const frame = el('span', 'kerko__foto'); frame.setAttribute('aria-hidden', 'true');
    const glyph = () => { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.setAttribute('viewBox', '0 0 24 24'); path.setAttribute('d', ICON[doc.group] || ICON['']); svg.append(path); frame.replaceChildren(svg); };
    if (!doc.thumb) { glyph(); return frame; }
    const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = img.height = width;
    if (/^https:/i.test(doc.thumb)) img.referrerPolicy = 'no-referrer';
    img.onerror = glyph; img.src = new URL(window.VKFoto?.best(doc.thumb, width * Math.min(devicePixelRatio || 1, 2)) || doc.thumb, SITE).href;
    frame.append(img); return frame;
  }
  // Teksti futet gjithmonë si nyje teksti: asgjë nga përmbajtja nuk lexohet si HTML.
  function marked(node, text, row) {
    let last = 0;
    if (row.words) for (const m of text.matchAll(WORD)) if (hitWord(row, m[0])) { node.append(text.slice(last, m.index), el('mark', '', m[0])); last = m.index + m[0].length; }
    node.append(text.slice(last)); return node;
  }
  const chips = el('div', 'kerko__llojet'), status = el('p', 'kerko__gjendja'), list = el('ul', 'kerko__lista'), help = el('div', 'kerko__ndihme'), more = el('button', 'kerko__me');
  chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Filtro sipas llojit'); status.setAttribute('role', 'status');
  chips.translate = status.translate = false; // si #searchResults: fjala e kërkuar nuk i dërgohet përkthyesit
  more.type = 'button'; more.textContent = 'Shfaq të tjera';
  chips.hidden = more.hidden = help.hidden = true;
  box.before(chips, status); box.replaceChildren(list, help, more);
  const STEP = 30;
  let kind = '', limit = STEP, current = [], timer = 0, addressTimer = 0;
  const number = n => n.toLocaleString('sq-AL');
  const say = text => { if (status.textContent !== text) status.textContent = text; };

  function line(row) {
    const {doc} = row, li = el('li'), a = el('a', 'sres'), text = el('span', 'kerko__tekst');
    a.href = doc.href; a.dataset.id = doc.id;
    text.append(el('small', '', [doc.kind, doc.date && doc.group === 'Arkivi' ? doc.date : ''].filter(Boolean).join(' · ')), marked(el('b'), doc.title.normalize('NFC'), row));
    const part = snippet(row); if (part) text.append(marked(el('span', 'fine'), part, row));
    a.append(picture(doc, 56), text); li.append(a); return li;
  }
  function filters(rows) {
    const count = new Map();
    for (const {doc} of rows) count.set(doc.group, (count.get(doc.group) || 0) + 1);
    if (!count.has(kind)) kind = '';
    chips.hidden = count.size < 2;
    if (chips.hidden) return chips.replaceChildren();
    const focus = chips.contains(document.activeElement) && document.activeElement.dataset.kind;
    chips.replaceChildren(...[['', rows.length], ...GROUPS.filter(name => count.has(name)).map(name => [name, count.get(name)])].map(([name, n]) => {
      const b = el('button', 'chip' + (kind === name ? ' on' : ''), (name || 'Të gjitha') + ' '); b.type = 'button'; b.dataset.kind = name; b.setAttribute('aria-pressed', String(kind === name)); b.append(el('small', '', number(n))); return b;
    }));
    if (typeof focus === 'string') [...chips.children].find(b => b.dataset.kind === focus)?.focus({preventScroll:true});
  }
  const everything = () => [...docs.values()].map(doc => ({doc, words:null}));
  function draw() {
    const held = list.contains(document.activeElement) && document.activeElement.closest('.sres')?.dataset.id, rows = current.filter(row => !kind || row.doc.group === kind);
    list.replaceChildren(...rows.slice(0, limit).map(line)); more.hidden = rows.length <= limit;
    if (held) ([...list.querySelectorAll('.sres')].find(a => a.dataset.id === held) || input).focus({preventScroll:true});
    return rows;
  }
  function paint() {
    if (dirty || forAdmin !== admin()) return refresh();
    const query = input.value.trim();
    help.replaceChildren(); help.hidden = true; list.hidden = false;
    if (!asked(query).length) {
      const all = everything(); filters(all);
      if (kind) {
        current = all.filter(({doc}) => doc.group === kind).sort((a, b) => kind === 'Arkivi' ? A.day(b.doc.date).localeCompare(A.day(a.doc.date)) : a.doc.title.localeCompare(b.doc.title, 'sq'));
        say(number(current.length) + (current.length === 1 ? ' zë' : ' zëra')); draw(); return;
      }
      // Pa fjalë kërkimi: llojet me numrat e tyre dhe të rejat e arkivit.
      current = all.filter(({doc}) => doc.col === 'post' || doc.col === 'daily').sort((a, b) => A.day(b.doc.date).localeCompare(A.day(a.doc.date))).slice(0, 4);
      say(current.length ? 'Zgjidh një lloj ose shkruaj një emër, vend a temë. Më të rejat në arkiv:' : 'Zgjidh një lloj ose shkruaj një emër, vend a temë.'); draw(); return;
    }
    const {rows, loose} = find(query);
    current = rows; filters(rows);
    const shown = draw();
    if (rows.length) return say((loose ? 'Asnjë përputhje e plotë. Më të afërtat: ' : '') + number(shown.length) + (shown.length === 1 ? ' rezultat' : ' rezultate'));
    list.hidden = true; help.hidden = false; say('Asnjë rezultat për “' + cut(query, 60) + '”.');
    const near = suggest(query);
    help.append(el('p', '', near.length ? 'Mos e kishe fjalën për:' : 'Provo një fjalë më të shkurtër ose shkruaje pa theksa. Mund të shfletosh edhe sipas llojit.'));
    if (near.length) { const row = el('div', 'kerko__llojet'); for (const word of near) { const b = el('button', 'chip', word); b.type = 'button'; b.dataset.fjala = word; row.append(b); } help.append(row); }
    else { const row = el('div', 'kerko__llojet'); for (const name of GROUPS) { const n = [...docs.values()].filter(doc => doc.group === name).length; if (!n) continue; const b = el('button', 'chip', name + ' '); b.type = 'button'; b.dataset.shfleto = name; b.append(el('small', '', number(n))); row.append(b); } help.append(row); }
  }
  // Adresa e hapur mund të ndahet: /?kerko=fjala. kthimi.js e shfaq sa kohë që kërkimi është hapur.
  function address() {
    clearTimeout(addressTimer);
    const query = input.value.trim();
    if (isOpen() && query) { root.dataset.titull = 'Kërkim: ' + cut(query, 60); root.dataset.adresa = (A.clean ? '/?' : 'index.html?') + new URLSearchParams({kerko:query}); }
    else { delete root.dataset.adresa; delete root.dataset.titull; }
  }
  async function refresh() {
    clearTimeout(timer);
    const slow = setTimeout(() => say('Po përgatitet kërkimi…'), 220);
    try { await ready(); } catch (error) { console.error(error); clearTimeout(slow); return say('Kërkimi nuk u hap. Provo sërish.'); }
    clearTimeout(slow);
    if (isOpen()) paint();
  }
  function open() { kind = ''; limit = STEP; address(); return refresh(); }
  function closed() {
    clearTimeout(timer); address();
    // Rezultatet nuk mbeten në faqe: pas daljes së administratorit nuk duhet të lexohen as nga DOM-i.
    setTimeout(() => { if (!isOpen()) { list.replaceChildren(); help.replaceChildren(); chips.replaceChildren(); chips.hidden = more.hidden = true; status.textContent = ''; } }, 400);
  }
  const shut = () => root.querySelector('[data-close-search]').click();
  const focusModal = () => requestAnimationFrame(() => { const modal = document.getElementById('modal'); if (modal?.classList.contains('open') && !modal.contains(document.activeElement)) modal.querySelector('.modal__close')?.focus({preventScroll:true}); });
  const modified = e => e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

  input.addEventListener('input', () => {
    limit = STEP; root.scrollTop = 0; clearTimeout(timer); clearTimeout(addressTimer);
    timer = setTimeout(refresh, 70); addressTimer = setTimeout(address, 450);
  });
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.kind; limit = STEP; paint(); });
  help.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    input.value = b.dataset.fjala || ''; kind = b.dataset.shfleto || ''; limit = STEP; input.focus({preventScroll:true}); address(); paint();
  });
  more.addEventListener('click', () => { const from = limit; limit += STEP; draw(); list.querySelectorAll('.sres')[from]?.focus({preventScroll:true}); });
  list.addEventListener('click', e => {
    const a = e.target.closest('a.sres'); if (!a || modified(e)) return;
    const doc = docs.get(a.dataset.id); if (!doc) return;
    if (doc.col === 'page' && doc.ref === (window.VKPages?.route || '') && !new URL(a.href).hash) { e.preventDefault(); shut(); scrollTo({top:0}); return; }
    if (!doc.open) return; // Harta dhe faqet hapen si lidhje të zakonshme.
    e.preventDefault(); shut();
    // Lexuesi i fotove dhe ai i librit qëndrojnë mbi dritaren e materialit: mbylli para se të hapet rezultati.
    for (const [id, button] of [['cinema', 'cinemaClose'], ['bookViewer', 'rbookClose'], ['viewer', 'viewerClose']]) if (document.getElementById(id)?.classList.contains('open')) document.getElementById(button)?.click();
    doc.open(); focusModal();
  });
  root.addEventListener('keydown', e => {
    if (e.isComposing) return;
    const links = [...list.querySelectorAll('a.sres')], at = links.indexOf(document.activeElement);
    const go = n => { e.preventDefault(); const to = links[n]; if (to) { to.focus({preventScroll:true}); to.scrollIntoView({block:'nearest'}); } };
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); }
    else if (e.key === 'Tab') {
      const all = [...root.querySelectorAll('input,button,a[href]')].filter(node => node.getClientRects().length), first = all[0], last = all.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    else if (e.key === 'ArrowDown') go(at < 0 ? 0 : Math.min(at + 1, links.length - 1));
    else if (e.key === 'ArrowUp' && at >= 0) { if (at) go(at - 1); else { e.preventDefault(); input.focus({preventScroll:true}); root.scrollTop = 0; } }
    else if (at >= 0 && e.key === 'Home') go(0);
    else if (at >= 0 && e.key === 'End') go(links.length - 1);
    else if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      // Te telefoni "Kërko" i tastierës vetëm e mbyll tastierën, që rezultatet të duken.
      if (matchMedia('(pointer: coarse)').matches) return input.blur();
      refresh().then(() => { if (input.value.trim()) list.querySelector('a.sres')?.click(); });
    }
    else if (at >= 0 && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) input.focus({preventScroll:true});
  });
  const stale = () => { dirty = true; if (isOpen()) { clearTimeout(timer); timer = setTimeout(refresh, 120); } };
  addEventListener('vk-content', stale); addEventListener('vk-archive', stale); document.addEventListener('vk-language', stale);

  /* ---------- "Të lidhura" në fund të dritares ---------- */
  async function strip(body, col, id) {
    const first = body?.firstElementChild, here = () => first?.isConnected && body.closest('.open');
    if (!here() || body.querySelector('.lidhur')) return;
    // Arkivi vjen pas faqes: prite pak, që lidhjet të jenë të plota.
    if (!window.vkChroniclesAPI?.live?.().length) await new Promise(done => { const end = () => { removeEventListener('vk-archive', end); done(); }; addEventListener('vk-archive', end); setTimeout(end, 2500); });
    // Teksti i materialit duhet të jetë në vend, që shiriti të mos zhvendoset.
    for (let n = 0; n < 40 && here() && body.querySelector('#pdfText:not([hidden]) .pdfv__load,#pdfPages:not([hidden]) .pdfv__load'); n++) await new Promise(done => setTimeout(done, 100));
    if (!here()) return;
    // Mos përsërit lidhjet që dritarja i ka tashmë: butonat e dokumenteve, të Ëvetarit dhe albumi i arkivit.
    const shown = new Set([...body.querySelectorAll('[data-matview],[data-mat],[data-figure],[data-book],[data-article]')].flatMap(node =>
      [['materials', node.dataset.matview || node.dataset.mat], ['figures', node.dataset.figure], ['books', node.dataset.book], ['articles', node.dataset.article]].filter(([, ref]) => ref).map(([kind, ref]) => docOf(kind, ref)?.id || kind + '/' + ref)));
    const evetari = !!body.querySelector('[data-open-evetari]'), album = !!body.querySelector('[data-album]:not([hidden])');
    const rows = await related(col, id, {limit:4, skip:doc => shown.has(doc.id) || (doc.ids || []).some(ref => shown.has('materials/' + ref)) || (album && doc.col === 'post') || (evetari && doc.col === 'books' && isEvetari({id:doc.ref, title:doc.title}))});
    if (!rows.length || !here() || body.querySelector('.lidhur')) return;
    const nav = el('nav', 'lidhur'), title = el('h3', '', 'Të lidhura'), ul = el('ul');
    title.id = 'lidhurTitle'; nav.setAttribute('aria-labelledby', title.id);
    for (const row of rows) {
      const li = el('li'), a = el('a'), text = el('span'), name = el('b', '', row.title), doc = docs.get(row.id);
      a.href = row.href; if (['Figura', 'Vende'].includes(doc?.group)) name.translate = false;
      text.append(el('small', '', row.kind), name); a.append(picture(doc || row, 52), text);
      if (doc?.open) a.addEventListener('click', e => { if (modified(e)) return; e.preventDefault(); doc.open(); focusModal(); });
      li.append(a); ul.append(li);
    }
    nav.append(title, ul); body.append(nav);
  }
  window.VKKerko = {ready, search, related, strip, open, closed, refresh, get stats() { return {...stats}; }};
})();
