'use strict';
const frameFns = [];
let lastFrame = now();
let lastRender = 0;
let running = true;
let rafId = 0;
function frame(ts) {
  rafId = requestAnimationFrame(frame);
  if (!running) return;
  try {
    frameBody();
  } catch (e) {
    running = false;
    if (G.fatal) G.fatal(e);
    else console.error(e);
  }
}
function frameBody() {
  const n = now();
  const cap = SET.fps > 0 ? SET.fps : 0;
  if (cap && n - lastRender < 1000 / cap - 1.5) return;
  const rawDt = (n - lastFrame) / 1000;
  lastFrame = n;
  lastRender = n;
  const dt = clamp(rawDt, 0, CONFIG.render.dtMax);
  G.frames++;
  if (resizeQueued) {
    resizeQueued = false;
    resize();
  }
  const c = AU.ctx;
  const run = !!c && c.state === 'running';
  if (G.state === 'play') {
    if (run && !G.runAudio) {
      AU.origin = c.currentTime - G.t;
      G.runAudio = true;
    } else if (!run && G.runAudio) {
      G.perfOrigin = n - G.t * 1000;
      G.runAudio = false;
    }
    G.t = songNow(n);
    if (G.runAudio) G.perfOrigin = n - G.t * 1000;
    if (!isFinite(G.t)) {
      quitToTitle();
      return;
    }
    musicSchedule();
    updateGame(dt);
  } else if (G.state === 'resume') tickResume();
  if (G.state === 'play' || G.state === 'pause' || G.state === 'resume' || G.state === 'fail') renderNotes();
  else {
    for (let l = 0; l < 3; l++) noteMeshes[l].count = 0;
  }
  const tm = n / 1000;
  updateScene(dt * G.slow, tm);
  for (let i = 0; i < frameFns.length; i++) frameFns[i](dt * G.slow, tm, dt);
  updateParticles(dt * G.slow);
  updateCamera(dt);
  refreshHud();
  if (G.state !== 'title' || G.photo || G.frames < 4) {
    Look.step(dt);
    renderer.render(scene, camera);
    Look.post();
  }
  if (G.frames === 2) {
    const b = $('#boot');
    if (b) b.remove();
  }
}
