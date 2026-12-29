'use strict';
const UA = navigator.userAgent || '';
const IG = /Instagram|FBAN|FBAV/i.test(UA);
const QS = new URLSearchParams(location.search);
const VS = (() => {
  const v = parseInt(QS.get('vs'), 10);
  return v > 0 && v < 100000000 ? v : 0;
})();
const VT = (() => {
  const x = QS.get('t');
  return CONFIG.types.some((o) => o.id === x) ? x : '';
})();
const VSG = ['S', 'A', 'B', 'C', 'D'].indexOf(QS.get('g')) >= 0 ? QS.get('g') : '';
const BASE_URL = location.href.split(/[?#]/)[0];
const QUICK_IDX = CONFIG.songs.findIndex((s) => s.quick);

const hypeEl = $('#hype');
const vsBar = $('#vs-bar');
const vsP = $('#vs-p');
const vsT = $('#vs-t');
let hypePerfect = false;
let vsPassed = false;
let vsShown = 0;

function hype(txt, cls) {
  hypeEl.textContent = txt;
  hypeEl.className = '';
  void hypeEl.offsetWidth;
  hypeEl.className = 'on ' + (cls || '');
}
const HYPE_TXT = { 5: 'NICE!', 10: 'GREAT!', 20: 'WOW!', 30: 'AMAZING!', 50: 'INCREDIBLE!', 80: 'LEGEND!', 120: 'GODLIKE!' };

function quickStart() {
  unlockAudioOnce();
  SFX.ui();
  if (SAVE.slot < 0) {
    let best = -1;
    let bt = -1;
    for (let i = 0; i < SLOTS; i++) {
      const s = ROOT.slots[i];
      if (s && s.ts >= bt) {
        bt = s.ts;
        best = i;
      }
    }
    if (best < 0) best = 0;
    selectSlot(best);
    applyAnimalState();
    renderTitleStat();
    giftOnce();
  }
  G.afterQuit = 'title';
  startSong(QUICK_IDX, 1, 'rhythm');
}
$('#btn-quick').addEventListener('click', quickStart);

if (VS) {
  const b = el('div', null, null, $('#scr-title'));
  b.id = 'vs-banner';
  const col = $('#scr-title .col');
  col.parentNode.insertBefore(b, col);
  const setBanner = () => {
    b.textContent = (VT ? t('vsBannerT').replace('{ty}', t('ty_' + VT)) : t('vsBanner').replace('{g}', VSG || '-')).replace('{s}', VS);
    $('#btn-quick').textContent = t('quickBtnVs');
  };
  setBanner();
  on('lang', setBanner);
}

on('start', (song) => {
  hypePerfect = false;
  vsPassed = false;
  vsShown = -1;
  const showVs = !!(VS && song.quick);
  vsBar.classList.toggle('on', showVs);
  if (showVs) {
    vsT.textContent = t('vsBar').replace('{s}', VS);
    vsP.value = 0;
  }
  if (song.quick) {
    hype(t('hypeStart'));
    banter(t('tapHint'));
    fireworks(1);
  }
});
on('state', (s) => {
  if (s !== 'play' && s !== 'resume') vsBar.classList.remove('on');
});
on('judge', (j) => {
  if (G.state !== 'play') return;
  if (j <= 1) {
    if (j === 0 && !hypePerfect) {
      hypePerfect = true;
      hype('PERFECT!');
    }
    const txt = HYPE_TXT[G.combo];
    if (txt && CONFIG.quick.hypeCombos.indexOf(G.combo) >= 0) {
      hype(txt + ' ' + G.combo, G.combo >= 30 ? 'f' : '');
      fireworks(G.combo >= 50 ? 3 : 1);
      G.shake = Math.max(G.shake, 0.3);
      vibrate(20);
    }
  }
  if (VS && G.quick) {
    const p = Math.min(1, G.score / VS);
    const r = (p * 100) | 0;
    if (r !== vsShown) {
      vsShown = r;
      vsP.value = p;
    }
    if (!vsPassed && G.score > VS) {
      vsPassed = true;
      hype(t('vsPass'), 'f');
      fireworks(4);
      vibrate(30);
    }
  }
});
on('fever', (v) => {
  if (v) {
    hype('FEVER TIME! ×2', 'f');
    vibrate(40);
  }
});

const shareRow = el('div', 'row', null);
shareRow.id = 'share-row';
const btnShare = el('button', 'btn gold sm', null, shareRow);
const btnCard = el('button', 'btn sec sm', null, shareRow);
const btnCopy = el('button', 'btn sec sm', null, shareRow);
const btnFull = el('button', 'btn sec sm', null, shareRow);
btnShare.id = 'btn-share';
btnCard.id = 'btn-card';
btnCopy.id = 'btn-copy';
btnFull.id = 'btn-res-full';
const resBody = $('#res-body');
resBody.parentNode.insertBefore(shareRow, resBody);
const shareNote = el('div', 'sub', null);
shareNote.id = 'share-note';
resBody.parentNode.insertBefore(shareNote, resBody);
