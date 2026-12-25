// Regjistri i fiseve: vizitori sheh "Së shpejti", administratori importon një fis pa humbur asgjë.
import {test, expect, ready} from './ndihme.mjs';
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
