import AxeBuilder from '@axe-core/playwright';
import {test, expect, ready} from './ndihme.mjs';

const path = page => { const url = new URL(page.url()); return url.pathname + url.search; };
const VENDOR = /assets\/vendor\/(?:galeri|levizje)\./;
const gallery = page => page.locator('.vk-galeri.vk-hapur');
const counter = page => gallery(page).locator('.pswp__counter');
const isOpen = async page => { await expect(gallery(page)).toHaveClass(/pswp--ui-visible/); await page.waitForFunction(() => VKGaleri.active?.opener.isOpen); };
const isClosed = page => expect(page.locator('.pswp')).toHaveCount(0);
const figure = async (page, slug = 'sokrat-mio') => {
  await page.goto('/figurat'); await ready(page);
  const id = await page.evaluate(slug => VKAdresa.index('figures', VK.visibleItems('figures')).find(slug).row.id, slug);
  await page.locator(`#figTimeline [data-figure="${id}"]`).first().click();
  await expect(page.locator('#modal')).toHaveClass(/open/);
  await expect.poll(() => path(page)).toBe('/figurat/' + slug);
  await page.waitForTimeout(500);
};
// Postimi me më shumë se dy foto, i hapur nga adresa e vet.
const post = async page => {
  const all = await (await page.request.get('/data/postime.json')).json(), id = all.find(p => p.imja && !p.prit && !p.video && (p.m || []).length === 4).id;
  await page.goto('/?lloji=post&id=' + id); await ready(page);
  await expect(page.locator('#cinema')).toHaveClass(/open/);
  await page.waitForFunction(() => { const im = document.querySelector('#cinemaView .cinema__img'); return im?.complete && im.naturalWidth; });
  await page.waitForTimeout(500);
  return path(page).split('?')[0];
};
const touch = async (page, points) => {
  const cdp = await page.context().newCDPSession(page), at = list => list.map(([x, y], id) => ({x, y, id}));
  await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:at(points[0])});
  for (const step of points.slice(1)) { await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:at(step)}); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
};
const line = (from, to, y, steps = 8) => Array.from({length:steps + 1}, (_, i) => [[from + (to - from) * i / steps, y]]);

test('asnjë skedar i galerisë nuk kërkohet para përdorimit të parë', async ({page}) => {
  const files = []; page.on('request', r => files.push(r.url()));
  await page.goto('/'); await ready(page); await page.waitForTimeout(800);
  await page.goto('/figurat/sokrat-mio'); await ready(page); await expect(page.locator('#modal')).toHaveClass(/open/); await page.waitForTimeout(600);
  expect(files.filter(f => VENDOR.test(f))).toEqual([]);
  await page.locator('#modalBody .figd .foto-hap').click(); await isOpen(page);
  const mine = files.filter(f => VENDOR.test(f)).map(f => new URL(f)).map(u => u.pathname + (/^\?v=k-[a-f0-9]{12}$/.test(u.search) ? ' me version' : ' pa version'));
  expect(mine.sort()).toEqual(['/assets/vendor/galeri.css me version', '/assets/vendor/galeri.js me version']);
  expect(page.vkErrors).toEqual([]);
});

test('portreti hapet me përshkrim e burim, fotoja tjetër, e mëparshmja dhe Esc', async ({page}) => {
  await figure(page);
  const trigger = page.locator('#modalBody .figd .foto-hap');
  await trigger.click(); await isOpen(page);
  await expect(counter(page)).toHaveText('1 / 2');
  await expect(gallery(page).locator('.pswp__caption p')).toHaveText('Sokrat Mio · Albanian Heritage.');
  await expect(gallery(page).locator('.pswp__caption a')).toHaveAttribute('href', /^https:\/\//);
  await expect(gallery(page).locator('.pswp__button--arrow--prev')).toBeHidden();
  await gallery(page).getByRole('button', {name:'Fotoja tjetër'}).click();
  await expect(counter(page)).toHaveText('2 / 2');
  await expect(gallery(page).locator('.pswp__caption')).toContainText('Çajupi');
  await page.keyboard.press('ArrowLeft'); await expect(counter(page)).toHaveText('1 / 2');
  await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('2 / 2');
  await page.keyboard.press('Escape'); await isClosed(page);
  // Esc mbyll vetëm galerinë: figura mbetet e hapur dhe fokusi kthehet te fotoja.
  await expect(page.locator('#modal')).toHaveClass(/open/);
  await expect(trigger).toBeFocused();
  expect(path(page)).toBe('/figurat/sokrat-mio');
  await page.keyboard.press('Escape'); await expect(page.locator('#modal')).not.toHaveClass(/open/);
  await expect.poll(() => path(page)).toBe('/figurat');
  expect(page.vkErrors).toEqual([]);
});

test('kthimi mbyll së pari galerinë, pastaj figurën', async ({page}) => {
  await figure(page);
  const before = await page.evaluate(() => history.length);
  await page.locator('#modalBody .figd__photos .foto-hap').first().click(); await isOpen(page);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  await page.goBack(); await isClosed(page);
  await expect(page.locator('#modal')).toHaveClass(/open/); expect(path(page)).toBe('/figurat/sokrat-mio');
  await page.waitForTimeout(300);
  await page.goBack(); await expect(page.locator('#modal')).not.toHaveClass(/open/);
  await expect.poll(() => path(page)).toBe('/figurat');
  expect(page.vkErrors).toEqual([]);
});

test('kthimi gjatë hapjes e mbyll galerinë pa lënë shtresë pas', async ({page}) => {
  await figure(page);
  await page.evaluate(() => VKGaleri.load());
  await page.locator('#modalBody .figd .foto-hap').click();
  await expect(gallery(page)).toHaveCount(1); await page.waitForTimeout(60);
  await page.goBack(); await isClosed(page); await page.waitForTimeout(300);
  await expect(page.locator('#modal')).toHaveClass(/open/);
  await page.goBack(); await expect.poll(() => path(page)).toBe('/figurat');
});

test('Tab qëndron brenda galerisë', async ({page, isMobile}) => {
  test.skip(isMobile);
  await figure(page);
  await page.locator('#modalBody .figd .foto-hap').focus(); await page.keyboard.press('Enter'); await isOpen(page);
  const names = [];
  for (let n = 0; n < 5; n++) { await page.keyboard.press('Tab'); names.push(await page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent)); }
  expect(names).toEqual(['Zmadho', 'Mbyll', 'Fotoja tjetër', 'Burimi ↗', 'Zmadho']);
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => document.activeElement.textContent)).toBe('Burimi ↗');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter');
  await isClosed(page);
});

test('përshkrimi shfaqet si tekst, jo si HTML', async ({page}) => {
  await page.goto('/figurat'); await ready(page);
  const evil = '<img src=x onerror="window.__keq=1"><b>Foto</b>';
  await page.evaluate(text => VKGaleri.open([{src:'assets/img/figurat/sokrat-mio.jpg', caption:text, credit:text, link:'javascript:window.__keq=1'}]), evil);
  await isOpen(page);
  await expect(gallery(page).locator('.pswp__caption p')).toHaveText(evil);
  await expect(gallery(page).locator('.pswp__caption :is(img,b,a)')).toHaveCount(0);
  // I njëjti rregull vlen për butonin që krijon VKFoto.open.
  expect(await page.evaluate(text => { const box = document.createElement('div'); box.innerHTML = VKFoto.open('a.jpg', '<i></i>', {caption:text + '"\''}); return [box.children.length, box.firstChild.dataset.mbishkrim]; }, evil)).toEqual([1, evil + '"\'']);
  expect(await page.evaluate(() => window.__keq)).toBeUndefined();
});

test('fotoja që mungon e thotë qartë', async ({page}) => {
  await page.goto('/figurat'); await ready(page);
  await page.evaluate(() => VKGaleri.open([{src:'assets/img/figurat/nuk-ekziston.jpg', caption:'Provë'}]));
  await expect(page.locator('.pswp__error-msg')).toHaveText('Fotoja nuk u ngarkua.');
  await page.keyboard.press('Escape'); await isClosed(page);
});

test('fotoja e një postimi zmadhohet, adresa e ndjek dhe kthimi çon te kinemaja', async ({page, isMobile}) => {
  const slug = await post(page), picture = page.locator('#cinemaView .cinema__img');
  isMobile ? await picture.tap() : await picture.click();
  await isOpen(page);
  await expect(counter(page)).toHaveText('1 / 4');
  // Prekja e hap të zmadhuar dhe zmadhimi kthehet me të njëjtin buton.
  await expect(gallery(page)).toHaveClass(/pswp--zoomed-in/);
  expect(await page.evaluate(() => { const s = VKGaleri.active.currSlide; return s.currZoomLevel >= s.zoomLevels.fit * 1.9; })).toBe(true);
  await gallery(page).getByRole('button', {name:'Zmadho'}).click(); await expect(gallery(page)).not.toHaveClass(/pswp--zoomed-in/);
  await page.waitForTimeout(350);
  await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('2 / 4');
  await expect.poll(() => path(page)).toBe(slug + '?foto=1');
  await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('3 / 4');
  await expect.poll(() => path(page)).toBe(slug + '?foto=2');
  await page.goBack(); await isClosed(page);
  await expect(page.locator('#cinema')).toHaveClass(/open/); await expect(page.locator('#cinemaCount')).toHaveText('3 / 4');
  expect(path(page)).toBe(slug + '?foto=2');
  await page.waitForTimeout(300);
  await page.goBack(); await expect.poll(() => path(page)).toBe('/arkivi');
  expect(page.vkErrors).toEqual([]);
});

test('Esc mbi një postim mbyll galerinë, pastaj kinemanë', async ({page}) => {
  await page.goto('/arkivi'); await ready(page);
  const id = await page.evaluate(async () => { await new Promise(done => { const t = setInterval(() => { if (vkChroniclesAPI.live().length > 50) { clearInterval(t); done(); } }, 50); }); return vkChroniclesAPI.live().find(p => !p.is_video && p.media.length > 2).id; });
  await page.evaluate(id => vkChroniclesAPI.openPost(id), id); await expect(page.locator('#modal')).toHaveClass(/open/);
  await page.evaluate(id => vkChroniclesAPI.openCinema(id, 0), id); await expect(page.locator('#cinema')).toHaveClass(/open/);
  await page.waitForFunction(() => document.querySelector('#cinemaView .cinema__img')?.naturalWidth);
  await page.locator('#cinemaZoomBtn').click(); await isOpen(page);
  await page.keyboard.press('Escape'); await isClosed(page); await expect(page.locator('#cinema')).toHaveClass(/open/); await expect(page.locator('#cinemaZoomBtn')).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('#cinema')).not.toHaveClass(/open/); await expect(page.locator('#modal')).toHaveClass(/open/);
  await page.keyboard.press('Escape'); await expect(page.locator('#modal')).not.toHaveClass(/open/);
  await expect.poll(() => path(page)).toBe('/arkivi');
});

test('videoja e një postimi luhet në kinema, pa galeri', async ({page}) => {
  await page.goto('/arkivi'); await ready(page);
  await page.waitForFunction(() => window.vkChroniclesAPI?.live?.().length > 50);
  await page.evaluate(() => vkChroniclesAPI.openCinema(vkChroniclesAPI.live().find(p => p.is_video && p.media.some(m => m.v)).id));
  await expect(page.locator('#cinemaView video')).toHaveAttribute('src', /^media\/video\/.*\.mp4$/);
  await expect(page.locator('#cinemaZoomBtn')).toBeHidden();
  await page.locator('#cinemaView video').click({position:{x:40, y:40}}); await page.waitForTimeout(300);
  await isClosed(page);
});

test('gishti ndërron foton, dy prekje e zmadhojnë, dy gishta e zvogëlojnë', async ({page, isMobile}) => {
  test.skip(!isMobile);
  await post(page); const {width, height} = page.viewportSize(), y = height / 2;
  // Në kinema gishti anash kalon te fotoja tjetër.
  await touch(page, line(width - 60, 60, y)); await expect(page.locator('#cinemaCount')).toHaveText('2 / 4');
  await page.waitForFunction(() => document.querySelector('#cinemaView .cinema__img')?.naturalWidth);
  await page.evaluate(() => document.querySelector('#cinemaZoomBtn').click()); await isOpen(page); await page.waitForTimeout(450);
  await gallery(page).getByRole('button', {name:'Zmadho'}).tap(); await expect(gallery(page)).not.toHaveClass(/pswp--zoomed-in/); await page.waitForTimeout(350);
  await touch(page, line(width - 60, 60, y)); await expect(counter(page)).toHaveText('3 / 4'); await page.waitForTimeout(500);
  await touch(page, line(60, width - 60, y)); await expect(counter(page)).toHaveText('2 / 4'); await page.waitForTimeout(500);
  const zoom = () => page.evaluate(() => { const s = VKGaleri.active.currSlide; return s.currZoomLevel / s.zoomLevels.fit; });
  expect(await zoom()).toBeCloseTo(1, 1);
  await page.touchscreen.tap(width / 2, y); await page.waitForTimeout(60); await page.touchscreen.tap(width / 2, y);
  await expect.poll(zoom).toBeGreaterThan(1.8); await page.waitForTimeout(350);
  await touch(page, Array.from({length:9}, (_, i) => [[60 + i * 14, y], [width - 60 - i * 14, y]]));
  await expect.poll(zoom).toBeLessThan(1.6);
  expect(page.vkErrors).toEqual([]);
});

test('fotoja shfaqet pa logo dhe shkarkohet vetëm përmes shenjës', async ({page, isMobile}) => {
  await figure(page);
  await page.locator('#modalBody .figd .foto-hap').click(); await isOpen(page);
  const seen = await page.evaluate(() => ({
    extra:[...document.querySelectorAll('.pswp :is(canvas,svg:not(.pswp__icn),video)')].length, menu:document.querySelectorAll('.vk-dl').length,
    pictures:[...document.querySelectorAll('.pswp__img')].map(x => x.currentSrc || x.src).filter(src => !/figurat|foto|sokrat|teatri/.test(src)),
    logo:[...document.querySelectorAll('.pswp *')].filter(x => /logo|vithkuq\.svg/i.test((x.currentSrc || '') + getComputedStyle(x).backgroundImage + x.className)).length,
    links:[...document.querySelectorAll('.pswp a')].filter(a => a.hasAttribute('download') || a.origin === location.origin).length
  }));
  expect(seen).toEqual({extra:0, menu:0, pictures:[], logo:0, links:0});
  const {width, height} = page.viewportSize();
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:width / 2, y:height / 2}]}); await page.waitForTimeout(800);
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  } else await page.mouse.click(width / 2, height / 2, {button:'right'});
  const menu = page.locator('.vk-dl'); await expect(menu).toHaveText('↓ Shkarko foton me logo');
  await page.evaluate(() => { const draw = CanvasRenderingContext2D.prototype.fillText; window.__vula = []; CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) { __vula.push(text); return draw.call(this, text, ...rest); }; });
  const [file] = await Promise.all([page.waitForEvent('download'), menu.click()]);
  expect(file.suggestedFilename()).toMatch(/^vithkuqi-sokrat-mio.*\.jpg$/);
  expect(await page.evaluate(() => __vula)).toContain('Vithkuqi');
  await expect(gallery(page)).toHaveCount(1);
  // Esc mbi menynë e shkarkimit mbyll vetëm menynë.
  await page.evaluate(() => document.querySelector('.pswp__item[aria-hidden=false] .pswp__img').dispatchEvent(new MouseEvent('contextmenu', {bubbles:true, cancelable:true, clientX:80, clientY:200})));
  await expect(menu).toHaveCount(1); await page.keyboard.press('Escape'); await expect(menu).toHaveCount(0); await expect(gallery(page)).toHaveCount(1);
});

for (const theme of ['light', 'dark']) test('axe mbi galerinë e hapur · ' + theme, async ({page}) => {
  await page.addInitScript(theme => localStorage.setItem('vk_theme', theme), theme);
  await figure(page);
  await page.locator('#modalBody .figd .foto-hap').click(); await isOpen(page); await page.waitForTimeout(300);
  const {violations} = await new AxeBuilder({page}).include('.pswp').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).join(', '))).toEqual([]);
});

test('me lëvizje të pakësuar galeria hapet e mbyllet menjëherë', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await figure(page);
  await page.evaluate(() => VKGaleri.load());
  await page.locator('#modalBody .figd .foto-hap').click(); await isOpen(page);
  expect(await page.evaluate(() => [VKGaleri.active.options.showHideAnimationType, VKGaleri.active.options.zoomAnimationDuration])).toEqual(['none', 0]);
  await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('2 / 2');
  await page.keyboard.press('Escape'); await isClosed(page);
});

test('me kursim të dhënash nuk ngarkohen fotot fqinje', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', {value:{saveData:true, addEventListener() {}}, configurable:true}));
  // Te arkivi miniaturat e figurave nuk duken, ndaj çdo kërkesë për to vjen nga galeria.
  await page.goto('/arkivi'); await ready(page);
  const files = []; page.on('request', r => files.push(r.url()));
  await page.evaluate(() => VKGaleri.open(['shen-jakovi.webp', 'shen-nikodhimi.webp', 'spiro-dine.webp', 'simon-sina.png'].map(x => ({src:'assets/img/figurat/' + x, caption:x}))));
  await isOpen(page); await page.waitForTimeout(500);
  const big = () => files.filter(f => /jakovi|nikodhimi|dine|simon/.test(f)).map(f => /jakovi|nikodhimi|dine|simon/.exec(f)[0]);
  expect([...new Set(big())]).toEqual(['jakovi']);
  await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('2 / 4');
  await expect.poll(() => [...new Set(big())]).toEqual(['jakovi', 'nikodhimi']);
  await page.waitForFunction(() => document.querySelector('.pswp__item[aria-hidden=false] img.pswp__img:not(.pswp__img--placeholder)')?.naturalWidth);
});

test.describe('Krahasimi', () => {
  const split = page => page.locator('#krahaso .cmp-stage').evaluate(x => parseFloat(getComputedStyle(x).getPropertyValue('--split')));
  const stage = async page => {
    await page.goto('/'); await ready(page);
    const box = page.locator('#krahaso .cmp-stage'); await expect(box).toBeAttached({timeout:15000});
    await box.evaluate(x => x.scrollIntoView({block:'center', behavior:'instant'}));
    await expect(box).not.toHaveClass(/cmp-wait/); await page.waitForTimeout(500);
    return box;
  };

  test('fotot vijnë kur afrohet, të dyja bashkë, në kornizë me masë të caktuar', async ({page}) => {
    const files = []; page.on('request', r => files.push(r.url()));
    // Në kompjuter seksioni është pak nën ekran; këtu shtyhet larg, që të duket se fotot presin afrimin.
    await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.getElementById('krahaso')?.style.setProperty('margin-top', '1200px')));
    await page.goto('/'); await ready(page);
    const box = page.locator('#krahaso .cmp-stage'); await expect(box).toBeAttached({timeout:15000}); await page.waitForTimeout(500);
    expect(files.filter(f => /c-k(?:trglsge9|s6ibsz_e)_slide/i.test(f))).toEqual([]);
    const before = await box.evaluate(x => x.offsetHeight);
    await box.evaluate(x => x.scrollIntoView({block:'center', behavior:'instant'})); await expect(box).not.toHaveClass(/cmp-wait/);
    expect(await box.evaluate(x => [x.offsetHeight, ...[...x.querySelectorAll('img')].map(i => i.complete && i.naturalWidth > 0)])).toEqual([before, true, true]);
    await page.locator('#krahaso').getByRole('button', {name:'Çifti tjetër'}).click();
    await expect(page.locator('#krahaso h3')).toHaveText('Grekasi nga spitali'); await expect(page.locator('#krahaso output')).toHaveText('2 / 4');
    expect(await box.evaluate(x => x.offsetHeight)).toBe(before);
  });

  test('tastiera, tërheqja dhe klikimi i dyfishtë', async ({page, isMobile}) => {
    test.skip(isMobile);
    const box = await stage(page), input = box.locator('input'), r = await box.boundingBox(), y = r.y + r.height / 2;
    await input.focus(); for (let n = 0; n < 5; n++) await page.keyboard.press('ArrowRight');
    await expect(input).toHaveValue('55'); await expect.poll(() => split(page)).toBe(55);
    await expect(input).toHaveAttribute('aria-valuetext', 'Bardhezi 55%, Me ngjyra 45%');
    await page.keyboard.press('Home'); await expect.poll(() => split(page)).toBe(0);
    await page.mouse.move(r.x + r.width * .3, y); await page.mouse.down(); await page.mouse.move(r.x + r.width * .8, y, {steps:6});
    await expect.poll(() => split(page)).toBeCloseTo(80, 0); await page.mouse.up();
    await expect(input).toHaveValue('80'); await expect(input).toBeFocused();
    await page.waitForTimeout(400);
    await page.mouse.dblclick(r.x + r.width * .2, y);
    await expect.poll(() => split(page)).toBe(50); await expect(input).toHaveValue('50');
    expect(page.vkErrors).toEqual([]);
  });

  test('gishti anash lëviz vijën, gishti lart rrëshqet faqen', async ({page, isMobile}) => {
    test.skip(!isMobile);
    const box = await stage(page), r = await box.boundingBox(), y = r.y + r.height / 2;
    expect(await box.evaluate(x => getComputedStyle(x).touchAction)).toMatch(/pan-y/);
    await touch(page, line(r.x + r.width * .5, r.x + r.width * .85, y));
    await expect.poll(() => split(page)).toBeCloseTo(85, 0);
    const top = await page.evaluate(() => scrollY);
    await touch(page, Array.from({length:10}, (_, i) => [[r.x + r.width * .2, y - i * 18]]));
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(top + 60);
    expect(await split(page)).toBeCloseTo(85, 0);
  });

  test('me lëvizje të pakësuar vija shkon drejt e te vendi', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    const box = await stage(page);
    await box.locator('input').focus(); await page.keyboard.press('End');
    expect(await split(page)).toBe(100);
  });
});
