(() => {
  const USERS_KEY = 'voiceReplyUsers';
  const SESSION_KEY = 'voiceReplyUserSession';
  const POINTS_KEY = 'voiceReplyPointLedger';
  const LEVELS = [
    { level: 1, name: '新芽', min: 0 },
    { level: 2, name: '初识', min: 100 },
    { level: 3, name: '熟练', min: 300 },
    { level: 4, name: '活跃', min: 600 },
    { level: 5, name: '达人', min: 1000 },
    { level: 6, name: '领航员', min: 1600 }
  ];
  const limits = { login: 1, generate: 10, copy: 20, comment: 10 };
  const labels = { login: '每日登录', generate: '生成回复', copy: '复制回复', comment: '发表评论' };
  const amounts = { login: 1, generate: 5, copy: 2, comment: 3 };
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  const writeUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const session = () => read(SESSION_KEY, null);
  const findUser = () => { const current = session(); if (!current) return null; const users = read(USERS_KEY, []); return users.find((user) => user.username.toLowerCase() === String(current.username).toLowerCase()) || null; };
  const today = () => new Date().toISOString().slice(0, 10);
  const levelFor = (points) => LEVELS.reduce((result, item) => points >= item.min ? item : result, LEVELS[0]);
  const nextLevel = (level) => LEVELS.find((item) => item.level === level.level + 1) || null;
  function normalizeUser(user) {
    user.points = Math.max(0, Number(user.points) || 0);
    user.level = levelFor(user.points).level;
    user.pointsHistory = Array.isArray(user.pointsHistory) ? user.pointsHistory : [];
    user.dailyPoints = user.dailyPoints && user.dailyPoints.date === today() ? user.dailyPoints : { date: today(), login: 0, generate: 0, copy: 0, comment: 0 };
    return user;
  }
  function saveUser(user) {
    const users = read(USERS_KEY, []); const index = users.findIndex((item) => item.username.toLowerCase() === user.username.toLowerCase());
    if (index >= 0) { users[index] = user; writeUsers(users); }
  }
  function renderAds() {
    const config = read('voiceReplyAdConfig', {});
    document.querySelectorAll('[data-ad-slot]').forEach((slot) => {
      const position = slot.dataset.adSlot; const value = config[position] || {};
      slot.classList.toggle('ad-disabled', value.enabled === false);
      const title = slot.querySelector('[data-ad-title]'); const copy = slot.querySelector('[data-ad-copy]'); const link = slot.querySelector('[data-ad-link]');
      if (title) title.textContent = value.title || (position === 'top' ? '让更多人发现 Voice Reply' : '合作推广位');
      if (copy) copy.textContent = value.copy || '品牌、工具与创作者合作展示位，联系管理员了解投放方式。';
      if (link) { link.textContent = value.linkText || '了解合作 ↗'; link.href = value.url || '#'; link.classList.toggle('hidden', !value.url); }
    });
  }
  function render() {
    const user = findUser(); const section = document.querySelector('#memberSection');
    if (!section) return;
    section.classList.toggle('hidden', !user);
    if (!user) return;
    normalizeUser(user); const current = levelFor(user.points); const next = nextLevel(current); const base = current.min; const target = next ? next.min : current.min + 1; const progress = next ? Math.min(100, Math.round(((user.points - base) / (target - base)) * 100)) : 100;
    const set = (id, value) => { const node = document.querySelector(id); if (node) node.textContent = value; };
    set('#memberName', user.username); set('#memberLevel', `Lv.${current.level} · ${current.name}`); set('#memberPoints', `${user.points} 积分`); set('#memberProgressText', next ? `距离 Lv.${next.level} 还差 ${Math.max(0, next.min - user.points)} 分` : '已达到最高等级');
    const bar = document.querySelector('#memberProgressBar'); if (bar) bar.style.width = `${progress}%`;
  }
  function award(type, customAmount) {
    const user = findUser(); if (!user || !amounts[type]) return false; normalizeUser(user);
    const used = Number(user.dailyPoints[type]) || 0; if (limits[type] && used >= limits[type]) return false;
    const amount = Number(customAmount) || amounts[type]; user.dailyPoints[type] = used + 1; user.points += amount; user.level = levelFor(user.points).level;
    user.pointsHistory.unshift({ type, amount, label: labels[type], at: new Date().toISOString() }); user.pointsHistory = user.pointsHistory.slice(0, 100); saveUser(user);
    localStorage.setItem(POINTS_KEY, JSON.stringify({ lastAward: { type, amount, at: new Date().toISOString() } })); render();
    if (type !== 'login' && window.showToast) window.showToast(`+${amount} 积分 · ${labels[type]}`);
    return true;
  }
  window.VoiceReplyMember = { award, render, levelFor, currentUser: findUser };
  document.addEventListener('DOMContentLoaded', () => { const user = findUser(); if (user) { normalizeUser(user); saveUser(user); award('login'); } renderAds(); render(); });
})();
