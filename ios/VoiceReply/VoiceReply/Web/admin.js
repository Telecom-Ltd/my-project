const $ = (selector) => document.querySelector(selector);
const SESSION_KEY = 'voiceReplyAdminSession';
const TEMPLATE_KEY = 'voiceReplyTemplates';
const SETTINGS_KEY = 'voiceReplySettings';
const EVENTS_KEY = 'voiceReplyEvents';
const config = window.VOICE_REPLY_CONFIG || {};
const STATIC_USERNAME = config.adminUsername || 'admin';
const STATIC_PASSWORD = config.adminPassword || 'VoiceReply@2026';
const defaultTemplates = [
  { id: 'confirm-time', title: '确认时间', text: 'Sounds good! See you then.', enabled: true },
  { id: 'reschedule', title: '需要改期', text: 'Could we reschedule to another time?', enabled: true },
  { id: 'reply-later', title: '稍后回复', text: 'I’m tied up right now. I’ll get back to you soon.', enabled: true }
];
const defaultSettings = { appName: 'Voice Reply', defaultTone: 'natural', allowAnonymousMetrics: true };
const toast = (message) => { const node = $('#toast'); node.textContent = message; node.classList.add('show'); setTimeout(() => node.classList.remove('show'), 2200); };
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const templates = () => read(TEMPLATE_KEY, defaultTemplates).map((item) => ({ ...item, enabled: item.enabled !== false }));
const settings = () => ({ ...defaultSettings, ...read(SETTINGS_KEY, {}) });
const events = () => read(EVENTS_KEY, []);
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
function showLogin() { $('#loginView').classList.remove('hidden'); $('#dashboard').classList.add('hidden'); $('#logout').classList.add('hidden'); }
function showDashboard() { $('#loginView').classList.add('hidden'); $('#dashboard').classList.remove('hidden'); $('#logout').classList.remove('hidden'); load(); }
function login(event) { event.preventDefault(); const username = $('#username').value.trim(); const password = $('#password').value; if (!/^[A-Za-z]{3,6}$/.test(username)) { $('#loginError').textContent = '帐号必须是 3–6 个英文字母'; return; } if (password.length !== 6) { $('#loginError').textContent = '密码必须正好 6 个字符'; return; } if (username !== STATIC_USERNAME || password !== STATIC_PASSWORD) { $('#loginError').textContent = '帐号或密码错误'; return; } localStorage.setItem(SESSION_KEY, 'signed-in'); $('#password').value = ''; showDashboard(); }
function load() { const allEvents = events(); $('#totalEvents').textContent = allEvents.length; $('#totalGenerate').textContent = allEvents.filter((event) => event.type === 'generate').length; $('#totalCopy').textContent = allEvents.filter((event) => event.type === 'copy').length; const current = settings(); $('#appName').value = current.appName; $('#defaultTone').value = current.defaultTone; $('#metrics').checked = current.allowAnonymousMetrics !== false; renderTemplates(templates()); }
function renderTemplates(items) { const box = $('#templates'); box.innerHTML = items.length ? items.map((item) => `<div class="template-row"><div><strong>${esc(item.title)}</strong><p>${esc(item.text)}</p><small>${item.enabled ? '启用' : '停用'}</small></div><div><button class="link edit" data-id="${esc(item.id)}">编辑</button><button class="link danger delete" data-id="${esc(item.id)}">删除</button></div></div>`).join('') : '<p class="muted">暂无模板</p>'; box.querySelectorAll('.edit').forEach((button) => { button.onclick = () => edit(items.find((item) => item.id === button.dataset.id)); }); box.querySelectorAll('.delete').forEach((button) => { button.onclick = () => remove(button.dataset.id); }); }
function edit(item) { $('#templateForm').classList.remove('hidden'); $('#templateId').value = item?.id || ''; $('#templateTitle').value = item?.title || ''; $('#templateText').value = item?.text || ''; $('#templateEnabled').checked = item?.enabled !== false; $('#templateTitle').focus(); }
function saveTemplate(event) { event.preventDefault(); const id = $('#templateId').value || `template-${Date.now()}`; const next = { id, title: $('#templateTitle').value.trim(), text: $('#templateText').value.trim(), enabled: $('#templateEnabled').checked }; if (!next.title || !next.text) return toast('请填写模板标题和内容'); const items = templates(); const index = items.findIndex((item) => item.id === id); if (index >= 0) items[index] = next; else items.push(next); write(TEMPLATE_KEY, items); $('#templateForm').classList.add('hidden'); toast('模板已保存'); load(); }
function remove(id) { if (!confirm('确定删除此模板？')) return; write(TEMPLATE_KEY, templates().filter((item) => item.id !== id)); toast('模板已删除'); load(); }
function saveSettings(event) { event.preventDefault(); write(SETTINGS_KEY, { appName: $('#appName').value.trim() || 'Voice Reply', defaultTone: $('#defaultTone').value, allowAnonymousMetrics: $('#metrics').checked }); $('#saveMessage').textContent = '设置已保存'; setTimeout(() => { $('#saveMessage').textContent = ''; }, 2000); }
$('#loginForm').addEventListener('submit', login);
$('#settingsForm').addEventListener('submit', saveSettings);
$('#templateForm').addEventListener('submit', saveTemplate);
$('#addTemplate').addEventListener('click', () => edit());
$('#cancelTemplate').addEventListener('click', () => $('#templateForm').classList.add('hidden'));
$('#refresh').addEventListener('click', load);
$('#logout').addEventListener('click', () => { localStorage.removeItem(SESSION_KEY); showLogin(); });
if (localStorage.getItem(SESSION_KEY) === 'signed-in') showDashboard(); else showLogin();
