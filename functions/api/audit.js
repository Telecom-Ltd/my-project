import { body, error, json } from '../_lib/response.js';
import { audit, ensureTables, getUser } from '../_lib/auth.js';
export async function onRequestPost({ request, env }) { try { await ensureTables(env); const user = await getUser(request, env); const input = await body(request); const action = String(input.action || 'event').slice(0, 80); await audit(env, request, action, user?.id || null, { username: input.username || user?.username || null, page: input.page || '', ...input.details }); return json({ ok: true }, 202); } catch { return json({ ok: false }, 202); } }
