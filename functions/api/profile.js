import { body, error, json } from '../_lib/response.js';
import { audit, ensureTables, getUser } from '../_lib/auth.js';

const awards = { login: [1, 1], generate: [5, 10], copy: [2, 20], comment: [3, 10] };
export async function onRequestGet({ request, env }) { await ensureTables(env); const user = await getUser(request, env); if (!user) return error('请先登录。', 401); return json({ ok: true, user }); }
export async function onRequestPost({ request, env }) {
  await ensureTables(env); const user = await getUser(request, env); if (!user) return error('请先登录。', 401); const input = await body(request); const type = String(input.type || ''); const award = awards[type]; if (!award) return error('无效的积分动作。');
  const date = new Date().toISOString().slice(0, 10); await env.DB.prepare(`CREATE TABLE IF NOT EXISTS points_events (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,type TEXT NOT NULL,amount INTEGER NOT NULL,day TEXT NOT NULL,created_at TEXT NOT NULL)`).run();
  const used = await env.DB.prepare(`SELECT COUNT(*) AS count FROM points_events WHERE user_id=? AND type=? AND day=?`).bind(user.id, type, date).first(); if (Number(used?.count || 0) >= award[1]) return json({ ok: true, awarded: 0, user });
  const points = award[0]; const level = (Number(user.points || 0) + points >= 1600) ? 6 : (Number(user.points || 0) + points >= 1000) ? 5 : (Number(user.points || 0) + points >= 600) ? 4 : (Number(user.points || 0) + points >= 300) ? 3 : (Number(user.points || 0) + points >= 100) ? 2 : 1; const now = new Date().toISOString();
  await env.DB.batch([env.DB.prepare(`INSERT INTO points_events(user_id,type,amount,day,created_at) VALUES(?,?,?,?,?)`).bind(user.id,type,points,date,now),env.DB.prepare(`INSERT INTO user_profiles(user_id,points,level) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET points=points+excluded.points,level=excluded.level`).bind(user.id,points,level)]); await audit(env,request,`points-${type}`,user.id,{amount:points}); return json({ ok:true, awarded:points, user:{...user,points:Number(user.points||0)+points,level} });
}
