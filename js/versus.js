'use strict';
const donkeyArt = $('.donkey').outerHTML;
Versus.setup({
  game: 'Mini_AnimalChoir', title: '음치 합창 대전', desc: '같은 노래를 불러 점수가 높은 쪽이 이깁니다. 5천 점마다 상대 무대에 당나귀가 난입합니다.',
  rule: 'score', time: 53, aiScore: [12000, 20000, 30000], aiStep: 10, attackEvery: 5000, attackText: '당나귀가 무대에 난입했습니다',
  theme: { accent: '#e8452c', accentInk: '#fff', bg: '#fff4d6', ink: '#3b2415', line: '#3b2415', font: 'Title,system-ui,sans-serif' },
  getScore: () => G.score,
  onPrepare: () => {
    stopAudioNow();
    unlockAudioOnce();
    go('title');
  },
  onStart: () => { startSong(QUICK_IDX, 1, 'rhythm'); },
  onAttack: (n) => { Versus.splat(donkeyArt, Math.min(4, 2 + n)); G.shake = Math.max(G.shake, 0.5); },
  onEnd: () => {
    stopAudioNow();
    releaseWake();
    document.body.classList.remove('fever-on');
    go('title');
  },
  onExit: () => { resetRun(); go('title'); }
});
Versus.button('btn sec', '⚔️ 음치 합창 대전', $('#btn-quick'));
Versus.rotateTitle($('#scr-title'));
