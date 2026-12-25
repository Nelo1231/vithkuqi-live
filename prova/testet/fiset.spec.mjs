// Regjistri i fiseve: vizitori sheh "Së shpejti", administratori importon një fis pa humbur asgjë.
import {test, expect, ready} from './ndihme.mjs';
import AxeBuilder from '@axe-core/playwright';
import {fakeGitHub, identity, signIn} from './github.mjs';

const person = (id, full, extra = {}) => ({id, full, surname:'Prove', group:'Fisi Prove', lagjja:'', era:'', born:'', died:'', parent1:'', parent2:'', partner:'', book:'', page:'', notes:'', life:'unknown', public:false, files:[], ...extra});
const file = (people, name = 'fis.json') => ({name, mimeType:'application/json', buffer:Buffer.from(JSON.stringify({version:2, people}))});

test('vizitori sheh vetëm "Së shpejti"', async ({page}) => {
  await page.goto('/fiset'); await ready(page);
  await expect(page.locator('#familySoon')).toBeVisible(); await expect(page.locator('#familyPrivate')).toBeHidden();
  // Asnjë regjistër nuk krijohet te vizitori.
  expect(await page.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).not.toContain('vk-fiset-private');
});
test('importi shton fisin, nuk e dyfishon dhe ndalet te një skedar i gabuar', async ({page}) => {
  const me = identity(); await fakeGitHub(page, me); await signIn(page, me, '/');
  await expect(page.locator('#vkAdminBar')).toBeVisible(); await page.waitForTimeout(700); // hyrja mbyll dritaren e vet me një hap mbrapa te historia
  await page.goto('/fiset'); await ready(page);
  await expect(page.locator('#familyPrivate')).toBeVisible({timeout:15000}); await expect(page.locator('#merge')).toBeEnabled();
  page.on('dialog', d => d.accept());
  const pick = async payload => { const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#merge').click()]); await chooser.setFiles(payload); };
  const notice = page.locator('#notice'), cards = page.locator('#tree .person');
  await pick(file([person('a1', 'Gjyshi Prove', {born:'1800'}), person('a2', 'Biri Prove', {born:'1830', parent1:'a1'})]));
  await expect(notice).toContainText('U shtuan 2 persona'); await expect(cards).toHaveCount(2);
  await pick(file([person('a1', 'Gjyshi Prove', {born:'1800'}), person('a2', 'Biri Prove', {born:'1830', parent1:'a1'})]));
  await expect(notice).toContainText('Nuk u dublikua asnjë person'); await expect(cards).toHaveCount(2);
  // I njëjti ID te një fis tjetër, prind që mungon, HTML në emër.
  await pick(file([person('a1', 'Tjetër', {group:'Fis tjetër'})])); await expect(notice).toContainText('Importi u ndal pa ndryshime');
  await pick(file([person('b1', 'Pa prind', {parent1:'nuk-ekziston'})])); await expect(notice).not.toContainText('U shtuan 1');
  await pick({name:'gabim.json', mimeType:'application/json', buffer:Buffer.from('{"version":9}')}); await expect(notice).toContainText('Zgjidh kopjen private');
  await pick({name:'prishur.json', mimeType:'application/json', buffer:Buffer.from('jo json')}); await expect(notice).toContainText('Skedari nuk lexohet');
  await pick(file([person('c1', '<img src=x onerror="window.__prove=1">', {group:'Fisi C'})])); await expect(notice).toContainText('U shtuan 1 persona');
  await page.locator('#clear').click(); await expect(cards).toHaveCount(3);
  expect(await page.evaluate(() => [window.__prove, document.querySelectorAll('#tree img[src="x"]').length])).toEqual([undefined, 0]);
  // Regjistri mbetet pas rifreskimit dhe nuk del nga pajisja.
  await page.reload(); await ready(page); await expect(cards).toHaveCount(3, {timeout:15000});
  expect(page.vkErrors).toEqual([]);
});

// Udhëtimi i brezave: vija në qendër, degët anash, dhe asnjë vit i shpikur.
const family = [person('g1', 'Gjon Prove', {born:'1780', died:'1850', life:'deceased', partner:'g2', gender:'m'}), person('g2', 'Lena Largu', {group:'Fisi Largu', born:'1786', partner:'g1', gender:'f'}),
  person('b1', 'Elena Prove', {born:'1806', parent1:'g1', parent2:'g2'}), person('b2', 'Mihal Prove', {born:'1810', parent1:'g1', parent2:'g2'}), person('b3', 'Kola Prove', {born:'1815', parent1:'g1', parent2:'g2', gender:'m'}),
  person('c0', 'Fili Prove', {born:'1830', parent1:'b1', gender:'m'}), person('c1', 'Ana Prove', {born:'1840', parent1:'b2', gender:'f'}), person('c2', 'Zoica Prove', {born:'1843', parent1:'b2', gender:'f'}), person('c3', 'Naum Prove', {born:'1844', parent1:'b3', gender:'m'}),
  person('d1', 'Petro Prove', {parent1:'c1', gender:'m'})];
async function journey(page, people) {
  const me = identity(); await fakeGitHub(page, me); await signIn(page, me, '/');
  await expect(page.locator('#vkAdminBar')).toBeVisible(); await page.waitForTimeout(700);
  await page.goto('/fiset'); await ready(page); await expect(page.locator('#merge')).toBeEnabled({timeout:15000});
  if (people) {
    page.on('dialog', d => d.accept());
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#merge').click()]); await chooser.setFiles(file(people));
    await expect(page.locator('#notice')).toContainText('U shtuan');
  }
  await page.locator('#journey').click(); await expect(page.locator('#story')).toBeVisible();
}
// Sa e ndritshme është pika e gjallë në mes të vijës së sotme.
const heart = page => page.locator('#lineage').evaluate(c => { const k = c.width / c.clientWidth, d = c.getContext('2d').getImageData(Math.round(c.width / 2), Math.round(Math.round(c.clientHeight * .44) * k), 1, 1).data; return Math.min(d[0], d[1], d[2]); });
test('vija në qendër ndjek djalin e parëlindur, pastaj vajzën, dhe nuk shpik vite', async ({page}) => {
  await journey(page, family);
  const year = page.locator('#storyYear'), clan = page.locator('#storyClan'), name = page.locator('#storyName'), next = page.locator('#nextGen'), close = page.locator('#storyClose');
  // Pa gjini te Mihali, i vetmi djalë i njohur është Kola.
  await expect(year).toHaveText('Fisi Prove'); await expect(clan).toHaveText('Nga Gjon Prove te Naum Prove');
  await close.click(); await expect(page.locator('#sexCount')).toHaveText('2 persona'); await page.locator('#sexes summary').click();
  await page.locator('#sexList fieldset[data-id=b1]').getByText('Femër').click(); await page.locator('#sexList fieldset[data-id=b2]').getByText('Mashkull').click();
  const panel = await new AxeBuilder({page}).include('#sexes').analyze(); expect(panel.violations.map(v => v.id)).toEqual([]);
  await page.locator('#sexSave').click(); await expect(page.locator('#notice')).toContainText('U ruajt gjinia për 2 persona'); await expect(page.locator('#sexes')).toBeHidden();
  // Tani: Mihali para Elenës më të madhe, dhe vajza e tij e parë Ana, sepse s'ka djem.
  await page.locator('#journey').click(); await expect(clan).toHaveText('Nga Gjon Prove te Petro Prove'); await expect(page.locator('#storyLine')).toBeHidden();
  await expect(year).toHaveText(/^178\d$/, {timeout:8000}); // luan vetë
  await page.locator('#playStory').click(); await expect(name).toHaveText('Gjon Prove'); await expect(clan).toHaveText('Fisi Prove · Brezi 1'); expect(await heart(page)).toBeGreaterThan(235);
  await next.click(); await expect(name).toHaveText('Mihal Prove'); await expect(year).toHaveText(/^181\d$/); expect(await heart(page)).toBeGreaterThan(235);
  await next.click(); await expect(name).toHaveText('Ana Prove'); await expect(year).toHaveText(/^184\d$/); expect(await heart(page)).toBeGreaterThan(235);
  await next.click(); await expect(name).toHaveText('Petro Prove'); await expect(year).toHaveText('Brezi 4'); await expect(clan).toHaveText('Fisi Prove'); await expect(next).toBeDisabled(); expect(await heart(page)).toBeGreaterThan(235);
  await page.locator('#seek').evaluate(e => { e.value = e.max; e.dispatchEvent(new Event('input')); });
  await expect(year).toHaveText('Nga Gjon Prove te Petro Prove'); await expect(clan).toHaveText('4 breza · 10 persona'); await expect(page.locator('#playStory')).toContainText('Riluaj');
  expect(await page.evaluate(() => document.querySelector('#story').scrollWidth - document.querySelector('#story').clientWidth)).toBeLessThanOrEqual(0);
  const {violations} = await new AxeBuilder({page}).include('#story').analyze(); expect(violations.map(v => v.id)).toEqual([]);
  await close.click(); await expect(page.locator('#story')).toBeHidden(); await expect(year).toHaveText('');
  // Gjinia mbetet pas rifreskimit.
  await page.reload(); await ready(page); await expect(page.locator('#journey')).toBeEnabled({timeout:15000}); await expect(page.locator('#sexes')).toBeHidden();
  expect(page.vkErrors).toEqual([]);
});
test('pa persona tregon një shembull pa vite; me lëvizje të kufizuar nuk nis vetë', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'}); await journey(page);
  const year = page.locator('#storyYear'); await expect(year).toHaveText('Brezi 1'); await expect(page.locator('#storyClan')).toHaveText('Shembull');
  const at = await page.locator('#seek').inputValue(); await page.waitForTimeout(500); expect(await page.locator('#seek').inputValue()).toBe(at);
  for (const n of [2, 3, 4, 5, 6]) { await page.locator('#nextGen').click(); await expect(year).toHaveText('Brezi ' + n); }
  expect(await page.evaluate(async () => { const db = await new Promise(ok => { const q = indexedDB.open('vk-fiset-private'); q.onsuccess = () => ok(q.result); }); return new Promise(ok => { const q = db.transaction('records').objectStore('records').count('people'); q.onsuccess = () => ok(q.result); }); })).toBe(0);
  expect(page.vkErrors).toEqual([]);
});
