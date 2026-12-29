'use strict';
function chooseSlot(i) {
  unlockAudioOnce();
  SFX.ui();
  selectSlot(i);
  applyAnimalState();
  renderTitleStat();
  giftOnce();
  go('select');
}
function askDeleteSlot(i) {
  openModal(t('slotDel'), t('slotDelAsk').replace('{n}', i + 1), {
    buttons: [
      {
        label: t('confirm'),
        cls: 'gold',
        fn: () => {
          deleteSlot(i);
          applyAnimalState();
          renderTitleStat();
          closeModal();
          renderSlots();
          toast(t('slotDeleted'));
        }
      },
      { label: t('cancel'), fn: closeModal }
    ]
  });
}
$('#btn-slot-back').addEventListener('click', () => go('title'));

let colSel = 0;
function renderCollection() {
  $('#col-info').textContent = 'Lv ' + SAVE.lvl + ' · ' + SAVE.gold + ' ' + t('gold');
  const ga = $('#col-animals');
  ga.innerHTML = '';
  CONFIG.animals.forEach((a, i) => {
    const un = !!SAVE.animals[i];
    const c = el('div', 'card' + (un ? '' : ' lock') + (i === colSel ? ' sel' : ''), '<b></b><span></span>', ga);
    c.firstChild.textContent = un ? nameOf(a) : '???';
    const eq = SAVE.equip[i];
    c.lastChild.textContent = un ? (eq >= 0 ? nameOf(CONFIG.costumes[eq]) : t('noCostume')) : t('locked');
    if (i === colSel) c.style.outline = '3px solid #ffd24a';
    c.style.cursor = 'pointer';
    c.addEventListener('click', () => {
      colSel = i;
      renderCollection();
    });
  });
  const un = !!SAVE.animals[colSel];
  $('#col-sel').textContent = un ? nameOf(CONFIG.animals[colSel]) : t('newAnimalHint');
  const gc = $('#col-costumes');
  gc.innerHTML = '';
  CONFIG.costumes.forEach((c, i) => {
    const owned = SAVE.owned.includes(c.id);
    const eqd = SAVE.equip[colSel] === c.id;
    const d = el('div', 'card' + (owned ? '' : ' lock'), '<b></b>', gc);
    d.firstChild.textContent = nameOf(c);
    const b = el('button', 'btn sm ' + (owned ? 'sec' : 'gold'), null, d);
    if (owned) b.textContent = eqd ? t('unequip') : t('equip');
    else b.textContent = t('buy') + ' ' + c.price + 'G';
    if (!un || (!owned && SAVE.gold < c.price)) b.disabled = true;
    b.addEventListener('click', () => {
      if (!owned) {
        if (SAVE.gold < c.price) return;
        SAVE.gold -= c.price;
        SAVE.owned.push(c.id);
        SFX.coin();
        if (SAVE.owned.length >= 3) unlockAch('costume3');
      } else {
        SAVE.equip[colSel] = eqd ? -1 : c.id;
        SFX.ui();
      }
      saveSoon();
      applyAnimalState();
      renderCollection();
    });
  });
  const ag = $('#col-ach');
  ag.innerHTML = '';
  for (const a of CONFIG.achievements) {
    const done = !!SAVE.ach[a.id];
    const d = el('div', 'card' + (done ? ' done' : ' lock'), '<b></b><span></span>', ag);
    d.firstChild.textContent = nameOf(a);
    d.lastChild.textContent = done ? t('achDone') : '+' + a.gold + 'G';
  }
  emit('col-render');
}
$('#btn-col-back').addEventListener('click', () => go('select'));
function renderHelp() {
  const b = $('#help-body');
  b.innerHTML = '';
  for (const r of t('helpLines')) {
    const d = el('div', 'rwd', '<span></span><b></b>', b);
    d.style.opacity = 1;
    d.style.animation = 'none';
    d.firstChild.textContent = r[0];
    d.lastChild.textContent = r[1];
  }
}
$('#btn-help-back').addEventListener('click', () => go('title'));
on('lang', () => {
  renderHelp();
  if (G.state === 'slots') renderSlots();
  if (G.state === 'select') renderSelect();
  if (G.state === 'collection') renderCollection();
  renderTitleStat();
  addTitleButtons();
});

const titleCol = $('#scr-title .col');
const titleStat = el('div', 'sub', null, $('#scr-title'));
titleStat.id = 'title-stat';
$('#scr-title').insertBefore(titleStat, titleCol);
function renderTitleStat() {
  titleStat.textContent = SAVE.slot >= 0 ? t('slotN').replace('{n}', SAVE.slot + 1) + ' · Lv ' + SAVE.lvl + ' · ' + SAVE.gold + ' ' + t('gold') : '';
}
