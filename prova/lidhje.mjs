// Lidhjet e brendshme: çdo adresë e sitemap-it dhe çdo skedar që kërkojnë faqet, plus mediat e përmendura te të dhënat.
import {readFileSync} from 'node:fs';
import {LinkChecker} from 'linkinator';
import {report, root, serve, tracked} from './vegla.mjs';
const known = new Set(tracked()), MEDIA = /\.(?:jpe?g|png|webp|avif|gif|mp4|webm|mp3|pdf|woff2)$/i;
const problems = [];
await serve(async base => {
  const pages = [...(await (await fetch(base + '/sitemap.xml')).text()).matchAll(/<loc>https:\/\/vithkuqi\.com([^<]*)<\/loc>/g)].map(m => base + m[1]);
  const media = new Map(), checker = new LinkChecker();
  const {links} = await checker.check({path:[...pages, base + '/fiset'], recurse:false, concurrency:40, timeout:15000, linksToSkip:async link => {
    const url = new URL(link); if (url.origin !== base) return true;
    const file = decodeURIComponent(url.pathname.slice(1)); if (!MEDIA.test(file)) return false;
    media.set(file, link); return true;
  }});
  const broken = new Map(); for (const l of links) if (l.state === 'BROKEN') { const key = `${l.status || 'pa përgjigje'} ${l.url.replace(base, '')}`; broken.set(key, [...broken.get(key) || [], (l.parent || 'sitemap').replace(base, '')]); }
  for (const [key, from] of broken) problems.push(`${key}  nga ${from[0]}${from.length > 1 ? ` (+${from.length - 1} faqe)` : ''}`);
  // Mediat nuk shkarkohen: mjafton që skedari të jetë në depo.
  for (const file of ['assets/js/data.js', 'data/postime.json', 'data/materiale.json', 'data/pamje-lokale.js', 'data/evetari.json']) {
    let text; try { text = readFileSync(root + file, 'utf8'); } catch { continue; }
    for (const [, path] of text.matchAll(/"((?:assets|media|materiale|kishat)\/[^"\\]+?\.\w{2,5})(?:\?[^"]*)?"/g)) if (!media.has(path)) media.set(path, file);
  }
  for (const [file, where] of media) if (!known.has(file)) problems.push(`mungon ${file}  nga ${where.replace(base, '')}`);
  report('lidhje', [...new Set(problems)], `${pages.length} faqe, ${links.filter(l => l.state === 'OK').length} lidhje, ${media.size} media`);
});
