// Çdo faqe publike nga adresa e saj, kokat e çdo zëri, ndarja, gjuha, pamja dhe leximi pa internet.
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test, expect, ready} from './ndihme.mjs';
import '../../assets/js/adresat.js';

const root = fileURLToPath(new URL('../../', import.meta.url)), A = globalThis.VKAdresa;
const settings = JSON.parse(/"settings":\s*(\{[\s\S]*?\n \})/.exec(readFileSync(root + 'assets/js/data.js', 'utf8'))[1]);
const closed = id => ['Fshehur', 'Së shpejti'].includes(id === 'muzeu' ? settings.museumStatus : id === 'forumi' ? settings.forumStatus || 'Fshehur' : settings['section_' + id]);
const pages = [['/', ''], ...Object.entries(A.PAGES).map(([id, path]) => ['/' + path, id])];
const maps = ['/harta', '/kishat', '/lagjet/borisht'], families = ['/fiset', '/fiset/borisht'];

// Kërkesat e dështuara të faqes vetë; ato që shfletuesi i ndal vetë kur faqja mbyllet nuk janë gabime.
const failures = (page, baseURL) => { const list = []; page.on('requestfailed', r => { if (r.url().startsWith(baseURL) && !/ERR_ABORTED/.test(r.failure()?.errorText)) list.push(r.failure().errorText + ' ' + r.url()); }); return list; };
const narrow = page => page.setViewportSize({width:360, height:740});
const settled = async page => { await ready(page); await page.waitForTimeout(700); };
const overflow = page => page.evaluate(() => {
  if (document.documentElement.scrollWidth <= innerWidth) return [];
  return [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map(el => el.tagName + '#' + el.id + '.' + el.className);
});
const headings = page => page.evaluate(() => [...document.querySelectorAll('h1,h2')].filter(el => el.checkVisibility({visibilityProperty:true}) && !el.closest('[aria-hidden="true"],.menu,.modal')).map(el => el.tagName + ' ' + el.textContent.trim()));

for (const [path, id] of pages) test('faqja ' + path, async ({page, isMobile, baseURL}) => {
  if (isMobile) await narrow(page);
  const lost = failures(page, baseURL), response = await page.goto(path); await settled(page);
  expect(response.status()).toBe(200); expect(new URL(page.url()).pathname).toBe(path);
  if (id && closed(id)) await expect(page.locator('#kreu')).toContainText(/Së shpejti|I padisponueshëm/);
  else {
    const list = await headings(page);
    expect(list.filter(h => h.startsWith('H1')).length, list.join(' | ')).toBeLessThanOrEqual(1);
    expect(list.length, 'titulli i faqes').toBeGreaterThan(0);
    if (id && id !== 'koha') expect(list, 'një titull i vetëm për faqen').toHaveLength(1);
  }
  expect(await overflow(page)).toEqual([]);
  // Poshtë faqes ngarkohen fotot dhe kartat e tjera.
  await page.evaluate(() => scrollTo({top:document.body.scrollHeight, behavior:'instant'})); await page.waitForTimeout(500);
  expect(await overflow(page)).toEqual([]); expect(lost).toEqual([]); expect(page.vkErrors).toEqual([]);
});
for (const path of maps) test('harta ' + path, async ({page, isMobile, baseURL}) => {
  if (isMobile) await narrow(page);
  const lost = failures(page, baseURL); await page.goto(path); await expect(page.locator('#map .leaflet-image-layer').first()).toBeAttached({timeout:15000}); await page.waitForTimeout(900);
  const pins = await page.locator('.place-pin').evaluateAll(list => list.map(el => el.getBoundingClientRect()).filter(r => r.width && Math.min(r.width, r.height) < 24).length); expect(pins, 'shenja nën 24 px').toBe(0);
  expect(await overflow(page)).toEqual([]); expect(lost).toEqual([]); expect(page.vkErrors).toEqual([]);
});
for (const path of families) test('fiset ' + path, async ({page, isMobile, baseURL}) => {
  if (isMobile) await narrow(page);
  const lost = failures(page, baseURL); await page.goto(path); await page.waitForTimeout(1200);
  expect(await headings(page)).toEqual([expect.stringMatching(/^H1 /)]); expect(await overflow(page)).toEqual([]); expect(lost).toEqual([]); expect(page.vkErrors).toEqual([]);
});

test.describe('Kokat e faqeve', () => {
  test.skip(({isMobile}) => isMobile, 'I njëjti server për të dy pajisjet');
  const html = async (request, path) => { const r = await request.get(path, {headers:{Accept:'text/html'}, maxRedirects:0}); expect(r.status(), path).toBe(200); return r.text(); };
  const decode = text => text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const head = text => {
    const all = re => [...text.matchAll(re)].map(m => decode(m[1]));
    const one = (name, re) => { const found = all(re); expect(found, name).toHaveLength(1); return found[0]; };
    return {title:one('title', /<title>([^<]*)<\/title>/g), canonical:one('canonical', /<link rel="canonical" href="([^"]*)"/g), description:one('description', /<meta name="description" content="([^"]*)"/g),
      og:Object.fromEntries(['title', 'description', 'image', 'url', 'type'].map(k => [k, one('og:' + k, new RegExp(`<meta property="og:${k}" content="([^"]*)"`, 'g'))])), robots:all(/<meta name="robots" content="([^"]*)"/g), json:JSON.parse(one('ld+json', /<script type="application\/ld\+json">(.*?)<\/script>/g))};
  };
  const good = async (request, path, name) => {
    const h = head(await html(request, path)), image = new URL(h.og.image);
    expect(h.canonical).toBe('https://vithkuqi.com' + path); expect(h.og.url).toBe(h.canonical);
    expect(h.title.toLowerCase()).toContain(name.toLowerCase()); expect(h.title).toMatch(/Vithkuqi___$/); expect(h.og.title.toLowerCase()).toContain(name.toLowerCase());
    expect(h.og.description).toBe(h.description); expect(h.description.length, h.description).toBeGreaterThanOrEqual(30); expect(h.description).not.toMatch(/undefined|null|\[object|^(?:Poster|Fletëpalosje|@)/);
    expect(JSON.stringify(h.json)).toContain(h.canonical);
    expect(image.origin).toBe('https://vithkuqi.com'); expect((await request.get(image.pathname)).status(), image.pathname).toBe(200);
    return h;
  };
  // Nga sitemap-i: zëri i parë dhe i fundit i çdo lloji, që shtimet e reja të kontrollohen vetë.
  const kinds = {figura:'figurat', dokumente:'dokumente', libra:'libra', artikuj:'artikuj', postime:'postime', lagje:'lagjet', kisha:'kishat', manastire:'manastiret', kroje:'krojet', ura:'urat', toponime:'toponimet', objekte:'objektet', fshatra:'fshatrat'};
  for (const [label, prefix] of Object.entries(kinds)) test('zëri: ' + label, async ({request}) => {
    const xml = await (await request.get('/sitemap.xml')).text(), list = [...xml.matchAll(new RegExp(`<loc>https://vithkuqi\\.com(/${prefix}/[^<]+)</loc>`, 'g'))].map(m => m[1]);
    expect(list.length).toBeGreaterThan(1); const seen = [];
    for (const path of new Set([list[0], list.at(-1)])) {
      const text = await html(request, path), name = decode(/<meta property="og:title" content="([^"]*)"/.exec(text)[1]).split(' · ')[0];
      // Adresa dhe titulli flasin për të njëjtin zë.
      const words = A.slug(name).split('-').filter(w => w.length > 3), hits = words.filter(w => path.includes(w)); if (prefix !== 'figurat' && prefix !== 'dokumente') expect(hits.length, path + ' ~ ' + name).toBeGreaterThan(0);
      const h = await good(request, path, name); expect(h.robots).toEqual([]); expect(h.og.type).toMatch(/^(?:article|profile)$/); seen.push(h);
    }
    expect(seen[0].description).not.toBe(seen[1].description); expect(seen[0].title).not.toBe(seen[1].title);
  });
  test('faqet: titull dhe përshkrim i veçantë, seksionet e mbyllura jashtë kërkimit', async ({request}) => {
    const titles = new Set(), texts = new Set(), xml = await (await request.get('/sitemap.xml')).text();
    for (const [path, id] of [...pages, ['/harta', 'harta'], ['/kishat', 'x'], ['/lagjet', 'x'], ['/krojet', 'x']]) {
      const h = head(await html(request, path)); titles.add(h.title); texts.add(h.description);
      expect(h.canonical).toBe('https://vithkuqi.com' + path); expect(h.robots, path).toEqual(closed(id) ? ['noindex'] : []);
      if (closed(id)) expect(xml).not.toContain('com' + path + '</loc>');
    }
    expect(titles.size).toBe(pages.length + 4); expect(texts.size).toBe(pages.length + 4);
  });
});

test.describe('Ndarja', () => {
  const targets = [['/figurat/naum-veqilharxhi', '#modal [data-share]'], ['/dokumente/poster-shen-maria', '#modal [data-share]'], ['/artikuj/evetari-1844-kur-vithkuqi-i-dha-shqipes-shkronjat-dhe-abetaren-e-pare', '#modal [data-share]'], ['/postime/kisha-e-shen-gjergjit', '#cinemaShare']];
  for (const [path, button] of targets) test('jep adresën e pastër: ' + path, async ({page}) => {
    await page.addInitScript(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => { window.__copied.push(text); }}}); });
    await page.goto(path); await settled(page); await page.locator(button).first().click();
    const sheet = page.locator('#shareSheet'); await expect(sheet).toBeVisible();
    await sheet.getByRole('button', {name:'Kopjo lidhjen'}).click(); await expect(sheet.locator('[role=status]')).toHaveText('U kopjua.');
    expect(await page.evaluate(() => window.__copied)).toEqual(['https://vithkuqi.com' + path]);
    expect(decodeURIComponent(await sheet.getByRole('link', {name:'WhatsApp'}).getAttribute('href'))).toContain('https://vithkuqi.com' + path);
    await page.keyboard.press('Escape'); await expect(sheet).toHaveCount(0); expect(page.vkErrors).toEqual([]);
  });
});

test('gjuha ndryshon, mbahet dhe kthehet te shqipja pa humbur tekst', async ({page}) => {
  await page.goto('/figurat'); await settled(page);
  const text = () => page.locator('#figurat h2').first().textContent(), link = page.locator('#menuLinks a[href="/harta"]'), before = [await text(), await link.textContent()];
  await page.locator('[data-language]').selectOption('en'); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); await expect(link).toContainText(/map/i);
  await page.reload(); await settled(page); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); await expect(page.locator('[data-language]')).toHaveValue('en');
  await page.locator('#figTimeline [data-figure]').first().click(); await expect(page.locator('#modal')).toHaveClass(/open/); await page.keyboard.press('Escape');
  for (const code of ['el', 'de', 'sq']) { await page.locator('[data-language]').selectOption(code); await expect(page.locator('html')).toHaveAttribute('lang', code); }
  await expect.poll(async () => [await text(), await link.textContent()]).toEqual(before); expect(page.vkErrors).toEqual([]);
});

test('pamja dhe ngjyra mbahen pas rifreskimit dhe në faqet e tjera', async ({page}) => {
  await page.goto('/figurat'); await settled(page); await page.locator('#burger').click();
  for (const theme of ['light', 'dark', 'light']) { await page.locator(`[data-theme-set="${theme}"]`).click(); await expect(page.locator('html')).toHaveAttribute('data-theme', theme); await expect(page.locator(`[data-theme-set="${theme}"]`)).toHaveAttribute('aria-checked', 'true'); }
  await page.locator('[data-swatch="river"]').click(); await expect(page.locator('html')).toHaveAttribute('data-palette', 'river'); await expect(page.locator('[data-swatch="river"]')).toHaveAttribute('aria-pressed', 'true');
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  for (const path of ['/', '/arkivi']) { await page.goto(path); await expect(page.locator('html'), path).toHaveAttribute('data-theme', 'light'); await expect(page.locator('html'), path).toHaveAttribute('data-palette', 'river'); }
  // Harta ka vetëm pamjen e errët; prej zgjedhjeve merr ngjyrën.
  await page.goto('/harta'); await expect(page.locator('html')).toHaveAttribute('data-palette', 'river');
  await page.goto('/arkivi'); await settled(page);
  await page.locator('#burger').click(); await page.locator('[data-swatch="forest"]').click(); await expect(page.locator('html')).not.toHaveAttribute('data-palette', /./);
  expect(page.vkErrors).toEqual([]);
});

test.describe('Pa internet', () => {
  test.skip(({isMobile}) => isMobile, 'I njëjti service worker për të dy pajisjet'); test.setTimeout(60000);
  // Vetëm këtu lejohet service worker-i: vizita e parë e ruan, pastaj rrjeti fiket.
  const visit = async (browser, baseURL) => {
    const context = await browser.newContext({baseURL, serviceWorkers:'allow', locale:'sq-AL', timezoneId:'Europe/Tirane'}), host = new URL(baseURL).host;
    await context.route(url => url.host !== host && /^https?:$/.test(url.protocol), r => r.abort());
    const page = await context.newPage(); await page.goto('/'); await ready(page);
    await page.evaluate(() => navigator.serviceWorker.ready.then(r => r.active.state === 'activated' || new Promise(done => r.active.addEventListener('statechange', done, {once:true}))));
    await page.reload(); await ready(page); return {context, page};
  };
  const styled = page => page.evaluate(() => [...document.styleSheets].filter(s => s.href).length > 0 && getComputedStyle(document.body).margin === '0px');
  test('hapen kreu, harta, fiset dhe adresat e brendshme', async ({browser, baseURL}) => {
    const {context, page} = await visit(browser, baseURL);
    try {
      const saved = await page.evaluate(async () => { const out = []; for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) out.push(new URL(r.url).pathname); return out; });
      expect(saved).toEqual(expect.arrayContaining(['/index.html', '/harta.html', '/fiset.html']));
      // Përmbajtja që ndryshon administratori nuk mbetet në pajisje.
      expect(saved.filter(p => /admin|uploads|\/data\.js$|pamje-lokale/.test(p))).toEqual([]);
      await context.setOffline(true);
      for (const [path, seen] of [['/', '#heroTitle'], ['/harta', '#map'], ['/lagjet/borisht', '#map'], ['/figurat/naum-veqilharxhi', '#top'], ['/fiset', 'h1'], ['/fiset/borisht', 'h1']]) {
        expect((await page.goto(path)).status(), path).toBe(200); await expect(page.locator(seen).first(), path).toBeVisible(); expect(await styled(page), path + ' ka stil').toBe(true);
      }
    } finally { await context.close(); }
  });
  // sw.js nuk e ruan data.js me qëllim; vendet dhe historikët vijnë nga atlasi i ruajtur.
  test('harta tregon vendet', async ({browser, baseURL}) => {
    const {context, page} = await visit(browser, baseURL), errors = []; page.on('pageerror', e => errors.push(e.message));
    try {
      const pins = page.locator('#map .place-pin'); await page.goto('/harta'); await expect(pins.first()).toBeVisible(); await page.waitForTimeout(800); const online = await pins.count(); expect(online).toBeGreaterThan(5);
      await context.setOffline(true); await page.goto('/harta'); await expect(pins).toHaveCount(online, {timeout:8000});
      await page.goto('/lagjet/borisht'); await expect(page.locator('body')).toContainText('Borisht'); await expect(page.locator('#map .place-pin:visible').first()).toBeVisible();
      expect(errors).toEqual([]);
    }
    finally { await context.close(); }
  });
});
test('skedarët e listuar për lexim pa internet ekzistojnë', () => {
  const sw = readFileSync(root + 'sw.js', 'utf8'), list = [...sw.matchAll(/'((?:assets|data)\/[\w./-]+\.\w+)'/g)].map(m => m[1]);
  expect(list.length).toBeGreaterThan(8); expect(list.filter(f => !existsSync(root + f))).toEqual([]);
});
