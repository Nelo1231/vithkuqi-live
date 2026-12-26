// Koka e çdo adrese publike, e krahasuar me vetë të dhënat: titulli, përshkrimi, kopertina, JSON-LD, ridrejtimet dhe përmbajtja e fshehur.
//   VK_MEDIA=<dosja me media/> node prova/koka.mjs          (hap vetë serverin te PORT; BASE=http://localhost:5520 përdor një të hapur)
//   node prova/koka.mjs --te-gjitha   rreshton çdo gjetje, jo vetëm pesë të parat e çdo kontrolli
import {spawn} from 'node:child_process';
import {existsSync, readFileSync, statSync} from 'node:fs';
import http from 'node:http';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import sharp from 'sharp';
import '../cloudflare/dritare.mjs';
import '../assets/js/titujt.js';
import '../assets/js/adresat.js';
import '../data/redaksia/lagjet.js';
import '../data/redaksia/figurat.js';
import '../assets/js/redaksia.js';
import {visible} from '../cloudflare/faqe.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), media = resolve(process.env.VK_MEDIA || join(root, '../../..')), A = globalThis.VKAdresa, HOME = 'https://vithkuqi.com';
const object = file => { const text = readFileSync(root + file, 'utf8'); return JSON.parse(text.slice(text.indexOf('{', text.indexOf('window.')), text.lastIndexOf('}') + 1)); };
const decode = text => text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const flat = text => String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const letters = text => flat(text).toLowerCase().replace(/#[\p{L}\p{N}_]+/gu, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
const local = src => { try { const u = new URL(src, HOME); return decodeURIComponent(u.pathname.replace(/^\/vithkuqi-live\//, '/')).slice(1); } catch { return ''; } };

// Zëri që duhet të përshkruajë një adresë: emrat, tekstet dhe fotot e veta, të marra drejt nga të dhënat dhe jo nga Worker-i.
export function expected() {
  const posts = JSON.parse(readFileSync(root + 'data/postime.json', 'utf8'));
  const db = object('assets/js/data.js'), map = object('assets/atlas/vendet.js'), ig = db.ig || {}, all = new Map(), hidden = [];
  globalThis.VKEditorial?.merge(db);
  const sheets = new Map(JSON.parse(readFileSync(root + 'data/materiale.json', 'utf8')).map(m => [m.id, (m.tekst?.sq || []).flatMap(part => part.p || [])]));
  const shut = p => p.private || p.draft || p.prit || p.visibility && p.visibility !== 'Publikuar' || Date.parse(p.publishAt) > Date.now() || !visible(p);
  const photos = row => [...(row.photos || []).map(p => p?.src ?? p), row.portrait, row.cover, row.image, row.photo, row.thumb, ...(row.attachments || []).map(a => a?.image)].filter(src => typeof src === 'string' && src).map(local);
  for (const kind of Object.keys(A.ITEMS)) {
    let rows = db[kind] || [];
    if (kind === 'post') rows = [...(ig.custom || []), ...posts].map(p => {
      const o = ig.ov?.[p.id] || {}, list = Array.isArray(o.media) ? o.media : (p.m || []).filter(x => x && (x.s || x.v));
      const row = {id:p.id, date:o.date ?? p.data ?? '', caption:o.caption ?? p.tekst ?? '', customTitle:o.customTitle || p.customTitle || '', mine:true, source:p.burimi, is_video:list.some(x => x.t === 'vid' && x.v) || !!(o.is_video ?? p.video),
        photos:list.length ? list.map(x => x.s) : p.galeri || [], thumb:o.thumb || p.foto || p.mini, private:o.private ?? p.private, draft:o.draft ?? p.draft, prit:p.prit && !(ig.ok || []).includes(p.id), visibility:o.visibility || p.visibility, publishAt:o.publishAt ?? p.publishAt};
      return {...row, ...globalThis.VKTitujt.parse(row), gone:(ig.del || []).includes(p.id)};
    });
    const open = rows.filter(row => !shut(row) && !row.gone), index = A.index(kind, open);
    for (const row of rows) if (shut(row) || row.gone) hidden.push({kind, id:String(row.id), title:row.title || row.name || ''});
    for (const row of open) all.set('/' + A.ITEMS[kind] + '/' + index.byId.get(String(row.id)), {kind, name:row.title || row.name, texts:[row.short, row.excerpt, row.summary, row.about, row.description, row.body, row.bio, row.caption, row.role, row.author, row.kind, ...(sheets.get(row.tekst) || (row.materialData?.rawText || []).flatMap(part => part.p || []))].filter(Boolean), images:photos(row), row});
  }
  const gone = new Set((db.atlasEdits || []).map(e => e.id)), key = p => p.id || 'p-' + p.u + '-' + p.v;
  const points = [...(db.atlasEdits || []).filter(e => !e.deleted), ...map.points.filter(p => !gone.has(key(p))), ...map.villages.map(v => ({...v, cat:'Fshat'})), ...A.trails(db)];
  for (const [path, point] of A.placeIndex(points).all()) {
    const quarter = db.quarters?.[point.alias || point.name] || db.quarters?.[point.name], papers = (db.materials || []).filter(m => point.slug && ['poster-', 'broshure-'].some(prefix => m.id === prefix + point.slug));
    all.set('/' + path, {kind:'place', name:point.name, texts:[point.history, point.notes, quarter?.history, ...papers.flatMap(m => sheets.get(m.tekst) || [])].filter(Boolean),
      images:[...(point.photos || []), ...(quarter?.photos || [])].map(p => local(p.src ?? p)).concat(papers.map(m => local(m.cover))).filter(Boolean), row:point});
  }
  return {all, hidden, db};
}
export function head(text) {
  const found = re => [...text.matchAll(re)].map(m => decode(m[1])), meta = (attr, name) => found(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`, 'g'));
  return {title:found(/<title>([^<]*)<\/title>/g), description:meta('name', 'description'), canonical:found(/<link rel="canonical" href="([^"]*)"/g), robots:meta('name', 'robots'),
    ...Object.fromEntries(['title', 'description', 'image', 'url', 'type', 'image:width', 'image:height', 'image:alt', 'image:type'].map(k => ['og:' + k, meta('property', 'og:' + k)])),
    ...Object.fromEntries(['card', 'title', 'description', 'image', 'image:alt'].map(k => ['twitter:' + k, meta('name', 'twitter:' + k)])), json:found(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)};
}
// Si një shfletues që hap një lidhje. fetch() e Node-it shton vetë "Sec-Fetch-Mode: cors", ndaj përdoret http.
const ask = link => new Promise((done, stop) => http.get(link, {headers:{Accept:'text/html', 'Sec-Fetch-Mode':'navigate'}}, reply => {
  let text = ''; reply.setEncoding('utf8').on('data', part => { text += part; }).on('end', () => done({status:reply.statusCode, to:reply.headers.location || '', robotsHeader:reply.headers['x-robots-tag'] || '', text}));
}).on('error', stop));
// Kopja e lehtë për ndarjen → fotoja e vetë zërit.
const shares = new Map(Object.entries(object('data/fotot.js')).filter(([, row]) => row[5]).map(([src, row]) => [`assets/foto/${row[2]}-${row[5]}.webp`, src])), original = path => shares.get(path) || path;
const sizes = new Map();
export async function photo(link) {
  if (!sizes.has(link)) sizes.set(link, (async () => {
    const path = local(link), file = [root, media].map(base => join(base, path)).find(existsSync); if (!file) return null;
    const m = await sharp(file, {failOn:'none'}).metadata(), turned = m.orientation >= 5;
    return {path, bytes:statSync(file).size, format:m.format, width:turned ? m.height : m.width, height:turned ? m.width : m.height};
  })());
  return sizes.get(link);
}

export async function audit(base) {
  const found = new Map(), add = (check, path, note = '') => { if (!found.has(check)) found.set(check, []); found.get(check).push(path + (note ? '  ' + note : '')); };
  const get = path => ask(base + path);
  const {all, hidden, db} = expected();
  const xml = (await get('/sitemap.xml')).text, sitemapEntries = [...xml.matchAll(/<url><loc>https:\/\/vithkuqi\.com([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?<\/url>/g)].map(m => [decode(m[1]), m[2]]);
  if (sitemapEntries.length !== 1 || sitemapEntries[0][0] !== '/') add('sitemap vetëm me kreun', '/sitemap.xml');
  const closed = key => ['Fshehur','Së shpejti'].includes(key === 'muzeu' ? db.settings.museumStatus : key === 'forumi' ? db.settings.forumStatus || 'Fshehur' : db.settings['section_' + key]);
  const sections = Object.keys(A.PAGES).filter(key => !closed(key) && (!['kishat','investime','promovim'].includes(key) || (db[{kishat:'churches',investime:'investments',promovim:'promos'}[key]] || []).some(visible))).map(key => '/' + A.PAGES[key]);
  const items = [...all.entries()].filter(([path, item]) => item.kind === 'place' || !closed({daily:'sot',music:'muzika',figures:'figurat',books:'artikuj',articles:'artikuj',materials:'materiale'}[item.kind] || 'lajme'));
  const paths = new Set(['/', '/harta', ...sections, ...items.map(([path]) => path), ...items.filter(([,item]) => item.kind === 'place').map(([path]) => path.split('/').slice(0,2).join('/'))]);
  const entries = [...paths].map(path => [path]);
  const seen = {title:new Map(), description:new Map()}, today = new Date().toISOString().slice(0, 10), lengths = [];
  const once = async ([path, lastmod]) => {
    const reply = await get(path); if (reply.status !== 200) return add('përgjigja 200', path, String(reply.status));
    const h = head(reply.text), item = all.get(path);
    for (const key of ['title', 'description', 'canonical', 'og:title', 'og:description', 'og:image', 'og:url', 'twitter:card', 'json']) if (h[key].length !== 1) add('çdo shenjë një herë', path, key + ' ×' + h[key].length);
    const [title] = h.title, [description = ''] = h.description, [image = ''] = h['og:image'];
    if (h.canonical[0] !== HOME + path || h['og:url'][0] !== HOME + path) add('canonical dhe og:url', path, h.canonical[0]);
    if (path === '/' ? h.robots.some(value => /noindex/.test(value)) || /noindex/.test(reply.robotsHeader) : h.robots.length !== 1 || !h.robots[0].includes('noindex') || !/noindex/.test(reply.robotsHeader)) add('vetëm kreu indeksohet', path);
    if (h['og:description'][0] !== description || h['twitter:description'][0] !== description || h['twitter:title'][0] !== h['og:title'][0] || h['twitter:image'][0] !== image) add('ndarja njësoj me faqen', path);
    for (const [key, value] of [['title', title], ['description', description]]) { const twin = all.get(seen[key].get(value)), told = x => letters(x?.kind === 'post' ? x.row.body || x.name : x?.texts.join('') || x?.name); if (seen[key].has(value) && !(key === 'description' && twin && told(twin) === told(item))) add(key === 'title' ? 'titull i veçantë' : 'përshkrim i veçantë', path, '= ' + seen[key].get(value) + ' «' + value.slice(0, 60) + '»'); else seen[key].set(value, path); }
    for (const value of [title, description]) if (/undefined|null\b|NaN|\[object|\*\*|\]\(|#(?:\s|\p{L}|$)|&(?:amp|lt|quot);|<\w|^\s*$/u.test(value)) add('pa mbetje', path, '«' + value.slice(0, 90) + '»');
    if (/^[\s.,;:·•–—-]|\s[,.;:](?:\s|$)|\s{2}|,…$|\.…$|·\s*…$/.test(description)) add('shenjat e pikësimit', path, '«' + description.slice(0, 40) + ' … ' + description.slice(-30) + '»');
    if (title.length > 125) add('titull nën 125 shkronja', path, title.length + ' «' + title + '»');
    lengths.push(description.length); if (description.length > 200) add('përshkrim deri 200', path, String(description.length));
    if (description.length < 60) add(item && item.texts.some(t => flat(t).replace(/#\S+/g, '').trim().length >= 60) ? 'përshkrim 60+ (teksti ekziston)' : 'përshkrim 60+ (pa tekst në të dhëna)', path, description.length + ' «' + description + '»');
    if (lastmod && (lastmod > today || lastmod !== A.day(item?.row?.date))) add('lastmod i vërtetë', path, lastmod);
    // Kopertina: skedar i vërtetë, format që e pranojnë rrjetet, përmasat e shkruara njësoj me skedarin.
    const size = await photo(image).catch(() => null);
    if (!size) add('kopertina ekziston', path, image);
    else {
      if (size.bytes > 6e5) add('kopertinë nën 600 KB', path, Math.round(size.bytes / 1024) + ' KB');
      if (!/^(?:jpeg|png|webp)$/.test(size.format)) add('format jpg/png/webp', path, size.format);
      // Fotoja e parë është kopertina që zgjodhi redaksia, sado e vogël. Çdo tjetër nën 600 px duhet të jetë më e madhja e zërit.
      if (size.width < 600 && item?.images[0] !== original(size.path)) for (const other of item?.images || []) { const more = await photo(other).catch(() => null); if (more?.width >= 600) { add('kopertinë 600+ px', path, size.width + ' px, por ' + other + ' ka ' + more.width); break; } }
      if (h['og:image:width'][0] !== String(size.width) || h['og:image:height'][0] !== String(size.height)) add('përmasat e kopertinës', path, (h['og:image:width'][0] || '–') + '×' + (h['og:image:height'][0] || '–') + ' ≠ ' + size.width + '×' + size.height);
    }
    if (!h['og:image:alt'][0]) add('kopertina me përshkrim', path);
    let graph; try { graph = JSON.parse(h.json[0])['@graph']; } catch { return add('JSON-LD i vlefshëm', path); }
    const crumbs = graph.find(x => x['@type'] === 'BreadcrumbList'); if (!crumbs || crumbs.itemListElement.at(-1).item !== HOME + path) add('JSON-LD i vlefshëm', path, 'rruga');
    for (const {item:to} of crumbs?.itemListElement || []) if (!entries.some(([p]) => HOME + p === to)) add('rruga çon te faqe të hapura', path, to);
    if (!item) return;
    // Zëri i duhur: emri, fjalët dhe fotoja vijnë nga i njëjti rresht i të dhënave.
    const name = flat(item.name), shown = h['og:title'][0].replace(/…$/, '');
    if (!letters(shown).startsWith(letters(name).slice(0, 60)) || !letters(title).startsWith(letters(name).slice(0, 60))) add('titulli i vetë zërit', path, '«' + shown + '» ≠ «' + name + '»');
    // Ose fjalët e veta të zërit, ose titulli i tij kur teksti mungon ose është shumë i shkurtër.
    const words = letters(description.replace(/…$/, ''));
    if (!item.texts.some(t => letters(t).includes(words.slice(0, 40))) && !words.startsWith(letters(name.replace(/…$/, '')).slice(0, 60))) add('përshkrimi i vetë zërit', path, '«' + description.slice(0, 90) + '»');
    for (const [whole] of description.matchAll(/\S+(?=…)/g)) { const cut = whole.replace(/^[^\p{L}\p{N}]+/u, ''); if (!item.texts.some(t => new RegExp('(?:^|[^\\p{L}])' + cut.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u').test(flat(t)))) add('pa fjalë të prera', path, whole); }
    if (item.images.length && !item.images.includes(original(local(image)))) add('kopertina e vetë zërit', path, local(image));
    if (!item.images.length && !image.endsWith('/assets/img/share.jpg')) add('kopertina e vetë zërit', path, 'pa foto, por ' + local(image));
    for (const fact of graph.filter(x => x !== crumbs)) {
      const {row} = item, raw = JSON.stringify(row), people = [fact.author].flat().filter(a => a?.['@type'] === 'Person').map(a => ['author', a.name]);
      for (const [label, value] of [['birthDate', fact.birthDate?.slice(0, 4)], ['deathDate', fact.deathDate?.slice(0, 4)], ...people]) if (value && !raw.includes(value)) add('JSON-LD vetëm me fakte', path, label + ' ' + value);
      if (fact.datePublished && ![A.day(row.date), String(row.year || '')].includes(fact.datePublished)) add('JSON-LD vetëm me fakte', path, 'datePublished ' + fact.datePublished);
      if (fact.geo && ![row.lat, row.lng, row.lon, ...(row.ll || [])].includes(fact.geo.latitude)) add('JSON-LD vetëm me fakte', path, 'geo');
    }
  };
  const queue = [...entries]; await Promise.all(Array.from({length:8}, async () => { while (queue.length) await once(queue.shift()); }));

  // Sitemap-i përmban vetëm kreun; verifikimi i zërave vazhdon me listën e të dhënave.
  // Përmbajtja e fshehur: as në sitemap, as me adresë, as me id.
  for (const {kind, id, title} of hidden) for (const path of new Set(['/' + A.ITEMS[kind] + '/' + A.slug(id), title && '/' + A.ITEMS[kind] + '/' + A.slug(title), '/?lloji=' + kind + '&id=' + encodeURIComponent(id)].filter(Boolean))) {
    const reply = await get(path); if (reply.status === 404) continue;
    const to = reply.to || path, target = all.get(new URL(to, HOME).pathname);
    if (!target || String(target.row.id) === id) add('e fshehura mbetet e fshehur', '(' + kind + ')', reply.status + ' ' + to);
  }
  return {found, pages:entries.length, hidden:hidden.length, lengths, dated:entries.filter(e => e[1]).length};
}

// Format e vjetra dhe adresat e gabuara: [nga, kodi, ku çon].
export const MOVES = [
  ['/postime/anest-shore8', 301, '/postime/pamje-dimerore-ne-vithkuq-2023-02-04'], ['/postime/ct64vy0pegt', 301, '/postime/pamje-nga-kanionet-e-osumit-ct64vy0pegt'], ['/postime/pamje-nga-kanionet-e-osumit-2023-06-25', 301, '/postime/pamje-nga-kanionet-e-osumit-ct6l5uemfdo'],
  ['/index.html', 301, '/'], ['/harta.html', 301, '/harta'], ['/fiset.html', 301, '/fiset'], ['/?faqja=figurat', 301, '/figurat'], ['/index.html?faqja=lajme', 301, '/arkivi'], ['/?faqja=biblioteka', 301, '/artikuj'],
  ['/?faqja=figurat&lloji=figures&id=fg-naum', 301, '/figurat/naum-veqilharxhi'], ['/index.html?lloji=figures&id=fg-naum', 301, '/figurat/naum-veqilharxhi'], ['/f/fg-naum', 301, '/figurat/naum-veqilharxhi'], ['/figurat/fg-naum', 301, '/figurat/naum-veqilharxhi'],
  ['/harta.html?vendi=Borisht', 301, '/lagjet/borisht'], ['/harta?vendi=borisht', 301, '/lagjet/borisht'], ['/harta.html?kategoria=Kisha', 301, '/kishat'], ['/fiset.html?lagjja=Borisht', 301, '/fiset/borisht'],
  ['/figurat/', 301, '/figurat'], ['/figurat/naum-veqilharxhi/', 301, '/figurat/naum-veqilharxhi'], ['/harta/', 301, '/harta'], ['/lagjet/borisht/', 301, '/lagjet/borisht'],
  ['/Figurat', 301, '/figurat'], ['/FIGURAT/Naum-Veqilharxhi', 301, '/figurat/naum-veqilharxhi'], ['/figurat/Naum-Veqilharxhi', 301, '/figurat/naum-veqilharxhi'], ['/figurat/Naum%20Veqilharxhi', 301, '/figurat/naum-veqilharxhi'],
  ['/lagjet/Borisht', 301, '/lagjet/borisht'], ['/Lagjet/borisht/', 301, '/lagjet/borisht'], ['/HARTA', 301, '/harta'], ['/kishat/Kisha%20e%20Sh%C3%ABn%20Minait', 301, '/kishat/kisha-e-shen-minait'], ['/p%C3%ABrrenjt%C3%AB', 301, '/perrenjte'],
  ['/objektet/borisht', 301, '/lagjet/borisht'], ['/figurat/fg-naum/', 301, '/figurat/naum-veqilharxhi'], ['/Lajme/', 301, '/arkivi'], ['/fiset/Borisht/', 301, '/fiset/borisht'],
  ['/figura', 404], ['/figurat/nuk-ekziston', 404], ['/lagjet/nuk-ekziston', 404], ['/xyz', 404], ['/figurat/naum-veqilharxhi/tepër', 404], ['/?lloji=figures&id=nuk-ekziston', 404],
  ['//Harta', 404], ['//figurat/', 404], ['/%2FHarta', 404], ['/%5CHarta', 404]
];
export async function moves(base) {
  const bad = [];
  for (const [from, code, to] of MOVES) {
    const reply = await ask(base + from.replace(/[^\x00-\x7f]/g, encodeURIComponent)), got = reply.to;
    if (reply.status !== code && !(code === 301 && reply.status === 308) || to && got !== to) { bad.push(`${from}  ${reply.status} ${got || ''}  (pritej ${code} ${to || ''})`); continue; }
    if (got && !/^\/(?![/\\])/.test(got)) { bad.push(from + '  del nga faqja: ' + got); continue; }
    if (got) { const next = await ask(base + got); if (next.status !== 200) bad.push(`${from}  ridrejtim i dytë: ${next.status} ${next.to}`); }
    if (code === 404 && !/^\/(?:\/|%)/.test(from) && !/<title>/.test(reply.text)) bad.push(from + '  404 pa faqe');
  }
  return bad;
}
async function serve(work) {
  if (process.env.BASE) return work(process.env.BASE);
  const port = process.env.PORT || '5518', child = spawn(process.execPath, [join(root, 'prova/server.mjs')], {env:{...process.env, PORT:port}, stdio:['ignore', 'pipe', 'inherit']});
  try { await new Promise((done, stop) => { child.stdout.once('data', done); child.once('exit', code => stop(Error('Serveri i provës u mbyll: ' + code))); }); return await work('http://localhost:' + port); }
  finally { child.kill(); }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await serve(async base => {
  const {found, pages, hidden, lengths, dated} = await audit(base), every = process.argv.includes('--te-gjitha'), wrong = await moves(base);
  if (wrong.length) found.set('ridrejtimet dhe 404', wrong);
  for (const [check, list] of found) { console.log(`✗ ${check}: ${list.length}`); for (const line of every ? list : list.slice(0, 5)) console.log('    ' + line); }
  lengths.sort((a, b) => a - b);
  console.log(`${pages} adresa, ${dated} me datë, ${hidden} zëra të fshehur, ${MOVES.length} ridrejtime; përshkrimi ${lengths[0]}–${lengths.at(-1)} shkronja, mesatarja ${lengths[lengths.length >> 1]}; ${found.size} kontrolle me gjetje.`);
  if (found.size) process.exitCode = 1;
});
