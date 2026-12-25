// Koka e çdo adrese (prova/koka.mjs) dhe rregullat që nuk duken nga lista: kërkimi, domenet, përmasat, titujt në shfletues.
import {readFile} from 'node:fs/promises';
import {test, expect, ready} from './ndihme.mjs';
import {audit, head, MOVES, moves} from '../koka.mjs';

test.describe('Kokat', () => {
  test.skip(({isMobile}) => isMobile, 'I njëjti server për të dy pajisjet'); test.setTimeout(60000);
  const read = async (request, path) => { const reply = await request.get(path, {headers:{Accept:'text/html'}, maxRedirects:0}); expect(reply.status(), path).toBe(200); return head(await reply.text()); };

  test('çdo adresë e sitemap-it: titulli, përshkrimi, kopertina dhe faktet e vetë zërit', async ({baseURL}) => {
    const {found, pages, hidden} = await audit(baseURL);
    expect(pages).toBeGreaterThan(400); expect(hidden).toBeGreaterThan(5); expect(Object.fromEntries(found)).toEqual({});
  });
  test('lidhjet e vjetra, shkronjat e mëdha, theksat dhe "/" në fund: një ridrejtim i vetëm', async ({baseURL}) => {
    expect(MOVES.length).toBeGreaterThan(30); expect(await moves(baseURL)).toEqual([]);
  });
  test('kërkimi, fiset dhe seksionet bosh mbeten jashtë kërkuesve', async ({request}) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    for (const path of ['/?kerko=naum', '/fiset', '/fiset/borisht', '/shtigjet']) expect((await read(request, path)).robots, path).toEqual(['noindex']);
    for (const path of ['/fiset', '/shtigjet', '/muzeu', '/diaspora']) expect(xml, path).not.toContain('com' + path + '<');
    expect((await read(request, '/')).robots).toEqual([]); expect((await read(request, '/?kerko=naum')).canonical).toEqual(['https://vithkuqi.com/']);
  });
  test('fotoja e zgjedhur te një postim merr pamjen dhe përmasat e veta', async ({request}) => {
    const posts = await (await request.get('/data/postime.json')).json(), album = posts.find(p => (p.m || []).filter(x => x.s).length > 2);
    const to = (await request.get('/postime/' + album.id, {headers:{Accept:'text/html'}, maxRedirects:0})).headers().location, h = await read(request, to + '?foto=1');
    expect(h['og:image'][0]).toBe('https://vithkuqi.com/' + album.m[1].s); expect(h.canonical[0]).toBe('https://vithkuqi.com' + to); expect(Number(h['og:image:width'][0])).toBeGreaterThan(200);
  });
  test('postimet me të njëjtin titull dallohen nga data', async ({request}) => {
    const xml = await (await request.get('/sitemap.xml')).text(), [path] = /\/postime\/lagjja-saraq-\d{4}-\d\d-\d\d/.exec(xml), h = await read(request, path);
    expect(h['og:title']).toEqual(['Lagjja Saraq']); expect(h.title[0]).toMatch(/^Lagjja Saraq · \d{1,2} [a-zë]+ \d{4} · Vithkuqi___$/); expect(h.description[0].length).toBeGreaterThanOrEqual(60);
  });
  // Një poster i shtuar nga paneli: pa "tekst", me tekstin e nxjerrë nga PDF-ja te materialData.rawText.
  test('posteri i ri nga paneli përshkruhet me tekstin e vet', async () => {
    const root = new URL('../../', import.meta.url), source = await readFile(new URL('assets/js/data.js', root), 'utf8'), at = source.indexOf('{', source.indexOf('window.')), db = JSON.parse(source.slice(at, source.lastIndexOf('}') + 1));
    const words = 'Teksti i nxjerrë nga dokumenti i provës tregon vetëm atë që shkruhet\nnë faqen e parë, pa asnjë shtesë.';
    db.materials.unshift({id:'m-prove', kind:'Poster', title:'Poster i ri prove', about:'Poster · shqip', cover:'materiale/kopertina/poster-shen-minai.webp', materialData:{faqet:[], rawText:[{h:'Faqja 1', p:['TITULL', words]}]}});
    const ASSETS = {fetch:async request => { const path = new URL(request.url).pathname; if (path === '/assets/js/data.js') return new Response('window.VK_DATA=' + JSON.stringify(db)); try { return new Response(await readFile(new URL('.' + (path === '/' ? '/index.html' : path), root))); } catch { return new Response(null, {status:404}); } }};
    const {page} = await import('../../cloudflare/faqe.mjs'), open = path => page(new Request('https://vithkuqi.com' + path, {headers:{Accept:'text/html'}}), {ASSETS}, {waitUntil() {}}, path);
    const h = head(await (await open('/dokumente/poster-i-ri-prove')).text());
    expect(h.title).toEqual(['Poster i ri prove · Poster · Vithkuqi___']); expect(h.description).toEqual([words.replace('\n', ' ') + ' · Poster, shqip']);
    // Edhe pa mbrojtjen e worker.mjs, "//Harta" nuk çon kurrë te një faqe tjetër.
    for (const path of ['//Harta', '//Figurat/', '//EVIL/figurat']) expect((await open(path).catch(() => null))?.headers.get('location') || '/', path).toMatch(/^\/(?![/\\])/);
  });
  test('http dhe www çojnë te https://vithkuqi.com me një hap', async () => {
    const worker = (await import('../../cloudflare/worker.mjs')).default, env = {PRIMARY_DOMAIN_READY:'true', ASSETS:{fetch:async () => new Response(null, {status:404})}};
    for (const from of ['http://vithkuqi.com', 'http://www.vithkuqi.com', 'https://www.vithkuqi.com', 'https://www.vithkuqi.workers.dev']) {
      const reply = await worker.fetch(new Request(from + '/figurat/naum-veqilharxhi?foto=1'), env, {}); expect([reply.status, reply.headers.get('location')], from).toEqual([301, 'https://vithkuqi.com/figurat/naum-veqilharxhi?foto=1']);
    }
    expect((await worker.fetch(new Request('https://vithkuqi.com/robots.txt'), env, {})).status).toBe(200);
  });
});
test('shfletuesi mban titullin që shkroi serveri', async ({page}) => {
  for (const path of ['/figurat', '/figurat/naum-veqilharxhi', '/dokumente/poster-shen-minai']) {
    const reply = await page.goto(path), [title] = head(await reply.text()).title; await ready(page); await page.waitForTimeout(900);
    expect(await page.title(), path).toBe(title);
  }
  expect(page.vkErrors).toEqual([]);
});
test('anglishtja e ndërfaqes vjen nga faqja vetë, përkthyesi merr vetëm përmbajtjen', async ({page}) => {
  const asked = []; await page.addInitScript(() => localStorage.setItem('vk_lang', 'en'));
  await page.route(/translate\.googleapis\.com/, route => { const lines = (new URL(route.request().url()).searchParams.get('q') || '').split('\n'); asked.push(...lines); return route.fulfill({json:[lines.map((line, i) => [line + (i < lines.length - 1 ? '\n' : '')])]}); });
  await page.goto('/figurat'); await ready(page); await expect(page.locator('#resetPage')).toHaveText('Clear filters'); await expect(page.locator('.collection-count')).toHaveText(/^\d+ results$/);
  await expect(page.locator('#figurat h2').first()).toHaveText(/Notable people of/);
  await page.locator('[data-language]').selectOption('sq'); await expect(page.locator('#resetPage')).toHaveText('Pastro filtrat');
  await page.goto('/harta'); await expect(page.locator('#q,#sidebar input[type=search]').first()).toHaveAttribute('aria-label', 'Search the map');
  expect(asked.filter(text => /filtrat|^Kreu|^\d+ rezultat|Kërko|^Mbyll|Shiko më shumë/.test(text))).toEqual([]);
});
