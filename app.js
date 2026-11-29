const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const toneNames = { natural: '自然', professional: '專業', warm: '親切', brief: '簡短' };
const defaultTemplates = [
  { title: '確認時間', text: 'Sounds good! See you then.' },
  { title: '需要改期', text: 'Could we reschedule to another time?' },
  { title: '稍後回覆', text: 'I’m tied up right now. I’ll get back to you soon.' }
];
let selectedTone = localStorage.getItem('voiceReplyTone') || 'natural';
let lastReply = '';
let toastTimer;

const incoming = $('#incomingMessage');
const context = $('#contextInput');
const generateButton = $('#generateButton');
const regenerateButton = $('#regenerateButton');
const copyButton = $('#copyButton');
const emptyState = $('#emptyState');
const replyContent = $('#replyContent');
const replyBubble = $('#replyBubble');
const statusLabel = $('#statusLabel');
const toneValue = $('#toneValue');
const replyToneLabel = $('#replyToneLabel');
const replyCount = $('#replyCount');

function escapeText(value) { return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char])); }
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}
function updateCount() { $('#inputCount').textContent = `${incoming.value.length} / 1000`; }
function setTone(tone) {
  selectedTone = tone;
  localStorage.setItem('voiceReplyTone', tone);
  toneValue.textContent = toneNames[tone];
  $$('.tone-option').forEach((button) => {
    const active = button.dataset.tone === tone;
    button.classList.toggle('active', active);
    button.setAttribute('aria-checked', String(active));
  });
}
function normalize(text) { return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' '); }
function hasAny(text, words) { return words.some((word) => text.includes(word)); }
function detectIntent(message) {
  const text = normalize(message);
  if (hasAny(text, ['thank', 'thanks', 'appreciate'])) return 'thanks';
  if (hasAny(text, ['sorry', 'apolog'])) return 'apology';
  if (hasAny(text, ['when', 'what time', 'available', 'free', 'schedule', 'meet', 'meeting', 'tomorrow', 'today'])) return 'time';
  if (hasAny(text, ['can you', 'could you', 'would you', 'please', 'send', 'call', 'let me know'])) return 'request';
  if (message.includes('?') || hasAny(text, ['are you', 'do you', 'did you', 'will you', 'is it'])) return 'question';
  return 'general';
}
function getContextTail() {
  const value = context.value.trim();
  return value ? ` ${value.replace(/[.!?]+$/, '')}.` : '';
}
function createReply(message, tone) {
  const intent = detectIntent(message);
  const tail = getContextTail();
  const replies = {
    natural: {
      thanks: 'Of course! Happy to help.',
      apology: 'No worries at all—thanks for letting me know.',
      time: `That works for me. What time would you prefer?${tail}`,
      request: `Sure, I can take care of that.${tail}`,
      question: `Let me check and get back to you shortly.${tail}`,
      general: `Thanks for reaching out! I’ll get back to you soon.${tail}`
    },
    professional: {
      thanks: 'You’re very welcome. Please let me know if anything else comes up.',
      apology: 'No problem, and thank you for the update.',
      time: `That time works for me. Please confirm the exact time you prefer.${tail}`,
      request: `Certainly. I’ll take care of that and follow up shortly.${tail}`,
      question: `Thank you for your message. I’ll confirm the details and reply shortly.${tail}`,
      general: `Thank you for reaching out. I’ll review this and follow up shortly.${tail}`
    },
    warm: {
      thanks: 'You’re so welcome! Glad I could help 😊',
      apology: 'No worries at all! Thanks for keeping me posted.',
      time: `That sounds great! What time works best for you?${tail}`,
      request: `Absolutely—I’d be happy to help!${tail}`,
      question: `Great question! Let me check and I’ll get back to you soon.${tail}`,
      general: `So nice to hear from you! I’ll get back to you soon.${tail}`
    },
    brief: {
      thanks: 'You’re welcome!',
      apology: 'No worries.',
      time: `That works. What time?${tail}`,
      request: `Sure, will do.${tail}`,
      question: `I’ll check and let you know.${tail}`,
      general: `Thanks—I’ll get back to you soon.${tail}`
    }
  };
  return replies[tone][intent];
}
function setLoading(isLoading) {
  generateButton.classList.toggle('loading', isLoading);
  generateButton.querySelector('span').textContent = isLoading ? '正在生成' : '生成回覆';
  generateButton.disabled = isLoading;
  regenerateButton.disabled = isLoading || !lastReply;
}
function renderReply(reply) {
  lastReply = reply;
  emptyState.classList.add('hidden');
  replyContent.classList.remove('hidden');
  replyBubble.textContent = reply;
  replyToneLabel.textContent = `${toneNames[selectedTone]}語氣`;
  statusLabel.textContent = '已準備好';
  statusLabel.classList.add('ready');
  copyButton.disabled = false;
  regenerateButton.disabled = false;
  const count = Number(localStorage.getItem('voiceReplyCount') || 0) + 1;
  localStorage.setItem('voiceReplyCount', count);
  replyCount.textContent = count;
}
function generate() {
  const message = incoming.value.trim();
  if (!message) { incoming.focus(); showToast('請先貼上收到的訊息'); return; }
  setLoading(true);
  statusLabel.textContent = '正在分析';
  statusLabel.classList.remove('ready');
  window.setTimeout(() => { renderReply(createReply(message, selectedTone)); setLoading(false); }, 420);
}
async function copyReply() {
  if (!lastReply) return;
  try { await navigator.clipboard.writeText(lastReply); }
  catch { const temp = document.createElement('textarea'); temp.value = lastReply; document.body.appendChild(temp); temp.select(); document.execCommand('copy'); temp.remove(); }
  copyButton.querySelector('span').textContent = '已複製';
  showToast('回覆已複製到剪貼簿');
  setTimeout(() => { copyButton.querySelector('span').textContent = '複製回覆'; }, 1800);
}
function renderTemplates() {
  let templates;
  try { templates = JSON.parse(localStorage.getItem('voiceReplyTemplates')) || defaultTemplates; } catch { templates = defaultTemplates; }
  $('#templateGrid').innerHTML = templates.map((template) => `<button class="template-card" type="button" data-template="${escapeText(template.text)}"><strong>${escapeText(template.title)}</strong><p>${escapeText(template.text)}</p></button>`).join('');
  $$('.template-card').forEach((card) => card.addEventListener('click', () => { incoming.value = card.dataset.template; updateCount(); incoming.focus(); showToast('已載入快速回覆範本'); }));
}
function resetTemplates() { localStorage.removeItem('voiceReplyTemplates'); renderTemplates(); showToast('已恢復預設範本'); }
function toggleTheme() {
  document.body.classList.toggle('light-theme');
  const light = document.body.classList.contains('light-theme');
  localStorage.setItem('voiceReplyTheme', light ? 'light' : 'dark');
  $('#themeToggle').textContent = light ? '☾' : '☼';
}

incoming.addEventListener('input', updateCount);
$$('.tone-option').forEach((button) => button.addEventListener('click', () => setTone(button.dataset.tone)));
generateButton.addEventListener('click', generate);
regenerateButton.addEventListener('click', generate);
copyButton.addEventListener('click', copyReply);
$('#clearInput').addEventListener('click', () => { incoming.value = ''; updateCount(); incoming.focus(); });
$('#clearContext').addEventListener('click', () => { context.value = ''; context.focus(); });
$('#resetTemplates').addEventListener('click', resetTemplates);
$('#themeToggle').addEventListener('click', toggleTheme);
incoming.addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') generate(); });
document.addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'c' && lastReply && document.activeElement !== incoming) copyReply(); });

if (localStorage.getItem('voiceReplyTheme') === 'light') toggleTheme();
setTone(selectedTone);
replyCount.textContent = localStorage.getItem('voiceReplyCount') || '0';
renderTemplates();
