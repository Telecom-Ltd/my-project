import { body, error, json, now } from '../_lib/response.js';
import { audit, ensureTables, getUser } from '../_lib/auth.js';

function cleanContent(value) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 500);
}
function mapComment(row) {
  return { id: row.id, username: row.username || '用户', content: row.content, createdAt: row.created_at };
}
export async function onRequestGet({ request, env }) {
  await ensureTables(env);
  const url = new URL(request.url); const linkId = Number(url.searchParams.get('linkId'));
  if (!Number.isInteger(linkId) || linkId < 1) return error('链接编号无效。');
  const link = await env.DB.prepare(`SELECT id FROM link_submissions WHERE id=? AND status='approved'`).bind(linkId).first();
  if (!link) return error('链接不存在或尚未通过审核。', 404, 'not_found');
  const rows = (await env.DB.prepare(`SELECT c.id,c.content,c.created_at,u.username FROM link_comments c JOIN users u ON u.id=c.user_id WHERE c.link_id=? ORDER BY c.created_at ASC,c.id ASC LIMIT 100`).bind(linkId).all()).results || [];
  return json({ ok: true, comments: rows.map(mapComment) });
}
export async function onRequestPost({ request, env }) {
  await ensureTables(env); const user = await getUser(request, env);
  if (!user) return error('请先登录后发表评论。', 401, 'unauthorized');
  const input = await body(request); const linkId = Number(input.linkId); const content = cleanContent(input.content);
  if (!Number.isInteger(linkId) || linkId < 1) return error('链接编号无效。');
  if (content.length < 1 || content.length > 500) return error('评论内容需为 1–500 个字符。');
  const link = await env.DB.prepare(`SELECT id FROM link_submissions WHERE id=? AND status='approved'`).bind(linkId).first();
  if (!link) return error('链接不存在或尚未通过审核。', 404, 'not_found');
  const at = now(); const result = await env.DB.prepare(`INSERT INTO link_comments(link_id,user_id,content,created_at) VALUES(?,?,?,?)`).bind(linkId, user.id, content, at).run();
  await audit(env, request, 'link-comment', user.id, { linkId, commentId: result.meta?.last_row_id });
  return json({ ok: true, comment: { id: result.meta?.last_row_id, username: user.username, content, createdAt: at } }, 201);
}
