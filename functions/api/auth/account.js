import { error, json } from '../../_lib/response.js';
import { audit, ensureTables, getUser, digest } from '../../_lib/auth.js';
import { cookieValue, clearCookie } from '../../_lib/response.js';
export async function onRequestDelete({ request, env }) { await ensureTables(env); const user = await getUser(request, env); if (!user) return error('请先登录。', 401); await audit(env, request, 'account-delete', user.id, { username: user.username }); await env.DB.batch([env.DB.prepare(`DELETE FROM users WHERE id=?`).bind(user.id), env.DB.prepare(`DELETE FROM sessions WHERE user_id=?`).bind(user.id)]); return json({ ok: true }, 200, { 'Set-Cookie': clearCookie(request) }); }
