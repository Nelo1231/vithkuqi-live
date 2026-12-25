/* Titujt e kronikave. I njëjti rregull përdoret te kartat, te adresat dhe te pamja e ndarjes (Worker). */
(() => {
  'use strict';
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
      .replace(/^[\s\u200B-\u200D\uFE0F\uFEFF•·\-–—\p{Extended_Pictographic}\p{Regional_Indicator}]+/gu, '')
      .replace(/[\s\u200B-\u200D\uFE0F\p{Extended_Pictographic}\p{Regional_Indicator}]+$/gu, '')
      .trim();
  }

  function titleFromTags(rawCaption, isVideo, dateStr) {
    const tags = (String(rawCaption || '').match(/#+[\p{L}\p{N}_]+/gu) || []).map(t => t.replace(/^#+/, '').toLowerCase());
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
      const noHash = rawLine.replace(/#+[\p{L}\p{N}_]*/gu, '').trim();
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

  globalThis.VKTitujt = {parse: smartParse, allCaps: fixAllCaps};
})();
