// Postimet e ditës: vendi i tyre në ballinë, 24 orët, kalimi në arkiv dhe kutia "Posto sot" e administratorit.
import {fileURLToPath} from 'node:url';
import {test, expect, ready} from './ndihme.mjs';
import {admin, fakeGitHub, identity, signIn} from './github.mjs';

const here = name => fileURLToPath(new URL(name, import.meta.url)), PIC = 'assets/img/figurat/vangjush-mio.jpg', HOUR = 36e5;
const at = hours => new Date(Date.now() - hours * HOUR).toISOString();
const post = (id, hours, more) => ({id, kind:'Lajm', title:'Prove ' + id, body:'Teksti i proves.', date:at(hours).slice(0, 10), format:'Auto', image:'', video:'', attachment:'', visibility:'Publikuar', publishedAt:at(hours), ...more});
const titles = page => page.locator('#sotGrid h3').allTextContents();
const only = rows => ({edit:data => ({...data, daily:rows})});
const box = page => page.locator('.posto'), state = page => page.locator('.posto-gjendja');
const settled = page => expect(page.locator('.posto-media li[data-punon]')).toHaveCount(0, {timeout:25000});
const photo = async (page, name, color) => ({name, mimeType:'image/png', buffer:Buffer.from((await page.evaluate(c => { const x = document.createElement('canvas'); x.width = 60; x.height = 40; const g = x.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 60, 40); return x.toDataURL('image/png').split(',')[1]; }, color)), 'base64')});
// Një vizitor tjetër, pa hyrje, që sheh atë që u publikua në depon e rreme.
async function visitor(browser, hub, path = '/') {
  const context = await browser.newContext({baseURL:test.info().project.use.baseURL}), page = await context.newPage();
  await page.route(/\/assets\/js\/data\.js(?:\?|$)/, r => r.fulfill({contentType:'text/javascript; charset=utf-8', body:hub.live.text('assets/js/data.js')}));
  await page.route(/\/assets\/uploads\//, r => { const file = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)), body = hub.live.bytes(file); return body ? r.fulfill({body, contentType:/mp4$/.test(file) ? 'video/mp4' : /pdf$/.test(file) ? 'application/pdf' : 'image/jpeg'}) : r.continue(); });
  await page.goto(path); await ready(page);
  return page;
}

test.describe('Vizitori', () => {
  test('postimet dalin menjëherë pas kreut, më i riu i pari; pas tyre butonat, fotot bardhezi dhe arkivi', async ({page}) => {
    await fakeGitHub(page, identity(), only([post('i-vjeter', 30), post('i-pare', 9, {photos:[{image:PIC, caption:'Dytë'}], image:PIC}), post('i-dyte', 1), post('neser', -3, {publishAt:at(-3)}), post('fshehur', 1, {visibility:'Fshehur'})]));
    await page.goto('/'); await ready(page);
    expect(await titles(page)).toEqual(['Prove i-dyte', 'Prove i-pare']);
    expect(await page.evaluate(() => ['hero', 'sot', 'zbulo', 'collections', 'krahaso', 'lajme'].map(id => document.getElementById(id)).every((el, i, all) => !i || all[i - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    const y = await page.evaluate(() => ['hero', 'sot', 'zbulo'].map(id => document.getElementById(id).getBoundingClientRect().top));
    expect(y[0]).toBeLessThan(y[1]); expect(y[1]).toBeLessThan(y[2]);
    await expect(page.locator('#sot .sot-format')).toHaveText('2 foto'); await expect(page.locator('.sot-koka time')).toHaveText(/^e \S+, \d+ [a-zë]+$/);
    await expect(page.locator('#sot :is(.posto,.sot-ndrysho,[data-aedit])')).toHaveCount(0);
    await expect(page.locator('#sot .sot-copy p, #sot .sot-copy .sot-meta')).toHaveCount(0);
    await expect(page.locator('#sot .sot-photo')).toHaveCSS('object-fit','contain');
    await page.locator('#sotGrid [data-daily="i-pare"]').click();
    await expect(page.locator('.sot-detail h2')).toHaveText('Prove i-pare'); await expect(page.locator('.sot-detail .prose')).toHaveText('Teksti i proves.'); await expect(page.locator('.sot-detail .foto-hap')).toHaveCount(2); await expect(page.locator('.sot-album figcaption')).toHaveText('Dytë');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect(page.vkErrors).toEqual([]);
  });

  test('pa postime sot seksioni nuk zë vend dhe butonat janë të vegjël', async ({page}, info) => {
    await fakeGitHub(page, identity(), only([post('i-vjeter', 30)]));
    await page.goto('/'); await ready(page);
    await expect(page.locator('#sot')).toBeHidden(); await expect(page.locator('#menuLinks a[data-destination="sot"]')).toBeHidden();
    const heights = await page.locator('.destination:visible,#collections .room:visible').evaluateAll(all => all.map(el => el.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(8); for (const h of heights) { expect(h).toBeGreaterThanOrEqual(44); expect(h).toBeLessThanOrEqual(info.project.name === 'celular' ? 92 : 120); }
  });

  test('pas 24 orësh postimi kalon vetë në arkiv, pa rifreskuar faqen', async ({page}) => {
    const now = new Date('2026-12-25T12:00:00Z'), iso = h => new Date(now - h * HOUR).toISOString();
    const row = (id, h, more) => post(id, 0, {date:iso(h).slice(0, 10), publishedAt:iso(h), ...more});
    await page.clock.install({time:now});
    await fakeGitHub(page, identity(), only([row('mbaron', 23.99, {image:PIC}), row('rri', 2)]));
    await page.goto('/'); await ready(page);
    expect(await titles(page)).toEqual(['Prove rri', 'Prove mbaron']); expect(await page.evaluate(() => VKDaily.archive().map(p => p.id))).toEqual([]);
    await page.clock.runFor(90000);
    await expect.poll(() => titles(page)).toEqual(['Prove rri']);
    expect(await page.evaluate(() => VKDaily.archive().map(p => p.id))).toEqual(['mbaron']);
    await expect(page.locator('#newsGrid .daily-archive [data-daily="mbaron"]')).toHaveCount(1);
  });

  test('urimi i fiksuar me afat mbetet i pari dhe kalon në arkiv pas 1 janarit', async ({page}) => {
    const now = new Date('2027-01-01T22:58:00Z'), pinUntil='2027-01-01T23:00:00Z';
    const christmas = post('urim', 0, {date:'2026-12-25', publishedAt:'2026-12-25T21:49:22.318Z', pinned:true, pinUntil});
    const recent = post('i-ri', 0, {date:'2027-01-01', publishedAt:'2027-01-01T16:00:00Z'});
    await page.clock.install({time:now});
    await fakeGitHub(page, identity(), only([recent, christmas]));
    await page.goto('/'); await ready(page);
    expect(await titles(page)).toEqual(['Prove urim', 'Prove i-ri']);
    await expect(page.locator('#sotGrid .sot-card[data-pin]')).toHaveCount(1);
    expect(await page.evaluate(() => VKDaily.archive().map(p => p.id))).toEqual([]);
    await page.clock.runFor(125000);
    await expect.poll(() => titles(page)).toEqual(['Prove i-ri']);
    expect(await page.evaluate(() => VKDaily.archive().map(p => p.id))).toEqual(['urim']);
    await expect(page.locator('#newsGrid [data-daily="urim"]')).toHaveCount(1);
  });

  test('arkivi i ndan postimet e kaluara në foto dhe video dhe i hap me gjithçka që kanë', async ({page}) => {
    await fakeGitHub(page, identity(), only([post('foto', 30, {image:PIC, photos:[{image:PIC, caption:''}, {image:PIC, caption:''}]}), post('video', 50, {image:PIC, video:'media/prove.mp4'}), post('sot', 3, {image:PIC})]));
    await page.route(/\/media\/prove\.mp4/, r => r.fulfill({status:200, contentType:'video/mp4', body:''}));
    for (const [path, has, not] of [['/foto', 'foto', 'video'], ['/video', 'video', 'foto']]) {
      await page.goto(path); await ready(page);
      await expect(page.locator(`#newsGrid [data-daily="${has}"]`)).toHaveCount(1); await expect(page.locator(`#newsGrid [data-daily="${not}"]`)).toHaveCount(0); await expect(page.locator('#newsGrid [data-daily="sot"]')).toHaveCount(0);
      if (has === 'foto') { await expect(page.locator('.daily-archive:has([data-daily="foto"]) .vk-kronike-tag')).toContainText('3 foto'); await page.locator('#newsGrid [data-daily="foto"]').click(); await expect(page.locator('.sot-detail .foto-hap')).toHaveCount(3); }
    }
  });
});

test('Worker-i i tregon ballinës kur ka postime sot', async () => {
  const {page} = await import('../../cloudflare/faqe.mjs');
  const open = async daily => { const env = {ASSETS:{fetch:async request => { const path = new URL(request.url).pathname; return path === '/' ? new Response('<html lang="sq"><head><title>x</title></head><body></body></html>', {headers:{'Content-Type':'text/html'}}) : /data\.js$/.test(path) ? new Response('window.VK_DATA = ' + JSON.stringify({settings:{}, daily}) + ';') : new Response('', {status:404}); }}};
    return (await page(new Request('https://prove-' + Math.random().toString(36).slice(2) + '.example/'), env, {waitUntil() {}}, '/')).text(); };
  expect(await open([post('sot', 2)])).toContain('<html data-sot '); expect(await open([post('dje', 25)])).not.toContain('data-sot'); expect(await open([post('fshehur', 2, {visibility:'Fshehur'})])).not.toContain('data-sot');
  expect(await open([post('urim', 48, {pinned:true, pinUntil:new Date(Date.now()+3600000).toISOString()})])).toContain('<html data-sot ');
  expect(await open([post('urim', 48, {pinned:true, pinUntil:new Date(Date.now()-3600000).toISOString()})])).not.toContain('data-sot');
});

test.describe('Kutia "Posto sot"', () => {
  test('teksti me tri foto del te faqja dhe e sheh vizitori', async ({page, browser}) => {
    test.setTimeout(50000);
    const me = identity(), hub = await fakeGitHub(page, me, only([])); await signIn(page, me);
    await expect(page.locator('#sot')).toBeVisible(); await expect(box(page)).toBeVisible();
    await box(page).locator('textarea').fill('Hapet rruga e re\nPunimet mbaruan sot.\n\nMakinat kalojnë.');
    await box(page).locator('[name=media]').setInputFiles([await photo(page, 'a.png', '#a33'), await photo(page, 'b.png', '#3a3'), await photo(page, 'c.png', '#33a')]);
    await settled(page); await expect(page.locator('.posto-media li')).toHaveCount(3);
    await page.locator('.posto-media button').nth(1).click(); await expect(page.locator('.posto-media li')).toHaveCount(2);
    await box(page).locator('[name=lloji]').selectOption('Njoftim'); await page.locator('.posto-dergo').click();
    await expect(state(page)).toHaveText('U postua. Pas rreth 1 minute e shohin të gjithë.', {timeout:20000});
    await expect(box(page).locator('textarea')).toHaveValue(''); await expect(page.locator('.posto-media li')).toHaveCount(0);
    const [row, ...rest] = hub.data().daily; expect(rest).toEqual([]);
    expect(row).toMatchObject({title:'Hapet rruga e re', body:'Punimet mbaruan sot.\n\nMakinat kalojnë.', kind:'Njoftim', format:'Auto', video:'', attachment:'', visibility:'Publikuar', pinned:false});
    expect(Math.abs(Date.now() - Date.parse(row.publishedAt))).toBeLessThan(60000); expect(row.photos).toHaveLength(1);
    for (const src of [row.image, row.photos[0].image]) { expect(src).toMatch(/^assets\/uploads\/[\w-]+\.jpg$/); expect(hub.live.bytes(src).subarray(0, 3).toString('hex')).toBe('ffd8ff'); }
    const guest = await visitor(browser, hub); expect(await titles(guest)).toEqual(['Hapet rruga e re']); await expect(guest.locator('#sot .posto')).toHaveCount(0);
    await guest.locator('#sotGrid [data-daily]').click(); await expect(guest.locator('.sot-detail .foto-hap')).toHaveCount(2); await guest.context().close();
    // Formulari i plotë i mban fotot e tjera kur postimi redaktohet.
    await page.locator('#sot [data-aedit="daily"][data-id]').click(); const form = admin(page).locator('#admForm');
    await expect(form.locator('[data-list="photos"] .adm-li')).toHaveCount(1); await form.locator('[name="title"]').fill('Hapet rruga e re e fshatit'); await form.locator('[data-savepub]').click();
    await expect.poll(() => hub.data().daily[0].title, {timeout:15000}).toBe('Hapet rruga e re e fshatit'); expect(hub.data().daily[0].photos).toHaveLength(1); expect(hub.data().daily[0].publishedAt).toBe(row.publishedAt);
    expect(page.vkErrors).toEqual([]);
  });

  for (const [file, note] of [['video-prove.mov', 'telefonit (MOV) del MP4 pa vendndodhjen'], ['video-prove.webm', 'në format tjetër kthehet në H.264']]) test('videoja e ' + note, async ({page, browser}) => {
    test.setTimeout(50000);
    const me = identity(), hub = await fakeGitHub(page, me, only([])); await signIn(page, me);
    await box(page).locator('[name=media]').setInputFiles(here(file)); await settled(page);
    await expect(page.locator('.posto-media .posto-video img')).toHaveCount(1); await expect(state(page)).toHaveText('');
    await page.locator('.posto-dergo').click(); await expect(state(page)).toContainText('U postua', {timeout:20000});
    const [row] = hub.data().daily, body = hub.live.bytes(row.video), text = body.toString('latin1');
    expect(row.title).toMatch(/^Video e ditës · \d+ [a-zë]+$/); expect(row.video).toMatch(/\.mp4$/); expect(row.image).toMatch(/\.jpg$/); expect(row.format).toBe('Auto');
    expect(text.slice(4, 8)).toBe('ftyp'); expect(text).toContain('avc1'); expect(text).not.toMatch(/12\.34|065\.43|ProveTelefoni|quicktime/); expect(text.indexOf('moov')).toBeLessThan(text.indexOf('mdat'));
    const guest = await visitor(browser, hub); await expect(guest.locator('#sot .sot-format')).toHaveText('▶ Video'); await guest.locator('#sotGrid [data-daily]').click();
    await expect.poll(() => guest.locator('.sot-detail video').evaluate(v => v.readyState > 0 && v.duration > 1 && v.duration < 3)).toBe(true); await guest.context().close();
    expect(page.vkErrors).toEqual([]);
  });

  test('gabimet thuhen qartë dhe asgjë nuk humbet kur publikimi dështon', async ({page}) => {
    test.setTimeout(50000);
    const me = identity(), hub = await fakeGitHub(page, me, only([])); await signIn(page, me);
    const media = box(page).locator('[name=media]'), pdf = box(page).locator('[name=pdf]'), bad = (name, mimeType) => ({name, mimeType, buffer:Buffer.from('jo një skedar i vërtetë')});
    await page.locator('.posto-dergo').click(); await expect(state(page)).toHaveText('Shkruaj diçka ose zgjidh një foto.');
    await media.setInputFiles(bad('a.heic', 'image/heic')); await expect(state(page)).toContainText('HEIC');
    await media.setInputFiles(bad('a.jpg', 'image/jpeg')); await expect(state(page)).toHaveText('Fotoja nuk u lexua. Provo një tjetër.');
    await media.setInputFiles(bad('a.mp4', 'video/mp4')); await expect(state(page)).toContainText('nuk duket si video', {timeout:15000});
    await pdf.setInputFiles(bad('a.pdf', 'application/pdf')); await expect(state(page)).toHaveText('Skedari nuk është një PDF i vlefshëm.');
    await expect(page.locator('.posto-media li')).toHaveCount(0); expect(hub.writes()).toEqual([]);
    // Teksti i nisur mbetet edhe kur telefoni e rihap faqen.
    await box(page).locator('textarea').fill('Teksti i nisur'); await page.reload(); await ready(page); await expect(box(page).locator('textarea')).toHaveValue('Teksti i nisur', {timeout:15000});
    hub.fail = (method, rest) => method === 'POST' && rest === '/git/trees' && 500;
    await page.locator('.posto-dergo').click(); await expect(state(page)).toContainText('ende nuk ka dalë te faqja', {timeout:30000}); expect(await titles(page)).toEqual(['Teksti i nisur']);
    hub.fail = null; await page.locator('#vkAdminBar [data-act="pub"]').click(); await expect.poll(() => (hub.data().daily || []).map(p => p.title), {timeout:15000}).toEqual(['Teksti i nisur']);
    // Fshirja nga karta.
    page.once('dialog', d => d.accept()); await page.locator('#sot [data-adel="daily"]').click(); await expect(page.locator('#sotGrid .sot-card')).toHaveCount(0);
  });

  test('titulli del nga rreshti i parë ose nga fjalia e parë', async ({page}) => {
    test.setTimeout(50000);
    const me = identity(); await fakeGitHub(page, me, only([])); await signIn(page, me);
    for (const [text, title, body] of [
      ['Vetëm një rresht', 'Vetëm një rresht', ''],
      ['Sot ra bora e parë. Rruga për në fshat është e hapur, por ngadalësoni te kthesat e mëdha mbi lumë, sepse asfalti ka ngrirë.', 'Sot ra bora e parë', 'Rruga për në fshat është e hapur, por ngadalësoni te kthesat e mëdha mbi lumë, sepse asfalti ka ngrirë.']]) {
      await box(page).locator('textarea').fill(text); await page.locator('.posto-dergo').click(); await expect(state(page)).toContainText('U postua', {timeout:20000});
      expect(await page.evaluate(() => { const r = VK.DB.daily.at(-1); return [r.title, r.body]; })).toEqual([title, body]);
    }
    // "Të gjitha ditët" hap edhe të kaluarat, me filtrin e datës.
    await page.locator('.sot-history').click(); await expect(page.locator('.sot-filters input[type=date]')).toBeVisible(); await expect(page.locator('#sotGrid .sot-card')).toHaveCount(2);
    await page.locator('.sot-filters input').fill('2020-01-01'); await expect(page.locator('.sot-status')).toHaveText('Asnjë postim për këta filtra.'); await page.locator('.sot-clear').click(); await expect(page.locator('#sotGrid .sot-card')).toHaveCount(2);
    await page.locator('.sot-history').click(); await expect(page.locator('.sot-filters')).toHaveCount(0);
    await page.locator('#sot [data-aedit="daily"]:not([data-id])').click(); await expect(admin(page).locator('#admForm [name="title"]')).toHaveValue('');
  });
});
