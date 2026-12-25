// Kontrollon kronologjinë: çdo citim duhet të gjendet fjalë për fjalë te burimi, çdo vend te atlasi, çdo foto te arkivi.
//   node koha.mjs
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), media = resolve(process.env.VK_MEDIA || join(root, '../../..'));
const read = path => readFileSync(join(root, path), 'utf8');
const box = vm.createContext({console, structuredClone, TextEncoder, addEventListener() {}}); vm.runInContext('globalThis.window=globalThis', box);
for (const file of ['assets/js/data.js', 'data/redaksia/lagjet.js', 'data/redaksia/krojet.js', 'data/redaksia/toponimet.js', 'data/redaksia/figurat.js', 'assets/js/redaksia.js', 'assets/atlas/vendet.js', 'data/koha.js']) vm.runInContext(read(file), box);
// Vizitori sheh tekstet pas bashkimit me redaktimet, ndaj krahasohen ato.
box.VKEditorial?.merge?.(box.VK_DATA);
const {VK_DATA:db, VK_HISTORY:history, VITHKUQ:atlas, VKKohaRows:rows} = box;
const flat = text => String(text ?? '').replace(/\s+/g, ' ');
const texts = new Map();
for (const item of JSON.parse(read('data/materiale.json')))
  texts.set('materials/' + item.id, flat((item.tekst?.sq || []).flatMap(part => [part.p, part.li].flat()).filter(Boolean).join(' ')));
for (const [col, field] of [['figures', 'bio'], ['articles', 'body'], ['books', 'description']]) for (const item of db[col]) texts.set(`${col}/${item.id}`, flat(item[field]));
for (const place of history) texts.set('places/' + place.name, flat(place.history));

const places = new Set([...atlas.points, ...(db.atlasEdits || [])].filter(point => !point.deleted).map(point => point.name));
const kinds = new Set(), ids = new Set(), errors = [];
for (const row of db.events || rows) {
  const fail = text => errors.push(`${row.id}: ${text}`);
  if (ids.has(row.id)) fail('id e përsëritur'); ids.add(row.id); kinds.add(row.kind);
  if (!Number.isInteger(row.year)) fail('viti mungon');
  if (row.endYear !== undefined && row.endYear < row.year) fail('periudha mbaron para fillimit');
  const source = texts.get(row.source);
  if (source === undefined) fail('burimi nuk ekziston: ' + row.source);
  else if (!source.includes(flat(row.quote))) fail('citimi nuk gjendet te ' + row.source);
  if (row.more && !texts.has(row.more)) fail('burimi i dytë nuk ekziston: ' + row.more);
  // Viti i ngjarjes duhet të dalë te vetë burimi, jo vetëm te titulli ynë.
  if (source && row.year > 0 && !source.includes(String(row.year))) fail(`viti ${row.year} nuk përmendet te burimi`);
  if (row.year > 0 && !row.period.includes(String(row.year))) fail('viti dhe data e shfaqur nuk përputhen');
  if (row.place && !places.has(row.place)) fail('vendi nuk është në atlas: ' + row.place);
  if (row.figure && !db.figures.some(item => item.id === row.figure)) fail('figura mungon: ' + row.figure);
  if (row.book && !db.books.some(item => item.id === row.book)) fail('libri mungon: ' + row.book);
  if (row.image && ![root, media].some(base => existsSync(join(base, row.image)))) fail('fotoja mungon: ' + row.image);
}
console.log(`${ids.size} ngjarje · ${rows.filter(row => row.place).length} me vend në hartë · ${rows.filter(row => row.image).length} me foto · ${[...kinds].join(', ')}`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; } else console.log('Çdo citim gjendet te burimi i vet.');
