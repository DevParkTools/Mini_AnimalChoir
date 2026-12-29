'use strict';
const callT = new Float64Array(80);
const callL = new Uint8Array(80);
let callN = 0;
let callP = 0;
let memPhase = -1;
let memRound = -1;
let memDot = -1;
const memBeatEl = $('#mem-beat');
const memDots = $$('i', memBeatEl);
const memMsg = $('#mem-msg');
G.buildMemory = function (song, diff) {
  const M = CONFIG.memory;
  const rounds = M.rounds[diff];
  song.bars = rounds * 2 + 1;
  nCount = 0;
  laneN.fill(0);
  lanePtr.fill(0);
  renderStart = 0;
  callN = 0;
  callP = 0;
  memPhase = -1;
  memRound = -1;
  memDot = -1;
  const rng = mulberry(((Date.now() & 0xffff) ^ 0x5bd1) + diff);
  const spb = 60 / song.bpm;
  for (let r = 0; r < rounds; r++) {
    const tier = Math.min(M.slots.length - 1, Math.floor((r * M.slots.length) / rounds));
    const slots = M.slots[tier];
    let prev = -1;
    let first = -1;
    let varied = false;
    for (let k = 0; k < slots.length; k++) {
      let lane = (rng() * 3) | 0;
      if (k === slots.length - 1 && !varied) lane = (first + 1 + ((rng() * 2) | 0)) % 3;
      if (k === 0) first = lane;
      else if (lane !== first) varied = true;
      if (lane === prev && rng() < 0.6) lane = (lane + 1 + ((rng() * 2) | 0)) % 3;
      prev = lane;
      callT[callN] = (r * 8 + slots[k]) * spb;
      callL[callN] = lane;
      callN++;
      addNote((r * 8 + 4 + slots[k]) * spb, lane, true);
    }
  }
  return nCount;
};
function setMemMsg(txt) {
  if (memMsg.textContent !== txt) memMsg.textContent = txt;
}
frameFns.push(() => {
  if (G.mode !== 'memory' || G.state !== 'play') return;
  while (callP < callN && G.t >= callT[callP]) {
    const l = callL[callP++];
    singAnimal(l);
    laneGlow[l] = 1;
    if (AU.ctx && AU.ctx.state === 'running') voice(l, CONFIG.memory.voiceNotes[l], AU.ctx.currentTime, 0.9);
    burst(LX[l], 0.5, 0, 6, laneColor[l], 3, 3, 0.5, 0.12, 8);
  }
  const bp = G.t / G.beatDur;
  if (bp < 0) {
    setMemMsg(t('memReady'));
    return;
  }
  const r = Math.floor(bp / 8);
  const w = bp - r * 8;
  const phase = w < 4 ? 0 : 1;
  const total = CONFIG.memory.rounds[G.diff];
  if (r >= total) {
    setMemMsg('');
    return;
  }
  if (phase !== memPhase || r !== memRound) {
    memPhase = phase;
    memRound = r;
    setMemMsg(t('memRound') + ' ' + (r + 1) + '/' + total + ' · ' + (phase ? t('memRepeat') : t('memListen')));
  }
  const dot = Math.floor(w) % 4;
  if (dot !== memDot) {
    memDot = dot;
    for (let i = 0; i < 4; i++) memDots[i].classList.toggle('on', i === dot);
  }
});

let runAch = [];
function toast(txt) {
  const d = el('div', 'toast', null, $('#toasts'));
  d.textContent = txt;
  d.addEventListener('animationend', () => d.remove());
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
}
function addGold(n) {
  SAVE.gold += n;
  saveSoon();
}
function unlockAch(id) {
  if (SAVE.ach[id]) return;
  const a = CONFIG.achievements.find((x) => x.id === id);
  if (!a) return;
  SAVE.ach[id] = 1;
  addGold(a.gold);
  runAch.push(a);
  toast('★ ' + nameOf(a) + ' +' + a.gold + 'G');
  SFX.coin();
}
const xpNeed = (lv) => CONFIG.reward.xpNeed + CONFIG.reward.xpGrow * (lv - 1);
const GN = { S: 4, A: 3, B: 2, C: 1, D: 0 };
const GL = ['D', 'C', 'B', 'A', 'S'];
function clearedCount() {
  const set = new Set();
  for (const k of Object.keys(SAVE.clears)) {
    const id = k.split('_')[0];
    if (id !== 'mem' && id !== 'boss' && id !== 'sq') set.add(id);
  }
  return set.size;
}
function applyRewards(res) {
  const R = CONFIG.reward;
  const rows = [];
  const song = G.song;
  const memory = G.mode === 'memory';
  const key = (memory ? 'mem' : song.id) + '_' + G.diff;
  const clear = !res.failed;
  let gold = Math.round((clear ? 1 : 0.4) * R.goldBase + res.acc * R.goldPerAcc + res.maxCombo * R.goldPerCombo + (clear ? R.goldClear : R.failGold));
  let xp = Math.round(R.xpBase + res.acc * R.xpPerAcc + res.score * R.xpPerScore + (clear ? R.xpClear : 0));
  rows.push([t('rGold'), '+' + gold, 'g']);
  rows.push([t('rXp'), '+' + xp, 'x']);
  if (clear) {
    if (!SAVE.flags.first) {
      SAVE.flags.first = 1;
      gold += R.firstGold;
      xp += R.firstXp;
      rows.push([t('rFirst'), '+' + R.firstGold + 'G +' + R.firstXp + 'XP', 'b']);
    }
    const prev = SAVE.clears[key];
    if (!prev) {
      const gb = R.gradeGold[res.grade] || 0;
      if (gb) {
        gold += gb;
        rows.push([t('rGrade') + ' (' + res.grade + ')', '+' + gb + 'G', 'g']);
      }
    }
    if (!prev || prev.s < res.score) SAVE.clears[key] = { g: GN[res.grade], s: res.score, a: Math.round(res.acc * 1000) };
    const ua = R.unlockAnimal[song.id];
    if (!memory && ua != null && !SAVE.animals[ua]) {
      SAVE.animals[ua] = 1;
      rows.push([t('rAnimal').replace('{a}', nameOf(CONFIG.animals[ua])), '★', 'b']);
      applyAnimalState();
      G.newAnimal = ua;
    }
    const pool = CONFIG.costumes.filter((c) => !SAVE.owned.includes(c.id));
    const firstDrop = SAVE.owned.length === 0;
    if (pool.length && (firstDrop || Math.random() < 0.4)) {
      const c = firstDrop ? pool[0] : pool[(Math.random() * pool.length) | 0];
      SAVE.owned.push(c.id);
      rows.push([t('rCostume').replace('{c}', nameOf(c)), '♥', 'b']);
      if (firstDrop && SAVE.equip[0] === -1) SAVE.equip[0] = c.id;
      applyAnimalState();
    }
    unlockAch('clear1');
    const cc = clearedCount();
    if (cc >= 5) unlockAch('clear5');
    if (cc >= CONFIG.songs.filter((x) => !x.boss).length) unlockAch('clearAll');
    if (G.diff === 2 && !memory) unlockAch('hard1');
    if (!res.counts[2] && !res.counts[3]) unlockAch('fullcombo');
    if (res.grade === 'S') unlockAch('gradeS');
    if (memory) unlockAch('mem1');
    if (song.boss && !memory) {
      unlockAch('boss1');
      gold += R.bossGold;
      rows.push([t('rBoss'), '+' + R.bossGold + 'G', 'b']);
    }
  } else unlockAch('fail1');
  if (SAVE.owned.length >= 3) unlockAch('costume3');
  if (SAVE.owned.length >= CONFIG.costumes.length) unlockAch('costumeAll');
  if (SAVE.animals.every((v) => v)) unlockAch('animals');
  if (res.maxCombo >= 100) unlockAch('combo100');
  if (res.counts[0] >= 50) unlockAch('perfect50');
  if (SAVE.flags.plays >= 10) unlockAch('plays10');
  if (SAVE.flags.plays >= 50) unlockAch('plays50');
  for (const a of runAch) rows.push([t('rAch').replace('{a}', nameOf(a)), '+' + a.gold + 'G', 'b']);
  runAch = [];
  const lv0 = SAVE.lvl;
  SAVE.xp += xp;
  while (SAVE.xp >= xpNeed(SAVE.lvl) && SAVE.lvl < 99) {
    SAVE.xp -= xpNeed(SAVE.lvl);
    SAVE.lvl++;
    const lg = R.levelGold * SAVE.lvl;
    gold += lg;
    rows.push([t('rLvl').replace('{n}', SAVE.lvl), '+' + lg + 'G', 'b']);
  }
  if (SAVE.lvl >= 5) unlockAch('lvl5');
  if (SAVE.lvl >= 10) unlockAch('lvl10');
  addGold(gold);
  if (SAVE.gold >= 3000) unlockAch('rich');
  for (const a of runAch) rows.push([t('rAch').replace('{a}', nameOf(a)), '+' + a.gold + 'G', 'b']);
  runAch = [];
  saveNow();
  G.reward = { rows, lvlUp: SAVE.lvl > lv0 };
}
on('end', (res) => {
  applyRewards(res);
  document.body.classList.remove('boss');
  memBeatEl.classList.remove('show');
  setMemMsg('');
  if (!res.failed) {
    fireworks(6);
    for (let i = 0; i < 4; i++) singAnimal(i);
  }
  audioResume().then(() => {
    if (!res.failed) SFX.fanfare();
    if (G.reward.lvlUp) setTimeout(() => SFX.levelUp(), 700);
  });
});
on('result-rows', (res, box) => {
  const sub = el('div', 'sub', pick(res.failed || res.grade === 'D' || res.grade === 'C' ? 'bClearLo' : 'bClearHi'));
  box.appendChild(sub);
  G.reward.rows.forEach((r, i) => {
    const d = el('div', 'rwd', '<span></span><b></b>', box);
    d.firstChild.textContent = r[0];
    d.lastChild.textContent = r[1];
    d.style.animationDelay = 0.25 + i * 0.28 + 's';
    if (r[2] === 'b') d.style.background = 'linear-gradient(90deg,#ffd24a55,#ff5fa855)';
  });
});

let lastBanter = 0;
function say(key, extra) {
  const n = now();
  if (n - lastBanter < 1100) return;
  lastBanter = n;
  let s = pick(key);
  if (extra != null) s = s.replace('{n}', extra);
  banter(s);
}
on('judge', (j, lane) => {
  const si = lane < 3 ? lane : 0;
  if (j <= 1) {
    singAnimal(si);
    if (G.combo > 0 && G.combo % 10 === 0) say('bCombo', G.combo);
    if (G.combo >= 10) unlockAch('combo10');
    if (G.combo >= 30) unlockAch('combo30');
    if (j === 0) {
      unlockAch('perf1');
      if (G.perfectRun > 0 && G.perfectRun % CONFIG.fx.fireworkEvery === 0) fireworks(CONFIG.fx.fireworkCount);
    }
  } else if (j === 2) {
    if (!AN[si].locked) AN[si].wob = CONFIG.fx.wobbleTime;
  } else {
    let k = si;
    if (AN[k].locked) k = AN.findIndex((a, idx) => idx < 4 && !a.locked);
    if (k >= 0) fallAnimal(k);
    say('bMiss');
  }
  if (G.song && G.song.boss) {
    const W = CONFIG.judge.weight;
    let a = 0;
    for (let i = 0; i < 4; i++) a += G.counts[i] * W[i];
    $('#boss-hp').value = clamp(1 - a / Math.max(1, G.total), 0, 1);
  }
});
on('tier', (n) => {
  if (n > 0 && G.state === 'play') {
    say('bTier');
    fireworks(1);
  }
});
on('fever', (v) => {
  if (v) {
    unlockAch('fever');
    say('bFever');
    fireworks(3);
    G.shake = Math.max(G.shake, 0.6);
  }
});
on('start', (song) => {
  runAch = [];
  G.reward = null;
  const boss = !!song.boss && G.mode !== 'memory';
  document.body.classList.toggle('boss', boss);
  BOSS.g.visible = boss;
  $('#boss-name').textContent = nameOf(CONFIG.boss);
  $('#boss-hp').value = 1;
  const mem = G.mode === 'memory';
  memBeatEl.classList.toggle('show', mem);
  setMemMsg('');
  if (mem) $('#songname').textContent = t('modeM');
  G.afterQuit = 'select';
  applyAnimalState();
});
on('state', (s) => {
  if (s === 'title' || s === 'select' || s === 'collection') {
    BOSS.g.visible = false;
    document.body.classList.remove('boss');
    memBeatEl.classList.remove('show');
  }
  if (s === 'slots') renderSlots();
  if (s === 'select') renderSelect();
  if (s === 'collection') renderCollection();
  if (s === 'title') renderTitleStat();
});
