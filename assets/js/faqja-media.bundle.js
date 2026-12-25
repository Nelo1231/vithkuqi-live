/* === assets/js/insta.js === */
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
    const pinBadge = (p && p.pinned) ? `<span class="sched-pill" style="background:var(--vk-remap-ff6b3a-40,rgba(255,107,58,.25));color:var(--vk-remap-ffb067,#ffb067);border-color:var(--vk-remap-ff6b3a-80,rgba(255,107,58,.5))">📌 Kryelajm</span>` : '';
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
;
/* === assets/js/objekti-muze.js === */
/* Maketë për të parë objektin. Pamjet vijnë nga redaksia. */
window.VKObjectView = async function (o, reverse) {
  const T = window.THREE, modal = document.getElementById('modal');
  const img = modal?.querySelector('.curated > img');
  if (!T || !img || !/^(?:[123]-[1-7]|auto(?:-[1-5])?)$/.test(o.gallerySlot)) return;
  const book = o.category==='Libra', cloth = o.category==='Kostume';
  const sheet = ['Dorëshkrime','Dokumente historike','Foto historike'].includes(o.category);
  const scene = new T.Scene(), model = new T.Group(), camera = new T.PerspectiveCamera(34,1,.1,30);
  const view=document.createElement('div');
  let renderer, resize, close, off=false;
  function dispose(){
    if(off)return;
    off=true;
    resize?.disconnect(); close?.disconnect();
    scene.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});
    renderer?.dispose(); renderer?.forceContextLoss();
    view.remove(); img.hidden=false;
  }
  try {
    const back = new Image();
    if(reverse)back.src=reverse;
    await img.decode();
    const hasBack=reverse && await back.decode().then(()=>true,()=>false);
    if(!img.isConnected || !modal.classList.contains('open')) return;
    renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    const canvas=renderer.domElement;
    const texture=source=>{
      const tex=new T.Texture(source);
      tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate=true;
      return tex;
    };
    function finish(kind){
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=160;c.height=768;
      const pages=kind==='pages';
      g.fillStyle=pages?window.vkPaletteColor("--vk-remap-e7ceb0","#e7ceb0"):kind==='leather'?window.vkPaletteColor("--vk-remap-602f1d","#602f1d"):window.vkPaletteColor("--vk-remap-704224","#704224");
      g.fillRect(0,0,c.width,c.height);
      let seed=131;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<(pages?200:6800);i++){
        g.fillStyle=rand()>.55?window.vkPaletteColor("--vk-remap-fff2c5-23","#fff2c523"):window.vkPaletteColor("--vk-remap-130601-35","#13060135");
        g.fillRect(rand()*160,pages?0:rand()*768,1+rand(),pages?768:kind==='wood'?rand()*70:2);
      }
      if(kind==='leather'){
        for(const y of [35,132,216,532,616,713]){
          const band=g.createLinearGradient(0,y,0,y+18);
          for(const [f,col] of [[0,window.vkPaletteColor("--vk-remap-230e0b","#230e0b")],[.19,window.vkPaletteColor("--vk-remap-ffde98","#ffde98")],[.55,window.vkPaletteColor("--vk-remap-a67531","#a67531")],[1,window.vkPaletteColor("--vk-remap-32180f","#32180f")]])band.addColorStop(f,col);
          g.fillStyle=band;g.fillRect(0,y,160,18);
        }
        g.strokeStyle=window.vkPaletteColor("--vk-remap-cd9649","#cd9649"); g.lineWidth=3;
        g.strokeRect(23,252,114,260);g.strokeRect(30,260,100,244);
      }
      return texture(c);
    }
    scene.add(model,new T.HemisphereLight(0xfff8ee,0xe8daca,1.65));
    const sun=new T.DirectionalLight(0xffedd1,2.2);sun.position.set(-3,4,5);scene.add(sun);
    const rim=new T.DirectionalLight(0xffeacc,1.9);rim.position.set(4,2,-3);scene.add(rim);
    const mat=(color,map=null,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,map,roughness,metalness});
    function add(shape,material,x,y,z){
      const mesh=new T.Mesh(shape,material);
      mesh.position.set(x,y,z);model.add(mesh);return mesh;
    }
    const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
    const ratio=img.naturalWidth/img.naturalHeight;
    const w=Math.min(2.8,2.5*ratio),h=w/ratio,t=book?w*.149:sheet?.008:.095;
    if(sheet){
      const photo=o.category==='Foto historike';
      const margin=photo?.055:.009;
      box(w+margin,h+margin,t,mat(photo?0xf9f6ea:0xefdfc3),0,0,0);
    }else if(!cloth){
      const gold=mat(0xd5a15e,null,.42,.54);
      if(book){
        const leather=mat(0x562619,null,.5);
        const paper=mat(0xffffff,finish('pages'));
        box(w*.964,h*.958,t,paper,-.004,0,0);
        for(const s of [-1,1]){
          box(w+.02,h+.035,.038,leather,0,0,s*(t/2+.019));
          box(.012,h+.025,.008,gold,-w*.465,0,s*(t/2+.039));
        }
        const spine=add(new T.CylinderGeometry(t/2+.038,t/2+.038,h+.035,48),mat(0xffffff,finish('leather'),.46),-w/2,0,0);
        spine.scale.x=.62;
      }else{
        box(w+.08,h+.08,t,mat(0xffffff,finish('wood')),0,0,0);
        for(const s of [-1,1]){
          box(w+.07,.025,.028,gold,0,s*(h/2+.014),t/2);
          box(.025,h+.04,.028,gold,s*(w/2+.014),0,t/2);
        }
      }
    }
    function face(photo,side){
      const geo=new T.PlaneGeometry(w,h,cloth?90:1,cloth?55:1);
      if(cloth){
        const a=geo.attributes.position;
        for(let i=0;i<a.count;i++){
          const u=a.getX(i)/w,v=.5-a.getY(i)/h;
          a.setZ(i,side*(.025+.055*v)*Math.cos(u*37+v*.54)+side*.011*Math.cos(u*68-v*3));
          a.setY(i,a.getY(i)-.045*Math.cos(u*3)*v);
        }
        geo.computeVertexNormals();
      }
      const m=mat(0xffffff,texture(photo),cloth?.98:.77);
      m.alphaTest=.14;
      const z=cloth?.002:t/2+(book?.041:.002);
      const panel=add(geo,m,0,0,side*z);
      if(side<0)panel.rotation.y=Math.PI;
    }
    face(img,1);
    if(hasBack)face(back,-1);
    view.className='vk-object';
    view.innerHTML='<div class="vk-object-stage"></div><div class="vk-object-bar"><button type="button" data-act="l" aria-label="Kthe majtas">↶</button><button type="button" data-act="r" aria-label="Kthe djathtas">↷</button><button type="button" data-act="out" aria-label="Largo">−</button><button type="button" data-act="in" aria-label="Afro">+</button><button type="button" data-act="flat">Foto</button></div><small>Maketë 3D · Tërhiq për ta rrotulluar'+(hasBack?'':' · Mungon fotoja nga pas')+'</small>';
    const stage=view.firstChild;
    stage.append(canvas);img.after(view);
    canvas.setAttribute('aria-label',o.title);canvas.setAttribute('role','img');
    let zoom=1,flat=false,point;
    const draw=()=>{
      if(off||flat||!stage.clientWidth||!stage.clientHeight)return;
      const x=stage.clientWidth,y=stage.clientHeight;
      renderer.setSize(x,y,false);
      camera.aspect=x/y;
      camera.position.z=Math.max(h,w/camera.aspect,1.6)*2.04/zoom;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    };
    const turn=(dx,dy)=>{
      model.rotation.y+=dx;
      if(cloth&&!hasBack)model.rotation.y=T.MathUtils.clamp(model.rotation.y,-1.3,1.3);
      model.rotation.x=T.MathUtils.clamp(model.rotation.x+dy,-1.12,1.12);draw();
    };
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point=e};
    canvas.onpointermove=e=>{
      if(point?.pointerId!==e.pointerId)return;
      turn((e.clientX-point.clientX)*.011,(e.clientY-point.clientY)*.008);point=e;
    };
    canvas.onlostpointercapture=()=>{point=null};
    canvas.onwebglcontextlost=()=>{if(!off)dispose()};
    view.onclick=e=>{
      const act=e.target.dataset.act;if(!act)return;
      if(act==='flat'){
        flat=!flat;
        img.hidden=!flat;stage.hidden=flat;view.classList.toggle('flat',flat);
        e.target.textContent=flat?'Maketë 3D':'Foto';
      }
      zoom=T.MathUtils.clamp(zoom*(act==='in'?1.2:act==='out'?1/1.2:1),.68,2.35);
      turn(act==='l'?-.44:act==='r'?.44:0,0);
    };
    close=new MutationObserver(()=>{if(!view.isConnected||!modal.classList.contains('open'))dispose()});
    close.observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    resize=new ResizeObserver(draw);resize.observe(stage);
    model.rotation.set(-.07,book?.39:.15,0,'YXZ');
    img.hidden=true;draw();
  }catch{dispose()}
};
;
/* === assets/js/koleksione.js === */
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
 let docs=window.vkLocalData?.materiale||[],all=[];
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
   const box=$('museumRoom'),params=new URLSearchParams(location.search);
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
   const box=$('wordRoom'),place=new URLSearchParams(location.search).get('vendi');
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
   const box=$('worldRoom'),entries=listed('diaspora');
   const list=entries.filter(e=>e.city&&String(e.lat).trim()&&String(e.lon).trim()&&Math.abs(+e.lat)<=90&&Math.abs(+e.lon)<=180);
   const params=new URLSearchParams(location.search);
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
 function search(){
   return [...listed('words').map(o=>['Fjalori',o.title,o.body,()=>location.href='index.html?faqja=fjalori&q='+encode(o.title)]),
     ...listed('museum').map(o=>['Muzeu',o.title,[o.inventoryNo,o.year,o.exhibition,o.body].filter(Boolean).join(' · '),()=>show({col:'museum',o})]),
     ...listed('diaspora').map(o=>['Diaspora',o.title,o.city,()=>location.href='index.html?faqja=diaspora&id='+encode(o.id)]),
     ...(available()?placeData():[]).map(n=>['Vendi',n,'Harta dhe arkivi',()=>location.href=placeURL(n)])];
 }
 window.VKDiscover={items,places:placeData,search,show,available,labelData,label};
 function render(){
   if(VKPages.key==='fjalori'){words();const q=new URLSearchParams(location.search).get('q');if(q){$('lookupWord').value=q;$('lookupWord').oninput();}}
   if(VKPages.key==='diaspora')diaspora();
 }
 if(VKPages.key==='muzeu')museum();
 if(document.body.classList.contains('ready'))render();
 window.addEventListener('vk-ready',render);
 window.addEventListener('vk-content',render);
})();
;
/* === assets/js/vendet.js === */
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
;
/* === assets/js/turi.js === */
(() => {
 'use strict';
 if(window.VKPages?.key!=='muzeu')return;
 const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
 const arrow=icon('M5 12h14m-6-6 6 6-6 6');
 const entry=document.createElement('button');
 entry.type='button';
 entry.className='tour-invite';
 entry.setAttribute('aria-haspopup','dialog');
 entry.innerHTML='<span>Tur virtual</span><strong>Shëtit në sallat<br>e muzeut</strong><b>Hyr në muze · 3D '+arrow+'</b>';
 document.getElementById('museumRoom').before(entry);
 const {build}=window.VKFloorPlan;
 let wings=[];
 const count=n=>n===1?'1 eksponat':n+' eksponate';
 const occupied=r=>r.items.filter(Boolean).length;
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 const inventoryKey=s=>normalize(s).replace(/^nr\.?\s*inv\.?\s*/,'').replace(/[^\p{L}\p{N}]/gu,'');
 function metadata(item){
   if(item.empty)return '';
   const number=String(item.o?.inventoryNo??'').trim();
   return [number&&'Nr. inv. '+number,String(item.year??'').trim()].filter(Boolean).join(' · ');
 }
 const outlines={
   octagon:'M8 2h8l6 6v8l-6 6H8l-6-6V8Z',
   library:'M6 2h12v20H6Z',
   atrium:'M7 3h10q5 0 5 5v8q0 5-5 5H7q-5 0-5-5V8q0-5 5-5ZM12 7a5 5 0 1 0 .01 0Z',
   fan:'M2 4h20l-4.5 16h-11Z',
   panorama:'M6 6h12l4 4v8H2v-8Z',
   apse:'M8 2h8l6 6v14H2V8Z'
 };
 const badges=[
   'M7 21V8a5 5 0 0 1 10 0v13ZM7 8 2 6v13l5 2m10-13 5-2v13l-5 2M12 8v8m-2-5h4',
   'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9q2-.5 4 .5M15 9.5q2-1 4-.5',
   'M9 3 5 5q2 6-1 8v8h6l2-3 2 3h6v-8q-3-2-1-8l-4-2-3 7Zm3 7v8m-5-4 2 2m8-2-2 2',
   'M5 2h10l4 4v16H5ZM14 2v5h5M8 10h8m-8 4h8m-8 4h5',
   'M2 4h20v16H2ZM2 17l6-6 4 4 3-3 7 7M15 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'
 ];
 const tabs=document.createElement('nav');
 tabs.className='tour-tabs';
 tabs.setAttribute('aria-label','Ekspozitat në muze');
 function makeTab({title,style,id,description},i){
   const tab=document.createElement('a');
   tab.href='index.html?faqja=muzeu&tur=3d&dhoma='+encodeURIComponent(id);
   tab.setAttribute('aria-haspopup','dialog');
   tab.innerHTML=icon(badges[style])+'<span><small></small></span>'+arrow;
   tab.querySelector('span').append(title);
   if(description)tab.title=description;
   tab.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();
     launch(i,tab);
   };
   return tab;
 }
 entry.hidden=tabs.hidden=true;
 entry.after(tabs);
 const scripts=new Map();
 function load(src){
   if(!scripts.has(src))scripts.set(src,new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.async=false;
     script.onload=resolve;
     script.onerror=()=>{scripts.delete(src);script.remove();reject(new Error(src));};
     script.src=src;
     document.head.append(script);
   }));
   return scripts.get(src);
 }
 const ready=document.body.classList.contains('ready')?Promise.resolve():new Promise(done=>addEventListener('vk-ready',done,{once:true}));
 function plan(){
   const items=window.VKDiscover.items().map(item=>{
     if(item.col!=='post')return item;
     return {...item,img:/^media\/foto\/[\w.-]+\.(webp|jpe?g|png)$/i.test(item.o.full)?item.o.full:item.img,kind:window.VKRooms.isSacred(item.o.id)?'Ikona e afreske':'Fotografi',caption:item.o.caption||item.caption};
   });
   const defs=window.VKDiscover.available()?window.VKRooms.rooms(items):[];
   entry.hidden=tabs.hidden=!defs.length;
   if(JSON.stringify(defs)!==JSON.stringify(wings)){
     wings=defs;
     tabs.replaceChildren(...wings.map(makeTab));
   }
   if(!wings.length)return [];
   const rooms=build(items,wings);
   const counts=wings.map(()=>({parts:0,objects:0}));
   rooms.forEach(r=>{counts[r.wing].parts++;counts[r.wing].objects+=occupied(r);});
   counts.forEach(({parts,objects},i)=>{
     tabs.children[i].querySelector('small').textContent=objects?parts+(parts===1?' sallë':' salla')+' · '+count(objects):'Në përgatitje';
   });
   entry.querySelector('span').textContent='Tur virtual · '+rooms.length+(rooms.length===1?' sallë':' salla');
   return rooms;
 }
 addEventListener('vk-archive',()=>{if(!document.querySelector('#vkTour'))plan()});
 addEventListener('vk-content',()=>{
   document.querySelector('#vkTour [data-do=close]')?.click();
   plan();
 });
 function launch(wing=0,opener=entry,part=1){
   if(!window.VKDiscover.available()||!wings[wing]||document.getElementById('vkTour'))return;
   const shell=document.createElement('div');
   shell.id='vkTour';
   shell.setAttribute('role','dialog');
   shell.setAttribute('aria-label','Turi virtual i muzeut');
   shell.setAttribute('aria-modal','true');
   shell.setAttribute('data-lenis-prevent','');
   const btn=(id,title,svg)=>'<button type="button" class="turn" data-do="'+id+'" aria-label="'+title+'" title="'+title+'">'+svg+'</button>';
   const left=icon('M15 6l-6 6 6 6'),right=icon('M9 6l6 6-6 6');
   shell.innerHTML='<canvas tabindex="0" aria-label="Salla e muzeut"></canvas>'+
     '<div class="tour-light" aria-hidden="true"></div>'+
     '<div class="tour-top"><div class="tour-pane tour-room" hidden>'+btn('prevRoom','Salla e mëparshme',left)+
     '<button type="button" data-do="directory" aria-label="Zgjidh sallën ose kërko eksponat" aria-haspopup="dialog" title="Zgjidh sallën ose kërko eksponat">'+icon('M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z')+'<b aria-live="polite"></b></button>'+btn('nextRoom','Salla tjetër',right)+'</div>'+
     btn('close','Mbyll turin',icon('M6 6l12 12M6 18 18 6'))+'</div>'+
     '<div class="tour-foot" hidden><div class="tour-walk tour-pane">'+btn('forward','Ec përpara',icon('M5 15l7-7 7 7'))+btn('back','Ec prapa',icon('M5 9l7 7 7-7'))+'</div>'+
     '<div class="tour-pane tour-plate">'+btn('prev','Eksponati i mëparshëm',left)+'<button type="button" data-do="inspect"><span aria-live="polite"><small></small><strong></strong><small class="tour-meta"></small></span>'+icon('M6 18 18 6M7 6h11v11')+'</button>'+
     btn('info','Kartela e eksponatit',icon('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5m0-9v.4'))+btn('next','Eksponati tjetër',right)+'</div>'+
     '<div class="tour-tip">Tërhiq për të parë rreth e rrotull<span> · Ec me WASD ose me shigjetat</span></div></div>'+
     '<div class="tour-pane tour-load" role="status">Po hapet salla…</div>'+
     '<div class="tour-shade" hidden><div class="tour-pane tour-index" role="dialog" aria-modal="true" aria-label="Sallat e muzeut">'+
     '<div class="tour-caption">Sallat e muzeut'+btn('return','Kthehu në sallë',icon('M6 6l12 12M6 18 18 6'))+'</div>'+
     '<div class="tour-fields"><input type="search" aria-label="Kërko sallë, ekspozitë, eksponat ose numër inventari" placeholder="Titull ose nr. inventari…">'+
     '<select aria-label="Koleksioni"><option value="">Të gjitha koleksionet</option></select></div>'+
     '<div class="tour-results"></div></div>'+
     '<div class="tour-record" role="dialog" aria-modal="true" aria-label="Kartela e eksponatit" hidden>'+
     btn('dismiss','Mbyll kartelën',icon('M6 6l12 12M6 18 18 6'))+
     '<div class="record-body"></div><button type="button" data-do="detail"></button></div></div>';
   document.body.append(shell);
   window.VKTransition?.(shell,true,opener,420);
   document.documentElement.classList.add('tour-open');
   const get=q=>shell.querySelector(q),action=id=>get('[data-do='+id+']');
   const foot=get('.tour-foot'),hint=get('.tour-load'),canvas=get('canvas'),inspect=action('inspect');
   const controller=new AbortController(),signal=controller.signal;
   let gallery,current,rooms,roomIndex=0,failed=false,pending=0,slot,cover;
   const directory=get('.tour-shade'),results=get('.tour-results'),search=get('input'),filter=get('select');
   wings.forEach(({title},i)=>filter.add(new Option(title,String(i))));
   function list(){
     const term=normalize(search.value),code=inventoryKey(term);
     const matches=[];
     function row(r,i,label,detail,place){
       const button=document.createElement('button');
       button.type='button';
       button.innerHTML=icon(place==null?outlines[r.shape]:badges[r.style])+'<span><small></small><b></b></span>'+arrow;
       if(place==null)button.className='tour-outline';
       button.querySelector('small').textContent='Salla '+(i+1)+' · '+detail;
       button.querySelector('b').textContent=label;
       if(i===roomIndex&&(place==null||r.items[place]===current))button.setAttribute('aria-current','true');
       button.onclick=()=>{
         toggle(false);
         if(i!==roomIndex||place!=null)changeRoom(i-roomIndex,place);
       };
       return button;
     }
     rooms.forEach((r,i)=>{
       if(filter.value!==''&&Number(filter.value)!==r.wing)return;
       if(!term||normalize('Salla '+(i+1)+' '+r.title+' '+wings[r.wing].title).includes(term)){
         matches.push([r,i,r.title+(r.parts>1?' · '+r.part+' / '+r.parts:''),count(occupied(r))]);
       }
       if(term)r.items.forEach((item,j)=>{
         if(!item)return;
         const details=metadata(item);
         const text=normalize([item.title,item.kind,item.o?.exhibition,item.o?.place,details].join(' '));
         if(text.includes(term)||(code&&inventoryKey(String(item.o?.inventoryNo??'')).includes(code)))
           matches.push([r,i,item.title,[r.title,details].filter(Boolean).join(' · '),j]);
       });
     });
     results.replaceChildren();
     if(!matches.length)results.textContent='Nuk u gjet asnjë sallë ose eksponat.';
     let offset=0;
     function more(){
       const chunk=matches.slice(offset,offset+40).map(args=>row(...args));
       offset+=chunk.length;
       results.append(...chunk);
       if(offset<matches.length){
         const next=document.createElement('button');
         next.textContent='Shiko më shumë · '+offset+' / '+matches.length;
         next.onclick=()=>{next.remove();more();};
         results.append(next);
       }
       if(offset>40)chunk[0].focus({preventScroll:true});
     }
     more();
     results.scrollTop=0;
   }
   const record=get('.tour-record'),indexPane=get('.tour-index'),info=action('info');
   info.setAttribute('aria-haspopup','dialog');
   function toggle(on,details=false){
     const back=record.hidden?action('directory'):info;
     gallery?.move(0);
     indexPane.hidden=details;
     record.hidden=!details;
     directory.classList.toggle('show-record',details);
     directory.hidden=!on;
     canvas.inert=foot.inert=get('.tour-top').inert=on;
     if(on&&details){
       get('.record-body').innerHTML=window.VKDiscover.label(current,rooms[roomIndex].title);
       action('detail').textContent=current.col==='books'?'Shfleto librin':'Shiko nga afër';
       record.scrollTop=0;
       window.VKTransition?.(record,true,info,180);
     }else if(on){
       search.value=filter.value='';
       list();
       results.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
       window.VKTransition?.(get('.tour-index'),true,action('directory'),230);
     }
     const initial=details?action('dismiss'):matchMedia('(pointer:coarse)').matches?action('return'):search;
     (on?initial:back).focus({preventScroll:true});
   }
   function label(){
     if(!current||current.empty||cover||shell.inert||canvas.inert)return;
     toggle(true,true);
   }
   info.onclick=label;
   action('dismiss').onclick=()=>toggle(false);
   action('detail').onclick=()=>{toggle(false);open(current);};
   action('directory').onclick=()=>{if(!cover)toggle(true);};
   action('return').onclick=()=>toggle(false);
   directory.onclick=e=>{if(e.target===directory)toggle(false);};
   search.oninput=filter.onchange=list;
   search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('button')?.click();};
   const light=get('.tour-light');
   const reduced=matchMedia('(prefers-reduced-motion: reduce)');
   const animate=()=>!reduced.matches&&!!light.animate;
   function reveal(){
     if(!animate())return;
     light.animate([{opacity:1},{opacity:0}],{duration:300,easing:'cubic-bezier(.2,.65,.3,1)'});
   }
   function changeRoom(delta,place){
     if(signal.aborted||failed||!gallery)return;
     pending+=delta;
     slot=place;
     if(cover)return;
     if(!animate()){gallery.room(pending,slot);pending=0;return;}
     gallery.move(0);
     const opacity=getComputedStyle(light).opacity;
     light.getAnimations().forEach(a=>a.cancel());
     cover=light.animate([{opacity},{opacity:1}],{duration:125,easing:'ease-in'});
     cover.onfinish=()=>{
       cover=null;
       if(signal.aborted||failed)return;
       if(pending||slot!=null)gallery.room(pending,slot);
       pending=0;
       reveal();
     };
   }
   function close(){
     if(signal.aborted)return;
     controller.abort();
     viewChanges.disconnect();
     shell.inert=true;
     gallery?.move(0);
     if(!animate())return finish();
     window.VKTransition?.(shell,false,opener,180);
     const exit=shell.animate([{opacity:getComputedStyle(shell).opacity},{opacity:0}],{duration:180,easing:'ease-out'});
     exit.onfinish=exit.oncancel=finish;
   }
   function finish(){
     gallery?.dispose();
     shell.remove();
     document.documentElement.classList.remove('tour-open');
     opener.focus({preventScroll:true});
     if(new URLSearchParams(location.search).get('tur')==='3d'){
       const url=new URL(location.href);
       url.searchParams.delete('tur');
       url.searchParams.delete('salla');
       url.searchParams.delete('dhoma');
       url.searchParams.delete('pjesa');
       try{history.replaceState(history.state,'',url);}catch{/* file:// */}
     }
   }
   function select(item,index,total,room,roomsCount){
     if(failed||signal.aborted)return;
     current=item;
     hint.hidden=true;
     foot.hidden=false;
     roomIndex=room;
     const heading=get('.tour-room b'),r=rooms[room];
     const num=document.createElement('small');
     num.textContent='Salla '+(room+1)+' / '+roomsCount;
     const title=document.createElement('span');
     title.textContent=r.title;
     heading.replaceChildren(num,title);
     action('directory').setAttribute('aria-label',num.textContent+' · '+r.title+'. Zgjidh sallën ose kërko eksponat');
     get('.tour-room').hidden=false;
     if(params.get('tur')==='3d'){
       const url=new URL(location.href);
       url.searchParams.delete('salla');
       url.searchParams.set('dhoma',r.roomId);
       if(r.parts>1)url.searchParams.set('pjesa',r.part);
       else url.searchParams.delete('pjesa');
       if(location.href!==url.href)try{history.replaceState(history.state,'',url);}catch{/* file:// */}
     }
     action('prev').hidden=action('next').hidden=total<2;
     inspect.querySelector('small').textContent=item.empty?'Vend i lirë':(index+1)+' / '+total+'  ·  '+(item.col==='books'?'Shfleto librin':'Shiko nga afër');
     info.hidden=inspect.disabled=!!item.empty;
     const exhibitTitle=item.year&&item.title?.endsWith(' ('+item.year+')')?item.title.slice(0,-String(item.year).length-3):item.title;
     get('strong').textContent=exhibitTitle;
     const details=metadata(item);
     inspect.querySelector('.tour-meta').textContent=details;
     inspect.title=[exhibitTitle,details].filter(Boolean).join(' · ');
   }
   function error(){
     if(signal.aborted)return;
     if(!directory.hidden)toggle(false);
     failed=true;
     hint.hidden=false;
     foot.hidden=get('.tour-room').hidden=true;
     hint.textContent='Turi 3D nuk u hap. Kontrollo lidhjen dhe mbështetjen për WebGL në shfletues.';
     const fallback=document.createElement('button');
     fallback.textContent='Kthehu në muze';
     fallback.onclick=close;
     hint.append(fallback);
   }
   function open(item){
     if(!item||item.empty||shell.inert||cover||canvas.inert)return;
     gallery?.move(0);
     window.VKDiscover.show(item);
   }
   const readers=[...document.querySelectorAll('#modal,#viewer,#bookViewer,#cinema')];
   const viewChanges=new MutationObserver(()=>{
     const active=readers.find(v=>v.classList.contains('open'));
     if(!!active===shell.inert)return;
     shell.inert=!!active;
     (active?.querySelector('button')||inspect).focus({preventScroll:true});
   });
   readers.forEach(v=>viewChanges.observe(v,{attributes:true,attributeFilter:['class']}));
   action('close').onclick=close;
   action('prev').onclick=()=>gallery?.step(-1);
   action('next').onclick=()=>gallery?.step(1);
   action('prevRoom').onclick=()=>changeRoom(-1);
   action('nextRoom').onclick=()=>changeRoom(1);
   inspect.onclick=()=>open(current);
   for(const [id,direction] of [['forward',1],['back',-1]]){
     const button=action(id);
     button.onpointerdown=e=>{
       if(!e.isPrimary||e.button!==0)return;
       button.setPointerCapture(e.pointerId);
       gallery?.move(direction);
     };
     button.onlostpointercapture=()=>gallery?.move(0);
     button.oncontextmenu=e=>e.preventDefault();
     button.onkeydown=e=>{if([' ','Enter'].includes(e.key))gallery?.move(direction);};
     button.onkeyup=button.onblur=()=>gallery?.move(0);
   }
   addEventListener('blur',()=>gallery?.move(0),{signal});
   addEventListener('keydown',e=>{
     if(shell.inert)return;
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&gallery&&!failed){
       e.preventDefault();e.stopImmediatePropagation();
       if(directory.hidden||!record.hidden)toggle(true);
       search.focus();
     }else if(e.key==='Escape'){
       e.stopImmediatePropagation();
       if(directory.hidden)close();else toggle(false);
     }else if(e.key==='Tab'){
       const nodes=[...shell.querySelectorAll('button:not(:disabled),canvas,input,select')].filter(n=>n.offsetWidth&&!n.closest('[inert]'));
       const i=nodes.indexOf(document.activeElement);
       e.preventDefault();
       nodes[(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length]?.focus();
     }
   },{capture:true,signal});
   canvas.focus({preventScroll:true});
   Promise.all([ready,load('assets/js/three.min.js'),load('assets/atlas/materiale-muze.js').catch(()=>{}),load('assets/js/galeria3d.js?v=7')]).then(()=>{
     if(signal.aborted)return;
     rooms=plan();
     if(!rooms.length)return close();
     const start=rooms.findIndex(r=>r.wing===wing&&r.part===(part<=r.parts?part:1));
     gallery=window.VKGallery(canvas,{select,open,label,error,rooms,start:Math.max(0,start)});
     if(!failed)reveal();
   }).catch(error);
 }
 entry.onclick=()=>launch();
 const params=new URLSearchParams(location.search),room=Number(params.get('salla'))-1;
 const part=Number(params.get('pjesa'));
 ready.then(()=>{
   plan();
   const selected=params.has('dhoma')?wings.findIndex(w=>w.id===params.get('dhoma')):wings[room]?room:0;
   if(params.get('tur')==='3d')launch(selected,entry,Number.isSafeInteger(part)&&part>0?part:1);
 });
})();
