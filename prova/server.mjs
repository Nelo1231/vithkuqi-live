// Serveri i provës: ekzekuton vetë cloudflare/worker.mjs mbi skedarët e depos.
// Mediat mungojnë te klonet e pjesshme, ndaj merren nga VK_MEDIA (dosja kryesore e projektit).
import http from 'node:http';
import {createReadStream, existsSync, writeFileSync} from 'node:fs';
import {stat} from 'node:fs/promises';
import {dirname, extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Readable} from 'node:stream';
import {brotliCompressSync, constants} from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const extra = resolve(process.env.VK_MEDIA || join(root, '../../..'));
const port = Number(process.env.PORT || 5520);
const videos = join(root, 'cloudflare/videos.json');
if (!existsSync(videos)) writeFileSync(videos, '{}');
const worker = (await import('../cloudflare/worker.mjs')).default;

const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg',
  '.webp':'image/webp','.avif':'image/avif','.mp4':'video/mp4','.mp3':'audio/mpeg','.pdf':'application/pdf','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const PUBLIC = /^(?:assets\/|data\/|materiale\/|media\/|kishat\/|(?:index|harta|fiset|404)\.html$|manifest\.webmanifest$|sw\.js$)/;
const packed = new Map();

async function locate(path) {
  for (const base of /^(media|materiale)\//.test(path) ? [root, extra] : [root]) {
    const file = join(base, path);
    if (!file.startsWith(base)) continue;
    const info = await stat(file).catch(() => null);
    if (info?.isFile()) return {file, info};
  }
  return null;
}
// E njëjta sjellje si "assets" i Cloudflare: / -> index.html, /harta -> harta.html, /harta.html -> 307 /harta.
const assets = {async fetch(input) {
  const request = input instanceof Request ? input : new Request(input), url = new URL(request.url);
  let path = normalize(decodeURIComponent(url.pathname)).replaceAll('\\', '/').replace(/^\/+/, '');
  if (path === '' || path === '.') path = 'index.html';
  else if (/^(index|harta|fiset|404)\.html$/.test(path)) return new Response(null, {status:307, headers:{Location:(path === 'index.html' ? '/' : '/' + path.slice(0, -5)) + url.search}});
  else if (/^(harta|fiset|404)$/.test(path)) path += '.html';
  const hit = PUBLIC.test(path) && await locate(path);
  if (!hit) return new Response(null, {status:404});
  const etag = `"${hit.info.size.toString(16)}-${Math.trunc(hit.info.mtimeMs).toString(16)}"`;
  const headers = new Headers({'Content-Type':types[extname(path)] || 'application/octet-stream', ETag:etag, 'Cache-Control':'public, max-age=0, must-revalidate'});
  if (request.headers.get('if-none-match') === etag) return new Response(null, {status:304, headers});
  const size = hit.info.size, range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  let start = 0, end = size - 1, status = 200;
  if (range) { start = range[1] ? +range[1] : size - +range[2]; end = range[1] && range[2] ? Math.min(+range[2], end) : end; status = 206; headers.set('Content-Range', `bytes ${start}-${end}/${size}`); }
  headers.set('Content-Length', String(end - start + 1));
  return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(hit.file, {start, end})), {status, headers});
}};

http.createServer(async (req, res) => {
  try {
    const request = new Request(`http://${req.headers.host}${req.url}`, {method:req.method, headers:req.headers});
    const out = await worker.fetch(request, {ASSETS:assets, FORUM_ENABLED:'false'}, {waitUntil(p) { p?.catch?.(() => {}); }});
    const headers = Object.fromEntries(out.headers);
    // Cloudflare i dërgon tekstet të ngjeshura; pa këtë matjet do të ishin më të këqija se realiteti.
    if (out.status === 200 && out.body && /text|javascript|json|svg|xml/.test(headers['content-type'] || '') && /\bbr\b/.test(req.headers['accept-encoding'] || '')) {
      const key = req.url + (headers.etag || ''), body = Buffer.from(await out.arrayBuffer());
      let small = headers.etag && packed.get(key);
      if (!small) { small = brotliCompressSync(body, {params:{[constants.BROTLI_PARAM_QUALITY]:5}}); if (headers.etag) packed.set(key, small); }
      delete headers['content-length'];
      res.writeHead(200, {...headers, 'content-encoding':'br', vary:'Accept-Encoding', 'content-length':small.length});
      return res.end(small);
    }
    res.writeHead(out.status, headers);
    if (out.body) Readable.fromWeb(out.body).on('error', () => res.destroy()).pipe(res); else res.end();
  } catch (error) { console.error(req.url, error); if (!res.headersSent) res.writeHead(500); res.end(); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port + '  media: ' + extra));
