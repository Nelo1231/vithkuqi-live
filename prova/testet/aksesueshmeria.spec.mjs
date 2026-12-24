import AxeBuilder from '@axe-core/playwright';
import {test, expect, ready} from './ndihme.mjs';
const pages = (process.env.AXE_PAGES || '?|?faqja=figurat|?faqja=lajme|?faqja=artikuj|?faqja=materiale|?faqja=alfabeti|harta|fiset').split('|');
for (const path of pages) test('axe ' + path, async ({page}) => {
  await page.goto('/' + path); await ready(page); await page.waitForTimeout(1200);
  const {violations} = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const short = violations.map(v => `${v.impact} ${v.id} ×${v.nodes.length}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' , ')}`);
  if (short.length) console.log(path, short);
  expect(short).toEqual([]);
});
