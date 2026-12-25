import {test, expect, ready} from './ndihme.mjs';

const path = page => { const url = new URL(page.url()); return url.pathname + url.search; };
const open = (page, id = 'modal') => expect(page.locator('#' + id)).toHaveClass(/open/);
const closed = (page, id = 'modal') => expect(page.locator('#' + id)).not.toHaveClass(/open/);

test.describe('Serveri', () => {
  test.skip(({isMobile}) => isMobile, 'I njëjti për të dy pajisjet');
  const status = async (request, url, headers = {}) => { const r = await request.get(url, {maxRedirects:0, headers:{Accept:'text/html', ...headers}}); return [r.status(), r.headers().location]; };

  test('lidhjet e vjetra çojnë te adresa me emër', async ({request}) => {
    for (const [from, to] of [
      ['/?faqja=figurat', '/figurat'], ['/?faqja=biblioteka', '/artikuj'], ['/index.html', '/'], ['/lajme', '/arkivi'], ['/figurat/', '/figurat'],
      ['/?lloji=figures&id=fg-naum', '/figurat/naum-veqilharxhi'], ['/figurat/fg-naum', '/figurat/naum-veqilharxhi'], ['/f/fg-naum', '/figurat/naum-veqilharxhi'],
      ['/?faqja=materiale&id=poster-shen-maria', '/dokumente/poster-shen-maria'], ['/dok/poster-shen-maria', '/dokumente/poster-shen-maria'],
      ['/harta.html?vendi=Borisht', '/lagjet/borisht'], ['/harta?kategoria=Kisha', '/kishat'], ['/fiset.html?lagjja=Borisht', '/fiset/borisht'],
      ['/?lloji=articles&id=a1', '/artikuj/evetari-1844-kur-vithkuqi-i-dha-shqipes-shkronjat-dhe-abetaren-e-pare']
    ]) expect(await status(request, from), from).toEqual([301, to]);
  });
  test('lidhjet me id të postimeve, edhe me numër fotoje', async ({request}) => {
    const posts = await (await request.get('/data/postime.json')).json(), album = posts.find(p => p.imja && !p.prit && (p.m || p.galeri || []).length > 2);
    for (const url of ['/postime/' + album.id, '/p/' + album.id, '/?lloji=post&id=' + album.id]) {
      const [code, to] = await status(request, url);
      expect(code, url).toBe(301); expect(to).toMatch(/^\/postime\/[a-z0-9-]+$/);
      expect((await status(request, to))[0]).toBe(200);
    }
    expect((await status(request, '/postime/' + album.id + '/2'))[1]).toMatch(/^\/postime\/[a-z0-9-]+\?foto=2$/);
  });
  test('titulli i ndryshuar pak gjen të njëjtin zë, emri i panjohur jep 404', async ({request}) => {
    expect(await status(request, '/artikuj/evetari-1844-kur-vithkuqi-i-dha-shqipes-shkronjat-abetaren')).toEqual([301, '/artikuj/evetari-1844-kur-vithkuqi-i-dha-shqipes-shkronjat-dhe-abetaren-e-pare']);
    for (const url of ['/figurat/nuk-ekziston', '/xyz', '/lagjet/nuk-ekziston', '/libra/shembull-monografi', '/cloudflare/worker.mjs', '/prova/server.mjs', '/AGENTS.md']) expect((await status(request, url))[0], url).toBe(404);
  });
  test('domeni kryesor', async ({request}) => {
    const html = await (await request.get('/figurat/naum-veqilharxhi')).text();
    expect(html).toContain('<link rel="canonical" href="https://vithkuqi.com/figurat/naum-veqilharxhi">');
    expect(html).toContain('<meta property="og:image" content="https://vithkuqi.com/assets/img/figurat/naum-veqilharxhi.webp">');
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html.match(/name="twitter:card"/g)).toHaveLength(1);
    expect(JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)[1])['@graph'].map(x => x['@type'])).toEqual(['BreadcrumbList', 'Person']);
  });
  test('sitemap-i ka vetëm faqe që hapen, pa ridrejtime', async ({request}) => {
    test.setTimeout(60000);
    const xml = await (await request.get('/sitemap.xml')).text(), urls = [...xml.matchAll(/<loc>https:\/\/vithkuqi\.com([^<]*)<\/loc>/g)].map(m => m[1]);
    expect(urls.length).toBeGreaterThan(400); expect(new Set(urls).size).toBe(urls.length);
    const bad = [], queue = [...urls];
    await Promise.all(Array.from({length:8}, async () => { while (queue.length) { const url = queue.pop(), [code] = await status(request, url); if (code !== 200) bad.push(code + ' ' + url); } }));
    expect(bad).toEqual([]);
    expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://vithkuqi.com/sitemap.xml');
  });
  test('kokat e sigurisë dhe të ruajtjes', async ({request}) => {
    const home = await request.get('/'), h = home.headers();
    expect(h['x-content-type-options']).toBe('nosniff'); expect(h['x-frame-options']).toBe('SAMEORIGIN'); expect(h['cache-control']).toContain('must-revalidate');
    const file = /assets\/js\/faqja-baze\.bundle\.js\?v=k-[a-f0-9]{12}/.exec(await home.text())[0];
    expect((await request.get('/' + file)).headers()['cache-control']).toContain('immutable');
    expect((await request.get('/assets/js/data.js')).headers()['cache-control']).toContain('must-revalidate');
  });
});

test('çdo adresë e shfletuesit është e njëjtë me atë të serverit', async ({page, isMobile}) => {
  test.skip(isMobile);
  await page.goto('/arkivi'); await ready(page);
  await page.waitForFunction(() => window.vkChroniclesAPI?.live?.().length > 100);
  const mine = await page.evaluate(() => {
    const out = [];
    for (const kind of ['figures', 'articles', 'books', 'materials']) for (const row of VK.visibleItems(kind)) if (!VK.isSampleItem(row, kind)) out.push(VKAdresa.path(kind, row.id));
    for (const row of vkChroniclesAPI.live()) out.push(VKAdresa.path('post', row.id));
    return out;
  });
  const xml = await (await page.request.get('/sitemap.xml')).text();
  expect(mine.filter(url => !xml.includes('com' + url + '</loc>'))).toEqual([]);
});

test('kreu → figurat → figura → mbrapa hap pas hapi', async ({page}) => {
  await page.goto('/'); await ready(page);
  await page.goto('/figurat'); await ready(page);
  await page.locator('#figTimeline [data-figure="fg-naum"]').first().click();
  await open(page);
  await expect.poll(() => path(page)).toBe('/figurat/naum-veqilharxhi');
  await expect(page).toHaveTitle(/Veqilharxhi.* · Vithkuqi___/);
  await page.goBack(); await closed(page);
  await expect.poll(() => path(page)).toBe('/figurat');
  await expect(page).toHaveTitle('Figurat e shquara të Vithkuqit · Vithkuqi___');
  expect(page.vkErrors).toEqual([]);
});

test('lidhja e drejtpërdrejtë hap figurën, kthimi çon te figurat dhe pastaj te kreu', async ({page}) => {
  await page.goto('/figurat/naum-veqilharxhi'); await ready(page); await open(page);
  await expect(page.locator('#modalBody')).toContainText('Veqilharxhi');
  await page.waitForTimeout(400);
  await page.goBack(); await expect.poll(() => path(page)).toBe('/figurat'); await ready(page); await closed(page);
  await page.goBack(); await expect.poll(() => path(page)).toBe('/');
  expect(page.vkErrors).toEqual([]);
});

test('rifreskimi mbi një figurë të hapur e mban figurën dhe kthimin', async ({page}) => {
  await page.goto('/figurat'); await ready(page);
  await page.locator('#figTimeline [data-figure="fg-naum"]').first().click(); await open(page);
  await expect.poll(() => path(page)).toBe('/figurat/naum-veqilharxhi');
  await page.reload(); await ready(page); await open(page);
  await page.waitForTimeout(400);
  await page.goBack(); await expect.poll(() => path(page)).toBe('/figurat'); await ready(page); await closed(page);
});

test('postimi me foto merr adresën e fotos dhe kthehet te arkivi', async ({page}) => {
  await page.goto('/postime/kisha-e-shen-gjergjit'); await ready(page);
  await expect(page.locator('#cinema.open, #modal.open').first()).toBeVisible();
  await expect.poll(() => path(page)).toMatch(/^\/postime\/kisha-e-shen-gjergjit/);
  await page.waitForTimeout(400);
  await page.goBack(); await expect.poll(() => path(page)).toBe('/arkivi');
  expect(page.vkErrors).toEqual([]);
});

test('harta hap lagjen nga adresa dhe mban adresën e saj', async ({page}) => {
  await page.goto('/lagjet/borisht');
  await expect(page.locator('.leaflet-popup h3')).toHaveText('Borisht');
  await expect(page).toHaveTitle(/Borisht/);
  expect(page.vkErrors).toEqual([]);
});

test('lidhjet me # punojnë brenda një faqeje me adresë të pastër', async ({page, isMobile}) => {
  test.skip(isMobile);
  await page.goto('/figurat'); await ready(page);
  const links = () => page.evaluate(() => [...document.querySelectorAll('a[href]')].filter(a => a.origin === location.origin).map(a => a.getAttribute('href')).filter(h => /\.html|faqja=/.test(h)));
  await expect.poll(links).toEqual([]);
});

test('404 ka emrin dhe rrugët e kthimit', async ({page}) => {
  await page.goto('/figurat/nuk-ekziston').catch(() => {});
  await expect(page.locator('h1')).toHaveText('Kjo faqe nuk u gjet');
  await page.getByRole('link', {name:'Figurat'}).click();
  await expect.poll(() => path(page)).toBe('/figurat');
});

test('adresat e shkruara në tekst bëhen lidhje të sigurta', async ({page}) => {
  await page.goto('/artikuj/gjetje-rasti-nga-vithkuqi'); await open(page);
  const link = page.locator('#modal .prose a[href="https://doi.org/10.3406/iliri.1991.1596"]');
  await expect(link).toHaveText('doi.org/10.3406/iliri.1991.1596'); await expect(link).toHaveAttribute('rel', 'noopener');
  // Pika dhe kllapa pas adresës mbeten jashtë saj; thonjëzat dhe etiketat nuk e hapin dot atributin.
  const html = await page.evaluate(() => { VK.DB.articles[0].body = 'Shih (https://a.al/x?b=1&c=2). Pastaj https://b.al/"onmouseover="window.__p=1 dhe <b>javascript:alert(1)</b>'; VK.readItem('articles', VK.DB.articles[0].id); const p = document.querySelector('#modal .prose p'); return [p.querySelectorAll('*').length, [...p.querySelectorAll('a')].map(a => a.href), p.textContent]; });
  expect(html).toEqual([2, ['https://a.al/x?b=1&c=2', 'https://b.al/'], 'Shih (a.al/x?b=1&c=2). Pastaj b.al/"onmouseover="window.__p=1 dhe <b>javascript:alert(1)</b>']);
});
