import { body, cookieValue, error, json, now, sessionCookie } from '../../_lib/response.js';
import { audit, createSession, ensureTables, hashPassword, clientInfo, getUser, verifyPassword } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try { await ensureTables(env); } catch (e) { return error(e.message, 503, 'database_unavailable'); }
  const input = await body(request); const username = String(input.username || '').trim(); const password = String(input.password || '');
  const user = await env.DB.prepare(`SELECT u.*,p.disabled,p.points,p.level,p.nickname,p.avatar_url,p.avatar_id FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id WHERE lower(u.username)=lower(?)`).bind(username).first();
  if (!user || user.disabled || !(await verifyPassword(password, user.password_hash, user.password_salt))) {
    await audit(env, request, 'login-failed', user?.id || null, { username, success: false });
    return error('帐号或密码错误。', 401, 'invalid_credentials');
  }
  const token = await createSession(env, request, user.id); const at = now();
  await env.DB.batch([
    env.DB.prepare(`UPDATE user_profiles SET last_login_at=? WHERE user_id=?`).bind(at, user.id),
    env.DB.prepare(`DELETE FROM sessions WHERE expires_at<=?`).bind(Date.now())
  ]);
  await audit(env, request, 'login-success', user.id, { username, success: true });
  return json({ ok: true, user: { id: user.id, username: user.username, role: user.effective_role || user.role, points: user.points || 0, level: user.level || 1, nickname: user.nickname || '', avatar_url: user.avatar_url || '', avatar_id: user.avatar_id || '' } }, 200, { 'Set-Cookie': sessionCookie(token, request) });
}
export async function onRequestGet({ request, env }) { try { await ensureTables(env); } catch (e) { return error(e.message, 503, 'database_unavailable'); } const user = await getUser(request, env); return user ? json({ ok: true, user }) : error('请先登录。', 401, 'unauthorized'); }
