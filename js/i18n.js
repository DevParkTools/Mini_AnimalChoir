'use strict';
let saveTimer = 0;
function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    if (SAVE.slot >= 0) {
      SAVE.ts = Date.now();
      ROOT.slots[SAVE.slot] = snapshot();
    }
    Store.set(CONFIG.slotKey, JSON.stringify({ v: 2, settings: SAVE.settings, slots: ROOT.slots }));
  } catch (e) {}
}
function saveSoon() {
  if (!saveTimer) saveTimer = setTimeout(saveNow, 400);
}

const I = { ko: {}, en: {} };
const t = (k) => (I[SET.lang] && I[SET.lang][k]) ?? I.ko[k] ?? k;
const pick = (k) => {
  const a = t(k);
  return Array.isArray(a) ? a[(Math.random() * a.length) | 0] : a;
};
Object.assign(I.ko, {
  title: '음치 당나귀 합창단',
  tagline: '본인만 모릅니다',
  start: '게임 시작',
  keyhint: 'D·F·J (또는 ←↓→) · 터치 · ESC 일시정지',
  paused: '일시정지',
  resume: '계속하기',
  retry: '다시하기',
  quit: '나가기',
  toTitle: '처음으로',
  score: '점수',
  j0: '퍼펙트',
  j1: '굿',
  j2: '배드',
  j3: '미스',
  clear: '합창 성공',
  failed: '합창단 해산',
  acc: '정확도',
  maxCombo: '최대 콤보',
  totalScore: '점수',
  count: ['퍼펙트', '굿', '배드', '미스']
});
Object.assign(I.en, {
  title: 'Tone-Deaf Donkey Choir',
  tagline: 'Hold the beat. Keep the choir standing.',
  start: 'Start',
  keyhint: 'D·F·J (or ←↓→) · Touch · ESC to pause',
  paused: 'Paused',
  resume: 'Resume',
  retry: 'Retry',
  quit: 'Quit',
  toTitle: 'Title',
  score: 'SCORE',
  j0: 'PERFECT!',
  j1: 'GOOD!',
  j2: 'BAD…',
  j3: 'MISS!',
  clear: 'Choir Success!',
  failed: 'Choir Disbanded',
  acc: 'Accuracy',
  maxCombo: 'Max Combo',
  totalScore: 'Score',
  count: ['Perfect', 'Good', 'Bad', 'Miss']
});
function applyLang() {
  document.documentElement.lang = SET.lang;
  for (const e of $$('[data-i]')) {
    const v = t(e.dataset.i);
    if (typeof v === 'string') e.textContent = v;
  }
  emit('lang');
}

const app = $('#app');
const canvas = $('#gl');
const ui = $('#ui');
const G = {
  state: 'boot',
  w: 1,
  h: 1,
  t: 0,
  perfOrigin: 0,
  runAudio: false,
  song: null,
  songIdx: 0,
  diff: 1,
  mode: 'rhythm',
  score: 0,
  combo: 0,
  maxCombo: 0,
  counts: new Int32Array(4),
  life: 100,
  fever: 0,
  feverT: 0,
  feverOn: false,
  total: 0,
  judged: 0,
  endT: 0,
  songEnd: 0,
  beatDur: 0.6,
  stepDur: 0.15,
  approach: 1.6,
  speed: 15,
  tier: 0,
  invincible: 0,
  god: false,
  failed: false,
  slow: 1,
  shake: 0,
  frames: 0,
  autoQ: 'high',
  autoScale: 1,
  photo: false,
  revived: false,
  resumeCd: 0,
  resumeAt: 0,
  pausedAt: 0,
  perfectRun: 0,
  lastJudge: 3,
  ctxLoss: false
};
const SCREENS = { title: 'scr-title', pause: 'scr-pause', result: 'scr-result' };
function showScreen(id) {
  for (const s of $$('.screen')) if (!s.classList.contains('overlay')) s.classList.toggle('on', s.id === id);
}
function go(state, screen) {
  G.state = state;
  const c = document.body.classList;
  for (const x of Array.from(c)) if (x.startsWith('st-')) c.remove(x);
  c.add('st-' + state);
  showScreen(screen !== undefined ? screen : SCREENS[state] || '');
  emit('state', state);
}
