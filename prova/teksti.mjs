// Sa zgjat vendosja e tekstit me variante të ndryshme fontesh. node teksti.mjs /rruga
import {chromium, devices} from '@playwright/test';
const path = process.argv[2] || '/', base = process.env.BASE || 'http://localhost:5520';
const b = await chromium.launch({channel:'chrome'});
const css = f => async p => p.route('**/faqja.bundle.css*', async r => { const x = await r.fetch(); await r.fulfill({response:x, body:f(await x.text())}); });
const only = process.argv[3]?.split(','), cases = {
  'siç është':async () => {},
  'pa Rezerve':css(t => t.replace(/@font-face\{font-family:"?(?:Fraunces|Manrope) Rezerve[^}]*\}/g, '')),
  'pa fontin vithkuqi':css(t => t.replace(/@font-face\{font-family:"?Noto Sans Vithkuqi[^}]*\}/g, '')),
  'pa shkronja vithkuqi':async p => p.addInitScript(() => { const o = String.fromCodePoint; String.fromCodePoint = (...a) => a.some(x => x >= 0x10570 && x <= 0x105bf) ? 'A' : o(...a); }),
  'pa opsz':css(t => t + '*{font-optical-sizing:none!important}'),
  'fonte sistemi':css(t => t.replace(/@font-face\{[^}]*\}/g, '')),
  'pa emoji':css(t => t + '')
};
for (const [name, setup] of Object.entries(cases)) {
  if (only && !only.includes(name)) continue;
  const rows = [];
  for (let i = 0; i < 2; i++) {
    const ctx = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}), p = await ctx.newPage(), c = await ctx.newCDPSession(p), events = [];
    await setup(p); c.on('Tracing.dataCollected', e => events.push(...e.value));
    await c.send('Tracing.start', {transferMode:'ReportEvents', categories:'devtools.timeline'}); await p.goto(base + path); await p.waitForTimeout(1500);
    const done = new Promise(r => c.once('Tracing.tracingComplete', r)); await c.send('Tracing.end'); await done;
    rows.push(events.filter(e => e.name === 'Layout' && e.dur).map(e => e.dur / 1000)); await ctx.close();
  }
  console.log(name.padEnd(22), rows.map(r => Math.round(r.reduce((a, b) => a + b, 0)) + 'ms (max ' + Math.round(Math.max(...r)) + ')').join('  '));
}
await b.close();
