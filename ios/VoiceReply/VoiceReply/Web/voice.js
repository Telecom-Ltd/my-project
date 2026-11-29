const appScheme = 'googlevoice://';
const webUrl = 'https://voice.google.com/';
const fallback = document.querySelector('#fallback');
let fallbackTimer;
function openGoogleVoice() {
  window.VoiceReplyAudit?.log('open-google-voice');
  fallback.textContent = '正在尝试打开 Google Voice App…';
  clearTimeout(fallbackTimer);
  const started = Date.now();
  window.location.href = appScheme;
  fallbackTimer = setTimeout(() => {
    if (Date.now() - started < 2500) return;
    fallback.textContent = '未检测到 App，正在打开网页版…';
    window.location.href = webUrl;
  }, 1200);
}
document.querySelector('#openApp').addEventListener('click', openGoogleVoice);
