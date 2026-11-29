import { body, error, json, now } from '../../_lib/response.js';
import { audit, ensureTables, getUser, isAdminRole } from '../../_lib/auth.js';

function mapLink(row) {
  return { id: row.id, title: row.title, url: row.url, description: row.description || '', status: row.status, username: row.username || '未知用户', createdAt: row.created_at, reviewedAt: row.reviewed_at, commentCount: Number(row.comment_count || 0) };
}
async function admin(request, env) {
  await ensureTables(env);
  const user = await getUser(request, env);
  return !user || !isAdminRole(user.role) ? { response: error('没有管理权限。', 403) } : { user };
}
export async function onRequestGet({ request, env }) {
  const access = await admin(request, env); if (access.response) return access.response;
  const rows = (await env.DB.prepare(`SELECT l.id,l.title,l.url,l.description,l.status,l.created_at,l.reviewed_at,u.username,(SELECT COUNT(*) FROM link_comments c WHERE c.link_id=l.id) AS comment_count FROM link_submissions l LEFT JOIN users u ON u.id=l.user_id ORDER BY CASE l.status WHEN 'pending' THEN 0 ELSE 1 END,l.updated_at DESC,l.id DESC LIMIT 300`).all()).results || [];
  return json({ ok: true, links: rows.map(mapLink) });
}
export async function onRequestPatch({ request, env }) {
  const access = await admin(request, env); if (access.response) return access.response;
  const url = new URL(request.url); const id = Number(url.searchParams.get('id')); const input = await body(request); const status = String(input.status || '');
  if (!Number.isInteger(id) || id < 1 || !['approved', 'rejected'].includes(status)) return error('审核参数无效。');
  const at = now(); const result = await env.DB.prepare(`UPDATE link_submissions SET status=?,updated_at=?,reviewed_at=?,reviewed_by=? WHERE id=?`).bind(status, at, at, access.user.id, id).run();
  if (!result.meta?.changes) return error('链接不存在。', 404, 'not_found');
  await audit(env, request, `link-${status}`, access.user.id, { linkId: id });
  return json({ ok: true, message: status === 'approved' ? '链接已放行。' : '链接已驳回。' });
}
export async function onRequestDelete({ request, env }) {
  const access = await admin(request, env); if (access.response) return access.response;
  const id = Number(new URL(request.url).searchParams.get('id')); if (!Number.isInteger(id) || id < 1) return error('链接编号无效。');
  const result = await env.DB.prepare(`DELETE FROM link_submissions WHERE id=?`).bind(id).run(); if (!result.meta?.changes) return error('链接不存在。', 404, 'not_found');
  await audit(env, request, 'link-delete', access.user.id, { linkId: id }); return json({ ok: true, message: '链接已删除。' });
}
