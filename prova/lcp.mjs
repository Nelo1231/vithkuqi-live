// Çfarë shënohet si pamja më e madhe dhe kur. node lcp.mjs /rruga
import {chromium, devices} from '@playwright/test';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520';
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'});
for (let i = 0; i < 3; i++) {
  const p = await ctx.newPage(), c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', {rate:4}); await c.send('Network.setCacheDisabled', {cacheDisabled:true});
  await p.addInitScript(() => { window.__l = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__l.push([Math.round(e.startTime), Math.round(e.loadTime), e.size, (e.element?.id || e.element?.className || e.element?.tagName), e.url?.split('/').pop()]))).observe({type:'largest-contentful-paint', buffered:true}); new PerformanceObserver(l => l.getEntries().forEach(e => window.__l.push([Math.round(e.startTime), e.name]))).observe({type:'paint', buffered:true}); });
  await p.goto(base + path); await p.waitForTimeout(3000); console.log(JSON.stringify(await p.evaluate(() => window.__l))); await p.close();
}
await b.close();
