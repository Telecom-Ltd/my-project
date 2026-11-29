import { body, error, json, now } from '../../_lib/response.js';
import { audit, ensureTables, getUser, hashPassword, validateUserPassword, validateUsername } from '../../_lib/auth.js';

async function admin(request, env) { await ensureTables(env); const user = await getUser(request, env); if (!user) return { error: error('请先登录管理帐号。', 401) }; if (user.role !== 'admin') return { error: error('没有管理权限。', 403) }; return { user }; }
export async function onRequestGet({ request, env }) {
  const auth = await admin(request, env); if (auth.error) return auth.error;
  const url = new URL(request.url); const q = String(url.searchParams.get('q') || '').trim(); const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 100));
  const statement = q ? env.DB.prepare(`SELECT u.id,u.username,u.role,u.created_at,u.updated_at,p.points,p.level,p.disabled,p.last_login_at FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id WHERE u.username LIKE ? ORDER BY u.created_at DESC LIMIT ?`).bind(`%${q}%`, limit) : env.DB.prepare(`SELECT u.id,u.username,u.role,u.created_at,u.updated_at,p.points,p.level,p.disabled,p.last_login_at FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id ORDER BY u.created_at DESC LIMIT ?`).bind(limit);
  return json({ ok: true, users: (await statement.all()).results || [] });
}
export async function onRequestPost({ request, env }) {
  const auth = await admin(request, env); if (auth.error) return auth.error; const input = await body(request); const username = String(input.username || '').trim(); const password = String(input.password || '');
  if (!validateUsername(username)) return error('帐号必须为 3–24 个英文字母。'); if (!validateUserPassword(password)) return error('密码必须正好 6 个字符。');
  if (await env.DB.prepare(`SELECT id FROM users WHERE lower(username)=lower(?)`).bind(username).first()) return error('该帐号已存在。', 409);
  const { hash, salt } = await hashPassword(password); const at = now(); const result = await env.DB.prepare(`INSERT INTO users(username,password_hash,password_salt,role,created_at,updated_at) VALUES(?,?,?,?,?,?)`).bind(username, hash, salt, 'user', at, at).run(); const id = result.meta.last_row_id;
  await env.DB.prepare(`INSERT INTO user_profiles(user_id) VALUES(?)`).bind(id).run(); await audit(env, request, 'admin-user-create', auth.user.id, { targetUser: username, targetUserId: id }); return json({ ok: true, user: { id, username, role: 'user', points: 0, level: 1 }, message: '用户已创建。' }, 201);
}
