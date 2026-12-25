// Kontrollon HTML-në ashtu siç e dërgon Worker-i: kreu, një figurë, harta, një lagje, fiset dhe faqja 404.
import {HtmlValidate} from 'html-validate';
import {report, serve} from './vegla.mjs';
const PAGES = ['/', '/figurat/naum-veqilharxhi', '/harta', '/lagjet/borisht', '/fiset', '/kjo-faqe-nuk-ekziston'];
const lint = new HtmlValidate({root:true, extends:['html-validate:recommended'], rules:{
  // Mënyra e shkrimit e këtyre faqeve, jo gabime: atribute të shkurtra, stile të vogla brenda, titull i gjatë i një zëri.
  'no-inline-style':'off', 'void-style':'off', 'no-trailing-whitespace':'off', 'attribute-boolean-style':'off', 'attribute-empty-style':'off', 'long-title':'off', 'no-raw-characters':'off', 'doctype-style':'off',
  // Butonat dhe fushat janë jashtë <form>, ku type nuk ndryshon asgjë. Fokusi te pjesët e fshehura matet në shfletues (aksesueshmeria.spec.mjs), sepse fshehja bëhet me CSS.
  'no-implicit-button-type':'off', 'no-implicit-input-type':'off', 'hidden-focusable':'off',
  // Skriptet janë të vetë faqes; CSP lejon vetëm 'self'.
  'require-sri':'off', 'prefer-native-element':'off', 'tel-non-breaking':'off'
}});
// Dy <main> që nuk shfaqen kurrë bashkë, dhe dy foto që marrin src vetëm kur hapet krahasimi.
const FINE = /#(?:familySoon|familyPrivate|nowView|thenView)$/;
await serve(async base => {
  const seen = new Map();
  for (const path of PAGES) {
    const reply = await fetch(base + path, {headers:{Accept:'text/html'}}), want = path.startsWith('/kjo') ? 404 : 200;
    if (reply.status !== want) seen.set(`${path} u përgjigj ${reply.status}`, [path]);
    const {results} = await lint.validateString(await reply.text());
    for (const m of results.flatMap(r => r.messages).filter(m => !FINE.test(m.selector || ''))) { const key = `${m.ruleId}: ${m.message} [${m.selector || ''}]`; if (!seen.has(key)) seen.set(key, []); seen.get(key).push(`${path}:${m.line}`); }
  }
  report('html', [...seen].map(([key, where]) => `${where[0]}${where.length > 1 ? ` (+${where.length - 1} faqe)` : ''}  ${key}`), PAGES.length + ' faqe');
});
