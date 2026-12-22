const json = (data, status = 200) => Response.json(data, {status, headers: {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail = (status, error) => json({error}, status);
const types = new Set(['forum','pyetje','debat']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const enc = new TextEncoder();
async function authorized(request, env) {
  if (!env.FORUM_ADMIN_TOKEN || env.FORUM_ADMIN_TOKEN.length < 32) return false;
  const supplied = request.headers.get('Authorization') || '';
  const [a,b] = await Promise.all(['Bearer '+env.FORUM_ADMIN_TOKEN,supplied].map(s => crypto.subtle.digest('SHA-256',enc.encode(s))));
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i=0;i<x.length;i++) diff |= x[i]^y[i];
  return diff === 0;
}
async function readBody(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) throw Error('content');
  if (Number(request.headers.get('Content-Length') || 0) > 16384) throw Error('content');
  const reader = request.body?.getReader();
  if (!reader) throw Error('content');
  let size=0, chunks=[];
  while (true) {
    const {done,value}=await reader.read();
    if (done) break;
    size+=value.length;
    if (size>16384) { await reader.cancel(); throw Error('content'); }
    chunks.push(value);
  }
  const bytes=new Uint8Array(size);
  let offset=0;
  for (const c of chunks) { bytes.set(c,offset); offset+=c.length; }
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('content');
  return data;
}
function field(value, max) {
  if (typeof value !== 'string') return '';
  const s=value.trim();
  return s.length && s.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s) ? s : '';
}
async function rate(request, env) {
  if (!env.FORUM_RATE_KEY || env.FORUM_RATE_KEY.length<32) return false;
  const ip=request.headers.get('CF-Connecting-IP');
  if (!ip) return false;
  const key=await crypto.subtle.importKey('raw',enc.encode(env.FORUM_RATE_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const hash=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(ip))),b=>b.toString(16).padStart(2,'0')).join('');
  const window=Math.floor(Date.now()/600000);
  const row=await env.DB.prepare('INSERT INTO forum_rate (ip_hash, bucket, count) VALUES (?, ?, 1) ON CONFLICT(ip_hash,bucket) DO UPDATE SET count=count+1 RETURNING count').bind(hash,window).first();
  return row && row.count<=5;
}
export async function forum(request, env) {
  const path=new URL(request.url).pathname.replace(/\/$/,'');
  const enabled=env.FORUM_ENABLED==='true';
  if (path==='/api/forum' && request.method==='GET' && !enabled) return json({enabled:false,threads:[]});
  if (!enabled) return fail(404,'Forum unavailable');
  if (!env.DB) return fail(503,'Forum unavailable');
  try {
    if (path==='/api/forum' && request.method==='GET') {
      const rows=await env.DB.prepare("SELECT id,kind,parent_id,type,title,author,body,created FROM forum_entries WHERE status='approved' ORDER BY created DESC LIMIT 1000").all();
      const items=rows.results || [];
      const threads=items.filter(r=>r.kind==='thread').slice(0,100).map(r=>({id:r.id,type:r.type,title:r.title,author:r.author,body:r.body,date:r.created.slice(0,10),replies:[],yes:0,no:0}));
      const byId=new Map(threads.map(t=>[t.id,t]));
      for (const r of items.filter(r=>r.kind==='reply').reverse()) {
        const t=byId.get(r.parent_id);
        if(t) t.replies.push({id:r.id,author:r.author,body:r.body,date:r.created.slice(0,10)});
      }
      return json({enabled:true,threads});
    }
    if (path==='/api/forum/pending' || path==='/api/forum/moderate') {
      if (!await authorized(request,env)) return fail(401,'Unauthorized');
      if (path.endsWith('/pending') && request.method==='GET') {
        const r=await env.DB.prepare("SELECT * FROM forum_entries WHERE status='pending' ORDER BY created ASC LIMIT 200").all();
        return json({entries:r.results || []});
      }
      if (path.endsWith('/moderate') && request.method==='POST') {
        let data; try {data=await readBody(request);} catch {return fail(400,'Invalid JSON');}
        if (!uuid.test(data.id || '') || !['approve','reject'].includes(data.action)) return fail(400,'Invalid moderation');
        const q=data.action==='approve'
          ? "UPDATE forum_entries SET status='approved' WHERE id=? AND status='pending' AND (kind='thread' OR EXISTS (SELECT 1 FROM forum_entries p WHERE p.id=forum_entries.parent_id AND p.kind='thread' AND p.status='approved'))"
          : "DELETE FROM forum_entries WHERE id=? AND status='pending'";
        const r=await env.DB.prepare(q).bind(data.id).run();
        return r.meta?.changes ? json({ok:true}) : fail(409,'Entry unavailable');
      }
      return fail(405,'Method not allowed');
    }
    const reply=path.match(/^\/api\/forum\/threads\/([^/]+)\/replies$/);
    if (request.method!=='POST' || (path!=='/api/forum/threads' && !reply)) return fail(404,'Not found');
    if (!env.FORUM_RATE_KEY || env.FORUM_RATE_KEY.length<32) return fail(503,'Submissions unavailable');
    if (!await rate(request,env)) return fail(429,'Too many submissions');
    let data; try {data=await readBody(request);} catch {return fail(400,'Invalid JSON');}
    const author=field(data.author,80), body=field(data.body,4000);
    if (!author || !body) return fail(400,'Invalid author or body');
    const id=crypto.randomUUID(), created=new Date().toISOString();
    if (reply) {
      if (!uuid.test(reply[1])) return fail(404,'Thread unavailable');
      const r=await env.DB.prepare("INSERT INTO forum_entries (id,kind,parent_id,type,title,author,body,created,status) SELECT ?,'reply',id,'','',?,?,?,'pending' FROM forum_entries WHERE id=? AND kind='thread' AND status='approved'").bind(id,author,body,created,reply[1]).run();
      if (!r.meta?.changes) return fail(404,'Thread unavailable');
    } else {
      const title=field(data.title,160);
      if (!title || !types.has(data.type)) return fail(400,'Invalid title or type');
      await env.DB.prepare("INSERT INTO forum_entries (id,kind,parent_id,type,title,author,body,created,status) VALUES (?,'thread',NULL,?,?,?,?,?,'pending')").bind(id,data.type,title,author,body,created).run();
    }
    return json({id,status:'pending'},202);
  } catch { return fail(503,'Forum unavailable'); }
}
