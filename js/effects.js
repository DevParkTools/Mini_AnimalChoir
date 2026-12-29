'use strict';
const PM = CONFIG.pool.particles;
const pPos = new Float32Array(PM * 3);
const pVel = new Float32Array(PM * 3);
const pLife = new Float32Array(PM);
const pTot = new Float32Array(PM);
const pGrav = new Float32Array(PM);
const pSize = new Float32Array(PM);
const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), PM);
pMesh.frustumCulled = false;
pMesh.count = PM;
dummy.scale.setScalar(0);
dummy.position.set(0, -50, 0);
dummy.updateMatrix();
for (let i = 0; i < PM; i++) {
  pMesh.setMatrixAt(i, dummy.matrix);
  pMesh.setColorAt(i, cWhite);
}
scene.add(pMesh);
let pNext = 0;
let pActive = 0;
function particleCap() {
  return Math.floor(PM * Q().particles * SET.particles);
}
function burst(x, y, z, n, color, speed, up, life, size, grav) {
  const cap = particleCap();
  if (cap <= 0) return;
  n = Math.min(n, cap);
  tmpC.set(color);
  for (let k = 0; k < n; k++) {
    const i = pNext;
    pNext = (pNext + 1) % cap;
    const a = Math.random() * 6.2832;
    const e = Math.random() * 2 - 1;
    const r = Math.sqrt(1 - e * e);
    const sp = speed * (0.4 + Math.random() * 0.8);
    pPos[i * 3] = x;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = z;
    pVel[i * 3] = Math.cos(a) * r * sp;
    pVel[i * 3 + 1] = e * sp + up;
    pVel[i * 3 + 2] = Math.sin(a) * r * sp;
    pLife[i] = pTot[i] = life * (0.7 + Math.random() * 0.6);
    pGrav[i] = grav;
    pSize[i] = size * (0.6 + Math.random() * 0.8);
    pMesh.setColorAt(i, tmpC);
  }
  pActive = 1;
  if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
}
function updateParticles(dt) {
  if (!pActive) return;
  let any = false;
  for (let i = 0; i < PM; i++) {
    const l = pLife[i];
    if (l <= 0) continue;
    any = true;
    const nl = l - dt;
    pLife[i] = nl;
    if (nl <= 0) {
      dummy.scale.setScalar(0);
      dummy.position.set(0, -50, 0);
    } else {
      pVel[i * 3 + 1] -= pGrav[i] * dt;
      pPos[i * 3] += pVel[i * 3] * dt;
      pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
      pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
      dummy.position.set(pPos[i * 3], pPos[i * 3 + 1], pPos[i * 3 + 2]);
      dummy.scale.setScalar(pSize[i] * Math.min(1, (nl / pTot[i]) * 2));
      dummy.rotation.set(nl * 5, nl * 3, 0);
    }
    dummy.updateMatrix();
    pMesh.setMatrixAt(i, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  pActive = any ? 1 : 0;
  pMesh.instanceMatrix.needsUpdate = true;
}
