// Sa kushton një rillogaritje e plotë e stilit, dhe cili skedar CSS e rëndon. node stili.mjs /rruga
import {chromium, devices} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {BUNDLES} from '../cloudflare/bashko.mjs';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520', files = BUNDLES['assets/css/faqja.bundle.css'];
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}), p = await ctx.newPage();
await p.goto(base + path); await p.waitForTimeout(2000);
await p.evaluate(list => { document.querySelector('link[href*="faqja.bundle.css"]').remove(); for (const [name, css] of list) { const s = document.createElement('style'); s.dataset.f = name; s.textContent = css.replaceAll('../', '/assets/'); document.head.append(s); } }, files.map(f => [f.split('/').pop(), readFileSync('../' + f, 'utf8')]));
const time = () => p.evaluate(() => { const extra = document.head.appendChild(document.createElement('style')), t = []; for (let i = 0; i < 7; i++) { extra.textContent = '*{--prove' + i + ':1}'; const a = performance.now(); getComputedStyle(document.body).color; document.body.offsetHeight; t.push(performance.now() - a); } extra.remove(); return t.sort((a, b) => a - b)[3]; });
await time(); const all = await time(); console.log('gjithsej', all.toFixed(1) + 'ms', await p.evaluate(() => document.querySelectorAll('*').length), 'elemente');
for (const f of files) { const n = f.split('/').pop(); await p.evaluate(n => { document.querySelector(`style[data-f="${n}"]`).disabled = true; document.querySelector(`style[data-f="${n}"]`).sheet.disabled = true; }, n); const t = await time(); await p.evaluate(n => { document.querySelector(`style[data-f="${n}"]`).sheet.disabled = false; }, n); console.log((all - t).toFixed(1).padStart(6), 'më pak pa', n); }
await b.close();
