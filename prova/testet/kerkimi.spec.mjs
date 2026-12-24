import AxeBuilder from '@axe-core/playwright';
import {test, expect, ready} from './ndihme.mjs';

const rows = page => page.locator('#searchResults a.sres');
const status = page => page.locator('.kerko__gjendja');
async function open(page, path = '/figurat') {
  await page.goto(path); await ready(page);
  await page.locator('#searchBtn').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#search')).toHaveClass(/open/); await expect(page.locator('#searchInput')).toBeFocused();
  await page.waitForFunction(() => window.VKKerko?.stats.zera > 100 && window.vkChroniclesAPI?.live().length > 0);
}
async function ask(page, query) {
  await page.locator('#searchInput').fill(query);
  await expect(status(page)).toHaveText(/rezultat|përputhje/);
  await page.waitForFunction(q => VKKerko.search(q, {limit:1}).then(r => (document.querySelector('#searchResults a.sres')?.dataset.id || '') === (r[0]?.id || '')), query);
}
const axe = async (page, area) => (await new AxeBuilder({page}).include(area).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze())
  .violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' , ')}`);

test('gjen me theksa, pa theksa, me gabime dhe me fillim fjale', async ({page}) => {
  await open(page);
  const first = {
    'veqilharxhi':/^Naum Panajot Bredhi/, 'veqilharxi':/^Naum Panajot Bredhi/, 'VEQILHARXHI':/^Naum Panajot Bredhi/, 'veqilh':/Veqilharxhi/,
    'Shën Mëria':/^Kisha e Shën Marisë/, 'shen meria':/^Kisha e Shën Marisë/, 'lagja borisht':/^Borisht$/, 'krojet':/^Krojet dhe burimet/,
    'evetari':/^Ëvetari \(1844\)$/, 'ëvetari':/^Ëvetari \(1844\)$/, 'kryeengjejt':/^Kisha e Kryeengjëjve/, 'grameno varri':/^Varri i pagëzimit/, 'vangjush mio':/^Vangjush Mio$/, 'alfabeti':/^Alfabeti i Vithkuqit$/, 'saraq':/^Saraqi$/
  };
  const found = await page.evaluate(async list => Promise.all(list.map(async q => (await VKKerko.search(q, {limit:1}))[0]?.title || '')), Object.keys(first));
  Object.values(first).forEach((rule, n) => expect.soft(found[n], Object.keys(first)[n]).toMatch(rule));
  const same = await page.evaluate(async () => { const ids = async q => (await VKKerko.search(q, {limit:20})).map(r => r.id).join(); return [await ids('Shën Mëria') === await ids('shen meria'), await ids('Çërmëç') === await ids('cermec'), (await ids('Çërmëç')).length > 0]; });
  expect(same).toEqual([true, true, true]);
  expect((await page.evaluate(() => VKKerko.search('krojet', {limit:6}))).slice(1).every(r => r.kind === 'Krua')).toBe(true);
  const stats = await page.evaluate(() => VKKerko.stats); console.log('Indeksi:', JSON.stringify(stats)); expect(stats.pune_ms).toBeLessThan(2500);
  expect(page.vkErrors).toEqual([]);
});

test('kërkimi nuk nxjerr kurrë zëra të fshehur, privatë, të planifikuar ose shembuj', async ({page}) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const D = VK.DB, base = {title:'Zogëza Provake', name:'Zogëza Provake', body:'zogezaprove', bio:'zogezaprove', about:'zogezaprove', excerpt:'zogezaprove', description:'zogezaprove', summary:'zogezaprove', caption:'zogezaprove', visibility:'Publikuar', status:'Publikuar'};
    const shown = D.figures.find(f => VK.visibleItems('figures').includes(f)), samples = [];
    for (const col of ['figures', 'materials', 'books', 'articles', 'news', 'media', 'churches', 'investments', 'promos', 'daily', 'music', 'museum', 'words', 'diaspora']) {
      D[col] ||= [];
      for (const x of D[col]) if (!VK.visibleItems(col).includes(x)) samples.push(col + '/' + x.id);
      const model = D[col].find(x => VK.visibleItems(col).includes(x)) || shown;
      for (const [n, change] of [{visibility:'Fshehur'}, {visibility:'Privat'}, {visibility:'Draft'}, {visibility:'Së shpejti'}, {title:'Shembull: Zogëza Provake', name:'Shembull: Zogëza Provake'}].entries()) D[col].push({...model, ...base, ...change, id:'prove-' + col + n});
    }
    D.figures.push({...shown, ...base, id:'prove-e-hapur'});
    dispatchEvent(new Event('vk-content')); await new Promise(r => setTimeout(r, 400));
    const ids = new Set(); for (const q of ['zogëza', 'zogezaprove', 'provake', 'shembull', 'shembull zogeza']) for (const r of await VKKerko.search(q, {limit:999})) ids.add(r.id);
    const all = new Set(); for (const c of 'abcdefghijklmnopqrstuvwxyz') for (const r of await VKKerko.search(c, {limit:9999})) all.add(r.id);
    return {found:[...ids].filter(id => /prove-/.test(id)), leaked:samples.filter(id => all.has(id)), samples:samples.length, listed:[...all].filter(id => /prove-/.test(id)), groups:[...new Set([...all].map(id => id.split('/')[0]))]};
  });
  expect(out.found).toEqual(['figures/prove-e-hapur']); expect(out.listed).toEqual(['figures/prove-e-hapur']);
  expect(out.samples).toBeGreaterThan(5); expect(out.leaked).toEqual([]);
  for (const locked of ['room', 'music', 'forum', 'churches', 'investments', 'promos']) expect(out.groups).not.toContain(locked);
  // Seksionet e mbyllura nuk kanë faqe te rezultatet.
  const pages = await page.evaluate(async () => { const s = []; for (const q of ['muzeu', 'fjalori', 'diaspora', 'agoraja', 'fiset', 'muzika', 'harta', 'alfabeti']) s.push(...(await VKKerko.search(q, {limit:99})).filter(r => r.id.startsWith('page/')).map(r => r.id)); return s; });
  for (const locked of ['muzeu', 'fjalori', 'diaspora', 'forumi', 'fiset', 'muzika']) expect(pages).not.toContain('page/' + locked);
  expect(pages).toEqual(expect.arrayContaining(['page/harta', 'page/alfabeti']));
});

test('postimet e fshehura ose të planifikuara mbeten jashtë', async ({page}) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const real = vkChroniclesAPI.live, model = {...real()[0]};
    vkChroniclesAPI.live = () => [...real(), ...[{visibility:'Fshehur'}, {visibility:'Publikuar', scheduled:true}, {visibility:'Privat'}].map((x, n) => ({...model, visibility:'Publikuar', ...x, id:'prove-' + n, title:'Zogëza e arkivit'}))];
    dispatchEvent(new Event('vk-archive')); await new Promise(r => setTimeout(r, 400));
    return (await VKKerko.search('zogëza', {limit:99})).map(r => r.id).filter(id => id.includes('prove-'));
  });
  expect(out).toEqual([]);
});

test('tastiera: shigjetat, Enter, Esc dhe kthimi i fokusit', async ({page, isMobile}) => {
  await open(page); await ask(page, 'vangjush mio');
  await page.keyboard.press('ArrowDown'); await expect(rows(page).nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown'); await expect(rows(page).nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await expect(page.locator('#searchInput')).toBeFocused();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('End'); await expect(rows(page).last()).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('#search')).not.toHaveClass(/open/); await expect(page.locator('#searchBtn')).toBeFocused();
  await expect(page.locator('#search')).toHaveAttribute('aria-hidden', 'true');
  await page.keyboard.press('Enter'); await expect(page.locator('#searchInput')).toBeFocused();
  // Tab mbetet brenda dritares.
  await page.keyboard.press('Shift+Tab'); expect(await page.evaluate(() => document.getElementById('search').contains(document.activeElement))).toBe(true);
  await page.locator('#searchInput').focus(); await ask(page, 'vangjush mio');
  if (isMobile) { await page.keyboard.press('ArrowDown'); }
  await page.keyboard.press('Enter');
  await expect(page.locator('#modal')).toHaveClass(/open/); await expect(page.locator('#modalBody h2')).toContainText('Vangjush Mio');
  await expect(page.locator('#search')).not.toHaveClass(/open/);
  await expect.poll(() => page.evaluate(() => document.getElementById('modal').contains(document.activeElement))).toBe(true);
  expect(page.vkErrors).toEqual([]);
});

test('Esc mbyll vetëm kërkimin kur poshtë është hapur një figurë', async ({page}) => {
  await page.goto('/figurat/vangjush-mio'); await ready(page); await expect(page.locator('#modal')).toHaveClass(/open/);
  await page.keyboard.press('Control+k'); await expect(page.locator('#search')).toHaveClass(/open/);
  await page.keyboard.press('Escape'); await expect(page.locator('#search')).not.toHaveClass(/open/);
  await expect(page.locator('#modal')).toHaveClass(/open/); await expect(page.locator('body')).toHaveClass(/lock/);
});

test('rezultatet janë lidhje me adresa që hapen', async ({page, context, request, isMobile}) => {
  await open(page); await ask(page, 'shen nikodhimi');
  const hrefs = await rows(page).evaluateAll(list => list.map(a => a.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(4);
  for (const href of hrefs) { expect(href).toMatch(/^\/[a-z-]+\/[a-z0-9-]+$/); expect((await request.get(href, {maxRedirects:0})).status(), href).toBe(200); }
  await expect(rows(page).first().locator('mark').first()).toBeVisible();
  if (isMobile) return;
  const tab = context.waitForEvent('page'); await rows(page).first().click({modifiers:['Control']});
  expect(new URL((await tab).url()).pathname).toBe(hrefs[0]);
  await expect(page.locator('#search')).toHaveClass(/open/);
});

test('hapja e një rezultati dhe Back', async ({page}) => {
  await open(page); await ask(page, 'turtulli');
  await rows(page).first().click();
  await expect(page.locator('#modal')).toHaveClass(/open/); await expect(page).toHaveURL(/\/figurat\/thoma-turtulli$/);
  await page.goBack(); await expect(page.locator('#modal')).not.toHaveClass(/open/); await expect(page.locator('#search')).not.toHaveClass(/open/); await expect(page).toHaveURL(/\/figurat$/);
  expect(page.vkErrors).toEqual([]);
});

test('vendet hapen te harta', async ({page}) => {
  await open(page); await ask(page, 'kroi i blushit');
  await rows(page).first().click(); await expect(page).toHaveURL(/\/krojet\/kroi-i-blushit$/);
});

test('/?kerko= hap kërkimin, adresa ndahet dhe Back e mbyll', async ({page, isMobile}) => {
  await page.goto('/alfabeti'); await ready(page);
  await page.goto('/?kerko=shen+meria'); await ready(page);
  await expect(page.locator('#search')).toHaveClass(/open/); await expect(page.locator('#searchInput')).toHaveValue('shen meria');
  await expect(rows(page).first()).toContainText('Shën Marisë'); await expect(page).toHaveURL(/\/\?kerko=shen\+meria$/);
  await page.locator('#searchInput').fill('borisht'); await expect(page).toHaveURL(/\/\?kerko=borisht$/);
  await page.goBack(); await expect(page.locator('#search')).not.toHaveClass(/open/); expect(new URL(page.url()).search).toBe('');
  // Te telefoni kthimi.js kërkon dy prekje për të dalë nga kreu.
  if (!isMobile) { await page.goBack(); await expect(page).toHaveURL(/\/alfabeti$/); }
});

test('kërkimi bosh, filtrat dhe rasti pa rezultat', async ({page}) => {
  await open(page);
  await expect(status(page)).toContainText('Zgjidh një lloj'); expect(await rows(page).count()).toBeLessThanOrEqual(4);
  const kinds = page.locator('#search .kerko__llojet').first();
  await kinds.getByRole('button', {name:/^Figura/}).click(); await expect(status(page)).toHaveText(/^\d+ zëra$/); await expect(kinds.getByRole('button', {name:/^Figura/})).toHaveAttribute('aria-pressed', 'true');
  await ask(page, 'naum'); // Filtri mbetet; "Të gjitha" i kthen të gjitha llojet.
  await kinds.getByRole('button', {name:/^Të gjitha/}).click(); await expect(status(page)).toHaveText(/^\d+ rezultate$/);
  await ask(page, 'grameno varri'); await expect(kinds).toBeHidden();
  await page.locator('#searchInput').fill('vikqilargji'); await expect(status(page)).toHaveText('Asnjë rezultat për “vikqilargji”.');
  await page.locator('.kerko__ndihme button').first().click(); await expect(rows(page).first()).toBeVisible();
  await page.locator('#searchInput').fill('qzxqzx'); await expect(page.locator('.kerko__ndihme')).toContainText('Provo një fjalë më të shkurtër');
});

test('përmbajtja shfaqet si tekst, jo si HTML', async ({page}) => {
  await open(page);
  await page.evaluate(() => { const model = VK.visibleItems('figures')[0]; VK.DB.figures.push({...model, id:'prove-html', name:'Zogëza <img src=x onerror="window.prishur=1">', bio:'<script>window.prishur=1</script> zogëza', short:'<b>zogëza</b>', portrait:'javascript:alert(1)'}); dispatchEvent(new Event('vk-content')); });
  await page.waitForTimeout(400); await ask(page, 'zogëza');
  await expect(rows(page).first()).toContainText('<img src=x'); expect(await rows(page).first().locator('img, script, b b').count()).toBe(0); expect(await page.evaluate(() => window.prishur)).toBeUndefined();
});

test('pa bibliotekën e indeksit kërkimi punon me përputhje të thjeshtë', async ({page}) => {
  await page.route('**/assets/vendor/kerkim.js*', r => r.abort());
  await open(page); await ask(page, 'shen marise');
  await expect(rows(page).first()).toContainText('Shën Marisë'); expect(await page.evaluate(() => VKKerko.stats.terma)).toBe(0);
});

test('"Të lidhura" vjen nga të dhënat dhe nuk përsërit dritaren', async ({page}) => {
  await page.goto('/figurat/vangjush-mio'); await ready(page);
  const strip = page.locator('#modalBody .lidhur'); await expect(strip).toBeVisible({timeout:12000});
  const links = strip.locator('a'); expect(await links.count()).toBeLessThanOrEqual(4);
  await expect(strip).toContainText('Sokrat Mio'); await expect(strip).not.toContainText('Vangjush Mio');
  expect(await strip.evaluate(node => node === node.parentElement.lastElementChild)).toBe(true);
  await links.filter({hasText:'Sokrat Mio'}).click(); await expect(page.locator('#modalBody h2')).toContainText('Sokrat Mio'); await expect(page).toHaveURL(/\/figurat\/sokrat-mio$/);
  // Posteri i Bimarës është tashmë te dritarja e tij.
  await page.goto('/figurat/athanas-bimara'); await ready(page); await expect(strip).toBeVisible({timeout:12000});
  await expect(strip).toContainText('Borisht'); expect(await strip.locator('a[href^="/dokumente/"]').count()).toBe(0);
  // Pa asnjë lidhje në të dhëna nuk shfaqet asgjë.
  expect(await page.evaluate(() => VKKerko.related('figures', 'fg-vaske-kolaci'))).toEqual([]);
  expect(await page.evaluate(() => VKKerko.related('figures', 'nuk-ekziston'))).toEqual([]);
  expect(page.vkErrors).toEqual([]);
});

for (const theme of ['dark', 'light']) test('axe dhe gjerësia, tema ' + theme, async ({page, isMobile}) => {
  if (isMobile) await page.setViewportSize({width:360, height:740});
  await open(page); await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme); await page.waitForTimeout(700);
  expect.soft(await axe(page, '#search')).toEqual([]);
  await ask(page, 'shen meria'); await page.waitForTimeout(500);
  expect.soft(await axe(page, '#search')).toEqual([]);
  expect(await page.evaluate(() => { const s = document.getElementById('search'); return [s.scrollWidth <= s.clientWidth, document.documentElement.scrollWidth <= innerWidth]; })).toEqual([true, true]);
  const small = await page.locator('#search :is(a,button,input)').evaluateAll(list => list.filter(n => n.getClientRects().length).map(n => n.getBoundingClientRect()).filter(r => r.height < 43.5 || r.width < 43.5).length); expect(small).toBe(0);
  await page.locator('#searchInput').fill('vikqilargji'); await expect(page.locator('.kerko__ndihme button').first()).toBeVisible(); await page.waitForTimeout(400);
  expect.soft(await axe(page, '#search')).toEqual([]);
  await page.goto('/figurat/vangjush-mio'); await ready(page); await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
  await expect(page.locator('.lidhur')).toBeVisible({timeout:12000}); await page.waitForTimeout(600);
  expect.soft(await axe(page, '.lidhur')).toEqual([]);
});
