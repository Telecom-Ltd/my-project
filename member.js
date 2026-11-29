(() => {
  const SESSION_KEY = 'voiceReplyUserSession';
  const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch { return null; } };
  const saveSession = (user) => { const old = readSession() || {}; localStorage.setItem(SESSION_KEY, JSON.stringify({ ...old, id: user.id, username: user.username, role: user.role, points: user.points || 0, level: user.level || 1 })); };
  const api = async (path, options = {}) => { const method = String(options.method || 'GET').toUpperCase(); const requestPath = method === 'GET' ? `${path}${path.includes('?') ? '&' : '?'}_=${Date.now()}` : path; const response = await fetch(requestPath, { cache: 'no-store', credentials: 'include', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || '请求失败'); return data; };
  const levels = [{ level: 1, name: '新芽', min: 0 }, { level: 2, name: '初识', min: 100 }, { level: 3, name: '熟练', min: 300 }, { level: 4, name: '活跃', min: 600 }, { level: 5, name: '达人', min: 1000 }, { level: 6, name: '领航员', min: 1600 }];
  const levelFor = (points) => levels.reduce((result, item) => points >= item.min ? item : result, levels[0]);
  const nextLevel = (level) => levels.find((item) => item.level === level.level + 1) || null;
  function currentUser() { return readSession(); }
  function render(user = currentUser()) {
    const section = document.querySelector('#memberSection'); if (!section) return; section.classList.toggle('hidden', !user); if (!user) return;
    const points = Number(user.points) || 0; const current = levelFor(points); const next = nextLevel(current); const base = current.min; const target = next ? next.min : current.min + 1; const progress = next ? Math.min(100, Math.round(((points - base) / (target - base)) * 100)) : 100;
    const set = (id, value) => { const node = document.querySelector(id); if (node) node.textContent = value; }; set('#memberName', user.username); set('#memberLevel', `Lv.${current.level} · ${current.name}`); set('#memberPoints', `${points} 积分`); set('#memberProgressText', next ? `距离 Lv.${next.level} 还差 ${Math.max(0, next.min - points)} 分` : '已达到最高等级'); const bar = document.querySelector('#memberProgressBar'); if (bar) bar.style.width = `${progress}%`;
  }
  async function refresh() { try { const data = await api('/api/profile'); saveSession(data.user); render(data.user); return data.user; } catch { render(); return currentUser(); } }
  async function award(type) { try { const data = await api('/api/profile', { method: 'POST', body: JSON.stringify({ type }) }); if (data.user) { saveSession(data.user); render(data.user); } if (data.awarded && window.showToast) window.showToast(`+${data.awarded} 积分`); return data.awarded || 0; } catch { return 0; } }
  window.VoiceReplyMember = { award, render, refresh, currentUser, levelFor };
  document.addEventListener('DOMContentLoaded', async () => { const user = await refresh(); if (user) await award('login'); });
})();
