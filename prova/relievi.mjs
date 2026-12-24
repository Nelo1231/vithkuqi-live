// Përgatit relievin e hartës 3D te "Vithkuqi në kohë" nga kuotat dhe vijat që ka faqja. Asnjë e dhënë nuk merret nga rrjeti.
//   node relievi.mjs   →  assets/atlas/kuota/*.webp (Terrarium, 512 px) dhe assets/atlas/koha-terreni.js
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {simplify} from '@turf/turf';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'assets/atlas/kuota');
const box = vm.createContext({}); vm.runInContext('globalThis.window=globalThis', box);
for (const file of ['atlas', 'dem-12', 'dem-14', 'rrjedha', 'liqenet']) vm.runInContext(readFileSync(join(root, `assets/atlas/${file}.js`), 'utf8'), box);
const {VITHKUQ:atlas, VKWater:water, VKLiQ:lakes} = box;

const SIZE = 512, N = 241;
const grid = text => { const raw = Buffer.from(text, 'base64'); return new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); };
const mercator = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2;
const area = ([[south, west], [north, east]]) => ({x0:(west + 180) / 360, x1:(east + 180) / 360, y0:mercator(north), y1:mercator(south)});
const far = {...area(atlas.overview), data:grid(box.VKHeight12)}, near = {...area(atlas.detail), data:grid(box.VKHeight14)};
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
function sample({data}, x, y) {
  const u = clamp(x, 0, 1) * (N - 1), v = clamp(y, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(u)), j = Math.min(N - 2, Math.floor(v)), at = j * N + i, s = u - i, t = v - j;
  return (data[at] * (1 - s) + data[at + 1] * s) * (1 - t) + (data[at + N] * (1 - s) + data[at + N + 1] * s) * t;
}
// I njëjti bashkim i dy rrjetave si te harta 3D: kuotat e afërta zbehen butë drejt skajit të tyre.
function height(x, y) {
  const wide = sample(far, (x - far.x0) / (far.x1 - far.x0), (y - far.y0) / (far.y1 - far.y0));
  const u = (x - near.x0) / (near.x1 - near.x0), v = (y - near.y0) / (near.y1 - near.y0);
  const t = clamp(Math.min(u, 1 - u, v, 1 - v) * 15, 0, 1), mix = t * t * (3 - 2 * t);
  return mix ? wide * (1 - mix) + sample(near, u, v) * mix : wide;
}
mkdirSync(out, {recursive:true});
const files = [];
for (const z of [11, 12]) {
  const n = 2 ** z, first = Math.floor(far.x0 * n + 1e-6), last = Math.ceil(far.x1 * n - 1e-6), top = Math.floor(far.y0 * n + 1e-6), bottom = Math.ceil(far.y1 * n - 1e-6);
  for (let x = first; x < last; x++) for (let y = top; y < bottom; y++) {
    // Një metër saktësi mjafton: hijet vijnë nga fotoja e relievit, kuotat përdoren vetëm për formën.
    const pixels = Buffer.alloc(SIZE * SIZE * 3);
    for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k += 3) {
      const value = height((x + (i + .5) / SIZE) / n, (y + (j + .5) / SIZE) / n) + 32768.5;
      pixels[k] = value >> 8; pixels[k + 1] = value & 255;
    }
    files.push([`${z}-${x}-${y}`, await sharp(pixels, {raw:{width:SIZE, height:SIZE, channels:3}}).webp({lossless:true, effort:6}).toBuffer()]);
  }
}
const mark = createHash('sha256').update(Buffer.concat(files.map(([, data]) => data))).digest('hex').slice(0, 8);
for (const old of readdirSync(out)) if (/^\d+-\d+-\d+-k[a-f0-9]{8}\.webp$/.test(old)) unlinkSync(join(out, old));
for (const [name, data] of files) writeFileSync(join(out, `${name}-k${mark}.webp`), data);

// Vijat e hartës, vetëm rreth fshatit.
const [[south, west], [north, east]] = atlas.detail, pad = .03;
const inside = ([lat, lon]) => lat > south - pad && lat < north + pad && lon > west - pad && lon < east + pad;
const turn = line => simplify({type:'Feature', properties:{}, geometry:{type:'LineString', coordinates:line.map(([lat, lon]) => [lon, lat])}}, {tolerance:.00004, highQuality:true}).geometry.coordinates.map(([lon, lat]) => [+lon.toFixed(5), +lat.toFixed(5)]);
const lines = (kind, rows) => ({type:'Feature', properties:{kind}, geometry:{type:'MultiLineString', coordinates:rows.filter(row => row.some(inside)).map(turn)}});
const roads = kinds => atlas.roads.filter(([kind]) => kinds.includes(kind)).map(([, line]) => line);
const data = {type:'FeatureCollection', features:[
  lines('ujë', [...roads([0]), ...water.streams]), lines('rrugë', roads([1])), lines('shteg', roads([2])),
  // Lloji 3 te atlasi janë konturet e mbyllura të ndërtesave: sipërfaqe, jo shtigje.
  {type:'Feature', properties:{kind:'ndërtesë'}, geometry:{type:'MultiPolygon', coordinates:roads([3]).filter(ring => ring.length > 3 && ring.some(inside) && String(ring[0]) === String(ring.at(-1))).map(ring => [ring.map(([lat, lon]) => [+lon.toFixed(5), +lat.toFixed(5)])])}},
  {type:'Feature', properties:{kind:'liqen'}, geometry:{type:'MultiPolygon', coordinates:lakes.filter(rings => rings[0].some(inside)).map(rings => rings.map(turn).filter(ring => ring.length > 3)).filter(rings => rings.length)}}
]};
const corners = ([[s, w], [n, e]]) => [[w, n], [e, n], [e, s], [w, s]];
const text = `// Gjeneruar nga prova/relievi.mjs. Kuotat: Mapzen Terrarium. Vijat: © OpenStreetMap, përrenjtë sipas hartës së M. Çollakut.
window.VKTerrain=${JSON.stringify({tiles:`assets/atlas/kuota/{z}-{x}-{y}-k${mark}.webp`, tileSize:SIZE, minzoom:11, maxzoom:12,
    bounds:[atlas.overview[0][1], atlas.overview[0][0], atlas.overview[1][1], atlas.overview[1][0]], wide:corners(atlas.overview), near:corners(atlas.detail), data})};\n`;
writeFileSync(join(root, 'assets/atlas/koha-terreni.js'), text);
const total = files.reduce((sum, [, item]) => sum + item.length, 0);
console.log(`${files.length} pllaka, ${Math.round(total / 1024)} KB gjithsej (më e madhja ${Math.round(Math.max(...files.map(([, item]) => item.length)) / 1024)} KB) · vijat ${Math.round(text.length / 1024)} KB`);
