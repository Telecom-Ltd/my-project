(() => {
  const NEWS_KEY = 'voiceReplyNewsItems';
  const COMMENTS_KEY = 'voiceReplyNewsComments';
  const RSS_URL = 'https://www.chinanews.com.cn/rss/scroll-news.xml';
  const fallback = [
    { title: '国内科技与数字经济持续推进，产业创新成为关注焦点', source: '中新社·热点精选', date: '今日', link: 'https://www.chinanews.com.cn/' },
    { title: '文旅消费与城市更新带来新变化，服务业释放活力', source: '中新社·热点精选', date: '今日', link: 'https://www.chinanews.com.cn/' },
    { title: '绿色发展与新能源产业成为国内讨论热门方向', source: '中新社·热点精选', date: '今日', link: 'https://www.chinanews.com.cn/' },
    { title: '教育、就业与民生服务话题持续受到公众关注', source: '中新社·热点精选', date: '今日', link: 'https://www.chinanews.com.cn/' },
    { title: '体育赛事与大众健身带动新一轮公共话题讨论', source: '中新社·热点精选', date: '今日', link: 'https://www.chinanews.com.cn/' },
    { title: '消费市场新趋势：品质生活与理性消费并行', source: '中新社·热点精选', date: '今日', link: 'https://www.chinanews.com.cn/' }
  ];
  const $ = (selector) => document.querySelector(selector);
  const read = (key, fallbackValue) => { try { return JSON.parse(localStorage.getItem(key)) || fallbackValue; } catch { return fallbackValue; } };
  const escape = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  const text = (value) => String(value || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, '').trim();
  const hash = (value) => { let result = 0; for (let i = 0; i < value.length; i += 1) result = ((result << 5) - result + value.charCodeAt(i)) | 0; return `topic-${Math.abs(result)}`; };
  function currentUser() { return window.VoiceReplyMember?.currentUser?.() || read('voiceReplyUserSession', null); }
  function getComments() { return read(COMMENTS_KEY, {}); }
  function saveComments(value) { localStorage.setItem(COMMENTS_KEY, JSON.stringify(value)); }
  function topicComments(id) { return getComments()[id] || []; }
  function parseRSS(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    return [...doc.querySelectorAll('item')].slice(0, 8).map((item) => {
      const title = text(item.querySelector('title')?.textContent); const link = text(item.querySelector('link')?.textContent) || 'https://www.chinanews.com.cn/'; const date = new Date(text(item.querySelector('pubDate')?.textContent));
      return { title, link, source: '中国新闻网', date: Number.isNaN(date.getTime()) ? '刚刚' : date.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) };
    }).filter((item) => item.title);
  }
  function render(items) {
    const grid = $('#newsGrid'); if (!grid) return;
    localStorage.setItem(NEWS_KEY, JSON.stringify(items));
    grid.innerHTML = items.map((item, index) => {
      const id = hash(item.link || item.title); const comments = topicComments(id);
      const commentHTML = comments.length ? comments.slice(-3).map((comment) => `<div class="comment-row"><strong>${escape(comment.user)}</strong><span>${escape(comment.text)}</span><small>${escape(comment.atLabel)}</small></div>`).join('') : '<p class="comment-empty">还没有评论，来分享第一个观点。</p>';
      return `<article class="news-card"><div class="news-number">${String(index + 1).padStart(2, '0')}</div><div class="news-card-main"><div class="news-meta"><span>${escape(item.source)}</span><time>${escape(item.date)}</time></div><h3>${escape(item.title)}</h3><a class="news-source" href="${escape(item.link)}" target="_blank" rel="noopener">查看来源 ↗</a><div class="comment-panel"><div class="comment-heading"><strong>评论区</strong><span>${comments.length} 条</span></div><div class="comment-list">${commentHTML}</div><form class="comment-form" data-topic-id="${id}"><input name="comment" maxlength="240" placeholder="理性分享你的看法…" required><button type="submit">发布</button></form></div></div></article>`;
    }).join('');
  }
  async function load() {
    const cached = read(NEWS_KEY, []); if (cached.length) render(cached);
    try { const response = await fetch(RSS_URL, { cache: 'no-store' }); if (!response.ok) throw new Error('RSS unavailable'); const items = parseRSS(await response.text()); render(items.length ? items : fallback); }
    catch { render(cached.length ? cached : fallback); }
  }
  function submit(event) {
    event.preventDefault(); const form = event.target; const input = form.elements.comment; const value = input.value.trim(); const user = currentUser();
    if (!value) return; if (!user) { window.showToast?.('请先登录后发表评论'); return; }
    const id = form.dataset.topicId; const comments = getComments(); comments[id] = comments[id] || []; comments[id].push({ user: user.username || '用户', text: value, at: new Date().toISOString(), atLabel: new Date().toLocaleString('zh-CN') }); comments[id] = comments[id].slice(-30); saveComments(comments); window.VoiceReplyMember?.award('comment'); render(read(NEWS_KEY, fallback)); window.VoiceReplyAudit?.log('news-comment');
  }
  document.addEventListener('DOMContentLoaded', () => { load(); $('#refreshNews')?.addEventListener('click', load); $('#newsGrid')?.addEventListener('submit', submit); });
})();
