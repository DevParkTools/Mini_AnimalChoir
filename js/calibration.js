'use strict';
function importSave() {
  openModal(t('importTitle'), t('importHint'), {
    input: true,
    buttons: [
      {
        label: t('confirm'),
        cls: 'gold',
        fn: (ta) => {
          try {
            const obj = decodeSave(ta.value);
            if (!obj || typeof obj !== 'object' || typeof obj.v !== 'number' || obj.v > CONFIG.version) throw new Error('bad');
            replaceSave(sanitize(obj, CONFIG.defaults));
            closeModal();
            toast(t('importOk'));
          } catch (e) {
            toast(t('importBad'));
          }
        }
      },
      { label: t('cancel'), fn: closeModal }
    ]
  });
}
function resetData() {
  openModal(t('a_reset'), t('resetAsk'), {
    buttons: [
      {
        label: t('confirm'),
        cls: 'gold',
        fn: () => {
          replaceSave(clone(CONFIG.defaults));
          closeModal();
          toast(t('resetDone'));
        }
      },
      { label: t('cancel'), fn: closeModal }
    ]
  });
}

const calib = { on: false, base: 0, taps: [], timer: 0 };
const calibScr = $('#scr-calib');
function endCalib() {
  clearTimeout(calib.timer);
  calib.on = false;
  calibScr.classList.remove('on');
}
function calibMsgUpdate() {
  $('#calib-msg').textContent = t('calibMsg').replace('{n}', calib.taps.length).replace('{m}', CONFIG.calib.need);
}
function startCalib() {
  audioInit();
  audioResume().then(() => {
    if (!AU.ctx) return;
    const C = CONFIG.calib;
    calib.on = true;
    calib.taps.length = 0;
    calib.base = AU.ctx.currentTime + 1;
    for (let i = 0; i < C.clicks; i++) tone('square', i % 4 === 0 ? 1800 : 1200, calib.base + i * C.interval, 0.05, 0.3, AU.sfx);
    calibMsgUpdate();
    calibScr.classList.add('on');
    calib.timer = setTimeout(() => {
      if (!calib.on) return;
      endCalib();
      toast(t('calibFail'));
    }, (C.clicks * C.interval + 2) * 1000);
  });
}
function calibTap(ts) {
  if (!calib.on || !AU.ctx) return;
  const C = CONFIG.calib;
  const tt = AU.ctx.currentTime - clamp((now() - ts) / 1000, 0, 0.12);
  const k = Math.round((tt - calib.base) / C.interval);
  if (k < 1) return;
  const d = tt - (calib.base + k * C.interval);
  if (Math.abs(d) > C.window) return;
  calib.taps.push(d);
  calibMsgUpdate();
  if (calib.taps.length >= C.need) {
    const a = calib.taps.slice().sort((x, y) => x - y);
    const med = a[a.length >> 1];
    SET.offset = clamp(Math.round((med * 1000) / 5) * 5, -200, 200);
    saveSoon();
    endCalib();
    toast(t('calibDone').replace('{v}', SET.offset));
    renderSettings();
  }
}
$('#btn-calib-tap').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  calibTap(e.timeStamp);
});
$('#btn-calib-cancel').addEventListener('click', endCalib);
