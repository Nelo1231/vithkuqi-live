/* Vithkuqi në kohë: ngjarjet e dokumentuara, boshti kohor (TimelineJS) dhe harta 3D (MapLibre).
   Karta dhe lista punojnë edhe pa bibliotekat. Boshti dhe harta shtohen sipër tyre kur ngarkohen. */
(() => {
  'use strict';
  const root = document.getElementById('koha'), V = window.VK, A = window.VKAdresa, files = window.VKKohaFiles;
  if (!root || !V || window.VKPages?.key !== 'koha' || window.VKKoha) return;
  const esc = text => V.esc(String(text ?? '')), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const KINDS = ['Kisha dhe manastire', 'Figura', 'Shkrimi dhe librat', 'Fshati'];
  const cols = {materials:'Dokumenti', figures:'Biografia', articles:'Artikulli', books:'Libri', places:'Historiku i vendit'};
  const isAdmin = () => document.body.classList.contains('is-admin');
  let all = [], rows = [], kind = '', now = null, axis = null, map = null, flat = null, pins = new Map(), wantMap = false;

  /* ---------- Të dhënat ---------- */
  const points = () => {
    const edits = V.DB.atlasEdits || [], gone = new Set(edits.filter(p => p.deleted).map(p => p.id));
    const list = new Map((window.VITHKUQ?.points || []).filter(p => !gone.has(p.id)).map(p => [p.name, p.xy]));
    for (const p of edits) if (!p.deleted && Array.isArray(p.xy)) list.set(p.name, p.xy);
    return list;
  };
  const record = source => {
    const [col, id] = [source.slice(0, source.indexOf('/')), source.slice(source.indexOf('/') + 1)];
    if (col === 'places') return {col, id, title:id};
    const item = cols[col] && V.visibleItems(col).find(x => String(x.id) === id);
    return item ? {col, id, title:item.title || item.name, kind:item.kind} : null;
  };
  function collect() {
    window.VKKohaSeed?.(V.DB);
    const spots = points();
    const own = V.visibleItems('events').filter(e => e?.id && Number.isFinite(+e.year) && e.title);
    // Artikujt me etiketën "ngjarje" vazhdojnë të hyjnë në kronologji, si te kreu.
    const articles = V.visibleItems('articles').filter(a => !V.isSampleItem(a, 'articles') && /(^|,)\s*ngjarje\s*(,|$)/i.test(a.tags || '') && /^\d{4}/.test(a.date || ''))
      .map(a => ({id:'artikull-' + a.id, year:+a.date.slice(0, 4), period:a.date.slice(0, 4), title:a.title, kind:'Fshati', quote:a.excerpt || '', source:'articles/' + a.id, image:a.cover}));
    all = [...own, ...articles].map((e, order) => ({...e, order, year:+e.year, endYear:+e.endYear > +e.year ? +e.endYear : 0, period:e.period || String(e.year), xy:spots.get(e.place) || null}))
      .sort((a, b) => a.year - b.year || a.order - b.order);
    filter();
  }
  const filter = () => { rows = all.filter(e => !kind || e.kind === kind); };
  const century = year => year < 0 ? 'Para erës sonë' : 'Shekulli ' + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'][Math.ceil(year / 100)];

  /* ---------- Pamja ---------- */
  root.innerHTML = `<div class="sec__head"><h2 class="sec__title">Vithkuqi në kohë</h2>
    <p class="sec__lead">Mbishkrime, kodikë, libra dhe dëshmi. Çdo datë ka citimin dhe burimin e vet.</p>
    <div class="kh-kinds" role="group" aria-label="Filtro ngjarjet"></div></div>
    <div class="kh-stage"><div class="kh-map"><div class="kh-canvas"></div><p class="kh-credit" hidden></p></div>
      <article class="kh-card" aria-live="polite" aria-atomic="true"></article></div>
    <div class="kh-nav"><button type="button" data-step="-1" aria-label="Ngjarja e mëparshme">←</button><p class="kh-count"></p><button type="button" data-step="1" aria-label="Ngjarja tjetër">→</button>
      <span class="kh-zoom" hidden><button type="button" data-zoom="-1" aria-label="Zvogëlo boshtin kohor">−</button><button type="button" data-zoom="1" aria-label="Zmadho boshtin kohor">+</button></span></div>
    <div class="kh-axis" hidden></div>
    <details class="kh-all"><summary></summary><div class="kh-list"></div></details>`;
  const $ = selector => root.querySelector(selector);
  const card = $('.kh-card'), canvas = $('.kh-canvas'), axisBox = $('.kh-axis');

  function photo(e) {
    if (!e.image) return '';
    const text = e.imageNote || e.title;
    return `<figure><img ${window.VKFoto ? VKFoto.attrs(e.image, '(max-width:820px) 92vw, 420px', {soft:true}) : `src="${esc(e.image)}"`} alt="${esc(text)}" decoding="async">${e.imageNote ? `<figcaption>${esc(e.imageNote)}</figcaption>` : ''}</figure>`;
  }
  const meters = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
  // Vendet e tjera të kronologjisë më afër këtij, në vijë ajrore.
  function near(e) {
    if (!e.xy || !window.VKTurf) return '';
    const seen = new Set([e.place]), here = VKTurf.point(e.xy), list = [];
    for (const other of all) if (other.xy && !seen.has(other.place)) { seen.add(other.place); list.push([VKTurf.distance(here, VKTurf.point(other.xy), {units:'meters'}), other]); }
    list.sort((a, b) => a[0] - b[0]);
    return list.length ? `<div class="kh-near"><small>Afër, në vijë ajrore</small>${list.slice(0, 2).map(([m, other]) => `<button type="button" data-go="${esc(other.id)}">${esc(other.place)}<span>≈ ${meters(m)}</span></button>`).join('')}</div>` : '';
  }
  function draw() {
    const e = now;
    if (!e) { card.innerHTML = '<p class="kh-empty">Asnjë ngjarje në këtë grup.</p>'; return; }
    const from = record(e.source || ''), figure = e.figure && V.visibleItems('figures').find(f => f.id === e.figure), book = e.book && V.visibleItems('books').find(b => b.id === e.book);
    const links = [], more = record(e.more || '');
    if (more) links.push(`<a href="${esc(more.col === 'places' ? A.place(more.id) : A.item(more.col, more.id))}" ${more.col === 'places' ? '' : `data-open="${esc(more.col + '/' + more.id)}"`}>${esc(more.title)}</a>`);
    if (figure && from?.id !== figure.id) links.push(`<a href="${esc(A.item('figures', figure.id))}" data-open="figures/${esc(figure.id)}">${esc(figure.name)}</a>`);
    if (book) links.push(`<a href="${esc(A.item('books', book.id))}" data-open="books/${esc(book.id)}">${esc(book.title)}</a>`);
    if (e.xy && !(from?.col === 'places' && from.id === e.place)) links.push(`<a href="${esc(A.place(e.place))}">${esc(e.place)} në hartë</a>`);
    card.innerHTML = photo(e) + `<div class="kh-text"><p class="kh-when"><time>${esc(e.period)}</time><span>${esc(e.kind)}</span></p><h3>${esc(e.title)}</h3>
      ${e.quote ? `<blockquote>${esc(/^[“«"]/.test(e.quote) ? e.quote : '“' + e.quote + '”')}</blockquote>` : ''}${e.note ? `<p class="kh-note">${esc(e.note)}</p>` : ''}
      ${from ? `<p class="kh-source"><small>${esc(from.kind || cols[from.col])}</small><a href="${esc(from.col === 'places' ? A.place(from.id) : A.item(from.col, from.id))}" ${from.col === 'places' ? '' : `data-open="${esc(from.col + '/' + from.id)}"`}>${esc(from.title)}</a></p>` : ''}
      ${links.length ? `<p class="kh-links">${links.join('')}</p>` : ''}${near(e)}
      ${isAdmin() && !e.id.startsWith('artikull-') ? `<div class="admin-x"><button type="button" data-aedit="events" data-id="${esc(e.id)}">Redakto</button></div>` : ''}</div>`;
  }
  function frame() {
    const counts = new Map(KINDS.map(name => [name, all.filter(e => e.kind === name).length]));
    $('.kh-kinds').innerHTML = ['', ...KINDS].filter(name => !name || counts.get(name)).map(name => `<button type="button" class="chip" data-kind="${esc(name)}" aria-pressed="${kind === name}">${esc(name || 'Të gjitha')}</button>`).join('');
    $('.kh-all summary').textContent = 'Të gjitha ngjarjet · ' + rows.length;
    let last = '';
    $('.kh-list').innerHTML = rows.map(e => {
      const age = century(e.year), head = age === last ? '' : `${last ? '</ol>' : ''}<h3>${age}</h3><ol>`; last = age;
      return head + `<li><button type="button" data-go="${esc(e.id)}"><time>${esc(e.period)}</time><b>${esc(e.title)}</b></button></li>`;
    }).join('') + (last ? '</ol>' : '');
  }
  const address = () => {
    const url = new URL(A.page('koha'), document.baseURI);
    if (now && now !== rows[0]) url.searchParams.set('ngjarja', now.id);
    return url.pathname + url.search;
  };
  function show(id, {move = true, keep = false} = {}) {
    now = rows.find(e => e.id === id) || rows[0] || null;
    draw();
    const at = rows.indexOf(now);
    $('.kh-count').textContent = now ? `${at + 1} / ${rows.length}` : '';
    $('[data-step="-1"]').disabled = at < 1; $('[data-step="1"]').disabled = at < 0 || at > rows.length - 2;
    for (const el of root.querySelectorAll('.kh-list [data-go]')) el.toggleAttribute('data-now', el.dataset.go === now?.id);
    if (!keep) {
      const url = address();
      dispatchEvent(new CustomEvent('vk-adresa', {detail:url}));
      if (location.pathname + location.search !== url) history.replaceState(history.state, '', url);
    }
    if (move) goAxis();
    mark(); fly();
  }

  /* ---------- Boshti kohor ---------- */
  // Emrat shqip për bibliotekën. Datat e plota i shkruajmë vetë, ndaj duhen vetëm vitet.
  function language() {
    const text = new VKBoshti.Language('en');
    text.name = 'Shqip'; text.lang = 'sq';
    text.messages = {...text.messages, aria_label_timeline_navigation:'Boshti kohor'};
    text.date = {...text.date, month:'janar shkurt mars prill maj qershor korrik gusht shtator tetor nëntor dhjetor'.split(' '), month_abbr:'jan shk mar pri maj qer kor gus sht tet nën dhj'.split(' ')};
    return text;
  }
  // Vitet para erës sonë do ta ngjeshnin gjithë boshtin, ndaj ato i mban vetëm lista.
  const onAxis = () => rows.filter(e => e.year > 999);
  function goAxis(fast = false) {
    if (!axis) return;
    const id = onAxis().includes(now) ? now.id : onAxis()[0]?.id;
    if (id) axis.goToId(id, fast || calm.matches);
    if (id !== now?.id) for (const m of axis._markers) m.setActive(false);
  }
  const SCALES = [1, 1.5, 2, 3, 5, 8, 13, 21, 34, 55];
  // Emrat zënë sa vend kanë në rreshtin e vet, pa mbuluar fqinjin. Viti pranë një shekulli fshihet, që numrat të mos ngjiten.
  function tidy() {
    const lines = new Map();
    axis._markers.forEach((m, i) => { const row = axis.timescale.getPositionInfo(i).row; (lines.get(row) || lines.set(row, []).get(row)).push({box:m._el.content_container, left:m.getLeft() * 1, text:m._text.scrollWidth + 22}); });
    for (const line of lines.values()) line.sort((a, b) => a.left - b.left).forEach((m, i) => { m.box.style.width = Math.max(30, Math.min(m.text, 260, line[i + 1] ? line[i + 1].left - m.left - 5 : 260)) + 'px'; });
    const at = tick => parseFloat(tick.tick.style.left), big = axis.timeaxis.major_ticks.map(at);
    for (const tick of axis.timeaxis.minor_ticks) if (big.some(x => Math.abs(x - at(tick)) < 40)) tick.tick.classList.add('tl-timeaxis-tick-hidden');
    root.querySelector('[data-zoom="-1"]').disabled = axis.options.scale_factor <= SCALES[0]; root.querySelector('[data-zoom="1"]').disabled = axis.options.scale_factor >= SCALES.at(-1);
  }
  function buildAxis() {
    if (!window.VKBoshti) return;
    const list = onAxis();
    axisBox.replaceChildren(); axis = null;
    axisBox.hidden = $('.kh-zoom').hidden = list.length < 2;
    if (list.length < 2) return;
    const box = document.createElement('div'); axisBox.append(box);
    const width = axisBox.clientWidth, height = axisBox.clientHeight, years = list.at(-1).year - list[0].year || 1;
    const config = new VKBoshti.TimelineConfig({events:list.map(e => ({unique_id:e.id, start_date:{year:String(e.year)}, ...(e.endYear ? {end_date:{year:String(e.endYear)}} : {}), display_date:e.period, text:{headline:esc(e.title)}}))});
    const scale = SCALES.find(n => n * width / years >= (width < 700 ? 2.6 : 2)) || SCALES.at(-1);
    axis = new VKBoshti.TimeNav(box, config, {width, height, duration:calm.matches ? 0 : 700, scale_factor:scale, zoom_sequence:SCALES, marker_height_min:34, marker_width_min:120, marker_padding:6, optimal_tick_width:70}, language());
    axis._setLabelWithCurrentMarker = () => box.setAttribute('aria-label', 'Boshti kohor' + (now ? ': ' + now.title + ', ' + now.period : ''));
    axis.on('change', e => { if (e.unique_id !== now?.id) show(e.unique_id, {move:false}); });
    // Biblioteka e vë çdo ngjarje në mes. Në skaje kjo linte gjysmën e boshtit bosh, ndaj lëvizja ndalet te ngjarja e parë dhe e fundit.
    axis.animateMovement = (n, fast) => {
      const {slider} = axis._el, at = axis._markers[n]?.getLeft() || 0, end = axis._markers.at(-1).getLeft() + 200;
      slider.classList.toggle('tl-timenav-slider-animate', !fast && !calm.matches);
      slider.style.left = Math.min(32, Math.max(width - end, width / 2 - at)) + 'px';
    };
    axis.init(); tidy();
    box.setAttribute('aria-description', 'Lëviz mes ngjarjeve me shigjetat. Shtyp Enter për ta hapur, Home për të parën dhe End për të fundit.');
    for (const m of axis._markers) {
      const e = list.find(x => x.id === m.data.unique_id), base = m.setActive.bind(m), el = m._el.container;
      el.setAttribute('role', 'button'); el.querySelector('h2')?.setAttribute('role', 'presentation');
      m.setActive = on => { base(on); el.ariaLabel = `${e.title}, ${e.period}`; el.setAttribute('aria-pressed', String(on)); };
    }
    goAxis(true);
  }

  /* ---------- Harta ---------- */
  const places = () => {
    const list = new Map();
    for (const e of rows) if (e.xy) (list.get(e.place) || list.set(e.place, {name:e.place, xy:e.xy, first:e, count:0}).get(e.place)).count++;
    return [...list.values()];
  };
  // Katrorët e prekjes (44 px) mbulojnë njëri-tjetrin ku vendet janë afër: vlen pika më e afërt, jo ajo që është sipër.
  const nearest = (x, y) => {
    let best = '', least = Infinity;
    for (const [name, {el}] of pins) { const b = el.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - x, b.bottom - 13 - y); if (d < least) { least = d; best = name; } }
    return best;
  };
  const hint = name => { for (const [key, {el}] of pins) el.classList.toggle('near', key === name); };
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hint(e.target.closest('.kh-pin') ? nearest(e.clientX, e.clientY) : ''); });
  canvas.addEventListener('pointerleave', () => hint(''));
  function pin(p) {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'kh-pin'; el.dataset.place = p.name;
    el.setAttribute('aria-label', `${p.name}, ${p.count === 1 ? 'një ngjarje' : p.count + ' ngjarje'}`);
    el.innerHTML = `<span>${esc(p.name)}</span>`;
    // Klikimi i dytë te i njëjti vend kalon te ngjarja e tij e radhës.
    el.onclick = event => {
      event.stopPropagation();
      // Tastiera (detail 0) hap gjithmonë vendin e fokusuar.
      const name = event.detail && nearest(event.clientX, event.clientY) || p.name, list = rows.filter(e => e.place === name), at = list.indexOf(now);
      show(list[(at + 1) % list.length].id);
    };
    return el;
  }
  function mark() {
    for (const [name, {el, first}] of pins) {
      el.classList.toggle('on', name === now?.place && !!now.xy);
      el.classList.toggle('later', !!now && first.year > now.year);
      if (name === now?.place) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    }
  }
  const dark = () => document.documentElement.dataset.theme !== 'light';
  const tone = () => dark()
    ? {'raster-brightness-min':.05, 'raster-brightness-max':.86, 'raster-saturation':-.12}
    : {'raster-brightness-min':.16, 'raster-brightness-max':1, 'raster-saturation':-.05};
  const sky = () => dark() ? {'sky-color':'#0b1a1c', 'horizon-color':'#27443f', 'fog-color':'#16292a', 'sky-horizon-blend':.7, 'horizon-fog-blend':.7, 'fog-ground-blend':.55}
    : {'sky-color':'#a9cbd8', 'horizon-color':'#eef3ea', 'fog-color':'#e6ece2', 'sky-horizon-blend':.7, 'horizon-fog-blend':.7, 'fog-ground-blend':.6};
  /* Pamja satelitore e ASIG-ut, e njëjta që përdor harta kryesore. Pllakat janë në rrjetin shtetëror (EPSG:6870),
     ndaj katër qoshet e çdo cope kthehen në gjerësi dhe gjatësi gjeografike me serinë e Krüger-it. */
  const PITCH = {6:6.614596562526459, 8:1.3229193125052918}, DEG = 180 / Math.PI;
  function lonLat(east, north) {
    const f = 1 / 298.257222101, n = f / (2 - f), R = 6378137 / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), x = north / R, y = (east - 500000) / R;
    let a = x, b = y;
    [n / 2 - 2 * n * n / 3 + 37 * n ** 3 / 96, n * n / 48 + n ** 3 / 15, 17 * n ** 3 / 480].forEach((k, i) => { const m = 2 * i + 2; a -= k * Math.sin(m * x) * Math.cosh(m * y); b -= k * Math.cos(m * x) * Math.sinh(m * y); });
    const c = Math.asin(Math.sin(a) / Math.cosh(b));
    let lat = c;
    [2 * n - 2 * n * n / 3 - 2 * n ** 3, 7 * n * n / 3 - 8 * n ** 3 / 5, 56 * n ** 3 / 15].forEach((k, i) => { lat += k * Math.sin((2 * i + 2) * c); });
    return [20 + Math.atan2(Math.sinh(b), Math.cos(a)) * DEG, lat * DEG];
  }
  function eastNorth([lon, lat]) {
    let east = 500000 + (lon - 20) * 111320 * Math.cos(lat / DEG), north = lat * 111050;
    for (let i = 0; i < 5; i++) { const [x, y] = lonLat(east, north); east += (lon - x) * 111320 * Math.cos(lat / DEG); north += (lat - y) * 111050; }
    return [east, north];
  }
  const jobs = {};
  // Shton një copë n×n pllakash. Skajet zbehen, që fotoja të bashkohet butë me relievin poshtë saj.
  async function satellite(id, z, center, n) {
    const job = jobs[id] = {}, size = 256 * PITCH[z], [east, north] = eastNorth(center);
    const X = Math.round((east + 5123200) / size - n / 2), Y = Math.round((10002100 - north) / size - n / 2);
    const paper = document.createElement('canvas'), pen = paper.getContext('2d'), todo = Array.from({length:n * n}, (_, i) => [i % n, Math.floor(i / n)]);
    paper.width = paper.height = 256 * n;
    let good = 0;
    await Promise.all(Array.from({length:6}, async () => {
      while (todo.length && jobs[id] === job) {
        const [x, y] = todo.shift(), image = new Image();
        image.crossOrigin = 'anonymous'; image.referrerPolicy = 'no-referrer';
        image.src = `https://di-albania-satellite1.img.arcgis.com/arcgis/rest/services/rgb/Albania2026RGB/MapServer/tile/${z}/${Y + y}/${X + x}`;
        try { await image.decode(); if (image.width === 256) { pen.drawImage(image, x * 256, y * 256); good++; } } catch { /* Aty ku mungon një pllakë shihet relievi. */ }
      }
    }));
    if (jobs[id] !== job || !map || good < n * n * .7) return;
    pen.globalCompositeOperation = 'destination-in';
    for (const [x, y] of [[1, 0], [0, 1]]) {
      const fade = pen.createLinearGradient(0, 0, x * paper.width, y * paper.width);
      fade.addColorStop(0, '#0000'); fade.addColorStop(.09, '#000'); fade.addColorStop(.91, '#000'); fade.addColorStop(1, '#0000');
      pen.fillStyle = fade; pen.fillRect(0, 0, paper.width, paper.width);
    }
    const corner = (x, y) => lonLat((X + x) * size - 5123200, 10002100 - (Y + y) * size);
    if (map.getLayer(id)) { map.removeLayer(id); map.removeSource(id); }
    map.addSource(id, {type:'canvas', canvas:paper, animate:false, coordinates:[corner(0, 0), corner(n, 0), corner(n, n), corner(0, n)]});
    map.addLayer({id, type:'raster', source:id, paint:{...tone(), 'raster-opacity':0}}, map.getLayer('qarte') && id === 'gjithe' ? 'qarte' : 'liqenet');
    // Me terren, harta e ruan pamjen e çdo pllake. Prandaj zbehja bëhet me ndryshime të vogla stili, jo me kalimin e vetë bibliotekës.
    const start = performance.now(), length = calm.matches ? 1 : 600;
    requestAnimationFrame(function step(time) {
      if (jobs[id] !== job || !map.getLayer(id)) return;
      const part = Math.min(1, Math.max(0, (time - start) / length));
      map.setPaintProperty(id, 'raster-opacity', part);
      if (part < 1) requestAnimationFrame(step);
    });
    $('.kh-credit').textContent = 'RGB 2026: ASIG · Kuotat: Mapzen · Vijat: © OpenStreetMap · Vendet janë orientuese';
  }
  let sharpTimer = 0;
  function sharpen() {
    clearTimeout(sharpTimer);
    if (!jobs.gjithe || !now?.xy) return;
    const at = now.xy;
    sharpTimer = setTimeout(() => satellite('qarte', 8, at, innerWidth < 821 ? 4 : 6), calm.matches ? 100 : 700);
  }
  function overview(quick) {
    const list = places();
    if (!list.length) return;
    const box = new VKHarta3D.LngLatBounds(); for (const p of list) box.extend(p.xy);
    map.fitBounds(box, {padding:{top:90, bottom:50, left:50, right:50}, pitch:54, bearing:-16, maxZoom:14.6, duration:quick || calm.matches ? 0 : 1300});
  }
  // Relievi si foto është më i madh se korniza: rrëshqet me gisht dhe qendërzohet te vendi i zgjedhur.
  function slide(quick) {
    const el = now?.xy && pins.get(now.place)?.el, sheet = canvas.firstElementChild;
    canvas.scrollTo({left:(el ? el.offsetLeft : sheet.offsetWidth / 2) - canvas.clientWidth / 2, top:(el ? el.offsetTop : sheet.offsetHeight / 2) - canvas.clientHeight / 2, behavior:quick || calm.matches ? 'instant' : 'smooth'});
  }
  function fly(quick = false) {
    if (flat && !map) return slide(quick);
    if (!map || !now) return;
    if (!now.xy) return overview(quick);
    sharpen();
    // Drejtimi ndryshon sipas vendit, që faqja e malit të mos e fshehë pikën gjithnjë nga e njëjta anë.
    const view = {center:now.xy, zoom:15.1, pitch:60, bearing:now.xy[0] > 20.589 ? -34 : 24};
    if (quick || calm.matches) map.jumpTo(view); else map.flyTo({...view, duration:1500, essential:false});
  }
  function putPins(place) {
    for (const {el, marker} of pins.values()) marker ? marker.remove() : el.remove();
    pins = new Map(places().map(p => { const el = pin(p); return [p.name, {el, first:p.first, marker:place(el, p)}]; }));
    mark();
  }
  // Pa WebGL ose pa lidhje: relievi si foto, me të njëjtat pika.
  function flatMap() {
    if (map || flat) return;
    const y = lat => Math.asinh(Math.tan(lat * Math.PI / 180)), [[w, n], , [e, s]] = window.VKTerrain?.near || [[20.54443359375, 40.54720023441048], 0, [20.6103515625, 40.49709237269567]];
    canvas.classList.add('kh-flat');
    canvas.innerHTML = '<div><img src="assets/atlas/reliev-14.webp" alt="" width="2304" height="2304"></div>';
    flat = (el, p) => { el.style.left = (p.xy[0] - w) / (e - w) * 100 + '%'; el.style.top = (y(n) - y(p.xy[1])) / (y(n) - y(s)) * 100 + '%'; canvas.firstElementChild.append(el); return null; };
    putPins(flat); slide(true);
  }
  async function startMap() {
    if (wantMap) return;
    wantMap = true;
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) throw Error('WebGL2');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      await files.load('harta3d.css', 'koha-terreni.js', 'harta3d.js');
      const T = window.VKTerrain, url = path => new URL(path, document.baseURI).href;
      VKHarta3D.setWorkerUrl(url(files.pick('harta3d-punetori.js')[0]));
      const line = (id, kinds, color, width, extra = {}) => ({id, type:'line', source:'vijat', filter:['==', ['get', 'kind'], kinds], layout:{'line-cap':'round', 'line-join':'round'}, paint:{'line-color':color, 'line-width':width, ...extra}});
      const next = new VKHarta3D.Map({
        container:canvas, center:[20.5885, 40.529], zoom:13.6, pitch:54, bearing:-16, minZoom:11.6, maxZoom:16.6, maxPitch:70,
        maxBounds:[[T.bounds[0], T.bounds[1]], [T.bounds[2], T.bounds[3]]], attributionControl:false, cooperativeGestures:true, pixelRatio:Math.min(devicePixelRatio || 1, 2), fadeDuration:0,
        locale:{'NavigationControl.ZoomIn':'Zmadho', 'NavigationControl.ZoomOut':'Zvogëlo', 'NavigationControl.ResetBearing':'Tërhiq për ta rrotulluar, kliko për nga veriu', 'Map.Title':'Harta 3D e Vithkuqit', 'Marker.Title':'Vend në hartë',
          'CooperativeGesturesHandler.WindowsHelpText':'Mbaj Ctrl dhe rrotullo rrotën e miut për ta zmadhuar', 'CooperativeGesturesHandler.MacHelpText':'Mbaj ⌘ dhe rrotullo për ta zmadhuar', 'CooperativeGesturesHandler.MobileHelpText':'Lëvize hartën me dy gishta'},
        style:{version:8, transition:{duration:0, delay:0}, sky:sky(), sources:{
          kuotat:{type:'raster-dem', tiles:[url(T.tiles).replace(/%7B/gi, '{').replace(/%7D/gi, '}')], tileSize:T.tileSize, minzoom:T.minzoom, maxzoom:T.maxzoom, bounds:T.bounds, encoding:'terrarium'},
          gjere:{type:'image', url:url('assets/atlas/reliev-12-1536.webp'), coordinates:T.wide}, afer:{type:'image', url:url('assets/atlas/reliev-14.webp'), coordinates:T.near}, vijat:{type:'geojson', data:T.data}},
        layers:[{id:'toka', type:'background', paint:{'background-color':dark() ? '#13211f' : '#dfe6d6'}}, {id:'gjere', type:'raster', source:'gjere', paint:tone()}, {id:'afer', type:'raster', source:'afer', paint:tone()},
          {id:'liqenet', type:'fill', source:'vijat', filter:['==', ['get', 'kind'], 'liqen'], paint:{'fill-color':'#5fa3b8', 'fill-opacity':.85}},
          {id:'ndertesat', type:'fill', source:'vijat', minzoom:13, filter:['==', ['get', 'kind'], 'ndërtesë'], paint:{'fill-color':'#f0dcc0', 'fill-opacity':['interpolate', ['linear'], ['zoom'], 13, .25, 15, .62], 'fill-outline-color':'#8a6a48'}},
          line('ujerat', 'ujë', '#6fb2c6', ['interpolate', ['linear'], ['zoom'], 12, .8, 16, 3]), line('shtigjet', 'shteg', '#f3e6c4', ['interpolate', ['linear'], ['zoom'], 13, .5, 16, 1.6], {'line-dasharray':[2, 2], 'line-opacity':.7}),
          line('rruget', 'rrugë', '#fff6df', ['interpolate', ['linear'], ['zoom'], 12, .6, 16, 3.4], {'line-opacity':.82})],
        terrain:{source:'kuotat', exaggeration:1.25}}
      });
      next.addControl(new VKHarta3D.NavigationControl({visualizePitch:true}), 'top-right');
      await new Promise((done, fail) => { next.once('load', done); setTimeout(() => fail(Error('harta')), 20000); });
      next.on('error', event => console.debug('Harta 3D:', event.error?.message));
      map = next;
      canvas.classList.add('ready');
      const credit = $('.kh-credit'); credit.hidden = false; credit.textContent = 'Kuotat: Mapzen · Vijat: © OpenStreetMap · Vendet janë orientuese';
      putPins((el, p) => new VKHarta3D.Marker({element:el, anchor:'bottom', opacityWhenCovered:'.35'}).setLngLat(p.xy).addTo(map));
      now && now !== rows[0] ? fly(true) : overview(true);
      if (navigator.onLine) satellite('gjithe', 6, [20.57739, 40.52216], 4).then(() => now !== rows[0] && sharpen());
      new MutationObserver(() => {
        for (const layer of ['gjere', 'afer', 'gjithe', 'qarte'].filter(id => map.getLayer(id))) for (const [key, value] of Object.entries(tone())) map.setPaintProperty(layer, key, value);
        map.setPaintProperty('toka', 'background-color', dark() ? '#13211f' : '#dfe6d6'); map.setSky(sky());
      }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
    } catch (error) {
      console.debug('Harta 3D nuk u hap:', error.message);
      canvas.replaceChildren(); flatMap();
    }
  }

  /* ---------- Veprimet ---------- */
  root.addEventListener('click', event => {
    const b = event.target.closest('button,a'); if (!b) return;
    if (b.dataset.go) {
      if (!rows.some(e => e.id === b.dataset.go)) { kind = ''; rebuild(b.dataset.go); } else show(b.dataset.go);
      if (b.closest('.kh-list')) $('.kh-stage').scrollIntoView({behavior:calm.matches ? 'auto' : 'smooth', block:'center'});
    } else if (b.dataset.step) show(rows[rows.indexOf(now) + Number(b.dataset.step)]?.id);
    else if (b.dataset.zoom && axis) { axis[b.dataset.zoom > 0 ? 'zoomIn' : 'zoomOut'](); tidy(); }
    else if (b.dataset.kind !== undefined) { kind = b.dataset.kind; rebuild(now?.id); root.querySelector(`[data-kind="${CSS.escape(kind)}"]`)?.focus({preventScroll:true}); }
    else if (b.dataset.open && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.button) {
      event.preventDefault();
      const [col, ...id] = b.dataset.open.split('/'); V.readItem(col, id.join('/'));
    }
  });
  function rebuild(id) {
    filter(); frame();
    if (map) putPins((el, p) => new VKHarta3D.Marker({element:el, anchor:'bottom', opacityWhenCovered:'.35'}).setLngLat(p.xy).addTo(map)); else if (flat) putPins(flat);
    now = rows.find(e => e.id === id) || rows[0] || null;
    buildAxis(); show(now?.id, {move:false});
  }
  let timer = 0, width = 0;
  new ResizeObserver(([entry]) => {
    if (Math.abs(entry.contentRect.width - width) < 2) return;
    width = entry.contentRect.width; clearTimeout(timer); timer = setTimeout(() => axis && buildAxis(), 180);
  }).observe(axisBox);
  addEventListener('vk-content', () => { const id = now?.id; collect(); rebuild(id); });

  collect(); frame();
  show(A.params().get('ngjarja'), {keep:true});
  root.classList.add('kh-ready');
  const idle = window.requestIdleCallback || (go => setTimeout(go, 200));
  const later = go => document.readyState === 'complete' ? idle(go) : addEventListener('load', () => idle(go), {once:true});
  later(() => files.load('pastro.js', 'boshti.js').then(() => { axisBox.hidden = false; buildAxis(); }).catch(() => {}));
  // Harta është pjesa e rëndë: niset kur shihet. Me kursimin e të dhënave të ndezur del relievi si foto.
  if (navigator.connection?.saveData) flatMap();
  else later(() => { const look = new IntersectionObserver(list => { if (list.some(x => x.isIntersecting)) { look.disconnect(); startMap(); } }, {rootMargin:'120px'}); look.observe(canvas); });
  window.VKKoha = {show, get now() { return now; }, get rows() { return rows; }, get map() { return map; }, get axis() { return axis; }};
})();
