// GitHub Pages remains frontend-only. Local Node server enables same-origin admin metrics.
window.VOICE_REPLY_CONFIG = {
  apiEnabled: ['localhost', '127.0.0.1'].includes(location.hostname),
  apiBase: ''
};
