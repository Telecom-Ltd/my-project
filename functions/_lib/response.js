export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}
export function error(message, status = 400, code = 'bad_request') { return json({ ok: false, error: message, code }, status); }
export async function body(request) { try { return await request.json(); } catch { return {}; } }
export function now() { return new Date().toISOString(); }
export function cookieValue(request, name) {
  const header = request.headers.get('Cookie') || '';
  const part = header.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : '';
}
export function sessionCookie(token, request, maxAge = 2592000) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `vr_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
export function clearCookie(request) { return sessionCookie('', request, 0); }
