import { body, error, json, now } from '../../_lib/response.js';
import { audit, ensureTables, getUser, hashPassword, isAdminRole, isSuperAdmin, validateUserPassword, validateUsername } from '../../_lib/auth.js';

async function admin(request, env) { await ensureTables(env); const user = await getUser(request, env); if (!user || !isAdminRole(user.role)) return { error: error('没有管理权限。', 403) }; return { user }; }
function canManage(actor, targetRole) { return isSuperAdmin(actor.role) || (actor.role === 'subadmin' && targetRole === 'user'); }
function publicUser(row) { return { ...row, nickname: row.nickname || '', avatar_url: row.avatar_url || '', avatar_id: row.avatar_id || '' }; }
export async function onRequestGet({ request, env }) {
  const auth = await admin(request, env); if (auth.error) return auth.error;
  const url = new URL(request.url); const q = String(url.searchParams.get('q') || '').trim(); const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 100));
  const where = q ? 'WHERE u.username LIKE ? OR p.nickname LIKE ?' : ''; const binds = q ? [`%${q}%`, `%${q}%`, limit] : [limit];
  const rows = (await env.DB.prepare(`SELECT u.id,u.username,CASE WHEN p.admin_role IN ('superadmin','subadmin') THEN p.admin_role ELSE u.role END AS role,u.created_at,u.updated_at,p.points,p.level,p.disabled,p.last_login_at,p.nickname,p.avatar_url,p.avatar_id FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id ${where} ORDER BY u.created_at DESC LIMIT ?`).bind(...binds).all()).results || [];
  return json({ ok: true, users: rows.map(publicUser), me: auth.user });
}
export async function onRequestPost({ request, env }) {
  const auth = await admin(request, env); if (auth.error) return auth.error; if (!isSuperAdmin(auth.user.role)) return error('子管理员仅可查看用户和处理链接审核。', 403); const input = await body(request); const username = String(input.username || '').trim(); const password = String(input.password || ''); const role = String(input.role || 'user');
  if (!validateUsername(username)) return error('帐号必须为 3–24 个英文字母。'); if (!validateUserPassword(password)) return error('密码必须正好 6 个字符。');
  if (!['user', 'subadmin'].includes(role) || role === 'subadmin' && !isSuperAdmin(auth.user.role)) return error('没有创建该角色的权限。', 403);
  if (await env.DB.prepare(`SELECT id FROM users WHERE lower(username)=lower(?)`).bind(username).first()) return error('该帐号已存在。', 409);
  const { hash, salt } = await hashPassword(password); const at = now(); const dbRole = role === 'subadmin' ? 'admin' : 'user'; const result = await env.DB.prepare(`INSERT INTO users(username,password_hash,password_salt,role,created_at,updated_at) VALUES(?,?,?,?,?,?)`).bind(username, hash, salt, dbRole, at, at).run(); const id = result.meta.last_row_id;
  await env.DB.prepare(`INSERT INTO user_profiles(user_id,admin_role) VALUES(?,?)`).bind(id, role === 'subadmin' ? 'subadmin' : '').run(); await audit(env, request, 'admin-user-create', auth.user.id, { targetUser: username, targetUserId: id, role }); return json({ ok: true, user: { id, username, role, points: 0, level: 1 }, message: role === 'subadmin' ? '子管理员已创建。' : '用户已创建。' }, 201);
}