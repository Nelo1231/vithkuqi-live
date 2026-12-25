// Kartat si lidhje të vërteta, fokusi, gjerësia 360px, prekja, temat dhe lëvizja e pakësuar.
import {test, expect, ready} from './ndihme.mjs';
import '../../assets/js/adresat.js';
const pages = ['/', ...Object.values(globalThis.VKAdresa.PAGES).map(path => '/' + path), '/fiset'];
const open = async (page, path) => { await page.goto(path); await ready(page); };
const layer = '#modal.open,#cinema.open,#bookViewer.open,#viewer.open';
const cards = {'/arkivi': '.vk-kronike-card', '/figurat': '.fig', '/dokumente': '.mat', '/artikuj': ':is(.acard,.book,.book-showcase)'};

test.describe('me tastierë', () => {
  test.skip(({isMobile}) => isMobile, 'Vetëm në kompjuter');
  for (const [path, card] of Object.entries(cards)) test('karta hapet me Enter, në skedë të re dhe e kthen fokusin: ' + path, async ({page, context}) => {
    await open(page, path);
    const link = page.locator(`#kreu ${card} a.karte-lidhje:visible`).first(); await expect(link).toHaveAttribute('href', /\w/);
    const [tab] = await Promise.all([context.waitForEvent('page'), link.click({modifiers: ['ControlOrMeta']})]);
    await tab.close(); await expect(page.locator(layer)).toHaveCount(0);
    await link.focus(); await page.keyboard.press('Enter'); await expect(page.locator(layer).first()).toBeVisible();
    await page.keyboard.press('Escape'); await expect(page.locator(layer)).toHaveCount(0); await expect(link).toBeFocused();
  });

  test('fokusi kthehet te e njëjta kartë edhe kur lista rivizatohet ndërkohë', async ({page}) => {
    await open(page, '/arkivi'); const link = page.locator('#kreu .vk-kronike-card a.karte-lidhje:visible').nth(1), href = await link.getAttribute('href');
    await link.focus(); await page.keyboard.press('Enter'); await expect(page.locator(layer).first()).toBeVisible();
    await page.evaluate(() => { for (const c of document.querySelectorAll('#kreu .vk-kronike-card')) c.replaceWith(c.cloneNode(true)); });
    await page.keyboard.press('Escape'); await expect(page.locator(layer)).toHaveCount(0); await expect.poll(() => page.evaluate(() => document.activeElement.getAttribute('href'))).toBe(href);
  });

  test('menuja e mban fokusin dhe e kthen te butoni i saj', async ({page}) => {
    await open(page, '/'); await page.locator('#burger').focus(); await page.keyboard.press('Enter'); await expect(page.locator('#menu')).toHaveClass(/open/);
    for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('#menu,#top'))).toBe(true); }
    await page.keyboard.press('Escape'); await expect(page.locator('#menu')).not.toHaveClass(/open/); await expect(page.locator('#burger')).toBeFocused();
  });

  test('lëvizja e pakësuar: dritarja hapet menjëherë dhe faqet nuk shkrihen', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.addInitScript(() => addEventListener('pagereveal', e => { window.kalim = !!e.viewTransition; }));
    await open(page, '/figurat'); await page.locator('#kreu .fig a.karte-lidhje:visible').first().click(); await expect(page.locator('#modal')).toHaveClass(/open/);
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().duration > 50 && a.effect?.target?.closest?.('#modal')).length)).toBe(0);
    await page.evaluate(() => { location.href = '/dokumente'; }); await page.waitForURL('**/dokumente'); await ready(page); expect(await page.evaluate(() => window.kalim)).toBe(false);
  });
});

test.describe('me gisht', () => {
  test.skip(({isMobile}) => !isMobile, 'Vetëm në celular');
  for (const path of pages) test('360px pa rrëshqitje anash: ' + path, async ({page}) => {
    await page.setViewportSize({width: 360, height: 740}); await open(page, path);
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight && y < 6000; y += 700) { scrollTo(0, y); await new Promise(requestAnimationFrame); } });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  // Tastet e alfabetit ndajnë 7 kolona; kronologjia dhe burimet e saj maten te provat e veta.
  const small = page => page.evaluate(() => [...document.querySelectorAll('a[href],button,select,summary')].filter(e => e.checkVisibility({visibilityProperty: true, opacityProperty: true}) && !e.closest('#admin,.kh-source,[class^=tl-]') && !e.matches('.karte-lidhje,.alpha-key,.skip') && !(getComputedStyle(e).display === 'inline' && e.closest('p,li')))
    .map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width > 2 && (r.width < 43.5 || r.height < 43.5)).map(([e, r]) => `${e.id || e.className || e.textContent.trim().slice(0, 20)} ${Math.round(r.width)}×${Math.round(r.height)}`));

  for (const path of ['/', '/arkivi', '/figurat', '/artikuj', '/dokumente', '/alfabeti', '/fiset']) test('komandat kanë 44px për gishtin: ' + path, async ({page}) => {
    await page.setViewportSize({width: 360, height: 740}); await open(page, path); expect(await small(page)).toEqual([]);
    if (path === '/') { await page.locator('#burger').click(); await expect(page.locator('#menu')).toHaveClass(/open/); expect(await small(page)).toEqual([]); }
  });

  for (const width of [360, 412]) test('dritarja e ndarjes ka butona të barabartë në një rresht: ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 820}); await open(page, '/artikuj/gjetje-rasti-nga-vithkuqi');
    await page.locator('#modal [data-share]').first().click(); await expect(page.locator('#shareSheet')).toBeVisible(); await page.locator('#shareSheet').evaluate(el => Promise.all(el.getAnimations({subtree:true}).map(x => x.finished))); // përmasat maten pas hapjes
    const rows = await page.locator('#shareSheet .sh-choices').evaluateAll(lists => lists.map(list => { const w = list.clientWidth, sum = {}; const items = [...list.children].map(e => { const r = e.getBoundingClientRect(), text = document.createRange(); text.selectNodeContents(e.lastChild); sum[Math.round(r.top)] = (sum[Math.round(r.top)] || 0) + r.width; return {name: e.textContent, height: Math.round(r.height), lines: text.getClientRects().length, gap: text.getBoundingClientRect().left - e.querySelector('svg').getBoundingClientRect().right}; }); return {items, full: Object.values(sum).every(x => x > w - 12)}; }));
    for (const row of rows) { expect(row.full).toBe(true); for (const item of row.items) { expect(item.height, item.name).toBe(rows[0].items[0].height); expect(item.height).toBeGreaterThanOrEqual(44); expect(item.lines, item.name).toBe(1); expect(item.gap, item.name).toBeLessThan(12); } }
  });
});

for (const theme of ['dark', 'light']) test('leximi: pa vrima mes fjalëve dhe zgjedhja lexohet, tema ' + theme, async ({page}) => {
  await page.addInitScript(value => localStorage.setItem('vk_theme', value), theme); await open(page, '/artikuj/gjetje-rasti-nga-vithkuqi');
  const text = await page.locator('#modal .prose p').evaluateAll(all => all.map(p => getComputedStyle(p)).map(s => [s.textAlign, s.textIndent]));
  expect(text[0][1]).toBe('0px'); expect(text.filter(([align]) => align === 'justify')).toEqual([]);
  await open(page, '/dokumente/poster-shen-maria'); await expect(page.locator('#modal .seg button.on').first()).toBeVisible();
  // Rregulli WCAG: 4.5 mes tekstit dhe sfondit të butonit të zgjedhur.
  await expect.poll(() => page.locator('#modal .seg button.on').evaluateAll(all => Math.min(...all.map(e => { const s = getComputedStyle(e), light = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, [a, z] = [light(s.color), light(s.backgroundColor)].sort((m, n) => n - m); return (a + .05) / (z + .05); })))).toBeGreaterThan(4.5);
});

test('gjendja e kalimit të miut vlen vetëm aty ku ka mi', async ({page}) => {
  await open(page, '/');
  expect(await page.evaluate(() => { const out = [], walk = (rules, ok) => { for (const r of rules) { if (r.selectorText && /:hover/.test(r.selectorText) && !ok && !/adm-|#admin/.test(r.selectorText)) out.push(r.selectorText); if (r.cssRules && !r.selectorText) walk(r.cssRules, ok || /hover:\s*hover/.test(r.conditionText || '')); } }; for (const s of document.styleSheets) if (/faqja\.bundle/.test(s.href)) walk(s.cssRules, false); return out; })).toEqual([]);
});

test('paletat e tjera shkarkohen vetëm kur zgjidhen dhe mbahen mend', async ({page}) => {
  const asked = []; page.on('request', r => { if (r.url().includes('paletat.bundle')) asked.push(r.url()); });
  const token = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--vk-remap-b9dc6e').trim());
  await open(page, '/'); expect(await token()).toBe('#b6d3ec'); expect(asked).toEqual([]);
  await page.locator('#burger').click(); await page.locator('[data-swatch="rose"]').click(); await expect.poll(token).toBe('#f0c4d3'); expect(asked.length).toBe(1);
  // Kur faqja rihapet, ngjyra e zgjedhur është aty që në fillim.
  for (const path of ['/figurat', '/harta']) { await page.goto(path, {waitUntil:'domcontentloaded'}); expect(await token(), path).toBe('#f0c4d3'); }
  await page.goto('/fiset'); expect(await token()).toBe('#f0c4d3');
});
