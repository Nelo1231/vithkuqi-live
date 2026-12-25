// Paneli i administratorit: ngarkimi sipas nevojës, hyrja, redaktimi dhe publikimi me GitHub të rremë (github.mjs).
import {readFileSync} from 'node:fs';
import {test, expect, ready} from './ndihme.mjs';
import {admin, fakeGitHub, fill, identity, openLogin, signIn, tab} from './github.mjs';

const PANEL = /\/assets\/vendor\/video\.js|\/assets\/(?:js|css)\/(?:admin|sot-admin|admin-vault|ndarja|depo-admin|zgjedhja|kujdes-admin|emertimet-admin|agjent-admin)\.(?:js|css)/;
const requests = page => { const list = []; page.on('request', r => list.push(new URL(r.url()).pathname)); return list; };
const toast = (page, text) => expect(page.locator('#toasts')).toContainText(text, {timeout:15000});

// Një PDF e vogël e vërtetë, me tekst, e ndërtuar këtu.
function paper(text, pages = 1) {
  const parts = [], add = body => { parts.push(body); return parts.length; }, ids = Array.from({length:pages}, (_, i) => 4 + i * 2);
  add('<</Type/Catalog/Pages 2 0 R>>'); add(`<</Type/Pages/Count ${pages}/Kids[${ids.map(n => n + ' 0 R').join(' ')}]>>`); add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>');
  for (const n of ids) { const draw = `BT /F1 24 Tf 40 300 Td (${text}) Tj ET`; add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 420 595]/Resources<</Font<</F1 3 0 R>>>>/Contents ${n + 1} 0 R>>`); add(`<</Length ${draw.length}>>stream\n${draw}\nendstream`); }
  let out = '%PDF-1.4\n'; const at = parts.map((body, i) => { const here = out.length; out += `${i + 1} 0 obj${body}endobj\n`; return here; }), start = out.length;
  out += `xref\n0 ${parts.length + 1}\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${parts.length + 1}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`;
  return {name:'prove.pdf', mimeType:'application/pdf', buffer:Buffer.from(out, 'latin1')};
}

test.describe('Vizitori', () => {
  test('nuk shkarkon asnjë skedar të panelit', async ({page}) => {
    const files = requests(page);
    for (const path of ['/', '/figurat', '/arkivi']) { await page.goto(path); await ready(page); await page.waitForTimeout(900); }
    expect(files.filter(f => PANEL.test(f))).toEqual([]);
    expect(await page.evaluate(() => [typeof VKAdminVault, typeof VKDepot, typeof VKCare, typeof VKSplit])).toEqual(Array(4).fill('undefined'));
    // Kontrolli i sesionit nuk lë bazë bosh në pajisjen e vizitorit.
    expect(await page.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).not.toContain('vk-admin-vault-v1');
  });

  const enter = {
    'adresa #admin': async page => { await page.goto('/#admin'); await ready(page); },
    '#admin në një faqe tjetër': async page => { await page.goto('/figurat'); await ready(page); await page.evaluate(() => { location.hash = '#admin'; }); },
    'shenja © në fund': async page => { await page.goto('/figurat'); await ready(page); await page.locator('#secretMark').click(); },
    'butoni te menyja': async page => { await page.goto('/'); await ready(page); await page.locator('#burger').click(); await page.locator('#adminEntry').click(); },
    'Ctrl+Shift+A': async page => { await page.goto('/'); await ready(page); await page.keyboard.press('Control+Shift+A'); }
  };
  for (const [name, go] of Object.entries(enter)) test('hyrja hapet nga ' + name, async ({page}) => {
    const files = requests(page); await go(page);
    await expect(page.locator('#admLogin')).toBeVisible({timeout:15000});
    await expect(page.locator('#admLogin [name="first"]')).toBeFocused();
    expect(files.filter(f => PANEL.test(f)).length).toBe(11);
    expect(new URL(page.url()).hash).toBe('');
    await expect(page.locator('body')).not.toHaveClass(/is-admin/);
    await page.locator('#admLogin [data-x]').click();
    await expect(admin(page)).toBeHidden(); await expect(page.locator('body')).not.toHaveClass(/lock/);
    expect(page.vkErrors).toEqual([]);
  });

  test('paneli që nuk ngarkohet jep mesazh dhe provohet sërish', async ({page}) => {
    let cut = true; await page.route(/\/assets\/js\/admin\.js/, r => cut ? r.abort() : r.continue());
    await page.goto('/'); await ready(page); await page.keyboard.press('Control+Shift+A');
    await toast(page, 'Paneli nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.');
    cut = false; await page.keyboard.press('Control+Shift+A');
    await expect(page.locator('#admLogin')).toBeVisible({timeout:15000});
  });

  test('nuk sheh asnjë mjet redaktimi, as pas hapjes së hyrjes', async ({page}) => {
    const tools = () => page.evaluate(() => [...document.querySelectorAll('.admin-x,#vkAdminBar,.vk-admin-tools,[data-aedit],[data-adel],#cinemaEditBtn,#forumPin,.adm-side,.sample-pill,.sched-pill')]
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map(el => el.id || el.className));
    for (const path of ['/', '/figurat', '/arkivi', '/artikuj', '/dokumente', '/figurat/naum-veqilharxhi']) { await page.goto(path); await ready(page); await page.waitForTimeout(500); expect(await tools(), path).toEqual([]); }
    await openLogin(page, '/figurat'); await page.locator('#admLogin [data-x]').click(); expect(await tools()).toEqual([]);
  });

  test('zërat privatë, të fshehur ose të skeduluar nuk dalin në faqe', async ({page}) => {
    test.setTimeout(90000);
    const mark = 'PROVEFSHEHUR', me = identity(), later = new Date(Date.now() + 864e5).toISOString();
    await fakeGitHub(page, me, {edit(data) {
      const flags = {private:{private:true}, draft:{draft:true}, fshehur:{visibility:'Fshehur'}, skeduluar:{publishAt:later}};
      for (const kind of ['figures', 'articles', 'books', 'materials', 'news', 'churches', 'promos', 'investments', 'words', 'diaspora', 'daily', 'music'])
        for (const [name, flag] of Object.entries(flags)) (data[kind] ||= []).push({id:`prove-${kind}-${name}`, title:`${mark} ${name}`, name:`${mark} ${name}`, short:mark, bio:mark, body:mark, description:mark, date:'2026-01-01', city:'Korçë', country:'Shqipëri', lat:40.6, lon:20.8, category:'Tjetër', kind:'Poster', ...flag});
      return data;
    }});
    for (const path of ['/', '/figurat', '/artikuj', '/dokumente', '/arkivi', '/kishat-3d', '/fjalori', '/diaspora', '/investime', '/promovim']) {
      await page.goto(path); await ready(page); await page.waitForTimeout(400);
      expect(await page.evaluate(m => document.body.innerHTML.includes(m), mark), path).toBe(false);
    }
    await page.keyboard.press('Control+k'); await page.locator('#searchInput').fill(mark);
    await expect(page.locator('.kerko__gjendja')).toContainText('Asnjë rezultat'); await expect(page.locator('.kerko__lista')).toBeHidden();
  });

  test('data.js i publikuar nuk ka fjalëkalime, tokena apo zëra privatë', async ({page}) => {
    await page.goto('/'); await ready(page);
    const found = await page.evaluate(() => {
      const out = [], secret = /^(?:adminHash|recoveryHash|password|token|accessToken|apiKey|privateKey)$/i;
      (function walk(value, path) {
        if (!value || typeof value !== 'object') return;
        if (value.private || value.draft || ['Fshehur', 'Së shpejti'].includes(value.visibility) || value.publishAt && Date.parse(value.publishAt) > Date.now()) out.push(path + ' (i fshehur)');
        for (const [key, row] of Object.entries(value)) { if (secret.test(key)) out.push(path + '.' + key); walk(row, path + '.' + key); }
      })(VK_DATA, 'data'); return out;
    });
    expect(found).toEqual([]);
    expect(await page.evaluate(() => Object.keys({...localStorage, ...sessionStorage}).filter(k => /admin|token|gh/i.test(k)))).toEqual([]);
  });
});

test.describe('Hyrja', () => {
  const refused = async (page, text) => {
    await expect(page.locator('#admLogin [role="alert"]')).toHaveText(text, {timeout:15000});
    await expect(page.locator('body')).not.toHaveClass(/is-admin/); await expect(page.locator('#vkAdminBar')).toHaveCount(0);
    expect(await page.evaluate(() => VKAdminVault.resumeSession())).toBeNull();
    await expect(page.locator('#admLogin button.btn')).toBeEnabled();
  };
  test('emri i gabuar, kodet e ndryshme dhe tokeni i pavlefshëm refuzohen shqip', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await openLogin(page);
    await fill(page, {...me, first:'Dikush'}); await refused(page, 'Emri, mbiemri ose kodi nuk përputhen.');
    await fill(page, {...me, repeatPin:me.pin === '000000' ? '111111' : '000000'}); await refused(page, 'Kodet nuk përputhen.');
    expect(hub.log).toEqual([]);
    await fill(page, {...me, token:'gabim'}); await refused(page, 'Tokeni GitHub është i pavlefshëm ose ka skaduar. Zgjidh «Përdor token tjetër».');
    expect(hub.writes()).toEqual([]);
  });
  test('tokeni pa leje shkrimi nuk hyn', async ({page}) => {
    const me = identity(); await fakeGitHub(page, me, {push:false}); await openLogin(page); await fill(page, me);
    await refused(page, 'Tokeni nuk ka lejen Contents: Read and write te vithkuqi-live.');
  });
  test('pas pesë përpjekjesh hyrja pret, edhe pas rifreskimit', async ({page}) => {
    const me = identity(); await fakeGitHub(page, me); await openLogin(page);
    for (let n = 0; n < 5; n++) { await fill(page, {...me, last:'Tjetër'}); await expect(page.locator('#admLogin button.btn')).toBeEnabled(); }
    await openLogin(page); await page.reload(); await openLogin(page); await fill(page, me);
    await toast(page, 'Prit një minutë para se të provosh përsëri.');
    await expect(page.locator('body')).not.toHaveClass(/is-admin/);
  });
  test('fushat bosh ndalen nga formulari', async ({page}) => {
    await openLogin(page); await page.locator('#admLogin button.btn').click();
    expect(await page.locator('#admLogin').evaluate(f => [f.checkValidity(), f.querySelectorAll(':invalid').length, document.activeElement.name])).toEqual([false, 5, 'first']);
  });
  test('sesioni mbetet pas rifreskimit, hapet në çdo faqe dhe mbyllet me Dil', async ({page, context}) => {
    const me = identity(); await fakeGitHub(page, me); await signIn(page, me);
    await expect(page.locator('#vkAdminBar')).toBeVisible();
    await page.reload(); await ready(page); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
    await page.goto('/figurat'); await ready(page); await expect(page.locator('#vkAdminBar')).toBeVisible({timeout:15000});
    // Tokeni nuk duhet të jetë i lexueshëm në asnjë ruajtje të shfletuesit.
    const dump = await page.evaluate(async () => {
      const text = [JSON.stringify({...localStorage}), JSON.stringify({...sessionStorage}), document.cookie];
      for (const {name} of await indexedDB.databases()) await new Promise(done => { const open = indexedDB.open(name); open.onsuccess = () => { const db = open.result, names = [...db.objectStoreNames]; if (!names.length) return done(); let left = names.length;
        for (const store of names) { const all = db.transaction(store).objectStore(store).getAll(); all.onsuccess = () => { text.push(JSON.stringify(all.result, (k, v) => v instanceof ArrayBuffer ? new TextDecoder('latin1').decode(v) : ArrayBuffer.isView(v) ? [...v] : v)); if (!--left) { db.close(); done(); } }; } }; open.onerror = done; });
      return text.join('\n');
    });
    expect(dump.includes(me.token)).toBe(false); expect(dump.includes(me.pin)).toBe(false);
    await page.locator('#vkAdminBar [data-act="logout"]').click();
    await expect(page.locator('body')).not.toHaveClass(/is-admin/); await ready(page);
    await expect(page.locator('#vkAdminBar')).toHaveCount(0); await page.waitForTimeout(900);
    await expect(page.locator('body')).not.toHaveClass(/is-admin/);
    // Herën tjetër mjafton kodi; kodi i gabuar refuzohet.
    await openLogin(page); const form = page.locator('#admLogin'); await expect(form.locator('[name="t"]')).toHaveCount(0);
    const code = async pin => { await form.locator('[name="first"]').fill(me.first); await form.locator('[name="last"]').fill(me.last); await form.locator('[name="pin"]').fill(pin); await form.locator('button.btn').click(); };
    await code(me.pin === '000000' ? '111111' : '000000'); await refused(page, 'Emri, mbiemri ose kodi nuk përputhen.');
    await code(me.pin); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
    expect(context.pages()).toHaveLength(1); expect(page.vkErrors.filter(e => !/^401 /.test(e))).toEqual([]);
  });
  test('dalja në një skedë mbyll sesionin edhe te tjetra', async ({page, context}) => {
    const me = identity(); await fakeGitHub(page, me); await signIn(page, me);
    const other = await context.newPage(); await other.route(url => url.host !== new URL(page.url()).host && /^https?:$/.test(url.protocol), r => r.abort());
    await fakeGitHub(other, me); await other.goto('/figurat'); await ready(other); await expect(other.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
    await page.locator('#vkAdminBar [data-act="logout"]').click(); await ready(page);
    await expect(other.locator('body')).not.toHaveClass(/is-admin/, {timeout:15000});
  });
});

test.describe('Redaktimi', () => {
  const form = page => page.locator('#admForm');
  const figure = async (page, id = 'fg-naum') => { await tab(page, 'figures'); await admin(page).locator(`[data-edit="${id}"]`).click(); await expect(form(page)).toBeVisible(); };

  test('teksti i një figure ndryshon te pamja, te faqja dhe te GitHub', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me), before = hub.data(), text = 'Tekst prove ' + me.pin + ' me ë dhe ç.';
    await signIn(page, me, '/figurat'); await figure(page);
    await form(page).locator('[name="bio"]').fill(text);
    if (await page.locator('.adm-tabs').isVisible()) await page.locator('.adm-tabs [data-v="pv"]').click();
    await expect(page.locator('#admPv [data-bind="bio"]')).toHaveText(text);
    if (await page.locator('.adm-tabs').isVisible()) await page.locator('.adm-tabs [data-v="form"]').click();
    await form(page).locator('.adm-actions .btn--primary').click(); await toast(page, 'U ruajt ✓');
    await toast(page, 'U publikua!');
    expect(hub.live.published).toBe(1);
    const now = hub.data(), of = data => data.figures.find(f => f.id === 'fg-naum');
    expect(of(now).bio).toBe(text); expect(now._published).toBeGreaterThan(before._published);
    // Vetëm figura dhe koha ndryshuan; id-të dhe zërat e tjerë mbeten.
    for (const kind of ['news', 'books', 'articles', 'materials', 'figures']) expect(now[kind].map(x => x.id), kind).toEqual(before[kind].map(x => x.id));
    const tree = [...hub.live.trees.values()][0].map(row => row.path);
    expect(tree).toContain('assets/js/data.js'); expect(tree.every(path => /^(?:assets\/js\/data\.js|assets\/uploads\/|data\/|kishat\/)/.test(path)), tree.join()).toBe(true);
    expect([...hub.live.commits.values()][0]).toMatchObject({parents:[expect.stringMatching(/^[a-f0-9]{40}$/)]});
    expect(hub.live.text('assets/js/data.js')).not.toMatch(/adminHash|recoveryHash/); expect(hub.live.text('assets/js/data.js')).not.toContain(me.token);
    await admin(page).locator('.adm-side [data-act="site"]').click();
    await page.evaluate(() => VK.readItem('figures', 'fg-naum')); await expect(page.locator('#modalBody')).toContainText(text);
    expect(page.vkErrors).toEqual([]);
  });

  test('fushat e detyrueshme bosh nuk ruhen dhe tregohen', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); const count = await page.evaluate(() => VK.DB.figures.length);
    await figure(page); await form(page).locator('[name="name"]').fill(''); await form(page).locator('.adm-actions .btn--primary').click();
    expect(await form(page).locator('[name="name"]').evaluate(el => [el.validity.valueMissing, !!el.validationMessage, el === document.activeElement])).toEqual([true, true, true]);
    expect(await page.evaluate(() => VK.DB.figures.find(f => f.id === 'fg-naum').name)).not.toBe('');
    await tab(page, 'figures'); await admin(page).locator('[data-new]').click(); await form(page).locator('.adm-actions .btn--primary').click();
    await expect(form(page)).toBeVisible(); expect(await page.evaluate(() => VK.DB.figures.length)).toBe(count);
    await tab(page, 'music'); await admin(page).locator('[data-new]').click(); await form(page).locator('[name="title"]').fill('Prove'); await form(page).locator('.adm-actions .btn--primary').click();
    await toast(page, 'Ngarko audio ose video.'); expect(hub.writes()).toEqual([]);
  });

  test('poster i ri nga një PDF: faqet, teksti, publikimi dhe origjinali në arkivin privat', async ({page}) => {
    test.setTimeout(60000);
    const me = identity(), hub = await fakeGitHub(page, me), file = paper('Teksti i posterit te proves', 2);
    await signIn(page, me, '/dokumente', true); await tab(page, 'materials'); await admin(page).locator('[data-mat-new="Poster"]').click();
    const field = form(page).locator('[data-pdffield]');
    await field.locator('input[type=file]').setInputFiles({name:'gabim.pdf', mimeType:'application/pdf', buffer:Buffer.from('jo pdf')});
    await toast(page, 'Zgjidh një PDF të vlefshëm deri në 95 MB.');
    await field.locator('input[type=file]').setInputFiles(file); await expect(field).toContainText('2 faqe', {timeout:20000});
    await form(page).locator('[name="title"]').fill('Poster prove'); await form(page).locator('[name="topic"]').fill('prove-poster');
    await expect(page.locator('#admPv figure img')).toHaveCount(2);
    await form(page).evaluate(f => f.requestSubmit()); await expect(form(page)).toHaveCount(0);
    await admin(page).locator('[data-mat-pub]').click(); await toast(page, 'U publikua!');
    const row = hub.data().materials.find(m => m.title === 'Poster prove');
    expect(row.materialData.faqet).toHaveLength(2); expect(row.materialData.rawText[0].p.join(' ')).toContain('Teksti i posterit te proves');
    // Faqet publikohen si skedarë; PDF-ja origjinale shkon vetëm te depoja private.
    expect(JSON.stringify(row)).not.toMatch(/data:(?:image|application)|idb:/);
    for (const {s, l} of row.materialData.faqet) for (const path of [s, l]) expect(hub.live.files.has(path), path).toBe(true);

    expect([...hub.live.files.keys()].filter(path => hub.live.text(path)?.startsWith('%PDF-'))).toEqual([]);
    expect([...hub.vault.files.keys()].filter(path => path.startsWith('skedare/') && hub.vault.text(path).startsWith('%PDF-')), 'origjinali në depon private').toHaveLength(1);
    await page.evaluate(id => VK.readItem('materials', id), row.id);
    await expect(page.locator('#modal.open h2').first()).toHaveText('Poster prove');
    expect(page.vkErrors).toEqual([]);
  });

  test('HTML-ja e shkruar në fusha del si tekst dhe nuk ekzekutohet', async ({page}) => {
    test.setTimeout(90000);
    const me = identity(), hub = await fakeGitHub(page, me); hub.fail = (method, path, repo) => method !== 'GET' && repo === 'vithkuqi-live' && 500;
    const evil = '<img src="x" onerror="window.__prove=1"><script>window.__prove=1</script><svg onload="window.__prove=1">"\'>';
    const clean = async where => expect(await page.evaluate(() => [window.__prove, document.querySelectorAll('[onerror],[onload],#admPv script,#modalBody script,#kreu script').length]), where).toEqual([undefined, 0]);
    // Edhe pa CSP rezultati duhet të jetë i pastër, ndaj numërohen vetë etiketat, jo vetëm ekzekutimi.
    await signIn(page, me);
    const kinds = ['figures', 'articles', 'news', 'books', 'materials', 'churches', 'promos', 'investments', 'words', 'diaspora', 'daily', 'forum', 'museumRooms', 'media'], saved = [];
    for (const kind of kinds) {
      await tab(page, kind); await admin(page).locator(kind === 'materials' ? '[data-mat-new="Poster"]' : '[data-new]').click();
      if (kind === 'materials') { await form(page).locator('[data-pdffield] input[type=file]').setInputFiles(paper('prove')); await expect(form(page).locator('[data-pdffield]')).toContainText('✓ prove.pdf · 1 faqe', {timeout:20000}); }
      await form(page).evaluate((f, evil) => {
        for (const el of f.elements) if (el.name && !el.readOnly && (el.tagName === 'TEXTAREA' || el.type === 'text') && !/^(?:image|video|audio|cover|portrait|src|thumb|pdf|imageBack|video|contact)$/.test(el.name)) el.value = evil;
          else if (el.required && el.type === 'number') el.value = 40; else if (el.required && el.tagName === 'SELECT') el.selectedIndex = el.options.length - 1;
        f.dispatchEvent(new Event('input', {bubbles:true}));
      }, evil);
      await page.waitForTimeout(220); await clean(kind + ' · pamja');
      await form(page).evaluate(f => f.requestSubmit());
      await expect(form(page), kind).toHaveCount(0); await clean(kind + ' · lista');
      saved.push(await page.evaluate(k => VK.DB[k].at(-1).id, kind));
    }
    await admin(page).locator('.adm-side [data-act="site"]').click(); await clean('kreu');
    for (const [i, kind] of kinds.entries()) {
      if (!['figures', 'articles', 'news', 'books', 'materials', 'daily', 'media'].includes(kind)) continue;
      await page.evaluate(([k, id]) => VK.readItem(k, id), [kind, saved[i]]); await page.waitForTimeout(120); await clean(kind + ' · dritarja');
      await page.evaluate(() => { VK.closeModal(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
    }
    await page.evaluate(() => { const s = VK.DB.settings; s.footer = s.siteName = '<img src=x onerror="window.__prove=1">'; s.instagram = 'javascript:window.__prove=1'; s.email = '"><img src=x onerror="window.__prove=1">'; s.phone = s.email; VK.renderAll(); });
    await clean('cilësimet');
    await page.keyboard.press('Control+k'); await page.locator('#searchInput').fill('window.__prove'); await expect(page.locator('#searchResults .sres').first()).toBeVisible(); await clean('kërkimi');
  });

  test('publikimi i dështuar ruan draftin dhe e publikon më vonë', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me), text = 'Draft prove ' + me.pin, start = hub.data();
    await signIn(page, me); hub.fail = (method, path) => method === 'PATCH' && 422;
    await figure(page); await form(page).locator('[name="short"]').fill(text); await form(page).locator('.adm-actions .btn--primary').click();
    await toast(page, 'Publikimi dështoi'); expect(hub.live.published).toBe(0); expect(hub.data()._published).toBe(start._published);
    expect(await page.evaluate(() => VK.DB.figures.find(f => f.id === 'fg-naum').short)).toBe(text);
    await expect(admin(page).locator('.adm-pub')).toBeEnabled(); await expect(admin(page).locator('.adm-pub')).toHaveText('Ruaj & Publiko');
    await page.reload(); await ready(page); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
    await toast(page, 'Drafti i paruajtur live u rikthye'); expect(await page.evaluate(() => VK.DB.figures.find(f => f.id === 'fg-naum').short)).toBe(text);
    hub.fail = null; await page.locator('#vkAdminBar [data-act="pub"]').click();
    await expect.poll(() => hub.live.published, {timeout:15000}).toBeGreaterThan(0);
    expect(hub.data().figures.find(f => f.id === 'fg-naum').short).toBe(text); expect(hub.data()._published).toBeGreaterThan(start._published);
  });

  test('ndryshimi i dikujt tjetër e ndal publikimin', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me);
    hub.live.put('assets/js/data.js', hub.live.text('assets/js/data.js') + '// dikush tjetër\n');
    await figure(page); await form(page).locator('[name="short"]').fill('Prove'); await form(page).locator('.adm-actions .btn--primary').click();
    await toast(page, 'Dikush tjetër publikoi ndërkohë'); expect(hub.writes()).toEqual([]);
  });

  test('zëri i fshehur nuk del kurrë te depoja publike', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me), secret = 'Vetëm për arkivin ' + me.pin; await signIn(page, me);
    await tab(page, 'figures'); await admin(page).locator('[data-new]').click(); await form(page).locator('[name="name"]').fill(secret);
    await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await form(page).locator('.adm-actions .btn--primary').click();
    // Ruhet vetëm te vithkuqi-privat. Rasti pa atë leje provohet te arkivi.spec.mjs.
    await toast(page, 'U publikua!'); const data = hub.data(), archive = JSON.parse(hub.vault.text('arkivi/' + data._vault + '.json'));
    expect(archive.secret.rows.figures.map(f => f.name)).toEqual([secret]);
    const open = JSON.stringify(hub.log.filter(x => /vithkuqi-live/.test(x.path)).map(x => x.body)) + [...hub.live.files.keys()].map(path => hub.live.text(path)).join('');
    expect(open.includes(secret)).toBe(false);
  });

  test('me arkivin privat, zëri i fshehur ruhet atje dhe hiqet nga faqja publike', async ({page}) => {
    test.setTimeout(60000);
    // Cilësimet e vërteta të faqes: seksionet e fshehura duhet të kalojnë në arkiv.
    const me = identity(), hub = await fakeGitHub(page, me), closed = Object.entries(hub.data().settings).filter(([k, v]) => k.startsWith('section_') && v === 'Fshehur').map(([k]) => k.slice(8)); await signIn(page, me);
    await figure(page, 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Fshehur'); await form(page).locator('.adm-actions .btn--primary').click();
    await toast(page, 'U publikua!'); const data = hub.data();
    expect(hub.vault.published).toBe(1); expect(data.figures.some(f => f.id === 'fg-petro')).toBe(false); expect(data._withheld.figures).toEqual(['fg-petro']);
    const archive = JSON.parse(hub.vault.text('arkivi/' + data._vault + '.json')); expect(archive.secret.rows.figures.map(f => f.id)).toEqual(['fg-petro']);
    for (const kind of closed) if (Array.isArray(data[kind])) expect(data[kind], kind).toEqual([]);
    // Pas rifreskimit administratori e sheh përsëri dhe e kthen te faqja.
    await page.reload(); await ready(page); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
    await figure(page, 'fg-petro'); await form(page).locator('[name="visibility"]').selectOption('Publikuar'); await form(page).locator('.adm-actions .btn--primary').click();
    await expect.poll(() => hub.live.published, {timeout:15000}).toBe(2); expect(hub.data().figures.some(f => f.id === 'fg-petro')).toBe(true);
  });

  test('kopjet e vogla të fotos fshihen dhe kthehen bashkë me zërin', async ({page}) => {
    test.setTimeout(60000);
    const me = identity(), hub = await fakeGitHub(page, me), src = 'assets/uploads/1woamc24ljz.jpg', other = 'assets/foto/49krrjw2f-7a09-360.webp';
    const [, , name, widths] = JSON.parse(/VKFotoTabela=(\{.*\});/.exec(readFileSync(new URL('../../data/fotot.js', import.meta.url), 'utf8'))[1])[src], all = [src, ...widths.map(w => `assets/foto/${name}-${w}.webp`)];
    expect(all.length).toBeGreaterThan(2); for (const path of [...all, other]) hub.live.put(path, 'foto ' + path);
    await signIn(page, me);
    const show = async (value, times) => { await figure(page, 'fg-vaske-kolaci'); await form(page).locator('[name="visibility"]').selectOption(value); await form(page).locator('.adm-actions .btn--primary').click(); await expect.poll(() => hub.live.published, {timeout:15000}).toBe(times); };
    await show('Fshehur', 1);
    expect(all.filter(path => hub.live.files.has(path)), 'asnjë kopje publike').toEqual([]); expect(hub.live.files.has(other), 'fotot e të tjerëve mbeten').toBe(true);
    const kept = [...hub.vault.files.keys()].filter(path => path.startsWith('skedare/')).map(path => hub.vault.text(path)); for (const path of all) expect(kept).toContain('foto ' + path);
    await page.reload(); await ready(page); await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
    await show('Publikuar', 2); for (const path of all) expect(hub.live.text(path), path).toBe('foto ' + path);
  });

  test('pa sesion asnjë shkrim nuk niset', async ({page}) => {
    const me = identity(), hub = await fakeGitHub(page, me); await signIn(page, me); await tab(page, 'figures');
    await page.evaluate(() => new Promise(done => { const open = indexedDB.open('vk-admin-vault-v1'); open.onsuccess = () => { const db = open.result, tx = db.transaction('keys', 'readwrite'); tx.objectStore('keys').delete('active-session'); tx.oncomplete = () => { db.close(); done(); }; }; }));
    await admin(page).locator('.adm-side [data-act="pub"]').click(); await toast(page, 'Publikimi dështoi');
    expect(hub.writes()).toEqual([]);
  });
});
