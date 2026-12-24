/* Vithkuqi___ — Kronikat, Galeria Bento, Lojtësi Fullscreen i Web-it (pa dritare Instagrami),
   Tituj & Citime inteligjente, si dhe Redaktim i plotë + Skedulim për Adminin. */
(function () {
  'use strict';
  const V = window.VK; if (!V) return;
  const esc = V.esc;
  const HAPI=window.VKPages.key==='lajme'?12:3;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isAdmin = () => document.body.classList.contains('is-admin');

  const safeUrl = u => (/^https?:\/\//i.test(u || '') ? u : '');
  const safePath = u => /^(?:https:\/\/|blob:|data:(?:image|video)\/|(?:assets|media|materiale)\/)/i.test(u || '') ? u : '';
  const remote = u => /^https?:/i.test(u || '');

  let raw = [], list = [], filteredList = [], mineList = [], pending = [], scheduled = [];
  let shown = 0, curNewsCat = window.VKPages.format;

  // DB.ig = { ov: ndryshimet e adminit, del: të hequrat, ok: të miratuarat, custom: postime të krijuara/skeduluara nga web }
  const ig = () => {
    const D = V.DB;
    D.ig = D.ig || {};
    D.ig.ov = D.ig.ov || {};
    D.ig.del = D.ig.del || [];
    D.ig.ok = D.ig.ok || [];
    D.ig.custom = D.ig.custom || [];
    return D.ig;
  };
  const find = id => list.find(x => x.id === id) || pending.find(x => x.id === id) || scheduled.find(x => x.id === id);

  /* ---------- Tituj logjikë & Citime të sakta nga teksti dhe etiketat ---------- */
  const KNOWN_AUTHORS = {
    kocogjilo: 'Koço Gjilo',
    taqkaprifti: 'Taqka Prifti',
    vithkuqi___: 'Redaksia Vithkuqi',
  };
  const PROPER_WORDS = {
    vithkuq: 'Vithkuq', vithkuqi: 'Vithkuqi', vithkuqit: 'Vithkuqit', vithkuqin: 'Vithkuqin',
    korce: 'Korçë', korca: 'Korça', korces: 'Korçës', korçë: 'Korçë', korça: 'Korça', korçës: 'Korçës',
    shqiperi: 'Shqipëri', shqiperia: 'Shqipëria', shqipëri: 'Shqipëri', shqipëria: 'Shqipëria',
    shen: 'Shën', shën: 'Shën', kozma: 'Kozma', damian: 'Damian', pjeter: 'Pjetër', pjetër: 'Pjetër',
    pavel: 'Pavël', pavël: 'Pavël', mikael: 'Mikael', gabriel: 'Gabriel', nikodhim: 'Nikodhim',
    nikodhimi: 'Nikodhimi', nikodhimit: 'Nikodhimit', jakov: 'Jakov', jakovi: 'Jakovi',
    gjergj: 'Gjergj', gjergji: 'Gjergji', mari: 'Mari', marise: 'Marisë', marisë: 'Marisë',
    mina: 'Mina', minai: 'Minai', minait: 'Minait', nikolle: 'Nikollë', nikollës: 'Nikollës',
    pandelimoni: 'Pandelimoni', naum: 'Naum', veqilharxhi: 'Veqilharxhi', bredhi: 'Bredhi',
    spiro: 'Spiro', dine: 'Dine', grekas: 'Grekas', dukas: 'Dukas', saraq: 'Saraq',
    gjanc: 'Gjanç', gjanç: 'Gjanç', gjançit: 'Gjançit', rrungaja: 'Rrungajë', rrungaje: 'Rrungajë',
    ostrovica: 'Ostrovicë', ostrovice: 'Ostrovicë', berat: 'Berat', beratit: 'Beratit',
    manastiri: 'Manastiri', kisha: 'Kisha', anargjendëve: 'Anargjendëve', anargjendeve: 'Anargjendëve'
  };

  function cleanAuthorName(rawName) {
    const s = String(rawName || '').replace(/^[:\-–—\s@]+|[\s.,;]+$/g, '').trim();
    if (!s) return '';
    const key = s.toLowerCase().replace(/^@/, '');
    if (KNOWN_AUTHORS[key]) return KNOWN_AUTHORS[key];
    if (rawName.trim().startsWith('@')) return '@' + key;
    return s;
  }

  function fixAllCaps(str) {
    const letters = str.replace(/[^A-Za-zËÇëç]/g, '');
    if (letters.length < 8) return str;
    const upper = letters.replace(/[^A-ZËÇ]/g, '').length;
    if (upper / letters.length < 0.78) return str;
    const low = str.toLowerCase();
    return low.replace(/\b([a-zëç]+)\b/g, (w, _, idx) => {
      if (PROPER_WORDS[w]) return PROPER_WORDS[w];
      if (idx === 0) return w[0].toUpperCase() + w.slice(1);
      return w;
    });
  }

  function stripLeadEmojis(str) {
    return String(str || '')
      .replace(/^[\s\u200B-\u200D\uFEFF•·\-–—✨🍂🌫️❄️🌿🫐⛰️❤️🤎💛🕯️📜🏛️⛪🌲🌸☀️🌧️🎬🎥📸📷📍🇦🇱😍🔥⭐]+/gu, '')
      .replace(/[\s✨🍂🌫️❄️🌿🫐⛰️❤️🤎💛🕯️📜🏛️⛪🌲🌸☀️🌧️🎬🎥📸📷📍🇦🇱😍🔥⭐]+$/gu, '')
      .trim();
  }

  function titleFromTags(rawCaption, isVideo, dateStr) {
    const tags = (String(rawCaption || '').match(/#[\wËÇëç]+/g) || []).map(t => t.slice(1).toLowerCase());
    const tset = new Set(tags);
    const has = (...ks) => ks.some(k => tset.has(k));

    let place = 'në Vithkuq';
    if (has('rrungaja', 'rrungaje')) place = 'në Rrungajë të Vithkuqit';
    else if (has('grekas')) place = 'në lagjen Grekas, Vithkuq';
    else if (has('dukas')) place = 'në lagjen Dukas, Vithkuq';
    else if (has('saraq')) place = 'në lagjen Saraq, Vithkuq';
    else if (has('gjanc', 'gjanç', 'lake')) place = 'në rezervuarin e Gjançit';
    else if (has('miçuç', 'micuc', 'katarakt', 'waterfall')) return has('winter', 'snow', 'ice') ? 'Ujëvara e Miçuçit në dimër' : 'Ujëvara e Miçuçit në Vithkuq';
    else if (has('shennikodhimiivithkuqit')) return 'Kisha e Shën Nikodhimit në Vithkuq';
    else if (has('kanioneteosumit', 'osumiriver')) return 'Pamje nga Kanionet e Osumit';
    else if (has('ostrovica')) place = 'në malin e Ostrovicës';

    if (has('icon', 'iconography', 'pantokrator', 'byzantineart')) return 'Ikonografi dhe art bizantin në Vithkuq';
    if (has('church', 'oldchurch', 'byzantine', 'orthodox', 'monastery')) {
      if (has('winter', 'snow')) return `Trashëgimia kishtare nën dëborë ${place}`;
      return `Trashëgimia kishtare ${place}`;
    }
    if (has('communismbuilding', 'oldbuilding', 'oldroad', 'oldplace', 'oldplaces', 'historicalplaces', 'ancient')) {
      return `Gjurmë arkitekturore dhe kujtesë ${place}`;
    }
    if (has('springsnow')) return `Dëborë pranverore ${place}`;
    if (has('snow', 'snowday', 'winter', 'ice', 'cold')) return `${isVideo ? 'Kronikë dimërore' : 'Pamje dimërore'} ${place}`;
    if (has('autumn', 'november', 'fall')) return `Ngjyrat e vjeshtës ${place}`;
    if (has('flower', 'flowers', 'flowerphotography')) return `Lulëzim pranveror ${place}`;
    if (has('spring')) return `Stina e pranverës ${place}`;
    if (has('summer', 'sumer')) return `Dritë vere ${place}`;
    if (has('sunrise', 'morning')) return `Agim malor ${place}`;
    if (has('hiking', 'hikingadventures', 'hikingarea', 'mountains', 'wildnature')) return `Shtigje dhe natyrë malore ${place}`;
    if (has('nature', 'naturephotography', 'naturelovers', 'green', 'greennature', 'trees', 'tree', 'paradise')) {
      return `${isVideo ? 'Pamje filmike e natyrës' : 'Peizazh natyror'} ${place}`;
    }
    // Sipas muajit të datës dd.mm.yyyy nëse ka
    const dm = String(dateStr || '').match(/^\d{1,2}\.(\d{1,2})\.\d{4}/);
    if (dm) {
      const m = +dm[1];
      const stina = (m === 12 || m <= 2) ? 'Pamje dimërore' : (m <= 5 ? 'Pamje pranverore' : (m <= 8 ? 'Pamje verore' : 'Pamje vjeshte'));
      return `${isVideo ? 'Kronikë filmike' : stina} ${place}`;
    }
    return isVideo ? `Kronikë filmike ${place}` : `Pamje arkivore ${place}`;
  }

  function smartCutTitle(line) {
    let s = fixAllCaps(stripLeadEmojis(line)).replace(/\s+/g, ' ').trim();
    s = s.replace(/[.…]+$/, '').trim();
    if (s.length <= 86) return { title: s, cut: false };
    // Prit te shenja e parë logjike e pikësimit brenda 34..86 shkronjave
    const sub = s.slice(0, 88);
    const pIdx = Math.max(sub.lastIndexOf(' — '), sub.lastIndexOf(': '), sub.lastIndexOf('; '), sub.lastIndexOf('. '));
    if (pIdx >= 30) return { title: sub.slice(0, pIdx).trim(), cut: true };
    const cIdx = sub.lastIndexOf(', ');
    if (cIdx >= 38) return { title: sub.slice(0, cIdx).trim(), cut: true };
    const sp = sub.lastIndexOf(' ');
    return { title: (sp > 35 ? sub.slice(0, sp) : sub.slice(0, 82)).trim() + '…', cut: true };
  }

  function smartParse(p) {
    const rawCap = String(p.caption || '').replace(/\r/g, '');
    let extractedCredit = '';
    let creditKind = p.is_video ? 'Video' : 'Foto';

    // 1) Kap rreshtat e autorësisë: "Photo by ...", "Photoby ...", "Foto: ...", "#photoby @...", "🎥 ..."
    const pbTag = rawCap.match(/#photoby\s+(@?[\w._]+)/i);
    if (pbTag) extractedCredit = cleanAuthorName(pbTag[1]);

    const rawLines = rawCap.split('\n');
    const keptLines = [];
    for (const rawLine of rawLines) {
      const noHash = rawLine.replace(/#[\wËÇëç]+/g, '').trim();
      if (!noHash) continue;
      // Rresht që është vetëm kredit fotoje/videoje
      const cm = noHash.match(/^(?:📸|📷|🎥|📹|\*)?\s*(?:photo\s*by|photoby|foto\s*(?:nga|:)|foto(?=\s+[A-ZËÇ@])|photo(?=\s+[A-ZËÇ@])|video\s*(?:nga|:)|kamera\s*:?|burimi\s*:)\s*:?\s*(.+)$/i);
      if (cm && cm[1].length <= 65 && !/^viti\s+\d{4}/i.test(cm[1].trim())) {
        if (/video|kamera|🎥|📹/i.test(noHash)) creditKind = 'Video';
        else if (/burimi/i.test(noHash)) creditKind = 'Burimi';
        if (!extractedCredit) extractedCredit = cleanAuthorName(cm[1]);
        continue;
      }
      // Rresht që është vetëm "@emer" ose "🎥 @emer"
      const hm = noHash.match(/^(?:📸|📷|🎥|📹)?\s*(@[\w._]{3,35})$/);
      if (hm) {
        if (/🎥|📹/.test(noHash)) creditKind = 'Video';
        if (!extractedCredit) extractedCredit = cleanAuthorName(hm[1]);
        continue;
      }
      keptLines.push(noHash);
    }

    // Filtro rreshtat që janë vetëm datë (p.sh. "28.06.2026") ose vetëm "Vithkuqi 😍" shumë të shkurtër kur ka etiketë më të saktë
    const meaningful = keptLines.filter(l => !/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(stripLeadEmojis(l)));

    // Ndërto Citimin logjik
    const baseSource = p.mine
      ? (p.kind === 'yt' ? 'YouTube · Arkivi Vithkuqi' : p.kind === 'tt' ? 'TikTok · Arkivi Vithkuqi' : 'Redaksia & Arkivi Vithkuqi')
      : ('Arkivi · ' + String(p.source || 'Komuniteti').replace(/^(?:Instagram|Facebook)\s*·\s*/i, ''));
    const autoCitimi = extractedCredit
      ? `${creditKind}: ${extractedCredit} · ${p.mine ? 'Arkivi Vithkuqi' : baseSource}`
      : baseSource;
    const citimi = p.customCitimi || autoCitimi;

    // Nëse admini ka vendosur titull të vetin
    const cleanBodyAll = keptLines.join('\n\n').trim();
    if (p.customTitle) {
      return { title: p.customTitle, body: cleanBodyAll, citimi, autoCitimi };
    }

    if (!meaningful.length) {
      return { title: titleFromTags(rawCap, p.is_video, p.date), body: '', citimi, autoCitimi };
    }

    const firstRaw = meaningful[0];
    const strippedFirst = stripLeadEmojis(firstRaw);
    if (!strippedFirst || /^vithkuq[i]?$/i.test(strippedFirst)) {
      const restBody = meaningful.slice(1).join('\n\n').trim();
      return { title: titleFromTags(rawCap, p.is_video, p.date), body: restBody, citimi, autoCitimi };
    }

    const { title, cut: wasCut } = smartCutTitle(firstRaw);
    const body = wasCut ? meaningful.join('\n\n').trim() : meaningful.slice(1).join('\n\n').trim();
    return { title: title || titleFromTags(rawCap, p.is_video, p.date), body, citimi, autoCitimi };
  }

  const fmt = p => smartParse(p);
  const cut = (s, n) => s.length > n ? s.slice(0, n).trimEnd() + '…' : s;

  /* ---------- Ndërtimi i listës (me postime të reja web, redaktime dhe skedulim) ---------- */
  const isFuture = tsStr => !!(tsStr && new Date(tsStr).getTime() > Date.now());
  // Keep our own captions, including geographic hashtags. Exclude Visit Vithkuqi
  // creator/credit/collaboration records before deriving any public gallery or share route.
  const excludedVisitIds=new Set(['DfP4B0kDXKA']);
  const identity=value=>String(typeof value==='object'&&value!==null?(value.username||value.name||value.handle||''):value||'')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const visitIdentity=value=>/^visitvithkuqi?$/.test(identity(value));
  const creditedVisit=value=>String(value||'').split(/\r?\n/).some(line=>
    /^(?:\s*(?:📷|📸|🎥|📹|©)\s*|\s*(?:foto(?:\s+nga)?|photo(?:\s*by)?|video(?:\s+nga)?|burimi|autor[ëi]sia|credit(?:s)?)\s*[:\-–—]?\s*)@?visit[\s._-]*vithkuqi?\b/i.test(line));
  function externalVisit(p,o={}){
    return excludedVisitIds.has(String(p.id))||
      [p.burimi,p.source,p.author,p.username,p.owner,p.creator,o.citimi].some(visitIdentity)||
      [...(Array.isArray(p.coauthors)?p.coauthors:[]),...(Array.isArray(o.coauthors)?o.coauthors:[])].some(visitIdentity)||
      [p.tekst,p.caption,o.caption,o.citimi].some(creditedVisit)||
      /^https?:\/\/(?:www\.)?instagram\.com\/visit[._-]*vithkuqi?\//i.test(p.url||'');
  }

  function build() {
    const { ov, del, ok, custom } = ig();
    const gone = new Set(del), okSet = new Set(ok);
    const unavailable=!isAdmin()&&V.sectionStatus('lajme')!=='Publikuar';
    const combinedRaw = unavailable?[]:[...(custom || []), ...raw];
    const seen = new Set();
    const all = [];

    for (const p of combinedRaw) {
      if (!p || !p.id || p.imja===false || gone.has(p.id) || seen.has(p.id)) continue;
      seen.add(p.id);
      const o = ov[p.id] || {};
      if (p.draft || p.private || o.draft || o.private || externalVisit(p,o)) continue;
      const mine = p.imja !== undefined ? !!p.imja : true;
      const mediaArr = Array.isArray(o.media) ? o.media : (Array.isArray(p.m) ? p.m.filter(x => x && (x.s || x.v)) : []);
      const galArr = Array.isArray(o.gallery) ? o.gallery : (Array.isArray(p.galeri) ? p.galeri : []);
      const thumb = o.thumb || p.mini || (mediaArr[0] && mediaArr[0].s) || p.foto || '';
      const full = o.full || p.foto || (mediaArr[0] && mediaArr[0].s) || p.mini || '';
      if(p.video && p.m?.[0]?.v && mediaArr.length===1 && !mediaArr[0].v && mediaArr[0].s===p.foto)mediaArr[0]={...p.m[0]};
      const isVid = mediaArr.some(x=>x.t==='vid'&&x.v) || (o.is_video !== undefined ? !!o.is_video : !!p.video);
      const publishAt = o.publishAt !== undefined ? o.publishAt : (p.publishAt || '');
      const item = {
        id: p.id,
        mine,
        place:p.place||'',
        isCustom: !!p.isCustom,
        kind: p.lloji || 'ig',
        date: o.date !== undefined ? o.date : (p.data || ''),
        category: o.category !== undefined ? o.category : (p.category || 'Kronikë'),
        publishAt,
        visibility:o.visibility || p.visibility || 'Publikuar',
        pinned: o.pinned !== undefined ? !!o.pinned : !!p.pinned,
        scheduled: isFuture(publishAt),
        url: p.url || '',
        embed: p.embed || '',
        is_video: isVid,
        thumb,
        full,
        gallery: galArr,
        media: mediaArr,
        topics: o.category && o.category!==p.category ? [o.category] : (p.topics||[p.category||'Kronikë']),
        caption: o.caption !== undefined ? o.caption : (p.tekst || ''),
        customTitle: o.customTitle || p.customTitle || '',
        customCitimi: o.citimi || '',
        prit: !!p.prit && !okSet.has(p.id),
        source: mine ? (p.lloji === 'ig' || !p.lloji ? '@vithkuqi___' : (p.burimi || '@vithkuqi__')) : (p.burimi || '')
      };
      const parsed = smartParse(item);
      item.title = parsed.title;
      item.body = parsed.body;
      item.citimi = parsed.citimi;
      item.autoCitimi = parsed.autoCitimi;
      all.push(item);
    }

    pending = all.filter(p => p.prit);
    scheduled = all.filter(p => !p.prit && p.scheduled);
    // Vizitorët shohin vetëm postimet aktive; admini sheh edhe të skeduluarat me etiketë 🕒
    const live = all.filter(p => !p.prit && (isAdmin() || (!p.scheduled && p.visibility==='Publikuar')));
    document.querySelectorAll('#lajme > .archive-preview').forEach(el=>el.remove());
    if(!isAdmin()&&(!window.VKPages.key||window.VKPages.key==='lajme')){
      for(const p of all.filter(p=>!p.prit&&!p.scheduled&&p.visibility==='Së shpejti')){
        const node=document.createElement('p');
        node.className='archive-preview';node.textContent='Së shpejti · '+p.title;$('#lajme').append(node);
      }
    }
    live.sort((a,b)=>Number(b.pinned)-Number(a.pinned));
    const pinnedLead = live.find(p => p.pinned);
    mineList = live.filter(p => p.mine && !p.scheduled);
    const lead = pinnedLead || mineList.find(p => p.kind === 'ig') || mineList[0];
    list = lead ? [lead, ...live.filter(p => p !== lead)] : live;
  }

  /* ---------- Media dhe Lojtësi Native i Web-it (KURRË iframe nga Instagrami!) ---------- */
  const YT_EMBED_OK = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+/;
  const imgTag = (u, cls, alt = '', extra = '') => `<img class="${cls}" src="${esc(u)}" ${remote(u) ? 'referrerpolicy="no-referrer" data-rm="1"' : ''} decoding="async" alt="${esc(alt)}" ${extra}>`;
  const ytAlt = u => /i\.ytimg\.com\/vi\/.+\/maxresdefault\./.test(u || '') ? ` data-local="${esc(u.replace('/maxresdefault.', '/hqdefault.'))}"` : '';

  function slidesOf(p) {
    if (p.media && p.media.length) {
      return p.media.map(x => ({
        t: (x.t === 'vid' && (x.v || YT_EMBED_OK.test(p.embed || ''))) ? 'vid' : 'img',
        s: safePath(x.s || p.full || p.thumb),
        v: safePath(x.v || ''),
        yt: (!x.v && p.kind === 'yt' && YT_EMBED_OK.test(p.embed || '')) ? p.embed.replace(/\?.*$/, '') + '?autoplay=1&rel=0&modestbranding=1&playsinline=1' : ''
      })).filter(x => x.s || x.v || x.yt);
    }
    if (p.gallery && p.gallery.length > 1) {
      return p.gallery.map(safePath).filter(Boolean).map(s => ({ t: 'img', s, v: '', yt: '' }));
    }
    const one = safePath(p.full || p.thumb);
    const yt = (p.kind === 'yt' && p.is_video && YT_EMBED_OK.test(p.embed || '')) ? p.embed.replace(/\?.*$/, '') + '?autoplay=1&rel=0&modestbranding=1&playsinline=1' : '';
    if (one || yt) return [{ t: yt ? 'vid' : 'img', s: one, v: '', yt }];
    return [];
  }

  // Vetëm postimet e publikuara mund të hapen nga një lidhje e jashtme.
  const publicPost = p => p && p.visibility==='Publikuar' && p.mine && !p.prit && !p.scheduled &&
    (!p.publishAt || Number.isFinite(new Date(p.publishAt).getTime()));
  function shareButton(p) {
    if (p && !publicPost(p)) return '';
    return `<button type="button" class="vk-post-share" ${p ? 'data-vkig-share="'+esc(p.id)+'"' : 'id="cinemaShare" data-vkig-share=""'} aria-label="Shpërndaj postimin" title="Shpërndaj postimin" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>
    </button>`;
  }
  // Albumet përdorin vetëm postimet publike të ngarkuara në arkiv.
  const cleanName=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const locations={
    'grekasi':['grekas','grekasi','grekasit','krekas'],'saraqi':['saraq','saraqi','saraqit'],'dukasi':['dukas','dukasi','dukasit'],
    'kisha e kryeengjejve mikael dhe gabriel':['kryeengjejve','kryeengjej','krye engjejve','shen mehilli','kryeengjellit','kryeengjejve mikael'],
    'kisha e shen marise':['shen marise','fjetjes se hyjlindeses','zonja e madhe'],
    'kisha e ungjillezimit':['ungjillezimit','ungjillizimit','vangjelizmoi'],
    'kisha e anargjendeve kozma dhe damian':['anargjendeve','kozma dhe damian'],
    'manastiri i apostujve pjeter dhe pavel':['pjeter dhe pavel','pjeter dhe pavli','pjetrit dhe pavlit','manastiri i shen pjetrit','apostujve pjeter'],
    'manastiri i shen nikolles':['kisha e shen nikolles','manastiri i shen nikolles','manastirit te shen nikolles','shen nikolles'],
    'kisha e shen nikodhimit':['shen nikodhimit','shen nikodhimi'],
    'kisha e shen parashqevise':['shen parashqevise','shen e premtja'],
    'vangjush mio':['vangjush mio','vangjush mios','vangjush mion'],
    'naum panajot bredhi veqilharxhi':['naum veqilharxhi','naum veqilharxhit','naum bredhi','veqilharxhi'],
    'spiro risto dine':['spiro dine','spiro dines']
  };
  const versions={'C-ktRGLsge9':'Origjinale · 1930','C-ks6IBsz_e':'Të ngjyrosura · 1930','C-qgf6aOwYR':'Arkivi i Mios · 1930–35','DA8RyMqO8s3':'Arkivi i Mios · 1930–35'};
  // Ruaj identitetin e fotove që mbeten edhe kur hiqet një faqe e albumit.
  function originalIndex(s,index){
    const number=s.s?.match(/_slide_(\d+)\.webp$/)?.[1];
    return number?Number(number)-1:index;
  }
  function related(name,category){
    if(V.sectionStatus('lajme')!=='Publikuar')return [];
    const key=cleanName(name);
    const phrase=key.replace(/^(kisha e |manastiri i )/,'');
    const terms=locations[key]||[phrase];
    const links=[],seen=new Set();
    const tagged=new Set((category==='figure'?V.visibleItems('figures').find(f=>f.name===name)?.photos||[]:[]).map(ph=>typeof ph==='string'?ph:ph.src));
    for(const p of list){
      if(!publicPost(p))continue;
      const cap=String(p.caption||'').split('#')[0];
      const pieces=cap.split(/(?:^|\n)\s*(?:foto\s*)?(\d{1,2})[.\-)]\s*/i);
      const bySlide=pieces.length>=5&&/foto\s*1|afresk/i.test(cap);
      const whole=cleanName([p.place,p.customTitle,pieces[0]].join(' '));
      const matches=text=>terms.some(k=>k.length>=4&&(' '+text+' ').includes(' '+k+' '));
      const explicit=cleanName(p.place)===key;
      const direct=explicit||matches(whole);
      if(!direct&&!bySlide&&!tagged.size)continue;
      const slides=slidesOf(p);
      slides.forEach((s,index)=>{
        const n=pieces.indexOf(String(index+1));
        const part=bySlide&&n>0?pieces[n+1]:'';
        if(!explicit&&bySlide&&category!=='figure'&&!matches(cleanName(part)))return;
        if(!direct&&!matches(cleanName(part))&&!tagged.has(s.s))return;
        const src=s.v||s.s;if(!src||seen.has(src))return;
        seen.add(src);
        links.push({...s,post:p,index,originalIndex:originalIndex(s,index),caption:part?.trim().split('\n')[0]||p.title,version:versions[p.id]||''});
      });
    }
    return links;
  }
  function fillAlbum(box){
    const links=related(box.dataset.album,box.dataset.subject);
    box.replaceChildren();box.hidden=!links.length;
    for(const img of box.parentElement.querySelectorAll(':scope > .vk-place-gallery figure img')){
      img.closest('figure').hidden=links.some(s=>s.s===img.getAttribute('src'));
    }
    if(!links.length)return;
    const title=document.createElement('h3');
    title.textContent='Nga arkivi · '+links.length;
    const grid=document.createElement('div');grid.className='archive-photos';
    const more=document.createElement('button');more.type='button';more.className='btn btn--ghost btn--sm';
    window.VKCompare?.attach(box,links);
    box.append(title,grid,more);
    let rows=links;
    if(['Kisha','Manastire','church'].includes(box.dataset.subject)){
      const kind=s=>{
        const title=cleanName(s.post.caption?.split('#')[0]||s.caption);
        const key=s.post.id+':'+s.originalIndex;
        if(['DaKHI8giEeV:3','DaKHI8giEeV:4','DaKHI8giEeV:5','DaKHI8giEeV:6','CncX6CPNZvv:2'].includes(key))return 'Ikonostase';
        if(s.post.id==='DLdlKyvo762')return [0,1,3].includes(s.originalIndex)?'Nga jashtë':'Afreske';
        if(s.post.id==='CncX6CPNZvv'&&s.originalIndex!==2||s.post.id==='DCEpGGToDeI'&&s.originalIndex===1)return 'Nga jashtë';
        if(s.post.id==='C_zjJwLMZjA')return s.originalIndex===0?'Nga jashtë':'Afreske';
        if(['CrWQbXyMmlM','CsigOQdMo8R','C7KDtpmMUfv','C3zRDUMM1tw','DaKHI8giEeV'].includes(s.post.id)&&s.originalIndex<({CrWQbXyMmlM:3,CsigOQdMo8R:4,C7KDtpmMUfv:7,C3zRDUMM1tw:2,DaKHI8giEeV:3})[s.post.id])return 'Nga jashtë';
        if(/afresk/.test(title))return 'Afreske';
        if(/ikonostas/.test(title)||s.post.id==='DL-vOO2okE1')return 'Ikonostase';
        if(/panair|kremtu|mesho/.test(title))return 'Kremtime';
        return 'Të tjera';
      };
      const kinds=new Map(links.map(s=>[s,kind(s)]));
      const groups=[...new Set(kinds.values())];
      if(groups.length>1){
        const select=document.createElement('select');
        select.className='album-kind';select.setAttribute('aria-label','Filtro albumin');
        select.add(new Option('Të gjitha pamjet',''));
        groups.forEach(k=>select.add(new Option(k,k)));
        grid.before(select);
        select.onchange=()=>{
          rows=select.value?links.filter(s=>kinds.get(s)===select.value):links;
          title.textContent='Nga arkivi · '+rows.length;grid.replaceChildren();count=0;draw();
        };
      }
    }
    let count=0;
    function draw(){
      for(const s of rows.slice(count,count+6)){
        const i=count++,button=document.createElement('button');
        button.type='button';button.title=s.caption;
        const image=document.createElement('img');image.loading='lazy';image.decoding='async';image.alt=s.caption;
        image.src=s.index===0&&s.post.thumb?.startsWith('media/mini/')?s.post.thumb:s.s;
        const label=document.createElement('span');label.textContent=(s.v?'▶ ':'')+(s.version||s.caption);
        button.append(image,label);grid.append(button);
        button.onclick=()=>{
          const dlg=box.closest('dialog[open]');
          if(dlg){
            const top=dlg.querySelector('.vk-place-list').scrollTop;
            dlg.dataset.albumOpen='1';dlg.close();
            window.addEventListener('vk-album-close',()=>{
              if(!dlg.isConnected)return;
              dlg.showModal();dlg.querySelector('.vk-place-list').scrollTop=top;
              button.focus({preventScroll:true});
            },{once:true});
          }
          openCinema(s.post.id,i,null,rows);
        };
      }
      more.hidden=count===rows.length;
      more.textContent='Shiko më shumë · '+(rows.length-count);
    }
    more.onclick=draw;draw();
  }
  function refreshAlbums(){document.querySelectorAll('[data-album][data-subject]').forEach(fillAlbum)}
  window.VKFillAlbum=fillAlbum;
  addEventListener('vk-archive',refreshAlbums);
  refreshAlbums();

  function sharePost(button) {
    const cinema=button.id==='cinemaShare';
    const entry=cinema&&cin.album?.[cin.slideIdx];
    const p=cinema ? entry?.post||cin.pool[cin.postIdx] : list.find(item=>item.id===button.dataset.vkigShare);
    if (!publicPost(p)) return;
    const album=button.closest('article')?.querySelector('.vkig-gal');
    const slides=slidesOf(p);
    const index=cinema ? entry?.index??cin.slideIdx : album ? Math.round(album.scrollLeft/(album.clientWidth+8)) : 0;
    const slide=slides[index] ? index : 0;
    if (!window.VKShare?.open) return V.toast('Shpërndarja nuk u ngarkua.');
    window.VKShare.open({kind:'post',id:p.id,title:p.title,image:slides[slide]?.s||'',video:slides[slide]?.v||'',slide,original:p.url,owned:p.mine===true&&p.kind!=='yt',isPublic:()=>publicPost(p)});
  }

  function renderSlides(p, cls, inCard = false) {
    const slides = slidesOf(p);
    if (!slides.length) {
      return inCard ? `<div class="${cls} vkig-txtmedia"><span>${esc(p.category || 'Kronikë')} · ${esc(p.date || '')}</span><b aria-hidden="true" style="font-family:var(--vith),serif;font-size:2.1rem;letter-spacing:.14em;opacity:.55">𐕰𐕾𐕸𐕺𐕼𐕶</b></div>` : '';
    }
    if (inCard && slides.length === 1) {
      const sl = slides[0];
      const thumb = safePath(p.thumb || sl.s);
      const set = p.thumb && p.full && p.thumb !== p.full ? ` srcset="${esc(safePath(p.thumb))} 720w, ${esc(safePath(p.full))} 1440w" sizes="(max-width:760px) 92vw, 45vw"` : '';
      const im = thumb ? imgTag(thumb, cls, p.title, 'loading="lazy"' + set + ytAlt(thumb)) : '';
      return (sl.t === 'vid' || p.is_video) ? `<div class="vkig-mwrap">${im}<span class="vkig-play">▶</span></div>` : im;
    }

    const els = slides.map((sl, i) => {
      const lazy = i||inCard ? 'loading="lazy"' : '';
      // Kartela merr miniaturën. Kinemaja dhe lexuesi përdorin origjinalet.
      const picture=(extra='')=>{
        const source=i===0&&inCard&&p.thumb?.startsWith('media/mini/')?p.thumb:sl.s||p.thumb;
        const tag=imgTag(source,cls,p.title,lazy+extra);
        return i&&inCard?tag.replace(' src="',' data-slide-src="'):tag;
      };
      if (sl.t === 'vid' && sl.v) {
        if (inCard) {
          return `<div class="vkig-mwrap" style="flex:0 0 100%;width:100%;scroll-snap-align:center">${picture()}<span class="vkig-play">▶</span></div>`;
        }
        return `<div class="vkig-slide-v"><video class="${cls}" src="${esc(sl.v)}" ${sl.s ? `poster="${esc(sl.s)}"` : ''} controls controlslist="nodownload" playsinline preload="metadata"></video></div>`;
      }
      if (sl.t === 'vid' && sl.yt && !inCard) {
        return `<div class="vkig-player vkig-player--yt" data-vkig-play="${esc(sl.yt)}">${sl.s ? imgTag(sl.s, 'vkig-player__cover', p.title, ytAlt(sl.s)) : ''}<button type="button" class="vkig-player__btn" aria-label="Luaj videon">▶</button></div>`;
      }
      return picture(` data-cinema-open="${esc(p.id)}" data-cinema-idx="${i}" style="cursor:zoom-in"`);
    });

    if (els.length === 1) return els[0];
    return `<div class="vk-album"><div class="vkig-gal" tabindex="0" aria-label="Galeria · ${els.length}">${els.join('')}</div>
      <div class="vk-controls">
        <button type="button" data-step="-1" aria-label="Fotoja e mëparshme">‹</button>
        <span aria-live="polite">1 / ${els.length}</span>
        <button type="button" data-step="1" aria-label="Fotoja tjetër">›</button>
      </div></div>`;
  }

  function revealSlide(g,i){
    const slide=g.children[i];
    const im=slide?.matches('img')?slide:slide?.querySelector('img');
    if(im?.dataset.slideSrc){im.src=im.dataset.slideSrc;delete im.dataset.slideSrc;}
  }
  document.addEventListener('scroll', e => {
    const g = e.target;
    if (!g.matches?.('.vk-album .vkig-gal')) return;
    const n = g.children.length;
    const current = Math.min(n, 1 + Math.round(g.scrollLeft / (g.clientWidth + 8)));
    const position=g.scrollLeft/(g.clientWidth+8);
    revealSlide(g,Math.floor(position));
    revealSlide(g,Math.ceil(position));
    const sp = g.parentElement.querySelector('.vk-controls span');
    if (sp) sp.textContent = current + ' / ' + n;
  }, true);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-vkig-play]');
    if (!b || b.querySelector('iframe')) return;
    const src = b.dataset.vkigPlay;
    if (!YT_EMBED_OK.test(src)) return;
    b.classList.add('is-on');
    b.innerHTML = `<iframe src="${esc(src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>`;
  });

  document.addEventListener('load', e => {
    const im = e.target;
    if (im.tagName === 'IMG' && im.dataset.local && /maxresdefault/.test(im.currentSrc || im.src) && im.naturalWidth <= 120) {
      im.removeAttribute('srcset'); im.src = im.dataset.local;
    }
  }, true);

  document.addEventListener('error', e => {
    const im = e.target; if (!im.dataset || !(im.dataset.rm || im.dataset.local)) return;
    if (im.tagName === 'IMG' && im.dataset.local && im.src.indexOf(im.dataset.local) < 0) {
      im.removeAttribute('srcset'); im.src = im.dataset.local; return;
    }
    if (!im.dataset.rm) return;
    const gal = im.closest('.vkig-gal'); im.remove();
    if (gal && !gal.querySelector('img,video')) { gal.parentElement?.remove(); }
  }, true);

  /* ---------- Lojtësi & Galeria Fullscreen e Web-it (#cinema) ---------- */
  const cin = { open: false, pool: [], postIdx: 0, slideIdx: 0, zoomed: false, wired: false };

  function stopCinemaMedia() {
    const v = $('#cinemaView');
    if (v) {
      $$('video', v).forEach(vd => { try { vd.pause(); vd.removeAttribute('src'); vd.load(); } catch {} });
      v.innerHTML = '';
      v.classList.remove('zoomed');
    }
    cin.zoomed = false;
  }

  let underlying=null;
  function closeCinema() {
    const el = $('#cinema'); if (!el || !el.classList.contains('open')) return;
    const player=$('#cinemaView video');
    if(player && underlying?.isConnected && player.currentSrc===underlying.currentSrc)underlying.currentTime=player.currentTime;
    underlying=null;
    player?.pause();
    const view=$('#cinemaView'),shown=view?.firstElementChild;
    if(view?.querySelector('iframe'))stopCinemaMedia();
    else setTimeout(()=>{if(!cin.open&&view?.firstElementChild===shown)stopCinemaMedia()},320);
    cin.open = false;
    if(cin.album){cin.album=null;window.dispatchEvent(new Event('vk-album-close'))}
    el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch {} }
    if (!$('#modal')?.classList.contains('open')) document.body.classList.remove('lock');
  }
  window.vkCloseCinema = closeCinema;

  function renderCinema() {
    const p = cin.album?.[cin.slideIdx]?.post||cin.pool[cin.postIdx]; if (!p) return;
    const slides = cin.album||slidesOf(p);
    if (!slides.length) return;
    const multi = slides.length > 1;
    cin.slideIdx = Math.max(0, Math.min(slides.length - 1, cin.slideIdx));
    const sl = slides[cin.slideIdx];
    $('#cinema').dataset.readId=p.id;

    stopCinemaMedia();
    $('#cinemaTag').textContent = `${p.category || 'Kronikë'}${p.date ? ' · ' + p.date : ''}`;
    $('#cinemaTitle').textContent = cin.album?[sl.version,sl.caption].filter(Boolean).join(' · '):p.title;
    $('#cinemaShare').hidden=!publicPost(p);
    const cnt = $('#cinemaCount');
    cnt.hidden = !multi;
    cnt.textContent = multi ? `${cin.slideIdx + 1} / ${slides.length}` : '';
    const cite=$('#cinemaCite');
    cite.textContent=isAdmin()?(p.citimi||''):'';
    if(!isAdmin()){
      const attribution=publicCredit(p);
      if(attribution){const d=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Kreditë';d.append(summary,document.createTextNode(attribution));cite.append(d);}
    }
    const file=sl.v||sl.s;
    if(file && /^media\/(foto|video)\//.test(file) && (window.VKCloud||isAdmin())){
      const save=document.createElement('button');
      save.type='button';save.className='iconbtn';
      save.textContent='↓';
      save.title='Shkarko videon';
      save.setAttribute('aria-label',save.title);
      save.onclick=()=>window.VKMark.download(file);
      cite.prepend(save);
    }

    const hasText = !!(p.body && p.body.trim());
    const tBtn = $('#cinemaTextBtn');
    tBtn.hidden = !hasText;
    $('#cinemaDrawerTitle').textContent = p.title;
    $('#cinemaDrawerBody').textContent = p.body || '';
    if (!hasText) $('#cinemaDrawer').hidden = true;

    const eBtn = $('#cinemaEditBtn');
    eBtn.hidden = !isAdmin();
    eBtn.onclick = () => { closeCinema(); editPost(p.id); };

    const view = $('#cinemaView');
    $('#cinemaFsBtn').hidden=sl.t==='vid';
    const zBtn = $('#cinemaZoomBtn');
    if (sl.t === 'vid' && sl.v) {
      zBtn.hidden = true;
      view.innerHTML = `<video class="cinema__video" src="${esc(sl.v)}" ${sl.s ? `poster="${esc(sl.s)}"` : ''} controls controlslist="nodownload" autoplay playsinline></video>`;
    } else if (sl.t === 'vid' && sl.yt) {
      zBtn.hidden = true;
      view.innerHTML = `<iframe class="cinema__yt" src="${esc(sl.yt)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(p.title)}"></iframe>`;
    } else {
      zBtn.hidden = false;
      view.innerHTML = `<img class="cinema__img" src="${esc(sl.s)}" alt="${esc(p.title)}" decoding="async">`;
    }

    // Shiriti i miniaturave dhe butonat Prev/Next dalin VETËM kur ky postim ka >1 foto ose video
    const strip = $('#cinemaStrip');
    strip.hidden = !multi;
    if (multi) {
      strip.innerHTML = slides.map((x, idx) => `<button type="button" class="cinema__thumb ${idx === cin.slideIdx ? 'on' : ''}" data-cinslide="${idx}" aria-label="Pjesa ${idx + 1}">
        <img src="${esc(x.s || p.thumb)}" alt="" loading="lazy">${x.t === 'vid' ? '<i>▶</i>' : ''}</button>`).join('');
      const activeThumb = strip.querySelector('.cinema__thumb.on');
      activeThumb?.scrollIntoView({ block: 'nearest', inline: 'center' });
    } else {
      strip.innerHTML = '';
    }

    const prevBtn = $('#cinemaPrev'), nextBtn = $('#cinemaNext');
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;
    prevBtn.disabled = false;
    nextBtn.disabled = false;
    if (multi) {
      const nextSl = slides[(cin.slideIdx + 1) % slides.length];
      const prevSl = slides[(cin.slideIdx - 1 + slides.length) % slides.length];
      nextBtn.setAttribute('aria-label', nextSl.t === 'vid' ? 'Videoja tjetër e postimit' : 'Fotoja tjetër e postimit');
      prevBtn.setAttribute('aria-label', prevSl.t === 'vid' ? 'Videoja e mëparshme e postimit' : 'Fotoja e mëparshme e postimit');
    }
  }

  function stepCinema(dir) {
    const p = cin.pool[cin.postIdx]; if (!p) return;
    const slides = cin.album||slidesOf(p);
    if (slides.length <= 1) return; // Nuk kalon në postim tjetër — lëviz vetëm brenda këtij postimi
    cin.slideIdx = (cin.slideIdx + dir + slides.length) % slides.length;
    renderCinema();
  }

  function toggleCinemaZoom() {
    const view = $('#cinemaView');
    if (!view || !view.querySelector('.cinema__img')) return;
    cin.zoomed = !cin.zoomed;
    view.classList.toggle('zoomed', cin.zoomed);
  }

  function wireCinema() {
    if (cin.wired) return; cin.wired = true;
    const el = $('#cinema'), view = $('#cinemaView');
    $('#cinemaClose').insertAdjacentHTML('beforebegin',shareButton());
    $('#cinemaClose').onclick = closeCinema;
    $('#cinemaPrev').onclick = () => stepCinema(-1);
    $('#cinemaNext').onclick = () => stepCinema(1);
    $('#cinemaZoomBtn').onclick = toggleCinemaZoom;
    $('#cinemaTextBtn').onclick = () => { const d = $('#cinemaDrawer'); d.hidden = !d.hidden; };
    $('#cinemaDrawerClose').onclick = () => { $('#cinemaDrawer').hidden = true; };
    $('#cinemaFsBtn').onclick = () => {
      if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };
    $('#cinemaStrip').addEventListener('click', e => {
      const b = e.target.closest('[data-cinslide]');
      if (b) { cin.slideIdx = +b.dataset.cinslide; renderCinema(); }
    });

    // Klikim / tërheqje në foto të zmadhuar + swipe në celular
    let drag = null;
    view.addEventListener('pointerdown', e => {
      if (e.target.closest('video,iframe,button')) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, sl: view.scrollLeft, st: view.scrollTop, moved: false };
      try { view.setPointerCapture(e.pointerId); } catch {}
    });
    view.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) drag.moved = true;
      if (cin.zoomed) {
        view.scrollLeft = drag.sl - dx;
        view.scrollTop = drag.st - dy;
      }
    });
    view.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      const dx = e.clientX - d.x0;
      if (!cin.zoomed && Math.abs(dx) > 48) {
        stepCinema(dx < 0 ? 1 : -1);
      } else if (!d.moved && e.target.classList.contains('cinema__img')) {
        toggleCinemaZoom();
      }
    });

    addEventListener('keydown', e => {
      if (!cin.open || document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepCinema(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepCinema(-1); }
      else if (e.key.toLowerCase() === 'f') { e.preventDefault(); $('#cinemaFsBtn').click(); }
    });
  }

  document.getElementById('watchVillage').addEventListener('click', () => {
    const film = filteredList.find(p=>p.id==='DJWiQeWBVzn'&&p.is_video) || filteredList.find(p=>!p.manual&&p.is_video);
    if (film) openCinema(film.id,0,filteredList.filter(p=>!p.manual&&p.is_video));
  });
  function openCinema(postId, slideIdx = 0, customPool = null, album=null) {
    wireCinema();
    const p = find(postId); if (!p) return;
    const pool = (customPool && customPool.length ? customPool : list.filter(x => slidesOf(x).length > 0));
    const idx = pool.findIndex(x => x.id === postId);
    cin.pool = idx >= 0 ? pool : [p, ...pool];
    cin.postIdx = idx >= 0 ? idx : 0;
    cin.slideIdx = slideIdx || 0;
    cin.album=album;
    const source=(album||slidesOf(p))[cin.slideIdx]?.v;
    const players=$$('#modal video');
    underlying=players.find(v=>v.getAttribute('src')===source);
    players.forEach(v=>v.pause());
    $$('#modal .vkig-player iframe').forEach(f=>f.src=f.src.replace('autoplay=1','autoplay=0'));
    $('#cinemaDrawer').hidden = true;
    renderCinema();
    const el = $('#cinema');
    const video=$('#cinemaView video');
    if(underlying && video){
      video.currentTime=underlying.currentTime;
      video.muted=underlying.muted;
      video.volume=underlying.volume;
    }
    cin.open = true;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    if(video){
      video.play().catch(()=>{
        if(!video.isConnected)return;
        video.muted=true;
        video.play().catch(()=>{video.controls=true;});
      });
      if(!document.fullscreenElement){
        if(document.fullscreenEnabled && el.requestFullscreen)el.requestFullscreen().catch(()=>{});
        else if(video.webkitEnterFullscreen)try{video.webkitEnterFullscreen();}catch{}
      }
    }
    document.body.classList.add('lock');
  }

  /* ---------- Kartat e Lajmeve, Leximi i Kronikës dhe Redaktori i Plotë + Skedulimi ---------- */
  const tools = (id, lbl) => {
    const p = find(id);
    const schedBadge = (p && p.scheduled) ? `<span class="sched-pill" style="margin-right:auto">🕒 ${esc(V.fmtSched ? V.fmtSched(p.publishAt) : p.publishAt)}</span>` : '';
    const pinBadge = (p && p.pinned) ? `<span class="sched-pill" style="background:rgba(255,107,58,.25);color:#ffb067;border-color:rgba(255,107,58,.5)">📌 Kryelajm</span>` : '';
    return `<div class="vk-admin-tools notranslate" translate="no">${schedBadge}${pinBadge}<button type="button" class="vk-adm-btn vk-adm-btn--edit" data-vkig-edit="${esc(id)}">✎${lbl ? ' Edito' : ''}</button><button type="button" class="vk-adm-btn vk-adm-btn--del" data-vkig-del="${esc(id)}">✕${lbl ? ' Hiqe' : ''}</button></div>`;
  };

  function publicCredit(p){
    const value=String(p.citimi||'').trim();
    if(!value||/^(?:YouTube|TikTok) · Arkivi Vithkuqi$|^Arkivi · Komuniteti$/i.test(value))return '';
    const credit=value.replace(/\s*·\s*(?:Redaksia(?: & Arkivi)?|Arkivi)(?: e)? Vithkuqi(?:t)?$/i,'').trim();
    return /^(?:(?:Foto|Video|Burimi)\s*:\s*)?(?:Redaksia(?: & Arkivi)?|Arkivi)(?:(?: e)? Vithkuqi(?:t)?)?$/i.test(credit)?'':credit;
  }
  function citation(p){
    if(isAdmin())return '<span translate="no">'+esc(p.citimi||'Arkivi Vithkuqi')+'</span>';
    const value=publicCredit(p);
    return value?'<details><summary>Kreditë</summary><span translate="no">'+esc(value)+'</span></details>':'';
  }
  function card(p) {
    const slides = slidesOf(p);
    const multiBadge = slides.length > 1 ? ` · ❐ ${slides.length}` : (p.is_video ? ' · ▶ Video' : '');
    return `<article class="vk-kronike-card${p.scheduled ? ' is-sample' : ''}" data-vk-injected="1" data-vkig="${esc(p.id)}">
      ${tools(p.id, true)}
      ${renderSlides(p, 'vk-kronike-media', true)}
      <div class="vk-kronike-body">
        <div>
          ${isAdmin()&&p.visibility!=='Publikuar'?'<small>'+esc(p.visibility)+'</small>':''}
          <div class="vk-post-meta"><span class="vk-kronike-tag">${esc(p.category || 'Kronikë')}${p.date ? ' · ' + esc(p.date) : ''}${multiBadge}</span>${shareButton(p)}</div>
          <h3 class="vk-kronike-title">${esc(p.title)}</h3>
          ${p.body ? `<p class="vk-kronike-text">${esc(cut(p.body, 220))}</p>` : ''}
        </div>
        <div class="vk-kronike-foot">${isAdmin()?'<span>'+citation(p)+'</span>':'<span></span>'}<span class="vk-lexo-btn">Lexo & shiko →</span></div>
      </div>
    </article>`;
  }

  function openPost(id) {
    const p = find(id); if (!p) return;
    const slides = slidesOf(p);
    V.openModal(`<article class="vkig-full" data-read-id="${esc(p.id)}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <p class="vk-kronike-tag" style="margin:0">${esc(p.category || 'Kronikë')}${p.date ? ' · ' + esc(p.date) : ''}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${shareButton(p)}
          ${slides.length && !p.is_video ? `<button type="button" class="btn btn--ghost btn--sm" data-cinema-open="${esc(p.id)}" data-cinema-idx="0"><span>⛶ Ekran i plotë${slides.length > 1 ? ` (${slides.length})` : ''}</span></button>` : ''}
          ${isAdmin() ? `<button type="button" class="btn btn--ghost btn--sm" data-vkig-edit="${esc(p.id)}"><span>✎ Edito / Skedulo</span></button>` : ''}
        </div>
      </div>
      <h2>${esc(p.title)}</h2>
      ${renderSlides(p, 'vkig-full__media', false)}
      ${p.body ? `<div class="vkig-full__text prose">${esc(p.body).split(/\n+/).filter(Boolean).map(line=>'<p>'+line+'</p>').join('')}</div>` : ''}
      ${citation(p)?'<div class="vkig-full__foot">'+citation(p)+'</div>':''}
    </article>`, 'wide');
  }

  // Ndihmës për ngarkim fotosh/videosh nga Redaktori i Kronikës
  const readDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  async function resizeImgFile(file, max = 1600) {
    const url = await readDataURL(file);
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .85);
  }

  function editPost(id) {
    if (!isAdmin()) return;
    const isNew = !id;
    const p = isNew ? {
      id: 'vk_' + V.uid(), isCustom: true, mine: true, kind: 'ig',
      date: new Date().toLocaleDateString('sq-AL').replace(/\//g, '.'),
      category: 'Kronikë', publishAt: '', pinned: false,
      title: '', body: '', caption: '', citimi: 'Redaksia & Arkivi Vithkuqi', autoCitimi: 'Redaksia & Arkivi Vithkuqi',
      media: [], gallery: [], thumb: '', full: ''
    } : find(id);
    if (!p) return;

    let workSlides = slidesOf(p).map(x => ({ t: x.t === 'vid' ? 'vid' : 'img', s: x.s, v: x.v }));
    const cats = [...new Set([p.category, ...["Dokumente historike", "Foto historike", "Lagjet", "Kisha e manastire", "Ikona e afreske", "Figura e kulturë", "Festa e tradita", "Harta e botime", "Vende e monumente", "Peizazhe"], 'Kronikë','Njoftim'].filter(Boolean))];

    V.openModal(`<form class="vkig-edit notranslate" translate="no" id="vkigForm">
      <h3>${isNew ? '➕ Krijo ose Skedulo Kronikë të Re' : '✎ Redakto Kronikën & Skedulimin'}</h3>
      <label>Titulli
        <div style="display:flex;gap:8px">
          <input name="t" value="${esc(p.title)}" placeholder="Titulli i qartë i kronikës…" required style="flex:1">
          <button type="button" class="btn btn--ghost btn--sm" id="vkigAutoTitle" title="Gjenero titull logjik nga teksti"><span>✨ Auto</span></button>
        </div>
      </label>
      <div class="vkig-edit__grid">
        <label>Rubrika / Kategoria
          <select name="cat">${cats.map(c => `<option ${p.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        </label>
        <label>Data e shfaqur (dd.mm.vvvv)
          <input name="dt" value="${esc(p.date || '')}" placeholder="p.sh. 10.12.2026">
        </label>
      </div>
      <div class="vkig-edit__grid">
        <label>Dukshmëria
          <select name="visibility">${['Publikuar','Së shpejti','Fshehur'].map(s=>'<option'+(p.visibility===s?' selected':'')+'>'+s+'</option>').join('')}</select>
          <small>Pas publikimit hiqen edhe skedarët nga faqja. Historiku i mëparshëm dhe lidhjet e jashtme mbeten jashtë kontrollit të saj.</small>
        </label>
        <label>🗓️ Skedulo publikimin për më vonë (opsionale)
          <input type="datetime-local" name="pub" value="${esc(p.publishAt || '')}">
        </label>
        <label style="align-content:end">
          <span style="display:flex;align-items:center;gap:10px;padding:10px 0;font-weight:700;font-size:13.5px">
            <input type="checkbox" name="pin" ${p.pinned ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--ember)">
            📌 Mbaje në krye me postimet e fiksuara
          </span>
        </label>
      </div>
      <label>Teksti i kronikës
        <textarea name="b" rows="7" placeholder="Shkruaj tekstin e plotë…">${esc(p.customTitle ? p.caption : (p.body || ''))}</textarea>
      </label>
      <label>Citimi / Autori në fund
        <div style="display:flex;gap:8px">
          <input name="c" value="${esc(p.citimi)}" placeholder="p.sh. Foto: Koço Gjilo · Arkivi Vithkuqi" style="flex:1">
          <button type="button" class="btn btn--ghost btn--sm" id="vkigAutoCite" title="Rikthe citimin automatik"><span>↺ Auto</span></button>
        </div>
      </label>
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px">
          <span>Fotot &amp; Videot e kronikës (<b id="vkigSlCount">${workSlides.length}</b>)</span>
          <label class="btn btn--ghost btn--sm" style="cursor:pointer">
            <span>📷 Shto foto / MP4</span>
            <input type="file" accept="image/*,video/mp4,video/webm" multiple hidden id="vkigFiles">
          </label>
        </div>
        <div class="vkig-edit__slides" id="vkigSlides"></div>
      </div>
      <div class="vkig-edit__btns">
        <button type="button" class="btn btn--ghost" data-close><span>Anulo</span></button>
        <button class="btn btn--primary"><span>${isNew ? 'Ruaj Kronikën' : 'Ruaj Ndryshimet'}</span></button>
      </div>
    </form>`, 'wide');

    const f = $('#vkigForm'), slBox = $('#vkigSlides');
    const paintSlides = () => {
      $('#vkigSlCount').textContent = workSlides.length;
      slBox.innerHTML = workSlides.length ? workSlides.map((s, idx) => `<div class="vkig-edit__sl">
        ${s.t === 'vid' && s.v ? `<video src="${esc(s.v)}" muted></video>` : `<img src="${esc(s.s)}" alt="">`}
        <button type="button" data-rmsl="${idx}" title="Hiq këtë foto/video">✕</button>
      </div>`).join('') : '<span class="fine">Asnjë foto/video ende — shto nga butoni sipër.</span>';
    };
    paintSlides();

    slBox.onclick = e => {
      const b = e.target.closest('[data-rmsl]');
      if (b) { workSlides.splice(+b.dataset.rmsl, 1); paintSlides(); }
    };

    $('#vkigFiles').onchange = async e => {
      for (const fl of e.target.files) {
        if(!/^(image\/(png|webp|jpe?g|avif|gif)|video\/(mp4|webm))$/i.test(fl.type)){V.toast('Zgjidh një foto ose video MP4 / WebM.');continue;}
        try {
          if (fl.type.startsWith('video/')) {
            if (fl.size > 45 * 1048576) { V.toast('Video > 45 MB: ngjishe pak më parë'); continue; }
            const key = 'f' + V.uid();
            await V.Store.putFile(key, fl);
            workSlides.push({ t: 'vid', s: '', v: 'idb:' + key });
          } else {
            const durl = await resizeImgFile(fl, 1600);
            workSlides.push({ t: 'img', s: durl, v: '' });
          }
        } catch { V.toast('Skedari nuk u lexua dot'); }
      }
      paintSlides();
    };

    $('#vkigAutoTitle').onclick = () => {
      const parsed = smartParse({ ...p, customTitle: '', caption: f.b.value || p.caption });
      f.t.value = parsed.title;
    };
    $('#vkigAutoCite').onclick = () => {
      const parsed = smartParse({ ...p, customCitimi: '', caption: f.b.value || p.caption });
      f.c.value = parsed.autoCitimi;
    };

    f.onsubmit = async e => {
      e.preventDefault();
      const g = ig();
      const rec = {
        customTitle: f.t.value.trim(),
        caption: f.b.value.trim(),
        citimi: f.c.value.trim(),
        category: f.cat.value,
        date: f.dt.value.trim(),
        publishAt: f.pub.value || '', visibility:f.elements.visibility.value,
        pinned: f.pin.checked,
        media: workSlides,
        gallery: workSlides.map(x => x.s).filter(Boolean),
        thumb: (workSlides[0] && workSlides[0].s) || p.thumb || '',
        full: (workSlides[0] && workSlides[0].s) || p.full || '',
        is_video: workSlides.some(x => x.t === 'vid')
      };
      if (isNew) {
        g.custom.unshift({
          id: p.id, isCustom: true, imja: true, lloji: 'ig',
          data: rec.date, category: rec.category, visibility:rec.visibility, publishAt: rec.publishAt, pinned: rec.pinned,
          tekst: rec.caption, foto: rec.full, mini: rec.thumb,
          galeri: rec.gallery, m: rec.media, video: rec.is_video
        });
      }
      g.ov[p.id] = rec;
      const own=(g.custom||[]).find(item=>item.id===p.id);
      if(own)own.visibility=rec.visibility;
      V.closeModal();
      await save(rec.publishAt && isFuture(rec.publishAt) ? '🗓️ Kronika u skedulua ✓' : 'U ruajt ✓');
    };
  }

  async function delPost(id) {
    if (!isAdmin() || !confirm('Ta heq këtë postim nga faqja?')) return;
    const g = ig();
    g.custom = (g.custom || []).filter(x => x.id !== id);
    if (!g.del.includes(id)) g.del.push(id);
    await save('Postimi u hoq');
  }

  async function approve(id, yes) {
    if (!isAdmin()) return;
    const g = ig(); const arr = yes ? g.ok : g.del;
    if (!arr.includes(id)) arr.push(id);
    await save(yes ? 'Lajmi u verifikua dhe u publikua ✓' : 'Lajmi u hodh poshtë');
  }

  async function save(msg) {
    if (V.commit) await V.commit(); else { V.DB._v = Date.now(); await V.saveDB(); V.renderAll(); }
    V.toast(msg + (V.commit ? '' : ' — publikoje nga paneli'));
  }

  /* ---------- Ngjarjet e klikimit ---------- */


  document.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('[data-vkig-share]'))) {
      e.preventDefault(); e.stopPropagation();
      sharePost(el);
      return;
    }
    if ((el = t.closest('.vk-controls button'))) {
      e.preventDefault(); e.stopPropagation();
      const g = el.closest('.vk-album').querySelector('.vkig-gal');
      const i = Math.round(g.scrollLeft / (g.clientWidth + 8)), n = g.children.length;
      const target=(i + Number(el.dataset.step) + n) % n;
      revealSlide(g,target);
      g.scrollTo({ left: target * (g.clientWidth + 8), behavior: Math.abs(target-i)>1||matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      return;
    }
    if ((el = t.closest('[data-cinema-open]'))) {
      e.preventDefault(); e.stopPropagation();
      const pool=filteredList.filter(p=>!p.manual && slidesOf(p).length);
      openCinema(el.dataset.cinemaOpen, +(el.dataset.cinemaIdx || 0),pool.some(p=>p.id===el.dataset.cinemaOpen)?pool:undefined);
      return;
    }
    if (t.closest('[data-vkig-play],.vk-controls')) return;
    if ((el = t.closest('[data-vkig-new]'))) { e.preventDefault(); editPost(null); return; }
    if ((el = t.closest('[data-vkig-edit]'))) { e.preventDefault(); e.stopPropagation(); editPost(el.dataset.vkigEdit); return; }
    if ((el = t.closest('[data-vkig-del]'))) { e.preventDefault(); e.stopPropagation(); delPost(el.dataset.vkigDel); return; }
    if ((el = t.closest('[data-vkig-ok]'))) { e.preventDefault(); e.stopPropagation(); approve(el.dataset.vkigOk, true); return; }
    if ((el = t.closest('[data-vkig-no]'))) { e.preventDefault(); e.stopPropagation(); approve(el.dataset.vkigNo, false); return; }
    if ((el = t.closest('[data-vkig-reset]'))) {
      e.preventDefault();
      if (isAdmin() && confirm('Të rikthehen të gjitha postimet e hequra dhe tekstet origjinale?')) {
        V.DB.ig = { ov: {}, del: [], ok: ig().ok, custom: ig().custom || [] };
        save('U rikthyen origjinalet');
      }
      return;
    }
    if ((el = t.closest('[data-vkig]'))) {
      if (t.closest('a,video,iframe,button')) return;
      e.preventDefault(); e.stopPropagation();
      const id=el.dataset.vkig, post=find(id);
      const idx=post?slidesOf(post).findIndex(sl=>sl.t==='vid' && sl.v):-1;
      if(idx>=0)openCinema(id,idx);
      else openPost(id);
    }
  }, true);

  /* ---------- Vendosja në seksionet e faqes ---------- */
  function archiveRows(){
    if(!isAdmin()&&V.sectionStatus('lajme')!=='Publikuar')return [];
    const rows=[];
    for(const collection of ['news','media']){
      for(const item of V.visibleItems(collection)){
        if(V.isSampleItem(item,collection) || (!isAdmin() && V.isScheduledFuture(item)))continue;
        const is_video=item.type==='video';
        rows.push({manual:collection,id:item.id,title:item.title,category:/^Redaksia/i.test(item.category||'')?'Kronikë':item.category||'Kronikë',date:item.date,body:item.summary||item.caption,full:item.image||(is_video?item.thumb:item.src),is_video,mine:true});
      }
    }
    const daily=window.VKDaily?.archive()||[];
    const linked=new Set([...daily.map(p=>p.linked),...(window.VKDaily?.activeLinks?.()||[])].filter(Boolean));
    const dailyIds=new Set(daily.map(p=>String(p.id)));
    return [...daily,...rows.filter(p=>!dailyIds.has(String(p.id))),...list.filter(p=>!linked.has(p.id)&&!dailyIds.has(String(p.id)))].sort((a,b)=>
      Number(!!b.pinned)-Number(!!a.pinned)||window.VKPages.dateKey(b.date).localeCompare(window.VKPages.dateKey(a.date)));
  }
  function isReel(p){
    return p.reel??/\/reel\//i.test(p.url||'');
  }
  function archiveCard(p){
    if(!p.manual)return card(p);
    if(p.manual==='daily'){
      const tag=(p.reel?'Reel':p.is_video?'Video':p.full?'Foto':p.category)+(p.attachment?' · PDF':'');
      return `<article class="vk-kronike-card daily-archive">${V.editAction("daily",p.id)}
        ${p.full?imgTag(p.full,'vk-kronike-media',p.title,'loading="lazy" decoding="async"'):''}
        <div class="vk-kronike-body"><span class="vk-kronike-tag">${esc(tag)} · ${esc(p.date)}</span>
        <h3 class="vk-kronike-title"><button type="button" data-daily="${esc(p.id)}">${esc(p.title)}</button></h3>
        <p class="vk-kronike-text">${esc(cut(p.body||'',220))}</p></div></article>`;
    }
    return `<article class="vk-kronike-card" data-${p.manual}="${esc(p.id)}">${V.editAction(p.manual,p.id)}
      ${p.full?imgTag(p.full,'vk-kronike-media',p.title,'loading="lazy"'):''}
      <div class="vk-kronike-body"><span class="vk-kronike-tag">${esc(p.category)} · ${esc(p.date)}</span>
      <h3 class="vk-kronike-title">${esc(p.title)}</h3><p class="vk-kronike-text">${esc(cut(p.body||'',220))}</p></div></article>`;
  }
  function updateArchiveButtons(){
    $('#vkLoadMoreWrap').hidden=filteredList.length<=HAPI;
    $('#vkLoadMoreBtn').hidden=shown>=filteredList.length;
    $('#archiveLess').hidden=shown<=HAPI;
    $('#archiveCount').textContent=shown+' nga '+filteredList.length;
  }
  const topic=$('#archiveTopic'), search=$('#archiveSearch');
  const simple=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  topic.onchange=()=>injectNews();
  let searchTimer;
  search.oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>injectNews(),130)};
  function injectNews(cat){
    if(cat!==undefined)curNewsCat=cat;
    const rows=window.VKPages.archive(archiveRows());
    const topics=[...new Set(rows.flatMap(p=>p.topics||[p.category]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'sq'));
    if(topic.dataset.list!==topics.join('|')){
      const value=topic.value;
      topic.replaceChildren(new Option('Të gjitha temat',''),...topics.map(t=>new Option(t,t)));
      topic.value=topics.includes(value)?value:'';
      topic.dataset.list=topics.join('|');
    }
    const tokens=simple(search.value).trim().split(/\s+/);
    const pool=rows.filter(p=>(!topic.value||(p.topics||[p.category]).includes(topic.value))&&(!tokens[0]||tokens.every(q=>simple([p.title,p.body,p.caption,p.category,p.date,p.citimi,...(p.topics||[])].join(' ')).includes(q))));
    const groups=new Map([
      ['Të gjitha',pool],
      ['Foto',pool.filter(p=>!p.is_video && slidesOf(p).length)],
      ['Albume',pool.filter(p=>slidesOf(p).length>1)],
      ['Video',pool.filter(p=>p.is_video)],
      ['Reels',pool.filter(isReel)],
      ...(pool.some(p=>p.attachment)?[['Dokumente',pool.filter(p=>p.attachment)]]:[]),
    ]);
    $('#newsChips').innerHTML=Array.from(groups).map(([c,rows])=>`<button class="chip ${c===curNewsCat?'on':''}" aria-pressed="${c===curNewsCat}" data-ncat="${esc(c)}">${esc(c==="Video"?"Video dhe Reels":c)} <small>${rows.length}</small></button>`).join('')
      +(isAdmin()?'<button class="chip" data-vkig-new>+ Shto kronikë</button>':'');
    const ng=$('#newsGrid');
    filteredList=groups.get(curNewsCat)||pool;
    window.VKPages.count(filteredList.length);
    shown=Math.min(HAPI,filteredList.length);
    ng.innerHTML=filteredList.slice(0,shown).map(archiveCard).join('')||'<div class="empty">Nuk ka kronika.</div>';
    $('#watchVillage').hidden=!filteredList.some(p=>!p.manual&&p.is_video);
    updateArchiveButtons();
    if (isAdmin() && pending.length) {
      ng.insertAdjacentHTML('afterbegin', `<section class="vkig-queue notranslate" translate="no" data-vk-injected="1">
        <h4>🕓 Në pritje të verifikimit <b>${pending.length}</b> <small>— i sheh vetëm admini</small></h4>
        <div class="vkig-queue__list">${pending.slice(0, 40).map(p => `<div class="vkig-queue__item">
          ${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy">` : ''}
          <div><small>${esc(p.source)} · ${esc(p.date || '')}</small><strong>${esc(p.title)}</strong>${p.body ? `<p>${esc(cut(p.body, 160))}</p>` : ''}
          <div class="vkig-queue__btns"><button type="button" class="vk-adm-btn" data-vkig="${esc(p.id)}">👁 Lexo</button><button type="button" class="vk-adm-btn vk-adm-btn--edit" data-vkig-edit="${esc(p.id)}">✎ Edito</button><button type="button" class="vk-adm-btn vk-adm-btn--ok" data-vkig-ok="${esc(p.id)}">✓ Verifiko & publiko</button><button type="button" class="vk-adm-btn vk-adm-btn--del" data-vkig-no="${esc(p.id)}">✕ Hidhe</button></div></div></div>`).join('')}</div></section>`);
    }
    if (isAdmin() && (ig().del.length || Object.keys(ig().ov).length)) {
      ng.insertAdjacentHTML('beforeend', `<div class="vkig-note notranslate" data-vk-injected="1">${ig().del.length} postime të hequra · ${Object.keys(ig().ov).length} të redaktuara · <button type="button" class="vk-adm-btn" data-vkig-reset>↺ Rikthe origjinalet</button></div>`);
    }
  }

  function inject() {
    if(window.VKPages.key&&window.VKPages.key!=='lajme'&&!isAdmin()){
      window.dispatchEvent(new Event('vk-archive'));
      return;
    }
    const liveCount = list.filter(p => !p.scheduled).length;
    const stat = $('#statPosts'); if (stat) { stat.dataset.vkigCount = '1'; stat.dataset.count = liveCount; stat.textContent = liveCount; }

    injectNews(curNewsCat);
    window.dispatchEvent(new Event("vk-archive"));
  }
  $('#archiveLess').onclick=()=>{
    injectNews(curNewsCat);
    $('#lajme').scrollIntoView({block:'start'});
  };
  document.addEventListener('click', e => {
    if (!e.target.closest('#vkLoadMoreBtn')) return;
    const ng = $('#newsGrid'); if (!ng) return;
    const src = filteredList;
    const end = Math.min(shown + HAPI, src.length);
    const note = ng.querySelector('.vkig-note');
    const html = src.slice(shown, end).map(archiveCard).join('');
    note ? note.insertAdjacentHTML('beforebegin', html) : ng.insertAdjacentHTML('beforeend', html);
    shown = end;updateArchiveButtons();
  });

  // Kontrollo çdo 30 sekonda nëse ndonjë postim i skeduluar sapo ka arritur orën e publikimit
  setInterval(() => {
    if (scheduled.some(p => !isFuture(p.publishAt))) { build(); inject(); }
  }, 30000);

  // Eksporto API të pasur për app.js dhe për Panelin e Automatizimit/Skedulimit në admin.js
  window.vkInjectNews = cat => injectNews(cat);

  window.vkSearchPool = () => list.filter(p => !p.scheduled || isAdmin()).map(p => [
    p.is_video ? 'Video · Kronikë' : 'Kronikë',
    p.title,
    `${(p.body || '').slice(0, 220)} ${p.date || ''} ${p.citimi || ''}`,
    () => p.is_video ? openCinema(p.id) : openPost(p.id)
  ]);
  window.vkChroniclesAPI = {
    restorePosts(posts){
      raw=posts.filter(allowed).map(p=>({...p,imja:true}));
    },
    all: () => [...scheduled, ...list, ...pending],
    scheduled: () => scheduled,
    pending: () => pending,
    live: () => list,
    pictures(){
      const map=new Map();
      if(V.sectionStatus('lajme')!=='Publikuar')return map;
      for(const p of list){
        if(!publicPost(p)||p.private||p.draft||Date.parse(p.publishAt)>Date.now())continue;
        slidesOf(p).forEach((s,i)=>{
          if(s.s&&s.t==='img'&&!s.v&&!s.yt)map.set(p.id+':'+originalIndex(s,i),{src:s.s,title:[p.date,p.title,'Foto '+(i+1)].filter(Boolean).join(' · ')});
        });
      }
      return map;
    },
    edit: id => editPost(id),
    create: () => editPost(null),
    openCinema,openPost,
    autoCleanAll: async () => {
      const g = ig();
      let n = 0;
      for (const p of list) {
        const parsed = smartParse({ ...p, customTitle: '', customCitimi: '' });
        g.ov[p.id] = { ...(g.ov[p.id] || {}), customTitle: parsed.title, citimi: parsed.autoCitimi };
        n++;
      }
      await save(`✨ U rregulluan titujt dhe citimet për ${n} kronika`);
    },
  };
  window.vkAfterRender = () => { build(); inject(); };

  const posts = window.vkLocalData
    ? Promise.resolve(window.vkLocalData.postime)
    : fetch('data/postime.json', {cache:'no-cache',priority:!window.VKPages.key||window.VKPages.key==='lajme'?'auto':'low'})
        .then(r => r.ok ? r.json() : []).catch(() => []);
  const allowed=p=>p.lloji==='ig' && p.imja===true && p.burimi==='@vithkuqi___' && !externalVisit(p);
  function openSharedPost() {
    const query=window.VKShareRoute?.params()||new URLSearchParams(location.search);
    if (query.get('lloji')!=='post') return;
    const p=list.find(item=>item.id===query.get('id') && publicPost(item));
    if (!p) return V.toast('Ky postim nuk është i disponueshëm.');
    const slides=slidesOf(p);
    if (!slides.length) return openPost(p.id);
    const requested=Number(query.get('foto'));
    const slide=Number.isInteger(requested) && slides[requested] ? requested : 0;
    openCinema(p.id,slide,list.filter(item=>publicPost(item)&&slidesOf(item).length));
  }
  posts.then(d => {
    raw = Array.isArray(d) ? d.filter(allowed).map(p=>({...p,imja:true})) : [];
    build(); inject();
    if (document.body.classList.contains('ready')) openSharedPost();
    else window.addEventListener('vk-ready',openSharedPost,{once:true});
  });
})();
