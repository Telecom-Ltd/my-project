import { body, error, json, now, sessionCookie } from '../../_lib/response.js';
import { audit, clientInfo, createSession, ensureTables, hashPassword, recoveryCode, validateUserPassword, validateUsername, digest } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try { await ensureTables(env); } catch (e) { return error(e.message, 503, 'database_unavailable'); }
  const input = await body(request); const username = String(input.username || '').trim(); const password = String(input.password || '');
  if (!validateUsername(username)) return error('帐号必须是 3–24 个英文字母。');
  if (!validateUserPassword(password)) return error('密码必须正好 6 个字符。');
  const duplicate = await env.DB.prepare(`SELECT id FROM users WHERE lower(username)=lower(?)`).bind(username).first(); if (duplicate) return error('该帐号已存在，请换一个帐号。', 409, 'username_taken');
  const { hash, salt } = await hashPassword(password); const code = recoveryCode(); const codeHash = await digest(code); const at = now();
  const result = await env.DB.prepare(`INSERT INTO users(username,password_hash,password_salt,role,created_at,updated_at) VALUES(?,?,?,?,?,?)`).bind(username, hash, salt, 'user', at, at).run();
  const userId = result.meta.last_row_id;
  await env.DB.batch([env.DB.prepare(`INSERT INTO user_profiles(user_id,recovery_code_hash,recovery_code_hint,nickname,avatar_id) VALUES(?,?,?,?,?)`).bind(userId, codeHash, code.slice(0, 7), username, username.slice(0, 2)), env.DB.prepare(`INSERT INTO audit_log(user_id,action,metadata,created_at) VALUES(?,?,?,?)`).bind(userId, 'register', JSON.stringify({ username, ...clientInfo(request) }), at)]);
  const token = await createSession(env, request, userId); return json({ ok: true, user: { id: userId, username, role: 'user', points: 0, level: 1 }, recoveryCode: code }, 201, { 'Set-Cookie': sessionCookie(token, request) });
}
