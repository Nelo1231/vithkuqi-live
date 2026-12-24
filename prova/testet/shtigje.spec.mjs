// Rrugët dhe shtigjet: "Rruga deri këtu", kartela e shtegut dhe krijimi i shtigjeve nga paneli.
import {readFileSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import {test, expect} from './ndihme.mjs';
import {fakeGitHub, identity, signIn, admin} from './github.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), desktop = info => info.project.name === 'desktop';
const map = page => page.waitForFunction(() => window.L && document.querySelector('#map .leaflet-image-layer'), null, {timeout:15000});
const panel = page => page.locator('#routePanel');
const TRAIL = {id:'route-new-00000000-0000-4000-8000-000000000001', kind:'trail', name:'Shteg prove', notes:'Përshkrim <b>prove</b>.',
  points:[[40.5265,20.5819],[40.5272,20.5835],[40.5281,20.5852],[40.529,20.588],[40.5287,20.591],[40.5292,20.5942]]};
const withTrails = (page, rows) => page.route(/\/assets\/js\/data\.js/, async r => { const x = await r.fetch(); await r.fulfill({response:x, body:await x.text() + ';window.VK_DATA.routeEdits=' + JSON.stringify(rows)}); });
const numbers = async page => (await panel(page).locator('.route-facts').innerText()).replace(/\s+/g, ' ');

test('rruga deri te një vend: nisja, matja, profili dhe lidhja', async ({page}) => {
  const files = []; page.on('request', r => files.push(new URL(r.url()).pathname));
  await page.goto('/kishat/kisha-e-shen-marise'); await map(page);
  await expect(page.locator('.route-open')).toBeVisible();
  expect(files.filter(f => /shtigje|gjeo|dem-/.test(f))).toEqual([]); // merren vetëm kur duhen
  await page.locator('.route-open').click();
  await expect(panel(page).locator('h2')).toHaveText('Kisha e Shën Marisë');
  await expect(panel(page).locator('.route-facts')).toContainText('gjatësi');
  await panel(page).locator('select').selectOption('Lagje/dukasi');
  await expect(panel(page).locator('.route-facts')).toContainText(/\d+ m gjatësi.*zbritje.*në këmbë/s);
  const slide = panel(page).locator('.route-profile input');
  await slide.focus(); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(panel(page).locator('output')).toContainText('nga nisja · lartësia ≈');
  await page.keyboard.press('Escape'); await expect(panel(page)).toBeHidden();
  expect(files.filter(f => /dem-12/.test(f))).toEqual([]);
  expect(page.vkErrors).toEqual([]);
});

test('lidhja me ?deri= dhe ?nga= hap të njëjtën rrugë; pjesa pa rrugë thuhet hapur', async ({page}) => {
  await page.goto('/harta?deri=kroi-i-palit&nga=dukasi'); await map(page);
  await expect(panel(page).locator('.route-gap')).toContainText(/Vendi është rreth 7\d0 m larg rrugës/);
  await expect(panel(page).locator('select')).toHaveValue('Lagje/dukasi');
  await page.locator('[data-layer="terrain"]').evaluate(b => b.click());
  await expect(panel(page)).toBeVisible(); expect(page.vkErrors).toEqual([]);
});

test('vendndodhja: brenda hartës jep rrugë, jashtë saj ose pa leje jep mesazh', async ({page, context}) => {
  await context.grantPermissions(['geolocation']); await context.setGeolocation({latitude:40.5262, longitude:20.5825, accuracy:8});
  await page.goto('/harta?deri=kisha-e-shen-gjergjit'); await map(page);
  await expect(panel(page).locator('.route-facts')).toBeVisible();
  await panel(page).locator('select').selectOption('une');
  await expect(panel(page).locator('.route-facts')).toBeVisible(); expect(page.url()).not.toContain('40.5');
  await context.setGeolocation({latitude:41.33, longitude:19.82});
  await panel(page).locator('select').selectOption('qendra'); await expect(panel(page).locator('.route-facts')).toBeVisible();
  await page.evaluate(() => { const old = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation); navigator.geolocation.getCurrentPosition = (a, b) => old(a, b, {maximumAge:0}); });
  await panel(page).locator('select').selectOption('une'); await expect(panel(page)).toContainText('Je jashtë zonës së hartës');
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = (a, b) => b({code:1}); });
  await panel(page).locator('select').selectOption('qendra'); await panel(page).locator('select').selectOption('une');
  await expect(panel(page)).toContainText('Shfletuesi nuk e lejoi vendndodhjen');
});

test('shtegu me emër: kategoria, lista, kartela dhe GPX', async ({page}) => {
  await withTrails(page, [TRAIL]); await page.goto('/harta?kategoria=Shtigje'); await map(page);
  await expect(page.locator('#categories [data-category="Shtigje"]')).toBeAttached();
  await expect(page.locator('#places button')).toHaveText(/Shteg prove.*Shteg natyror · 1,1 km/s);
  await page.locator('#places button').evaluate(b => b.click());
  await expect(panel(page).locator('h2')).toHaveText('Shteg prove');
  await expect(panel(page).locator('.route-notes')).toHaveText('Përshkrim <b>prove</b>.'); // si tekst, jo si HTML
  expect(await numbers(page)).toMatch(/^1,1\d km gjatësi/);
  const [file] = await Promise.all([page.waitForEvent('download'), panel(page).getByRole('button', {name:'Shkarko GPX'}).click()]);
  const text = readFileSync(await file.path(), 'utf8');
  expect(file.suggestedFilename()).toBe('shteg-prove.gpx'); expect(text.match(/<trkpt /g)).toHaveLength(6); expect(text).toContain('&lt;b&gt;prove');
  expect(await page.evaluate(t => { const back = VKShteg.read(t); return [back.name, back.points.length, back.parts]; }, text)).toEqual(['Shteg prove', 6, 1]);
  expect(page.vkErrors).toEqual([]);
});

test('paneli i rrugës dhe kartela e shtegut nuk kanë shkelje aksesueshmërie', async ({page}) => {
  await withTrails(page, [TRAIL]);
  for (const path of ['/harta?deri=kroi-i-palit&nga=dukasi', '/harta?vendi=shteg-prove']) {
    await page.goto(path); await map(page); await expect(panel(page).locator('.route-facts')).toBeVisible();
    const found = await new AxeBuilder({page}).include('#routePanel').analyze();
    expect(found.violations.map(v => v.id + ' · ' + v.nodes.map(n => n.target).join(' '))).toEqual([]);
  }
});

test('pa shtigje me emër, kategoria nuk shfaqet', async ({page}) => {
  await withTrails(page, []); await page.goto('/harta?niveli=fshat'); await map(page);
  await expect(page.locator('#categories [data-category="Shtigje"]')).toBeHidden();
});

test('rrjeti: rruga më e shkurtër është simetrike dhe asnjëherë më e shkurtër se vija e drejtë', async ({page}, info) => {
  test.skip(!desktop(info), 'llogaritje, njësoj në çdo pajisje');
  await page.goto('/harta?deri=dukasi'); await map(page); await expect(panel(page)).toBeVisible();
  const bad = await page.evaluate(() => {
    const S = VKShteg, list = VITHKUQ.points.filter(p => ['Kisha', 'Ura', 'Lagje', 'Kroje'].includes(p.cat)).map(p => [p.xy[1], p.xy[0]]), out = [];
    for (let i = 0; i < 60; i++) {
      const a = list[i * 7 % list.length], b = list[(i * 13 + 5) % list.length], x = S.route(a, b), y = S.route(b, a);
      if (!x || x.off || S.near(a, b) < 1) continue;
      const one = S.measure(x.line), two = S.measure(y.line), ends = S.near(x.line[0], x.line.at(-1));
      if (Math.abs(one.length - two.length) > .5) out.push(['asimetri', i, one.length, two.length]);
      if (one.length < ends * .995) out.push(['shkurt', i, one.length, ends]);
      if (one.known && Math.abs(one.up - two.down) > 1) out.push(['ngjitje', i, one.up, two.down]);
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('Worker-i i jep çdo shtegu adresën, titullin dhe përshkrimin e tij', async ({}, info) => {
  test.skip(!desktop(info), 'pa shfletues');
  const {page:serve, sitemap} = await import(pathToFileURL(root + 'cloudflare/faqe.mjs').href);
  const data = {settings:{}, routeEdits:[{...TRAIL, notes:'Nis te kisha dhe mbaron te kroi.'}]};
  const env = {ASSETS:{async fetch(request) {
    const path = new URL(request.url ?? request).pathname;
    if (path === '/assets/js/data.js') return new Response('window.VK_DATA = ' + JSON.stringify(data) + ';', {headers:{etag:'"prove-shtigje"'}});
    try { return new Response(readFileSync(root + (path === '/' ? 'index.html' : /\.\w+$/.test(path) ? path.slice(1) : path.slice(1) + '.html'))); } catch { return new Response('', {status:404}); }
  }}}, ctx = {waitUntil() {}};
  const get = path => serve(new Request('https://vithkuqi.com' + path, {headers:{accept:'text/html'}}), env, ctx, path);
  const html = await (await get('/shtigjet/shteg-prove')).text();
  expect(html).toContain('<link rel="canonical" href="https://vithkuqi.com/shtigjet/shteg-prove"');
  expect(html).toMatch(/<meta property="og:title" content="Shteg prove/); expect(html).toContain('Nis te kisha dhe mbaron te kroi.');
  expect((await get('/shtigjet/nuk-ekziston')).status).toBe(404);
  expect(await (await sitemap(new Request('https://vithkuqi.com/sitemap.xml'), env, ctx)).text()).toContain('https://vithkuqi.com/shtigjet/shteg-prove<');
});

test.describe('Paneli', () => {
  const open = async page => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me);
    await admin(page).evaluate(el => el.classList.contains('open')) || await page.locator('#vkAdminBar [data-act="panel"]').click();
    await admin(page).locator('.adm-side [data-tab="atlas"]').click();
    const frame = page.frameLocator('iframe[title="Redaktimi i hartës"]');
    await frame.locator('#openRoutes').click(); await expect(frame.locator('#newStream')).toBeEnabled();
    return {hub, frame, inner:page.frames().find(f => /panel=1/.test(f.url()))};
  };
  const rows = page => page.evaluate(() => VK.DB.routeEdits || []);
  // Prek hartën te një koordinatë e vërtetë.
  const tap = async (frame, inner, ll) => { const at = await inner.evaluate(p => { const box = document.querySelector('#map').getBoundingClientRect(), q = window.VKProveMap(p); return [q.x + box.x, q.y + box.y]; }, ll); await frame.locator('#map').click({position:{x:at[0], y:at[1]}}); };

  test('vizatimi ndjek rrugën, ruhet, publikohet dhe fshihet', async ({page}, info) => {
    test.skip(!desktop(info), 'vizatimi provohet një herë; telefoni ka provën e regjistrimit'); test.setTimeout(80000);
    await page.addInitScript(() => { let L; Object.defineProperty(window, 'L', {configurable:true, get:() => L, set(v) { L = v; L.Map?.addInitHook?.(function () { window.VKProveMap = p => this.latLngToContainerPoint(p); }); }}); });
    const {hub, frame, inner} = await open(page);
    await frame.locator('#newStream').click(); await expect(frame.locator('#waterStatus')).toHaveText('Prek hartën aty ku nis shtegu.');
    const [a, b] = await inner.evaluate(() => { const p = n => { const x = VITHKUQ.points.find(p => VKAdresa.slug(p.name) === n); return [x.xy[1], x.xy[0]]; }, way = VKShteg.route(p('dukasi'), p('kisha-e-shen-marise')).line; return [way[0], way.at(-1)]; });
    await tap(frame, inner, a); await tap(frame, inner, b);
    await expect(frame.locator('#waterStatus')).toContainText(/m.*ngjitje/);
    await frame.locator('#undoWater').click(); await frame.locator('#undoWater').click();
    await expect(frame.locator('#waterStatus')).toHaveText('Prek hartën aty ku nis shtegu.');
    await tap(frame, inner, a); await tap(frame, inner, b);
    await frame.locator('#saveWater').click(); await expect(frame.locator('#waterStatus')).toHaveText('Shkruaj një emër.');
    await frame.locator('#waterName').fill('Shtegu i provës'); await frame.locator('#routeNotes').fill('Nis te Dukasi.');
    await frame.locator('#saveWater').click(); await expect(frame.locator('#pinMsg')).toContainText('U ruajt. Del te vizitorët kur ta publikosh.');
    const [row, ...more] = await rows(page); expect(more).toEqual([]);
    expect(row).toMatchObject({name:'Shtegu i provës', kind:'trail', notes:'Nis te Dukasi.'}); expect(row.points.length).toBeGreaterThan(8); // vija e rrugës, jo dy pika
    // I njëjti emër nuk pranohet dy herë.
    await frame.locator('#openRoutes').click(); await expect(frame.locator('#newStream')).toBeEnabled(); await frame.locator('#newStream').click();
    await frame.locator('#routeSnap').click(); await tap(frame, inner, a); await tap(frame, inner, b);
    await frame.locator('#waterMeta').click(); await frame.locator('#waterName').fill('shtegu i proves'); await frame.locator('#saveWater').click();
    await expect(frame.locator('#waterStatus')).toContainText('Ky emër është i zënë');
    page.on('dialog', d => d.accept()); await frame.locator('#cancelWater').click();
    await admin(page).locator('.adm-pub').click();
    await expect.poll(() => hub.data().routeEdits?.map(r => [r.name, r.notes]), {timeout:20000}).toEqual([['Shtegu i provës', 'Nis te Dukasi.']]);
    await frame.locator('#openRoutes').click(); await expect(frame.locator('#chooseWater option').nth(1)).toHaveText('Shtegu i provës');
    await frame.locator('#chooseWater').selectOption({label:'Shtegu i provës'}); await frame.locator('#waterMeta').click(); await expect(frame.locator('#routeNotes')).toHaveValue('Nis te Dukasi.');
    await frame.locator('#dropWater').click(); await expect(frame.locator('#pinMsg')).toContainText('U hoq nga harta');
    expect(await rows(page)).toEqual([]); expect(page.vkErrors).toEqual([]);
  });

  test('skedari GPX lexohet; ai jashtë zonës ose i prishur refuzohet me arsye', async ({page}, info) => {
    test.skip(!desktop(info), 'njësoj në çdo pajisje'); test.setTimeout(60000);
    const {frame} = await open(page), send = (name, text) => frame.locator('#routeInput').setInputFiles({name, mimeType:'application/gpx+xml', buffer:Buffer.from(text)});
    const gpx = (points, name) => `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${name}</name><trkseg>${points.map(([a, b]) => `<trkpt lat="${a}" lon="${b}"/>`).join('')}</trkseg></trk></gpx>`;
    await send('x.gpx', 'nuk është gpx'); await expect(frame.locator('#waterHint')).toContainText('Skedari nuk lexohet');
    await send('t.gpx', gpx([[41.33, 19.82], [41.34, 19.83]], 'Tirana')); await expect(frame.locator('#waterHint')).toContainText('nuk është në zonën e Vithkuqit');
    await send('v.gpx', gpx(TRAIL.points, 'Nga ora e dorës')); await expect(frame.locator('#waterName')).toHaveValue('Nga ora e dorës');
    await frame.locator('#saveWater').click(); await expect(frame.locator('#pinMsg')).toContainText('U ruajt');
    expect((await rows(page))[0].points.length).toBeGreaterThan(3); expect(page.vkErrors).toEqual([]);
  });

  test('regjistrimi duke ecur ruan hapat, pushon dhe bëhet shteg', async ({page, context}) => {
    test.setTimeout(60000); await context.grantPermissions(['geolocation']);
    const step = p => context.setGeolocation({latitude:p[0], longitude:p[1], accuracy:6}); await step(TRAIL.points[0]);
    const {frame, inner} = await open(page); await frame.locator('#routeWalk').click();
    await expect(frame.locator('#waterHint')).toContainText('Po regjistroj'); await expect(frame.locator('#newStream')).toBeDisabled();
    for (const p of TRAIL.points.slice(1, 4)) { await step(p); await expect.poll(() => inner.evaluate(() => JSON.parse(localStorage.getItem('vk_shteg_ecje') || '[]').at(-1)?.[0])).toBeCloseTo(p[0], 5); }
    await frame.locator('#routeWalk').click(); await expect(frame.locator('#waterHint')).toContainText('Në pushim');
    // Mbyllja pa ruajtur nuk e humb regjistrimin.
    await frame.locator('#closeWater').click(); await frame.locator('#openRoutes').click(); await expect(frame.locator('#waterHint')).toContainText('Ka një regjistrim të paruajtur');
    await frame.locator('#routeDone').click(); await frame.locator('#waterName').fill('Ecja e provës'); await frame.locator('#saveWater').click();
    await expect(frame.locator('#pinMsg')).toContainText('U ruajt');
    expect((await rows(page))[0].points).toHaveLength(4);
    expect(await inner.evaluate(() => localStorage.getItem('vk_shteg_ecje'))).toBeNull(); expect(page.vkErrors).toEqual([]);
  });
});
