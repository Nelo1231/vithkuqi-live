// Rillogaritjet e stilit dhe të vendosjes, me selektorët më të shtrenjtë. node gjurme.mjs /rruga
import {chromium, devices} from '@playwright/test';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520';
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}), p = await ctx.newPage(), c = await ctx.newCDPSession(p), events = [];
c.on('Tracing.dataCollected', e => events.push(...e.value));
await c.send('Emulation.setCPUThrottlingRate', {rate:Number(process.env.CPU || 4)});
await c.send('Tracing.start', {transferMode:'ReportEvents', categories:'devtools.timeline' + (process.env.SELEKTORE ? ',disabled-by-default-devtools.timeline,blink.debug,disabled-by-default-blink.debug' : ',disabled-by-default-devtools.timeline.invalidationTracking')});
await p.goto(base + path); await p.waitForTimeout(4500);
const done = new Promise(r => c.once('Tracing.tracingComplete', r)); await c.send('Tracing.end'); await done;
const t0 = Math.min(...events.filter(e => e.ts).map(e => e.ts)), ms = v => Math.round(v / 1000);
for (const e of events.filter(e => ['UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'Layerize', 'EvaluateScript', 'v8.compile', 'ParseHTML', 'Commit', 'RunTask', 'FunctionCall'].includes(e.name) && e.dur > Number(process.env.MIN || 25) * 1000 && e.name !== 'RunTask').sort((a, b) => a.ts - b.ts))
  console.log(ms(e.ts - t0), e.name, ms(e.dur) + 'ms', e.args?.elementCount ?? '', JSON.stringify(e.args?.beginData || e.args?.data || {}).slice(0, 150));
const sel = new Map(); for (const e of events.filter(e => e.name === 'SelectorStats')) for (const s of (e.args.selector_stats || Object.values(e.args).find(x => x?.selector_timings) || Object.values(e.args.data || {}).find(x => x?.selector_timings) || {}).selector_timings || []) { const o = sel.get(s.selector) || [0, 0]; o[0] += s['elapsed (us)']; o[1] += s.match_attempts; sel.set(s.selector, o); }
const all = [...sel]; console.log('selektorë', all.length, 'gjithsej', Math.round(all.reduce((s, x) => s + x[1][0], 0) / 1000) + 'ms', 'universalë', all.filter(x => x[1][1] > 5000).length, 'me', Math.round(all.filter(x => x[1][1] > 5000).reduce((s, x) => s + x[1][0], 0) / 1000) + 'ms');
if (process.env.SKEDAR) (await import('node:fs')).writeFileSync(process.env.SKEDAR, all.sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => v.join('\t') + '\t' + k).join('\n'));
console.log([...sel].sort((a, b) => b[1][0] - a[1][0]).slice(0, 14).map(([k, v]) => Math.round(v[0] / 1000) + 'ms ×' + v[1] + ' ' + k.slice(0, 150)).join('\n'));
const ex = events.find(e => e.name === 'SelectorStats'); if (!sel.size && ex) console.log(JSON.stringify(ex).slice(0, 600));
await b.close();
