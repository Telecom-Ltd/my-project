(() => {
  const audio = document.querySelector('#bgMusic');
  const file = document.querySelector('#musicFile');
  const play = document.querySelector('#musicPlay');
  const stop = document.querySelector('#musicStop');
  const volume = document.querySelector('#musicVolume');
  const progress = document.querySelector('#musicProgress');
  const status = document.querySelector('#musicStatus');
  let objectUrl = '';
  function setStatus(text) { status.textContent = text; }
  function updatePlayButton() { play.textContent = audio.paused ? '▶' : 'Ⅱ'; play.setAttribute('aria-label', audio.paused ? '播放背景音乐' : '暂停背景音乐'); }
  function resetAudio() { audio.pause(); audio.currentTime = 0; progress.value = 0; updatePlayButton(); stop.disabled = !audio.src; }
  file.addEventListener('change', () => { const chosen = file.files?.[0]; if (!chosen) return; if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = URL.createObjectURL(chosen); audio.src = objectUrl; audio.volume = 0.42; play.disabled = false; stop.disabled = false; setStatus('已载入，可播放'); updatePlayButton(); });
  play.addEventListener('click', async () => { if (!audio.src) return; if (audio.paused) { try { await audio.play(); } catch { setStatus('请再次点击播放'); } } else audio.pause(); updatePlayButton(); });
  stop.addEventListener('click', () => { resetAudio(); setStatus('歌曲已关闭'); });
  volume.addEventListener('click', () => { audio.muted = !audio.muted; volume.textContent = audio.muted ? '🔇' : '🔊'; volume.setAttribute('aria-label', audio.muted ? '打开声音' : '静音'); });
  audio.addEventListener('timeupdate', () => { if (audio.duration) progress.value = String(audio.currentTime / audio.duration * 100); });
  progress.addEventListener('input', () => { if (audio.duration) audio.currentTime = Number(progress.value) / 100 * audio.duration; });
  audio.addEventListener('play', updatePlayButton); audio.addEventListener('pause', updatePlayButton); audio.addEventListener('ended', resetAudio);
})();
