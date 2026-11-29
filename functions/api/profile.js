import { body, error, json } from '../_lib/response.js';
import { audit, ensureTables, getUser } from '../_lib/auth.js';

const profileText = (value, max) => String(value ?? '').trim().slice(0, max);
function profileAvatar(value) {
  const avatar = profileText(value, 500);
  if (!avatar) return '';
  return /^https:\/\/[^\s<>"']+$/i.test(avatar) ? avatar : '';
}
export async function onRequestGet({ request, env }) {
  await ensureTables(env); const user = await getUser(request, env);
  if (!user) return error('请先登录。', 401);
  return json({ ok: true, user });
}
export async function onRequestPatch({ request, env }) {
  await ensureTables(env); const user = await getUser(request, env);
  if (!user) return error('请先登录。', 401);
  const input = await body(request);
  const nickname = profileText(input.nickname, 40);
  const avatarId = profileText(input.avatarId, 40).replace(/[^\w\-\u4e00-\u9fff ]/g, '');
  const avatarUrl = profileAvatar(input.avatarUrl);
  if (input.avatarUrl && !avatarUrl) return error('头像只支持 HTTPS 图片地址。');
  await env.DB.prepare(`INSERT INTO user_profiles(user_id,nickname,avatar_id,avatar_url) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET nickname=excluded.nickname,avatar_id=excluded.avatar_id,avatar_url=excluded.avatar_url`).bind(user.id, nickname, avatarId, avatarUrl).run();
  await audit(env, request, 'profile-update', user.id, { nickname, avatarId, hasAvatarUrl: Boolean(avatarUrl) });
  return json({ ok: true, user: { ...user, nickname, avatar_id: avatarId, avatar_url: avatarUrl } });
}
export async function onRequestPost({ request, env }) {
  await ensureTables(env); const user = await getUser(request, env);
  if (!user) return error('请先登录。', 401);
  const input = await body(request); const type = String(input.type || '');
  const awards = { login: [1, 1], generate: [5, 10], copy: [2, 20], comment: [3, 10] }; const award = awards[type];
  if (!award) return error('无效的积分动作。');
  const date = new Date().toISOString().slice(0, 10);
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS points_events (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,type TEXT NOT NULL,amount INTEGER NOT NULL,day TEXT NOT NULL,created_at TEXT NOT NULL)`).run();
  const used = await env.DB.prepare(`SELECT COUNT(*) AS count FROM points_events WHERE user_id=? AND type=? AND day=?`).bind(user.id, type, date).first();
  if (Number(used?.count || 0) >= award[1]) return json({ ok: true, awarded: 0, user });
  const points = award[0]; const total = Number(user.points || 0) + points;
  const level = total >= 1600 ? 6 : total >= 1000 ? 5 : total >= 600 ? 4 : total >= 300 ? 3 : total >= 100 ? 2 : 1; const at = new Date().toISOString();
  await env.DB.batch([env.DB.prepare(`INSERT INTO points_events(user_id,type,amount,day,created_at) VALUES(?,?,?,?,?)`).bind(user.id,type,points,date,at),env.DB.prepare(`INSERT INTO user_profiles(user_id,points,level) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET points=points+excluded.points,level=excluded.level`).bind(user.id,points,level)]);
  await audit(env,request,`points-${type}`,user.id,{amount:points}); return json({ok:true,awarded:points,user:{...user,points:total,level}});
}