const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(__dirname, 'data.json');
const PORT = Number(process.env.PORT || 8787);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_SECRET = process.env.ADMIN_SECRET || '';
const sessions = new Map();
const rateLimits = new Map();
const MAX_BODY = 64 * 1024;
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*').split(',').map((x) => x.trim()).filter(Boolean);

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return { settings: {}, templates: [], events: [] }; }
}
function writeData(data) { fs.writeFileSync(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`); }
function json(res, status, value, extraHeaders = {}) {
  const payload = JSON.stringify(value);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(payload);
}
function corsHeaders(req) {
  const origin = req.headers.origin || '';
  const allow = allowedOrigins.includes('*') ? '*' : (allowedOrigins.includes(origin) ? origin : 'null');
  return { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Vary': 'Origin' };
}
function safeEqual(left, right) {
  const a = Buffer.from(String(left)); const b = Buffer.from(String(right));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function clientKey(req) { return req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown'; }
function limited(key, windowMs = 60_000, max = 12) {
  const now = Date.now(); const old = rateLimits.get(key);
  if (!old || now - old.start > windowMs) { rateLimits.set(key, { start: now, count: 1 }); return false; }
  old.count += 1; return old.count > max;
}
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''; let size = 0;
    req.on('data', (chunk) => { size += chunk.length; if (size > MAX_BODY) { reject(new Error('body-too-large')); req.destroy(); return; } raw += chunk; });
    req.on('end', () => { if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch { reject(new Error('invalid-json')); } });
    req.on('error', reject);
  });
}
function issueToken() {
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, Date.now() + 8 * 60 * 60 * 1000);
  return token;
}
function authenticated(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const expiry = sessions.get(token);
  if (!expiry || expiry < Date.now()) { sessions.delete(token); return false; }
  return true;
}
function publicConfig(data) {
  return { appName: data.settings.appName, defaultTone: data.settings.defaultTone, templates: data.templates.filter((template) => template.enabled !== false).map(({ id, title, text }) => ({ id, title, text })) };
}
function overview(data) {
  const events = data.events || [];
  const byType = events.reduce((out, event) => { out[event.type] = (out[event.type] || 0) + 1; return out; }, {});
  const byDay = events.reduce((out, event) => { const day = event.createdAt.slice(0, 10); out[day] = (out[day] || 0) + 1; return out; }, {});
  return { totals: { events: events.length, generate: byType.generate || 0, copy: byType.copy || 0 }, byType, byDay, settings: data.settings, templates: data.templates };
}
function validTemplate(body) { return body && String(body.title || '').trim().length <= 80 && String(body.text || '').trim().length > 0 && String(body.text || '').trim().length <= 1000; }
function cleanTemplate(body, old = {}) { return { id: old.id || String(body.id || crypto.randomUUID()), title: String(body.title || '').trim().slice(0, 80), text: String(body.text || '').trim().slice(0, 1000), enabled: body.enabled !== false }; }
function contentType(file) { const ext = path.extname(file).toLowerCase(); return ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' })[ext] || 'application/octet-stream'; }
function serveStatic(req, res, pathname) {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const file = path.normalize(path.join(ROOT, requested));
  if (!file.startsWith(ROOT) || file.includes(`${path.sep}.git${path.sep}`) || file.endsWith(`${path.sep}server${path.sep}data.json`)) return json(res, 403, { error: 'forbidden' });
  fs.stat(file, (error, stat) => { if (error || !stat.isFile()) return json(res, 404, { error: 'not-found' }); res.writeHead(200, { 'Content-Type': contentType(file), 'X-Content-Type-Options': 'nosniff' }); fs.createReadStream(file).pipe(res); });
}

const server = http.createServer(async (req, res) => {
  const headers = corsHeaders(req);
  if (req.method === 'OPTIONS') { res.writeHead(204, headers); return res.end(); }
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
  const data = readData();
  try {
    if (url.pathname === '/api/health' && req.method === 'GET') return json(res, 200, { ok: true, service: 'voice-reply-api' }, headers);
    if (url.pathname === '/api/public-config' && req.method === 'GET') return json(res, 200, publicConfig(data), headers);
    if (url.pathname === '/api/events' && req.method === 'POST') {
      if (!data.settings.allowAnonymousMetrics) return json(res, 403, { error: 'metrics-disabled' }, headers);
      if (limited(`event:${clientKey(req)}`, 60_000, 60)) return json(res, 429, { error: 'rate-limited' }, headers);
      const body = await parseBody(req); const type = ['generate', 'copy'].includes(body.type) ? body.type : 'unknown';
      if (type !== 'unknown') data.events = [...(data.events || []), { type, locale: String(body.locale || '').slice(0, 12), tone: String(body.tone || '').slice(0, 20), createdAt: new Date().toISOString() }].slice(-10000);
      writeData(data); return json(res, 201, { ok: true }, headers);
    }
    if (url.pathname === '/api/admin/login' && req.method === 'POST') {
      if (!ADMIN_PASSWORD || !ADMIN_SECRET) return json(res, 503, { error: 'admin-not-configured' }, headers);
      if (limited(`login:${clientKey(req)}`, 15 * 60_000, 8)) return json(res, 429, { error: 'rate-limited' }, headers);
      const body = await parseBody(req); if (!safeEqual(body.password || '', ADMIN_PASSWORD)) return json(res, 401, { error: 'invalid-credentials' }, headers);
      return json(res, 200, { token: issueToken(), expiresIn: 8 * 60 * 60 }, headers);
    }
    if (!authenticated(req)) return json(res, 401, { error: 'unauthorized' }, headers);
    if (url.pathname === '/api/admin/logout' && req.method === 'POST') { const token = (req.headers.authorization || '').slice(7); sessions.delete(token); return json(res, 200, { ok: true }, headers); }
    if (url.pathname === '/api/admin/overview' && req.method === 'GET') return json(res, 200, overview(data), headers);
    if (url.pathname === '/api/admin/settings' && req.method === 'PUT') { const body = await parseBody(req); data.settings = { ...data.settings, appName: String(body.appName || data.settings.appName).slice(0, 80), defaultTone: ['natural', 'professional', 'warm', 'brief'].includes(body.defaultTone) ? body.defaultTone : data.settings.defaultTone, allowAnonymousMetrics: body.allowAnonymousMetrics !== false }; writeData(data); return json(res, 200, data.settings, headers); }
    if (url.pathname === '/api/admin/templates' && req.method === 'POST') { const body = await parseBody(req); if (!validTemplate(body)) return json(res, 400, { error: 'invalid-template' }, headers); const template = cleanTemplate(body); data.templates.push(template); writeData(data); return json(res, 201, template, headers); }
    const templateMatch = url.pathname.match(/^\/api\/admin\/templates\/([^/]+)$/);
    if (templateMatch) {
      const index = data.templates.findIndex((item) => item.id === decodeURIComponent(templateMatch[1])); if (index < 0) return json(res, 404, { error: 'template-not-found' }, headers);
      if (req.method === 'PUT') { const body = await parseBody(req); if (!validTemplate(body)) return json(res, 400, { error: 'invalid-template' }, headers); data.templates[index] = cleanTemplate(body, data.templates[index]); writeData(data); return json(res, 200, data.templates[index], headers); }
      if (req.method === 'DELETE') { data.templates.splice(index, 1); writeData(data); return json(res, 204, {}, headers); }
    }
    return json(res, 404, { error: 'not-found' }, headers);
  } catch (error) { return json(res, error.message === 'invalid-json' ? 400 : 500, { error: error.message === 'invalid-json' ? 'invalid-json' : 'server-error' }, headers); }
});

if (!ADMIN_PASSWORD || !ADMIN_SECRET) console.warn('Admin API is disabled until ADMIN_PASSWORD and ADMIN_SECRET are set.');
server.listen(PORT, () => console.log(`Voice Reply server listening on port ${PORT}`));
