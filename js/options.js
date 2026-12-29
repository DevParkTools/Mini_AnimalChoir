'use strict';
const APPLY = {
  master: applyVolumes,
  bgm: applyVolumes,
  sfx: applyVolumes,
  shadow: applyGraphics,
  cb: applyLaneColors,
  padSize: layoutPads,
  padY: layoutPads,
  padFlip: layoutPads,
  oneHand: layoutPads,
  lang: () => {
    applyLang();
  }
};
const keyLabel = (c) => c.replace('Key', '').replace('Arrow', '').replace('Digit', '');
function changed(k) {
  saveSoon();
  if (APPLY[k]) APPLY[k]();
}
function openSettings() {
  DPSettings.open();
}
function closeSettings() {
  DPSettings.close();
}
