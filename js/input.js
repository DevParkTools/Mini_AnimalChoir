'use strict';
function releaseWake() {
  try {
    if (wakeLock) wakeLock.release();
  } catch (e) {}
  wakeLock = null;
}

const padEls = $$('.pad');
const padHeld = new Int32Array(3);
const ptrLane = new Map();
const keyDown = new Set();
function padVisual(l) {
  padEls[l].classList.toggle('on', padHeld[l] > 0);
}
function pressLane(l, ts) {
  padHeld[l]++;
  padVisual(l);
  if (G.state === 'play') judgeInput(l, ts);
}
function releaseLane(l) {
  if (padHeld[l] > 0) padHeld[l]--;
  padVisual(l);
}
function releaseAllInput() {
  padHeld.fill(0);
  ptrLane.clear();
  keyDown.clear();
  for (let l = 0; l < 3; l++) padVisual(l);
}
function laneForKey(code) {
  const a = SET.keys.indexOf(code);
  if (a >= 0) return a;
  return CONFIG.keysAlt.indexOf(code);
}
function unlockAudioOnce() {
  audioInit();
  audioResume();
}
for (const p of padEls) {
  p.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const l = +p.dataset.l;
    unlockAudioOnce();
    try {
      p.setPointerCapture(e.pointerId);
    } catch (er) {}
    if (ptrLane.has(e.pointerId)) return;
    ptrLane.set(e.pointerId, l);
    pressLane(l, e.timeStamp);
  });
  const up = (e) => {
    const k = ptrLane.get(e.pointerId);
    if (k === undefined) return;
    ptrLane.delete(e.pointerId);
    releaseLane(k);
  };
  p.addEventListener('pointerup', up);
  p.addEventListener('pointercancel', up);
  p.addEventListener('lostpointercapture', up);
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (G.rebind) {
    e.preventDefault();
    G.rebind(e);
    return;
  }
  unlockAudioOnce();
  if (e.code === 'Escape') {
    if (G.onEsc && G.onEsc()) return;
    if (G.state === 'play') pauseGame();
    else if (G.state === 'pause') resumeGame();
    emit('esc');
    return;
  }
  if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
  const l = laneForKey(e.code);
  if (l >= 0 && (G.state === 'play' || G.state === 'resume')) {
    e.preventDefault();
    if (keyDown.has(e.code)) return;
    keyDown.add(e.code);
    pressLane(l, e.timeStamp);
    return;
  }
  emit('key', e);
});
