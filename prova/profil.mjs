// Gjen funksionet që e zënë fillin kryesor në një celular të ngadaltë (CPU 4×). Përdorim: node profil.mjs /rruga
import {chromium, devices} from '@playwright/test';
const path = process.argv[2] || '', base = process.env.BASE || 'http://localhost:5520/';
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
await p.addInitScript(() => { window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({type:'longtask', buffered:true}); });
await c.send('Emulation.setCPUThrottlingRate', {rate:4}); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', {interval:500}); await c.send('Profiler.start');
await p.goto(base + path.replace(/^\//, '')); await p.waitForTimeout(7000);
const {profile} = await c.send('Profiler.stop'), dt = profile.timeDeltas, self = new Map(), nodes = new Map(profile.nodes.map(n => [n.id, n]));
profile.samples.forEach((id, i) => { const n = nodes.get(id).callFrame, k = n.functionName + ' ' + n.url.split('/').pop().split('?')[0] + ':' + (n.lineNumber + 1); self.set(k, (self.get(k) || 0) + dt[i] / 1000); });
console.log(path || '/', 'detyra të gjata:', JSON.stringify((await p.evaluate(() => window.__lt)).filter(x => x[1] > 80)));
console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => Math.round(v) + 'ms ' + k).join('\n'));
await b.close();
