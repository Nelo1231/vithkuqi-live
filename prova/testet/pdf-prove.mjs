// PDF i vogël i shkruar me dorë: çdo faqe është një listë rreshtash. Shkronjat ë dhe ç janë në WinAnsi (latin1).
export function pdf(pages) {
  const parts = ['%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'], at = [];
  let size = parts[0].length;
  const add = text => { parts.push(text); size += text.length; };
  const object = (n, body) => { at[n] = size; add(`${n} 0 obj\n${body}\nendobj\n`); };
  const safe = text => text.replace(/[\\()]/g, '\\$&');
  object(1, '<</Type/Catalog/Pages 2 0 R>>');
  object(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => 4 + i * 2 + ' 0 R').join(' ')}]>>`);
  object(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
  pages.forEach((lines, i) => {
    const flow = `BT /F1 16 Tf 24 TL 60 770 Td ${lines.map(line => `(${safe(line)}) Tj T*`).join(' ')} ET`;
    object(4 + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${5 + i * 2} 0 R>>`);
    object(5 + i * 2, `<</Length ${flow.length}>>\nstream\n${flow}\nendstream`);
  });
  const start = size, count = at.length;
  add(`xref\n0 ${count}\n0000000000 65535 f \n${at.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${count}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  return Buffer.from(parts.join(''), 'latin1');
}
// 12 faqe; "Vëllazëria" gjendet në faqet 2, 5 dhe 9, "çezma" vetëm në faqen 11.
export const sample = () => pdf(Array.from({length:12}, (_, i) => {
  const n = i + 1, lines = [`Dokument prove, faqja ${n}`, 'Rresht i zakonshëm për zgjedhjen e tekstit.'];
  if ([2, 5, 9].includes(n)) lines.push('Vëllazëria e fshatit u mblodh këtu.');
  if (n === 11) lines.push('Uji vinte nga çezma e vjetër.');
  return lines;
}));
