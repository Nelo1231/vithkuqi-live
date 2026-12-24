/* Fotot në ekran të plotë (PhotoSwipe): rrëshqitje, zmadhim me dy gishta, me prekje të dyfishtë ose me rrotë.
   Biblioteka vjen vetëm kur dikush i afrohet një fotoje; skedarët janë te #cinema[data-skedare].
   Fotot shfaqen pa logo. Shkarkimi (kliku i djathtë, shtypja e gjatë) mbetet te shenja.js. */
(() => {
  'use strict';
  const files = (document.getElementById('cinema')?.dataset.skedare || '').split(/\s+/).filter(Boolean);
  const PHOTOS = '[data-galeri]', WARM = PHOTOS + ',#cinemaView .cinema__img,#cinemaZoomBtn';
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), thrifty = () => navigator.connection?.saveData === true;
  let task, now = null, turn = 0;
  const add = src => new Promise((done, fail) => {
    const style = /\.css(?:\?|$)/.test(src), el = document.createElement(style ? 'link' : 'script');
    if (style) { el.rel = 'stylesheet'; el.href = src; } else el.src = src;
    el.onload = done; el.onerror = () => { el.remove(); fail(Error(src)); };
    document.head.append(el);
  });
  const load = () => task ||= Promise.all(files.map(add)).catch(error => { task = null; throw error; });

  const thumbOf = row => typeof row?.thumb === 'function' ? row.thumb() : row?.thumb;
  // Ku bie fotoja brenda miniaturës, sipas object-fit dhe object-position. Prej andej niset dhe atje kthehet.
  function place(img, w, h) {
    const box = img?.isConnected && img.getBoundingClientRect();
    if (!box?.width || !box.height || box.bottom <= 0 || box.right <= 0 || box.top >= innerHeight || box.left >= innerWidth) return;
    const css = getComputedStyle(img), cover = css.objectFit === 'cover';
    if (!cover && css.objectFit !== 'contain') return {x:box.left, y:box.top, w:box.width};
    const k = Math[cover ? 'max' : 'min'](box.width / w, box.height / h);
    const [px, py = px] = css.objectPosition.split(' ').map(v => v.endsWith('%') ? parseFloat(v) / 100 : .5);
    const x = (box.width - w * k) * px, y = (box.height - h * k) * py;
    return {x:box.left + x, y:box.top + y, w:w * k, ...(cover ? {innerRect:{w:box.width, h:box.height, x, y}} : {})};
  }
  function slide(row) {
    const thumb = thumbOf(row), same = thumb?.getAttribute('src') === row.src, ready = thumb?.complete && thumb.naturalWidth;
    const size = VKFoto.size(row.src) || (same && ready && !thumb.srcset ? [thumb.naturalWidth, thumb.naturalHeight] : null);
    const [w, h] = size || [1080, 1350];
    return {src:row.src, srcset:row.srcset ?? VKFoto.set(row.src), alt:row.alt || row.caption || '', w, h, guess:!size,
      msrc:ready && (same || typeof row.thumb !== 'function') ? thumb.currentSrc || thumb.src : ''};
  }
  // Fotot e reja nuk janë te tabela e përmasave: masa e vërtetë merret sapo vijnë.
  function measure(content) {
    const {naturalWidth:w, naturalHeight:h} = content.element || {}, s = content.slide;
    if (!w || !content.data.guess) return;
    Object.assign(content.data, {w, h, guess:false}); content.width = w; content.height = h;
    if (s) { s.width = w; s.height = h; s.resize(); }
  }
  const soften = ({content}) => {
    const el = content.placeholder?.element, view = el?.tagName === 'DIV' && VKFoto.blur(content.data.src);
    if (view) el.style.background = `url(${view}) 0 0/100% 100%`; else if (content.data.guess && el) el.style.background = 'none';
  };
  function caption(el, row) {
    const parts = [];
    if (row.caption) { const p = document.createElement('p'); p.textContent = row.caption; parts.push(p); }
    if (row.credit || /^https:\/\//.test(row.link || '')) {
      const small = document.createElement('small'); small.textContent = row.credit || '';
      if (/^https:\/\//.test(row.link || '')) {
        const a = document.createElement('a'); a.href = row.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Burimi ↗';
        small.append(row.credit ? ' · ' : '', a);
      }
      parts.push(small);
    }
    el.replaceChildren(...parts); el.hidden = !parts.length;
  }

  /* rows: [{src, caption, credit, link, alt, srcset, thumb}], thumb = <img> ose funksion që e jep.
     zoom: true ose {x, y}, që fotoja të hapet tashmë e zmadhuar. */
  async function open(rows, index = 0, {trigger, zoom, onChange, onClose} = {}) {
    if (now || !rows?.[index]?.src) return null;
    const mine = ++turn, host = trigger?.closest('#modal,#cinema');
    trigger?.setAttribute('aria-busy', 'true');
    let data;
    try {
      await load(); data = rows.map(slide);
      const first = data[index], im = new Image();
      if (first.guess) { im.src = first.src; await im.decode().then(() => Object.assign(first, {w:im.naturalWidth, h:im.naturalHeight, guess:false, msrc:im.src}), () => {}); }
    } catch { window.VK?.toast('Galeria nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.'); return null; } finally { trigger?.removeAttribute('aria-busy'); }
    // Ndërkohë vizitori mund të jetë kthyer mbrapa ose ta ketë mbyllur dritaren.
    if (mine !== turn || now || trigger && !trigger.isConnected || host && !host.classList.contains('open')) return null;

    const save = thrifty(), pswp = new VKPhotoSwipe.PhotoSwipe({
      dataSource:data, index, mainClass:'vk-galeri vk-hapur', appendToEl:document.fullscreenElement || trigger?.closest('dialog[open]') || document.body,
      bgOpacity:1, loop:rows.length > 2, preload:save ? [0, 0] : [1, 1], preloaderDelay:500, trapFocus:false, returnFocus:false,
      wheelToZoom:true, imageClickAction:'zoom', bgClickAction:'close', tapAction:'toggle-controls', doubleTapAction:'zoom',
      secondaryZoomLevel:z => Math.max(z.fit * 2, Math.min(1, z.fit * 3)), maxZoomLevel:z => Math.max(1, z.fit * 5),
      showAnimationDuration:zoom ? 200 : 320, hideAnimationDuration:260, zoomAnimationDuration:300, easing:'cubic-bezier(.22,.7,.2,1)',
      paddingFn:view => view.y < 560 ? {top:0, bottom:0, left:0, right:0} : {top:56, bottom:72, left:0, right:0},
      closeTitle:'Mbyll', zoomTitle:'Zmadho', arrowPrevTitle:'Fotoja e mëparshme', arrowNextTitle:'Fotoja tjetër', errorMsg:'Fotoja nuk u ngarkua.'
    });
    let left = false;
    const close = pswp.close.bind(pswp), leave = () => {
      if (left) return;
      left = true; if (now === pswp) now = null;
      pswp.element.classList.remove('vk-hapur'); pswp.element.inert = true;
      trigger?.focus({preventScroll:true}); onClose?.(pswp.currIndex);
    };
    // Shtresa e kthimit mbyllet menjëherë, edhe kur lëvizja e hapjes ose e mbylljes vazhdon.
    pswp.close = () => { leave(); if (!pswp.opener.isOpening) close(); };
    if (!calm.matches) for (const [name, step] of [['prev', -1], ['next', 1]]) pswp[name] = () => pswp.mainScroll.moveIndexBy(step, true);
    pswp.addFilter('thumbBounds', (was, item, at) => place(thumbOf(rows[at]), item.w, item.h));
    pswp.on('contentLoadImage', e => {
      const {content} = e;
      if (save && content.index !== pswp.currIndex) return e.preventDefault();
      if (content.data.guess) content.element.addEventListener('load', () => measure(content), {once:true});
    });
    pswp.on('contentLoad', soften); pswp.on('contentAppend', soften);
    pswp.on('uiRegister', () => pswp.ui.registerElement({name:'caption', order:9, appendTo:'root', onInit:el => {
      el.setAttribute('aria-live', 'polite'); pswp.on('change', () => caption(el, rows[pswp.currIndex]));
    }}));
    pswp.on('change', () => {
      const {content} = pswp.currSlide || {};
      if (save && content?.state === 'idle') content.loadImage(false);
      if (pswp.opener.isOpen) { onChange?.(pswp.currIndex); if (document.activeElement?.disabled) pswp.element.focus(); }
    });
    for (const name of ['tapAction', 'imageClickAction', 'bgClickAction']) pswp.on(name, e => { if (document.querySelector('.vk-dl')) e.preventDefault(); });
    // Shigjetat dhe Esc i takojnë galerisë, jo dritares poshtë saj.
    pswp.on('keydown', e => e.originalEvent.stopPropagation());
    pswp.on('openingAnimationEnd', () => {
      if (left) return close();
      if (zoom) requestAnimationFrame(() => { const s = pswp.currSlide; if (!left && s) s.zoomTo(s.zoomLevels.secondary, zoom.x ? zoom : undefined, pswp.options.zoomAnimationDuration); });
    });
    now = pswp; pswp.init();
    const el = pswp.element;
    el.dataset.lenisPrevent = ''; el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Galeria e fotove');
    pswp.scrollWrap.setAttribute('aria-roledescription', 'galeri'); pswp.scrollWrap.setAttribute('aria-label', 'Fotot');
    for (const {el:holder} of pswp.mainScroll.itemHolders) holder.setAttribute('aria-roledescription', 'foto');
    el.focus({preventScroll:true});
    return pswp;
  }

  addEventListener('popstate', () => turn++);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') turn++;
    if (!now || e.ctrlKey || e.metaKey || e.altKey) return;
    const menu = document.querySelector('.vk-dl'), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape' && menu) { stop(); menu.remove(); now.element.focus(); }
    else if (e.key === 'Escape') { stop(); now.close(); }
    else if (e.key === 'Tab') {
      stop(); now.element.classList.add('pswp--ui-visible');
      const all = [...now.element.querySelectorAll('button:not(:disabled),a[href]')].filter(x => x.getClientRects().length), at = all.indexOf(document.activeElement);
      all[e.shiftKey ? (at < 1 ? all.length : at) - 1 : (at + 1) % all.length]?.focus();
    } else if (/^(?: |Enter)$/.test(e.key) && e.target.closest?.('button,a')) e.stopImmediatePropagation();
    else if (!now.opener.isOpen || !/^(?:Arrow|z$)/.test(e.key)) { e.stopImmediatePropagation(); if (/^(?: |Page|Home|End|Arrow)/.test(e.key)) e.preventDefault(); }
  }, true);

  const warm = e => {
    if (thrifty() || !e.target.closest?.(WARM)) return;
    for (const name of ['pointerover', 'focusin']) removeEventListener(name, warm);
    load().catch(() => {});
  };
  for (const name of ['pointerover', 'focusin']) addEventListener(name, warm, {passive:true});
  document.addEventListener('click', e => {
    const el = e.target.closest?.(PHOTOS);
    if (!el || e.defaultPrevented) return;
    const all = [...(el.closest('#modalBody,dialog,section') || document).querySelectorAll(PHOTOS)];
    open(all.map(x => ({src:x.dataset.galeri, caption:x.dataset.mbishkrim, credit:x.dataset.kredi, link:x.dataset.burim, thumb:x.querySelector('img')})), all.indexOf(el), {trigger:el});
  });
  window.VKGaleri = {open, load, get active() { return now; }};
})();
