'use strict';
$('#btn-pause').addEventListener('click', () => {
  unlockAudioOnce();
  pauseGame();
});
$('#btn-resume').addEventListener('click', resumeGame);
$('#btn-retry').addEventListener('click', () => startSong(G.songIdx, G.diff, G.mode));
$('#btn-quit').addEventListener('click', quitToTitle);
$('#btn-res-retry').addEventListener('click', () => startSong(G.songIdx, G.diff, G.mode));
$('#btn-res-title').addEventListener('click', quitToTitle);
$('#btn-start').addEventListener('click', () => {
  unlockAudioOnce();
  SFX.ui();
  if (Bus['title-start']) emit('title-start');
  else startSong(0, 1, 'rhythm');
});

applyLaneColors();
layoutPads();
applyLang();
resize();
go('title');
on('hitnote', (lane, j) => {
  burst(LX[lane], 0.4, 0, j === 0 ? 14 : 8, j === 0 ? 0xfff04a : j === 1 ? 0x7dffb0 : 0x9ab0ff, 4, 3, 0.6, 0.12, 9);
});
on('judge', (j) => {
  if (j === 3) G.shake = Math.max(G.shake, 0.45);
});
G.dbg = { startSong, finishRun, pauseGame, resumeGame, quitToTitle, applyJudge, nT, nLane, nState, laneList, laneN, lanePtr, judgeInput, songNow, get nCount() { return nCount; }, renderer, camera, scene };
window.__G = G;

Object.assign(I.ko, {
  titleEye: 'ANIMAL CHOIR CHAOS',
  slotTitle: '저장 슬롯 선택',
  slotN: '슬롯 {n}',
  slotEmpty: '비어 있음',
  slotNew: '새로 시작',
  slotInfo: '클리어 {c}곡 · 업적 {a}개',
  slotAnimals: '단원 {n}/4',
  slotDel: '삭제',
  slotDelAsk: '슬롯 {n}의 데이터를 삭제할까요? 되돌릴 수 없습니다.',
  slotDeleted: '슬롯을 삭제했습니다',
  changeSlot: '슬롯 변경',
  achievements: '업적',
  achDone: '달성',
  introSkip: '탭해서 건너뛰기',
  selectSong: '곡 선택',
  modeR: '리듬',
  modeM: '기억 따라치기',
  d0: '쉬움',
  d1: '보통',
  d2: '어려움',
  play: '플레이',
  back: '뒤로',
  collection: '컬렉션',
  help: '단축키·도움말',
  gold: '골드',
  locked: '잠김',
  bossLock: '곡 {n}개를 클리어하면 열립니다',
  best: '최고',
  memDesc: '동물들이 4박자로 소리를 냅니다. 같은 순서로 따라 입력하세요. 라운드가 진행될수록 패턴이 길어집니다.',
  rGold: '골드',
  rXp: '경험치',
  rFirst: '첫 클리어 보너스',
  rGrade: '등급 보너스',
  rLvl: '레벨 업 Lv {n}',
  rAnimal: '새 단원 합류: {a}',
  rCostume: '의상 획득: {c}',
  rAch: '업적: {a}',
  rBoss: '늑대 심사 통과',
  failTitle: '합창단이 무너졌습니다',
  failSub: '광고를 보면 합창단이 다시 모입니다',
  adWatch: '광고 보고 이어하기',
  giveUp: '포기하기',
  adLabel: '광고 (가짜 광고입니다)',
  adSkip: '건너뛰기',
  adNo: '잡을 수 있으면 잡아보세요',
  adClaim: '보상 받기',
  adGags: ['젖소 무늬 염색 — 하루면 빠집니다', '당나귀 전용 목캔디 — 효과는 보장하지 않습니다', '양털 귀마개 — 당나귀 옆자리 필수품', '돼지 전용 진흙 정기구독'],
  memListen: '잘 들어보세요',
  memRepeat: '같은 순서로 입력하세요',
  memRound: '라운드',
  memReady: '준비',
  bossName: '늑대 심사위원',
  gift: '환영 선물 +{g}G',
  buy: '구매',
  equip: '착용',
  unequip: '해제',
  noCostume: '의상 없음',
  tapAnimal: '동물을 선택해 의상을 고르세요',
  newAnimalHint: '곡을 클리어하면 새 단원이 합류합니다',
  helpLines: [
    ['D · F · J', '왼쪽 · 가운데 · 오른쪽 레인 (←↓→ 도 가능)'],
    ['ESC', '일시정지 / 계속하기'],
    ['F', '전체화면 (플레이 중엔 레인 키)'],
    ['P', '촬영 모드 (플레이 중)'],
    ['터치', '화면 아래 3개 패드를 눌러!'],
    ['기억 모드', '동물이 4박자로 소리 → 같은 순서로 입력']
  ],
  bCombo: ['{n} 콤보', '좋은 흐름입니다', '손이 박자를 기억하고 있네요', '{n}! 합창단이 호흡을 맞춥니다'],
  bMiss: ['당나귀가 반음 올렸습니다', '박자가 흐트러졌어요', '합창단이 휘청입니다', '괜찮아요, 박자를 다시 잡아봐요', '돼지가 귀를 막았습니다'],
  bFever: ['피버 타임! 무대가 달아오릅니다', '합창단이 최고조에 올랐어요'],
  bTier: ['분위기가 올라옵니다', '조명이 밝아집니다', '무대가 달아오릅니다'],
  bClearHi: ['합창단이 기립 박수를 받았습니다', '완벽에 가까운 무대였어요'],
  bClearLo: ['무사히 마쳤습니다', '다음엔 박자를 더 정확하게 잡아봐요']
});
Object.assign(I.en, {
  titleEye: 'ANIMAL CHOIR CHAOS',
  slotTitle: 'Select Save Slot',
  slotN: 'Slot {n}',
  slotEmpty: 'Empty',
  slotNew: 'New Game',
  slotInfo: '{c} cleared · {a} achievements',
  slotAnimals: 'Members {n}/4',
  slotDel: 'Delete',
  slotDelAsk: 'Delete the data in slot {n}? This cannot be undone.',
  slotDeleted: 'Slot deleted',
  changeSlot: 'Change Slot',
  achievements: 'Achievements',
  achDone: 'Done',
  introSkip: 'Tap to skip',
  selectSong: 'Select Song',
  modeR: 'Rhythm',
  modeM: 'Echo Mode',
  d0: 'Easy',
  d1: 'Normal',
  d2: 'Hard',
  play: 'Play',
  back: 'Back',
  collection: 'Collection',
  help: 'Keys & Help',
  gold: 'Gold',
  locked: 'Locked',
  bossLock: 'Clear {n} songs to unlock',
  best: 'Best',
  memDesc: 'Animals call out 4 beats. Repeat them in the same order. Patterns grow longer each round.',
  rGold: 'Gold',
  rXp: 'XP',
  rFirst: 'First Clear Bonus',
  rGrade: 'Rank Bonus',
  rLvl: 'Level Up! Lv {n}',
  rAnimal: 'New member joined: {a}',
  rCostume: 'Costume: {c}',
  rAch: 'Achievement: {a}',
  rBoss: 'Boss Defeated',
  failTitle: 'The choir collapsed…',
  failSub: 'Watch an ad and the choir reunites',
  adWatch: 'Watch Ad to Revive',
  giveUp: 'I give up',
  adLabel: 'Ad (fake)',
  adSkip: 'Skip',
  adNo: 'Catch it if you can',
  adClaim: 'Claim Reward',
  adGags: ['Cow Spot Dye — fades in a day', 'Donkey Throat Candy — no promises', 'Wool Earplugs — for sitting near the donkey', 'Pig Mud Subscription'],
  memListen: 'Listen up!',
  memRepeat: 'Repeat it!',
  memRound: 'Round',
  memReady: 'Ready',
  bossName: 'Judge Wolf',
  gift: 'Welcome gift +{g}G',
  buy: 'Buy',
  equip: 'Equip',
  unequip: 'Remove',
  noCostume: 'No costume',
  tapAnimal: 'Tap an animal to dress it up',
  newAnimalHint: 'Clear songs to meet new members',
  helpLines: [
    ['D · F · J', 'Left · Middle · Right lane (←↓→ also works)'],
    ['ESC', 'Pause / Resume'],
    ['F', 'Fullscreen (lane key while playing)'],
    ['P', 'Photo mode (while playing)'],
    ['Touch', 'Tap the 3 pads at the bottom!'],
    ['Echo mode', 'Animals call 4 beats → repeat in order']
  ],
  bCombo: ['Combo {n}', 'Good rhythm', 'Your hands remember the beat', '{n}! The choir is in sync'],
  bMiss: ['The donkey went half a step up', 'The beat slipped', 'The choir is wobbling', 'It is fine, find the beat again', 'The pig covered its ears'],
  bFever: ['Fever Time! The stage heats up', 'The choir is at its peak'],
  bTier: ['The mood is rising', 'The lights are brightening', 'The stage is heating up'],
  bClearHi: ['The choir got a standing ovation', 'A near-perfect performance'],
  bClearLo: ['Made it through', 'Aim for a tighter beat next time']
});
SCREENS.slots = 'scr-slots';
SCREENS.select = 'scr-select';
SCREENS.collection = 'scr-collection';
SCREENS.help = 'scr-help';
SCREENS.fail = 'scr-fail';
const nameOf = (o) => o[SET.lang] || o.ko;
const SC = CONFIG.scales;
function degNote(song, deg, oct) {
  const sc = SC[song.scale];
  const n = sc.length;
  return song.root + sc[((deg % n) + n) % n] + 12 * Math.floor(deg / n) + (oct || 0);
}

const MCFG = CONFIG.music;
MU.stepFn = (song, s, tm) => {
  if (s < 0) {
    if (s % 4 === 0) tone('square', s === -4 ? 1800 : 1200, tm, 0.05, 0.22, AU.bgm);
    return;
  }
  const bar = s >> 4;
  const st = s & 15;
  const dr = song.drums;
  if (bar >= song.bars - 1) {
    if (st === 0) {
      tone('sine', 150, tm, 0.2, MCFG.kickVol, AU.bgm, 42);
      noiseHit(tm, 0.7, 0.2, AU.bgm, 5000);
      for (const d of [0, 2, 4, 7]) tone('triangle', midi(degNote(song, d, 0)), tm, G.beatDur * 3, 0.12, AU.bgm);
    }
    return;
  }
  if (dr.k[st] === 'x') tone('sine', 150, tm, 0.16, MCFG.kickVol, AU.bgm, 42);
  if (dr.s[st] === 'x') {
    noiseHit(tm, 0.12, MCFG.snareVol, AU.bgm, 1800, 'bandpass');
    tone('triangle', 210, tm, 0.08, 0.22, AU.bgm, 120);
  }
  if (dr.h[st] === 'x') noiseHit(tm, st % 4 === 2 ? 0.07 : 0.035, MCFG.hatVol, AU.bgm, 7500);
  const d = song.prog[bar % song.prog.length];
  if (song.bass[st] === 'x') {
    const f = midi(degNote(song, d, -MCFG.bassOct));
    tone('triangle', f, tm, G.stepDur * 1.9, MCFG.bassVol, AU.bgm);
    tone('sawtooth', f, tm, G.stepDur * 1.2, 0.06, AU.bgm);
  }
  if (st === 0) for (let k = 0; k < 6; k += 2) tone('triangle', midi(degNote(song, d + k, 0)), tm, G.beatDur * 3.6, MCFG.chordVol, AU.bgm);
  if (song.mel) {
    const ch = song.mel[song.form[bar % song.form.length]][st];
    if (ch !== '.') tone(song.lead, midi(degNote(song, +ch, MCFG.leadOct)), tm, G.stepDur * 2.8, MCFG.leadVol, AU.bgm);
  }
};
function voice(ai, note, tm, vol) {
  const c = AU.ctx;
  const a = CONFIG.animals[ai];
  const o = c.createOscillator();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  o.type = a.wave;
  const f0 = midi(note);
  o.frequency.setValueAtTime(f0, tm);
  o.frequency.exponentialRampToValueAtTime(f0 * a.glide, tm + 0.24);
  f.type = 'bandpass';
  f.frequency.value = a.formant;
  f.Q.value = 2.2;
  g.gain.setValueAtTime(0.0001, tm);
  g.gain.linearRampToValueAtTime(vol, tm + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, tm + 0.3);
  o.connect(f);
  f.connect(g);
  g.connect(AU.sfx);
  o.start(tm);
  o.stop(tm + 0.34);
}
