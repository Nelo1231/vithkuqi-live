// Siguria e përmbajtjes dhe e panelit: çdo fushë del si tekst, lidhjet e rrezikshme nuk kalojnë, botimi i ndërprerë nuk humb asgjë.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test, expect, ready} from './ndihme.mjs';
import {admin, fakeGitHub, identity, signIn, tab} from './github.mjs';
import {pdf} from './pdf-prove.mjs';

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
      const posts = JSON.parse(readFileSync(root + 'data/postime.json', 'utf8')).slice(0, 12), change = (at, text, key) => urls.test(key) ? evil : text;
      for (const p of posts) each(p, change);
      await page.unrouteAll({behavior:'ignoreErrors'}); await page.route(url => url.host !== new URL(page.url() === 'about:blank' ? 'http://localhost' : page.url()).host && !/^localhost/.test(url.host) && /^https?:$/.test(url.protocol), r => r.abort());
      await serve(page, each(extras(open(raw())), change), posts);
      await tour(page, () => [...document.querySelectorAll('a[href],iframe[src],form[action],object[data],embed[src]')].filter(el => /^\s*(?:javascript|vbscript|data:text)/i.test(el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('action') || el.getAttribute('data') || ''))
        .map(el => el.tagName + ' ' + (el.className || el.id) + ' · ' + (el.parentElement?.closest('[id]')?.id || '') + ' · ' + el.textContent.trim().slice(0, 40)), evil);
    }
  });
});

/* ---------- Paneli: GitHub i rremë, identitet i ri për çdo provë (github.mjs) ---------- */
const form = page => page.locator('#admForm');
const main = page => admin(page).locator('#admMain');
const toast = (page, text) => expect(page.locator('#toasts')).toContainText(text, {timeout:15000});
const note = (page, key = 'pub') => page.locator(`#vkAdminNotes [data-note="${key}"]`);
const figure = async (page, id = 'fg-naum') => { await tab(page, 'figures'); await admin(page).locator(`[data-edit="${id}"]`).click(); await expect(form(page)).toBeVisible(); };
const store = page => form(page).locator('.adm-actions .btn--primary').click();
const again = async page => { await page.reload(); await ready(page); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000}); };
const publishNow = page => page.locator('#vkAdminBar:visible [data-act="pub"], #admin.open .adm-side [data-act="pub"]').first().click();
// Publikimi automatik ndizet te hyrja; këtu fiket kur prova e nis vetë.
const manual = page => page.evaluate(() => { const c = JSON.parse(localStorage.getItem('vk_gh')); localStorage.setItem('vk_gh', JSON.stringify({...c, auto:false, autoPref:'v2'})); });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// Mesazhi është pranë fushës, i lidhur me të, dhe fokusi është aty.
async function refused(page, name, text) {
  const field = page.locator(`#admForm [name="${name}"], #admSet [name="${name}"]`).first();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#' + await field.getAttribute('aria-describedby'))).toContainText(text);
}

test.describe('Formularët e panelit', () => {
  test('çdo redaktor hapet, ka një fushë dukshmërie dhe artikulli ruhet', async ({page}) => {
    test.setTimeout(90000);
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page);
    const kinds = ['figures', 'articles', 'news', 'books', 'churches', 'promos', 'investments', 'words', 'diaspora', 'daily', 'forum', 'museumRooms', 'museum', 'music', 'media', 'events', 'covers'];
    for (const kind of kinds) {
      await tab(page, kind); if (kind !== 'covers') await admin(page).locator('[data-new]').click(); await expect(form(page), kind).toBeVisible();
      expect(await form(page).locator('[name="visibility"]').count(), kind).toBeLessThanOrEqual(1);
      expect(await form(page).evaluate(f => typeof f.onsubmit), kind).toBe('function');
    }
    await tab(page, 'articles'); await admin(page).locator('[data-edit]').first().click();
    await form(page).locator('[name="title"]').fill('Artikull prove ' + me.pin); await store(page); await toast(page, 'U ruajt ✓');
    await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1);
    expect(hub.data().articles.some(a => a.title === 'Artikull prove ' + me.pin)).toBe(true); expect(page.vkErrors).toEqual([]);
  });

  test('pozicioni dhe zmadhimi i kopertinës ruhen, botohen dhe duken njësoj që në vizatimin e parë', async ({page, browser}, info) => {
    test.setTimeout(90000);
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page); await tab(page, 'covers');
    const stage = form(page).locator('.adm-cover-stage'), range = axis => form(page).locator(`[data-cover-axis="${axis}"]`); await expect(stage.locator('img')).toHaveAttribute('src', /ballina-dimer\.webp$/);
    await range('zoom').fill('140'); await stage.scrollIntoViewIfNeeded(); const box = await stage.boundingBox(), old = Number(await range('x').inputValue());
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 2, {steps:5}); await page.mouse.up();
    expect(Number(await range('x').inputValue())).toBeGreaterThan(old); await stage.press('ArrowDown'); await expect(form(page).locator('[name="focus"]')).toHaveValue('Personalizuar');
    const [x, y] = [Number(await range('x').inputValue()), Number(await range('y').inputValue())];
    await store(page); await toast(page, 'U ruajt ✓'); await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1);
    expect(hub.data().covers).toEqual([expect.objectContaining({image:'assets/img/ballina-dimer.webp', focus:'Personalizuar', focusX:x, focusY:y, focusZoom:140})]);
    // Vizitori: herën e dytë kreu nis me prerjen e zgjedhur, pa kërcim kur mbërrijnë skriptet.
    const visitor = await browser.newPage({baseURL:new URL(page.url()).origin, viewport:page.viewportSize()}); await visitor.route(/\/assets\/js\/data\.js(?:\?|$)/, r => r.fulfill({contentType:'text/javascript; charset=utf-8', body:hub.live.text('assets/js/data.js')}));
    const look = () => visitor.evaluate(() => { const s = getComputedStyle(document.getElementById('heroImg')); return [s.backgroundImage.split('/').pop(), s.backgroundPosition, ...s.backgroundSize.split(' ').map(v => Math.round(parseFloat(v)))]; });
    await visitor.goto('/'); await ready(visitor); await expect.poll(async () => (await look())[1]).toBe(`${x}% ${y}%`);
    const last = await look(), shown = await visitor.evaluate(() => { const b = document.getElementById('heroImg'); return Math.max(b.clientWidth, b.clientHeight * 1672 / 941) * 1.4; }); expect(Math.abs(last[2] - shown)).toBeLessThan(3);
    let go; await visitor.route(/faqja-baze\.bundle\.js/, async r => { await new Promise(done => { go = done; }); await r.continue(); });
    await visitor.goto('/', {waitUntil:'commit'}); await expect.poll(async () => (await look().catch(() => []))[1]).toBe(`${x}% ${y}%`); const first = await look(); go();
    expect(first.slice(0, 2)).toEqual(last.slice(0, 2)); expect(Math.abs(first[2] - last[2])).toBeLessThan(last[2] * .02);
    await visitor.close();
  });

  test('shigjetat mbi kopertinë e lëvizin foton dhe pozicioni botohet', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page);
    if (await admin(page).evaluate(el => el.classList.contains('open'))) await admin(page).locator('[data-act="site"]').click();
    const box = page.locator('#vkCoverArrows'), press = name => box.getByRole('button', {name, exact:true}).click(), at = () => page.evaluate(() => VKHomeCover.state()); await expect(box).toBeVisible({timeout:15000});
    // Mbi foto, pa mbuluar menunë, titullin ose shiritin e publikimit.
    const hit = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), a = r('#vkCoverArrows'); return ['#burger', '#heroTitle', '#vkAdminBar'].filter(s => { const b = r(s); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }); }); expect(hit).toEqual([]);
    const from = await at(); await press('Lart'); await press('Lart'); await press('Zmadho'); await page.waitForTimeout(600); const to = await at();
    expect([to.source, to.zoom >= 110, to.y > from.y]).toEqual(['assets/img/ballina-dimer.webp', true, true]);
    await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1);
    expect(hub.data().covers).toEqual([expect.objectContaining({image:'assets/img/ballina-dimer.webp', focus:'Personalizuar', focusZoom:to.zoom})]); expect(Math.abs(hub.data().covers[0].focusY - to.y)).toBeLessThan(.6);
    await press('Rikthe automatik'); await expect.poll(async () => (await at()).zoom).toBe(100);
  });

  test('shigjetat te kartat e lëvizin foton pa hapur kartën, dhe pozicioni botohet për të gjithë', async ({page}) => {
    test.setTimeout(60000);
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me, '/artikuj'); await manual(page);
    if (await admin(page).evaluate(el => el.classList.contains('open'))) await admin(page).locator('[data-act="site"]').click();
    const card = page.locator('article[data-article="gjetje-rasti-nga-vithkuqi"]').first(), photo = card.locator('.media-fill img'), box = card.locator('.vk-photo-controls');
    await page.locator('select:visible').filter({has:page.locator('option[value="article"]')}).selectOption('article');
    await card.scrollIntoViewIfNeeded(); await expect(box).toBeVisible({timeout:15000}); expect(await photo.getAttribute('src')).toContain('assets/foto/'); await page.evaluate(() => { VK.DB.settings.photoPositions = {'articles/cover/zeri-i-fshehur': {x:1, y:1, z:100}}; });
    await box.getByRole('button', {name:'Zmadho', exact:true}).click(); await box.getByRole('button', {name:'Lart', exact:true}).click(); await expect(page.locator('#modal')).not.toHaveClass(/open/);
    const at = await page.evaluate(() => VK.DB.settings.photoPositions['articles/cover/gjetje-rasti-nga-vithkuqi']); expect(at.z).toBe(110); expect(at.y).toBeGreaterThan(50); await expect(photo).toHaveCSS('transform', 'matrix(1.1, 0, 0, 1.1, 0, 0)');
    await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1); expect(hub.data().settings.photoPositions).toEqual({'articles/cover/gjetje-rasti-nga-vithkuqi':at});
    // Vizitori e sheh me të njëjtën prerje dhe pa shigjeta.
    const guest = await page.context().newPage(); await guest.route(/\/assets\/js\/data\.js(?:\?|$)/, r => r.fulfill({contentType:'text/javascript; charset=utf-8', body:hub.live.text('assets/js/data.js')}));
    await guest.goto('/artikuj'); await ready(guest); await guest.locator('select:visible').filter({has:guest.locator('option[value="article"]')}).selectOption('article'); const seen = guest.locator('article[data-article="gjetje-rasti-nga-vithkuqi"]').first(); await seen.scrollIntoViewIfNeeded(); await expect(seen.locator('.media-fill img')).toHaveCSS('transform', 'matrix(1.1, 0, 0, 1.1, 0, 0)'); await expect(guest.locator('.vk-photo-controls:visible')).toHaveCount(0); await guest.close();
  });

  test('gabimi del pranë fushës, fokusi shkon te i pari dhe teksti mbetet', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page);
    await tab(page, 'news'); await admin(page).locator('[data-new]').click();
    await form(page).locator('[name="body"]').fill('Teksti që nuk duhet të humbë');
    await store(page); await refused(page, 'title', 'Plotëso këtë fushë.'); await expect(form(page).locator('[name="title"]')).toBeFocused();
    await expect(form(page).locator('[name="body"]')).toHaveValue('Teksti që nuk duhet të humbë');
    await form(page).locator('[name="title"]').fill('Titull'); await expect(form(page).locator('[name="title"]')).not.toHaveAttribute('aria-invalid', 'true');
    // Lidhja: javascript: refuzohet, adresa pa https:// plotësohet vetë.
    await page.evaluate(() => { window.confirm = () => true; }); await tab(page, 'churches'); await admin(page).locator('[data-edit]').first().click();
    for (const evil of ['javascript:alert(1)', 'data:text/html,<b>', 'https://a:b@shembull.com']) { await form(page).locator('[name="link"]').fill(evil); await store(page); await refused(page, 'link', 'https://'); }
    await form(page).locator('[name="link"]').fill('shembull.com/kisha'); await store(page); await toast(page, 'U ruajt ✓');
    expect(await page.evaluate(() => VK.DB.churches.some(c => c.link === 'https://shembull.com/kisha'))).toBe(true);
    // I njëjti emër dy herë dhe një periudhë e kthyer mbrapsht.
    await tab(page, 'figures'); await admin(page).locator('[data-new]').click(); await form(page).locator('[name="name"]').fill(await page.evaluate(() => VK.DB.figures[0].name)); await store(page); await refused(page, 'name', 'është shtuar tashmë');
    await tab(page, 'events'); await admin(page).locator('[data-new]').click(); await form(page).locator('[name="year"]').fill('1900'); await form(page).locator('[name="endYear"]').fill('1800');
    await form(page).locator('[name="title"]').fill('Ngjarje'); await store(page); await refused(page, 'endYear', 'pas vitit të parë');
    expect(hub.writes()).toEqual([]);
  });

  test('cilësimet nuk pranojnë lidhje, email ose numër të gabuar', async ({page}) => {
    const me = identity(); await fakeGitHub(page, me); await signIn(page, me); await manual(page); await tab(page, 'settings');
    const set = page.locator('#admSet'), before = await page.evaluate(() => VK.DB.settings.instagram), save = () => set.locator('.adm-actions button').click();
    for (const [name, value, text] of [['instagram', 'javascript:alert(1)', 'instagram.com'], ['instagram', 'https://shembull.com/x', 'instagram.com'], ['email', 'dikush', 'Emaili'], ['phone', 'telefoni', 'shifra']]) {
      const old = await set.locator(`[name="${name}"]`).inputValue();
      await set.locator(`[name="${name}"]`).fill(value); await save(); await refused(page, name, text); await set.locator(`[name="${name}"]`).fill(old);
    }
    expect(await page.evaluate(() => VK.DB.settings.instagram)).toBe(before);
    await expect(page.locator('#admPass, #admRec')).toHaveCount(0);
  });

  test('fotoja: SVG, HEIC, skedari bosh ose i huaj refuzohen pranë fushës', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page); await figure(page);
    const input = form(page).locator('[data-imgfield="portrait"] input[type=file]'), field = form(page).locator('[data-imgfield="portrait"]');
    await input.setInputFiles({name:'prove.svg', mimeType:'image/svg+xml', buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" onload="parent.__prove=1"><script>window.__prove=1</script><rect width="20" height="20" fill="red"/></svg>')});
    await expect(form(page).locator('.adm-err')).toContainText('JPG, PNG, WebP ose GIF');
    await input.setInputFiles({name:'foto.heic', mimeType:'image/heic', buffer:Buffer.from('nuk lexohet')}); await expect(form(page).locator('.adm-err')).toContainText('HEIC');
    await input.setInputFiles({name:'x.png', mimeType:'image/png', buffer:Buffer.alloc(0)}); await expect(form(page).locator('.adm-err')).toContainText('bosh');
    await input.setInputFiles({name:'x.exe', mimeType:'application/octet-stream', buffer:Buffer.from('MZ')}); await expect(form(page).locator('.adm-err')).toContainText('Zgjidh një foto');
    await expect(field.locator('img')).toHaveAttribute('src', /^assets\//); await input.setInputFiles({name:'mire.png', mimeType:'image/png', buffer:PNG}); await expect(field.locator('img')).toHaveAttribute('src', /^data:image/); await expect(form(page).locator('.adm-err')).toHaveCount(0);
    await store(page); await toast(page, 'U ruajt ✓'); await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1);
    const paths = [...hub.live.files.keys()]; expect(paths.filter(p => /\.svg$/.test(p))).toEqual([]); expect(paths.some(p => /^assets\/uploads\/.*\.jpg$/.test(p))).toBe(true);
    expect(await page.evaluate(() => window.__prove)).toBeUndefined();
  });

  test('teksti i paruajtur mbetet pas ndërrimit të skedës dhe pas rifreskimit', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me), text = 'I paruajtur ' + me.pin; await signIn(page, me); await manual(page);
    const box = form(page).locator('[name="short"]'); await figure(page); const old = await box.inputValue(); await box.fill(text);
    await tab(page, 'news'); await figure(page); await expect(box).toHaveValue(text); await expect(form(page).locator('.adm-kept')).toBeVisible();
    await page.waitForTimeout(700); await again(page); await tab(page, 'figures'); await expect(admin(page).locator('.adm-open')).toHaveCount(1);
    await figure(page); await expect(box).toHaveValue(text);
    // Teksti në pritje ruhet i enkriptuar: nuk gjendet i hapur te magazinat e shfletuesit.
    expect(await page.evaluate(async needle => { const db = await new Promise(r => { const q = indexedDB.open('vk-admin-vault-v1'); q.onsuccess = () => r(q.result); });
      const rows = await new Promise(r => { const q = db.transaction('keys').objectStore('keys').getAll(); q.onsuccess = () => r(q.result); }); db.close();
      return JSON.stringify([...Object.values(localStorage), ...rows.map(x => x?.blob ? new TextDecoder().decode(x.blob) : '')]).includes(needle); }, text)).toBe(false);
    page.once('dialog', d => d.dismiss()); await form(page).locator('[data-back]').click(); await expect(box).toHaveValue(text);
    page.once('dialog', d => d.accept()); await form(page).locator('[data-back]').click(); await expect(form(page)).toHaveCount(0);
    await figure(page); await expect(box).toHaveValue(old); expect(hub.writes()).toEqual([]);
  });

  test('"Ruaj & Publiko" ruan formularin e hapur para se të publikojë', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me), text = 'I hapur ' + me.pin; await signIn(page, me); await manual(page);
    await figure(page); await form(page).locator('[name="short"]').fill(text); await publishNow(page);
    await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1); expect(hub.data().figures.find(f => f.id === 'fg-naum').short).toBe(text);
  });
});

test.describe('Botimi i ndërprerë', () => {
  const change = async (page, text, id) => { await figure(page, id); await form(page).locator('[name="short"]').fill(text); await store(page); await toast(page, 'U ruajt ✓'); };
  const short = (rows, id = 'fg-naum') => rows.figures.find(f => f.id === id).short;

  for (const [name, status, text, action] of [['401', 401, 'pavlefshëm ose ka skaduar', 'Rilidh GitHub'], ['403', 403, 'Contents: Read and write', 'Rilidh GitHub'], ['404 te shkrimi', 404, 'Contents: Read and write', 'Rilidh GitHub'],
    ['409', 409, 'Dikush tjetër publikoi ndërkohë', 'Rifresko faqen'], ['500', 503, 'GitHub nuk po përgjigjet', 'Provo sërish'], ['skedar i refuzuar', 'blob', 'GitHub e refuzoi skedarin data/postime.json', 'Provo sërish'], ['pa rrjet', 0, 'Nuk ka lidhje me GitHub', 'Provo sërish']])
    test('mesazhi dhe drafti kur dështon: ' + name, async ({page}) => {
      const me = identity(), hub = await fakeGitHub(page, me), words = 'Draft ' + me.pin, start = hub.data(); await signIn(page, me); await manual(page); await change(page, words);
      const cut = r => r.abort('internetdisconnected');
      if (status === 0) await page.route(url => url.host === 'api.github.com', cut);
      else hub.fail = (method, path, repo) => repo === 'vithkuqi-live' && (status === 'blob' ? path === '/git/blobs' && method === 'POST' && 422 : status === 404 ? method === 'POST' && 404 : method === 'PATCH' && status);
      await publishNow(page); await expect(note(page)).toContainText(text, {timeout:15000}); await expect(note(page)).toContainText('ruajtur në këtë pajisje');
      await expect(note(page).getByRole('button', {name:action})).toBeVisible(); await expect(note(page)).not.toContainText(/Bad credentials|Prova e ndaloi|Failed to fetch|TypeError|undefined|null/);
      expect(hub.live.published).toBe(0); expect(hub.data()._published).toBe(start._published); expect(await page.evaluate(() => VK.DB.figures.find(f => f.id === 'fg-naum').short)).toBe(words);
      // Shkaku largohet: i njëjti draft publikohet, edhe pas rifreskimit.
      hub.fail = null; if (status === 0) await page.unroute(url => url.host === 'api.github.com', cut).catch(() => {});
      if (status === 0) return;
      await again(page); await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBeGreaterThan(0); expect(short(hub.data())).toBe(words);
    });

  test('kur kthehet lidhja, publikimi niset vetë', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me), words = 'Pa rrjet ' + me.pin; await signIn(page, me); let off = true;
    await page.route(url => url.host === 'api.github.com', r => off ? r.abort('internetdisconnected') : r.fallback());
    await change(page, words); await expect(note(page)).toContainText('Nuk ka lidhje me GitHub', {timeout:15000}); expect(hub.live.published).toBe(0);
    off = false; await page.evaluate(() => dispatchEvent(new Event('online')));
    await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1); expect(short(hub.data())).toBe(words); await expect(note(page)).toHaveCount(0);
  });

  test('përgjigjja e humbur nuk e publikon dy herë', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page);
    // Dega u përditësua, por përgjigjja humbi: paneli e sheh vetë.
    const lose = blind => { let lost = false; hub.fail = (method, path, repo) => {
      if (method === 'PATCH' && repo === 'vithkuqi-live' && !lost) { hub.live.answer(method, path, hub.log.at(-1).body); lost = true; return 502; }
      if (lost && blind && path === '/git/ref/heads/main') { blind = false; return 503; }
    }; };
    lose(false); await change(page, 'E para ' + me.pin); await publishNow(page); await toast(page, 'U publikua!'); expect(hub.live.published).toBe(1); await expect(note(page)).toHaveCount(0);
    // As dega nuk lexohet: mesazhi e thotë, dhe klikimi tjetër nuk krijon commit të dytë.
    lose(true); await change(page, 'E dyta ' + me.pin); await publishNow(page); await expect(note(page)).toContainText('në çastin e fundit', {timeout:15000});
    const commits = hub.live.commits.size; await note(page).getByRole('button', {name:'Provo sërish'}).click(); await toast(page, 'Publikimi ishte kryer');
    expect(hub.live.published).toBe(2); expect(hub.live.commits.size).toBe(commits); expect(short(hub.data())).toBe('E dyta ' + me.pin);
    hub.fail = null; await change(page, 'E treta ' + me.pin); await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(3);
  });

  test('klikimi i dyfishtë krijon një publikim të vetëm', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page); await change(page, 'Dy herë ' + me.pin);
    await admin(page).locator('.adm-side [data-act="pub"]').evaluate(b => { b.click(); b.click(); b.click(); });
    await toast(page, 'U publikua!'); await page.waitForTimeout(600); expect(hub.live.published).toBe(1); expect(hub.live.commits.size).toBe(1);
  });

  test('pas konfliktit drafti bashkohet me versionin e ri, pa humbur asnjë palë', async ({page}) => {
    test.setTimeout(60000);
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await manual(page); await change(page, 'E imja ' + me.pin);
    const other = edit => { const data = hub.data(); edit(data); hub.live.put('assets/js/data.js', `window.VK_DATA = ${JSON.stringify(data)};\n`); };
    other(data => { data.figures.find(f => f.id === 'fg-petro').short = 'E tjetrit'; data.news.push({id:'nw-tjeter', title:'Lajm i tjetrit', date:'2026-01-02', body:'Tekst'}); });
    await publishNow(page); await expect(note(page)).toContainText('Dikush tjetër publikoi', {timeout:15000}); expect(hub.writes()).toEqual([]);
    await note(page).getByRole('button', {name:'Rifresko faqen'}).click(); await expect(note(page, 'draft')).toBeVisible({timeout:20000});
    await expect(note(page, 'draft')).toContainText(/faqes: Naum[^,]*\.(?:Bashkoji|$)/); await note(page, 'draft').getByRole('button', {name:'Bashkoji me versionin e ri'}).click(); await toast(page, 'u bashkuan me versionin e ri');
    await publishNow(page); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(1);
    const data = hub.data(); expect([short(data), short(data, 'fg-petro'), data.news.some(n => n.id === 'nw-tjeter')]).toEqual(['E imja ' + me.pin, 'E tjetrit', true]);
    // I njëjti zë nga të dyja palët: vendos administratori, asgjë nuk zgjidhet fshehurazi.
    await change(page, 'E imja 2'); other(d => { d.figures.find(f => f.id === 'fg-naum').short = 'E tjetrit 2'; });
    await publishNow(page); await note(page).getByRole('button', {name:'Rifresko faqen'}).click({timeout:15000}); await expect(note(page, 'draft')).toContainText('Cilat të mbeten?', {timeout:20000});
    await note(page, 'draft').getByRole('button', {name:'Mbaj ato të faqes'}).click(); await toast(page, 'u bashkuan'); expect(await page.evaluate(() => VK.DB.figures.find(f => f.id === 'fg-naum').short)).toBe('E tjetrit 2');
  });
});

test.describe('Të dhënat private', () => {
  test('tokeni, kodi dhe PDF-ja origjinale nuk dalin në asnjë vend publik', async ({page}) => {
    test.setTimeout(90000);
    const me = identity(), hub = await fakeGitHub(page, me), said = [], asked = []; page.on('console', m => said.push(m.text())); page.on('request', r => asked.push(r.url() + ' ' + (new URL(r.url()).host === 'api.github.com' ? '' : r.postData() || '')));
    await signIn(page, me); await manual(page);
    // Një zë me fusha të ndaluara dhe një lidhje të rrezikshme, si nga një kopje e importuar.
    await page.evaluate(async secret => { const f = VK.DB.figures.find(x => x.id === 'fg-naum'); f.token = secret; f.password = secret; f.link = 'java\nscript:alert(1)'; VK.DB.settings.instagram = ' JavaScript:alert(1)'; VK.DB.settings.accessToken = secret; await VK.commit(); }, me.token);
    const marker = 'Origjinal ' + me.pin; await tab(page, 'materials'); await admin(page).locator('[data-mat-new="Poster"]').click();
    await form(page).locator('[data-pdffield] input[type=file]').setInputFiles({name:'origjinal.pdf', mimeType:'application/pdf', buffer:pdf([[marker]])}); await expect(form(page).locator('[data-pdffield]')).toContainText('1 faqe', {timeout:20000});
    await form(page).locator('[name="title"]').fill('Poster prove'); await store(page); await toast(page, 'U ruajt'); await publishNow(page); await expect.poll(() => hub.live.published, {timeout:30000}).toBe(1);
    const blobs = () => [...hub.live.files.keys()].filter(path => !/^data\/(?:postime|materiale|evetari)\.json$/.test(path)).map(path => [path, hub.live.text(path)]), originals = () => hub.log.filter(x => x.path.includes('vithkuqi-privat') && x.path.endsWith('/git/blobs') && x.body?.encoding === 'base64').length;
    for (const [path, body] of blobs()) for (const bad of [me.token, 'privatepdf:', 'idb:', '%PDF-', 'data:application/pdf', 'vk-admin-vault', 'accessToken', 'adminHash', 'recoveryHash']) expect(body.includes(bad), path + ' · ' + bad).toBe(false);
    const data = hub.data(); expect(JSON.stringify(data)).not.toMatch(/java\s*script:/i); expect(data.settings.instagram).toBe('');
    for (const row of hub.log) { expect(row.path.includes(me.token)).toBe(false); expect(JSON.stringify(row.body ?? '').includes(me.token), row.method + ' ' + row.path).toBe(false); }
    expect(asked.filter(x => x.includes(me.token))).toEqual([]); expect(said.filter(x => x.includes(me.token))).toEqual([]);
    expect(await page.evaluate(t => [document.documentElement.outerHTML, location.href, JSON.stringify({...localStorage}), JSON.stringify({...sessionStorage})].map(x => x.includes(t)), me.token)).toEqual([false, false, false, false]);
    // Origjinali arkivohet një herë: publikimi tjetër nuk e ngarkon sërish.
    const once = originals(); expect(once).toBeGreaterThan(0); await figure(page, 'fg-petro'); await form(page).locator('[name="short"]').fill('Tjetër'); await store(page); await publishNow(page); await expect.poll(() => hub.live.published, {timeout:30000}).toBe(2); expect(originals()).toBe(once);
  });
});

test.describe('Skedarët e shtigjeve', () => {
  const gpx = (points, name = 'Shteg') => `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${name}</name><trkseg>${points.map(p => `<trkpt lat="${p[0]}" lon="${p[1]}"/>`).join('')}</trkseg></trk></gpx>`;
  const near = Array.from({length:40}, (_, i) => [40.52 + i * .0002, 20.58 + i * .0002]), evil = '"><img src=x onerror=window.__prove=1>';
  test('skedarët e huaj ose të prishur japin mesazh shqip dhe emri del si tekst', async ({page}) => {
    test.setTimeout(60000);
    await page.goto('/harta'); await ready(page); await page.evaluate(() => new Promise((done, fail) => { const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
      add('assets/vendor/gjeo.js').then(() => window.VKShteg || add('assets/js/shtigje.js')).then(() => add('assets/js/shtigje-admin.js')).then(done, fail); }));
    const read = (body, name = 'x.gpx') => page.evaluate(async ([text, name]) => { const out = {said:''}, b = () => document.createElement('button');
      const maker = VKShtegAdmin({pane:{walk:b(), done:b(), drop:b(), others:[], trace() {}}, status:t => { out.said = t; }, limit() {}, inZone:p => p[0] > 40.4 && p[0] < 40.7 && p[1] > 20.4 && p[1] < 20.8, finish:(points, label) => { out.points = points.length; out.name = label; }});
      await maker.file(new File([text], name)); return out; }, [body, name]);
    const good = await read(gpx(near, evil.replace(/</g, '&lt;').replace(/>/g, '&gt;'))); expect(good.points).toBeGreaterThan(1); expect(good.name).toBe(evil);
    const long = await read(gpx(near, 'a'.repeat(5000))); expect(long.name.length).toBe(120);
    const bomb = '<?xml version="1.0"?><!DOCTYPE gpx [<!ENTITY a "aaaaaaaaaa">' + 'bcdefghij'.split('').map((c, i) => `<!ENTITY ${c} "${`&${'abcdefghi'[i]};`.repeat(10)}">`).join('') + ']><gpx><trk><name>&j;</name></trk></gpx>';
    const line = coordinates => JSON.stringify({type:'FeatureCollection', features:[{type:'Feature', properties:{name:evil}, geometry:{type:'LineString', coordinates}}]});
    for (const [what, body] of Object.entries({bosh:'', tekst:'përshëndetje', prishur:'<gpx><trk>', json:'{"type":', bomb, paVija:gpx([]), nullet:line([null, null]), fjale:line([['a', 'b'], ['c', 'd']]), larg:gpx([[0, 0], [1, 1]]), gjeometri:'{"type":"Feature","geometry":{"type":"LineString"}}', numer:'[1,2,3]'})) {
      const out = await read(body); expect(out.points, what).toBeUndefined(); expect(out.said, what).toMatch(/^(?:Skedari|Shtegu|Duhen)/); expect(out.said, what).not.toMatch(/undefined|null|Error|Cannot|property/i);
    }
    // Një regjistrim shumë i gjatë, i ndarë në copa, lexohet pa e rrëzuar faqen.
    const huge = await page.evaluate(() => { const part = Array.from({length:140000}, (_, i) => [20.58 + (i % 200) * .00001, 40.52 + i * .0000003]);
      try { return VKShteg.read(JSON.stringify({type:'MultiLineString', coordinates:[[[20.58, 40.52], [20.58, 40.5200001]], part]})).points.length; } catch (e) { return String(e); } });
    expect(huge).toBeGreaterThan(100000); expect(await page.evaluate(() => window.__prove)).toBeUndefined(); expect(page.vkErrors).toEqual([]);
  });
});

test.describe('Worker', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'pa shfletues: mjafton një herë'));
  const call = async (path, options = {}, env = {}) => {
    const {default:worker} = await import('../../cloudflare/worker.mjs'), files = {'/kishat/prove.html':['text/html', '<p>3D</p>'], '/assets/img/prove.svg':['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"/>'], '/data/postime.json':['application/json', '[]']};
    const ASSETS = {fetch:async r => { const hit = files[new URL(r.url).pathname]; return hit ? new Response(hit[1], {headers:{'Content-Type':hit[0]}}) : new Response(null, {status:404}); }};
    return worker.fetch(new Request('https://vithkuqi.com' + path, options), {ASSETS, FORUM_ENABLED:'false', ...env}, {waitUntil() {}});
  };
  const json = (body, headers = {}) => ({method:'POST', headers:{'Content-Type':'application/json', Origin:'https://vithkuqi.com', ...headers}, body:typeof body === 'string' ? body : JSON.stringify(body)});
  const good = {id:'abc', event:'view'}, row = {first:async () => ({views:1, reads:0, count:1}), run:async () => ({meta:{changes:1}}), all:async () => ({results:[]})}, DB = {prepare:() => ({bind:() => row, ...row})};

  test('metodat, përmasat, origjina dhe lloji i përmbajtjes', async () => {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) { const r = await call('/', {method}); expect(r.status, method).toBe(405); expect(r.headers.get('Allow')).toBe('GET, HEAD'); }
    const stat = (options, env = {DB}) => call('/api/stats', options, env).then(r => r.status);
    expect([await stat(json(good)), await stat(json(good, {Origin:'https://tjeter.com'})), await stat(json(good, {'Sec-Fetch-Site':'cross-site'})), await stat(json(good, {'Content-Type':'text/plain'})), await stat(json('{"id":')), await stat(json({...good, id:'x'.repeat(600)})),
      await stat(json({...good, id:"a' OR 1=1"})), await stat(json({...good, event:'tjeter'})), await stat({method:'DELETE'}), await stat(json(good), {})]).toEqual([200, 403, 403, 415, 400, 413, 400, 400, 405, 503]);
    expect((await call('/api/forum/threads', json({title:'x'}))).status).toBe(404); expect((await call('/api/forum/pending')).status).toBe(404);
    const env = {DB, FORUM_ENABLED:'true', FORUM_RATE_KEY:'k'.repeat(40), FORUM_ADMIN_TOKEN:'t'.repeat(40)}, ip = {'CF-Connecting-IP':'192.0.2.1'}, thread = {type:'forum', title:'Titull', author:'Autor', body:'Tekst'};
    const post = (body, headers = ip) => call('/api/forum/threads', json(body, headers), env).then(r => r.status);
    expect([await post(thread), await post(thread, {}), await post({...thread, body:'x'.repeat(17000)}), await post({...thread, title:''}), await post({...thread, body:'\u0000'}), await post(thread, {...ip, 'Content-Type':'text/plain'})]).toEqual([202, 429, 400, 400, 400, 400]);
    expect((await call('/api/forum/pending', {headers:{Authorization:'Bearer gabim'}}, env)).status).toBe(401);
  });
  test('kokat e sigurisë, gabimet pa hollësi dhe asnjë CORS', async () => {
    const boom = {prepare() { throw Error('SQL sekret te tabela forum_entries'); }}, env = {DB:boom, FORUM_ENABLED:'true'};
    for (const [path, options, more] of [['/%E0%A4%A', {}], ['/../x', {}], ['/parts/x.bin', {}], ['/', {method:'POST'}], ['/data/postime.json', {}], ['/api/forum', {}, env], ['/api/stats?id=abc', {}, env], ['/api/stats', json(good), env], ['/kishat/prove.html', {}], ['/assets/img/prove.svg', {}]]) {
      const r = await call(path, options, more); expect(r.headers.get('X-Content-Type-Options'), path).toBe('nosniff'); expect(r.headers.get('Access-Control-Allow-Origin'), path).toBeNull(); expect(await r.text(), path).not.toMatch(/SQL|sekret|stack|at \w+ \(/);
    }
    // Një prezantim i ngarkuar, i hapur më vete, nuk ka origjinën e faqes.
    const csp = (await call('/kishat/prove.html')).headers.get('Content-Security-Policy'); expect(csp).toContain('sandbox'); expect(csp).not.toContain('allow-same-origin');
    expect((await call('/assets/img/prove.svg')).headers.get('Content-Security-Policy')).toContain("default-src 'none'");
  });
});

test.describe('Paneli në telefon', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'celular', 'vetëm në telefon'));
  // Butonat më të vegjël se 44px dhe elementet që dalin nga ekrani, përveç rreshtave që rrëshqasin vetë.
  const faults = page => page.evaluate(() => { const root = document.getElementById('admin'), main = document.getElementById('admMain'), out = [];
    for (const el of root.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,label.btn,summary')) {
      const b = el.getBoundingClientRect(), box = el.matches('[type=checkbox],[type=radio]') && el.closest('label') || el; if (b.width < 2 || b.height < 2 || getComputedStyle(el).visibility === 'hidden' || el.closest('.adm-pv')) continue;
      if (box.getBoundingClientRect().height < 43.5) out.push('i vogël: ' + (el.name || el.textContent.trim().slice(0, 30))); if (!el.closest('.adm-side,.seg') && (b.right > innerWidth + 1 || b.left < -1)) out.push('jashtë: ' + (el.name || el.textContent.trim().slice(0, 30)));
    }
    if (main.scrollWidth > main.clientWidth + 1) out.push('paneli rrëshqet anash'); if (document.documentElement.scrollWidth > innerWidth) out.push('faqja rrëshqet anash'); return [...new Set(out)]; });
  for (const [width, theme] of [[390, 'dark'], [360, 'light']]) test(`skedat dhe formularët në ${width}px, ${theme}`, async ({page}) => {
    test.setTimeout(90000);
    await page.setViewportSize({width, height:640}); await page.addInitScript(t => localStorage.setItem('vk_theme', t), theme);
    const me = identity(); await fakeGitHub(page, me); await signIn(page, me); await manual(page);
    for (const name of ['care', 'agjent', 'auto', 'titles', 'editorial', 'moderim', 'settings', 'publish', 'figures', 'news', 'churches', 'daily', 'events']) {
      if (!await admin(page).evaluate(el => el.classList.contains('open'))) await page.locator('#vkAdminBar [data-act="panel"]').click();
      await admin(page).locator(`.adm-side [data-tab="${name}"]`).click(); await page.waitForTimeout(200); expect(await faults(page), name).toEqual([]);
      const start = admin(page).locator('#admMain [data-new]'); if (!['figures', 'news', 'churches', 'daily', 'events'].includes(name)) continue;
      await start.click(); await store(page); expect(await faults(page), name + ' · formulari me gabime').toEqual([]);
      // Butonat e ruajtjes janë në fund të ekranit dhe skeda e hapur shihet.
      const at = await page.evaluate(() => { const b = document.querySelector('#admForm .adm-actions .btn--primary').getBoundingClientRect(), on = document.querySelector('.adm-side .on').getBoundingClientRect(), pub = document.querySelector('.adm-pub').getBoundingClientRect(); return {gap:innerHeight - b.bottom, seen:on.left >= pub.right - 2 && on.left < innerWidth - 40}; });
      expect(at.gap, name).toBeGreaterThanOrEqual(0); expect(at.gap, name).toBeLessThan(75); expect(at.seen, name).toBe(true);
    }
  });
  test('tastiera nuk e mbulon butonin "Ruaj"', async ({page}) => {
    await page.setViewportSize({width:360, height:640}); const me = identity(); await fakeGitHub(page, me); await signIn(page, me); await manual(page); await figure(page);
    const field = form(page).locator('[name="short"]'); await field.focus();
    const keyboard = height => page.evaluate(h => { Object.defineProperty(visualViewport, 'height', {configurable:true, value:h}); visualViewport.dispatchEvent(new Event('resize')); }, height);
    await keyboard(340); const save = await form(page).locator('.adm-actions .btn--primary').boundingBox(), box = await field.boundingBox();
    expect(save.y + save.height).toBeLessThanOrEqual(340); expect(box.y).toBeLessThan(save.y); expect(box.y + 40).toBeGreaterThan(0);
    await keyboard(640); await expect(admin(page).locator('.adm-side')).toBeVisible();
  });
});
