import { cookieValue, error, json, now } from './response.js';

const encoder = new TextEncoder();
const ITERATIONS = 100000;

export function clientInfo(request) {
  return {
    ip: request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'unknown',
    city: request.cf?.city || 'unknown',
    country: request.cf?.country || 'unknown',
    userAgent: (request.headers.get('User-Agent') || '').slice(0, 240)
  };
}
export function safeMeta(value = {}) { return JSON.stringify({ ...value, ...clientInfo(value.request || { headers: new Headers(), cf: {} }) }); }
export function randomBytes(size = 32) { const bytes = new Uint8Array(size); crypto.getRandomValues(bytes); return bytes; }
export function hex(bytes) { return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join(''); }
export async function digest(value) { const hash = await crypto.subtle.digest('SHA-256', encoder.encode(value)); return hex(new Uint8Array(hash)); }
export async function hashPassword(password, salt = hex(randomBytes(16))) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
  return { hash: hex(new Uint8Array(bits)), salt };
}
export async function verifyPassword(password, hash, salt) { return (await hashPassword(password, salt)).hash === hash; }
export function validateUsername(value) { return /^[A-Za-z]{3,24}$/.test(String(value || '')); }
export function validateUserPassword(value) { return typeof value === 'string' && value.length === 6; }
export function validateAdminPassword(value) { return typeof value === 'string' && value.length >= 8 && value.length <= 72; }
export function recoveryCode() { return `VR-${hex(randomBytes(5)).slice(0, 4).toUpperCase()}-${hex(randomBytes(5)).slice(0, 4).toUpperCase()}`; }

export async function ensureTables(env) {
  if (!env.DB) throw new Error('D1 数据库绑定缺失，请在 Cloudflare Pages 设置中绑定 DB。');
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL, created_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_profiles (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, points INTEGER NOT NULL DEFAULT 0, level INTEGER NOT NULL DEFAULT 1, disabled INTEGER NOT NULL DEFAULT 0, recovery_code_hash TEXT, recovery_code_hint TEXT, last_login_at TEXT)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, action TEXT NOT NULL, metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)`)
  ]);
  await ensureAdmin(env);
}
async function ensureAdmin(env) {
  const existing = await env.DB.prepare(`SELECT id FROM users WHERE role='admin' LIMIT 1`).first();
  if (existing || !env.ADMIN_PASSWORD) return;
  const username = env.ADMIN_USERNAME || 'admin';
  if (!validateUsername(username) || !validateAdminPassword(env.ADMIN_PASSWORD)) return;
  const { hash, salt } = await hashPassword(env.ADMIN_PASSWORD); const at = now();
  const result = await env.DB.prepare(`INSERT OR IGNORE INTO users(username,password_hash,password_salt,role,created_at,updated_at) VALUES(?,?,?,?,?,?)`).bind(username, hash, salt, 'admin', at, at).run();
  if (result.meta?.changes) await env.DB.prepare(`INSERT OR IGNORE INTO user_profiles(user_id) VALUES(?)`).bind(result.meta.last_row_id).run();
}
export async function audit(env, request, action, userId = null, metadata = {}) {
  const info = clientInfo(request); const meta = { ...metadata, ip: info.ip, city: info.city, country: info.country, userAgent: info.userAgent };
  await env.DB.prepare(`INSERT INTO audit_log(user_id,action,metadata,created_at) VALUES(?,?,?,?)`).bind(userId, String(action).slice(0, 80), JSON.stringify(meta).slice(0, 4000), now()).run();
}
export async function getUser(request, env) {
  const token = cookieValue(request, 'vr_session'); if (!token) return null;
  const tokenHash = await digest(token); const row = await env.DB.prepare(`SELECT u.id,u.username,u.role,u.created_at,p.points,p.level,p.disabled,p.last_login_at FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN user_profiles p ON p.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?`).bind(tokenHash, Date.now()).first();
  if (!row || row.disabled) return null; return row;
}
export async function requireUser(request, env, role = null) { const user = await getUser(request, env); if (!user) return { error: error('请先登录。', 401, 'unauthorized') }; if (role && user.role !== role) return { error: error('没有权限。', 403, 'forbidden') }; return { user }; }
export async function createSession(env, request, userId) {
  const token = hex(randomBytes(32)); await env.DB.prepare(`INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)`).bind(await digest(token), userId, Date.now() + 2592000000, now()).run();
  return token;
}
