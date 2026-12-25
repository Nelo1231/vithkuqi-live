// Zërat privatë dhe ata live redaktohen njësoj, me ose pa qasje te arkivi privat. Cilësimet janë ato të vërtetat e faqes.
import {test, expect, ready} from './ndihme.mjs';
import {admin, fakeGitHub, identity, signIn, tab} from './github.mjs';

const form = page => page.locator('#admForm'), notes = page => page.locator('#vkAdminNotes');
const ids = rows => (rows || []).map(row => row.id);
const open = async (page, col, id) => { await tab(page, col); await admin(page).locator(id ? `[data-edit="${id}"]` : '[data-new]').first().click(); await expect(form(page)).toBeVisible(); };
const publish = async (page, hub, times) => { await form(page).locator('[data-savepub]').click(); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(times); };
const again = async page => { await page.reload(); await ready(page); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000}); };
const sent = hub => JSON.stringify(hub.log.filter(x => /vithkuqi-live/.test(x.path)).map(x => x.body)) + [...hub.live.files.keys()].map(path => hub.live.text(path)).join('');
const archive = hub => JSON.parse(hub.vault.text('arkivi/' + hub.data()._vault + '.json'));

test.describe('Tokeni hap vetëm depon live', () => {
  test('një ndryshim publik botohet edhe kur ka seksione të fshehura', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me, {archive:false}), before = hub.data(); await signIn(page, me);
    expect([before.settings.section_diaspora, before.settings.museumStatus], 'cilësimet e vërteta').toEqual(['Fshehur', 'Së shpejti']);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="short"]').fill('Ndryshim publik'); await publish(page, hub, 1);
    const data = hub.data(); expect(data.figures.find(f => f.id === 'fg-petro').short).toBe('Ndryshim publik');
    for (const col of ['words', 'diaspora', 'museumRooms', 'figures', 'articles', 'materials']) expect(ids(data[col]), col).toEqual(ids(before[col]));
    expect(data.settings.section_diaspora).toBe('Fshehur'); expect(data.settings.museumStatus).toBe('Së shpejti'); expect(hub.vault.published).toBe(0);
  });

  test('zëri live fshihet, redaktohet i fshehur dhe kthehet, pa humbur gjë', async ({page, browser}) => {
    test.setTimeout(60000);
    const me = identity(), hub = await fakeGitHub(page, me, {archive:false}), before = hub.data(); await signIn(page, me);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await publish(page, hub, 1);
    const row = hub.data().figures.find(f => f.id === 'fg-petro'); expect(row.visibility).toBe('Fshehur'); expect(ids(hub.data().figures)).toEqual(ids(before.figures));
    // Njoftimi nuk mbulon asgjë në panel, dhe pasi mbyllet nuk kthehet për të njëjtin zë.
    await tab(page, 'figures'); await expect(notes(page)).toContainText('arkivin privat');
    const [note, side, main] = await page.evaluate(() => ['#vkAdminNotes', '.adm-side', '#admMain'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return {x:r.x, y:r.y, right:r.right, bottom:r.bottom}; }));
    for (const other of [side, main]) expect(note.x < other.right - 1 && other.x < note.right - 1 && note.y < other.bottom - 1 && other.y < note.bottom - 1).toBe(false);
    expect(main.bottom - main.y).toBeGreaterThan(250);
    // Vizitori nuk e sheh askund.
    const visitor = await browser.newPage({baseURL:new URL(page.url()).origin}); await visitor.route(/\/assets\/js\/data\.js(?:\?|$)/, r => r.fulfill({contentType:'text/javascript; charset=utf-8', body:hub.live.text('assets/js/data.js')}));
    for (const path of ['/figurat', '/figurat/' + (await page.evaluate(() => VKAdresa.slug?.('Petro') || 'petro')), '/']) { await visitor.goto(path); await ready(visitor); await visitor.waitForTimeout(600); expect(await visitor.evaluate(name => document.body.innerText.includes(name), row.name), path).toBe(false); }
    await visitor.close();
    await again(page); await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="short"]').fill('I ndrequr ndërsa ishte i fshehur'); await publish(page, hub, 2);
    await notes(page).getByRole('button', {name:'Mbyll'}).click(); await expect(notes(page)).toHaveCount(0);
    await open(page, 'figures', 'fg-mihal-ciko'); await form(page).locator('[name="short"]').fill('Tjetër'); await publish(page, hub, 3); await page.waitForTimeout(800); await expect(notes(page)).toHaveCount(0);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Publikuar'); await publish(page, hub, 4);
    const back = hub.data().figures.find(f => f.id === 'fg-petro'); expect(back.short).toBe('I ndrequr ndërsa ishte i fshehur'); expect(back.visibility || 'Publikuar').toBe('Publikuar');
  });

  test('zëri i ri i fshehur mbetet në pajisje, s\'ndal të tjerët dhe shkon në arkiv kur hapet leja', async ({page}) => {
    test.setTimeout(90000);
    const me = identity(), hub = await fakeGitHub(page, me, {archive:false}), secret = 'Vetëm për mua ' + me.pin; await signIn(page, me);
    await open(page, 'figures'); await form(page).locator('[name="name"]').fill(secret); await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await publish(page, hub, 1);
    await expect(notes(page)).toContainText(secret);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="short"]').fill('Publik'); await publish(page, hub, 2);
    expect(hub.data().figures.find(f => f.id === 'fg-petro').short).toBe('Publik'); expect(sent(hub)).not.toContain(secret);
    // Pas rifreskimit është ende aty dhe rifreskimi vetë nuk publikon asgjë.
    await again(page); await page.waitForTimeout(3000); expect(hub.live.published).toBe(2);
    await tab(page, 'figures'); await expect(admin(page).locator('.adm-row', {hasText:secret})).toHaveCount(1);
    hub.archive = true; await again(page); await expect.poll(() => hub.vault.published, {timeout:15000}).toBe(1); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(3);
    expect(ids(archive(hub).secret.rows.figures)).toHaveLength(1); expect(JSON.stringify(archive(hub))).toContain(secret); expect(sent(hub)).not.toContain(secret);
    for (const col of ['words', 'diaspora', 'museumRooms']) expect(hub.data()[col] || [], col).toEqual([]);
    await again(page); await tab(page, 'figures'); await expect(admin(page).locator('.adm-row', {hasText:secret})).toHaveCount(1);
  });

  test('kur faqja ka arkiv që ky token s\'e hap: hyrja punon dhe arkivi mbetet i plotë', async ({page}) => {
    test.setTimeout(90000);
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await publish(page, hub, 1);
    const vault = hub.data()._vault, held = hub.data()._withheld; expect(held.figures).toEqual(['fg-petro']);
    hub.archive = false; await again(page); await open(page, 'figures', 'fg-naum'); await form(page).locator('[name="short"]').fill('Pa arkivin'); await publish(page, hub, 2);
    expect(hub.data()._vault).toBe(vault); expect(hub.data()._withheld).toEqual(held); expect(hub.data().figures.find(f => f.id === 'fg-naum').short).toBe('Pa arkivin');
    // Një ndryshim i papublikuar pa arkivin nuk i fshin zërat privatë kur arkivi hapet sërish.
    await open(page, 'figures', 'fg-naum'); await form(page).locator('[name="short"]').fill('Drafti'); await form(page).locator('.adm-actions .btn--primary').click(); await page.waitForTimeout(500);
    hub.archive = true; await again(page); await tab(page, 'figures'); await expect(admin(page).locator('[data-edit="fg-petro"]')).toHaveCount(1);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Publikuar'); const n = hub.live.published; await form(page).locator('[data-savepub]').click(); await expect.poll(() => hub.live.published, {timeout:15000}).toBeGreaterThan(n);
    await expect.poll(() => ids(hub.data().figures).includes('fg-petro')).toBe(true); expect(hub.data().figures.find(f => f.id === 'fg-naum').short).toBe('Drafti');
  });
});

for (const access of [false, true]) test(`kronika, posteri dhe fjala e re në një seksion të fshehur (${access ? 'me' : 'pa'} arkiv)`, async ({page, browser}) => {
  test.setTimeout(90000);
  const me = identity(), hub = await fakeGitHub(page, me, {archive:access}), word = 'fjalëprovë' + me.pin; await signIn(page, me);
  const picked = await page.evaluate(async word => {
    const post = window.vkChroniclesAPI.all().find(p => !p.prit && p.visibility === 'Publikuar' && !p.scheduled), poster = VK.DB.materials.find(m => m.id === 'poster-shen-maria');
    (VK.DB.ig ||= {}).ov ||= {}; VK.DB.ig.ov[post.id] = {...VK.DB.ig.ov[post.id], customTitle:'Titulli im i ruajtur', visibility:'Fshehur'};
    poster.visibility = 'Fshehur'; VK.DB.words.push({id:'w-prove', title:word, visibility:'Publikuar'}); await VK.commit(); return {post:post.id, title:poster.title};
  }, word);
  await page.locator('#vkAdminBar [data-act="pub"]').click(); await expect.poll(() => hub.live.published, {timeout:20000}).toBe(1);
  expect(sent(hub), 'fjala e re s\'ka qenë kurrë publike').not.toContain(word); const data = hub.data();
  if (access) { expect(data.ig.ov?.[picked.post]).toBeUndefined(); expect(hub.live.text('data/postime.json')).not.toContain(picked.post); expect(ids(data.materials)).not.toContain('poster-shen-maria'); expect(JSON.stringify(archive(hub))).toContain(word); }
  else { expect(data.ig.ov[picked.post]).toMatchObject({customTitle:'Titulli im i ruajtur', visibility:'Fshehur'}); expect(data.ig.del || []).not.toContain(picked.post); expect(data.materials.find(m => m.id === 'poster-shen-maria').visibility).toBe('Fshehur'); }
  // Vizitori: as kronika, as posteri nuk dalin te listat dhe kërkimi.
  const visitor = await browser.newPage({baseURL:new URL(page.url()).origin});
  for (const [re, path] of [[/\/assets\/js\/data\.js(?:\?|$)/, 'assets/js/data.js'], [/\/data\/postime\.json(?:\?|$)/, 'data/postime.json'], [/\/data\/materiale\.json(?:\?|$)/, 'data/materiale.json']]) await visitor.route(re, r => r.fulfill({contentType:path.endsWith('js') ? 'text/javascript; charset=utf-8' : 'application/json', body:hub.live.text(path)}));
  await visitor.goto('/arkivi'); await ready(visitor); await visitor.waitForTimeout(1500); expect(await visitor.evaluate(id => window.vkChroniclesAPI.live().some(p => p.id === id && p.visibility === 'Publikuar'), picked.post)).toBe(false);
  await visitor.goto('/dokumente'); await ready(visitor); await visitor.waitForTimeout(1000); const card = id => visitor.locator(`a[href*="${id}"]:visible, [data-id="${id}"]:visible`); expect(await card('poster-shen-minai').count(), 'posterat e tjerë duken').toBeGreaterThan(0); await expect(card('poster-shen-maria')).toHaveCount(0);
  await visitor.close();
  // Administratori i ka të gjitha pas rifreskimit.
  await again(page); expect(await page.evaluate(([id, word]) => [VK.DB.ig.ov[id]?.customTitle, VK.DB.words.some(w => w.title === word), VK.DB.materials.find(m => m.id === 'poster-shen-maria')?.visibility, (VK.DB.ig.del || []).includes(id)], [picked.post, word])).toEqual(['Titulli im i ruajtur', true, 'Fshehur', false]);
});

test('tokeni e lexon arkivin, por nuk shkruan dot atje: publikimi nuk ndalet', async ({page}) => {
  const me = identity(), hub = await fakeGitHub(page, me); hub.fail = (method, path, repo) => repo === 'vithkuqi-privat' && method !== 'GET' && 403; await signIn(page, me);
  await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="short"]').fill('Vetëm live'); await publish(page, hub, 1);
  expect(hub.data().figures.find(f => f.id === 'fg-petro').short).toBe('Vetëm live'); expect(hub.vault.published).toBe(0); expect(hub.data().diaspora.length).toBeGreaterThan(0);
});

test.describe('Tokeni hap edhe arkivin', () => {
  test('lidhet vetë, pa asnjë kuti për të shënuar', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me);
    await open(page, 'figures', 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await publish(page, hub, 1);
    expect(hub.vault.published).toBe(1); expect(ids(archive(hub).secret.rows.figures)).toEqual(['fg-petro']); expect(ids(archive(hub).secret.rows.diaspora).length).toBeGreaterThan(0);
  });

  test('fotoja që e përdor edhe një zë publik nuk e ndal fshehjen', async ({page}) => {
    const src = 'assets/uploads/1woamc24ljz.jpg', me = identity();
    const hub = await fakeGitHub(page, me, {edit:data => { data.articles[0].cover = src; return data; }}); hub.live.put(src, 'foto'); await signIn(page, me);
    await open(page, 'figures', 'fg-vaske-kolaci'); await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await publish(page, hub, 1);
    expect(ids(hub.data().figures)).not.toContain('fg-vaske-kolaci'); expect(hub.live.files.has(src), 'e përdor artikulli').toBe(true);
  });
});

for (const access of [true, false]) test(`zëri i skeduluar ruhet dhe botohet kur i vjen ora (${access ? 'me' : 'pa'} arkiv)`, async ({page}) => {
  test.setTimeout(60000);
  const me = identity(), hub = await fakeGitHub(page, me, {archive:access}), title = 'Për më vonë ' + me.pin, day = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10); await signIn(page, me);
  await open(page, 'figures'); await form(page).locator('[name="name"]').fill(title); await form(page).locator('[name="publishAt"]').fill(day + 'T10:00'); await publish(page, hub, 1);
  expect(sent(hub)).not.toContain(title); await again(page); await tab(page, 'figures'); await expect(admin(page).locator('.adm-row', {hasText:title})).toHaveCount(1); expect(hub.live.published).toBe(1);
  await page.clock.setFixedTime(new Date(Date.now() + 31 * 864e5)); await page.reload(); await ready(page);
  await expect.poll(() => (hub.data().figures || []).some(f => f.name === title), {timeout:15000}).toBe(true); expect(hub.live.published).toBe(2);
});
