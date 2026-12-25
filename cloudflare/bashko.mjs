// Bashkon skedarët burimorë CSS/JS te bundle-t dhe vendos shenjat e versionit në faqe.
//   node cloudflare/bashko.mjs              ndërton (pas çdo ndryshimi te assets/js ose assets/css)
//   node cloudflare/bashko.mjs --kontrollo  tregon vetëm nëse diçka është e vjetër ose e redaktuar me dorë
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const js = (...names) => names.map(name => name.includes('/') ? name : `assets/js/${name}.js`);
const css = (...names) => names.map(name => `assets/css/${name.includes('.') ? name : name + '.css'}`);

// Renditja ka rëndësi: skedarët janë skripte klasike dhe disa presin objektet e atyre para tyre.
export const BUNDLES = {
  'assets/css/faqja.bundle.css': css('fontet', 'style', 'moti', 'kronika', 'vithkuq', 'gjuha', 'libra', 'sot', 'muzika', 'leximi', 'fluid', 'qelq', 'turi',
    'lundrimi', 'levizja', 'ballina', 'shpernda', 'shpernda-postime', 'vendet', 'ritmi', 'rete', 'koha', 'krahaso', 'kerko', 'galeri-vk', 'paleta.css#baza'),
  'assets/css/harta.bundle.css': ['assets/leaflet/leaflet.css', ...css('fontet', 'harta', 'gjuha', 'fluid', 'rete', 'lundrimi', 'levizja', 'leximi', 'paleta.css#baza')],
  'assets/css/paletat.bundle.css': css('paleta.css#tjera'), // paleta-init.js e merr vetëm kur zgjidhet një paletë tjetër
  'assets/js/faqja-koka.bundle.js': js('adresat', 'dielli', 'paleta-init', 'nisja'),
  'assets/js/faqja-hyrje.bundle.js': js('emertimet', 'gjuha'),
  'assets/js/faqja-baze.bundle.js': js('data/fotot.js', 'foto', 'assets/vendor/thumbhash.js', 'libra', 'trashegimi', 'assets/atlas/vendet.js', 'shpernda', 'faqet', 'app', 'sot', 'muzika', 'cover-position', 'photo-position', 'drita', 'moti', 'festat', 'pamja', 'planimetria'),
  'assets/js/faqja-media.bundle.js': js('titujt', 'insta', 'objekti-muze', 'koleksione', 'vendet', 'turi'),
  'assets/js/faqja-fund.bundle.js': js('instalo', 'lundrimi', 'shenja', 'galeri', 'krahaso', 'koha', 'hyrja', 'kthimi'),
  'assets/js/harta-baze.bundle.js': js('assets/leaflet/leaflet.js', 'assets/leaflet/proj4.js', 'emertimet', 'gjuha'),
  'assets/js/harta-fund.bundle.js': js('assets/atlas/liqenet.js', 'assets/atlas/rrjedha.js', 'dielli', 'drita', 'terreni', 'admin-vault', 'harta-admin', 'udhetim',
    'harta', 'rete', 'instalo', 'lundrimi', 'shenja', 'kthimi', 'levizja')
};
// Këta ndryshojnë nga paneli ose nga agjentët pa kaluar këtu, ndaj nuk marrin shenjë të përhershme.
const LIVE = /^(?:assets\/js\/(?:data|lokal)\.js|data\/)/;
const PAGES = ['index.html', 'harta.html', 'fiset.html'];

const hash = (value, size = 12) => createHash('sha256').update(value).digest('hex').slice(0, size);
// Ngjyrat e paletave që nuk janë e parazgjedhura: "#tjera" i merr vetëm ato, "#baza" gjithçka tjetër.
const PALETTES = /^html\[data-palette=(?:iris|rose|amber|mint)\]\{[^}]*\}\n/gm;
const read = whole => { const [path, part] = whole.split('#');
  let text = readFileSync(join(root, path), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (part) text = part === 'tjera' ? text.match(PALETTES).join('') : text.replace(PALETTES, '');
  return path === 'assets/leaflet/leaflet.css' ? text.replace(/url\((?:#default#VML|images\/)[^)]*\)/g, 'none') : text.replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'); };
const HEAD = /^\/\* vk-bundle ([a-f0-9]{12}) ([a-f0-9]{12}) .*\*\/\n/;

async function minifier() {
  for (const from of [join(root, 'prova/package.json'), join(root, 'package.json')]) {
    try { return (await import(pathToFileURL(createRequire(from).resolve('esbuild')).href)).default; } catch {}
  }
  return null;
}
function state(out) {
  const sources = BUNDLES[out].map(path => `/* === ${path} === */\n${read(path).trim()}`);
  const source = hash(sources.join('\n'));
  const old = existsSync(join(root, out)) ? read(out) : '', head = HEAD.exec(old);
  return {sources, source, old, fresh:head?.[1] === source, touched:!!head && head[2] !== hash(old.slice(head[0].length))};
}
async function bundle(out, esbuild) {
  const now = state(out), style = out.endsWith('.css');
  if (now.fresh && !now.touched) return false;
  if (now.touched) throw Error(`${out} është redaktuar me dorë. Kaloje ndryshimin te skedari burimor, pastaj fshi rreshtin e parë të bundle-it dhe provo sërish.`);
  // Secili skedar pakësohet më vete, që emrat e përbashkët mes skripteve të mbeten të njëjtë.
  const parts = [];
  for (const text of now.sources)
    parts.push(esbuild ? (await esbuild.transform(text, {loader:style ? 'css' : 'js', minify:true, charset:'utf8', target:'esnext', legalComments:'none'})).code.trim() : text);
  const body = parts.join(style ? '\n' : '\n;\n') + '\n';
  writeFileSync(join(root, out), `/* vk-bundle ${now.source} ${hash(body)} · Mos e redakto: ndrysho burimet dhe nis cloudflare/bashko.mjs */\n${body}`);
  return true;
}
// "assets/js/x.js?v=…" → "assets/js/x.js?v=k-<përmbajtja>": shfletuesi e mban përgjithmonë dhe merr të re vetëm kur ndryshon.
export function stamp(html) {
  return html.replace(/\b((?:assets|data)\/[\w./-]+\.(?:js|css))(?:\?v=[\w.-]*)?/g, (whole, path) =>
    LIVE.test(path) || !existsSync(join(root, path)) ? path : `${path}?v=k-${hash(readFileSync(join(root, path)))}`);
}
const tagged = html => html.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^"]+)(")|(\bdata-skedare=")([^"]+)(")/g,
  (whole, a, url, b, c, list, d) => a ? a + stamp(url) + b : c + stamp(list) + d);

export async function build({check = false, log = console.log} = {}) {
  const esbuild = check ? null : await minifier(), stale = [];
  for (const out of Object.keys(BUNDLES)) {
    if (check) { const now = state(out); if (!now.fresh || now.touched) stale.push(out + (now.touched ? ' (redaktuar me dorë)' : '')); }
    else if (await bundle(out, esbuild)) log(`${out}  ${(readFileSync(join(root, out)).length / 1024).toFixed(0)} KB${esbuild ? '' : '  (pa pakësim)'}`);
  }
  const write = (path, next) => {
    const raw = readFileSync(join(root, path), 'utf8'), crlf = raw.includes('\r\n'), text = crlf ? next.replace(/\r?\n/g, '\r\n') : next;
    if (text === raw) return;
    if (check) stale.push(path); else { writeFileSync(join(root, path), text); log(path); }
  };
  for (const path of PAGES) write(path, tagged(read(path)));
  const shell = hash(PAGES.map(read).join('\n') + read('sw.js').replace(/(cacheName=prefix\+')[^']*/, '$1'));
  write('sw.js', read('sw.js').replace(/(cacheName=prefix\+')[^']*/, '$1k-' + shell));
  return stale;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--kontrollo'), stale = await build({check});
  if (stale.length) { console.error('Duhet rindërtuar: ' + stale.join(', ')); process.exitCode = 1; }
  else console.log(check ? 'Bundle-t përputhen me burimet.' : 'Gati.');
}
