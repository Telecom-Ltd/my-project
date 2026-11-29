(() => {
  const endpoint = '/api/audit';
  function log(action, details = {}) { const payload = { action, page: location.pathname, details: { locale: details.locale, tone: details.tone, provider: details.provider } }; fetch(endpoint, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true }).catch(() => {}); }
  window.VoiceReplyAudit = { log, hasConsent: () => true, setConsent: () => {}, entries: () => [], clear: () => {}, consentKey: null };
})();
