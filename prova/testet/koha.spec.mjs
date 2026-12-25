import AxeBuilder from '@axe-core/playwright';
import {test, expect, ready} from './ndihme.mjs';
test.use({launchOptions:{args:['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']}});

const path = page => { const url = new URL(page.url()); return url.pathname + url.search; };
const start = async (page, query = '') => { await page.goto('/koha' + query); await ready(page); await expect(page.locator('#koha.kh-ready')).toBeVisible(); };
const axis = page => expect(page.locator('.tl-timemarker-content-container').first()).toBeVisible();
const map = page => expect(page.locator('.kh-canvas.ready')).toBeVisible({timeout:20000});
const step = (page, n) => page.locator(`[data-step="${n}"]`);

test('kronologjia hapet me kartë, bosht dhe listë të plotë', async ({page}) => {
  await start(page); await axis(page);
  await expect(page).toHaveTitle(/^Vithkuqi në kohë/);
  const rows = await page.evaluate(() => VKKoha.rows.map(e => [e.id, e.year]));
  expect(rows.length).toBeGreaterThan(40);
  expect(rows.map(r => r[1])).toEqual(rows.map(r => r[1]).toSorted((a, b) => a - b));
  await expect(page.locator('.kh-card h3')).toHaveText('Gjurmët më të hershme, në Qyran');
  await expect(page.locator('.kh-list li')).toHaveCount(rows.length);
  // Çdo ngjarje ka tekst, datë dhe një burim që hapet.
  const bad = await page.evaluate(() => { const out = []; for (const e of VKKoha.rows) { VKKoha.show(e.id, {move:false}); if (!document.querySelector('.kh-card h3')?.textContent || !document.querySelector('.kh-card blockquote')?.textContent || !document.querySelector('.kh-source a')?.getAttribute('href')) out.push(e.id); } return out; });
  expect(bad).toEqual([]);
  expect(page.vkErrors).toEqual([]);
});
test('shigjetat ndryshojnë adresën, por kthimi mbrapa del nga kronologjia me një hap', async ({page}) => {
  await page.goto('/figurat'); await ready(page);
  await page.locator('#burger').click(); await page.locator('#menu a', {hasText:'Vithkuqi në kohë'}).click();
  await expect(page.locator('#koha.kh-ready')).toBeVisible(); await step(page, 1).click(); await step(page, 1).click();
  expect(path(page)).toBe('/koha?ngjarja=shen-jakovi');
  await expect(page.locator('.kh-count')).toHaveText(/^3 \/ \d+$/);
  await page.reload(); await expect(page.locator('.kh-card h3')).toHaveText(/Shën Jakovit/);
  await step(page, -1).click(); await step(page, -1).click();
  expect(path(page)).toBe('/koha'); await expect(step(page, -1)).toBeDisabled();
  // Rregulli i faqes: dritare → koleksion → Kreu. Hapat në kronologji nuk mbushin historinë.
  await page.evaluate(() => history.back()); await expect.poll(() => path(page)).toBe('/');
});
test('burimi hapet mbi faqe dhe mbyllja kthen te e njëjta ngjarje', async ({page}) => {
  await start(page, '?ngjarja=evetari-1844');
  await page.locator('.kh-source a').click();
  const layer = page.locator('#modal.open, #bookViewer.open, #viewer.open, #cinema.open');
  await expect(layer).toBeVisible(); expect(path(page)).not.toContain('/koha');
  await page.goBack(); await expect(layer).toHaveCount(0);
  await expect.poll(() => path(page)).toBe('/koha?ngjarja=evetari-1844');
  await expect(page.locator('.kh-card h3')).toBeVisible();
});
test('filtri mban vetëm llojin e zgjedhur te lista dhe te boshti', async ({page}) => {
  await start(page); await axis(page);
  await page.getByRole('button', {name:'Shkrimi dhe librat'}).click();
  const [count, onAxis, kinds] = await page.evaluate(() => [VKKoha.rows.length, VKKoha.rows.filter(e => e.year > 999).length, [...new Set(VKKoha.rows.map(e => e.kind))]]);
  expect(kinds).toEqual(['Shkrimi dhe librat']);
  await expect(page.locator('.kh-list li')).toHaveCount(count); await expect(page.locator('.tl-timemarker')).toHaveCount(onAxis);
  await expect(page.getByRole('button', {name:'Shkrimi dhe librat'})).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', {name:'Të gjitha', exact:true}).click();
  await expect(page.locator('.kh-list li')).not.toHaveCount(count);
});
test('boshti punon me tastierë, me emra shqip dhe pa etiketa të mbivendosura', async ({page, isMobile}) => {
  await start(page); await axis(page);
  const words = await page.locator('.kh-axis').evaluate(el => [el, ...el.querySelectorAll('*')].flatMap(x => [x.getAttribute('aria-label'), x.getAttribute('aria-description'), x.ariaLabel]).filter(Boolean).join(' '));
  expect(words).not.toMatch(/shown|press|space|navigation|Timeline/i); expect(words).toContain('Boshti kohor');
  const clash = await page.evaluate(() => { const rows = {}; for (const m of document.querySelectorAll('.tl-timemarker-content-container')) { const r = m.getBoundingClientRect(); (rows[Math.round(r.top)] ||= []).push([r.left, r.right]); } return Object.values(rows).flatMap(r => r.sort((a, b) => a[0] - b[0]).filter((x, i) => i && x[0] < r[i - 1][1] - 32)).length; });
  expect(clash).toBe(0);
  if (isMobile) return;
  const first = page.locator('.tl-timemarker').first();
  await first.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.kh-card h3')).toHaveText(/Shën Athanasit/);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  await expect(page.locator('.kh-card h3')).toHaveText(/Shën Jakovit/);
  const before = await page.evaluate(() => VKKoha.axis.options.scale_factor);
  await page.getByRole('button', {name:'Zmadho boshtin kohor'}).click();
  expect(await page.evaluate(() => VKKoha.axis.options.scale_factor)).toBeGreaterThan(before);
});
test('harta 3D: pika hap ngjarjet e vendit dhe harta e ndjek', async ({page}) => {
  test.setTimeout(60000);
  await start(page); await page.locator('.kh-map').scrollIntoViewIfNeeded(); await map(page);
  const spot = await page.evaluate(() => { const n = {}; for (const e of VKKoha.rows) if (e.xy) n[e.place] = (n[e.place] || 0) + 1; return Object.entries(n).find(([, count]) => count > 1)[0]; });
  const pin = page.locator(`.kh-pin[data-place="${spot}"]`), title = page.locator('.kh-card h3');
  const size = await pin.boundingBox(); expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(43.5);
  await pin.focus(); await page.keyboard.press('Enter');
  await expect(pin).toHaveClass(/\bon\b/); await expect(pin).toHaveAttribute('aria-current', 'true');
  const first = await title.textContent(); await page.keyboard.press('Enter'); await expect(title).not.toHaveText(first);
  await expect.poll(() => page.evaluate(() => { const c = VKKoha.map.getCenter(), [x, y] = VKKoha.now.xy; return Math.hypot(c.lng - x, c.lat - y) < .002 && !VKKoha.map.isMoving(); }), {timeout:15000}).toBe(true);
  expect(await page.evaluate(() => VKKoha.map.queryTerrainElevation(VKKoha.now.xy) > 1000)).toBe(true);
  expect(page.vkErrors).toEqual([]);
});
test('pa WebGL del relievi me të njëjtat pika', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'}); // harta qendërzohet pa rrëshqitje, që pika të matet në vend
  await page.addInitScript(() => { const base = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : base.call(this, type, ...rest); }; });
  await start(page); await page.locator('.kh-map').scrollIntoViewIfNeeded();
  await expect(page.locator('.kh-flat img')).toBeVisible();
  const places = await page.evaluate(() => new Set(VKKoha.rows.filter(e => e.xy).map(e => e.place)).size);
  await expect(page.locator('.kh-flat .kh-pin')).toHaveCount(places);
  const inside = await page.evaluate(() => { const box = document.querySelector('.kh-flat>div').getBoundingClientRect(); return [...document.querySelectorAll('.kh-flat .kh-pin')].every(p => { const r = p.getBoundingClientRect(), x = r.left + r.width / 2; return x > box.left && x < box.right && r.bottom > box.top && r.bottom < box.bottom; }); });
  expect(inside).toBe(true);
  // Vendet e afërta mbulohen nga katrorët e prekjes: prekja mbi pikë hap atë vend, jo fqinjin.
  const wrong = [], spot = name => page.locator(`.kh-pin[data-place="${name}"]`).evaluate(el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom - 13]; });
  for (const name of await page.locator('.kh-pin').evaluateAll(all => all.map(el => el.dataset.place))) {
    await page.locator(`.kh-pin[data-place="${name}"]`).evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
    await page.mouse.move(...await spot(name)); const label = await page.locator('.kh-pin.near').evaluateAll(all => all.map(el => el.dataset.place).join());
    await page.mouse.click(...await spot(name)); const opened = await page.evaluate(() => VKKoha.now.place);
    const shown = await page.locator('.kh-pin.on').evaluate(el => { const r = el.getBoundingClientRect(), box = document.querySelector('.kh-canvas').getBoundingClientRect(); return r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom; });
    if (opened !== name || label !== name || !shown) wrong.push([name, label, opened, shown]);
  }
  expect(wrong).toEqual([]);
});
test('asnjë faqe tjetër nuk i shkarkon hartën 3D dhe boshtin', async ({page}) => {
  const heavy = []; page.on('request', r => /harta3d|boshti\.js|koha-harta|koha-terreni|data\/koha\.js/.test(r.url()) && heavy.push(r.url()));
  await page.goto('/'); await ready(page); await page.waitForTimeout(1500);
  expect(heavy).toEqual([]);
  if (await page.locator('#burger').isVisible()) { await page.locator('#burger').click(); await expect(page.locator('#menu a', {hasText:'Vithkuqi në kohë'})).toHaveAttribute('href', /\/koha$/); }
});
test('seksioni i fshehur nuk shfaqet', async ({page}) => {
  await page.route('**/assets/js/data.js*', async route => { const r = await route.fetch(), text = await r.text(); await route.fulfill({response:r, body:text.replace(/"settings":\s*\{/, '$&"section_koha":"Fshehur",')}); });
  await page.goto('/koha'); await ready(page); await page.waitForTimeout(600);
  await expect(page.locator('.kh-card h3')).toHaveCount(0);
});
test('paneli: ngjarjet hapen, redaktohen dhe ndryshimi del te faqja', async ({page, isMobile}) => {
  test.skip(isMobile, 'Paneli provohet te kompjuteri');
  // Kopja lokale pa shenjën publike: paneli hapet pa asnjë fjalëkalim ose token të vërtetë.
  await page.route(url => url.pathname === '/koha', async route => { const r = await route.fetch(); await route.fulfill({response:r, body:(await r.text()).replace(/<meta name="?vk-public"?[^>]*>/, '')}); });
  await page.addInitScript(() => sessionStorage.setItem('vk_admin', '1'));
  await page.goto('/koha'); await ready(page);
  await page.waitForFunction(() => window.VK?.safeDraft); await page.evaluate(() => { location.hash = '#admin'; });
  await page.locator('#admin [data-tab="events"]').click();
  await expect(page.locator('#admMain .adm-row')).toHaveCount(await page.evaluate(() => VK.DB.events.length));
  await page.locator('#admMain [data-edit="shen-jakovi"]').click();
  const form = page.locator('#admMain form');
  await expect(form.locator('[name=source]')).toHaveValue(/^(materials|figures|articles|books|places)\//);
  await expect(form.locator('[name=year]')).toHaveValue('1519');
  await form.locator('[name=title]').fill('Titull prove');
  await form.locator('button[type=submit], button:not([type])').last().click();
  await expect.poll(() => page.evaluate(() => VK.DB.events.find(e => e.id === 'shen-jakovi').title)).toBe('Titull prove');
  await expect.poll(() => page.evaluate(() => VKKoha.rows.find(e => e.id === 'shen-jakovi').title)).toBe('Titull prove');
  expect(await page.evaluate(() => VK.safeDraft().events?.length)).toBeGreaterThan(40);
});
for (const theme of ['dark', 'light']) test('axe /koha ' + theme, async ({page}) => {
  await start(page, '?ngjarja=apostujt-1759'); await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme); await axis(page);
  await page.locator('.kh-map').scrollIntoViewIfNeeded(); await map(page); await page.locator('.kh-all summary').click(); await page.waitForTimeout(900);
  const {violations} = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(v => `${v.id} ×${v.nodes.length}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' ' + (n.any[0]?.message || '')).join(' , ')}`)).toEqual([]);
});
