'use strict';
const titleBtns = {};
function addTitleButtons() {
  for (const k of Object.keys(titleBtns)) titleBtns[k].textContent = t(titleBtns[k].dataset.i);
}
function addTitleBtn(id, key, cls, fn) {
  const b = el('button', 'btn ' + cls, null, titleCol);
  b.id = id;
  b.dataset.i = key;
  b.textContent = t(key);
  b.addEventListener('click', () => {
    unlockAudioOnce();
    SFX.ui();
    fn();
  });
  titleBtns[id] = b;
  return b;
}
on('title-start', () => go('slots'));
addTitleBtn('btn-help', 'help', 'sec', () => go('help'));
$('#btn-start').classList.add('gold');
const resRow = $('#btn-res-title').parentElement;
const resSel = el('button', 'btn gold', null, null);
resSel.textContent = t('selectSong');
resSel.dataset.i = 'selectSong';
resRow.insertBefore(resSel, resRow.firstChild);
resSel.addEventListener('click', () => {
  SFX.ui();
  go('select');
});
on('key', (e) => {
  if (G.state === 'title' && (e.code === 'Enter' || e.code === 'Space')) go('slots');
  else if (G.state === 'slots') {
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') chooseSlot(+e.code.slice(-1) - 1);
    else if (e.code === 'Escape') go('title');
  } else if (G.state === 'select' && e.code === 'Escape') go('slots');
  else if (G.state === 'collection' && e.code === 'Escape') go('select');
});

function showRewardAd(placement) {
  return new Promise((resolve) => {
    const scr = $('#scr-ad');
    const skip = $('#ad-skip');
    const cnt = $('#ad-count');
    const A = CONFIG.ad;
    let left = A.seconds;
    let dodges = 0;
    let timer = 0;
    $('#ad-label').textContent = t('adLabel');
    const gags = t('adGags');
    $('#ad-box').textContent = gags[(Math.random() * gags.length) | 0];
    cnt.textContent = left;
    skip.textContent = t('adSkip');
    skip.style.left = 'auto';
    skip.style.right = 'calc(var(--u)*3)';
    skip.style.top = 'calc(var(--u)*3)';
    skip.classList.remove('gold');
    scr.classList.add('on');
    const finish = (ok) => {
      clearInterval(timer);
      skip.removeEventListener('pointerenter', dodge);
      skip.removeEventListener('pointerdown', dodge);
      skip.removeEventListener('click', click);
      scr.classList.remove('on');
      resolve(ok);
    };
    const dodge = (e) => {
      if (left <= 0 || dodges >= A.dodgeMax) return;
      dodges++;
      const w = scr.clientWidth;
      const h = scr.clientHeight;
      const bw = skip.offsetWidth;
      const bh = skip.offsetHeight;
      skip.style.right = 'auto';
      skip.style.left = Math.round(Math.random() * Math.max(1, w - bw - 16) + 8) + 'px';
      skip.style.top = Math.round(Math.random() * Math.max(1, h - bh - 16) + 8) + 'px';
      skip.textContent = t('adNo');
      e.preventDefault();
    };
    const click = () => {
      if (left <= 0) finish(true);
      else dodge({ preventDefault() {} });
    };
    skip.addEventListener('pointerenter', dodge);
    skip.addEventListener('pointerdown', dodge);
    skip.addEventListener('click', click);
    timer = setInterval(() => {
      left--;
      cnt.textContent = left > 0 ? left : '';
      if (left <= 0) {
        clearInterval(timer);
        skip.style.right = 'calc(var(--u)*3)';
        skip.style.left = 'auto';
        skip.style.top = 'calc(var(--u)*3)';
        skip.textContent = t('adClaim');
        skip.classList.add('gold');
      }
    }, 1000);
  });
}
G.beforeFail = () => {
  if (G.revived || G.noRevive) return false;
  G.t = songNow(now());
  go('fail');
  releaseAllInput();
  if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend().catch(() => {});
  unlockAch('fail1');
  return true;
};
$('#btn-revive').addEventListener('click', () => {
  showRewardAd('revive').then((ok) => {
    if (!ok) return;
    SAVE.flags.ad++;
    unlockAch('ad1');
    G.revived = true;
    G.life = CONFIG.life.reviveTo;
    G.invincible = CONFIG.life.reviveInvincible;
    hudDirty = true;
    G.state = 'pause';
    resumeGame();
  });
});
$('#btn-giveup').addEventListener('click', () => finishRun(true));

function giftOnce() {
  if (SAVE.flags.gift) return;
  SAVE.flags.gift = 1;
  addGold(CONFIG.reward.gift);
  toast(t('gift').replace('{g}', CONFIG.reward.gift));
  SFX.coin();
  fireworks(3);
  for (let i = 0; i < 4; i++) singAnimal(i);
  renderTitleStat();
}
$('#scr-title').addEventListener('pointerdown', unlockAudioOnce);
applyLang();
go('title');
renderHelp();
applyAnimalState();
renderTitleStat();

Object.assign(I.ko, {
  settings: '설정',
  close: '닫기',
  cancel: '취소',
  confirm: '확인',
  copy: '복사',
  fullscreen: '전체화면',
  photoMode: '촬영 모드',
  gAudio: '사운드',
  gGfx: '그래픽',
  gInput: '입력·조작',
  gMisc: '기타',
  s_master: '마스터 볼륨',
  s_bgm: 'BGM 볼륨',
  s_sfx: '효과음 볼륨',
  s_vibe: '진동',
  s_quality: '그래픽 품질',
  s_fps: '프레임 제한',
  s_res: '해상도 스케일',
  s_shadow: '그림자',
  s_particles: '파티클 양',
  s_shake: '화면 흔들림',
  s_cb: '색약 모드',
  s_showFps: 'FPS 표시',
  s_offset: '입력 지연 보정',
  s_sens: '감도 (판정 관대함)',
  s_padSize: '터치 패드 크기',
  s_padY: '터치 패드 위치(위로)',
  s_padFlip: '패드 좌우 반전',
  s_oneHand: '한 손 모드',
  s_keys: 'PC 키 설정',
  s_lang: '언어',
  o_quality_auto: '자동',
  o_quality_low: '낮음',
  o_quality_medium: '보통',
  o_quality_high: '높음',
  o_fps_0: '자동',
  o_fps_30: '30',
  o_fps_60: '60',
  o_oneHand_0: '끄기',
  o_oneHand_1: '오른손',
  o_oneHand_2: '왼손',
  o_lang_ko: '한국어',
  o_lang_en: 'English',
  a_calib: '오프셋 측정하기',
  a_photo: '촬영 모드 켜기',
  a_export: '세이브 내보내기',
  a_import: '세이브 가져오기',
  a_reset: '데이터 초기화',
  pressKey: '키를 눌러 주세요…',
  calibTitle: '입력 지연 측정',
  calibMsg: '소리에 맞춰 큰 버튼을 눌러 주세요 ({n}/{m})',
  calibDone: '오프셋 {v}ms 적용',
  calibFail: '박자가 일정하지 않아 실패했습니다. 다시 시도해 주세요',
  tap: '탭!',
  resetAsk: '현재 슬롯의 진행 데이터와 설정이 모두 초기화됩니다. 계속할까요?',
  resetDone: '초기화 완료',
  exportTitle: '세이브 내보내기',
  exportHint: '아래 코드를 복사해 보관하세요',
  importTitle: '세이브 가져오기',
  importHint: '내보낸 코드를 붙여넣으세요',
  importBad: '코드를 읽을 수 없습니다',
  importOk: '가져오기 완료',
  copied: '복사했습니다',
  errTitle: '문제가 발생했습니다',
  errRestart: '다시 시작',
  angle1: '앵글1',
  angle2: '앵글2',
  angle3: '앵글3',
  slow: '슬로모',
  frame: '9:16',
  playPause: '재생/정지',
  exit: '종료'
});
Object.assign(I.en, {
  settings: 'Settings',
  close: 'Close',
  cancel: 'Cancel',
  confirm: 'OK',
  copy: 'Copy',
  fullscreen: 'Fullscreen',
  photoMode: 'Photo Mode',
  gAudio: 'Sound',
  gGfx: 'Graphics',
  gInput: 'Input & Controls',
  gMisc: 'Misc',
  s_master: 'Master Volume',
  s_bgm: 'BGM Volume',
  s_sfx: 'SFX Volume',
  s_vibe: 'Vibration',
  s_quality: 'Graphics Quality',
  s_fps: 'Frame Limit',
  s_res: 'Resolution Scale',
  s_shadow: 'Shadows',
  s_particles: 'Particles',
  s_shake: 'Screen Shake',
  s_cb: 'Colorblind Mode',
  s_showFps: 'Show FPS',
  s_offset: 'Input Offset',
  s_sens: 'Sensitivity (leniency)',
  s_padSize: 'Touch Pad Size',
  s_padY: 'Touch Pad Height',
  s_padFlip: 'Flip Pads L/R',
  s_oneHand: 'One-Hand Mode',
  s_keys: 'PC Keys',
  s_lang: 'Language',
  o_quality_auto: 'Auto',
  o_quality_low: 'Low',
  o_quality_medium: 'Medium',
  o_quality_high: 'High',
  o_fps_0: 'Auto',
  o_fps_30: '30',
  o_fps_60: '60',
  o_oneHand_0: 'Off',
  o_oneHand_1: 'Right',
  o_oneHand_2: 'Left',
  o_lang_ko: '한국어',
  o_lang_en: 'English',
  a_calib: 'Measure Offset',
  a_photo: 'Enable Photo Mode',
  a_export: 'Export Save',
  a_import: 'Import Save',
  a_reset: 'Reset Data',
  pressKey: 'Press a key…',
  calibTitle: 'Input Latency Test',
  calibMsg: 'Tap the big button on each click! ({n}/{m})',
  calibDone: 'Offset {v}ms applied',
  calibFail: 'Too shaky, failed… try again',
  tap: 'TAP!',
  resetAsk: 'This resets the current slot and all settings. Continue?',
  resetDone: 'Reset complete!',
  exportTitle: 'Export Save',
  exportHint: 'Copy this code and keep it safe',
  importTitle: 'Import Save',
  importHint: 'Paste the exported code',
  importBad: 'That code could not be read',
  importOk: 'Import complete!',
  copied: 'Copied!',
  errTitle: 'Oops, something broke',
  errRestart: 'Restart',
  angle1: 'Cam 1',
  angle2: 'Cam 2',
  angle3: 'Cam 3',
  slow: 'Slow-mo',
  frame: '9:16',
  playPause: 'Play/Pause',
  exit: 'Exit'
});

const FMT = {
  pct: (v) => Math.round(v * 100) + '%',
  ms: (v) => v + 'ms',
  x: (v) => v.toFixed(2) + 'x'
};
const fpsEl = $('#fps');
function updFps() {
  fpsEl.style.display = SET.showFps ? 'block' : 'none';
}
