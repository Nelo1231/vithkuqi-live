// Lighthouse për faqet kryesore. Përdorim: node lighthouse.mjs <emri> [url-bazë]; rezultati shkruhet te rezultate/<emri>.json
import {mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import lighthouse from 'lighthouse';

const label = process.argv[2] || 'matje', base = process.argv[3] || 'http://localhost:5520';
const pages = (process.env.PAGES || '/,/?faqja=figurat,/?faqja=lajme,/harta,/fiset').split(',');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9300 + Math.floor(Math.random() * 500), profile = join(tmpdir(), 'vk-lh-' + port);
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', 'about:blank'], {stdio:'ignore'});
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break; } catch {} await new Promise(r => setTimeout(r, 250)); }
const rows = [];
try {
  for (const path of pages) {
    // Hapja e parë përgatit kartën grafike në profilin bosh. Lighthouse e pastron vetë cache-in e rrjetit para matjes.
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(base + path)}`, {method:'PUT'})).json(); await new Promise(r => setTimeout(r, 4000)); await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`);
    const {lhr} = await lighthouse(base + path, {port, output:'json', logLevel:'error', formFactor:'mobile', maxWaitForLoad:30000});
    const a = lhr.audits, n = id => a[id]?.numericValue, pct = id => Math.round((lhr.categories[id]?.score ?? 0) * 100);
    const row = {path, performance:pct('performance'), accessibility:pct('accessibility'), practices:pct('best-practices'), seo:pct('seo'),
      fcp:Math.round(n('first-contentful-paint')), lcp:Math.round(n('largest-contentful-paint')), tbt:Math.round(n('total-blocking-time')), cls:+(n('cumulative-layout-shift') || 0).toFixed(3),
      kb:Math.round(n('total-byte-weight') / 1024), requests:a['network-requests']?.details?.items?.length,
      failed:Object.values(a).filter(x => x.score !== null && x.score < .9 && !['informative','manual','notApplicable'].includes(x.scoreDisplayMode)).map(x => x.id)};
    rows.push(row); console.log(JSON.stringify(row));
    mkdirSync('rezultate', {recursive:true}); writeFileSync(`rezultate/${label}${path.replace(/\W+/g, '_')}.lhr.json`, JSON.stringify(lhr));
  }
} finally { browser.kill(); setTimeout(() => { try { rmSync(profile, {recursive:true, force:true}); } catch {} }, 500); }
writeFileSync(`rezultate/${label}.json`, JSON.stringify(rows, null, 1));
