import AxeBuilder from '@axe-core/playwright';
import {test, expect, ready} from './ndihme.mjs';
import {sample} from './pdf-prove.mjs';
import {pieces} from '../../cloudflare/worker.mjs';

const DOC = '/dokumente/vithkuqi-nje-vendbanim-bizantin', FILE = /vithkuqi-vendbanim-bizantin-icfar-2024\.pdf/;
const REAL = '/dokumente/evetari-i-naumit-me-1845-studimi-i-rexhep-qosjes', IMAGES = '/dokumente/broshure-shen-maria';
const bytes = sample();
const serve = page => page.route(FILE, r => r.fulfill({contentType:'application/pdf', body:bytes}));
const reader = page => page.locator('#modal.open .lexues');
const loaded = page => expect(reader(page)).toHaveAttribute('data-gjendja', 'gati', {timeout:15000});
const number = page => page.getByRole('textbox', {name:'Numri i faqes'});
const drawn = (page, n) => expect(page.locator(`.lexues__faqe[data-faqja="${n}"].gati .lexues__shkronja`)).toBeAttached();
const press = (page, name) => page.getByRole('button', {name, exact:true}).click();
const width = page => page.locator('.lexues__faqe').first().evaluate(el => el.offsetWidth);
const scroll = (page, n) => page.evaluate(n => { document.querySelector('.lexues__rrjedha').scrollTop = document.querySelector(`[data-faqja="${n}"]`).offsetTop; }, n);

test('dokumenti hapet nga adresa; numëruesi, butonat dhe tastiera', async ({page}) => {
  const asked = []; page.on('request', r => asked.push(r.url()));
  await serve(page); await page.goto(DOC); await loaded(page);
  await expect(number(page)).toHaveValue('1');
  await expect(page.locator('.lexues__nr b')).toHaveText('/ 12');
  await expect(page.getByRole('button', {name:'Faqja e mëparshme'})).toBeDisabled();
  await press(page, 'Faqja tjetër'); await expect(number(page)).toHaveValue('2'); await drawn(page, 2);
  await number(page).fill('9'); await number(page).press('Enter'); await expect(number(page)).toHaveValue('9'); await drawn(page, 9);
  await number(page).fill('400'); await number(page).press('Enter'); await expect(number(page)).toHaveValue('12');
  await number(page).fill('abc'); await number(page).press('Enter'); await expect(number(page)).toHaveValue('12');
  await page.locator('.lexues__rrjedha').focus();
  await page.keyboard.press('Home'); await expect(number(page)).toHaveValue('1');
  await page.keyboard.press('ArrowRight'); await expect(number(page)).toHaveValue('2');
  await page.keyboard.press('End'); await expect(number(page)).toHaveValue('12');
  await expect(page.getByRole('button', {name:'Faqja tjetër', exact:true})).toBeDisabled();
  await page.keyboard.press('PageUp'); await page.keyboard.press('PageUp'); await expect(number(page)).not.toHaveValue('12');
  expect(asked.filter(url => /cdnjs/.test(url))).toEqual([]);
  expect(page.vkErrors).toEqual([]);
});

test('vizatohen vetëm faqet pranë pamjes', async ({page}) => {
  await serve(page); await page.goto(DOC + '?faqe=6'); await loaded(page); await drawn(page, 6);
  await page.waitForTimeout(800);
  expect(await page.locator('.lexues__faqe canvas').count()).toBeLessThanOrEqual(5);
  await page.locator('.lexues__rrjedha').focus(); await page.keyboard.press('End'); await drawn(page, 12);
  await expect(page.locator('[data-faqja="6"] canvas')).toHaveCount(0);
});

test('?faqe= hap faqen, adresa ndjek leximin pa shtuar histori, Kthehu e mbyll', async ({page}) => {
  await serve(page); await page.goto('/?faqja=materiale'); await ready(page);
  await page.goto(DOC + '?faqe=7'); await loaded(page);
  await expect(number(page)).toHaveValue('7'); await drawn(page, 7);
  await expect(page).toHaveURL(/\/dokumente\/vithkuqi-nje-vendbanim-bizantin\?faqe=7$/);
  const before = await page.evaluate(() => history.length);
  await scroll(page, 4); await expect(number(page)).toHaveValue('4'); await expect(page).toHaveURL(/\?faqe=4$/);
  await press(page, 'Faqja tjetër'); await expect(page).toHaveURL(/\?faqe=5$/);
  await number(page).fill('1'); await number(page).press('Enter'); await expect(page).toHaveURL(new RegExp(DOC + '$'));
  expect(await page.evaluate(() => history.length)).toBe(before);
  await page.goBack(); await expect(page.locator('#modal.open')).toHaveCount(0);
});

test('studimi hapet nga artikulli dhe Kthehu e mbyll', async ({page}) => {
  await serve(page); await page.goto('/artikuj/vithkuqi-nje-vendbanim-bizantin'); await ready(page);
  await page.getByRole('button', {name:'Lexo studimin në PDF'}).click();
  await loaded(page); await drawn(page, 1);
  await expect(page.locator('.lexues__rrjedha')).toBeFocused();
  await press(page, 'Faqja tjetër'); await expect(page).toHaveURL(/\?faqe=2$/);
  await page.goBack();
  await expect(page.locator('#modal.open')).toHaveCount(0);
  await expect(page).toHaveURL(/\/artikuj$/);
  expect(page.vkErrors).toEqual([]);
});

test('fokusi hyn në dokument, nuk del me Tab dhe kthehet te butoni që e hapi', async ({page}) => {
  await serve(page); await page.goto('/?faqja=materiale'); await ready(page);
  const card = page.locator('[data-matview]').first();
  await card.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#modal.open .modal__sheet')).toBeFocused();
  await page.locator('#modal [data-pdftab]:not([data-pdftab="txt"])').first().click(); await expect(number(page)).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.locator('#modal.open')).toHaveCount(0); await expect(card).toBeFocused();
  // I njëjti buton hap një PDF: fokusi kalon te faqet dhe Tab sillet brenda dritares.
  await card.evaluate(el => { el.dataset.matview = 'pdf-vithkuqi-vendbanim-bizantin-icfar-2024'; });
  await page.keyboard.press('Enter'); await loaded(page); await expect(page.locator('.lexues__rrjedha')).toBeFocused();
  for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => document.getElementById('modal').contains(document.activeElement))).toBe(true); }
  expect(page.workers().length).toBe(1);
  await page.keyboard.press('Escape'); await expect(page.locator('#modal.open')).toHaveCount(0); await expect(card).toBeFocused();
  // Mbyllja e lëshon dokumentin: punëtori i pdf.js nuk mbetet në kujtesë.
  await expect.poll(() => page.workers().length).toBe(0);
});

test('zmadhimi: butonat, kufijtë, Ctrl me rrotë dhe përshtatja', async ({page}) => {
  await serve(page); await page.goto(DOC); await loaded(page); await drawn(page, 1);
  const start = await width(page), percent = page.locator('.lexues__pq');
  await press(page, 'Zmadho'); await expect(percent).toHaveText('125%');
  expect(await width(page)).toBeCloseTo(start * 1.25, 0);
  for (let i = 0; i < 5; i++) await press(page, 'Zmadho');
  await expect(percent).toHaveText('400%'); await expect(page.getByRole('button', {name:'Zmadho'})).toBeDisabled();
  await expect(number(page)).toHaveValue('1');
  await press(page, 'Përshtat me gjerësinë');
  const fit = await page.evaluate(() => [document.querySelector('.lexues__faqe').getBoundingClientRect().width, document.querySelector('.lexues__rrjedha').clientWidth]);
  expect(fit[0]).toBeLessThanOrEqual(fit[1]); expect(fit[0]).toBeGreaterThan(fit[1] - 60);
  const now = await width(page);
  await page.evaluate(() => { const view = document.querySelector('.lexues__rrjedha'), box = view.getBoundingClientRect(); view.dispatchEvent(new WheelEvent('wheel', {deltaY:-30, ctrlKey:true, bubbles:true, cancelable:true, clientX:box.left + box.width / 2, clientY:box.top + 200})); });
  expect(await width(page)).toBeGreaterThan(now * 1.1);
  await page.locator('.lexues__rrjedha').focus(); await page.keyboard.press('0'); await expect(percent).toHaveText('100%');
  // Pas zmadhimit faqja rivizatohet më e mprehtë.
  const sharp = () => page.locator('[data-faqja="1"] canvas').evaluate(c => c.width / c.getBoundingClientRect().width / Math.min(devicePixelRatio || 1, 2));
  await expect.poll(sharp).toBeGreaterThan(.92);
  for (const keys of [['+', '+'], ['+', '+'], ['0']]) { for (const key of keys) await page.keyboard.press(key); await expect.poll(sharp).toBeGreaterThan(.92); }
});

test('dy gishta e zmadhojnë faqen në telefon', async ({page, isMobile}) => {
  test.skip(!isMobile, 'vetëm me prekje');
  await serve(page); await page.goto(DOC); await loaded(page); await drawn(page, 1);
  const start = await width(page), touch = await page.context().newCDPSession(page);
  const send = (type, gap) => touch.send('Input.dispatchTouchEvent', {type, touchPoints:gap ? [{x:200 - gap, y:420, id:1}, {x:200 + gap, y:420, id:2}] : []});
  await send('touchStart', 40);
  for (const gap of [50, 60, 70, 80]) { await send('touchMove', gap); await page.waitForTimeout(40); }
  await send('touchEnd');
  await expect.poll(() => width(page)).toBeGreaterThan(start * 1.6);
  expect(await page.evaluate(() => [visualViewport.scale, document.documentElement.scrollWidth - innerWidth])).toEqual([1, 0]);
});

test('kërkimi gjen edhe pa ë dhe ç, numëron dhe kalon te gjetja', async ({page}) => {
  await serve(page); await page.goto(DOC); await loaded(page); await drawn(page, 1);
  await press(page, 'Kërko në dokument');
  const field = page.getByRole('searchbox', {name:'Kërko në dokument'}), count = page.locator('.lexues__sa');
  await expect(field).toBeFocused();
  await field.fill('vellazeria'); await expect(count).toHaveText('1 nga 3'); await expect(number(page)).toHaveValue('2');
  const hit = page.locator('[data-faqja="2"] .lexues__gjetje i.on'); await expect(hit).toBeInViewport();
  // Shenja bie mbi fjalën e vërtetë në faqe.
  const over = await hit.evaluate(el => {
    const span = [...document.querySelectorAll('[data-faqja="2"] .lexues__shkronja span')].find(s => s.textContent.startsWith('Vëllazëria')), range = document.createRange();
    range.setStart(span.firstChild, 0); range.setEnd(span.firstChild, 10);
    const a = el.getBoundingClientRect(), b = range.getBoundingClientRect(); return Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top), Math.abs(a.width - b.width));
  });
  expect(over).toBeLessThan(2);
  await press(page, 'Gjetja tjetër'); await expect(count).toHaveText('2 nga 3'); await expect(number(page)).toHaveValue('5');
  await field.press('Enter'); await expect(count).toHaveText('3 nga 3'); await expect(page.locator('[data-faqja="9"] .lexues__gjetje i.on')).toBeInViewport();
  await press(page, 'Gjetja tjetër'); await expect(count).toHaveText('1 nga 3');
  await press(page, 'Gjetja e mëparshme'); await expect(count).toHaveText('3 nga 3');
  await field.fill('ÇEZMA'); await expect(count).toHaveText('1 nga 1'); await expect(number(page)).toHaveValue('11');
  await field.fill('nukekziston'); await expect(count).toHaveText('Asnjë gjetje');
  await field.press('Escape'); await expect(field).toBeHidden(); await expect(page.locator('#modal.open')).toHaveCount(1);
  await expect(page.getByRole('button', {name:'Kërko në dokument', exact:true})).toBeFocused();
});

test('teksti zgjidhet mbi faqe dhe lexohet si tekst', async ({page}) => {
  await serve(page); await page.goto(DOC + '?faqe=2'); await loaded(page); await drawn(page, 2);
  const picked = await page.evaluate(() => { const span = [...document.querySelectorAll('[data-faqja="2"] .lexues__shkronja span')].find(s => s.textContent.startsWith('Vëllazëria')); getSelection().selectAllChildren(span); return [String(getSelection()), getComputedStyle(span).userSelect]; });
  expect(picked).toEqual(['Vëllazëria e fshatit u mblodh këtu.', 'text']);
  await press(page, 'Teksti');
  await expect(page.locator('.lexues__tekst section')).toHaveCount(12);
  await expect(page.locator('.lexues__tekst')).toContainText('Uji vinte nga çezma e vjetër.');
  await press(page, 'Dokumenti'); await expect(number(page)).toHaveValue('2');
});

test('gabimet: pa rrjet me riprovim, skedar që mungon, skedar i dëmtuar', async ({page}) => {
  await page.route(FILE, r => r.abort());
  await page.goto(DOC + '?faqe=3');
  const alert = page.locator('.lexues__gabim');
  await expect(alert).toContainText('Kontrollo lidhjen me internetin');
  await expect(reader(page)).toHaveAttribute('data-gjendja', 'gabim');
  await page.unroute(FILE); await page.route(FILE, r => r.fulfill({status:404, body:''}));
  await press(page, 'Provo sërish'); await expect(alert).toContainText('nuk u gjet');
  await page.unroute(FILE); await page.route(FILE, r => r.fulfill({contentType:'application/pdf', body:'kjo nuk është PDF'}));
  await press(page, 'Provo sërish'); await expect(alert).toContainText('i dëmtuar');
  await page.unroute(FILE); await serve(page);
  await press(page, 'Provo sërish'); await loaded(page); await expect(alert).toHaveCount(0);
  await expect(number(page)).toHaveValue('3');
});

test('dokumenti me foto faqesh hapet pa pdf.js, me numërues dhe zmadhim', async ({page}) => {
  const asked = []; page.on('request', r => asked.push(r.url()));
  await page.goto(IMAGES + '?faqe=2'); await ready(page);
  await expect(page.locator('#modal.open .pdfv__page')).toHaveCount(2);
  await expect(number(page)).toHaveValue('2'); await expect(page.locator('.lexues__nr b')).toHaveText('/ 2');
  await press(page, 'Faqja e mëparshme'); await expect(number(page)).toHaveValue('1');
  await expect(page).toHaveURL(new RegExp(IMAGES + '$'));
  const size = () => page.locator('#modal .pdfv__page').first().evaluate(el => el.getBoundingClientRect().width), before = await size();
  await press(page, 'Zmadho'); await expect.poll(size).toBeGreaterThan(before * 1.2);
  await page.locator('#modal [data-pdftab="txt"]').click(); await expect(page.locator('.lexues__bar')).toBeHidden();
  await expect(page.locator('#pdfText')).toBeVisible();
  expect(asked.filter(url => /vendor\/pdf|cdnjs/.test(url))).toEqual([]);
  expect(page.vkErrors).toEqual([]);
});

test('ballina nuk e shkarkon lexuesin dhe CSP nuk lejon më cdnjs', async ({page}) => {
  const asked = []; page.on('request', r => asked.push(r.url()));
  await page.goto('/'); await ready(page); await page.waitForTimeout(500);
  expect(asked.filter(url => /lexues-pdf|vendor\/pdf|cdnjs/.test(url))).toEqual([]);
  expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')).not.toContain('cdnjs');
});

for (const theme of ['light', 'dark']) test('axe mbi lexuesin e hapur: ' + theme, async ({page}) => {
  await page.emulateMedia({colorScheme:theme}); await serve(page); await page.goto(DOC); await loaded(page); await drawn(page, 1);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
  await press(page, 'Kërko në dokument'); await page.waitForTimeout(600);
  const {violations} = await new AxeBuilder({page}).include('#modal').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' , ')}`)).toEqual([]);
  const small = await page.locator('.lexues button:visible, .lexues input:visible, #modal .modal__close').evaluateAll(all => all.map(x => [x.getAttribute('aria-label') || x.textContent.trim(), x.getBoundingClientRect()]).filter(([, b]) => b.height < 43.5 || b.width < 43.5).map(([name, b]) => `${name} ${b.width}x${b.height}`));
  expect(small).toEqual([]);
});

test('360px: asgjë nuk del anash dhe shiriti duket i gjithi', async ({page}) => {
  await page.setViewportSize({width:360, height:640}); await serve(page); await page.goto(DOC); await loaded(page);
  await press(page, 'Kërko në dokument');
  expect(await page.evaluate(() => [document.documentElement.scrollWidth, ...[...document.querySelectorAll('.lexues button, .lexues input, #modal .modal__close')].filter(x => x.getClientRects().length).map(x => x.getBoundingClientRect()).filter(b => b.left < 0 || b.right > 360 || b.bottom > 640).map(b => b.right)])).toEqual([360]);
});

test('dokument i vërtetë: lexohet me copa dhe pa gabime', async ({page}) => {
  const ranges = []; page.on('response', r => { if (/\.pdf/.test(r.url()) && r.status() === 206) ranges.push(r.headers()['content-range']); });
  await page.goto(REAL + '?faqe=3'); await loaded(page); await drawn(page, 3);
  await expect(page.locator('.lexues__nr b')).toHaveText('/ 8');
  expect(ranges.length).toBeGreaterThan(0);
  expect(page.vkErrors).toEqual([]);
});

test('libri i skanuar (CCITT) vizatohet nga VK.pdfThumb i panelit', async ({page}) => {
  await page.goto('/'); await ready(page);
  const out = await page.evaluate(async () => {
    const {cover, pages} = await VK.pdfThumb('assets/uploads/varri-i-pagezimit-1909-restauruar.pdf', 300), img = new Image();
    img.src = cover; await img.decode();
    const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
    const pen = canvas.getContext('2d'); pen.drawImage(img, 0, 0);
    const data = pen.getImageData(0, 0, img.width, img.height).data; let low = 255, high = 0;
    for (let i = 0; i < data.length; i += 4) { low = Math.min(low, data[i]); high = Math.max(high, data[i]); }
    return {pages, width:img.width, range:high - low};
  });
  expect(out.pages).toBe(68); expect(out.width).toBe(300); expect(out.range).toBeGreaterThan(80);
  expect(page.vkErrors).toEqual([]);
});

test('worker.mjs: copa nxirret edhe kur ruajtja e kthen skedarin të plotë', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'pa shfletues');
  const ask = range => new Request('https://x.test/a.pdf', {headers:range ? {Range:range} : {}}), size = bytes.length;
  const whole = more => new Response(new Blob([bytes]).stream(), {headers:{'Content-Length':String(size), ETag:'"a"', ...more}});
  const plain = pieces(ask(), whole()); expect(plain.status).toBe(200); expect(plain.headers.get('Accept-Ranges')).toBe('bytes');
  expect(Buffer.from(await plain.arrayBuffer()).equals(bytes)).toBe(true);
  for (const [range, from, to] of [['bytes=0-9', 0, 9], ['bytes=100-1099', 100, 1099], [`bytes=${size - 5}-`, size - 5, size - 1], [`bytes=50-${size + 900}`, 50, size - 1]]) {
    const part = pieces(ask(range), whole());
    expect(part.status).toBe(206); expect(part.headers.get('Content-Range')).toBe(`bytes ${from}-${to}/${size}`); expect(part.headers.get('Content-Length')).toBe(String(to - from + 1));
    expect(Buffer.from(await part.arrayBuffer()).equals(bytes.subarray(from, to + 1))).toBe(true);
  }
  expect(pieces(ask(`bytes=${size}-`), whole()).status).toBe(416);
  expect(pieces(ask('bytes=0-9'), whole({'Content-Encoding':'br'})).headers.has('Accept-Ranges')).toBe(false);
});
