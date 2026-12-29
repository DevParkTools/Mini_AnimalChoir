'use strict';
const noteMats = [0, 1, 2].map(() => new THREE.MeshLambertMaterial({ map: pawTex, color: 0xffffff, emissive: 0x222222 }));
const noteMeshes = noteMats.map((m) => {
  const im = new THREE.InstancedMesh(noteGeo, m, CONFIG.pool.noteVisible);
  im.frustumCulled = false;
  im.count = 0;
  scene.add(im);
  return im;
});
const NM = CONFIG.pool.noteMax;
const nT = new Float64Array(NM);
const nLane = new Uint8Array(NM);
const nState = new Uint8Array(NM);
const nHid = new Uint8Array(NM);
const laneList = [new Int32Array(NM), new Int32Array(NM), new Int32Array(NM)];
const laneN = new Int32Array(3);
const lanePtr = new Int32Array(3);
let nCount = 0;
let renderStart = 0;
const dummy = new THREE.Object3D();
const cWhite = new THREE.Color(1, 1, 1);
const cGray = new THREE.Color(0.22, 0.22, 0.26);
const tmpC = new THREE.Color();
const laneCnt = new Int32Array(3);

function addNote(time, lane, hid) {
  if (nCount >= NM) return;
  nT[nCount] = time;
  nLane[nCount] = lane;
  nState[nCount] = 0;
  nHid[nCount] = hid ? 1 : 0;
  laneList[lane][laneN[lane]++] = nCount;
  nCount++;
}
function renderNotes() {
  laneCnt[0] = laneCnt[1] = laneCnt[2] = 0;
  while (renderStart < nCount && nT[renderStart] < G.t - 0.4) renderStart++;
  const lim = G.t + G.approach;
  const vis = CONFIG.pool.noteVisible;
  for (let i = renderStart; i < nCount; i++) {
    const tt = nT[i];
    if (tt > lim) break;
    if (nState[i] === 1 || nHid[i]) continue;
    const l = nLane[i];
    const k = laneCnt[l];
    if (k >= vis) continue;
    laneCnt[l] = k + 1;
    const u = (tt - G.t) / G.approach;
    const s = Math.min(1, 0.2 + (1 - u) * 8);
    dummy.position.set(LX[l], 0.16, CONFIG.track.judgeZ - (tt - G.t) * G.speed);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    noteMeshes[l].setMatrixAt(k, dummy.matrix);
    noteMeshes[l].setColorAt(k, nState[i] === 2 ? cGray : cWhite);
  }
  for (let l = 0; l < 3; l++) {
    const m = noteMeshes[l];
    m.count = laneCnt[l];
    if (laneCnt[l]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
