// Të gjitha kontrollet e shpejta me një komandë: bundle-t, sekretet, HTML-ja dhe lidhjet.
import {spawnSync} from 'node:child_process';
import {root, serve} from './vegla.mjs';
const failed = [];
const run = (name, args, env = {}) => { const out = spawnSync(process.execPath, args, {cwd:root, stdio:'inherit', env:{...process.env, ...env}}); if (out.status) failed.push(name); };
run('bundle', ['cloudflare/bashko.mjs', '--kontrollo']);
run('sekrete', ['prova/sekrete.mjs']);
await serve(async BASE => { run('html', ['prova/html.mjs'], {BASE}); run('lidhje', ['prova/lidhje.mjs'], {BASE}); });
console.log(failed.length ? 'Kërkojnë vëmendje: ' + failed.join(', ') : 'Gjithçka në rregull.');
process.exitCode = failed.length ? 1 : 0;
