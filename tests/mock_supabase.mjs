// Minimal in-memory stand-in for Supabase (PostgREST + Auth + Storage) used ONLY for local UI testing.
// It does NOT enforce RLS; real security is verified against the real project (see docs/SETUP_BANGLA.md).
import http from 'node:http';
import crypto from 'node:crypto';
const db = {}; const pk = { profile: 'id', site_settings: 'key' };
const files = new Map();
const USER = { id: '11111111-1111-1111-1111-111111111111', email: 'admin@test.dev', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
db.admin_users = [{ user_id: USER.id }];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = () => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'content-range' };
const send = (res, code, body, extra = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...cors, ...extra }); res.end(body === undefined ? '' : JSON.stringify(body)); };
const readBody = (req) => new Promise((r) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });
function filter(rows, params) {
  let out = rows.slice();
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k)) continue;
    const m = /^(eq|neq)\.(.*)$/.exec(v); if (!m) continue;
    out = out.filter((r) => (m[1] === 'eq') === (String(r[k]) === m[2]));
  }
  const ord = params.get('order'); if (ord) { const [c, d] = ord.split('.'); out.sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (d === 'desc' ? -1 : 1)); }
  if (params.get('limit')) out = out.slice(0, +params.get('limit'));
  return out;
}
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const p = url.pathname;
  if (req.method === 'OPTIONS') return send(res, 204);
  if (p === '/auth/v1/token') {
    const b = JSON.parse((await readBody(req)).toString() || '{}');
    if (b.email === 'admin@test.dev' && b.password === 'correct-horse') return send(res, 200, { access_token: jwt(), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user: USER });
    return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' });
  }
  if (p === '/auth/v1/user') return send(res, 200, USER);
  if (p === '/auth/v1/logout') return send(res, 204);
  if (p.startsWith('/storage/v1/object/media/') && req.method === 'POST') { files.set(decodeURIComponent(p.replace('/storage/v1/object/media/', '')), await readBody(req)); return send(res, 200, { Key: 'media/x' }); }
  if (p.startsWith('/storage/v1/object/public/media/')) { const f = files.get(decodeURIComponent(p.replace('/storage/v1/object/public/media/', ''))); res.writeHead(f ? 200 : 404, { ...cors, 'Content-Type': 'image/png' }); return res.end(f); }
  const m = /^\/rest\/v1\/(\w+)$/.exec(p);
  if (!m) return send(res, 404, { message: 'not found' });
  const t = m[1]; db[t] ||= []; const key = pk[t] || 'id'; const params = url.searchParams;
  const wantsObj = (req.headers.accept || '').includes('vnd.pgrst.object');
  const prefer = req.headers.prefer || '';
  if (req.method === 'GET' || req.method === 'HEAD') {
    const rows = filter(db[t], params);
    if (req.method === 'HEAD') return send(res, 200, undefined, { 'content-range': `0-0/${rows.length}` });
    if (wantsObj) return rows.length === 1 ? send(res, 200, rows[0]) : send(res, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${rows.length} rows` });
    return send(res, 200, rows, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` });
  }
  const body = JSON.parse((await readBody(req)).toString() || 'null');
  if (req.method === 'POST') {
    const arr = Array.isArray(body) ? body : [body]; const made = [];
    for (const r0 of arr) {
      const r = { ...r0 }; const now = new Date().toISOString();
      if (!r[key] && key === 'id') r.id = crypto.randomUUID();
      if (t !== 'profile' && t !== 'site_settings') { r.created_at ||= now; } r.updated_at = now;
      if (t === 'projects' && db[t].some((x) => x.slug === r.slug)) return send(res, 409, { code: '23505', message: 'duplicate key' });
      const i = db[t].findIndex((x) => x[key] === r[key]);
      if (i >= 0 && prefer.includes('merge-duplicates')) db[t][i] = { ...db[t][i], ...r }; else if (i < 0) db[t].push(r);
      made.push(r);
    }
    return send(res, 201, prefer.includes('return=representation') ? (wantsObj ? made[0] : made) : undefined);
  }
  if (req.method === 'PATCH') { const rows = filter(db[t], params); rows.forEach((r) => Object.assign(r, body, { updated_at: new Date().toISOString() })); return send(res, 200, prefer.includes('return=representation') ? rows : undefined); }
  if (req.method === 'DELETE') { const rows = filter(db[t], params); db[t] = db[t].filter((r) => !rows.includes(r)); return send(res, 204); }
  send(res, 405, {});
}).listen(54321, () => console.log('mock supabase on 54321'));
