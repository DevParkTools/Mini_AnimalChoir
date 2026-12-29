'use strict';
window.addEventListener('keyup', (e) => {
  if (keyDown.delete(e.code)) {
    const l = laneForKey(e.code);
    if (l >= 0) releaseLane(l);
  }
});
window.addEventListener('blur', () => {
  releaseAllInput();
  if (G.state === 'play') pauseGame();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    releaseAllInput();
    if (G.state === 'play') pauseGame();
  }
});
window.addEventListener('pagehide', () => {
  saveNow();
  if (G.state === 'play') pauseGame();
});
document.addEventListener('contextmenu', (e) => e.preventDefault());
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1 || !e.target.closest('.screen')) e.preventDefault();
}, { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('wheel', (e) => {
  if (e.ctrlKey) e.preventDefault();
}, { passive: false });

function layoutPads() {
  const root = document.documentElement;
  root.style.setProperty('--padH', 'max(' + CONFIG.pad.heightDvh * SET.padSize + 'dvh,' + CONFIG.pad.minPx + 'px)');
  const labels = [0, 1, 2].map((i) => SET.keys[i].replace('Key', '').replace('Arrow', ''));
  padEls.forEach((p, i) => {
    p.firstElementChild.textContent = labels[SET.padFlip ? 2 - i : i];
    p.dataset.l = SET.padFlip ? 2 - i : i;
    p.style.setProperty('--pc', 'var(--c' + p.dataset.l + ')');
  });
  const pads = $('#pads');
  pads.style.transform = SET.padY ? 'translateY(' + -SET.padY * 12 + 'dvh)' : '';
  document.body.classList.toggle('oneh', !!SET.oneHand);
  document.body.classList.toggle('oneh-l', SET.oneHand === 2);
}
const curTheme = { bg: new THREE.Color(0x241a4d), a: new THREE.Color(), b: new THREE.Color(), floor: new THREE.Color(), amb: new THREE.Color() };
const tgtTheme = { bg: new THREE.Color(), a: new THREE.Color(), b: new THREE.Color(), floor: new THREE.Color(), amb: new THREE.Color() };
function themeTarget() {
  const c = G.feverOn ? CONFIG.feverColor : CONFIG.tierColors[G.tier];
  tgtTheme.bg.set(c.bg);
  tgtTheme.a.set(c.a);
  tgtTheme.b.set(c.b);
  tgtTheme.floor.set(c.floor);
  tgtTheme.amb.set(c.amb);
}
function updateTheme(dt) {
  themeTarget();
  const k = 1 - Math.exp(-dt * 3);
  curTheme.bg.lerp(tgtTheme.bg, k);
  curTheme.a.lerp(tgtTheme.a, k);
  curTheme.b.lerp(tgtTheme.b, k);
  curTheme.floor.lerp(tgtTheme.floor, k);
  curTheme.amb.lerp(tgtTheme.amb, k);
  scene.background.copy(curTheme.bg);
  scene.fog.color.copy(curTheme.bg);
  floorMat.color.copy(curTheme.floor);
  hemi.color.copy(curTheme.amb);
  stageLights[0].color.copy(curTheme.a);
  stageLights[1].color.copy(curTheme.b);
  beamMats[0].color.copy(curTheme.a);
  beamMats[1].color.copy(curTheme.b);
  beamMats[2].color.copy(curTheme.amb);
  bokehMat.color.copy(curTheme.b);
  stageMat.color.copy(curTheme.floor);
}
const bokehDummy = new THREE.Object3D();
function updateScene(dt, tm) {
  updateTheme(dt);
  const phase = G.state === 'play' || G.state === 'pause' ? G.t / G.beatDur : tm * 1.6;
  const beat = phase - Math.floor(phase);
  const pulse = 1 - beat;
  const scroll = G.state === 'play' || G.state === 'pause' || G.state === 'resume' ? G.t : tm;
  floorTex.offset.y = ((scroll * G.speed) / 4) % 1;
  const lowQ = qName() === 'low';
  for (let i = 0; i < 3; i++) {
    laneGlow[i] = Math.max(0, laneGlow[i] - dt * 4.5);
    glowMats[i].color.copy(laneColor[i]);
    glowMats[i].opacity = laneGlow[i] * 0.5 + (G.feverOn ? 0.12 : 0.04);
    ringMats[i].color.copy(laneColor[i]);
    rings[i].scale.setScalar(1 + laneGlow[i] * 0.25 + pulse * 0.05);
    noteMats[i].color.copy(laneColor[i]);
  }
  const inPlay = G.state === 'play' || G.state === 'pause' || G.state === 'resume' || G.state === 'fail';
  judgeBar.visible = inPlay;
  for (let i = 0; i < 3; i++) rings[i].visible = inPlay;
  judgeBar.scale.y = 1 + pulse * 0.8;
  for (let i = 0; i < 3; i++) {
    beams[i].rotation.z = Math.sin(tm * 0.7 + i * 2.1) * 0.35 * (i === 1 ? -1 : 1);
    beams[i].rotation.x = Math.cos(tm * 0.5 + i) * 0.12;
    beamMats[i].opacity = (lowQ ? 0.08 : 0.12) + pulse * 0.1 + G.tier * 0.02;
  }
  stageLights[0].intensity = 30 + pulse * 25;
  stageLights[1].intensity = 30 + (1 - pulse) * 25;
  const nb = lowQ ? CONFIG.pool.bokeh >> 1 : CONFIG.pool.bokeh;
  bokeh.count = nb;
  for (let i = 0; i < nb; i++) {
    const s = bokehSeed[i];
    bokehDummy.position.set(s[0] + Math.sin(tm * 0.3 * s[4] + s[3]) * 1.2, s[1] + Math.sin(tm * 0.5 * s[4] + s[3]) * 0.8, s[2]);
    bokehDummy.scale.setScalar(0.6 + pulse * 0.5 * s[4]);
    bokehDummy.updateMatrix();
    bokeh.setMatrixAt(i, bokehDummy.matrix);
  }
  bokeh.instanceMatrix.needsUpdate = true;
  G.beatPulse = pulse;
  G.beatPhase = beat;
  G.beatIdx = Math.floor(phase);
}
function updateCamera(dt) {
  G.shake = Math.max(0, G.shake - dt * CONFIG.render.shakeDecay);
  const s = G.shake * SET.shake;
  camera.position.set(camBase.x + (Math.random() - 0.5) * s * 0.5, camBase.y + (Math.random() - 0.5) * s * 0.4, camBase.z);
  camera.lookAt(camLook);
}
