(() => {
  const LOG_KEY = 'voiceReplyAuditLog';
  const CONSENT_KEY = 'voiceReplyAuditConsent';
  const MAX_ENTRIES = 500;
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const currentUser = () => { try { return JSON.parse(localStorage.getItem('voiceReplyUserSession'))?.username || null; } catch { return null; } };
  function hasConsent() { return localStorage.getItem(CONSENT_KEY) === 'granted'; }
  function setConsent(value) { localStorage.setItem(CONSENT_KEY, value ? 'granted' : 'denied'); updateConsentUI(); }
  function log(action, details = {}) {
    if (!hasConsent()) return;
    const safeDetails = {};
    ['provider', 'tone', 'locale', 'page'].forEach((key) => { if (details[key]) safeDetails[key] = String(details[key]).slice(0, 40); });
    const entries = read(LOG_KEY, []);
    entries.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, action: String(action).slice(0, 40), user: currentUser(), at: new Date().toISOString(), details: safeDetails });
    localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
  }
  function entries() { return read(LOG_KEY, []).slice().reverse(); }
  function clear() { localStorage.removeItem(LOG_KEY); }
  function updateConsentUI() { const node = document.querySelector('#auditConsent'); if (!node) return; node.classList.toggle('hidden', hasConsent() || localStorage.getItem(CONSENT_KEY) === 'denied'); }
  function ensureConsentUI() {
    let node = document.querySelector('#auditConsent');
    if (!node) {
      node = document.createElement('div'); node.id = 'auditConsent'; node.className = 'audit-consent hidden';
      node.innerHTML = '<div><strong>启用操作审计？</strong><p>仅记录注册、登录、生成回复、复制回复和打开 Google Voice 等操作，不记录逐字输入、IP、密码或 API Key。记录保存在当前浏览器，可在后台清除。</p></div><div><button id="auditDeny" type="button">暂不启用</button><button id="auditAllow" type="button">同意记录</button></div>';
      document.body.appendChild(node);
    }
    node.querySelector('#auditAllow')?.addEventListener('click', () => setConsent(true));
    node.querySelector('#auditDeny')?.addEventListener('click', () => setConsent(false));
    updateConsentUI();
  }
  window.VoiceReplyAudit = { hasConsent, setConsent, log, entries, clear, consentKey: CONSENT_KEY };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureConsentUI); else ensureConsentUI();
})();
