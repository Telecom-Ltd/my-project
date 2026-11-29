import { body, error, json, now } from '../_lib/response.js';
import { audit, ensureTables, getUser } from '../_lib/auth.js';

function cleanUrl(value) {
  try {
    const url = new URL(String(value || '').trim());
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    return url.href.slice(0, 1000);
  } catch {
    return '';
  }
}

function mapLink(row) {
  return { id: row.id, title: row.title, url: row.url, description: row.description || '', status: row.status, username: row.username || '', createdAt: row.created_at, reviewedAt: row.reviewed_at };
}

export async function onRequestGet({ env }) {
  await ensureTables(env);
  const rows = (await env.DB.prepare(`SELECT l.id,l.title,l.url,l.description,l.status,l.created_at,l.reviewed_at,u.username FROM link_submissions l LEFT JOIN users u ON u.id=l.user_id WHERE l.status='approved' ORDER BY l.updated_at DESC,l.id DESC LIMIT 100`).all()).results || [];
  return json({ ok: true, links: rows.map(mapLink) });
}

export async function onRequestPost({ request, env }) {
  await ensureTables(env);
  const user = await getUser(request, env);
  if (!user) return error('请先登录后提交链接。', 401, 'unauthorized');
  const input = await body(request);
  const title = String(input.title || '').trim();
  const url = cleanUrl(input.url);
  const description = String(input.description || '').trim().slice(0, 240);
  if (title.length < 2 || title.length > 80) return error('链接标题需为 2–80 个字符。');
  if (!url) return error('只允许提交有效的 HTTP 或 HTTPS 链接。');
  const at = now();
  const result = await env.DB.prepare(`INSERT INTO link_submissions(user_id,title,url,description,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)`).bind(user.id, title, url, description, 'pending', at, at).run();
  await audit(env, request, 'link-submit', user.id, { linkId: result.meta?.last_row_id, title, url });
  return json({ ok: true, message: '链接已提交，管理员审核通过后才会公开。' }, 201);
}
