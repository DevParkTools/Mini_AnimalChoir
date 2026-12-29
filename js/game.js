'use strict';
function buildChart(song, dk) {
  const d = CONFIG.diffs[dk];
  const spb = 60 / song.bpm;
  const st = spb / 4;
  const rh = song.rh[d.id];
  const rng = mulberry(song.seed * 131 + dk * 977);
  nCount = 0;
  laneN.fill(0);
  lanePtr.fill(0);
  renderStart = 0;
  let prev = 1;
  let prevStep = -99;
  for (let bar = 0; bar < song.bars - 1; bar++) {
    const mask = CONFIG.RH[rh[bar % rh.length]];
    for (let s = 0; s < 16; s++) {
      const ch = mask[s];
      if (ch !== 'x' && ch !== 'X') continue;
      const gs = bar * 16 + s;
      const r = rng();
      let lane;
      if (gs - prevStep <= 1) lane = prev === 1 ? (r < 0.5 ? 0 : 2) : 1;
      else if (dk === 0 && r < 0.25) lane = prev;
      else lane = (prev + 1 + (r < 0.5 ? 0 : 1)) % 3;
      addNote(gs * st, lane, false);
      if (ch === 'X') addNote(gs * st, (lane + 1 + (rng() < 0.5 ? 0 : 1)) % 3, false);
      prev = lane;
      prevStep = gs;
    }
  }
  return nCount;
}

function resetRun() {
  G.score = 0;
  G.combo = 0;
  G.maxCombo = 0;
  G.counts.fill(0);
  G.life = CONFIG.life.start;
  G.fever = 0;
  G.feverT = 0;
  G.feverOn = false;
  G.judged = 0;
  G.failed = false;
  G.revived = false;
  G.invincible = 0;
  G.tier = 0;
  G.perfectRun = 0;
  G.shake = 0;
  G.slow = 1;
  laneGlow.fill(0);
  hudDirty = true;
}
function startSong(idx, diff, mode) {
  audioInit();
  audioResume();
  G.mode = mode || 'rhythm';
  const song = G.mode === 'memory' && CONFIG.memory ? CONFIG.memory.song : CONFIG.songs[idx];
  G.songIdx = idx;
  G.song = song;
  G.quick = !!song.quick;
  G.diff = diff;
  G.beatDur = 60 / song.bpm;
  G.stepDur = G.beatDur / 4;
  G.approach = CONFIG.diffs[diff].approach;
  G.speed = (CONFIG.track.judgeZ - CONFIG.track.spawnZ) / G.approach;
  resetRun();
  const n = emitBuild(song, diff);
  G.total = n;
  const last = nCount ? nT[nCount - 1] : 0;
  G.songEnd = song.bars * G.beatDur * 4;
  G.endT = Math.max(G.songEnd, last + 1) + CONFIG.audio.endHold;
  MU.total = song.bars * 16;
  MU.step = -CONFIG.audio.leadBeats * 4;
  const lead = CONFIG.audio.leadBeats * G.beatDur;
  G.t = -lead;
  G.perfOrigin = now() + lead * 1000;
  const c = AU.ctx;
  if (c && c.state === 'running') {
    AU.origin = c.currentTime + lead;
    G.runAudio = true;
  } else G.runAudio = false;
  if (!Versus.on) {
    SAVE.flags.plays++;
    saveSoon();
  }
  $('#songname').textContent = song[SET.lang] || song.ko;
  hudDirty = true;
  go('play', '');
  requestWake();
  emit('start', song, diff);
}
function emitBuild(song, diff) {
  if (G.mode === 'memory' && G.buildMemory) return G.buildMemory(song, diff);
  return buildChart(song, diff);
}

let hudDirty = true;
const hud = {
  sc: $('#sc'),
  combo: $('#combo'),
  comboN: $('#combo-n'),
  life: $('#life'),
  fever: $('#fever'),
  prog: $('#prog'),
  judge: $('#judge'),
  banter: $('#banter'),
  cd: $('#cd'),
  lastLife: -1,
  lastFever: -1,
  lastProg: -1,
  flip: false
};
function setBar(e, v, key) {
  const q = Math.round(v * 200) / 200;
  if (hud[key] !== q) {
    hud[key] = q;
    e.value = q;
  }
}
function refreshHud() {
  if (hudDirty) {
    hudDirty = false;
    hud.sc.textContent = Math.round(G.score);
    hud.comboN.textContent = G.combo;
    hud.combo.classList.toggle('show', G.combo >= 2);
  }
  setBar(hud.life, G.life / CONFIG.life.max, 'lastLife');
  setBar(hud.fever, G.feverOn ? G.feverT / CONFIG.fever.duration : G.fever / CONFIG.fever.max, 'lastFever');
  setBar(hud.prog, G.songEnd > 0 ? clamp(G.t / G.songEnd, 0, 1) : 0, 'lastProg');
}
function popJudge(j) {
  hud.flip = !hud.flip;
  hud.judge.className = 'j' + j + (hud.flip ? ' pa' : ' pb');
  hud.judge.textContent = t('j' + j);
  if (G.combo >= 2) {
    hud.combo.classList.remove('pa', 'pb');
    hud.combo.classList.add(hud.flip ? 'pa' : 'pb');
  }
}
function banter(txt) {
  hud.banter.textContent = txt;
  hud.banter.className = hud.flip ? 'pa' : 'pb';
  hud.flip = !hud.flip;
}

function vibrate(ms) {
  if (SET.vibe && navigator.vibrate) {
    try {
      navigator.vibrate(ms);
    } catch (e) {}
  }
}
function songNow(ts) {
  const c = AU.ctx;
  if (G.runAudio && c && c.state === 'running') return c.currentTime - AU.origin - clamp((now() - ts) / 1000, 0, 0.12);
  return (ts - G.perfOrigin) / 1000;
}
function setTier(n) {
  if (n !== G.tier) {
    G.tier = n;
    emit('tier', n);
  }
}
function tierFor(c) {
  let r = 0;
  for (let i = 0; i < CONFIG.tiers.length; i++) if (c >= CONFIG.tiers[i]) r = i;
  return r;
}
function applyJudge(j, lane) {
  const J = CONFIG.judge;
  const dm = CONFIG.diffs[G.diff];
  G.counts[j]++;
  G.judged++;
  G.lastJudge = j;
  if (j <= 1) {
    G.combo++;
    if (G.combo > G.maxCombo) G.maxCombo = G.combo;
  } else G.combo = 0;
  if (j === 0) G.perfectRun++;
  else G.perfectRun = 0;
  const mul = (1 + Math.min(G.combo, J.comboBonusMax) * J.comboBonus) * (G.feverOn ? CONFIG.fever.mult : 1) * dm.scoreMul;
  G.score += J.score[j] * mul;
  let dl = J.life[j];
  if (dl < 0) dl *= dm.lifeMul * (G.quick ? CONFIG.quick.lifeMul : 1);
  if (!(dl < 0 && (G.invincible > 0 || G.god))) G.life = clamp(G.life + dl, G.quick ? 1 : 0, CONFIG.life.max);
  if (!G.feverOn) {
    G.fever = clamp(G.fever + J.fever[j] * (G.quick ? CONFIG.quick.feverMul : 1), 0, CONFIG.fever.max);
    if (G.fever >= CONFIG.fever.max) {
      G.feverOn = true;
      G.feverT = CONFIG.fever.duration;
      G.fever = 0;
      document.body.classList.add('fever-on');
      emit('fever', true);
    }
  }
  setTier(tierFor(G.combo));
  hudDirty = true;
  popJudge(j);
  if (j === 3) {
    SFX.miss();
    vibrate(30);
  } else {
    SFX.hit(j, lane);
    if (j === 0) vibrate(8);
  }
  emit('judge', j, lane);
  if (G.life <= 0 && G.state === 'play') failRun();
}
function failRun() {
  if (G.beforeFail && G.beforeFail()) return;
  finishRun(true);
}
function missNote(i) {
  nState[i] = 2;
  lanePtr[nLane[i]]++;
  applyJudge(3, nLane[i]);
}
function judgeInput(lane, ts) {
  if (G.state !== 'play') return;
  laneGlow[lane] = 1;
  const w = CONFIG.judge.windows;
  const k = SET.sens * (G.quick ? CONFIG.quick.winMul : 1);
  const ht = songNow(ts) - SET.offset / 1000;
  const list = laneList[lane];
  while (lanePtr[lane] < laneN[lane]) {
    const i = list[lanePtr[lane]];
    if (nT[i] - ht < -w[2] * k) missNote(i);
    else break;
  }
  if (G.state !== 'play' || lanePtr[lane] >= laneN[lane]) {
    emit('ghost', lane);
    return;
  }
  const i = list[lanePtr[lane]];
  const dt = nT[i] - ht;
  const ad = Math.abs(dt);
  if (dt > w[2] * k) {
    emit('ghost', lane);
    return;
  }
  const j = ad <= w[0] * k ? 0 : ad <= w[1] * k ? 1 : 2;
  nState[i] = 1;
  lanePtr[lane]++;
  G.lastDt = dt;
  applyJudge(j, lane);
  emit('hitnote', lane, j, i);
}
function updateGame(dt) {
  const w2 = CONFIG.judge.windows[2] * SET.sens * (G.quick ? CONFIG.quick.winMul : 1);
  const ht = G.t - SET.offset / 1000;
  for (let l = 0; l < 3; l++) {
    const list = laneList[l];
    while (lanePtr[l] < laneN[l]) {
      const i = list[lanePtr[l]];
      if (ht - nT[i] > w2) {
        missNote(i);
        if (G.state !== 'play') return;
      } else break;
    }
  }
  if (G.invincible > 0) G.invincible -= dt;
  if (G.feverOn) {
    G.feverT -= dt;
    if (G.feverT <= 0) {
      G.feverOn = false;
      document.body.classList.remove('fever-on');
      emit('fever', false);
    }
  }
  if (G.t >= G.endT || (G.judged >= G.total && G.t >= G.songEnd + 0.4)) finishRun(false);
}

function gradeOf(acc) {
  const g = CONFIG.grade;
  return acc >= g[0] ? 'S' : acc >= g[1] ? 'A' : acc >= g[2] ? 'B' : acc >= g[3] ? 'C' : 'D';
}
function finishRun(failed) {
  if (G.state === 'result' || Versus.on) return;
  G.failed = failed;
  const W = CONFIG.judge.weight;
  let a = 0;
  for (let i = 0; i < 4; i++) a += G.counts[i] * W[i];
  const acc = clamp(a / Math.max(1, G.total), 0, 1);
  const res = { failed, acc, grade: failed ? 'D' : gradeOf(acc), score: Math.round(G.score), maxCombo: G.maxCombo, counts: Array.from(G.counts), total: G.total };
  G.result = res;
  stopAudioNow();
  releaseWake();
  document.body.classList.remove('fever-on');
  go('result');
  emit('end', res);
  renderResult(res);
}
function renderResult(res) {
  const g = $('#res-grade');
  g.textContent = res.grade;
  g.className = 'grade g-' + res.grade;
  $('#res-title').textContent = res.failed ? t('failed') : t('clear');
  const b = $('#res-body');
  b.innerHTML = '';
  const rows = [
    ['🏆 ' + t('totalScore'), res.score],
    ['🎯 ' + t('acc'), (res.acc * 100).toFixed(1) + '%'],
    ['🔥 ' + t('maxCombo'), res.maxCombo]
  ];
  const cn = t('count');
  const cic = ['💎 ', '✨ ', '👍 ', '💥 '];
  for (let i = 0; i < 4; i++) rows.push([cic[i] + cn[i], res.counts[i]]);
  for (const r of rows) el('div', 'rwd', '<span>' + r[0] + '</span><b>' + r[1] + '</b>', b);
  emit('result-rows', res, b);
}
function quitToTitle() {
  stopAudioNow();
  releaseWake();
  document.body.classList.remove('fever-on');
  go(G.afterQuit || 'title');
}
function stopAudioNow() {
  G.runAudio = false;
  MU.step = MU.total;
}

function pauseGame() {
  if (G.state !== 'play') return;
  G.t = songNow(now());
  G.pausedAt = now();
  go('pause');
  if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend().catch(() => {});
  releaseAllInput();
  releaseWake();
}
function resumeGame() {
  if (G.state !== 'pause') return;
  go('resume', '');
  G.resumeCd = CONFIG.resumeCount;
  G.resumeAt = now();
  hud.cd.textContent = G.resumeCd;
}
function finishResume() {
  const done = () => {
    if (G.state !== 'resume') return;
    G.perfOrigin = now() - G.t * 1000;
    G.runAudio = false;
    go('play', '');
    requestWake();
  };
  if (AU.ctx) AU.ctx.resume().then(done, done);
  else done();
}
function tickResume() {
  if (G.state !== 'resume' || G.resuming) return;
  if (now() - G.resumeAt >= CONFIG.resumeStep * 1000) {
    G.resumeAt = now();
    G.resumeCd--;
    if (G.resumeCd <= 0) {
      G.resuming = true;
      hud.cd.textContent = '';
      const fin = () => {
        G.resuming = false;
      };
      finishResume();
      setTimeout(fin, 50);
    } else hud.cd.textContent = G.resumeCd;
  }
}

let wakeLock = null;
async function requestWake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    }
  } catch (e) {
    wakeLock = null;
  }
}
