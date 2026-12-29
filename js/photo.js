'use strict';
const PH = CONFIG.photo;
const PCAM = PH.cams.map((c) => ({ pos: new THREE.Vector3().fromArray(c.pos), look: new THREE.Vector3().fromArray(c.look) }));
const photoTb = $('#photo-tb');
const safeEl = $('#safe');
let camIdx = 0;
let slowOn = false;
function setCam(i) {
  camIdx = i;
  camBase.copy(PCAM[i].pos);
  camLook.copy(PCAM[i].look);
  for (const b of $$('button[data-cam]', photoTb)) b.classList.toggle('on', +b.dataset.cam === i);
}
function setSlow(v) {
  slowOn = v;
  G.slow = v ? PH.slow : 1;
  const b = $('button[data-act=slow]', photoTb);
  if (b) b.classList.toggle('on', v);
}
function layoutSafe() {
  const sw = Math.min(G.w, G.h * PH.ratio);
  safeEl.style.width = sw + 'px';
  safeEl.style.height = sw / PH.ratio + 'px';
}
on('resize', layoutSafe);
function buildPhotoTb() {
  photoTb.innerHTML = '';
  const mk = (label, attrs, fn) => {
    const b = el('button', 'btn sm sec', null, photoTb);
    b.textContent = label;
    for (const k of Object.keys(attrs)) b.dataset[k] = attrs[k];
    b.addEventListener('click', fn);
    return b;
  };
  for (let i = 0; i < 3; i++) mk(t('angle' + (i + 1)), { cam: i }, () => setCam(i));
  mk(t('slow'), { act: 'slow' }, () => setSlow(!slowOn));
  mk(t('frame'), { act: 'frame' }, () => document.body.classList.toggle('safe'));
  mk(t('playPause'), { act: 'pp' }, () => {
    if (G.state === 'play') pauseGame();
    else if (G.state === 'pause') resumeGame();
  });
  mk(t('exit'), { act: 'exit' }, () => setPhoto(false));
  setCam(camIdx);
  const b = $('button[data-act=slow]', photoTb);
  if (b) b.classList.toggle('on', slowOn);
}
function setPhoto(on) {
  if (on === G.photo) return;
  if (on && !['play', 'pause', 'title', 'select'].includes(G.state)) return;
  G.photo = on;
  const c = document.body.classList;
  c.toggle('photo', on);
  c.toggle('hide-hud', on);
  photoTb.classList.remove('on');
  if (on) {
    layoutSafe();
    buildPhotoTb();
    if (settingsOpen) closeSettings();
  } else {
    c.remove('safe');
    setSlow(false);
    setCam(0);
  }
}
$('#photo-dot').addEventListener('click', () => photoTb.classList.toggle('on'));
const ptrPhoto = new Map();
canvas.addEventListener('pointerdown', (e) => {
  if (!G.photo || G.state !== 'play') return;
  unlockAudioOnce();
  let l = clamp(Math.floor((e.clientX / G.w) * 3), 0, 2);
  if (SET.padFlip) l = 2 - l;
  ptrPhoto.set(e.pointerId, l);
  pressLane(l, e.timeStamp);
});
const canvasUp = (e) => {
  const l = ptrPhoto.get(e.pointerId);
  if (l === undefined) return;
  ptrPhoto.delete(e.pointerId);
  releaseLane(l);
};
canvas.addEventListener('pointerup', canvasUp);
canvas.addEventListener('pointercancel', canvasUp);
