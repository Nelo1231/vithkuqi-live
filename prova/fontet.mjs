// Kopjon fontet nga Fontsource te assets/fonts/ dhe shkruan assets/css/fontet.css. Asnjë kërkesë te Google Fonts.
//   node fontet.mjs
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..'), out = join(root, 'assets/fonts'); mkdirSync(out, {recursive:true});
// emri në faqe, paketa, skedari CSS i saj, pjesët që na duhen
const FONTS = [
  ['Fraunces', 'fraunces', 'opsz.css', ['latin', 'latin-ext']],
  ['Fraunces', 'fraunces', 'opsz-italic.css', ['latin', 'latin-ext']],
  ['Manrope', 'manrope', 'index.css', ['latin', 'latin-ext']],
  ['Noto Sans Vithkuqi', 'noto-sans-vithkuqi', 'index.css', ['vithkuqi']]
];
const rules = [], versions = [];
for (const [family, name, sheet, subsets] of FONTS) {
  const base = join(here, 'node_modules/@fontsource-variable', name), {version, license} = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8'));
  versions.push(`${family} ${version} (${license})`); copyFileSync(join(base, 'LICENSE'), join(out, name + '.LICENSE.txt'));
  for (const block of readFileSync(join(base, sheet), 'utf8').match(/@font-face\s*{[^}]+}/g)) {
    const file = /files\/([\w-]+\.woff2)/.exec(block)[1], subset = file.slice(name.length + 1).replace(/-(?:opsz|wght)-(?:normal|italic)\.woff2$/, '');
    if (!subsets.includes(subset)) continue;
    const get = key => new RegExp(key + ':\\s*([^;]+);').exec(block)[1].trim(), style = get('font-style');
    // Versioni është në emër, ndaj skedari ruhet përgjithmonë në telefon.
    const target = `${name}-${version}-${subset}${style === 'italic' ? '-italic' : ''}.woff2`;
    copyFileSync(join(base, 'files', file), join(out, target));
    rules.push(`@font-face{font-family:"${family}";font-style:${style};font-weight:${get('font-weight')};font-display:swap;src:url("../fonts/${target}") format("woff2");unicode-range:${get('unicode-range')}}`);
  }
}
// Fontet e telefonit marrin përmasat e fontit të faqes, që teksti të mos lëvizë kur vijnë të vërtetat.
rules.push(
  '@font-face{font-family:"Fraunces Rezerve";src:local("Georgia"),local("Noto Serif"),local("Times New Roman");size-adjust:103%;ascent-override:95%;descent-override:25%;line-gap-override:0%}',
  '@font-face{font-family:"Manrope Rezerve";src:local("Arial"),local("Roboto"),local("Helvetica");size-adjust:104%;ascent-override:102%;descent-override:29%;line-gap-override:0%}');
writeFileSync(join(root, 'assets/css/fontet.css'), `/* Krijohet nga prova/fontet.mjs · ${[...new Set(versions)].join(' · ')} */\n${rules.join('\n')}\n`);
console.log(rules.length, 'rregulla fonti');
