// Çfarë ka brenda detyrave të gjata të fillit kryesor (pa ngadalësim). node detyra.mjs /rruga
import {chromium} from '@playwright/test';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520';
const b = await chromium.launch({channel:'chrome', args:process.env.ARGS?.split(' ') || []}), ctx = await b.newContext({viewport:{width:412, height:823}, deviceScaleFactor:1.75, isMobile:true, hasTouch:true, serviceWorkers:'block'}), p = await ctx.newPage(), c = await ctx.newCDPSession(p), ev = [];
c.on('Tracing.dataCollected', e => ev.push(...e.value));
await c.send('Tracing.start', {transferMode:'ReportEvents', categories:'toplevel,devtools.timeline,disabled-by-default-devtools.timeline,blink,cc,viz,gpu,loading,benchmark'});
await p.goto(base + path); await p.waitForTimeout(2500);
const done = new Promise(r => c.once('Tracing.tracingComplete', r)); await c.send('Tracing.end'); await done;
const main = ev.find(e => e.name === 'thread_name' && e.args.name === 'CrRendererMain' && ev.some(x => x.pid === e.pid && x.name === 'FunctionCall')), t0 = Math.min(...ev.filter(e => e.ts).map(e => e.ts));
const mine = ev.filter(e => e.pid === main.pid && e.tid === main.tid && e.dur);
for (const t of mine.filter(e => e.name === 'RunTask' && e.dur > 60000).sort((a, b) => a.ts - b.ts)) {
  console.log('— detyrë', Math.round((t.ts - t0) / 1000), Math.round(t.dur / 1000) + 'ms');
  const seen = new Set(); for (const e of mine.filter(e => e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.dur > t.dur * .15 && e !== t).sort((a, b) => b.dur - a.dur)) { if (seen.has(e.name)) continue; seen.add(e.name); console.log('   ', Math.round(e.dur / 1000) + 'ms', e.name, JSON.stringify(e.args || {}).slice(0, 110)); if (seen.size > 11) break; }
}
if (process.env.TE_GJITHA) { const names = new Map(ev.filter(e => e.name === 'thread_name').map(e => [e.pid + ':' + e.tid, e.args.name])); for (const e of ev.filter(e => e.dur > 60000 && e.name !== 'RunTask' && !(e.pid === main.pid && e.tid === main.tid)).sort((a, b) => a.ts - b.ts).slice(0, 70)) console.log(Math.round((e.ts - t0) / 1000), Math.round(e.dur / 1000) + 'ms', names.get(e.pid + ':' + e.tid), e.name, JSON.stringify(e.args || {}).slice(0, 90)); }
await b.close();
