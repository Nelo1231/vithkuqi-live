// Pamja e faqes para se të ekzekutohen skriptet. node heret.mjs
import {chromium, devices} from '@playwright/test';
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block', deviceScaleFactor:1}), p = await ctx.newPage();
await p.route(/bundle\.js|data\.js|redaksi|rete\.js|lokal\.js/, r => r.abort());
await p.goto((process.env.BASE || 'http://localhost:5520') + (process.argv[2] || '/')); await p.waitForTimeout(900);
console.log(await p.evaluate(() => { const e = document.getElementById('heroImg'), s = getComputedStyle(e); return [s.backgroundImage.slice(0, 90), s.opacity, document.body.className, document.documentElement.dataset, getComputedStyle(document.getElementById('loader')).display, [...document.querySelectorAll('style')].map(x => x.textContent.slice(0, 80))]; }));
await p.screenshot({path:'rezultate/pamje/heret.png'}); await b.close();
