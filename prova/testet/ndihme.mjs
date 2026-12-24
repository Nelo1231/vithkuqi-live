import {test as base, expect} from '@playwright/test';
// Asnjë provë nuk del në internet: moti, fontet dhe hartat e largëta kthehen bosh, që rezultati të mos varet nga rrjeti.
export const test = base.extend({
  page: async ({page, baseURL}, use) => {
    const errors = [], host = new URL(baseURL).host;
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    page.on('response', r => { if (r.status() >= 400 && new URL(r.url()).host === host) errors.push(r.status() + ' ' + r.url()); });
    await page.route(url => url.host !== host && /^https?:$/.test(url.protocol), r => r.abort());
    page.vkErrors = errors;
    await use(page);
  }
});
export {expect};
export const ready = page => page.waitForFunction(() => document.body?.classList.contains('ready') || !document.getElementById('loader'), null, {timeout: 15000});
