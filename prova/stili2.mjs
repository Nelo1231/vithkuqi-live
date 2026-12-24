import {chromium, devices} from '@playwright/test';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520';
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
const time = label => p.evaluate(label => { const extra = document.head.appendChild(document.createElement('style')), run = (name, f) => { const t = []; for (let i = 0; i < 5; i++) { f(i); const a = performance.now(); getComputedStyle(document.body).color; const s = performance.now() - a; document.body.offsetHeight; t.push([s, performance.now() - a - s]); } t.sort((a, b) => a[0] - b[0]); return name + ' stil ' + t[2][0].toFixed(0) + ' vendosje ' + t[2][1].toFixed(0); };
  const r = [run('rregull i ri', i => extra.textContent = '*{--prove' + i + ':1}'), run('klasë te body', i => document.body.classList.toggle('prove' + i)), run('ready', () => document.body.classList.toggle('ready')), run('data te html', i => document.documentElement.dataset.sky = i % 2 ? 'day' : 'night')]; extra.remove(); return label + ': ' + r.join(' | '); }, label);
await p.goto(base + path); await p.waitForTimeout(2500);
console.log(await time('1×')); await c.send('Emulation.setCPUThrottlingRate', {rate:4}); console.log(await time('4×'));
await p.evaluate(() => document.getAnimations().length).then(n => console.log('animacione', n));
await b.close();
