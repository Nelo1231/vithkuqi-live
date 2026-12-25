// Fotografon faqe për kontroll me sy: node pamje.mjs <dosja> <rruga> [rruga…]; PAJISJA=desktop|celular, TEMA=light|dark, GJERESI=360, HAP='#burger' (prek para fotos), LEVIZ=900 (px poshtë)
import {chromium, devices} from '@playwright/test';
import {mkdirSync} from 'node:fs';
const [out, ...paths] = process.argv.slice(2), base = process.env.BASE || 'http://localhost:5520', mobile = process.env.PAJISJA !== 'desktop';
mkdirSync(out, {recursive:true});
const size = Number(process.env.GJERESI) || 0;
const b = await chromium.launch({channel:'chrome'}), ctx = await b.newContext({...(mobile ? devices['Pixel 7'] : {viewport:{width:1440, height:900}}), serviceWorkers:'block', deviceScaleFactor:1, ...(size ? {viewport:{width:size, height:size < 600 ? 740 : 1024}} : {})});
if (process.env.TEMA) await ctx.addInitScript(tema => localStorage.setItem('vk_theme', tema), process.env.TEMA);
await Promise.all(paths.map(async path => {
  const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/net::/.test(m.text())) errors.push(m.text()); });
  await p.goto(base + path); await p.waitForTimeout(Number(process.env.PRIT || 2500));
  if (process.env.LEVIZ) { await p.evaluate(y => scrollTo({top:y, behavior:'instant'}), Number(process.env.LEVIZ)); await p.waitForTimeout(700); }
  if (process.env.HAP) for (const sel of process.env.HAP.split('|')) { await p.locator(sel).first().click(); await p.waitForTimeout(900); }
  const name = (path.replace(/\W+/g, '_') || '_') + (size || (mobile ? '-m' : '-d')) + (process.env.TEMA ? '-' + process.env.TEMA : '') + '.png'; await p.screenshot({path:`${out}/${name}`, fullPage:!!process.env.PLOTE});
  console.log(name, errors.length ? errors : 'pa gabime');
}));
await b.close();
