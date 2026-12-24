// Fotografon faqe për kontroll me sy: node pamje.mjs <dosja> <rruga> [rruga…]; PAJISJA=desktop|celular
import {chromium, devices} from '@playwright/test';
import {mkdirSync} from 'node:fs';
const [out, ...paths] = process.argv.slice(2), base = process.env.BASE || 'http://localhost:5520', mobile = process.env.PAJISJA !== 'desktop';
mkdirSync(out, {recursive:true});
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...(mobile ? devices['Pixel 7'] : {viewport:{width:1440, height:900}}), serviceWorkers:'block', deviceScaleFactor:1});
await Promise.all(paths.map(async path => {
  const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/net::/.test(m.text())) errors.push(m.text()); });
  await p.goto(base + path); await p.waitForTimeout(Number(process.env.PRIT || 2500));
  const name = (path.replace(/\W+/g, '_') || '_') + (mobile ? '-m' : '-d') + '.png'; await p.screenshot({path:`${out}/${name}`, fullPage:!!process.env.PLOTE});
  console.log(name, errors.length ? errors : 'pa gabime');
}));
await b.close();
