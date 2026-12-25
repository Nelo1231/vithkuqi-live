// Adresat e pastra, pamja e ndarjes, sitemap-i dhe faqja 404. Rregullat e adresave janë te assets/js/adresat.js.
import './dritare.mjs';
import '../assets/js/titujt.js';
import '../assets/js/adresat.js';
import '../data/redaksia/lagjet.js';
import '../data/redaksia/figurat.js';
import '../assets/js/redaksia.js';
import {posts, externalVisit, excludedVisitIds} from './instagram.mjs';

const A = globalThis.VKAdresa;
const SECTION = {daily:'sot',music:'muzika',articles:'artikuj',books:'artikuj',news:'lajme',materials:'materiale',figures:'figurat',media:'lajme',post:'lajme'};
const LABEL = {Lagje:'Lagje',Kisha:'Kishë',Manastire:'Manastir',Kroje:'Krua',Ura:'Urë',Toponime:'Toponim',Objekte:'Objekt',HEC:'Hidrocentral',Fshat:'Fshat',Shtigje:'Shteg'};
const PAGE = {
  lajme:['Arkivi i Vithkuqit','Kronika, fotografi dhe video nga Vithkuqi, sipas temës dhe datës.'],
  foto:['Foto nga Vithkuqi','Fotografi nga fshati, kishat, lagjet dhe natyra e Vithkuqit.'],
  video:['Video dhe Reels nga Vithkuqi','Video të shkurtra dhe kronika filmike nga fshati, kishat dhe natyra e Vithkuqit.'],
  artikuj:['Libra dhe artikuj për Vithkuqin','Botime, artikuj dhe studime për historinë, gjuhën dhe trashëgiminë e Vithkuqit.'],
  kishat:['Kishat e Vithkuqit në 3D','Prezantime interaktive për arkitekturën, afresket dhe historinë e kishave.'],
  materiale:['Postera dhe broshura për Vithkuqin','Postera, fletëpalosje dhe studime për kishat, manastiret dhe figurat e Vithkuqit.'],
  alfabeti:['Alfabeti i Vithkuqit','Shkronjat e Naum Veqilharxhit, Ëvetari i vitit 1844 dhe mjeti për të shkruar me këtë alfabet.'],
  figurat:['Figurat e shquara të Vithkuqit','Njerëz të lindur në Vithkuq, familje me rrënjë këtu dhe figura që i shërbyen fshatit.'],
  muzeu:['Muzeu digjital i Vithkuqit','Sallat dhe objektet e muzeut digjital të Vithkuqit.'],
  fjalori:['Fjalori i Vithkuqit','Fjalë të së folmes së Vithkuqit me kuptimin dhe përdorimin e tyre.'],
  diaspora:['Vithkuqarët në botë','Vende ku vithkuqarët lanë gjurmë.'],
  forumi:['Agoraja e Vithkuqit','Hapësira e bashkëbisedimit për Vithkuqin.'],
  investime:['Investime në Vithkuq','Thirrje për investim dhe pasqyra e tyre.'],
  promovim:['Prodhuar dhe ofruar në Vithkuq','Prodhime dhe shërbime nga Vithkuqi.'],
  koha:['Vithkuqi në kohë','Kronologjia dhe harta e Vithkuqit: data, vende, kisha dhe figura, secila me burimin e vet.']
};
const PLACE_PAGE = {Lagje:'Lagjet e Vithkuqit',Kisha:'Kishat e Vithkuqit',Manastire:'Manastiret e Vithkuqit',Kroje:'Krojet dhe burimet e Vithkuqit',
  Ura:'Urat e Vithkuqit',Toponime:'Toponimet e Vithkuqit',Objekte:'Objekte në Vithkuq',HEC:'Hidrocentralet e Vithkuqit',Fshat:'Fshatrat e njësisë së Vithkuqit',
  'Përrenj':'Përrenjtë e Vithkuqit',Lumenj:'Lumenjtë pranë Vithkuqit',Liqene:'Liqenet pranë Vithkuqit','Rezervuarë':'Rezervuarët pranë Vithkuqit',Shtigje:'Rrugët dhe shtigjet e Vithkuqit'};
const SAMPLE = /^\s*Shembull\s*:|\b(lajm|tekst|numri|foto|video|kartë|artikull|libër|pyetje|përgjigje|debat|thirrje|projekt|promovim)\s+shembull\b/i;
const TEXT = ['title','name','headline','short','summary','excerpt','description','lead','body','caption'];
export const visible = p => !!p && !p.private && !p.draft && !p.prit && (!p.visibility || p.visibility === 'Publikuar') &&
  (!p.publishAt || Date.parse(p.publishAt) <= Date.now()) && !TEXT.some(key => p[key] && SAMPLE.test(String(p[key])));
// Tekst i thjeshtë për kokën e faqes: pa etiketa, shenja formatimi dhe adresa. Rreshtat e veçantë ndahen me "·".
const plain = text => String(text || '').replace(/<[^>]*>/g, ' ').replace(/^#{1,4} /gm, '').replace(/#+[\p{L}\p{N}_]*/gu, ' ').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ')
  .replace(/^[\s•·–—-]+/gm, '').replace(/([\p{L}\p{N}"”»)])[ \t]*\n\s*(?=[\p{Lu}\p{N}"“«])/gu, '$1 · ').replace(/\s+/g, ' ').replace(/ ([.,;:!?])(?=\s|$)/g, '$1').trim();
const clean = (text, size) => {
  const flat = plain(text);
  if (flat.length <= size) return flat;
  const cut = flat.slice(0, size).replace(/\s+\S*$/, '').replace(/[\s,;:·–—-]+$/, '');
  return /[.!?…]$/.test(cut) ? cut : cut + '…';
};
const MONTH = ['janar','shkurt','mars','prill','maj','qershor','korrik','gusht','shtator','tetor','nëntor','dhjetor'];
const spoken = value => { const [year, month, date] = A.day(value).split('-').map(Number); return date ? date + ' ' + MONTH[month - 1] + ' ' + year : ''; };
// "1891", "03.06.1943" ose "6 dhjetor 1797" bëhen data; "rreth 1770" dhe "shek. XV" mbeten vetëm në tekst.
const exact = value => {
  const text = String(value || '').trim(), [, date, month, year] = /^(\d{1,2}) (\p{L}+) (\d{4})$/u.exec(text) || [], at = MONTH.indexOf(month) + 1;
  return /^\d{4}$/.test(text) ? text : at ? `${year}-${String(at).padStart(2, '0')}-${date.padStart(2, '0')}` : A.day(text);
};
// "Autori · Redaksia" → personi dhe redaksia, secili më vete.
const signed = value => String(value || '').split(' · ').filter(part => part && !/^(?:sipas|prezantim)/i.test(part)).flatMap(part => part === 'Redaksia' ? {'@type':'Organization', name:'Redaksia e Vithkuqi___'} : part.split(', ').map(name => ({'@type':'Person', name})));
// Një tekst shumë i shkurtër merr titullin, autorin e fotos dhe datën, që pamja e ndarjes të tregojë për çfarë është.
const summary = (text, title, ...rest) => {
  const short = clean(text, 200);
  if (short.length >= 60) return short;
  const same = value => A.slug(value).replaceAll('-', ''), parts = same(short).startsWith(same(title)) ? [short] : [title, short];
  return clean([...parts, ...rest].filter(Boolean).map(part => part.replace(/[\s.…]+$/, '')).join(' · '), 199) + '.';
};
// "Urat e Vithkuqit në hartën interaktive: Ura e Zotos, Ura e Liasit dhe 6 të tjera."
const naming = (start, names) => {
  let shown = 0, size = start.length + 20;
  while (shown < names.length && size + names[shown].length + 2 <= 195) size += names[shown++].length + 2;
  const rest = names.length - shown, list = names.slice(0, rest ? shown : -1).join(', ');
  return start + (names.length ? ': ' + [list, rest ? rest + (rest === 1 ? ' tjetër' : ' të tjera') : names.at(-1)].filter(Boolean).join(' dhe ') : '') + '.';
};
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Skedarët e të dhënave lexohen një herë për çdo botim: çelësi është ETag-u i tyre.
const memo = new Map();
async function data(env, url, path, read) {
  const reply = await env.ASSETS.fetch(new Request(new URL(path, url)));
  if (!reply.ok) throw Error('Mungon ' + path);
  const tag = reply.headers.get('etag'), saved = memo.get(path);
  if (tag && saved?.tag === tag) { await reply.body?.cancel(); return saved.value; }
  const value = read(await reply.text());
  memo.set(path, {tag, value});
  return value;
}
const object = text => JSON.parse(text.slice(text.indexOf('{', text.indexOf('window.')), text.lastIndexOf('}') + 1));
const database = (env, url) => data(env, url, '/assets/js/data.js', text => { const db = object(text); globalThis.VKEditorial?.merge(db); return db; });
// Tekstet shqip të posterave dhe fletëpalosjeve: te data.js ato kanë vetëm formatin dhe autorin.
const sheets = (env, url) => data(env, url, '/data/materiale.json', text => new Map(JSON.parse(text).map(m => [m.id, (m.tekst?.sq || []).flatMap(part => part.p || [])])));
// Paragrafi i parë në prozë i një posteri ose fletëpalosjeje: himnet kapërcehen. Dokumentet e reja nga paneli e kanë tekstin te materialData.
async function sheetText(row, env, url) {
  if (row?.tekst) return (await sheets(env, url)).get(row.tekst)?.find(part => part.length >= 60 && !/\n.*\n/.test(part)) || '';
  const raw = (row?.materialData?.rawText || []).flatMap(part => part.p || []).map(part => String(part).replace(/\s+/g, ' '));
  return raw.find(part => part.length >= 60) || raw.join(' ');
}
const atlas = (env, url) => data(env, url, '/assets/atlas/vendet.js', object);

const open = (db, section) => !['Fshehur','Së shpejti'].includes(section === 'muzeu' ? db.settings.museumStatus : section === 'forumi' ? db.settings.forumStatus || 'Fshehur' : db.settings['section_' + section]);
async function postRows(request, env, ctx, db) {
  const url = new URL(request.url), ig = db.ig || {}, hidden = new Set(String(env.IG_HIDDEN || '').split(',').map(id => id.trim()));
  const base = await env.ASSETS.fetch(new Request(new URL('/data/postime.json', url)));
  const source = [...(ig.custom || []), ...await (await posts(new Request(new URL('/data/postime.json', url)), env, base, ctx)).json()];
  const seen = new Set(), rows = [];
  for (const p of source) {
    const o = Object.hasOwn(ig.ov || {}, p?.id) ? ig.ov[p.id] : {};
    if (!p?.id || seen.has(p.id) || excludedVisitIds.has(p.id) || hidden.has(p.id) || (ig.del || []).includes(p.id) || externalVisit(p, o)) continue;
    seen.add(p.id);
    const media = Array.isArray(o.media) ? o.media : (p.m || []).filter(x => x && (x.s || x.v));
    const row = {id:p.id, date:o.date ?? p.data ?? '', caption:o.caption ?? p.tekst ?? '', customTitle:o.customTitle || p.customTitle || '', mine:true, source:p.burimi,
      is_video:media.some(x => x.t === 'vid' && x.v) || !!(o.is_video ?? p.video), private:o.private ?? p.private, draft:o.draft ?? p.draft, prit:p.prit && !(ig.ok || []).includes(p.id),
      visibility:o.visibility || p.visibility, publishAt:o.publishAt ?? p.publishAt, photos:media.length ? media.map(x => x.s) : p.galeri || [], thumb:o.thumb || p.foto || p.mini};
    if (!visible(row)) continue;
    const parsed = globalThis.VKTitujt.parse(row);
    rows.push({...row, title:parsed.title, body:parsed.body, credit:/^(?:Foto|Video): /.test(parsed.autoCitimi) ? parsed.autoCitimi.split(' · ')[0] : ''});
  }
  return rows;
}
const rowsFor = async (kind, request, env, ctx, db) => !open(db, SECTION[kind]) ? [] : kind === 'post' ? postRows(request, env, ctx, db) : (db[kind] || []).filter(visible);
function points(db, map) {
  const edits = db.atlasEdits || [], ids = new Set(edits.map(e => e.id));
  const key = p => p.id || 'p-' + p.u + '-' + p.v;
  return [...edits.filter(e => !e.deleted), ...map.points.filter(p => !ids.has(key(p))), ...map.villages.map(v => ({...v, cat:'Fshat'})), ...A.trails(db)];
}
const image = (candidates, url) => {
  for (const src of candidates) {
    if (typeof src !== 'string' || !src) continue;
    try {
      const u = new URL(src, HOME), mirror = u.origin === 'https://nelo1231.github.io' && u.pathname.startsWith('/vithkuqi-live/');
      if (u.protocol === 'https:' && /\.(cdninstagram\.com|fbcdn\.net)$/.test(u.hostname)) return u.href;
      if ((mirror || OWN.has(u.origin) || u.origin === url.origin) && /\.(webp|avif|png|jpe?g|gif)$/i.test(u.pathname)) return HOME.origin + u.pathname.slice(mirror ? 14 : 0);
    } catch {}
  }
  return HOME.origin + '/assets/img/share.jpg';
};
export const HOME = new URL('https://vithkuqi.com/');
const site = () => HOME;
// Kopjet e tjera të faqes (adresa e vjetër Workers, GitHub Pages) tregojnë të njëjtat skedarë.
const OWN = new Set([HOME.origin, 'https://www.vithkuqi.com', 'https://www.vithkuqi.workers.dev', 'https://vithkuqi.workers.dev']);

// Përmasat e kopertinës lexohen nga fillimi i skedarit, që rrjetet ta shfaqin foton që në ndarjen e parë.
const measured = new Map();
function dimensions(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), word = (at, size = 4) => String.fromCharCode(...b.subarray(at, at + size));
  if (word(1, 3) === 'PNG') return [v.getUint32(16), v.getUint32(20)];
  if (word(8) === 'WEBP') {
    if (word(12) === 'VP8X') return [1 + b[24] + b[25] * 256 + b[26] * 65536, 1 + b[27] + b[28] * 256 + b[29] * 65536];
    if (word(12) === 'VP8L') { const bits = v.getUint32(21, true); return [1 + (bits & 16383), 1 + (bits >> 14 & 16383)]; }
    return [v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383];
  }
  if (v.getUint16(0) !== 0xFFD8) return null;
  for (let at = 2; at + 9 < b.length; at += 2 + v.getUint16(at + 2)) {
    if (b[at] !== 0xFF) return null;
    if (b[at + 1] >= 0xC0 && b[at + 1] <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(b[at + 1])) return [v.getUint16(at + 7), v.getUint16(at + 5)];
  }
  return null;
}
async function coverSize(link, env, url) {
  if (new URL(link).origin !== HOME.origin) return null;
  const path = new URL(link).pathname;
  if (!measured.has(path)) try {
    const reply = await env.ASSETS.fetch(new Request(new URL(path, url), {headers:{Range:'bytes=0-65535'}}));
    if (!reply.ok) { await reply.body?.cancel(); return null; }
    const reader = reply.body.getReader(), head = new Uint8Array(65536); let size = 0;
    while (size < head.length) { const {done, value} = await reader.read(); if (done) break; const part = value.subarray(0, head.length - size); head.set(part, size); size += part.length; }
    await reader.cancel(); measured.set(path, dimensions(head.subarray(0, size)));
  } catch { return null; }
  return measured.get(path);
}

// Adresa që ndryshuan kur dy postime morën titullin e vërtetë: lidhja e vjetër çon te i njëjti postim.
const RENAMED = {'anest-shore8':'cooun1bolwo', 'pamje-nga-kanionet-e-osumit-2023-06-25':'ct6l5uemfdo'};
async function describe(route, request, env, ctx) {
  const url = new URL(request.url), db = await database(env, url);
  if (route.kind) {
    const rows = await rowsFor(route.kind, request, env, ctx, db), index = A.index(route.kind, rows), found = index.find(route.slug) || (route.kind === 'post' && index.find(RENAMED[route.slug] || ''));
    if (!found) return null;
    const row = found.row, path = '/' + A.ITEMS[route.kind] + '/' + found.slug;
    if (found.slug !== route.slug || route.old) return {redirect:path + (route.photo ? '?foto=' + route.photo : '')};
    const photo = Number(url.searchParams.get('foto')) || 0, parent = A.PARENT[route.kind];
    const sheet = route.kind === 'materials' ? await sheetText(row, env, url) : '';
    const text = row.short || row.excerpt || row.summary || (sheet && clean(sheet, 150) + ' · ' + String(row.about || row.kind).split(' · ').slice(0, 2).join(', ')) || (route.kind === 'materials' && row.pdf && row.description) || row.about || row.description || row.body || row.bio || (route.kind === 'post' ? '' : row.caption);
    const title = clean(row.title || row.name, 110), description = summary(text || (route.kind === 'post' ? '' : [row.role || row.author || row.kind, row.year].filter(Boolean).join(' · ')), title, row.credit, route.kind === 'post' && spoken(row.date), 'Nga arkivi digjital i Vithkuqit');
    // Shumë kronika kanë të njëjtin titull: titulli i dritares merr datën, dhe numrin kur edhe data është e njëjtë. Titulli i ndarjes mbetet ai i zërit.
    const same = route.kind === 'post' ? rows.filter(p => p.title === row.title) : [], twins = same.filter(p => A.day(p.date) === A.day(row.date)).map(p => String(p.id)).sort();
    const tab = route.kind === 'post' ? [title + (twins.length > 1 ? ' (' + (twins.indexOf(String(row.id)) + 1) + ')' : ''), (title.length <= 70 || same.length > 1) && spoken(row.date)].filter(Boolean).join(' · ') : route.kind === 'materials' ? title + ' · ' + (row.kind === 'Studime në PDF' ? 'Studim në PDF' : row.kind || 'Dokument') : title;
    const cover = image([row.photos?.[photo]?.src ?? row.photos?.[photo], row.portrait, row.cover, row.image, row.photo, row.thumb, row.attachments?.[0]?.image], url);
    const type = {figures:'Person',books:'Book',articles:'Article',news:'NewsArticle'}[route.kind] || 'CreativeWork';
    const facts = {'@type':type, name:title, description, image:cover};
    if (type === 'Person') { const born = exact(row.born), died = exact(row.died); if (born) facts.birthDate = born; if (died) facts.deathDate = died; }
    else { if (/Article$/.test(type)) facts.headline = title; const authors = signed(row.author); if (authors.length) facts.author = authors; const date = A.day(row.date) || (/^\d{4}$/.test(row.year) ? row.year : ''); if (date) facts.datePublished = date; }
    return {path, title, tab, description, image:cover, facts, type:type === 'Person' ? 'profile' : 'article', full:clean(row.bio || row.body || text, 1800),
      parent:parent && PAGE[parent] ? [PAGE[parent][0], '/' + A.PAGES[parent]] : null,
      query:{...(parent ? {faqja:parent} : {}), lloji:route.kind, id:String(row.id)}};
  }
  if (route.cat) {
    const map = await atlas(env, url), list = points(db, map);
    if (!route.slug) return PLACE_PAGE[route.cat] ? {path:route.path, title:PLACE_PAGE[route.cat], description:naming(PLACE_PAGE[route.cat] + ' në hartën interaktive', list.filter(p => p.cat === route.cat).map(p => p.name)), query:{kategoria:route.cat}, noindex:!list.some(p => p.cat === route.cat)} : null;
    const point = A.placeIndex(list).find(route.cat, route.slug);
    if (!point) {
      // Një vend që ka ndërruar kategori ose emër gjendet me emrin e tij tjetër.
      const moved = list.find(p => A.PLACES[p.cat] && [p.slug, A.slug(p.name), A.slug(p.alias)].includes(route.slug));
      return moved ? {redirect:'/' + A.PLACES[moved.cat] + '/' + A.slug(moved.name)} : null;
    }
    const quarter = db.quarters?.[point.alias || point.name] || db.quarters?.[point.name];
    const material = (db.materials || []).find(m => point.slug && visible(m) && ['poster-', 'broshure-'].some(prefix => m.id === prefix + point.slug));
    const history = (route.cat === 'Shtigje' ? point.notes : point.history) || quarter?.history || await sheetText(material, env, url);
    const label = route.cat === 'Shtigje' && point.kind !== 'trail' ? 'Rrugë' : LABEL[route.cat] || 'Vend';
    const kind = new RegExp('(?:^| )(?:' + label + '|Kisha|Manastiri|Kroi|Burimi|Ura|Hidrocentrali|Lagjja) ', 'i').test(point.name + ' ') ? '' : ', ' + label.toLowerCase();
    const description = summary(history, point.name + kind, 'Vendndodhja në hartën interaktive të Vithkuqit'), cover = image([point.photos?.[0]?.src, quarter?.photos?.[0]?.src, material?.cover], url);
    return {path:route.path, title:point.name + ' · ' + (route.cat === 'Fshat' ? 'Njësia e Vithkuqit' : 'Vithkuq'), description, image:cover, type:'article', full:clean(history, 1800),
      facts:{'@type':'Place', name:point.name, description, image:cover}, parent:[PLACE_PAGE[route.cat], '/' + A.PLACES[route.cat]], query:{vendi:point.name}};
  }
  if (route.page) return {path:route.path, title:PAGE[route.page][0], description:PAGE[route.page][1], query:{faqja:route.page}, noindex:!open(db, route.page)};
  if (route.file === 'harta') return {path:'/harta', title:'Atlasi i Vithkuqit · Harta interaktive', description:'Lagjet, kishat, manastiret, krojet, urat dhe toponimet e Vithkuqit në hartë, me reliev dhe pamje 3D.', query:{}};
  if (route.file === 'fiset') return {path:'/fiset', title:'Fiset Vithkuqare', description:'Historia familjare e Vithkuqit.', query:{}, noindex:true};
  return {path:'/', title:'Vithkuqi___', description:'Historia, harta interaktive, arkivi i fotove, figurat e shquara dhe alfabeti i Vithkuqit, në malësinë e Korçës.', query:{}, noindex:url.searchParams.has('kerko')};
}

export const secure = headers => {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), payment=(), usb=()');
  headers.set('Strict-Transport-Security', 'max-age=31536000');
  return headers;
};
const htmlHeaders = () => secure(new Headers({'Content-Type':'text/html; charset=UTF-8', 'Cache-Control':'public, max-age=0, must-revalidate'}));

function dress(html, meta, home) {
  const link = home.origin + meta.path, cover = meta.image || home.origin + '/assets/img/share.jpg', shared = meta.share || cover;
  const og = {'og:type':meta.type || 'website', 'og:site_name':'Vithkuqi___', 'og:locale':'sq_AL', 'og:title':meta.title, 'og:description':meta.description, 'og:image':shared, ...(meta.size ? {'og:image:width':meta.size[0], 'og:image:height':meta.size[1]} : {}), 'og:image:alt':meta.title, 'og:url':link};
  const twitter = {'twitter:card':'summary_large_image', 'twitter:title':meta.title, 'twitter:description':meta.description, 'twitter:image':shared, 'twitter:image:alt':meta.title};
  const crumbs = [['Vithkuqi___', '/'], ...(meta.parent ? [meta.parent] : []), ...(meta.path === '/' ? [] : [[meta.title, meta.path]])];
  const graph = [{'@type':'BreadcrumbList', itemListElement:crumbs.map(([name, path], i) => ({'@type':'ListItem', position:i + 1, name, item:home.origin + path}))},
    ...(meta.facts ? [{...meta.facts, image:cover, url:link}] : meta.path === '/' ? [{'@type':'WebSite', name:'Vithkuqi___', url:link, inLanguage:'sq'}] : [])];
  const tags = [
    `<meta name="vk-adresa" content="${esc(new URLSearchParams(meta.query))}">`, `<link rel="canonical" href="${esc(link)}">`, meta.noindex ? '<meta name="robots" content="noindex">' : '',
    `<meta name="description" content="${esc(meta.description)}">`,
    ...Object.entries(og).map(([key, value]) => `<meta property="${key}" content="${esc(value)}">`), ...Object.entries(twitter).map(([key, value]) => `<meta name="${key}" content="${esc(value)}">`),
    `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org', '@graph':graph}).replaceAll('<', '\\u003c')}</script>`].filter(Boolean).join('\n');
  const title = meta.path === '/' ? meta.title : (meta.tab || meta.title) + ' · Vithkuqi___';
  const full = meta.full ? `<noscript><article><h1>${esc(meta.title)}</h1><p>${esc(meta.full)}</p></article></noscript>` : '';
  let page = html.replace(/<meta (?:property="og:|name="(?:twitter:|robots"))[^>]+>\s*/g, '').replace(/<meta name="description"[^>]*>\s*/, '').replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>\n${tags}`).replace(/<\/body>/, () => full + '</body>');
  // Lidhjet e shkruara në HTML marrin adresën e pastër, që edhe kërkuesit të ndjekin atë.
  page = page.replace(/href="(index|harta|fiset)\.html(?:\?(faqja|kategoria)=([^"&#]+))?(#[^"]*)?"/g, (whole, file, key, value, hash = '') => {
    const name = value && decodeURIComponent(value), to = key === 'faqja' ? A.PAGES[name] : key ? A.PLACES[name] : file === 'index' ? '' : file;
    return to === undefined ? whole : `href="/${to}${hash}"`;
  });
  // Lidhjet relative lexohen gjithmonë nga rrënja: edhe kur vizitori nis nga kreu, një dritare e bën adresën /figurat/….
  page = page.replace("base-uri 'none'", "base-uri 'self'").replace(/<head>/, '<head>\n<base href="/">');
  return page;
}
export async function notFound(request, env) {
  const headers = secure(new Headers({'Cache-Control':'no-store'}));
  if (!/text\/html/.test(request.headers.get('Accept') || '')) return new Response(null, {status:404, headers});
  const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
  if (!page.ok) return new Response(null, {status:404, headers});
  headers.set('Content-Type', 'text/html; charset=UTF-8');
  return new Response((await page.text()).replaceAll('/vithkuqi-live/', '/'), {status:404, headers});
}
const move = (to, status = 301) => new Response(null, {status, headers:secure(new Headers({Location:to, 'Cache-Control':'public, max-age=3600'}))});

// Lidhjet e vjetra (?faqja=, ?lloji=&id=, harta.html?vendi=) çojnë te adresa e re.
async function legacy(url, path, request, env, ctx) {
  const q = new URLSearchParams(url.search), rest = to => { const tail = q.toString(); return to + (tail ? '?' + tail : ''); };
  if (path === '/' || path === '/index.html') {
    const kind = q.get('lloji') || (q.get('faqja') === 'materiale' && q.has('id') ? 'materials' : '');
    if (q.has('id') && Object.hasOwn(A.ITEMS, kind)) {
      const found = A.index(kind, await rowsFor(kind, request, env, ctx, await database(env, url))).find(q.get('id'));
      if (!found) return notFound(request, env);
      for (const key of ['lloji', 'id', 'faqja']) q.delete(key);
      if (q.get('foto') === '0') q.delete('foto');
      return move(rest('/' + A.ITEMS[kind] + '/' + found.slug));
    }
    const page = q.get('faqja') === 'biblioteka' ? 'artikuj' : q.get('faqja');
    if (Object.hasOwn(A.PAGES, page || '')) { q.delete('faqja'); return move(rest('/' + A.PAGES[page])); }
    return path === '/index.html' ? move(rest('/')) : null;
  }
  if (path === '/harta' || path === '/harta.html') {
    if (q.has('panel')) return path === '/harta.html' ? move(rest('/harta'), 307) : null;
    if (q.has('vendi')) {
      const name = A.slug(q.get('vendi')), db = await database(env, url), list = points(db, await atlas(env, url)).filter(p => A.PLACES[p.cat]);
      const point = list.find(p => p.slug === q.get('vendi') || A.slug(p.name) === name || A.slug(p.alias) === name) || (name && list.find(p => A.slug(p.name).startsWith(name)));
      if (point) { q.delete('vendi'); q.delete('kategoria'); return move(rest('/' + A.PLACES[point.cat] + '/' + A.slug(point.name))); }
    } else if (Object.hasOwn(A.PLACES, q.get('kategoria') || '')) { const cat = q.get('kategoria'); q.delete('kategoria'); return move(rest('/' + A.PLACES[cat])); }
    return path === '/harta.html' ? move(rest('/harta')) : null;
  }
  if (path !== '/fiset' && path !== '/fiset.html') return null;
  if (q.has('lagjja')) { const name = A.slug(q.get('lagjja')); q.delete('lagjja'); return move(rest('/fiset' + (name ? '/' + name : ''))); }
  return path === '/fiset.html' ? move(rest('/fiset')) : null;
}

export async function sitemap(request, env, ctx) {
  const url = new URL(request.url), home = site(url, env), db = await database(env, url), map = await atlas(env, url), rows = [['/'], ['/harta']];
  for (const page of Object.keys(A.PAGES)) if (open(db, page) && !['kishat','investime','promovim'].includes(page)) rows.push(['/' + A.PAGES[page]]);
  for (const [section, kind] of [['kishat','churches'],['investime','investments'],['promovim','promos']]) if (open(db, section) && (db[kind] || []).some(visible)) rows.push(['/' + A.PAGES[section]]);
  for (const kind of Object.keys(A.ITEMS)) {
    const list = await rowsFor(kind, request, env, ctx, db), index = A.index(kind, list);
    for (const row of list) rows.push(['/' + A.ITEMS[kind] + '/' + index.byId.get(String(row.id)), A.day(row.date)]);
  }
  const places = A.placeIndex(points(db, map)).all();
  for (const path of new Set(places.map(([key]) => key.split('/')[0]))) rows.push(['/' + path]);
  for (const [key] of places) rows.push(['/' + key]);
  const today = new Date().toISOString().slice(0, 10);
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    rows.map(([path, date]) => `<url><loc>${esc(home.origin + path)}</loc>${date && date <= today ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>\n';
  return new Response(body, {headers:secure(new Headers({'Content-Type':'application/xml; charset=UTF-8', 'Cache-Control':'public, max-age=3600'}))});
}
export const robots = (request, env) => new Response(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /parts/\n\nSitemap: ${site(new URL(request.url), env).origin}/sitemap.xml\n`,
  {headers:secure(new Headers({'Content-Type':'text/plain; charset=UTF-8', 'Cache-Control':'public, max-age=3600'}))});

// Kthen faqen HTML për një adresë, ose null kur kërkesa është për një skedar.
export async function page(request, env, ctx, path) {
  const url = new URL(request.url), document = /^\/(?:index|harta|fiset)\.html$/.test(path);
  // Kopja për lexim pa internet kërkon skedarin vetë, pa ridrejtim.
  if (document && (request.headers.get('Sec-Fetch-Mode') || 'navigate') !== 'navigate') return env.ASSETS.fetch(new Request(new URL(path === '/index.html' ? '/' : path.slice(0, -5), url)));
  const old = await legacy(url, path.replace(/(.)\/+$/, '$1'), request, env, ctx);
  if (old) return old;
  const route = A.parse(path);
  if (!route) return tidied(request, env, ctx, path);
  if (route.redirect) return move(route.redirect + url.search);
  if (route.slug && route.file === 'fiset' && path !== '/fiset/' + A.slug(route.slug)) return move('/fiset/' + A.slug(route.slug) + url.search);
  if (route.slug && route.file === 'fiset') return shellPage(request, env, url, route, {path:'/fiset', title:'Fiset Vithkuqare', description:'Regjistri familjar i Vithkuqit: fiset, brezat dhe lagjet.', query:{lagjja:route.slug}, noindex:true});
  const meta = await describe(route, request, env, ctx);
  if (!meta) return await tidied(request, env, ctx, path) || notFound(request, env);
  if (meta.redirect) return move(meta.redirect + (meta.redirect.includes('?') ? '' : url.search));
  if (path.length > 1 && path.endsWith('/')) return move(route.path + url.search);
  return shellPage(request, env, url, route, meta);
}
// Shkronja të mëdha, theksa ose hapësira (/Figurat, /lagjet/Rëmenj): një ridrejtim i vetëm te adresa e pastër.
async function tidied(request, env, ctx, path) {
  const tidy = path.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_]+/g, '-').replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
  if (tidy === path || path.includes('.') || !A.parse(tidy)) return null;
  const next = await page(request, env, ctx, tidy);
  return next?.status === 200 ? move(tidy + new URL(request.url).search) : next;
}
// Fotot mbi 580 KB ndahen me kopjen e tyre të lehtë: WhatsApp nuk i shfaq ndryshe (shih prova/fotot.mjs).
const copies = (env, url) => data(env, url, '/data/fotot.js', object);
async function lighter(link, env, url) {
  const path = link && new URL(link).origin === HOME.origin ? decodeURIComponent(new URL(link).pathname).slice(1) : '', table = path && await copies(env, url).catch(() => null);
  const row = table && Object.hasOwn(table, path) ? table[path] : null;
  return row?.[5] ? `${HOME.origin}/assets/foto/${row[2]}-${row[5]}.webp` : link;
}
// A ka ballina postime të 24 orëve të fundit? Rregulli i saktë është te sot.js; këtu mjafton një shenjë para se të vijnë skriptet.
async function posted(env, url) {
  const db = await database(env, url), now = Date.now();
  return ['Fshehur', 'Së shpejti'].includes(db.settings?.section_sot) ? false : (db.daily || []).some(p => {
    const start = Date.parse(p?.publishAt || p?.publishedAt || p?.date);
    return start <= now && now < start + 864e5 && !p.private && !p.draft && (p.visibility || 'Publikuar') === 'Publikuar';
  });
}
async function shellPage(request, env, url, route, meta) {
  const shell = await env.ASSETS.fetch(new Request(new URL(route.file === 'index' ? '/' : '/' + route.file, url)));
  if (!shell.ok) return shell;
  if (request.method === 'HEAD') return new Response(null, {headers:htmlHeaders()});
  meta.share = await lighter(meta.image, env, url);
  meta.size = await coverSize(meta.share || HOME.origin + '/assets/img/share.jpg', env, url);
  const today = meta.path === '/' && await posted(env, url).catch(() => false), html = dress(await shell.text(), meta, site(url, env));
  return new Response(today ? html.replace('<html ', '<html data-sot ') : html, {headers:htmlHeaders()});
}
