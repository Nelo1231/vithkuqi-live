export const STATS_SCHEMA = `CREATE TABLE IF NOT EXISTS post_stats (
  id TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  reads INTEGER NOT NULL DEFAULT 0
)`;

const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id);
const reply = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});

export async function stats(request, env) {
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'POST') return reply({ error: 'Method' }, 405);
  let id = url.searchParams.get('id'), event;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin ||
        (request.headers.has('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site') !== 'same-origin'))
      return reply({ error: 'Origin' }, 403);
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))
      return reply({ error: 'Content type' }, 415);
    try {
      const reader = request.body?.getReader();
      if (!reader) throw new Error();
      let size = 0, chunks = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 512) { await reader.cancel(); return reply({ error: 'Too large' }, 413); }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      const body = JSON.parse(new TextDecoder().decode(bytes));
      id = body.id; event = body.event;
    } catch { return reply({ error: 'Invalid JSON' }, 400); }
    if (event !== 'view' && event !== 'read') return reply({ error: 'Event' }, 400);
  }
  if (!validId(id)) return reply({ error: 'ID' }, 400);
  if (!env.DB) return reply({ error: 'Unavailable' }, 503);
  try {
    if (event) {
      const column = event === 'view' ? 'views' : 'reads';
      await env.DB.prepare(`INSERT INTO post_stats (id, ${column}) VALUES (?, 1)
        ON CONFLICT(id) DO UPDATE SET ${column} = ${column} + 1`).bind(id).run();
    }
    const row = await env.DB.prepare('SELECT views, reads FROM post_stats WHERE id = ?').bind(id).first();
    return reply({ id, views: row?.views || 0, reads: row?.reads || 0 });
  } catch { return reply({ error: 'Unavailable' }, 503); }
}
