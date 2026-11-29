import { error, json } from '../../_lib/response.js';
import { ensureTables, getUser, isAdminRole } from '../../_lib/auth.js';
const canAudit = (user) => user && isAdminRole(user.role);
export async function onRequestGet({ request, env }) {
  await ensureTables(env); const user = await getUser(request, env); if (!user || !['admin','superadmin','subadmin'].includes(user.role)) return error('没有管理权限。', 403);
  const url = new URL(request.url); const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 100)); const q = String(url.searchParams.get('q') || '').trim();
  const sql = q ? `SELECT a.id,a.action,a.metadata,a.created_at,u.username FROM audit_log a LEFT JOIN users u ON u.id=a.user_id WHERE a.action LIKE ? OR u.username LIKE ? OR json_extract(a.metadata,'$.ip') LIKE ? OR json_extract(a.metadata,'$.city') LIKE ? ORDER BY a.id DESC LIMIT ?` : `SELECT a.id,a.action,a.metadata,a.created_at,u.username FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT ?`;
  const statement = q ? env.DB.prepare(sql).bind(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,limit) : env.DB.prepare(sql).bind(limit); const rows = (await statement.all()).results || [];
  return json({ ok: true, entries: rows.map((row) => { let meta = {}; try { meta = JSON.parse(row.metadata || '{}'); } catch {} return { id: row.id, action: row.action, username: row.username || meta.username || '未登录', ip: meta.ip || 'unknown', city: meta.city || 'unknown', country: meta.country || 'unknown', userAgent: meta.userAgent || '', createdAt: row.created_at }; }) });
}
export async function onRequestDelete({ request, env }) { await ensureTables(env); const user = await getUser(request, env); if (!user || !['admin','superadmin','subadmin'].includes(user.role)) return error('没有管理权限。', 403); await env.DB.prepare(`DELETE FROM audit_log`).run(); return json({ ok: true, message: '审计记录已清除。' }); }
