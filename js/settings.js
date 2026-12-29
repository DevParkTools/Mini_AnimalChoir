'use strict';
const SH = CONFIG.shadow;
dirLight.position.set(3, 16, -20);
dirLight.target.position.set(0, 0, -29);
scene.add(dirLight.target);
dirLight.shadow.camera.left = -SH.size;
dirLight.shadow.camera.right = SH.size;
dirLight.shadow.camera.top = SH.size;
dirLight.shadow.camera.bottom = -SH.size;
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 45;
dirLight.shadow.bias = -0.0008;
dirLight.shadow.camera.updateProjectionMatrix();
function refreshMaterials() {
  scene.traverse((o) => {
    if (o.material) {
      if (Array.isArray(o.material)) o.material.forEach((m) => (m.needsUpdate = true));
      else o.material.needsUpdate = true;
    }
  });
}
function applyGraphics() {
  const q = Q();
  const sh = !!q.shadow && !!SET.shadow;
  if (renderer.shadowMap.enabled !== sh) {
    renderer.shadowMap.enabled = sh;
    dirLight.castShadow = sh;
    if (sh) {
      const s = SH.map[qName() === 'high' ? 1 : 0];
      dirLight.shadow.mapSize.set(s, s);
      if (dirLight.shadow.map) {
        dirLight.shadow.map.dispose();
        dirLight.shadow.map = null;
      }
    }
    refreshMaterials();
  }
  stageLights[0].visible = q.lights >= 1;
  stageLights[1].visible = q.lights >= 2;
}
function applyAll() {
  applyVolumes();
  applyGraphics();
  applyRes();
  layoutPads();
  applyLaneColors();
  applyLang();
  updFps();
}

const modalEl = $('#modal');
let modalOpen = false;
function closeModal() {
  modalEl.classList.remove('on');
  modalOpen = false;
}
function openModal(title, text, opt) {
  modalEl.innerHTML = '';
  const box = el('div', 'panel col', null, modalEl);
  el('h2', null, null, box).textContent = title;
  if (text) el('div', 'sub', null, box).textContent = text;
  let ta = null;
  if (opt.input) {
    ta = el('textarea', null, null, box);
    ta.value = opt.value || '';
    ta.readOnly = !!opt.readOnly;
  }
  const row = el('div', 'row', null, box);
  for (const b of opt.buttons) {
    const e = el('button', 'btn sm ' + (b.cls || 'sec'), null, row);
    e.textContent = b.label;
    e.addEventListener('click', () => b.fn(ta));
  }
  modalEl.classList.add('on');
  modalOpen = true;
  return ta;
}
function encodeSave() {
  const bytes = new TextEncoder().encode(JSON.stringify(SAVE));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function decodeSave(s) {
  const bin = atob(s.replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}
function replaceSave(clean) {
  for (const k of Object.keys(clean)) {
    if (k === 'settings') Object.assign(SET, clean.settings);
    else if (SAVE.slot >= 0) SAVE[k] = clean[k];
  }
  SAVE.v = CONFIG.version;
  saveNow();
  applyAll();
  applyAnimalState();
  renderSettings();
  renderTitleStat();
}
function exportSave() {
  const code = encodeSave();
  openModal(t('exportTitle'), t('exportHint'), {
    input: true,
    value: code,
    readOnly: true,
    buttons: [
      {
        label: t('copy'),
        cls: 'gold',
        fn: (ta) => {
          ta.select();
          const done = () => toast(t('copied'));
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, () => {
            try {
              document.execCommand('copy');
              done();
            } catch (e) {}
          });
          else {
            try {
              document.execCommand('copy');
              done();
            } catch (e) {}
          }
        }
      },
      { label: t('close'), fn: closeModal }
    ]
  });
}
