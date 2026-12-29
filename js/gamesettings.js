const choirSet = () => SET;
DPQuality.seed({ low: 'low', medium: 'mid', high: 'high' }[SET.quality]);
DPQuality.onChange(() => { applyGraphics(); applyRes(); });
DPSettings.setup({
  theme: { bg: '#fff4d6', text: '#3b2415', accent: '#e8452c', accentText: '#fff', line: '#3b2415', off: '#cdb68c' },
  onChange: (r) => changed(r.key),
  onClose: saveNow,
  rows: () => [
    setRow('sound', 'range', '전체 소리', choirSet, 'master', { key: 'master' }),
    setRow('sound', 'range', '배경음', choirSet, 'bgm', { key: 'bgm' }),
    setRow('sound', 'range', '효과음', choirSet, 'sfx', { key: 'sfx', done: () => SFX.ui() }),
    setFlag('screen', '특수 효과', () => GFX, 'on', { hint: '꺼지면 화면이 단순해지고 배터리를 아낍니다' }),
    setRow('screen', 'range', '화면 흔들림', choirSet, 'shake', { step: .1 }),
    setRow('screen', 'range', '효과 양', choirSet, 'particles', { step: .1 }),
    setFlag('screen', '그림자', choirSet, 'shadow', { key: 'shadow', when: () => Q().shadow > 0 }),
    setFlag('screen', '색약 모드', choirSet, 'cb', { key: 'cb' }),
    setRow('screen', 'choice', '프레임 제한', choirSet, 'fps', { options: [[0, '자동'], [30, '30'], [60, '60']], hint: '30으로 낮추면 배터리를 아낍니다' }),
    setRow('control', 'range', '박자 보정', choirSet, 'offset', { min: -200, max: 200, step: 5, format: (v) => v + 'ms', hint: '소리가 늦게 들리면 올리세요' }),
    { tab: 'control', type: 'button', label: '박자 자동 맞춤', hint: '블루투스 이어폰을 쓰면 해 보세요', text: '시작', close: true, when: () => !Versus.on, run: startCalib },
    setRow('control', 'range', '판정 너그러움', choirSet, 'sens', { min: .8, max: 1.4, step: .05 }),
    setRow('control', 'range', '버튼 크기', choirSet, 'padSize', { key: 'padSize', min: .7, max: 1.5, step: .05 }),
    setRow('control', 'range', '버튼 높이', choirSet, 'padY', { key: 'padY', max: 3, step: .5, format: (v) => v.toFixed(1) }),
    setFlag('control', '버튼 좌우 반전', choirSet, 'padFlip', { key: 'padFlip' }),
    setRow('control', 'choice', '한 손 모드', choirSet, 'oneHand', { key: 'oneHand', options: [[0, '끔'], [2, '왼손'], [1, '오른손']] }),
    setFlag('control', '진동', choirSet, 'vibe', { when: () => 'vibrate' in navigator }),
    ...[0, 1, 2].map((i) => setKey(i + 1 + '번 줄', String(i), () => SET.keys, keyLabel, () => { saveSoon(); layoutPads(); })),
    setRow('game', 'choice', '언어', choirSet, 'lang', { key: 'lang', options: [['ko', '한국어'], ['en', 'English']] }),
    { tab: 'game', type: 'button', label: '촬영 모드', text: '켜기', close: true, when: () => !Versus.on, run: () => setPhoto(true) },
    { tab: 'game', type: 'button', label: '세이브 내보내기', text: '열기', close: true, run: exportSave },
    { tab: 'game', type: 'button', label: '세이브 가져오기', text: '열기', close: true, run: importSave },
    { tab: 'game', type: 'button', label: '데이터 초기화', text: '초기화', close: true, run: resetData }
  ]
});
applyAll();
