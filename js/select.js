'use strict';
let selSong = 0;
let selDiff = 1;
let selMode = 'rhythm';
const selList = $('#sel-list');
function gradeText(key) {
  const r = SAVE.clears[key];
  return r ? GL[r.g] : '-';
}
function renderSelect() {
  $('#sel-info').textContent = 'Lv ' + SAVE.lvl + ' · ' + SAVE.gold + ' ' + t('gold');
  for (const b of $$('#sel-mode .btn')) b.classList.toggle('on', b.dataset.mode === selMode);
  for (const b of $$('#sel-diff .btn')) b.classList.toggle('on', +b.dataset.d === selDiff);
  selList.innerHTML = '';
  if (selMode === 'memory') {
    const d = el('div', 'sub', null, selList);
    d.textContent = t('memDesc');
    const g = el('div', 'sub', null, selList);
    g.textContent = t('best') + ': ' + gradeText('mem_' + selDiff);
    return;
  }
  const cleared = clearedCount();
  CONFIG.songs.forEach((s, i) => {
    if (s.quick) return;
    const need = s.boss ? CONFIG.reward.bossUnlock : s.req || 0;
    const lockBoss = cleared < need;
    const b = el('div', 'song' + (i === selSong ? ' sel' : '') + (lockBoss ? ' lock' : ''), '<b></b><small></small>', selList);
    b.firstChild.textContent = (s.boss ? '★ ' : i + 1 + '. ') + nameOf(s);
    b.lastChild.textContent = lockBoss ? t('bossLock').replace('{n}', need) : s.bpm + ' BPM · ' + gradeText(s.id + '_' + selDiff);
    b.addEventListener('click', () => {
      if (lockBoss) {
        SFX.miss();
        return;
      }
      selSong = i;
      SFX.ui();
      renderSelect();
    });
  });
}
function startSelected() {
  if (selMode === 'rhythm') {
    const s = CONFIG.songs[selSong];
    const need = s.boss ? CONFIG.reward.bossUnlock : s.req || 0;
    if (clearedCount() < need && !G.debugUnlock) return;
  }
  startSong(selSong, selDiff, selMode);
}
$('#sel-mode').addEventListener('click', (e) => {
  const b = e.target.closest('.btn');
  if (!b) return;
  selMode = b.dataset.mode;
  SFX.ui();
  renderSelect();
});
$('#sel-diff').addEventListener('click', (e) => {
  const b = e.target.closest('.btn');
  if (!b) return;
  selDiff = +b.dataset.d;
  SFX.ui();
  renderSelect();
});
$('#btn-play').addEventListener('click', startSelected);
$('#btn-sel-back').addEventListener('click', () => go('slots'));
$('#btn-sel-col').addEventListener('click', () => {
  SFX.ui();
  go('collection');
});

const slotList = $('#slot-list');
function fmtDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
}
function renderSlots() {
  slotList.innerHTML = '';
  for (let i = 0; i < SLOTS; i++) {
    const info = slotInfo(i);
    const c = el('div', 'slot' + (info ? '' : ' empty'), null, slotList);
    c.tabIndex = 0;
    el('h3', null, null, c).textContent = t('slotN').replace('{n}', i + 1);
    if (info) {
      el('b', null, null, c).textContent = 'Lv ' + info.lvl + ' · ' + info.gold + ' ' + t('gold');
      el('span', null, null, c).textContent = t('slotInfo').replace('{c}', info.clears).replace('{a}', info.ach);
      el('span', null, null, c).textContent = t('slotAnimals').replace('{n}', info.animals);
      el('small', null, null, c).textContent = fmtDate(info.ts);
      const d = el('button', 'del', null, c);
      d.textContent = '✕';
      d.title = t('slotDel');
      d.setAttribute('aria-label', t('slotDel'));
      d.addEventListener('click', (e) => {
        e.stopPropagation();
        askDeleteSlot(i);
      });
    } else {
      el('b', null, null, c).textContent = t('slotEmpty');
      el('span', null, null, c).textContent = t('slotNew');
    }
    c.addEventListener('click', () => chooseSlot(i));
    c.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        chooseSlot(i);
      }
    });
  }
}
