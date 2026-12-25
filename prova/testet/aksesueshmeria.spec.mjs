import AxeBuilder from '@axe-core/playwright';
import {test, expect, ready} from './ndihme.mjs';
import '../../assets/js/adresat.js';
// AXE_PAGES='/figurat|/harta' kontrollon vetëm këto rrugë.
const pages = process.env.AXE_PAGES?.split('|') || ['/', ...Object.values(globalThis.VKAdresa.PAGES).map(path => '/' + path), '/harta', '/lagjet/borisht', '/fiset', '/fiset/borisht', '/404-qe-nuk-ekziston'];
const settled = async page => { await ready(page); await page.waitForTimeout(1200); };
// Ngjyrat maten pasi mbarojnë lëvizjet, që një tekst gjysmë i dukshëm të mos numërohet si kontrast i dobët.
const still = page => page.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished)), new Promise(r => setTimeout(r, 2500))]).then(() => {}));
async function clean(page, name) {
  await still(page);
  const {violations} = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  // WCAG 2.5.8 përjashton shenjat e hartës (vendi i tyre është thelbësor): dy vende fqinje mbulojnë njëra-tjetrën. Madhësia e shenjës matet te provat e hartës dhe të kronologjisë; çdo ngjarje hapet edhe nga lista.
  for (const v of violations) if (v.id === 'target-size') v.nodes = v.nodes.filter(n => !/place-pin|kh-pin/.test(n.target.join(' ') + n.html));
  const short = violations.filter(v => v.nodes.length).map(v => `${v.impact} ${v.id} ×${v.nodes.length}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' , ')}`);
  if (short.length) console.log(name, short);
  expect(short).toEqual([]);
}
const states = {
  'menuja': ['/', async page => { await page.locator('#burger').click(); await expect(page.locator('#menu')).toHaveClass(/open/); }],
  'kërkimi': ['/', async page => { await page.keyboard.press('Control+k'); await expect(page.locator('#search')).toHaveClass(/open/); await page.locator('#searchInput').fill('kisha'); await expect(page.locator('#search .sres').first()).toBeVisible(); }],
  'moti': ['/', async page => { await page.locator('#weatherButton').click(); await expect(page.locator('#weatherDetails')).toBeVisible(); }],
  'biografia': ['/figurat/naum-veqilharxhi', async page => { await expect(page.locator('#modal')).toHaveClass(/open/); }],
  'dokumenti': ['/dokumente/poster-shen-maria', async page => { await expect(page.locator('#modal')).toHaveClass(/open/); }],
  'ndarja': ['/figurat/naum-veqilharxhi', async page => { await page.locator('#modal [data-share]').first().click(); await expect(page.locator('#shareSheet')).toBeVisible(); }]
};
for (const theme of ['dark', 'light']) test.describe(theme === 'dark' ? 'e errët' : 'e çelët', () => {
  test.beforeEach(({page}) => page.addInitScript(value => localStorage.setItem('vk_theme', value), theme));
  // Harta, fiset dhe faqja 404 kanë një pamje të vetme.
  for (const path of pages) if (theme === 'dark' || !/^\/(?:harta|lagjet|fiset|404)/.test(path)) test('axe ' + path, async ({page}) => { await page.goto(path); await settled(page); await clean(page, theme + ' ' + path); });
  for (const [name, [path, open]] of Object.entries(states)) test('axe me hapur: ' + name, async ({page}) => {
    // Mangësi e njohur: app.js:560, aria-label i butonave A− dhe A+ nuk e përmban tekstin që shihet. Hiqe këtë rresht kur rregullohet.
    test.fail(name === 'dokumenti');
    await page.goto(path); await settled(page); await open(page); await clean(page, theme + ' ' + name);
  });
});

// Me tastierë: fokusi nuk bie kurrë te një pjesë e fshehur, dhe dritarja e mban e pastaj e kthen.
const focus = page => page.evaluate(() => { const el = document.activeElement, hidden = el.closest('[aria-hidden="true"]'); return {name:el.tagName + '#' + el.id + '.' + el.className, hidden:hidden ? hidden.id || hidden.className : '', modal:!!el.closest('#modal'), body:el === document.body}; });
for (const path of ['/', '/figurat', '/harta', '/fiset']) test('Tab nuk bie te pjesët e fshehura: ' + path, async ({page, isMobile}) => {
  test.skip(isMobile, 'Tastierë'); await page.goto(path); await settled(page);
  for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab'); const at = await focus(page); expect(at.hidden, at.name).toBe(''); }
});
test('dritarja e mban fokusin dhe e kthen te butoni që e hapi', async ({page, isMobile}) => {
  test.skip(isMobile, 'Tastierë'); await page.goto('/dokumente'); await settled(page);
  const card = page.locator('#kreu button[data-matview]:visible').first(); await card.focus(); await page.keyboard.press('Enter'); await expect(page.locator('#modal')).toHaveClass(/open/);
  for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 12; i++) { await page.keyboard.press(key); const at = await focus(page); expect(at.modal, key + ' ' + at.name).toBe(true); }
  await page.keyboard.press('Escape'); await expect(page.locator('#modal')).not.toHaveClass(/open/); await expect(card).toBeFocused();
  // Edhe kur hapet nga adresa, Tab nis brenda dritares.
  await page.goto('/figurat/naum-veqilharxhi'); await settled(page); await page.keyboard.press('Tab'); expect((await focus(page)).modal).toBe(true);
});
// Kartat që hapen me prekje duhet të kenë një lidhje ose buton të dukshëm brenda, që t'i arrijë edhe tastiera.
for (const path of ['/', '/figurat', '/artikuj', '/dokumente', '/arkivi', '/foto', '/video', '/kishat-3d']) test('kartat hapen me tastierë: ' + path, async ({page}) => {
  // Mangësi e njohur: app.js:631 (figurat) dhe kartat [data-book] te app.js nuk kanë buton. Hiqe këtë rresht kur rregullohet.
  test.fail(['/', '/figurat', '/artikuj'].includes(path));
  await page.goto(path); await settled(page);
  expect(await page.evaluate(() => {
    const reach = 'a[href],button,input,select,summary,textarea,[tabindex="0"]', seen = el => el.checkVisibility({visibilityProperty:true}), out = {};
    for (const el of document.querySelectorAll('#kreu *')) {
      if (!seen(el) || el.closest(reach + ',label')) continue;
      const opens = el.matches('[data-figure],[data-article],[data-book],[data-matview]') || getComputedStyle(el).cursor === 'pointer' && getComputedStyle(el.parentElement).cursor !== 'pointer';
      if (opens && ![...el.querySelectorAll(reach)].some(seen)) { const key = el.tagName + '.' + el.className.split(' ')[0]; out[key] = (out[key] || 0) + 1; }
    }
    return out;
  })).toEqual({});
});
