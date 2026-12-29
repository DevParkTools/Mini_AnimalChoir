'use strict';
const fsOk = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function toggleFs() {
  const d = document;
  const e = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) {
    const f = d.exitFullscreen || d.webkitExitFullscreen;
    if (f) {
      const r = f.call(d);
      if (r && r.catch) r.catch(() => {});
    }
  } else {
    const f = e.requestFullscreen || e.webkitRequestFullscreen;
    if (f) {
      const r = f.call(e);
      if (r && r.catch) r.catch(() => {});
    }
  }
}
const ACTIONS = {
  calib: startCalib,
  photo: () => {
    closeSettings();
    setPhoto(true);
  },
  export: exportSave,
  import: importSave,
  reset: resetData
};
function mkBtn(parent, id, key, cls, fn) {
  const b = el('button', 'btn ' + cls, null, parent);
  b.id = id;
  b.dataset.i = key;
  b.textContent = t(key);
  b.addEventListener('click', () => {
    unlockAudioOnce();
    SFX.ui();
    fn();
  });
  return b;
}
const startBtn = $('#btn-start');
const brk = el('div', 'brk');
startBtn.after(brk);
mkBtn(titleCol, 'btn-settings', 'settings', 'sec', openSettings);
const fsBtn = mkBtn(titleCol, 'btn-fs', 'fullscreen', 'sec', toggleFs);
if (!fsOk) fsBtn.style.display = 'none';
const pauseCol = $('#scr-pause .col');
mkBtn(pauseCol, 'btn-p-set', 'settings', 'sec', openSettings);
mkBtn(pauseCol, 'btn-p-photo', 'photoMode', 'sec', () => setPhoto(true));
const pfs = mkBtn(pauseCol, 'btn-p-fs', 'fullscreen', 'sec', toggleFs);
if (!fsOk) pfs.style.display = 'none';
pauseCol.insertBefore($('#btn-quit'), null);

on('key', (e) => {
  if (calib.on) {
    calibTap(e.timeStamp);
    return;
  }
  if (e.code === 'KeyF' && G.state !== 'play' && G.state !== 'resume' && !modalOpen && fsOk) toggleFs();
  else if (e.code === 'KeyP') {
    if (G.photo) setPhoto(false);
    else setPhoto(true);
  } else if (G.photo) {
    if (e.code === 'Digit1') setCam(0);
    else if (e.code === 'Digit2') setCam(1);
    else if (e.code === 'Digit3') setCam(2);
    else if (e.code === 'KeyS') setSlow(!slowOn);
    else if (e.code === 'KeyG') document.body.classList.toggle('safe');
  }
});
G.onEsc = () => {
  if (modalOpen) {
    closeModal();
    return true;
  }
  if (calib.on) {
    endCalib();
    return true;
  }
  if (settingsOpen) {
    closeSettings();
    return true;
  }
  if (G.photo) {
    setPhoto(false);
    return true;
  }
  return false;
};
on('lang', () => {
  if (G.photo) buildPhotoTb();
});

const AD = CONFIG.adapt;
let wStart = now();
let wFrames = 0;
let lowN = 0;
let highN = 0;
let fpsNow = 60;
let lastFpsShow = 0;
const bootAt = now();
const QORDER = ['high', 'medium', 'low'];
function adapt() {
  if (document.hidden || now() - bootAt < AD.warmupMs) return;
  if (G.state === 'pause' || G.state === 'fail' || G.state === 'resume') return;
  const target = SET.fps === 30 ? AD.target30 : AD.target60;
  if (fpsNow < target * AD.lowFps) {
    lowN++;
    highN = 0;
  } else if (fpsNow >= target * AD.highFps) {
    highN++;
    lowN = 0;
  } else {
    lowN = 0;
    highN = 0;
  }
  if (lowN >= 2) {
    lowN = 0;
    if (G.autoScale > AD.autoMin + 0.001) {
      G.autoScale = Math.max(AD.autoMin, G.autoScale - AD.step);
      applyRes();
    } else if (SET.quality === 'auto') {
      const i = QORDER.indexOf(G.autoQ);
      if (i >= 0 && i < QORDER.length - 1) {
        G.autoQ = QORDER[i + 1];
        G.autoScale = 0.85;
        applyGraphics();
        applyRes();
      }
    }
  }
  if (highN >= AD.promoteWindows && G.autoScale < 1) {
    highN = 0;
    G.autoScale = Math.min(1, G.autoScale + AD.upStep);
    applyRes();
  }
}
frameFns.push(() => {
  wFrames++;
  const n = now();
  if (n - wStart >= AD.windowMs) {
    fpsNow = (wFrames * 1000) / (n - wStart);
    wStart = n;
    wFrames = 0;
    adapt();
  }
  if (SET.showFps && n - lastFpsShow > AD.fpsShowMs) {
    lastFpsShow = n;
    fpsEl.textContent = fpsNow.toFixed(0) + ' fps · ' + qName() + ' · x' + (G.pr || 1).toFixed(2);
  }
});
frameFns.push(() => {
  if (G.state === 'play') {
    if (G.t > G.endT + CONFIG.watch.endGrace) finishRun(false);
  } else if (G.state === 'resume' && G.resuming && now() - G.resumeAt > CONFIG.watch.resumeMs) {
    G.resuming = false;
    G.perfOrigin = now() - G.t * 1000;
    G.runAudio = false;
    go('play', '');
  }
});

const errScr = $('#scr-error');
let lastErr = 0;
function showError(e) {
  running = false;
  const n = now();
  const msg = e && e.message ? e.message : String(e);
  $('#err-msg').textContent = msg.slice(0, 240);
  errScr.classList.add('on');
  try {
    stopAudioNow();
    releaseAllInput();
  } catch (x) {}
  G.errAt = n;
  console.error(e);
}
G.fatal = showError;
window.addEventListener('error', (ev) => {
  if (ev.target && ev.target !== window) return;
  showError(ev.error || ev.message);
});
window.addEventListener('unhandledrejection', (ev) => showError(ev.reason));
$('#btn-err-restart').addEventListener('click', () => {
  const n = now();
  if (n - lastErr < CONFIG.errorReloadMs) {
    location.reload();
    return;
  }
  lastErr = n;
  errScr.classList.remove('on');
  document.body.classList.remove('fever-on', 'boss');
  if (G.photo) setPhoto(false);
  closeModal();
  endCalib();
  G.rebind = null;
  lastFrame = now();
  running = true;
  go('title');
});

if (new URLSearchParams(location.search).get('debug') === '1') {
  const d = el('div', null, null, ui);
  d.id = 'dbg';
  const pre = el('pre', null, null, d);
  let dsong = 0;
  const add = (label, fn) => {
    const b = el('button', null, label, d);
    b.addEventListener('click', fn);
  };
  add('+1000G', () => {
    addGold(CONFIG.debug.gold);
    renderTitleStat();
  });
  add('Unlock All', () => {
    SAVE.animals.fill(1);
    CONFIG.costumes.forEach((c) => {
      if (!SAVE.owned.includes(c.id)) SAVE.owned.push(c.id);
    });
    G.debugUnlock = true;
    applyAnimalState();
    saveSoon();
  });
  add('Stage Jump', () => {
    G.debugUnlock = true;
    dsong = (dsong + 1) % CONFIG.songs.length;
    startSong(dsong, 1, 'rhythm');
  });
  add('God', () => {
    G.god = !G.god;
  });
  add('Win', () => {
    if (G.state === 'play') finishRun(false);
  });
  add('Fail', () => {
    if (G.state === 'play') failRun();
  });
  frameFns.push(() => {
    const n = now();
    if (n - (G.dbgAt || 0) < 500) return;
    G.dbgAt = n;
    const r = renderer.info;
    pre.textContent = 'fps ' + fpsNow.toFixed(0) + ' calls ' + r.render.calls + ' tris ' + r.render.triangles + '\ngeo ' + r.memory.geometries + ' tex ' + r.memory.textures + ' pr ' + (G.pr || 1).toFixed(2) + '\nq ' + qName() + ' god ' + G.god + ' st ' + G.state;
  });
}
applyAll();
renderSettings();

Object.assign(I.ko, {
  quickBtn: '▶ 1분 맛보기',
  quickBtnVs: '▶ 도전 수락 · 1분',
  vsBanner: '친구가 {s}점({g})을 기록했어요. 넘을 수 있나요?',
  vsBar: '친구 {s}점',
  vsPass: '친구 기록 추월!',
  vsWin: '친구 기록을 넘었어요!',
  vsLose: '친구 기록까지 {d}점 부족해요. 한 번 더?',
  shareBtn: '친구에게 도전장 보내기',
  shareBtnPlain: '친구에게 공유하기',
  cardBtn: '점수 카드 만들기',
  copyBtn: '링크 복사',
  fullBtn: '전체 게임 즐기기',
  linkCopied: '복사했어요. 친구에게 붙여넣어 보세요',
  cardHint: '이미지를 저장해 스토리나 DM에 올리고 친구를 @태그하세요',
  cardHintIg: '이미지를 길게 눌러 저장한 뒤 스토리에 올리고 @로 친구를 태그하세요. 저장이 안 되면 우측 상단 ⋯ 메뉴에서 "브라우저에서 열기"를 이용해 주세요',
  cardShare: '공유',
  cardSave: '이미지 저장',
  closeBtn: '닫기',
  shareTxtVs: '음치 당나귀 합창단에서 {s}점({g}) 기록! 이 점수 넘으면 인정 👉',
  shareTxt: '음치 당나귀 합창단 {s}점({g}). 1분이면 끝나는 리듬 게임이에요 👉',
  shareTxtPlain: '음치 당나귀 합창단 — 1분이면 끝나는 3D 리듬 게임. 같이 해봐요 👉',
  cardEye: 'ANIMAL CHOIR CHAOS',
  cardScore: 'SCORE',
  cardCombo: '최대 콤보',
  cardAcc: '정확도',
  cardAsk: '이 점수, 넘을 수 있어요?',
  cardTag: '친구를 @태그하고 도전장을 보내세요',
  tapHint: '음표가 선에 닿을 때 아래 패드를 탭하세요',
  hypeStart: 'START!'
});
Object.assign(I.en, {
  quickBtn: '▶ 1-Minute Taste',
  quickBtnVs: '▶ Accept Challenge · 1 min',
  vsBanner: 'A friend scored {s} ({g}). Can you beat it?',
  vsBar: 'Friend {s}',
  vsPass: 'Passed your friend!',
  vsWin: 'You beat your friend!',
  vsLose: '{d} points short of your friend. Try again?',
  shareBtn: 'Send a Challenge',
  shareBtnPlain: 'Share with Friends',
  cardBtn: 'Make Score Card',
  copyBtn: 'Copy Link',
  fullBtn: 'Play Full Game',
  linkCopied: 'Copied. Paste it to a friend',
  cardHint: 'Save the image, post it to your story or DM, and tag a friend with @',
  cardHintIg: 'Long-press the image to save it, post it to your story and tag a friend with @. If saving fails, open the top-right ⋯ menu and choose "Open in browser"',
  cardShare: 'Share',
  cardSave: 'Save Image',
  closeBtn: 'Close',
  shareTxtVs: 'I scored {s} ({g}) in Tone-Deaf Donkey Choir! Beat it 👉',
  shareTxt: 'Tone-Deaf Donkey Choir {s} ({g}). A rhythm game that takes one minute 👉',
  shareTxtPlain: 'Tone-Deaf Donkey Choir — a 3D rhythm game that takes one minute. Try it 👉',
  cardEye: 'ANIMAL CHOIR CHAOS',
  cardScore: 'SCORE',
  cardCombo: 'MAX COMBO',
  cardAcc: 'ACCURACY',
  cardAsk: 'Can you beat this score?',
  cardTag: 'Tag a friend with @ and send the challenge',
  tapHint: 'Tap the pad when a note reaches the line',
  hypeStart: 'START!'
});

Object.assign(I.ko, {
  chip1: '⏱️ 딱 1분',
  chip2: '👥 친구 태그',
  chip3: '🏆 8가지 유형',
  ty_god: '박자 신',
  tl_god: '당나귀가 당신에게 레슨을 받고 싶어 합니다.',
  ty_metro: '인간 메트로놈',
  tl_metro: '감정이 없는 건지 박자만 있는 건지.',
  ty_ace: '숨은 박자 고수',
  tl_ace: '평소엔 티 안 내다가 꼭 이럴 때만 잘합니다.',
  ty_flow: '분위기 메이커',
  tl_flow: '한 번 타면 못 말립니다. 타기까지가 문제일 뿐.',
  ty_clap: '박수만 맞추는 사람',
  tl_clap: '염소도 이보다는 잘 칩니다. 박자는 대충 근처에 있습니다.',
  ty_wave: '기복 심한 천재',
  tl_wave: '잘 맞다가 갑자기 딴 세상. 그날 컨디션이 전부.',
  ty_free: '자유로운 영혼',
  tl_free: '박자는 제안일 뿐이라고 믿는 사람.',
  ty_zzz: '외양간에서 조는 소',
  tl_zzz: '손은 여기 있는데 정신은 여물통에 있습니다.',
  titleEye: 'BEAT SENSE TEST',
  tagline: '본인만 음치인 걸 모릅니다',
  quickBtn: '1분 같이 불러 주기',
  quickBtnVs: '나도 해보기 · 1분',
  typesTitle: '박자 유형 도감',
  typeLabel: '나의 박자 유형',
  typeNew: '새 유형 발견!',
  typeCount: '유형 수집 {n}/8',
  vsBannerT: '친구는 「{ty}」 유형({s}점). 당신은 뭐가 나올까?',
  shareTxtT: '나는 「{ty}」 유형 {st}. "{ln}" 당신은 뭐 나오는지 해봐 👉',
  shareTxtPlain: '내 박자감 1분이면 들통나는 테스트. 당신은 몇 유형일까? 👉',
  cardAsk: '당신은 무슨 유형이야?',
  cardTag: '나보다 박자 못 맞출 것 같은 친구를 @태그',
  tapHint: '발자국이 선에 닿을 때 탭하세요',
  shareBtn: '친구 박자감 시험하기',
  cardBtn: '내 유형 카드 만들기',
  bCombo: ['{n}콤보. 손은 인정합니다', '{n}! 이 정도면 직업 아닌가요', '{n}콤보, 돼지가 눈물을 훔칩니다', '{n}. 당나귀가 자기 덕분이라고 합니다'],
  bMiss: ['당나귀: 방금 저 잘했죠?', '양이 조용히 퇴장했습니다', '박자 어디 두고 오셨어요', '젖소가 우유를 쏟았습니다', '당나귀가 자기 탓인 줄 모릅니다'],
  bFever: ['피버! 지금 좀 멋있습니다', '불붙었네요. 이대로 가세요'],
  bTier: ['슬슬 분위기 타네요', '관객이 눈치채기 시작했어요', '무대가 달아오릅니다'],
  bClearHi: ['이 실력을 지금까지 숨기셨네요', '늑대가 고개를 끄덕였습니다'],
  bClearLo: ['끝까지 한 건 인정합니다', '당나귀는 만족했습니다. 당나귀만요']
});
Object.assign(I.en, {
  chip1: '⏱️ Just 1 min',
  chip2: '👥 Tag friends',
  chip3: '🏆 8 types',
  ty_god: 'Beat God',
  tl_god: 'The metronome is watching your face.',
  ty_metro: 'Human Metronome',
  tl_metro: 'No feelings, only tempo.',
  ty_ace: 'Hidden Beat Master',
  tl_ace: 'Never shows it, except when it counts.',
  ty_flow: 'Mood Maker',
  tl_flow: 'Unstoppable once warmed up. Warming up is the issue.',
  ty_clap: 'Clap Specialist',
  tl_clap: 'Designated clapper. The beat is somewhere nearby.',
  ty_wave: 'Moody Genius',
  tl_wave: 'Spot on, then another planet. Mood decides.',
  ty_free: 'Free Spirit',
  tl_free: 'Believes the beat is only a suggestion.',
  ty_zzz: 'Still At Work',
  tl_zzz: 'Hands are here, mind is still in the meeting.',
  titleEye: 'BEAT SENSE TEST',
  tagline: 'Your sense of rhythm, exposed in one minute',
  quickBtn: '1-Minute Beat Test',
  quickBtnVs: 'Try It · 1 min',
  typesTitle: 'Beat Types',
  typeLabel: 'MY BEAT TYPE',
  typeNew: 'New type found!',
  typeCount: 'Types {n}/8',
  vsBannerT: 'A friend got "{ty}" ({s}). What will you get?',
  shareTxtT: 'I got "{ty}" {st}. "{ln}" Try yours 👉',
  shareTxtPlain: 'A one-minute test that exposes your sense of rhythm. Which type are you? 👉',
  cardAsk: 'Which type are you?',
  cardTag: 'Tag a friend with worse rhythm than you',
  tapHint: 'Tap when a note hits the line. The donkey believes in you.',
  shareBtn: 'Test a Friend',
  cardBtn: 'Make My Type Card',
  bCombo: ['{n} combo. Hands approved', '{n}! Is this your job', '{n} combo. The pig is tearing up', '{n}. The donkey takes the credit'],
  bMiss: ['Donkey: I nailed that, right?', 'The sheep left quietly', 'Where did you leave the beat', 'The cow spilled the milk', 'The donkey has no idea'],
  bFever: ['Fever! You look kind of cool', 'On fire. Keep going'],
  bTier: ['Getting into it now', 'The crowd is noticing', 'The stage is heating up'],
  bClearHi: ['You hid this skill until now', 'The wolf nodded'],
  bClearLo: ['Finishing counts. Barely', 'The donkey is satisfied. Only the donkey']
});
