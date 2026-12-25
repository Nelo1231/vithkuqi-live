/* Shtigjet: rrjeti i rrugëve, lartësitë, "Rruga deri këtu" dhe GPX.
   Merret vetëm kur duhet, nga #routePanel[data-skedare] te harta.html. Rrjeti është ai i hartës (OpenStreetMap)
   bashkë me shtigjet e redaksisë; lartësitë vijnë nga modeli i relievit, prandaj janë të përafërta. */
window.VKShteg = (() => {
  'use strict';
  const T = window.VKTurf, atlas = window.VITHKUQ, RAD = Math.PI / 180;
  const ACROSS = 111320 * Math.cos(40.52 * RAD), UP = 111050; // metra për gradë rreth Vithkuqit
  const flat = ([lat, lng]) => [lng * ACROSS, lat * UP];
  const near = (a, b) => Math.hypot((a[1] - b[1]) * ACROSS, (a[0] - b[0]) * UP);
  const swap = ([a, b]) => [b, a];
  const same = (a, b) => near(a, b) < .15;

  /* ---------- Lartësia ---------- */
  const merc = y => Math.asinh(Math.tan(y * RAD)), dem = {};
  function grid(z) {
    const raw = window['VKHeight' + z];
    return dem[z] ??= raw ? new Uint16Array(Uint8Array.from(atob(raw), c => c.charCodeAt(0)).buffer) : null;
  }
  function height([lat, lng]) {
    for (const [z, [[south, west], [north, east]]] of [[14, atlas.detail], [12, atlas.overview]]) {
      const cells = grid(z);
      if (!cells || lat < south || lat > north || lng < west || lng > east) continue;
      const u = 240 * (lng - west) / (east - west), v = 240 * (merc(north) - merc(lat)) / (merc(north) - merc(south));
      const i = Math.min(239, Math.floor(u)), j = Math.min(239, Math.floor(v)), k = j * 241 + i, x = u - i, y = v - j;
      return (cells[k] * (1 - x) + cells[k + 1] * x) * (1 - y) + (cells[k + 241] * (1 - x) + cells[k + 242] * x) * y;
    }
    return NaN;
  }
  const inside = ([lat, lng], [[south, west], [north, east]] = atlas.detail) => lat >= south && lat <= north && lng >= west && lng <= east;

  /* ---------- Matja ---------- */
  function sums(points) {
    const at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1] + T.distance(swap(points[i - 1]), swap(points[i]), {units:'meters'}));
    return at;
  }
  function spot(points, at, d) {
    let i = 1;
    while (i < at.length - 1 && at[i] < d) i++;
    const t = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1)));
    return points[i].map((v, k) => points[i - 1][k] + (v - points[i - 1][k]) * t);
  }
  function measure(points) {
    const at = sums(points), length = at.at(-1), n = Math.max(2, Math.min(240, Math.round(length / 15) + 1));
    const raw = Array.from({length:n}, (_, i) => height(spot(points, at, length * i / (n - 1))));
    const known = raw.every(Number.isFinite);
    let up = 0, down = 0, low = NaN, high = NaN, heights = [];
    if (known) {
      heights = raw.map((_, i) => { const part = raw.slice(Math.max(0, i - 2), i + 3); return part.reduce((a, b) => a + b) / part.length; });
      low = Math.min(...heights); high = Math.max(...heights);
      // Modeli ka hap rreth 23 m: luhatjet nën 4 m nuk numërohen si ngjitje. Mbeten vetëm majat dhe fundet e vërteta,
      // prandaj ngjitja në një drejtim është e barabartë me zbritjen në drejtimin tjetër.
      const turns = heights.filter((h, i) => !i || i === n - 1 || (h - heights[i - 1]) * (heights[i + 1] - h) < 0);
      while (turns.length > 2) {
        let least = 0;
        for (let i = 1; i < turns.length - 1; i++) if (Math.abs(turns[i + 1] - turns[i]) < Math.abs(turns[least + 1] - turns[least])) least = i;
        if (Math.abs(turns[least + 1] - turns[least]) >= 4) break;
        if (!least) turns.splice(1, 1); else if (least === turns.length - 2) turns.splice(least, 1); else turns.splice(least, 2);
      }
      turns.forEach((h, i) => { const d = i ? h - turns[i - 1] : 0; if (d > 0) up += d; else down -= d; });
    }
    // Koha sipas rregullit DIN 33466: 4 km/orë, 300 m ngjitje dhe 500 m zbritje në orë.
    const along = length / 4000, climb = up / 300 + down / 500, minutes = known ? 60 * (Math.max(along, climb) + Math.min(along, climb) / 2) : NaN;
    return {length, up, down, low, high, heights, known, minutes, at};
  }
  // Heq pikat e tepërta pa e lëvizur vijën më shumë se "gap" metra.
  function simplify(points, gap = 1.5) {
    if (points.length < 3) return points.slice();
    const xy = points.map(flat), keep = new Uint8Array(points.length), stack = [[0, points.length - 1]];
    keep[0] = keep[points.length - 1] = 1;
    while (stack.length) {
      const [a, b] = stack.pop(), [ax, ay] = xy[a], dx = xy[b][0] - ax, dy = xy[b][1] - ay, size = dx * dx + dy * dy;
      let far = gap, pick = 0;
      for (let i = a + 1; i < b; i++) {
        const t = size ? Math.max(0, Math.min(1, ((xy[i][0] - ax) * dx + (xy[i][1] - ay) * dy) / size)) : 0;
        const d = Math.hypot(xy[i][0] - ax - t * dx, xy[i][1] - ay - t * dy);
        if (d > far) { far = d; pick = i; }
      }
      if (pick) { keep[pick] = 1; stack.push([a, pick], [pick, b]); }
    }
    return points.filter((_, i) => keep[i]);
  }

  /* ---------- Rrjeti ---------- */
  let net, stamp;
  function network() {
    const rows = window.VKRoutes.rows(), now = rows.length + '|' + rows.filter(r => !r.base).map(r => r.id + r.points.length + r.points[0] + r.points.at(-1)).join();
    if (net && stamp === now) return net;
    const ids = new Map(), nodes = [], ways = [], links = [];
    const node = p => {
      const key = p[0].toFixed(6) + ',' + p[1].toFixed(6);
      if (!ids.has(key)) { ids.set(key, nodes.length); nodes.push(p); links.push([]); }
      return ids.get(key);
    };
    const join = (a, b) => {
      if (a === b) return;
      const d = near(nodes[a], nodes[b]);
      links[a].push([b, d]); links[b].push([a, d]); ways.push([a, b]);
    };
    for (const row of rows) if (row.base) row.points.forEach((p, i) => i && join(node(row.points[i - 1]), node(p)));
    const own = rows.filter(r => !r.base);
    for (const row of own) row.points.forEach((p, i) => i && join(node(row.points[i - 1]), node(p)));
    net = {nodes, ways, links, part:[]};
    // Shtegu i vizatuar me dorë lidhet me rrugën kur fillimi ose fundi i tij e prek atë.
    for (const row of own) for (const end of [row.points[0], row.points.at(-1)]) {
      const id = node(end);
      if (links[id].length > 1) continue;
      const hit = snap(end, ways.filter(([a, b]) => a !== id && b !== id));
      if (hit && hit.d <= 12) { const q = node(hit.at); join(q, hit.a); join(q, hit.b); join(id, q); }
    }
    for (let i = 0, part = 0; i < nodes.length; i++) {
      if (net.part[i] !== undefined) continue;
      const queue = [i]; net.part[i] = part;
      for (const n of queue) for (const [m] of links[n]) if (net.part[m] === undefined) { net.part[m] = part; queue.push(m); }
      part++;
    }
    stamp = now;
    return net;
  }
  function snap(point, ways, best) {
    const [x, y] = flat(point);
    for (const [a, b] of ways) {
      const [ax, ay] = flat(net.nodes[a]), [bx, by] = flat(net.nodes[b]), dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (!best || d < best.d) best = {d, a, b, at:net.nodes[a].map((v, k) => v + (net.nodes[b][k] - v) * t)};
    }
    return best;
  }
  // Pika më e afërt në secilën pjesë të rrjetit: tri copa të hartës nuk lidhen me rrugën kryesore.
  function options(point) {
    const {ways, part} = network(), found = new Map(), [x, y] = flat(point);
    for (const way of ways) {
      const [ax, ay] = flat(net.nodes[way[0]]), old = found.get(part[way[0]]);
      if (old && Math.hypot(x - ax, y - ay) - near(net.nodes[way[0]], net.nodes[way[1]]) > old.d) continue;
      found.set(part[way[0]], snap(point, [way], old));
    }
    return found;
  }
  function between(from, to) {
    const {nodes, links} = net, start = nodes.length, end = start + 1, cost = new Map([[start, 0]]), prior = new Map(), done = new Set();
    const place = n => n === start ? from.at : n === end ? to.at : nodes[n];
    const next = n => {
      const list = n === start ? [from.a, from.b].map(m => [m, near(from.at, nodes[m])]) : links[n].slice();
      if (n === start && [from.a, from.b].sort().join() === [to.a, to.b].sort().join()) list.push([end, near(from.at, to.at)]);
      if (n === to.a || n === to.b) list.push([end, near(nodes[n], to.at)]);
      return list;
    };
    const heap = [[0, start]];
    const push = item => { let i = heap.push(item) - 1; while (i) { const up = i - 1 >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0;;) {
          let low = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[low][0]) low = c;
          if (low === i) break;
          [heap[low], heap[i]] = [heap[i], heap[low]]; i = low;
        }
      }
      return top;
    };
    while (heap.length) {
      const [d, n] = pop();
      if (done.has(n)) continue;
      if (n === end) break;
      done.add(n);
      for (const [m, step] of next(n)) if (d + step < (cost.get(m) ?? Infinity)) { cost.set(m, d + step); prior.set(m, n); push([d + step, m]); }
    }
    if (!cost.has(end)) return null;
    const line = [];
    for (let n = end; n !== undefined; n = prior.get(n)) { const p = place(n); if (!line.length || !same(line.at(-1), p)) line.push(p); }
    return line.reverse();
  }
  // Rruga më e shkurtër mbi rrjet. Copat jashtë tij kthehen më vete, që të mos paraqiten si rrugë.
  function route(from, to) {
    const a = options(from), b = options(to), direct = near(from, to);
    const best = [...a.keys()].filter(key => b.has(key)).map(key => ({a:a.get(key), b:b.get(key), off:a.get(key).d + b.get(key).d})).sort((x, y) => x.off - y.off)[0];
    if (!best) return null;
    const line = between(best.a, best.b);
    if (!line) return null;
    return {line, before:best.a.d, after:best.b.d, direct, off:line.length < 2 || best.off >= direct};
  }
  // Për vizatimin: nga pika e fundit te prekja, duke ndjekur rrugën kur të dyja janë mbi të.
  function follow(from, to, reach) {
    const found = route(from, to);
    if (!found || found.before > Math.max(reach, 3) || found.after > reach || found.line.length < 2) return null;
    const length = sums(found.line).at(-1);
    return length > found.direct * 5 + 250 ? null : found.line;
  }
  function touch(point, reach) {
    const best = [...options(point).values()].sort((x, y) => x.d - y.d)[0];
    return best && best.d <= reach ? best.at : null;
  }

  /* ---------- Teksti ---------- */
  const metres = value => value < 1000 ? Math.round(value / 10) * 10 + ' m' : String(+(value / 1000).toFixed(value < 10000 ? 2 : 1)).replace('.', ',') + ' km';
  const clock = minutes => {
    const m = Math.max(1, Math.round(minutes < 15 ? minutes : minutes / 5) * (minutes < 15 ? 1 : 5)), h = Math.floor(m / 60);
    return h ? h + ' orë' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  };

  /* ---------- Skedarët ---------- */
  const esc = text => String(text).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
  function gpx(name, points, notes = '') {
    const rows = points.map(p => { const h = height(p); return `<trkpt lat="${p[0].toFixed(6)}" lon="${p[1].toFixed(6)}">${Number.isFinite(h) ? `<ele>${Math.round(h)}</ele>` : ''}</trkpt>`; });
    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="vithkuqi.com" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${esc(name)}</name>${notes ? `<desc>${esc(notes)}</desc>` : ''}<copyright author="OpenStreetMap contributors"><license>https://www.openstreetmap.org/copyright</license></copyright></metadata>\n<trk><name>${esc(name)}</name><trkseg>\n${rows.join('\n')}\n</trkseg></trk>\n</gpx>\n`;
  }
  function read(text) {
    let parts = [], name = '';
    if (/^\s*[{[]/.test(text)) {
      const geo = JSON.parse(text), list = geo.type === 'FeatureCollection' ? geo.features : [geo];
      for (const item of list || []) {
        const g = item?.type === 'Feature' ? item.geometry : item;
        if (g?.type === 'LineString') parts.push(g.coordinates); else if (g?.type === 'MultiLineString') parts.push(...g.coordinates);
        if (g && /LineString/.test(g.type)) name ||= item.properties?.name || '';
      }
      parts = parts.map(line => line.map(p => [Number(p[1]), Number(p[0])]));
    } else {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      if (doc.querySelector('parsererror')) throw Error('Skedari nuk lexohet. Duhet GPX, KML ose GeoJSON.');
      const all = (tag, root = doc) => [...root.getElementsByTagNameNS('*', tag)];
      const pair = el => [parseFloat(el.getAttribute('lat')), parseFloat(el.getAttribute('lon'))];
      parts = all('trkseg').map(seg => all('trkpt', seg).map(pair));
      if (!parts.length) parts = all('rte').map(row => all('rtept', row).map(pair));
      if (!parts.length) parts = all('LineString').map(row => (all('coordinates', row)[0]?.textContent || '').trim().split(/\s+/).map(p => p.split(',').map(Number)).map(p => [p[1], p[0]]));
      const owner = all('trk')[0] || all('rte')[0] || all('LineString')[0]?.parentElement;
      name = [...owner?.children || []].find(el => el.localName === 'name')?.textContent.trim() || '';
    }
    parts = parts.map(line => line.filter(p => p.every(Number.isFinite)).filter((p, i, list) => !i || !same(p, list[i - 1]))).filter(line => line.length > 1);
    if (!parts.length) throw Error('Skedari nuk ka asnjë vijë shtegu.');
    // Ndalesat e shkurtra e ndajnë regjistrimin në copa; bashkohen vetëm kur fundi dhe fillimi janë pranë.
    const joined = [parts[0].slice()];
    for (const part of parts.slice(1)) if (near(joined.at(-1).at(-1), part[0]) <= 60) for (const p of part) joined.at(-1).push(p); else joined.push(part.slice());
    const sorted = joined.map(points => ({points, length:sums(points).at(-1)})).sort((a, b) => b.length - a.length);
    return {name:String(name).slice(0, 120), points:sorted[0].points, parts:sorted.length};
  }

  /* ---------- Paneli i vizitorit ---------- */
  const KIND = {road:'Rrugë', alley:'Rrugicë', trail:'Shteg natyror'};
  const GROUP = {Lagje:'Lagje', Kisha:'Kisha', Manastire:'Manastire', Kroje:'Kroje', Ura:'Ura', Objekte:'Objekte', HEC:'Hidrocentrale', Toponime:'Toponime'};
  let host, now, from = '';
  function add(parent, tag, text = '', cls = '') {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text; parent.append(el);
    return el;
  }
  const button = (parent, text, run) => { const el = add(parent, 'button', text); el.type = 'button'; el.onclick = run; return el; };
  function close() {
    if (!now) return;
    now = null; root().hidden = true; root().replaceChildren(); host.draw(null);
  }
  const root = () => document.getElementById('routePanel');
  function shell(small, title) {
    const box = root();
    box.replaceChildren(); box.hidden = false; box.setAttribute('aria-label', title);
    const shut = button(box, '×', () => { const back = now?.back; close(); back?.isConnected && back.focus(); });
    shut.className = 'q-close'; shut.setAttribute('aria-label', 'Mbyll');
    add(box, 'small', small);
    const h = add(box, 'h2', title); h.translate = false; h.tabIndex = -1;
    return box;
  }
  // Gjatësia, koha dhe profili i së njëjtës vijë që shihet në hartë.
  function facts(box, points, name, notes) {
    const m = measure(points), row = add(box, 'p', '', 'route-facts'), values = [[metres(m.length), 'gjatësi']];
    if (m.known) values.push([Math.round(m.up) + ' m', 'ngjitje'], [Math.round(m.down) + ' m', 'zbritje'], ['≈ ' + clock(m.minutes), 'në këmbë']);
    for (const [value, label] of values) { const item = add(row, 'span'); add(item, 'b', value); item.append(' ' + label); }
    if (m.known && m.high - m.low >= 1) {
      const chart = add(box, 'div', '', 'route-profile'), W = 320, H = 54, span = Math.max(12, m.high - m.low), NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg'), area = document.createElementNS(NS, 'path'), here = document.createElementNS(NS, 'line');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      area.setAttribute('d', 'M' + m.heights.map((h, i) => (i * W / (m.heights.length - 1)).toFixed(1) + ',' + (H - 6 - (H - 12) * (h - m.low) / span).toFixed(1)).join(' L') + ` V${H + 4} H-2 Z`);
      here.setAttribute('y2', H); here.setAttribute('visibility', 'hidden'); svg.append(area, here); chart.append(svg);
      const slide = add(chart, 'input'); slide.type = 'range'; slide.min = 0; slide.max = 200; slide.value = 0; slide.setAttribute('aria-label', 'Pozicioni përgjatë rrugës');
      const out = add(box, 'output', `Lartësia ${Math.round(m.low)}–${Math.round(m.high)} m`, 'route-spot');
      slide.oninput = () => {
        const t = slide.value / 200, at = spot(points, m.at, m.length * t), text = metres(m.length * t) + ' nga nisja · lartësia ≈ ' + Math.round(height(at)) + ' m';
        for (const x of ['x1', 'x2']) here.setAttribute(x, t * W);
        here.setAttribute('visibility', 'visible'); out.textContent = text; slide.setAttribute('aria-valuetext', text); host.mark(at);
      };
    }
    return {m, actions() {
      const tools = add(box, 'div', '', 'route-actions');
      if (points.every(p => inside(p))) button(tools, 'Ec në 3D', () => host.walk(points, name));
      button(tools, 'Shkarko GPX', () => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([gpx(name, points, notes)], {type:'application/gpx+xml'}));
        link.download = window.VKAdresa.slug(name) + '.gpx'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      });
      const send = button(tools, navigator.share ? 'Shpërndaj' : 'Kopjo lidhjen', async () => {
        const url = new URL(now.link, document.baseURI).href;
        try {
          if (navigator.share) await navigator.share({title:name, url});
          else { await navigator.clipboard.writeText(url); send.textContent = 'U kopjua'; setTimeout(() => { send.textContent = 'Kopjo lidhjen'; }, 2400); }
        } catch (error) { if (error?.name !== 'AbortError') host.say('Lidhja nuk u kopjua. Kopjoje nga adresa: ' + url); }
      });
    }};
  }
  // Relievi i largët (150 KB) merret vetëm kur vija del nga zona e detajuar e fshatit.
  const wide = points => window.VKHeight12 === undefined && points.some(p => !inside(p) && inside(p, atlas.overview));
  // Një shteg me emër, i shënuar nga redaksia.
  function trail(ctx, row) {
    host = ctx;
    if (wide(row.points)) return host.far().then(() => trail(ctx, row));
    const back = document.activeElement, box = shell(KIND[row.kind], row.name);
    now = {back, link:window.VKAdresa.place(row.name, 'Shtigje')};
    const info = facts(box, row.points, row.name, row.notes);
    if (row.notes) add(box, 'p', row.notes, 'route-notes');
    info.actions();
    add(box, 'p', 'Lartësia dhe koha llogariten nga modeli i relievit. Gjendja e shtegut në terren mund të ketë ndryshuar.', 'route-note');
    host.draw({line:row.points, kind:row.kind, name:row.name});
    box.querySelector('h2').focus({preventScroll:true});
  }
  // Rruga nga një nisje e zgjedhur deri te vendi i hapur.
  function to(ctx, place, start) {
    host = ctx;
    const back = document.activeElement, box = shell('Rruga deri këtu', place.name), home = host.center();
    now = {back, link:''};
    const label = add(box, 'label', 'Nisja '), pick = add(label, 'select');
    pick.add(new Option('Qendra e fshatit në hartë', 'qendra'));
    if (navigator.geolocation) pick.add(new Option('Vendndodhja ime', 'une'));
    const rows = host.points().filter(p => p !== place && GROUP[p.cat]), names = new Map();
    for (const [cat, title] of Object.entries(GROUP)) {
      const list = rows.filter(p => p.cat === cat).sort((a, b) => a.name.localeCompare(b.name, 'sq'));
      if (!list.length) continue;
      const group = document.createElement('optgroup'); group.label = title;
      for (const p of list) { const id = cat + '/' + window.VKAdresa.slug(p.name); if (!names.has(id)) { names.set(id, p); group.append(new Option(p.name, id)); } }
      pick.append(group);
    }
    const body = add(box, 'div'), run = now;
    const wait = text => { host.draw(null); body.replaceChildren(); add(body, 'p', text, 'route-note').setAttribute('role', 'status'); };
    function show(name, point) {
      const goal = [place.xy[1], place.xy[0]], found = route(point, goal);
      if (found && wide(found.line)) return host.far().then(() => { if (now === run) show(name, point); });
      if (!found || found.off) return wait('Harta nuk ka rrugë të shënuar mes këtyre dy vendeve. Largësia në vijë të drejtë: ' + metres(near(point, goal)) + '.');
      body.replaceChildren();
      const info = facts(body, found.line, name + ' – ' + place.name);
      const gaps = [[found.before, 'Nisja është rreth '], [found.after, 'Vendi është rreth ']].filter(([d]) => d >= 60);
      for (const [d, text] of gaps) add(body, 'p', text + metres(d) + ' larg rrugës më të afërt në hartë. Kjo pjesë nuk ka rrugë të shënuar.', 'route-gap');
      info.actions();
      add(body, 'p', 'Rruga më e shkurtër në rrjetin © OpenStreetMap të hartës. Nuk është verifikuar në terren.', 'route-note');
      host.draw({line:found.line, kind:'route', name:place.name, before:point, after:goal});
    }
    function change() {
      const value = pick.value; from = value === 'une' ? from : value;
      const key = window.VKAdresa.slug(place.name);
      run.link = (window.VKAdresa.clean ? '/harta' : 'harta.html') + '?deri=' + key + (names.has(value) ? '&nga=' + value.split('/')[1] : '');
      if (names.has(value)) { const p = names.get(value); return show(p.name, [p.xy[1], p.xy[0]]); }
      if (value !== 'une') return show('Qendra e fshatit', home);
      wait('Po kërkoj vendndodhjen…');
      navigator.geolocation.getCurrentPosition(({coords}) => {
        if (now !== run || pick.value !== 'une') return;
        const point = [coords.latitude, coords.longitude];
        if (!inside(point, atlas.overview)) return wait('Je jashtë zonës së hartës. Zgjidh një vend tjetër nisjeje.');
        show('Vendndodhja ime', point);
      }, error => { if (now === run) wait(error.code === 1 ? 'Shfletuesi nuk e lejoi vendndodhjen. Zgjidh një vend nga lista.' : 'Vendndodhja nuk u gjet. Provo jashtë ose zgjidh një vend nga lista.'); },
      {enableHighAccuracy:true, timeout:15000, maximumAge:30000});
    }
    const first = start ? [...names.keys()].find(id => id.endsWith('/' + start)) : from;
    if (first && (names.has(first) || first === 'qendra')) pick.value = first;
    pick.onchange = change; change();
    box.querySelector('h2').focus({preventScroll:true});
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && now && !document.querySelector('dialog[open]')) root().querySelector('.q-close')?.click(); });

  return {height, inside, measure, spot, simplify, route, follow, touch, metres, clock, gpx, read, near, trail, to, close, get open() { return !!now; }};
})();
