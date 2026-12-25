// Siguria e përmbajtjes dhe e panelit: çdo fushë del si tekst, lidhjet e rrezikshme nuk kalojnë, botimi i ndërprerë nuk humb asgjë.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test, expect, ready} from './ndihme.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const parse = text => JSON.parse(text.slice(text.indexOf('window.VK_DATA =') + 16).trim().replace(/;\s*$/, ''));
const raw = () => parse(readFileSync(root + 'assets/js/data.js', 'utf8'));
const PAGES = ['/', '/figurat', '/artikuj', '/biblioteka', '/dokumente', '/arkivi', '/kishat-3d', '/fjalori', '/diaspora', '/investime', '/promovim', '/forumi', '/muzeu', '/harta', '/koha', '/alfabeti'];

// Fushat që vendosin vetë çfarë shfaqet; me vlerë të huaj zëri nuk del fare dhe prova nuk do të provonte asgjë.
const CONTROL = /^(?:id|visibility|publishAt|section_\w+|\w+Status|publicSite|roomId|_\w+)$/;
const open = data => { for (const key of Object.keys(data.settings)) if (/^section_|Status$/.test(key)) data.settings[key] = 'Publikuar'; return data; };
// Çdo tekst merr shtesën "change(shtegu, vlera)"; shtegu tregon në gabim cila fushë nuk u pastrua.
function each(value, change, path = '') {
  for (const [key, row] of Object.entries(value)) {
    const at = path + (/^\d+$/.test(key) ? '' : (path && '.') + key);
    if (typeof row === 'string') { if (!CONTROL.test(key)) value[key] = change(at, row, key); }
    else if (row && typeof row === 'object') each(row, change, at);
  }
  return value;
}
const extras = data => {
  const row = {title:'Prove', name:'Prove', body:'Tekst prove', date:'2026-01-02', source:'Burim', place:'Vithkuq', image:'assets/img/logo.webp'};
  data.music = [{...row, id:'prove-m', artist:'Kënga', year:'1990', description:'Përshkrim', audio:'assets/a.mp3', cover:'assets/img/logo.webp'}];
  data.daily = [{...row, id:'prove-d', kind:'Lajm', format:'Auto', video:'media/a.mp4', attachment:'assets/uploads/a.pdf', instagramUrl:'https://www.instagram.com/p/abc/'}];
  data.museum = [{...row, id:'prove-o', category:'Objekte', inventoryNo:'12', exhibition:'Salla', year:'1900', gallerySlot:'auto', imageBack:'assets/img/logo.webp'}];
  data.forum = [{...row, id:'prove-f', type:'debat', author:'Autori', yes:1, no:2, replies:[{id:'r1', author:'Autori', body:'Përgjigje', date:'2026-01-02'}]}];
  data.links = [{...row, id:'prove-l', subject:'figures/fg-naum', year:'1900'}];
  data.media.push({id:'prove-v', type:'video', title:'Video', src:'https://example.com/faqe', thumb:'assets/img/logo.webp', caption:'Diçitura', date:'2026-01-01'});
  data.articles[0].attachments = [{image:'assets/img/logo.webp', caption:'Diçitura'}];
  return data;
};
async function serve(page, data, posts) {
  await page.route(/\/assets\/js\/data\.js(?:\?|$)/, r => r.fulfill({contentType:'text/javascript; charset=utf-8', body:'window.VK_DATA = ' + JSON.stringify(data) + ';'}));
  if (posts) await page.route(/\/data\/postime\.json(?:\?|$)/, r => r.fulfill({contentType:'application/json', body:JSON.stringify(posts)}));
}
// Hap çdo faqe dhe një zë nga çdo koleksion, pastaj mbledh ç'gjen "probe".
async function tour(page, probe, note) {
  const found = new Set(), look = async () => (await page.evaluate(probe)).forEach(x => found.add(x));
  for (const path of PAGES) { await page.goto(path); await ready(page); await page.waitForTimeout(350); await look(); }
  await page.goto('/'); await ready(page);
  const items = await page.evaluate(() => ['figures', 'articles', 'news', 'books', 'materials', 'media', 'daily', 'churches', 'forum', 'museum'].flatMap(kind => (VK.DB[kind] || []).filter((x, i, all) => i < 2 || i === all.length - 1).map(x => [kind, x.id])));
  for (const [kind, id] of items) {
    await page.evaluate(([k, i]) => { try { VK.readItem(k, i); } catch {} }, [kind, id]); await page.waitForTimeout(140); await look();
    await page.evaluate(() => { VK.closeModal(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  }
  expect([...found].sort(), note).toEqual([]);
}

test.describe('Përmbajtja te vizitori', () => {
  test('asnjë fushë e përmbajtjes nuk kthehet në HTML', async ({page}) => {
    test.setTimeout(110000);
    const mark = (at, text) => text + `"'><i data-pwn="${at}"></i>`;
    const posts = JSON.parse(readFileSync(root + 'data/postime.json', 'utf8')).slice(0, 30);
    for (const p of posts) each(p, (at, text, key) => ['lloji', 'burimi', 'data', 't'].includes(key) ? text : mark('postime.' + at, text));
    await serve(page, each(extras(open(raw())), mark), posts);
    await tour(page, () => [...document.querySelectorAll('[data-pwn]')].map(el => el.dataset.pwn), 'fushat që u lexuan si HTML');
  });

  test('lidhjet javascript: dhe data:text/html nuk bëhen kurrë të klikueshme', async ({page}) => {
    test.setTimeout(110000);
    const urls = /^(?:link|url|src|image|cover|portrait|thumb|video|audio|pdf|attachment|instagramUrl|instagram|tiktok|youtube|contact|logo|heroImage|flipbook|imageBack|credit|v|s|foto|mini)$/;
    for (const evil of ['javascript:window.__prove=1', 'data:text/html,<script>window.__prove=1</script>']) {
      const posts = JSON.parse(readFileSync(root + 'data/postime.json', 'utf8')).slice(0, 12), change = (at, text, key) => urls.test(key) && at !== 'settings.instagram' ? evil : text; // settings.instagram ndalet te ruajtja dhe te botimi (provat më poshtë)
      for (const p of posts) each(p, change);
      await page.unrouteAll({behavior:'ignoreErrors'}); await page.route(url => url.host !== new URL(page.url() === 'about:blank' ? 'http://localhost' : page.url()).host && !/^localhost/.test(url.host) && /^https?:$/.test(url.protocol), r => r.abort());
      await serve(page, each(extras(open(raw())), change), posts);
      await tour(page, () => [...document.querySelectorAll('a[href],iframe[src],form[action],object[data],embed[src]')].filter(el => /^\s*(?:javascript|vbscript|data:text)/i.test(el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('action') || el.getAttribute('data') || ''))
        .map(el => el.tagName + ' ' + (el.className || el.id) + ' · ' + (el.parentElement?.closest('[id]')?.id || '') + ' · ' + el.textContent.trim().slice(0, 40)), evil);
    }
  });
});
