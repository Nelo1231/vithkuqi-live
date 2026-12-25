/* Lexuesi i dokumenteve. Ngarkohet vetëm kur hapet një dokument; skedarët janë te #modal[data-skedare].
   VKLexues.open          PDF: faqe, zmadhim, kërkim, tekst i zgjedhshëm
   VKLexues.pamjet        numëruesi dhe zmadhimi për dokumentet që janë foto faqesh
   VKLexues.doc / thumb   pdf.js për librat e skanuar dhe për panelin */
(() => {
  'use strict';
  const files = (document.getElementById('modal')?.dataset.skedare || '').split(/\s+/);
  const url = path => new URL(path, document.baseURI).href;
  const file = name => url(files.find(path => path.includes(name)));
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const coarse = matchMedia('(pointer:coarse)').matches;
  // Safari në telefon e refuzon një canvas mbi 16,7 milionë pikë; telefonat marrin më pak që të mos mbarojë kujtesa.
  const MAX_PIXELS = coarse || navigator.deviceMemory <= 4 ? 6e6 : 16e6, MAX_RATIO = 2;
  const STEPS = [.5, .75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
  const next = (zoom, dir) => (dir > 0 ? STEPS.find(z => z > zoom + .01) : [...STEPS].reverse().find(z => z < zoom - .01)) || (dir > 0 ? 4 : .5);

  /* ---------- pdf.js ---------- */
  let library, tries = 0;
  const lib = () => library ||= import(file('pdf/pdf.js') + (tries++ ? '&r=' + tries : '')).then(pdf => {
    pdf.GlobalWorkerOptions.workerSrc = file('pdf/pdf.worker.js');
    return pdf;
  }).catch(error => { library = null; throw error; });
  // Skedarët nga serveri lexohen me copa 256 KB, sipas faqeve që hapen. Adresa llogaritet nga <base>, jo nga /dokumente/…
  async function start(src, report) {
    const pdf = await lib();
    const from = src instanceof Blob ? {data:new Uint8Array(await src.arrayBuffer())} : {url:url(src), rangeChunkSize:1 << 18, disableStream:true, disableAutoFetch:true};
    const job = pdf.getDocument({...from, wasmUrl:new URL('.', file('pdf/pdf.worker.js')).href, useWorkerFetch:false, verbosity:0});
    if (report) job.onProgress = report;
    return job;
  }
  async function doc(src) {
    const job = await start(src);
    try {
      const pdf = await job.promise;
      pdf.destroy = () => job.destroy();
      return pdf;
    } catch (error) { job.destroy().catch(() => {}); throw error; }
  }
  // Kopertina e një PDF-je të re, për panelin.
  async function thumb(src, width = 900) {
    const pdf = await doc(src);
    try {
      const page = await pdf.getPage(1), viewport = page.getViewport({scale:width / page.getViewport({scale:1}).width});
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
      await page.render({canvas, viewport}).promise;
      return {cover:canvas.toDataURL('image/jpeg', .82), pages:pdf.numPages};
    } finally { pdf.destroy().catch(() => {}); }
  }
  // Posteri ose broshura e re, për panelin: çdo faqe si imazh (e vogël dhe e madhe), kopertina dhe teksti burimor.
  async function prepare(file, progress = () => {}) {
    if (!(file instanceof Blob) || !file.size || file.size > 95 * 1048576 || (file.type && file.type !== 'application/pdf') || !/\.pdf$/i.test(file.name || '') || await file.slice(0, 5).text() !== '%PDF-')
      throw Error('Zgjidh një PDF të vlefshëm deri në 95 MB.');
    const pdf = await doc(file), canvas = document.createElement('canvas'), small = document.createElement('canvas');
    const scaled = (max, quality) => {
      const ratio = Math.min(1, max / Math.max(canvas.width, canvas.height));
      small.width = Math.max(1, Math.round(canvas.width * ratio)); small.height = Math.max(1, Math.round(canvas.height * ratio));
      small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
      const webp = small.toDataURL('image/webp', quality);
      return webp.startsWith('data:image/webp') ? webp : small.toDataURL('image/jpeg', quality); // Safari nuk shkruan WebP dhe do të kthente një PNG shumë të rëndë
    };
    try {
      if (!pdf.numPages || pdf.numPages > 16) throw Error('Për posterat dhe broshurat lejohen deri në 16 faqe.');
      const faqet = [], rawText = []; let cover = '';
      for (let n = 1; n <= pdf.numPages; n++) {
        progress(n, pdf.numPages);
        const page = await pdf.getPage(n), full = page.getViewport({scale:1}), viewport = page.getViewport({scale:3600 / Math.max(full.width, full.height)});
        canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
        await page.render({canvas, viewport}).promise;
        faqet.push({s:scaled(1600, .85), l:scaled(3600, .91)});
        if (n === 1) cover = scaled(900, .86);
        try {
          const raw = (await page.getTextContent()).items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').trim();
          if (raw) rawText.push({h:'Faqja ' + n, p:raw.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)});
        } catch {}
        page.cleanup();
      }
      return {cover, pages:pdf.numPages, materialData:{faqet, rawText}};
    } finally { canvas.width = canvas.height = small.width = small.height = 0; pdf.destroy().catch(() => {}); }
  }

  /* ---------- Komandat e përbashkëta ---------- */
  const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  const button = (cmd, label, path) => `<button type="button" class="lexues__b" data-cmd="${cmd}" aria-label="${label}" title="${label}">${icon(path)}</button>`;
  const BAR = `<div class="lexues__bar" role="toolbar" aria-label="Faqet dhe madhësia">
    ${button('prev', 'Faqja e mëparshme', 'M15 5l-7 7 7 7')}
    <label class="lexues__nr"><span>Faqja</span><input type="text" inputmode="numeric" autocomplete="off" value="1" aria-label="Numri i faqes"><b class="notranslate" translate="no"></b></label>
    ${button('next', 'Faqja tjetër', 'M9 5l7 7-7 7')}
    <i class="lexues__ndaj"></i>
    ${button('out', 'Zvogëlo', 'M5 12h14')}
    <span class="lexues__pq notranslate" translate="no">100%</span>
    ${button('in', 'Zmadho', 'M5 12h14M12 5v14')}
    ${button('fit', 'Përshtat me gjerësinë', 'M3 5v14M21 5v14M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3')}
  </div>`;
  function wireBar(bar, api) {
    const get = cmd => bar.querySelector(`[data-cmd="${cmd}"]`), input = bar.querySelector('input'), total = bar.querySelector('b'), percent = bar.querySelector('.lexues__pq');
    let page = 1, count = 1;
    bar.onclick = e => {
      const cmd = e.target.closest('[data-cmd]')?.dataset.cmd;
      if (cmd === 'prev' || cmd === 'next') api.go(page + (cmd === 'next' ? 1 : -1));
      else if (cmd === 'in' || cmd === 'out') api.zoom(next(api.size(), cmd === 'in' ? 1 : -1));
      else if (cmd === 'fit') api.fit();
    };
    const jump = () => { const n = parseInt(input.value, 10); if (n >= 1 && clamp(n, 1, count) !== page) api.go(clamp(n, 1, count)); input.value = page; };
    input.onfocus = () => input.select();
    input.onchange = jump;
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); jump(); input.select(); } };
    // Brenda shiritit shigjetat kalojnë nga një buton te tjetri.
    bar.addEventListener('keydown', e => {
      if (!/^Arrow(?:Left|Right)$/.test(e.key) || e.target === input) return;
      e.preventDefault(); e.stopPropagation();
      const all = [...bar.querySelectorAll('button:not(:disabled),input')], at = all.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1);
      all[(at + all.length) % all.length].focus();
    });
    return {
      page(n, of) {
        page = n; count = of; total.textContent = '/ ' + of; bar.style.setProperty('--shifra', String(of).length);
        if (document.activeElement !== input || +input.value !== n) input.value = n;
        // Butoni i fundit nuk çaktivizohet nën gisht: fokusi do të humbiste jashtë dritares.
        for (const [cmd, off] of [['prev', n <= 1], ['next', n >= of]]) { const b = get(cmd); if (off && b === document.activeElement) get(cmd === 'prev' ? 'next' : 'prev').focus(); b.disabled = off; }
      },
      size(zoom) { percent.textContent = Math.round(zoom * 100) + '%'; get('out').disabled = zoom <= .5; get('in').disabled = zoom >= 4; }
    };
  }

  /* ---------- Teksti për kërkim ---------- */
  // "Vëllazëria" gjendet edhe si "vellazeria": çdo shenjë kthehet te shkronja bazë, por ruhet vendi i saj në faqe.
  const folded = new Map();
  function fold(char) {
    let out = folded.get(char);
    if (out === undefined) folded.set(char, out = char.replace(/[‘’‚‛`´]/g, "'").replace(/[“”„«»]/g, '"').replace(/[‐-―]/g, '-').replace(/[\u00a8\u00ad\u200b-\u200d\ufeff]/g, '')
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s/g, ' '));
    return out;
  }
  const plain = text => [...String(text)].map(fold).join('').replace(/ +/g, ' ').trim();
  function flatten(items) {
    const item = [], offset = [];
    let text = '', cut = false;
    const put = (unit, i, k) => { if (unit === ' ' && (!text || text.endsWith(' '))) return; text += unit; item.push(i); offset.push(k); };
    items.forEach((row, i) => {
      let k = 0;
      for (const char of row.str) {
        // Fjala e ndarë në fund të rreshtit ("Vith-kuq") kërkohet si një fjalë.
        if (cut) { if (/\p{Ll}/u.test(char)) { text = text.slice(0, -1); item.pop(); offset.pop(); } cut = false; }
        for (const unit of fold(char).split('')) put(unit, i, k);
        k += char.length;
      }
      if (row.hasEOL) { if (/\p{L}-$/u.test(text.slice(-3))) cut = true; else put(' ', i, k); }
    });
    return {text, item, offset};
  }
  function matches({text, item, offset}, query) {
    const out = [];
    for (let at = text.indexOf(query); at >= 0; at = text.indexOf(query, at + query.length)) { const end = at + query.length - 1; out.push([item[at], offset[at], item[end], offset[end]]); }
    return out;
  }
  // Rreshtat e një faqeje si paragrafë, për pamjen "Teksti" dhe për përkthimin.
  function paragraphs(items) {
    const out = [];
    let line = '', last = null, size = 10;
    const flush = gap => {
      const text = line.replace(/\s+/g, ' ').trim(); line = '';
      if (!text) return;
      const before = out.at(-1);
      if (before && (!gap || gap < 2 && !/[.!?:;"”»)\]]$/.test(before) && /^\p{Ll}/u.test(text))) out[out.length - 1] = /\p{L}-$/u.test(before) && /^\p{Ll}/u.test(text) ? before.slice(0, -1) + text : before + ' ' + text;
      else out.push(text);
    };
    let gap = 1;
    for (const row of items) {
      const y = row.transform[5];
      if (row.str.trim()) {
        const tall = row.height || size, other = Math.abs(tall - size) > size * .15;
        // Rresht i ri; hapësira më e madhe ose shkronja tjetër (titull, shënim) nis paragraf të ri.
        if (last !== null && Math.abs(y - last) > tall * .6) { flush(gap); gap = other ? 2 : Math.abs(y - last) > tall * 1.9 ? 1 : 0; }
        last = y; size = tall;
      }
      line += row.str + (row.hasEOL ? ' ' : '');
    }
    flush(gap);
    return out;
  }

  /* ---------- Lexuesi i PDF-së ---------- */
  function reason(error) {
    if (error?.status === 404 || error?.missing) return 'Skedari i dokumentit nuk u gjet.';
    if (error?.name === 'InvalidPDFException') return 'Skedari i dokumentit është i dëmtuar dhe nuk lexohet.';
    if (error?.name === 'PasswordException') return 'Dokumenti është i mbyllur me fjalëkalim.';
    return /nuk gjendet/.test(error?.message) ? 'Skedari i dokumentit nuk gjendet në këtë pajisje.' : 'Dokumenti nuk u hap. Kontrollo lidhjen me internetin.';
  }
  const megabytes = bytes => (bytes / 1048576).toLocaleString('sq-AL', {minimumFractionDigits:1, maximumFractionDigits:1});

  // o = {title, src(), cover, page, text, menu(), move(n), direct}; kthen funksionin që e mbyll
  function open(root, o) {
    const dialog = root.closest('[role=dialog]'), intro = root.querySelector('.pdfv__intro'), off = new AbortController(), {signal} = off;
    root.classList.add('lexues');
    root.innerHTML = `<div class="lexues__koka">
        <div class="lexues__tabs seg" role="group" aria-label="Pamja e dokumentit"><button type="button" data-pamja="doc">Dokumenti</button><button type="button" data-pamja="txt">Teksti</button></div>
        ${button('kerko', 'Kërko në dokument', 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L21 21')}
      </div>${BAR}
      <form class="lexues__kerko" role="search" hidden>
        <input type="search" aria-label="Kërko në dokument" placeholder="Kërko në dokument" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
        <span class="lexues__sa"></span>
        ${button('para', 'Gjetja e mëparshme', 'M5 15l7-7 7 7')}${button('pas', 'Gjetja tjetër', 'M5 9l7 7 7-7')}${button('mbyll', 'Mbyll kërkimin', 'M6 6l12 12M18 6L6 18')}
      </form>
      <div class="lexues__rrjedha" tabindex="0" role="region" aria-label="Faqet e dokumentit">
        <div class="lexues__gjendja"></div>
        <div class="lexues__flete notranslate" translate="no"></div>
        <div class="lexues__tekst pdfv__text" hidden></div>
      </div>
      <p class="lexues__zeri" role="status"></p>`;
    const get = name => root.querySelector('.lexues__' + name), view = get('rrjedha'), sheet = get('flete'), prose = get('tekst'), note = get('gjendja'), voice = get('zeri');
    const form = get('kerko'), field = form.querySelector('input'), counter = get('sa'), finder = root.querySelector('[data-cmd=kerko]');
    if (intro) view.prepend(intro);

    let closed = false, turn = 0, wish = 1, job = null, pdf = null, pages = [], mode = 'doc', current = 0, pinned = 0;
    let zoom = 1, base = 800, widest = 1, wide = false, quiet = 0, frame = 0, timer = 0, busy = null, wanted = [];
    const contents = new Map(), indexes = new Map();
    const bar = wireBar(get('bar'), {go:n => go(n), zoom:z => resize(z), size:() => zoom, fit:() => { resize(widest); wide = true; }});

    /* Gjendja: ngarkim, gati, gabim */
    function progress({loaded, total}) {
      const line = note.querySelector('progress'); if (!line) return;
      if (total) { line.max = total; line.value = Math.min(loaded, total); }
      note.querySelector('small').textContent = total ? `${megabytes(Math.min(loaded, total))} nga ${megabytes(total)} MB` : `${megabytes(loaded)} MB`;
    }
    function failed(error) {
      root.dataset.gjendja = 'gabim';
      note.innerHTML = '<div class="lexues__gabim" role="alert"><p></p><button type="button" class="btn btn--primary btn--sm"><span>Provo sërish</span></button></div>';
      note.querySelector('p').textContent = reason(error);
      note.querySelector('button').onclick = () => { load(wish); view.focus({preventScroll:true}); };
      if (o.cover) { const img = new Image(); img.src = o.cover; img.alt = ''; note.firstChild.append(img); }
    }
    async function load(n) {
      const mine = ++turn, stale = () => closed || mine !== turn;
      wish = n; reset();
      root.dataset.gjendja = 'ngarkim';
      note.innerHTML = '<div class="pdfv__load" role="status"><span></span><div>Duke hapur dokumentin…<progress aria-hidden="true"></progress><small></small></div></div>';
      try {
        const src = await o.src(); if (stale()) return;
        const opened = await start(src, info => { if (!stale()) progress(info); });
        if (stale()) { opened.destroy().catch(() => {}); return; }
        job = opened;
        const made = await opened.promise; if (stale()) return;
        const first = (await made.getPage(1)).getViewport({scale:1}); if (stale()) return;
        pdf = made;
        build(pdf.numPages, first);
        note.replaceChildren(); root.dataset.gjendja = 'gati';
        measure(); size();
        if (n > 1) go(n); else { move(1); schedule(); }
        if (mode === 'txt') show('txt'); else if (!form.hidden) seek(field.value);
      } catch (error) { if (!stale()) failed(error); }
    }
    function reset() {
      ++search.turn; pages.forEach(drop); pages = []; wanted = []; busy = null; sheet.replaceChildren(); prose.replaceChildren(); prose.dataset.gati = '';
      contents.clear(); indexes.clear(); search.found.clear(); search.hit = null; search.query = ''; current = pinned = 0;
      job?.destroy().catch(() => {}); job = pdf = null;
    }

    /* Faqet: të gjitha kanë vendin e vet, por vizatohen vetëm ato që duken */
    function build(count, first) {
      const all = document.createDocumentFragment();
      pages = Array.from({length:count}, (_, i) => {
        const el = document.createElement('div');
        el.className = 'lexues__faqe'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Faqja ' + (i + 1)); el.dataset.faqja = i + 1;
        all.append(el);
        const page = {n:i + 1, el, ratio:0, canvas:null, px:0, task:null, layer:null, text:null};
        shape(page, first);
        return page;
      });
      sheet.replaceChildren(all);
    }
    // Përmasat e një faqeje mësohen kur ajo hapet; faqet sipër saj nuk duhet ta lëvizin lexuesin.
    function shape(page, {width, height}) {
      const ratio = width / height; if (Math.abs(ratio - page.ratio) < .001 && page.width === width) return;
      const above = page.el.isConnected && page.el.offsetTop + page.el.offsetHeight <= view.scrollTop + 1, before = above ? page.el.offsetHeight : 0;
      page.ratio = ratio; page.width = width;
      page.el.style.setProperty('--r', ratio.toFixed(5)); page.el.style.setProperty('--pw', width);
      if (above) view.scrollTop += page.el.offsetHeight - before;
    }
    const at = y => { let low = 0, high = pages.length - 1; while (low < high) { const mid = (low + high + 1) >> 1; if (pages[mid].el.offsetTop <= y) low = mid; else high = mid - 1; } return low; };
    function measure() {
      const edge = view.clientWidth < 720 ? 8 : 24, room = Math.max(160, view.clientWidth - 2 * edge);
      sheet.style.setProperty('--ane', edge + 'px');
      base = Math.min(room, 1000); widest = clamp(room / base, .5, 4);
    }
    function size() { sheet.style.setProperty('--gj', (base * zoom).toFixed(2)); bar.size(zoom); }
    // E njëjta pikë e faqes mbetet nën gisht ose në krye të pamjes kur ndryshon madhësia.
    function hold(change, x, y) {
      const box = view.getBoundingClientRect();
      x ??= box.left + view.clientWidth / 2; y ??= box.top + Math.min(box.height * .3, 240);
      const el = pages[at(view.scrollTop + y - box.top)].el, a = el.getBoundingClientRect(), fx = (x - a.left) / a.width, fy = (y - a.top) / a.height;
      change();
      const b = el.getBoundingClientRect();
      view.scrollLeft += b.left + fx * b.width - x;
      view.scrollTop += fy < 0 ? b.top - a.top : b.top + fy * b.height - y;
    }
    function resize(value, x, y) {
      if (!pages.length) return;
      const now = clamp(value, .5, 4); wide = false;
      if (Math.abs(now - zoom) < .001) return;
      hold(() => { zoom = now; size(); }, x, y);
      quiet = performance.now() + 180; schedule();
    }
    function go(n) {
      const page = pages[clamp(n, 1, pages.length) - 1]; if (!page) return;
      if (mode !== 'doc') show('doc');
      view.scrollTop = page.el.offsetTop - 8;
      pinned = page.n; move(page.n); schedule();
    }
    let said = 0, told = 0;
    function move(n) {
      if (n === current) return;
      const first = !current; current = n; bar.page(n, pages.length);
      clearTimeout(told); told = setTimeout(() => { if (!closed) o.move?.(current); }, 350);
      // Lexuesi i ekranit e dëgjon faqen vetëm pasi lëvizja mbaron.
      clearTimeout(said); if (!first) said = setTimeout(() => { voice.textContent = `Faqja ${current} nga ${pages.length}`; }, 900);
    }

    const schedule = () => { frame ||= requestAnimationFrame(plan); };
    function plan() {
      frame = 0; if (closed || !pages.length || mode !== 'doc') return;
      const top = view.scrollTop, height = view.clientHeight, first = at(top), last = at(top + height), end = top > 0 && top + height >= view.scrollHeight - 2;
      // Faqja e zgjedhur mban numrin vetëm sa duket: lexuesi i ekranit dhe kërkimi i shfletuesit lëvizin pa rrotë e pa prekje.
      if (pinned && (pinned <= first || pinned > last + 1)) pinned = 0;
      if (!pinned) move(end ? pages.length : at(top + Math.min(height * .3, 240)) + 1);
      wanted = pages.slice(first, last + 1).sort((a, b) => Math.abs(a.n - current) - Math.abs(b.n - current));
      for (const near of [pages[last + 1], pages[first - 1]]) if (near) wanted.push(near);
      for (const page of pages) if ((page.canvas || page.layer || page.task) && !wanted.includes(page)) drop(page);
      timer ||= setTimeout(pump, 60);
    }
    const pixels = page => { const width = base * zoom * Math.min(devicePixelRatio || 1, MAX_RATIO); return Math.round(Math.min(width, Math.sqrt(MAX_PIXELS * page.ratio))); };
    const stale = page => !page.failed && (!page.canvas || pixels(page) > page.px * 1.08 || pixels(page) < page.px * .45);
    function pump() {
      timer = 0; if (closed || mode !== 'doc') return;
      const rest = quiet - performance.now();
      if (rest > 0) { timer = setTimeout(pump, rest); return; }
      if (busy) return;
      const page = wanted.find(stale); if (!page) return;
      const mine = busy = paint(page).finally(() => { if (busy === mine) { busy = null; if (!closed) timer ||= setTimeout(pump, 0); } });
    }
    const free = canvas => { if (canvas) { canvas.width = canvas.height = 0; canvas.remove(); } };
    function drop(page) {
      page.task?.cancel(); page.task = null; page.failed = false;
      free(page.canvas); page.canvas = null; page.px = 0;
      page.text?.remove(); page.text = page.layer = null;
      page.el.classList.remove('gati', 'gabim'); page.el.replaceChildren();
      page.proxy?.cleanup();
    }
    async function paint(page) {
      const mine = turn, needed = () => !closed && mine === turn && wanted.includes(page);
      let canvas = null;
      try {
        const proxy = page.proxy ||= await pdf.getPage(page.n); if (!needed()) return;
        const one = proxy.getViewport({scale:1}); shape(page, one);
        const viewport = proxy.getViewport({scale:pixels(page) / one.width});
        canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width)); canvas.height = Math.max(1, Math.round(viewport.height));
        page.task = proxy.render({canvas, viewport});
        await page.task.promise; page.task = null;
        if (!needed()) return;
        free(page.canvas); page.canvas = canvas; page.px = canvas.width; canvas = null;
        page.el.prepend(page.canvas); page.el.classList.add('gati');
        if (page.layer) describe(page); else await letters(page, one, needed);
      } catch (error) {
        page.task = null;
        if (!needed() || error?.name === 'RenderingCancelledException') return;
        // Një copë e humbur nga rrjeti nuk rikërkohet brenda të njëjtit dokument, ndaj ai rihapet te kjo faqe.
        page.failed = true; page.el.classList.add('gabim');
        page.el.innerHTML = '<div><p>Faqja nuk u lexua.</p><button type="button" class="btn btn--ghost btn--sm"><span>Provo sërish</span></button></div>';
        page.el.querySelector('button').onclick = () => load(page.n);
      } finally { free(canvas); if (!page.task) page.proxy?.cleanup(); }
    }
    const words = async n => { let saved = contents.get(n); if (!saved) contents.set(n, saved = pdf.getPage(n).then(page => page.getTextContent())); return saved; };
    async function letters(page, one, needed) {
      const {canvas} = page, kept = () => needed() && page.canvas === canvas;
      const content = await words(page.n), {TextLayer} = await lib(); if (!kept()) return;
      const box = document.createElement('div'); box.className = 'lexues__shkronja';
      const layer = new TextLayer({textContentSource:content, container:box, viewport:page.proxy.getViewport({scale:base * zoom / one.width})});
      // Shtresa mbushet jashtë faqes: brenda saj çdo fjalë do të rillogariste stilin e gjithë dokumentit (sekonda për faqe).
      await layer.render(); if (!kept()) return;
      const end = document.createElement('div'); end.className = 'lexues__fund'; box.append(end);
      page.el.append(box); page.text = box; page.layer = layer;
      describe(page); mark(page);
    }
    // Faqja pa tekst (skanim) merr emër për lexuesin e ekranit; te të tjerat lexohet vetë teksti.
    function describe({n, canvas, layer}) {
      if (layer.textContentItemsStr.some(text => text.trim())) canvas.setAttribute('aria-hidden', 'true');
      else { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Faqja ${n}, e skanuar`); }
    }

    /* Kërkimi */
    const search = {turn:0, query:'', found:new Map(), hit:null, aim:false, done:true, empty:false, broken:false};
    const index = async n => { let saved = indexes.get(n); if (!saved) indexes.set(n, saved = words(n).then(content => flatten(content.items))); return saved; };
    const total = () => [...search.found.values()].reduce((sum, list) => sum + list.length, 0);
    function place() {
      if (!search.hit) return 0;
      let sum = search.hit.k + 1;
      for (const [n, list] of search.found) if (n < search.hit.n) sum += list.length;
      return sum;
    }
    function count(say) {
      const sum = total();
      const text = !search.query ? '' : !search.done ? (sum ? sum + ' deri tani…' : 'Po kërkoj…') : sum ? `${place()} nga ${sum}` : search.broken ? 'Kërkimi u ndërpre' : search.empty ? 'Dokumenti i skanuar nuk ka tekst' : 'Asnjë gjetje';
      counter.textContent = text;
      for (const cmd of ['para', 'pas']) form.querySelector(`[data-cmd=${cmd}]`).disabled = !sum;
      if (say && search.done && text) { clearTimeout(said); voice.textContent = sum ? `Gjetja ${text}, faqja ${search.hit.n}` : text; }
    }
    async function seek(text) {
      const query = plain(text); if (query === search.query) return;
      const mine = ++search.turn;
      Object.assign(search, {query:query.length > 1 ? query : '', hit:null, aim:false, done:false, empty:true, broken:false}); search.found.clear();
      for (const page of pages) if (page.layer) mark(page);
      if (!search.query) { search.done = true; count(); return; }
      count();
      const origin = current || 1;
      try {
        for (let i = 0; i < pages.length; i++) {
          const n = (origin - 1 + i) % pages.length + 1, page = await index(n); if (closed || mine !== search.turn) return;
          if (page.text.trim()) search.empty = false;
          const list = matches(page, search.query);
          if (list.length) { search.found.set(n, list); if (!search.hit) pick(n, 0); else if (pages[n - 1].layer) mark(pages[n - 1]); }
          count();
        }
      } catch { if (closed || mine !== search.turn) return; search.broken = true; contents.clear(); indexes.clear(); }
      search.done = true; count(true);
    }
    function pick(n, k) {
      const old = search.hit; search.hit = {n, k}; search.aim = true;
      if (old && old.n !== n && pages[old.n - 1].layer) mark(pages[old.n - 1]);
      if (pages[n - 1].layer) mark(pages[n - 1]); else go(n);
      count(true);
    }
    function step(dir) {
      if (!search.hit) return;
      const order = [...search.found.keys()].sort((a, b) => a - b), at = order.indexOf(search.hit.n), k = search.hit.k + dir;
      if (k >= 0 && k < search.found.get(search.hit.n).length) return pick(search.hit.n, k);
      const n = order[(at + dir + order.length) % order.length];
      pick(n, dir > 0 ? 0 : search.found.get(n).length - 1);
    }
    // Gjetjet vizatohen mbi faqe me përqindje, ndaj e ndjekin vetë zmadhimin.
    function mark(page) {
      page.el.querySelector('.lexues__gjetje')?.remove();
      const list = search.found.get(page.n); if (!list || !page.layer) return;
      const layer = document.createElement('div'), sheet = page.el.getBoundingClientRect(), range = document.createRange(), {textDivs} = page.layer;
      layer.className = 'lexues__gjetje'; layer.setAttribute('aria-hidden', 'true');
      let target = null;
      list.forEach(([i0, k0, i1, k1], k) => {
        const on = search.hit?.n === page.n && search.hit.k === k;
        for (let i = i0; i <= i1; i++) {
          const node = textDivs[i]?.firstChild; if (!node || !node.length) continue;
          range.setStart(node, i === i0 ? k0 : 0); range.setEnd(node, i === i1 ? Math.min(node.length, k1 + (node.data.codePointAt(k1) > 65535 ? 2 : 1)) : node.length);
          const box = range.getBoundingClientRect(); if (!box.width) continue;
          const spot = document.createElement('i');
          spot.style.cssText = `left:${(box.left - sheet.left) / sheet.width * 100}%;top:${(box.top - sheet.top) / sheet.height * 100}%;width:${box.width / sheet.width * 100}%;height:${box.height / sheet.height * 100}%`;
          if (on) { spot.className = 'on'; target ||= box; }
          layer.append(spot);
        }
      });
      page.el.append(layer);
      if (!target || !search.aim) return;
      search.aim = false;
      const box = view.getBoundingClientRect();
      pinned = 0;
      view.scrollTop += target.top + target.height / 2 - box.top - view.clientHeight * .4;
      if (target.left < box.left + 8 || target.right > box.left + view.clientWidth - 8) view.scrollLeft += target.left + target.width / 2 - box.left - view.clientWidth / 2;
      schedule();
    }
    let typing = 0;
    function finding(on) {
      if (on && root.dataset.gjendja !== 'gati') return;
      form.hidden = !on; finder.setAttribute('aria-expanded', String(on)); clearTimeout(typing);
      if (on) { if (mode !== 'doc') show('doc'); field.focus(); field.select(); if (field.value) seek(field.value); }
      else { seek(''); finder.focus(); }
    }
    field.oninput = () => { clearTimeout(typing); typing = setTimeout(() => seek(field.value), 250); };
    form.onsubmit = e => { e.preventDefault(); clearTimeout(typing); if (plain(field.value) !== search.query) seek(field.value); else step(1); };
    field.onkeydown = e => { if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); step(-1); } };

    /* Pamja si tekst, që përkthehet kur gjuha e zgjedhur nuk është shqipja */
    async function show(name) {
      mode = name; root.dataset.pamja = name;
      for (const tab of root.querySelectorAll('[data-pamja]')) { const on = tab.dataset.pamja === name; tab.classList.toggle('on', on); tab.setAttribute('aria-pressed', String(on)); }
      sheet.hidden = name === 'txt'; prose.hidden = name !== 'txt';
      if (name === 'doc') { if (pages.length) { measure(); if (wide) zoom = widest; size(); } if (current > 1) { view.scrollTop = pages[current - 1].el.offsetTop - 8; pinned = current; } schedule(); return; }
      if (!form.hidden) { form.hidden = true; finder.setAttribute('aria-expanded', 'false'); seek(''); }
      if (!pdf || prose.dataset.gati) return;
      prose.dataset.gati = '1';
      const mine = turn, wait = document.createElement('div'); wait.className = 'pdfv__load'; wait.innerHTML = '<span></span>Duke nxjerrë tekstin…';
      if (o.text) prose.insertAdjacentHTML('beforeend', '<p class="fine">Dokumenti origjinal është në shqip. Teksti më poshtë përkthehet automatikisht.</p>');
      prose.append(wait);
      let any = false;
      try {
        for (let n = 1; n <= pages.length; n++) {
          const lines = paragraphs((await words(n)).items); if (closed || mine !== turn) return;
          if (!lines.length) continue;
          const section = document.createElement('section'), label = document.createElement('small');
          label.className = 'notranslate'; label.translate = false; label.textContent = 'Faqja ' + n; section.append(label);
          for (const line of lines) { const p = document.createElement('p'); p.textContent = line; section.append(p); }
          wait.before(section); any = true;
        }
      } catch { if (closed || mine !== turn) return; prose.dataset.gati = ''; wait.className = 'empty'; wait.textContent = 'Teksti nuk u nxor dot.'; return; }
      if (any) wait.remove(); else { wait.className = 'empty'; wait.textContent = 'Ky dokument nuk ka tekst të lexueshëm (është vetëm imazh).'; }
    }

    /* Prekja, rrota, tastiera */
    const on = (target, type, run, more) => target.addEventListener(type, run, {signal, ...more});
    on(view, 'scroll', schedule, {passive:true});
    for (const type of ['wheel', 'touchmove', 'pointerdown']) on(view, type, () => { pinned = 0; }, {passive:true});
    on(view, 'wheel', e => {
      if (!e.ctrlKey || mode !== 'doc') return;
      e.preventDefault(); resize(zoom * Math.exp(-clamp(e.deltaY, -30, 30) / 120), e.clientX, e.clientY);
    }, {passive:false});
    let pinch = null;
    const span = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
    on(view, 'touchstart', e => {
      if (e.touches.length !== 2 || mode !== 'doc' || !pages.length) return;
      e.preventDefault(); if (pinch) return;
      const [a, b] = e.touches, stop = new AbortController();
      pinch = {span:span(e.touches), zoom, stop, frame:0, x:(a.clientX + b.clientX) / 2, y:(a.clientY + b.clientY) / 2};
      view.addEventListener('touchmove', e => {
        if (!pinch || e.touches.length !== 2) return;
        e.preventDefault(); const [a, b] = e.touches, x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2, value = pinch.zoom * span(e.touches) / pinch.span;
        cancelAnimationFrame(pinch.frame);
        pinch.frame = requestAnimationFrame(() => { if (!pinch) return; view.scrollLeft -= x - pinch.x; view.scrollTop -= y - pinch.y; pinch.x = x; pinch.y = y; resize(value, x, y); });
      }, {passive:false, signal:stop.signal});
    }, {passive:false});
    for (const type of ['touchend', 'touchcancel']) on(view, type, e => { if (pinch && e.touches.length < 2) { pinch.stop.abort(); pinch = null; schedule(); } }, {passive:true});
    // Zgjedhja e tekstit nuk kërcen kur miu kalon mes rreshtave.
    on(sheet, 'pointerdown', e => { const box = e.target.closest('.lexues__shkronja'); if (!box) return; box.classList.add('zgjedh'); addEventListener('pointerup', () => box.classList.remove('zgjedh'), {once:true, signal}); });
    // Faqja si pamje nuk ruhet me klik të djathtë, por teksti i zgjedhur kopjohet.
    on(sheet, 'contextmenu', e => { if (!o.menu?.() && !e.target.closest('.lexues__shkronja span')) e.preventDefault(); });
    on(root, 'click', e => {
      const tab = e.target.closest('button[data-pamja]'), cmd = e.target.closest('[data-cmd]')?.dataset.cmd;
      if (tab) show(tab.dataset.pamja);
      else if (cmd === 'kerko') finding(form.hidden);
      else if (cmd === 'mbyll') finding(false);
      else if (cmd === 'para' || cmd === 'pas') step(cmd === 'pas' ? 1 : -1);
    });
    on(dialog, 'keydown', e => {
      if (e.key === 'Tab') {
        const all = [...dialog.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(x => !x.disabled && x.getClientRects().length), edge = e.shiftKey ? all[0] : all.at(-1);
        if (all.length && (e.target === edge || !dialog.contains(document.activeElement))) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'f' && document.activeElement !== field && root.dataset.gjendja === 'gati') { e.preventDefault(); finding(true); return; }
      if (e.key === 'Escape' && form.contains(e.target)) { e.stopPropagation(); finding(false); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea') || mode !== 'doc' || !pages.length) return;
      const tall = pages[current - 1].el.offsetHeight > view.clientHeight, free = view.scrollWidth <= view.clientWidth + 1;
      // PageDown kalon te faqja tjetër kur faqja duket e gjitha; përndryshe zbret një ekran që të mos kapërcehet teksti.
      const act = {ArrowRight:free && (() => go(current + 1)), ArrowLeft:free && (() => go(current - 1)), Home:() => go(1), End:() => go(pages.length),
        PageDown:() => tall ? view.scrollBy(0, view.clientHeight * .9) : go(current + 1), PageUp:() => tall ? view.scrollBy(0, view.clientHeight * -.9) : go(current - 1),
        '+':() => resize(next(zoom, 1)), '=':() => resize(next(zoom, 1)), '-':() => resize(next(zoom, -1)), '0':() => resize(1)}[e.key];
      pinned = 0; if (!act) return;
      e.preventDefault(); act();
    });
    const watch = new ResizeObserver(() => { if (pages.length && mode === 'doc' && view.clientWidth) { hold(() => { measure(); if (wide) zoom = widest; size(); }); schedule(); } });
    watch.observe(view);

    dialog.setAttribute('aria-label', o.title);
    mode = o.text ? 'txt' : 'doc'; show(mode);
    count();
    // Kur hapet drejt nga adresa, korniza e fokusit shfaqet vetëm pasi përdoret tastiera.
    if (o.direct) { view.dataset.nis = ''; on(dialog, 'keydown', () => { delete view.dataset.nis; }, {once:true}); }
    view.focus({preventScroll:true});
    load(o.page || 1);
    return () => {
      if (closed) return;
      closed = true; ++turn; ++search.turn;
      off.abort(); watch.disconnect(); pinch?.stop.abort(); cancelAnimationFrame(frame);
      for (const id of [timer, said, told, typing]) clearTimeout(id);
      reset(); dialog.removeAttribute('aria-label');
    };
  }

  /* ---------- Dokumentet si foto faqesh ---------- */
  // box = #pdfPages me .pdfv__page; lëviz .modal__sheet. page.big() ngarkon foton e madhe.
  function pamjet(box, o) {
    const root = box.parentElement, view = box.closest('.modal__sheet'), pages = [...box.querySelectorAll('.pdfv__page')], off = new AbortController();
    root.querySelector('.lexues__bar')?.remove(); box.insertAdjacentHTML('afterend', BAR);
    const node = box.nextElementSibling; node.classList.add('lexues__bar--pamje');
    let zoom = 1, current = 1, pinned = 0, frame = 0;
    const base = () => Math.min(box.clientWidth, 1000), top = page => page.getBoundingClientRect().top - view.getBoundingClientRect().top;
    const bar = wireBar(node, {go, zoom:resize, size:() => zoom, fit:() => resize(box.clientWidth / base())});
    function move(n) { if (n !== current) { current = n; o.move?.(n); } bar.page(n, pages.length); }
    function go(n) { const page = pages[clamp(n, 1, pages.length) - 1]; view.scrollTop += top(page) - 60; pinned = pages.indexOf(page) + 1; move(pinned); }
    function resize(value) {
      const now = clamp(value, .5, 4), page = pages[current - 1], before = page.getBoundingClientRect(), middle = box.scrollLeft + box.clientWidth / 2, ratio = now / zoom;
      zoom = now; bar.size(zoom);
      for (const p of pages) { p.dataset.z = '1'; p.style.cssText = `width:${base() * zoom}px;max-width:none;transition:none;justify-self:${base() * zoom > box.clientWidth ? 'start' : 'center'};cursor:${zoom > 1 ? 'zoom-out' : 'zoom-in'}`; if (zoom > 1) p.big?.(); }
      box.scrollLeft = middle * ratio - box.clientWidth / 2;
      const line = view.clientHeight * .4, inside = before.top - view.getBoundingClientRect().top;
      if (inside < line) view.scrollTop += (line - inside) * (ratio - 1);
    }
    const plan = () => { frame = 0; if (box.hidden || pinned) return; const line = view.clientHeight * .4; let n = 1; pages.forEach((page, i) => { if (top(page) <= line) n = i + 1; }); move(n); };
    view.addEventListener('scroll', () => { frame ||= requestAnimationFrame(plan); }, {passive:true, signal:off.signal});
    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) view.addEventListener(type, e => { if (!node.contains(e.target)) pinned = 0; }, {passive:true, signal:off.signal});
    view.addEventListener('keydown', e => {
      if (box.hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea')) return;
      const act = {ArrowRight:zoom <= 1 && (() => go(current + 1)), ArrowLeft:zoom <= 1 && (() => go(current - 1)), '+':() => resize(next(zoom, 1)), '=':() => resize(next(zoom, 1)), '-':() => resize(next(zoom, -1)), '0':() => resize(1)}[e.key];
      if (act) { e.preventDefault(); act(); }
    }, {signal:off.signal});
    const watch = new ResizeObserver(() => { if (box.clientWidth) resize(zoom); });
    watch.observe(root);
    for (const page of pages) page.zoom = () => { current = pages.indexOf(page) + 1; resize(zoom > 1 ? 1 : 2.6); move(current); };
    bar.size(1); bar.page(1, pages.length);
    if (o.page > 1) { const img = pages[Math.min(o.page, pages.length) - 1].querySelector('img'); go(o.page); if (!img.complete) for (const x of pages) x.querySelector('img').addEventListener('load', () => { if (pinned) go(pinned); }, {once:true, signal:off.signal}); }
    return () => { off.abort(); watch.disconnect(); cancelAnimationFrame(frame); node.remove(); };
  }

  window.VKLexues = {open, pamjet, doc, thumb, prepare, plain};
})();
