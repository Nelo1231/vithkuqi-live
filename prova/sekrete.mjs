// Kërkon çelësa, fjalëkalime dhe të dhëna private. Shkruan vetëm llojin dhe vendin, kurrë vlerën.
// Rregullat e gatshme të secretlint nuk janë të instaluara, ndaj lista është këtu.
import {readFileSync, statSync} from 'node:fs';
import {extname} from 'node:path';
import vm from 'node:vm';
import {PUBLIC, files, report, root} from './vegla.mjs';

const SECRETS = {
  'token GitHub':/\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/g,
  'çelës AWS':/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  'çelës privat':/-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g,
  'çelës Google':/\bAIza[\w-]{35}\b|\bya29\.[\w-]{30,}/g,
  'token Slack':/\bxox[abeoprs]-[\w-]{20,}/g,
  'çelës pagese ose AI':/\b(?:sk|rk)_live_[A-Za-z0-9]{16,}|\bsk-(?:ant|proj)-[\w-]{20,}/g,
  'token Instagram/Facebook':/(?<![A-Za-z0-9+/=])(?:IGQ|EAA)[A-Za-z0-9]{60,400}(?![A-Za-z0-9+/=])/g,
  'token JWT':/\beyJ[\w-]{15,}\.eyJ[\w-]{15,}\.[\w-]{15,}/g,
  'fjalëkalim në adresë':/\bhttps?:\/\/[^\s/:@'"`<>${}]+:[^\s/@'"`<>${}]+@/g,
  'gjurmë e fjalëkalimit':/["']?(?:admin|recovery)Hash["']?\s*[:=]\s*["'][^"']{16,}["']/g,
  'fjalëkalim i shkruar':/\b(?:password|passwd|fjal[eë]kalim\w*|api_?key|client_?secret|access_?token)["']?\s*[:=]\s*["'](?!(?:new|current)-password)[^"'\s${}]{10,}["']/gi
};
const PRIVATE = {
  'email':/\b[\w.+-]{2,}@(?!example\.|localhost)[a-z\d-]+(?:\.[a-z\d-]+)*\.(?:com|org|net|al|eu|gr|ro|it|de|us|io|co)\b/gi,
  'telefon':/(?:\+355|\b00355|\b0)[\s./-]?6[6-9](?:[\s./-]?\d){7}\b|\btel:\+?\d{7,}/g
};
// Kodi i palëve të treta ka email-et e autorëve të vet te licencat.
const VENDOR = /(?:\.min\.js|assets\/(?:leaflet|vendor)\/|package-lock\.json)/, TEXT = new Set(['.js','.mjs','.cjs','.json','.jsonc','.html','.css','.svg','.md','.txt','.xml','.yml','.yaml','.toml','.py','.sql','.webmanifest','.sh','.ps1','.env','']);
// Shembujt udhëzues te mesazhet: domeni shembull.com dhe numri që mbaron me 000 0000.
const example = value => /@shembull\.com/.test(value) || /^(?:\+355|0) ?6\d 000 0000\b/.test(value);
const found = [], notes = [], all = files(); let read = 0;
for (const file of all) {
  if (!TEXT.has(extname(file).toLowerCase()) || /(^|\/)\.env/.test(file) && found.push(file + '  skedar .env në depo')) continue;
  let text; try { if (statSync(root + file).size > 12e6) continue; text = readFileSync(root + file, 'utf8'); } catch { continue; }
  if (text.includes('\0')) continue; read++;
  const scan = rules => { for (const [kind, re] of Object.entries(rules)) for (const m of text.matchAll(re)) if (!example(m[0] + text.slice(m.index + m[0].length, m.index + m[0].length + 12))) found.push(`${file}:${text.slice(0, m.index).split('\n').length}  ${kind}`); };
  scan(SECRETS); if (PUBLIC.test(file) && !VENDOR.test(file) && !/\.bundle\./.test(file)) scan(PRIVATE);
}
// Zërat privatë, drafte ose me datë të ardhshme nuk duhet të shkojnë fare te vizitori.
const box = {window:{}}; vm.createContext(box); vm.runInContext(readFileSync(root + 'assets/js/data.js', 'utf8'), box);
const {settings = {}, ...rows} = box.window.VK_DATA, closed = status => ['Fshehur','Së shpejti'].includes(status);
const later = row => row.publishAt && Date.parse(row.publishAt) > Date.now();
for (const [kind, list] of Object.entries(rows)) if (Array.isArray(list)) for (const row of list) if (row && (row.private || row.draft || row.prit || row.visibility && row.visibility !== 'Publikuar' || later(row))) found.push(`assets/js/data.js  ${kind}: zë privat ose draft (${row.id})`);
const SECTION = {diaspora:settings.section_diaspora, words:settings.section_fjalori, museumRooms:settings.museumStatus, forum:settings.forumStatus || 'Fshehur'};
for (const [kind, status] of Object.entries(SECTION)) if (closed(status) && rows[kind]?.length) notes.push(`assets/js/data.js  ${kind}: ${rows[kind].length} zëra publikë të një seksioni «${status}»`);
// Zërat e seksioneve të mbyllura i vendos administratori: vërejtje, jo gabim.
for (const line of notes) console.log('  vërejtje: ' + line);
report('sekrete', [...new Set(found)], read + ' skedarë teksti');
