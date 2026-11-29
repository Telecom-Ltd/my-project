(() => {
  const USERS_KEY = 'voiceReplyUsers';
  const SESSION_KEY = 'voiceReplyUserSession';
  const readUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch { return []; } };
  const writeUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };
  const validUsername = (value) => /^[A-Za-z]{3,6}$/.test(value);
  const validPassword = (value) => value.length === 6;
  function openAccountDialog() {
    const session = readSession(); if (!session) return;
    document.querySelector('#accountUsername').value = session.username;
    document.querySelector('#newUsername').value = ''; document.querySelector('#newPassword').value = ''; document.querySelector('#confirmNewPassword').value = '';
    document.querySelector('#accountMessage').textContent = ''; document.querySelector('#accountDialog').showModal();
  }
  document.querySelector('#accountButton').addEventListener('click', openAccountDialog);
  document.querySelector('#accountForm').addEventListener('submit', (event) => {
    if (event.submitter?.value === 'cancel') return;
    event.preventDefault(); const session = readSession(); const users = readUsers(); const current = users.find((user) => user.username === session?.username); const message = document.querySelector('#accountMessage');
    if (!current) { message.textContent = '当前帐号不存在，请重新注册。'; return; }
    const nextUsername = document.querySelector('#newUsername').value.trim(); const nextPassword = document.querySelector('#newPassword').value; const confirm = document.querySelector('#confirmNewPassword').value;
    if (!nextUsername && !nextPassword) { message.textContent = '请输入要修改的帐号或密码。'; return; }
    if (nextUsername && !validUsername(nextUsername)) { message.textContent = '帐号必须是 3–6 个英文字母。'; return; }
    if (nextUsername && users.some((user) => user !== current && user.username.toLowerCase() === nextUsername.toLowerCase())) { message.textContent = '该帐号已存在，请换一个帐号。'; return; }
    if (nextPassword && !validPassword(nextPassword)) { message.textContent = '密码必须正好 6 个字符。'; return; }
    if (nextPassword !== confirm) { message.textContent = '两次输入的新密码不一致。'; return; }
    const oldUsername = current.username; if (nextUsername) current.username = nextUsername; if (nextPassword) current.password = nextPassword; writeUsers(users); localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, username: current.username })); window.VoiceReplyAudit?.log('account-update'); document.querySelector('#accountDialog').close(); document.querySelector('#avatarIdDisplay').textContent = current.username; if (window.showToast) window.showToast('帐号资料已更新');
  });
})();
