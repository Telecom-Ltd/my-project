(() => {
  const endpoint = '/api/audit';
  function log(action, username = null, details = {}) {
    const payload = { action, username: username ? String(username).slice(0, 24) : null, page: location.pathname, details: { locale: details.locale, tone: details.tone, provider: details.provider } };
    const body = JSON.stringify(payload);
    try { if (navigator.sendBeacon) { navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' })); return; } } catch {}
    fetch(endpoint, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  }
  window.VoiceReplyAuditClient = { log };
  log('page-view');
})();
