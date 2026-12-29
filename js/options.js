'use strict';
const setScr = $('#scr-settings');
const setBody = $('#set-body');
let settingsOpen = false;
const APPLY = {
  master: applyVolumes,
  bgm: applyVolumes,
  sfx: applyVolumes,
  quality: () => {
    G.autoScale = 1;
    applyGraphics();
    applyRes();
  },
  res: applyRes,
  shadow: applyGraphics,
  cb: applyLaneColors,
  padSize: layoutPads,
  padY: layoutPads,
  padFlip: layoutPads,
  oneHand: layoutPads,
  showFps: updFps,
  lang: () => {
    applyLang();
    renderSettings();
  }
};
const keyLabel = (c) => c.replace('Key', '').replace('Arrow', '').replace('Digit', '');
function changed(k) {
  saveSoon();
  if (APPLY[k]) APPLY[k]();
}
function renderKeys(parent) {
  const row = el('div', 'srow', '<label></label>', parent);
  row.firstChild.textContent = t('s_keys');
  const box = el('div', 'row', null, row);
  for (let i = 0; i < 3; i++) {
    const b = el('button', 'btn sm sec', null, box);
    b.textContent = keyLabel(SET.keys[i]);
    b.addEventListener('click', () => {
      b.textContent = t('pressKey');
      G.rebind = (e) => {
        G.rebind = null;
        if (e.code !== 'Escape') {
          const j = SET.keys.indexOf(e.code);
          if (j >= 0 && j !== i) SET.keys[j] = SET.keys[i];
          SET.keys[i] = e.code;
          saveSoon();
          layoutPads();
        }
        renderSettings();
      };
    });
  }
}
function renderSettings() {
  const top = setBody.scrollTop;
  setBody.innerHTML = '';
  for (const it of CONFIG.settingsSchema) {
    if (it.g) {
      el('div', 'sgroup', null, setBody).textContent = t(it.g);
      continue;
    }
    if (it.needs === 'vibrate' && !('vibrate' in navigator)) continue;
    if (it.t === 'keys') {
      renderKeys(setBody);
      continue;
    }
    if (it.t === 'action') {
      const row = el('div', 'srow', null, setBody);
      const b = el('button', 'btn sm ' + (it.danger ? '' : 'sec'), null, row);
      b.textContent = t('a_' + it.id);
      b.style.flex = '1';
      b.addEventListener('click', () => ACTIONS[it.id]());
      continue;
    }
    const row = el('div', 'srow', '<label></label>', setBody);
    row.firstChild.textContent = t('s_' + it.k);
    if (it.t === 'range') {
      const inp = el('input', null, null, row);
      inp.type = 'range';
      inp.min = it.min;
      inp.max = it.max;
      inp.step = it.step;
      inp.value = SET[it.k];
      const val = el('span', 'val', null, row);
      val.textContent = FMT[it.f](SET[it.k]);
      inp.addEventListener('input', () => {
        SET[it.k] = +inp.value;
        val.textContent = FMT[it.f](SET[it.k]);
        changed(it.k);
      });
    } else if (it.t === 'sw') {
      const b = el('button', 'sw' + (SET[it.k] ? ' on' : ''), null, row);
      b.setAttribute('role', 'switch');
      b.addEventListener('click', () => {
        SET[it.k] = SET[it.k] ? 0 : 1;
        b.classList.toggle('on', !!SET[it.k]);
        changed(it.k);
      });
    } else if (it.t === 'sel') {
      const s = el('select', null, null, row);
      for (const o of it.opts) {
        const op = el('option', null, null, s);
        op.value = o;
        op.textContent = t('o_' + it.k + '_' + o);
      }
      s.value = SET[it.k];
      s.addEventListener('change', () => {
        SET[it.k] = typeof it.opts[0] === 'number' ? +s.value : s.value;
        changed(it.k);
      });
    }
  }
  Versus.rotateButton('btn sm sec', setBody.lastChild);
  setBody.scrollTop = top;
}
function openSettings() {
  renderSettings();
  setScr.classList.add('on');
  settingsOpen = true;
}
function closeSettings() {
  setScr.classList.remove('on');
  settingsOpen = false;
  G.rebind = null;
  saveNow();
}
$('#btn-set-close').addEventListener('click', closeSettings);
