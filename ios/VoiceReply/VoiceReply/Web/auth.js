const $ = (selector) => document.querySelector(selector);
const USERS_KEY = 'voiceReplyUsers';
const SESSION_KEY = 'voiceReplyUserSession';
const AUTH_PARAMS = new URLSearchParams(location.search);
const AUTH_NEXT = AUTH_PARAMS.get('next') || 'index.html';
const FORCE_LOGIN = AUTH_PARAMS.get('force') === '1';
const validUsername = (value) => /^[A-Za-z]{3,6}$/.test(value);
const validPassword = (value) => value.length === 6;
function readUsers() { try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch { return []; } }
function writeUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
function setMessage(selector, text, success = false) { const node = $(selector); node.textContent = text; node.classList.toggle('success', success); }
function switchMode(mode) { const register = mode === 'register'; $('#registerTab').classList.toggle('active', register); $('#loginTab').classList.toggle('active', !register); $('#registerForm').classList.toggle('hidden', !register); $('#loginForm').classList.toggle('hidden', register); $('#authTitle').textContent = register ? '创建帐号' : '登录'; $('#authCopy').textContent = register ? '注册后才能进入回复助手。帐号与资料仅保存在当前浏览器。' : '登录后即可进入 Voice Reply 回复助手。'; setMessage('#registerMessage', ''); setMessage('#loginMessage', ''); }
function goLogin(username) { switchMode('login'); $('#loginUsername').value = username; $('#loginPassword').focus(); setMessage('#registerMessage', '注册成功，请立即登录。', true); }
$('#registerTab').addEventListener('click', () => switchMode('register'));
$('#loginTab').addEventListener('click', () => switchMode('login'));
$('#registerForm').addEventListener('submit', (event) => { event.preventDefault(); const username = $('#registerUsername').value.trim(); const password = $('#registerPassword').value; const confirm = $('#registerConfirm').value; if (!validUsername(username)) return setMessage('#registerMessage', '帐号必须是 3–6 个英文字母。'); if (!validPassword(password)) return setMessage('#registerMessage', '密码必须正好 6 个字符。'); if (password !== confirm) return setMessage('#registerMessage', '两次输入的密码不一致。'); const users = readUsers(); if (users.some((user) => user.username.toLowerCase() === username.toLowerCase())) return setMessage('#registerMessage', '该帐号已存在，请换一个帐号。'); users.push({ username, password, createdAt: new Date().toISOString() }); writeUsers(users); window.VoiceReplyAudit?.log('register'); goLogin(username); });
$('#loginForm').addEventListener('submit', (event) => { event.preventDefault(); const username = $('#loginUsername').value.trim(); const password = $('#loginPassword').value; const user = readUsers().find((item) => item.username === username && item.password === password); if (!user) return setMessage('#loginMessage', '帐号或密码错误。'); localStorage.setItem(SESSION_KEY, JSON.stringify({ username: user.username, loggedInAt: new Date().toISOString() })); window.VoiceReplyAudit?.log('login'); location.replace(AUTH_NEXT === 'auth.html' ? 'index.html' : AUTH_NEXT); });
if (localStorage.getItem(SESSION_KEY) && !FORCE_LOGIN) location.replace(AUTH_NEXT === 'auth.html' ? 'index.html' : AUTH_NEXT);
else switchMode(FORCE_LOGIN ? 'login' : 'register');
