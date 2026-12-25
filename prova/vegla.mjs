// Pjesët e përbashkëta të veglave: skedarët e depos dhe serveri i provës.
import {execFileSync, spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
export const root = fileURLToPath(new URL('../', import.meta.url));
export const PUBLIC = /^(?:assets\/|data\/|materiale\/|media\/|kishat\/|(?:index|harta|fiset|404)\.html$|manifest\.webmanifest$|sw\.js$|robots\.txt$|sitemap\.xml$)/;
const list = (...args) => execFileSync('git', ['ls-files', '-z', ...args], {cwd:root, encoding:'utf8', maxBuffer:1 << 26}).split('\0').filter(Boolean);
export const tracked = () => list();
export const files = () => [...new Set(list('--cached', '--others', '--exclude-standard'))];
// BASE=http://localhost:5520 përdor një server të hapur; përndryshe hapet një i përkohshëm te PORT.
export async function serve(work) {
  if (process.env.BASE) return work(process.env.BASE);
  const port = process.env.PORT || '5519', base = 'http://localhost:' + port;
  const child = spawn(process.execPath, [fileURLToPath(new URL('server.mjs', import.meta.url))], {env:{...process.env, PORT:port}, stdio:['ignore', 'pipe', 'inherit']});
  try {
    await new Promise((done, stop) => { child.stdout.once('data', done); child.once('exit', code => stop(Error('Serveri i provës u mbyll: ' + code))); });
    return await work(base);
  } finally { child.kill(); }
}
export const report = (name, problems, checked) => {
  for (const line of problems) console.log('  ' + line);
  console.log(`${problems.length ? '✗' : '✓'} ${name}: ${problems.length} gjetje, ${checked}`);
  if (problems.length) process.exitCode = 1;
};
