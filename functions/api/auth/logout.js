import { body, clearCookie, cookieValue, error, json, now } from '../../_lib/response.js';
import { audit, digest, ensureTables, getUser, hashPassword, validateUserPassword, validateUsername } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try { await ensureTables(env); } catch (e) { return error(e.message, 503, 'database_unavailable'); }
  const user = await getUser(request, env); const token = cookieValue(request, 'vr_session'); if (token) await env.DB.prepare(`DELETE FROM sessions WHERE token_hash=?`).bind(await digest(token)).run(); if (user) await audit(env, request, 'logout', user.id, {}); return json({ ok: true }, 200, { 'Set-Cookie': clearCookie(request) });
}
export async function onRequestPatch({ request, env }) {
  const auth = await import('../../_lib/auth.js').then((m) => m.requireUser(request, env)); if (auth.error) return auth.error; const input = await body(request); const current = auth.user; const nextUsername = String(input.username || current.username).trim(); const nextPassword = input.password ? String(input.password) : '';
  if (!validateUsername(nextUsername)) return error('帐号必须是 3–24 个英文字母。'); if (nextPassword && !validateUserPassword(nextPassword)) return error('密码必须正好 6 个字符。');
  const duplicate = await env.DB.prepare(`SELECT id FROM users WHERE lower(username)=lower(?) AND id<>?`).bind(nextUsername, current.id).first(); if (duplicate) return error('该帐号已存在。', 409);
  const statements = [env.DB.prepare(`UPDATE users SET username=?,updated_at=? WHERE id=?`).bind(nextUsername, now(), current.id)]; if (nextPassword) { const { hash, salt } = await hashPassword(nextPassword); statements.push(env.DB.prepare(`UPDATE users SET password_hash=?,password_salt=?,updated_at=? WHERE id=?`).bind(hash, salt, now(), current.id)); } await env.DB.batch(statements); await audit(env, request, 'account-update', current.id, { username: nextUsername, passwordChanged: Boolean(nextPassword) }); return json({ ok: true, user: { ...current, username: nextUsername } });
}
