// GitHub i rremë për provat e panelit. Asnjë kërkesë nuk del nga shfletuesi i provës: tokeni, kodi dhe depoja krijohen
// këtu, vlejnë vetëm për këtë kontekst dhe nuk shtypen askund. Emri i hyrjes lexohet nga admin.js, që të mos ketë kopje.
import {createHash, randomBytes, randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, ready} from './ndihme.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const REPO = '/repos/Nelo1231/vithkuqi-live';
const sha = body => createHash('sha1').update(body).digest('hex');
const nameOf = () => /ADMIN_NAME\s*=\s*'(\S+) ([^']+)'/.exec(readFileSync(root + 'assets/js/admin.js', 'utf8')).slice(1);

// Një identitet i ri për çdo provë.
export const identity = () => { const [first, last] = nameOf(); return {first, last, pin:String(randomInt(0, 1e6)).padStart(6, '0'), token:'prove-' + randomBytes(18).toString('hex')}; };

// Me një seksion të fshehur ose muzeun "Së shpejti", botimi pa arkivin privat ndalet gjithmonë. Këtu hapen të gjitha.
const visible = data => { for (const key of Object.keys(data.settings)) if (key.startsWith('section_')) data.settings[key] = 'Publikuar'; data.settings.museumStatus = 'Publikuar'; return data; };
const parse = text => JSON.parse(text.slice(text.indexOf('window.VK_DATA =') + 16).trim().replace(/;\s*$/, ''));

// Një depo e vogël: skedarët, blob-et, pemët dhe degën main i mban në memorie.
function depot(name, secret, push) {
  const files = new Map(), blobs = new Map(), trees = new Map(), commits = new Map();
  const put = (path, body) => { const buffer = Buffer.from(body), id = sha(buffer); files.set(path, id); blobs.set(id, buffer); };
  const repo = {files, trees, commits, put, head:sha('fillimi ' + name), published:0, text:path => blobs.get(files.get(path))?.toString()};
  repo.answer = (method, rest, body) => {
    if (method === 'GET') {
      if (!rest) return [200, {full_name:'Nelo1231/' + name, private:secret, permissions:{push}}];
      if (rest === '/git/ref/heads/main') return [200, {object:{sha:repo.head}}];
      if (rest.startsWith('/git/commits/')) return [200, {tree:{sha:sha('pema' + repo.head)}}];
      if (rest.startsWith('/git/trees/')) return [200, {truncated:false, tree:[...files].map(([path, id]) => ({path, sha:id, type:'blob'}))}];
      const path = decodeURIComponent(rest.slice(10)), id = rest.startsWith('/git/blobs/') ? rest.slice(11) : rest.startsWith('/contents/') ? files.get(path) : '', blob = blobs.get(id);
      if (!id || !blob && rest.startsWith('/git/')) return [404];
      return [200, {sha:id, ...(blob?.length < 1e6 || rest.startsWith('/git/') ? {encoding:'base64', content:blob.toString('base64')} : {encoding:'none', content:''})}];
    }
    if (method === 'POST' && rest === '/git/blobs') { const buffer = Buffer.from(body.content, body.encoding === 'base64' ? 'base64' : 'utf8'), id = sha(buffer); blobs.set(id, buffer); return [201, {sha:id}]; }
    if (method === 'POST' && rest === '/git/trees') { const id = sha('pema' + JSON.stringify(body)); trees.set(id, body.tree); return [201, {sha:id}]; }
    if (method === 'POST' && rest === '/git/commits') { const id = sha('commit' + JSON.stringify(body)); commits.set(id, body); return [201, {sha:id}]; }
    if (method === 'PUT' && rest.startsWith('/contents/')) { if (body.sha !== files.get(rest.slice(10))) return [409]; repo.put(rest.slice(10), Buffer.from(body.content, 'base64')); return [200, {content:{sha:files.get(rest.slice(10))}}]; }
    if (method === 'PATCH' && rest === '/git/refs/heads/main') {
      for (const row of trees.get(commits.get(body.sha).tree)) row.sha ? files.set(row.path, row.sha) : files.delete(row.path);
      repo.head = body.sha; repo.published++; return [200, {object:{sha:repo.head}}];
    }
    return [404];
  };
  return repo;
}

// edit ndryshon të dhënat e provës: i njëjti data.js shërbehet edhe te faqja edhe te depoja.
export async function fakeGitHub(page, me, {push = true, edit = visible} = {}) {
  const live = depot('vithkuqi-live', false, push), vault = depot('vithkuqi-privat', true, push), log = [];
  for (const path of ['data/postime.json', 'data/materiale.json', 'data/evetari.json']) live.put(path, readFileSync(root + path));
  live.put('assets/js/data.js', `window.VK_DATA = ${JSON.stringify(edit(parse(readFileSync(root + 'assets/js/data.js', 'utf8'))))};\n`);
  vault.put('forumi.json', '{"version":1,"threads":[]}');
  await page.route(/\/assets\/js\/data\.js(?:\?|$)/, r => r.fulfill({contentType:'text/javascript; charset=utf-8', body:live.text('assets/js/data.js')}));
  const hub = {live, vault, log, fail:null, data:() => parse(live.text('assets/js/data.js')), writes:() => log.filter(x => x.method !== 'GET').map(x => x.method + ' ' + x.path)};
  await page.route(url => url.host === 'api.github.com', async route => {
    const request = route.request(), method = request.method(), path = new URL(request.url()).pathname;
    const send = (status, body = {}) => route.fulfill({status, contentType:'application/json', headers:{'access-control-allow-origin':'*', 'access-control-allow-headers':'*', 'access-control-allow-methods':'*'}, body:JSON.stringify(body)});
    if (method === 'OPTIONS') return send(204);
    const body = request.postDataJSON(), [, name, rest] = /^\/repos\/Nelo1231\/([\w-]+)(.*)$/.exec(path) || [];
    log.push({method, path, body});
    if (request.headers().authorization !== 'Bearer ' + me.token) return send(401, {message:'Bad credentials'});
    const repo = {'vithkuqi-live':live, 'vithkuqi-privat':vault}[name], broken = hub.fail?.(method, rest, name);
    if (!repo || broken) return send(broken || 404, {message:'Prova e ndaloi'});
    return send(...repo.answer(method, rest, body));
  });
  return hub;
}

export const admin = page => page.locator('#admin');
export async function openLogin(page, path = '/') {
  await page.goto(path + '#admin'); await ready(page);
  await expect(page.locator('#admLogin')).toBeVisible({timeout:15000});
}
export async function fill(page, me, vault = false) {
  const form = page.locator('#admLogin');
  if (vault) { await form.locator('summary').click(); await form.locator('[name="vault"]').check(); }
  for (const [name, value] of [['first', me.first], ['last', me.last], ['pin', me.pin], ['repeatPin', me.repeatPin ?? me.pin], ['t', me.token]]) await form.locator(`[name="${name}"]`).fill(value);
  await form.locator('button.btn').click();
}
export async function signIn(page, me, path = '/', vault = false) {
  await openLogin(page, path); await fill(page, me, vault);
  await expect(page.locator('body')).toHaveClass(/is-admin/, {timeout:15000});
}
export async function tab(page, name) {
  if (!await admin(page).evaluate(el => el.classList.contains('open'))) await page.locator('#vkAdminBar [data-act="panel"]').click();
  await admin(page).locator(`.adm-side [data-tab="${name}"]`).click();
  await expect(admin(page).locator('#admMain .adm-bar h2')).toBeVisible();
}
