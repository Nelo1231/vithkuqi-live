const USER = 'vithkuqi___';
// Keep our own captions, including geographic hashtags. Exclude Visit Vithkuqi
// creator/credit/collaboration records before deriving any public gallery or share route.
export const excludedVisitIds=new Set(['DfP4B0kDXKA']);
const identity=value=>String(typeof value==='object'&&value!==null?(value.username||value.name||value.handle||''):value||'')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const visitIdentity=value=>/^visitvithkuqi?$/.test(identity(value));
const creditedVisit=value=>String(value||'').split(/\r?\n/).some(line=>
  /^(?:\s*(?:📷|📸|🎥|📹|©)\s*|\s*(?:foto(?:\s+nga)?|photo(?:\s*by)?|video(?:\s+nga)?|burimi|autor[ëi]sia|credit(?:s)?)\s*[:\-–—]?\s*)@?visit[\s._-]*vithkuqi?\b/i.test(line));
export function externalVisit(p,o={}){
  return excludedVisitIds.has(String(p.id))||
    [p.burimi,p.source,p.author,p.username,p.owner,p.creator,o.citimi].some(visitIdentity)||
    [...(Array.isArray(p.coauthors)?p.coauthors:[]),...(Array.isArray(o.coauthors)?o.coauthors:[])].some(visitIdentity)||
    [p.tekst,p.caption,o.caption,o.citimi].some(creditedVisit)||
    /^https?:\/\/(?:www\.)?instagram\.com\/visit[._-]*vithkuqi?\//i.test(p.url||'');
}
const ownPost=p=>p?.lloji==='ig'&&p.imja===true&&p.burimi==='@'+USER&&!externalVisit(p);
const FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username,children.limit(20){id,media_type,media_url,thumbnail_url}';

function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export function normalizePost(p) {
  if (!p || (p.username && p.username.toLowerCase() !== USER)) return null;
  let link;
  try { link = new URL(p.permalink); } catch { return null; }
  if (link.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(link.hostname)) return null;
  const match = link.pathname.match(/^\/(?:vithkuqi___\/)?(?:p|reel|reels|tv)\/([\w-]+)\/?$/i);
  const ms = Date.parse(p.timestamp);
  if (!match || !Number.isFinite(ms) || externalVisit({...p,id:match[1]})) return null;
  const children = p.media_type === 'CAROUSEL_ALBUM' ? p.children?.data : [p];
  if (!Array.isArray(children) || !children.length || p.children?.paging?.next) return null;
  const media = children.map(c => {
    const vid = c.media_type === 'VIDEO';
    const src = httpsUrl(c.media_url);
    const thumb = vid ? httpsUrl(c.thumbnail_url) : src;
    return { t: vid ? 'vid' : 'img', s: thumb, v: vid ? src : '' };
  });
  if (media.some(m => !m.s || (m.t === 'vid' && !m.v))) return null;
  const d = new Date(ms);
  const date = [d.getUTCDate(), d.getUTCMonth() + 1].map(n => String(n).padStart(2, '0')).join('.') + '.' + d.getUTCFullYear();
  const video = media.some(m => m.t === 'vid');
  return {
    id: match[1], imja: true, lloji: 'ig', burimi: '@' + USER,
    data: date, ts: Math.floor(ms / 1000), tekst: String(p.caption || ''),
    foto: media[0].s, mini: media[0].s, video, url: link.href,
    prit: false, m: media, ...(media.length > 1 ? { galeri: media.map(m => m.s) } : {}),
    category: 'Peizazhe', topics: ['Peizazhe']
  };
}

async function graph(path, token, fields, after) {
  const url = new URL('https://graph.instagram.com/' + path);
  url.searchParams.set('fields', fields);
  if (after) url.searchParams.set('after', after);
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('Instagram unavailable');
  const body = await r.json();
  if (body.error) throw new Error('Instagram unavailable');
  return body;
}

export async function posts(request, env, baseResponse, ctx, refresh=false) {
  const hidden = new Set(String(env.IG_HIDDEN || '').split(',').map(s => s.trim()).filter(Boolean));
  const json = data => Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
  let base;
  try {
    base = await baseResponse.clone().json();
    if (!Array.isArray(base)) throw new Error();
  } catch { return baseResponse; }
  base = base.filter(p => p && !hidden.has(p.id) && ownPost(p));
  const since = Date.parse(env.IG_SINCE || '');
  if (!env.IG_TOKEN || !Number.isFinite(since)) return json(base);
  try {
    // Cache only normalized public data. The key contains a digest, never the token.
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.IG_TOKEN + ':' + since));
    const key = new Request(new URL('/__ig_cache/' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join(''), request.url));
    const cache = env.IG_FEED ? null : globalThis.caches?.default;
    let fresh;
    try { const hit = await cache?.match(key); if (hit) fresh = await hit.json(); } catch {}
    const feedKey='posts:'+new URL(key.url).pathname.split('/').pop();
    if(env.IG_FEED&&!refresh){
      try{fresh=await env.IG_FEED.get(feedKey,'json')}catch{}
    }
    if (!Array.isArray(fresh)) {
      const me = await graph('me', env.IG_TOKEN, 'id,username');
      if (String(me.username || '').toLowerCase() !== USER) throw new Error('Account mismatch');
      fresh = [];
      let after;
      const cursors = new Set();
      // Bound requests per invocation. Fail closed if the window exceeds the limit.
      for (let page = 0; ; page++) {
        const result = await graph('me/media', env.IG_TOKEN, FIELDS, after);
        if (!Array.isArray(result.data)) throw new Error('Invalid response');
        let older = false;
        for (const p of result.data) {
          const time = Date.parse(p.timestamp);
          if (Number.isFinite(time) && time < since) { older = true; continue; }
          if (!p.username || p.username.toLowerCase() === USER) {
            const post = normalizePost(p);
            if (post && time >= since) fresh.push(post);
          }
        }
        if (older || !result.paging?.next) break;
        after = result.paging?.cursors?.after;
        if (!after || cursors.has(after) || page >= 9) throw new Error('Pagination incomplete');
        cursors.add(after);
      }
      if(env.IG_FEED){
        await env.IG_FEED.put(feedKey,JSON.stringify(fresh),{expirationTtl:900});
      }
      if (cache) {
        const entry = Response.json(fresh, { headers: { 'Cache-Control': 'public, max-age=180' } });
        const put = cache.put(key, entry).catch(() => {});
        if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
      }
    }
    const seen = new Set(base.map(p => p.id));
    const additions = fresh.filter(p => {
      if (!ownPost(p) || hidden.has(p.id) || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
    return json([...additions, ...base].sort((a, b) => (b.ts || 0) - (a.ts || 0)));
  } catch { if(refresh)throw Error('Instagram sync failed');return json(base); }
}
