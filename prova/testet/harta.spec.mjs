import {test, expect} from './ndihme.mjs';
const map = async page => { await page.waitForFunction(() => window.L && document.querySelector('#map .leaflet-image-layer'), null, {timeout:15000}); };

test('harta hapet pa relievin 3D dhe pa gabime', async ({page}) => {
  const files = []; page.on('request', r => files.push(new URL(r.url()).pathname));
  await page.goto('/harta'); await map(page); await page.waitForTimeout(600);
  expect(files.filter(f => /dem-1|pyjet|three/.test(f))).toEqual([]);
  expect(page.vkErrors).toEqual([]);
});

test('pamja 3D ngarkohet kur hapet dhe kthehet te harta', async ({page}) => {
  await page.goto('/harta'); await map(page);
  await page.locator('[data-layer="3d"]').first().evaluate(b => b.click());
  await expect(page.locator('#mountains')).toBeVisible({timeout:15000});
  await expect(page.locator('#pins3D .place-pin').first()).toBeAttached();
  await expect(page.locator('#notice')).toBeHidden();
  await page.locator('[data-layer="terrain"]').first().evaluate(b => b.click());
  await expect(page.locator('#mountains')).toBeHidden();
  expect(page.vkErrors).toEqual([]);
});

test('turi 3D niset edhe kur relievi nuk është ngarkuar ende', async ({page}) => {
  await page.goto('/harta'); await map(page);
  await page.evaluate(() => document.querySelector('#exploreTime').click());
  await page.locator('[data-mode="trip"]').first().evaluate(b => b.click());
  await page.locator('#timeDock [data-tour]').first().evaluate(b => b.click());
  await expect(page.locator('#tripPlayer')).toBeVisible({timeout:15000});
  await expect(page.locator('#mountains')).toBeVisible();
  expect(page.vkErrors).toEqual([]);
});

test('vendi hapet nga lista dhe kategoria filtron', async ({page}) => {
  await page.goto('/harta?kategoria=Kisha'); await map(page);
  await expect(page.locator('#map .leaflet-marker-icon').first()).toBeVisible();
  await page.goto('/lagjet/borisht'); await map(page);
  await expect(page.locator('.leaflet-popup')).toContainText('Borisht', {timeout:15000});
  expect(page.vkErrors).toEqual([]);
});
