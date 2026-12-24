// Koha e plotë (me gjithçka që thërrasin) e funksioneve, me emrat nga burimet pa pakësim. node profil2.mjs /rruga
import {chromium, devices} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {BUNDLES} from '../cloudflare/bashko.mjs';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520';
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
// Bundle-t zëvendësohen me burimet e bashkuara, që profili të lexohet.
for (const [out, list] of Object.entries(BUNDLES)) if (out.endsWith('.js')) await p.route('**/' + out + '*', r => r.fulfill({contentType:'text/javascript', body:list.map(f => readFileSync('../' + f, 'utf8').trim()).join('\n;\n')}));
await c.send('Emulation.setCPUThrottlingRate', {rate:4}); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', {interval:400}); await c.send('Profiler.start');
await p.goto(base + path); await p.waitForTimeout(5000);
const {profile} = await c.send('Profiler.stop'), nodes = new Map(profile.nodes.map(n => [n.id, n])), self = new Map(), total = new Map();
profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + profile.timeDeltas[i] / 1000));
const lines = Object.fromEntries(Object.entries(BUNDLES).map(([out, list]) => { let n = 1; return [out.split('/').pop(), list.map(f => { const at = n; n += readFileSync('../' + f, 'utf8').trim().split('\n').length + 1; return [at, f.split('/').pop()]; })]; }));
const label = n => { const f = n.callFrame, file = f.url.split('/').pop().split('?')[0], line = f.lineNumber + 1, src = lines[file]?.findLast(x => x[0] <= line); return (f.functionName || '(anonim)') + ' ' + (src ? src[1] + ':' + (line - src[0] + 1) : file + ':' + line); };
(function walk(id, stack) { const n = nodes.get(id), key = label(n); let sum = self.get(id) || 0; for (const child of n.children || []) sum += walk(child, stack.includes(key) ? stack : [...stack, key]); if (!stack.includes(key)) total.set(key, (total.get(key) || 0) + sum); return sum; })(profile.nodes[0].id, []);
console.log([...total].filter(([k]) => !/^\((root|idle|program)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.SA || 45)).map(([k, v]) => Math.round(v) + 'ms ' + k).join('\n'));
await b.close();
