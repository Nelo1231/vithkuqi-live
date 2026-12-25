// Përgatit pamjet që faqja i llogariste në telefon te çdo hapje, dhe fotot në disa madhësi. Origjinalet nuk preken.
//   node fotot.mjs [dosja me media/ dhe materiale/] [pamjet|fotot|reja]     reja: vetëm fotot që nuk janë te tabela
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {rgbaToThumbHash} from 'thumbhash';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), media = resolve(process.argv[2] || join(root, '../../..'));
const find = path => [root, media].map(base => join(base, path)).find(existsSync);
const out = join(root, 'assets/foto'); mkdirSync(out, {recursive:true});
const clamp = v => Math.min(1, Math.max(0, v)), smooth = v => v * v * (3 - 2 * v), mix = (a, b, t) => a + (b - a) * t;

/* ---------- Retë: algoritmi i mëparshëm i assets/js/rete.js, i ekzekutuar një herë ---------- */
async function clouds() {
  let seed = 624193;
  const rnd = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  for (let n = 1; n <= 3; n++) {
    const w = 300, h = Math.round(w * 272 / 448), field = new Float32Array(w * h), raw = Buffer.alloc(w * h * 4);
    for (let octave = 0; octave < 6; octave++) {
      const size = w * .19 / 2 ** octave, step = Math.ceil(w / size) + 1, gain = .59 ** octave, noise = Float32Array.from({length:step * (Math.ceil(h / size) + 1)}, () => rnd() - .5);
      for (let y = 0; y < h; y++) { const v = y / size, j = Math.floor(v) * step, fy = smooth(v % 1);
        for (let x = 0; x < w; x++) { const t = x / size, k = j + Math.floor(t), fx = smooth(t % 1); field[y * w + x] += gain * mix(mix(noise[k], noise[k + 1], fx), mix(noise[k + step], noise[k + step + 1], fx), fy); } }
    }
    const alpha = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, u = 2 * x / w - 1, v = 2 * y / h - 1, envelope = clamp(1 - u * u - v * v); alpha[i] = smooth(clamp(envelope + .84 * field[i] - .28)) * smooth(clamp(envelope * 2)); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = alpha[i], shade = x > 32 && y > 22 ? alpha[i - 22 * w - 32] * .42 * (1 - a) : 0, strength = a + shade;
      if (!strength) continue;
      const light = clamp(.73 + field[i] * .45 + (y > 12 ? alpha[i - 12 * w] - a : 0) * .48), lit = a / strength;
      raw[i * 4] = mix(8, 181 + 74 * light, lit); raw[i * 4 + 1] = mix(34, 206 + 49 * light, lit); raw[i * 4 + 2] = mix(54, 220 + 35 * light, lit); raw[i * 4 + 3] = clamp(strength * 244 / 255) * 255;
    }
    const info = await sharp(raw, {raw:{width:w, height:h, channels:4}}).webp({quality:82, alphaQuality:88, effort:6}).toFile(join(root, `assets/img/re-${n}.webp`));
    console.log(`re-${n}.webp`, Math.round(info.size / 1024) + ' KB');
  }
}
/* ---------- Qielli i ballinës: maska me degët e pemëve, si treeMask() i assets/js/drita.js ---------- */
async function sky() {
  const photo = find('media/foto/DLdlKyvo762_slide_1.webp'), meta = await sharp(photo).metadata();
  const w = Math.min(meta.width, 2400), h = Math.round(w * meta.height / meta.width), top = Math.ceil(h * .46);
  const matte = await sharp(join(root, 'assets/img/qielli-ballina.png')).resize(w, h, {fit:'fill'}).ensureAlpha().raw().toBuffer();
  const rgb = await sharp(photo).resize(w, h, {fit:'fill'}).ensureAlpha().raw().toBuffer(), soft = t => smooth(clamp(t));
  for (let x = 0; x < w; x++) {
    let edge = 0; while (edge < top && matte[(edge * w + x) * 4 + 3] > 130) edge++;
    for (let y = Math.max(0, edge - Math.ceil(h * .009)), end = Math.min(top, edge + Math.ceil(h * .068)); y < end; y++) {
      const i = (y * w + x) * 4, red = rgb[i], green = rgb[i + 1], blue = rgb[i + 2];
      const cool = soft((blue - red - 4) / 26) * soft((blue - green + 1) / 13), light = soft((blue - 78) / 80), haze = soft((Math.min(red, green, blue) - 157) / 63);
      matte[i + 3] = Math.round(255 * Math.max(matte[i + 3] / 255, (1 - soft((y - edge - h * .016) / (h * .052))) * soft(Math.max(cool * light, haze) * 1.55)));
    }
  }
  for (let i = 0; i < matte.length; i += 4) { matte[i] = matte[i + 1] = matte[i + 2] = 0; if (i >= top * w * 4) matte[i + 3] = 0; }
  const info = await sharp(matte, {raw:{width:w, height:h, channels:4}}).webp({quality:40, alphaQuality:80, effort:6}).toFile(join(root, 'assets/img/qielli-ballina-dege.webp'));
  console.log(`qielli-ballina-dege.webp ${info.width}×${info.height}`, Math.round(info.size / 1024) + ' KB');
}
/* Panorama dimërore: maska është e saktë, ndaj vetëm kalon nga PNG në WebP. */
async function winter() {
  const info = await sharp(join(root, 'assets/img/qielli-ballina-dimer.png')).webp({quality:40, alphaQuality:90, effort:6}).toFile(join(root, 'assets/img/qielli-ballina-dimer.webp'));
  console.log(`qielli-ballina-dimer.webp ${info.width}×${info.height}`, Math.round(info.size / 1024) + ' KB');
}
/* ---------- Fotot në disa madhësi ---------- */
const table = {}, SHARE_MAX = 580000; // WhatsApp nuk e shfaq kopertinën mbi 600 KB
const name = path => path.split('/').pop().replace(/\.\w+$/, '').replace(/[^\w-]+/g, '-').toLowerCase() + '-' + createHash('sha256').update(path).digest('hex').slice(0, 4);
async function photo(path, widths, quality = 78) {
  const file = find(path); if (!file) return console.warn('Mungon', path);
  const source = sharp(file, {failOn:'none'}).rotate(), {width, height} = (await source.clone().toBuffer({resolveWithObject:true})).info, made = [];
  const original = readFileSync(file).length;
  for (const w of widths) {
    if (w > width || (w >= width * .92 && quality === 78)) continue;
    const target = `assets/foto/${name(path)}-${w}.webp`, data = await source.clone().resize({width:w}).webp({quality, effort:5, smartSubsample:true}).toBuffer();
    if (data.length > original * .8) continue;
    writeFileSync(join(root, target), data); made.push(w);
  }
  // Kur origjinali është i rëndë për përmasat e veta, një kopje WebP me të njëjtat përmasa e zëvendëson në ekran.
  if (width <= 1600 && original > 90000 && !made.includes(width)) {
    const data = await source.clone().webp({quality:82, effort:5, smartSubsample:true}).toBuffer();
    if (data.length < original * .7) { writeFileSync(join(root, `assets/foto/${name(path)}-${width}.webp`), data); made.push(width); }
  }
  const small = await source.clone().resize(100, 100, {fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let solid = true; for (let i = 3; i < small.data.length; i += 4) if (small.data[i] < 250) { solid = false; break; }
  table[path] = [width, height, made.length ? name(path) : 0, made, solid ? Buffer.from(rgbaToThumbHash(small.info.width, small.info.height, small.data)).toString('base64').replace(/=+$/, '') : 0];
  // Kopja për ndarjen, kur origjinali e kalon kufirin e rrjeteve: Worker-i e vendos te og:image.
  if (original > SHARE_MAX) { const share = Math.max(0, ...made.filter(w => w >= 600 && readFileSync(join(out, `${name(path)}-${w}.webp`)).length < SHARE_MAX)); if (share) table[path].push(share); else console.warn('Pa kopje për ndarjen', path); }
}
const data = JSON.parse(readFileSync(join(root, 'assets/js/data.js'), 'utf8').replace(/^[\s\S]*?window\.VK_DATA\s*=/, '').trim().replace(/;$/, ''));
// Dy të parat mbushin kreun: gjerësitë e ballinës dimërore janë edhe te assets/js/nisja.js.
const jobs = [['assets/img/ballina-dimer.webp', [960, 1200, 1672], 70], ['media/foto/DLdlKyvo762_slide_1.webp', [960, 1200, 1440], 70], ['assets/img/ballina.webp', [960]]];
const local = src => typeof src === 'string' && /^(?:assets|media|materiale)\/[^?#]+\.(?:webp|png|jpe?g|avif)$/i.test(src);
const add = (src, widths) => { if (local(src) && !jobs.some(job => job[0] === src)) jobs.push([src, widths]); };
for (const f of data.figures || []) { add(f.portrait, [360, 720]); for (const p of f.photos || []) add(p.src, [360, 720]); }
for (const m of [...(data.materials || []), ...(data.books || []), ...(data.articles || [])]) add(m.cover || m.image, [360, 720]);
for (const m of data.music || []) add(m.cover, [360]);
const story = {addEventListener() {}, structuredClone}; story.window = story; vm.runInNewContext(readFileSync(join(root, 'data/koha.js'), 'utf8'), story);
for (const e of data.events || story.VKKohaRows) add(e.image, [360, 720]);
// Çiftet bardhezi / me ngjyra që krahasohen në ballinë.
for (const post of ['C-ktRGLsge9', 'C-ks6IBsz_e']) for (let i = 1; i <= 4; i++) add(`media/foto/${post}_slide_${i}.webp`, [720]);
const posts = JSON.parse(readFileSync(join(root, 'data/postime.json'), 'utf8'));
for (const p of posts) add(p.mini, [360]);
// Kopertinat e rënda të postimeve marrin edhe një kopje për ndarjen.
const heavy = path => { const file = find(path); return !!file && statSync(file).size > SHARE_MAX; };
for (const p of [...(data.ig?.custom || []), ...posts]) { const first = data.ig?.ov?.[p.id]?.media?.[0]?.s || p.m?.[0]?.s || p.galeri?.[0] || p.foto; if (local(first) && heavy(first)) add(first, [720, 1200]); }
for (const job of jobs) if (heavy(job[0]) && !job[1].some(w => w >= 1200)) job[1] = [...job[1], 1200];

const only = process.argv[3];
async function relief() {
  const info = await sharp(join(root, 'assets/atlas/reliev-12.webp')).resize({width:1536}).webp({quality:74, effort:6, smartSubsample:true}).toFile(join(root, 'assets/atlas/reliev-12-1536.webp'));
  console.log('reliev-12-1536.webp', Math.round(info.size / 1024) + ' KB');
}
if (!only || only === 'pamjet') { await clouds(); await sky(); await winter(); await relief(); }
if (only === 'dimri') await winter();
if (!only || only === 'fotot' || only === 'reja') {
  const ready = only === 'reja' ? JSON.parse(readFileSync(join(root, 'data/fotot.js'), 'utf8').replace(/^[\s\S]*?VKFotoTabela=/, '').trim().replace(/;$/, '')) : {};
  const queue = jobs.filter(([path]) => { const row = ready[path]; if (row && find(path) && (row[5] || !heavy(path)) && row[3].every(w => existsSync(join(out, `${row[2]}-${w}.webp`)))) table[path] = row; return !table[path]; });
  if (only === 'reja') console.log('Të reja:', queue.map(([path]) => path).join(', ') || 'asnjë');
  await Promise.all(Array.from({length:4}, async () => { while (queue.length) await photo(...queue.shift()); }));
  const keep = new Set(Object.values(table).flatMap(([, , key, made]) => made.map(w => `${key}-${w}.webp`)));
  const old = readdirSync(out).filter(file => !keep.has(file)); if (old.length) console.log('Të papërdorura te assets/foto:', old.length);
  const sorted = Object.fromEntries(Object.entries(table).sort(([a], [b]) => a < b ? -1 : 1));
  writeFileSync(join(root, 'data/fotot.js'), '// Krijohet nga prova/fotot.mjs: gjerësia, lartësia, emri i kopjeve, gjerësitë e tyre, ThumbHash dhe, për fotot mbi 580 KB, gjerësia e kopjes për ndarjen.\nwindow.VKFotoTabela=' + JSON.stringify(sorted) + ';\n');
  const size = [...keep].reduce((sum, file) => sum + readFileSync(join(out, file)).length, 0);
  console.log(jobs.length, 'foto,', keep.size, 'kopje,', Math.round(size / 1024) + ' KB, tabela', Math.round(JSON.stringify(sorted).length / 1024) + ' KB');
}
