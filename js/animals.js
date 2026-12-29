'use strict';
const LANE_DEG = [0, 2, 4];
const LANE_OCT = [-12, 0, 12];
SFX.hit = function (j, lane) {
  if (!this.ready()) return;
  const tm = AU.ctx.currentTime;
  if (j === 0) tone('triangle', 1320, tm, 0.09, 0.16, AU.sfx);
  else if (j === 1) tone('triangle', 988, tm, 0.08, 0.12, AU.sfx);
  else tone('square', 330, tm, 0.07, 0.1, AU.sfx);
  if (j <= 1 && lane >= 0 && lane < 3) {
    const note = G.mode === 'memory' ? CONFIG.memory.voiceNotes[lane] : degNote(G.song, LANE_DEG[lane], LANE_OCT[lane]);
    voice(lane, note, tm, j === 0 ? 0.7 : 0.5);
  }
};
SFX.miss = function () {
  if (!this.ready()) return;
  const tm = AU.ctx.currentTime;
  tone('sawtooth', 320, tm, 0.3, 0.18, AU.sfx, 70);
  tone('square', 160, tm + 0.05, 0.2, 0.08, AU.sfx, 50);
};
SFX.coin = function () {
  if (!this.ready()) return;
  const tm = AU.ctx.currentTime;
  tone('square', 988, tm, 0.08, 0.14, AU.sfx);
  tone('square', 1319, tm + 0.07, 0.22, 0.14, AU.sfx);
};
SFX.fanfare = function () {
  if (!this.ready()) return;
  const tm = AU.ctx.currentTime;
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, tm + i * 0.11, 0.3, 0.2, AU.sfx));
};
SFX.fall = function () {
  if (!this.ready()) return;
  const tm = AU.ctx.currentTime;
  tone('triangle', 600, tm, 0.35, 0.2, AU.sfx, 120);
  noiseHit(tm + 0.3, 0.1, 0.25, AU.sfx, 300, 'lowpass');
};
SFX.levelUp = function () {
  if (!this.ready()) return;
  const tm = AU.ctx.currentTime;
  [392, 523, 659, 784, 1047].forEach((f, i) => tone('square', f, tm + i * 0.07, 0.16, 0.1, AU.sfx));
};

const GEO = {
  sph: new THREE.SphereGeometry(1, 14, 10),
  cone: new THREE.ConeGeometry(1, 2, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 2, 14),
  box: new THREE.BoxGeometry(2, 2, 2),
  arc: new THREE.TorusGeometry(1, 0.09, 6, 18, Math.PI)
};
const P = (g, color, pos, scl, rot) => ({ g: GEO[g], color, pos, scl: scl || [1, 1, 1], rot: rot || [0, 0, 0] });
const mM = new THREE.Matrix4();
const mQ = new THREE.Quaternion();
const mE = new THREE.Euler();
const mV = new THREE.Vector3();
const mS = new THREE.Vector3();
const mC = new THREE.Color();
function mergeParts(parts) {
  const pos = [];
  const nor = [];
  const col = [];
  for (const p of parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
    mE.set(p.rot[0], p.rot[1], p.rot[2]);
    mQ.setFromEuler(mE);
    mV.set(p.pos[0], p.pos[1], p.pos[2]);
    mS.set(p.scl[0], p.scl[1], p.scl[2]);
    mM.compose(mV, mQ, mS);
    g.applyMatrix4(mM);
    mC.set(p.color);
    const pa = g.attributes.position.array;
    const na = g.attributes.normal.array;
    for (let i = 0; i < pa.length; i++) {
      pos.push(pa[i]);
      nor.push(na[i]);
    }
    for (let i = 0; i < pa.length / 3; i++) col.push(mC.r, mC.g, mC.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
function bodyParts(s) {
  const b = s.body;
  const bl = s.belly;
  const ac = s.accent;
  const r = [
    P('sph', b, [0, 1.0, 0], [0.92, 1.0, 0.8]),
    P('sph', bl, [0, 0.95, 0.52], [0.62, 0.7, 0.36]),
    P('sph', ac, [-0.42, 0.2, 0.3], [0.36, 0.2, 0.5]),
    P('sph', ac, [0.42, 0.2, 0.3], [0.36, 0.2, 0.5])
  ];
  if (s.kind === 'donkey') r.push(P('sph', b, [0, 0.55, -0.9], [0.09, 0.09, 0.5]), P('sph', ac, [0, 0.6, -1.4], [0.16, 0.22, 0.16]));
  else if (s.kind === 'sheep') { for (let i = 0; i < 12; i++) r.push(P('sph', b, [Math.cos(i * 0.524) * 0.72, 0.75 + (i % 3) * 0.42, Math.sin(i * 0.524) * 0.62], [0.36, 0.36, 0.36])); }
  else if (s.kind === 'cow') r.push(P('sph', ac, [-0.55, 1.2, 0.46], [0.24, 0.3, 0.12]), P('sph', ac, [0.62, 0.7, 0.36], [0.22, 0.24, 0.12]), P('sph', 0xffd23a, [0, 1.72, 0.72], [0.17, 0.19, 0.14]));
  else if (s.kind === 'wolf') r.push(P('sph', b, [0, 0.7, -1.1], [0.28, 0.28, 0.7]), P('box', 0xd8352e, [0, 1.62, 0.78], [0.26, 0.14, 0.06]));
  else r.push(P('sph', ac, [0, 0.6, -0.88], [0.1, 0.16, 0.12]));
  return r;
}
function headParts(s) {
  const b = s.body;
  const bl = s.belly;
  const ac = s.accent;
  const r = [
    P('sph', b, [0, 0, 0], [0.86, 0.78, 0.8]),
    P('sph', 0x1a1020, [-0.3, 0.12, 0.7], [0.1, 0.13, 0.06]),
    P('sph', 0x1a1020, [0.3, 0.12, 0.7], [0.1, 0.13, 0.06]),
    P('sph', 0xffffff, [-0.27, 0.17, 0.76], [0.035, 0.035, 0.03]),
    P('sph', 0xffffff, [0.33, 0.17, 0.76], [0.035, 0.035, 0.03]),
    P('sph', 0xff9ab0, [-0.52, -0.12, 0.58], [0.13, 0.09, 0.05]),
    P('sph', 0xff9ab0, [0.52, -0.12, 0.58], [0.13, 0.09, 0.05])
  ];
  if (s.kind === 'donkey') r.push(P('sph', b, [-0.4, 1.12, 0], [0.2, 0.72, 0.14], [0, 0, 0.22]), P('sph', b, [0.62, 0.92, 0], [0.2, 0.66, 0.14], [0, 0, -0.95]), P('sph', 0xf2a7a0, [-0.4, 1.1, 0.09], [0.1, 0.54, 0.07], [0, 0, 0.22]), P('sph', 0xf2a7a0, [0.62, 0.9, 0.09], [0.1, 0.5, 0.07], [0, 0, -0.95]), P('sph', bl, [0, -0.28, 0.5], [0.56, 0.42, 0.46]), P('sph', ac, [-0.17, -0.1, 0.92], [0.06, 0.05, 0.05]), P('sph', ac, [0.17, -0.1, 0.92], [0.06, 0.05, 0.05]), P('cone', ac, [0, 0.95, 0.1], [0.2, 0.4, 0.3]), P('cone', ac, [0.12, 0.88, 0.3], [0.14, 0.3, 0.2], [0.4, 0, -0.4]));
  else if (s.kind === 'pig') r.push(P('cone', b, [-0.5, 0.7, 0.1], [0.28, 0.4, 0.14], [0.5, 0, 0.5]), P('cone', b, [0.5, 0.7, 0.1], [0.28, 0.4, 0.14], [0.5, 0, -0.5]), P('sph', ac, [0, -0.06, 0.82], [0.27, 0.2, 0.14]), P('sph', 0x7a2a3a, [-0.09, -0.06, 0.95], [0.045, 0.07, 0.03]), P('sph', 0x7a2a3a, [0.09, -0.06, 0.95], [0.045, 0.07, 0.03]));
  else if (s.kind === 'sheep') { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; r.push(P('sph', b, [Math.cos(a) * 0.68, 0.22 + Math.sin(a) * 0.6, 0.02], [0.34, 0.34, 0.4])); } r.push(P('sph', 0xf3d9c4, [0, -0.05, 0.3], [0.56, 0.56, 0.5]), P('sph', 0xf3d9c4, [-0.92, 0, 0.1], [0.3, 0.14, 0.12], [0, 0, 0.4]), P('sph', 0xf3d9c4, [0.92, 0, 0.1], [0.3, 0.14, 0.12], [0, 0, -0.4]), P('sph', ac, [0, -0.1, 0.82], [0.1, 0.06, 0.05])); }
  else if (s.kind === 'cow') r.push(P('sph', ac, [-0.42, 0.24, 0.42], [0.36, 0.4, 0.34]), P('cone', 0xe8d8b0, [-0.44, 0.88, 0], [0.12, 0.42, 0.12], [0, 0, 0.35]), P('cone', 0xe8d8b0, [0.44, 0.88, 0], [0.12, 0.42, 0.12], [0, 0, -0.35]), P('sph', ac, [-0.92, 0.36, 0], [0.32, 0.15, 0.12], [0, 0, 0.3]), P('sph', b, [0.92, 0.36, 0], [0.32, 0.15, 0.12], [0, 0, -0.3]), P('sph', bl, [0, -0.24, 0.56], [0.5, 0.33, 0.34]), P('sph', 0x8a3a48, [-0.18, -0.12, 0.88], [0.06, 0.05, 0.04]), P('sph', 0x8a3a48, [0.18, -0.12, 0.88], [0.06, 0.05, 0.04]));
  else r.push(P('cone', b, [-0.5, 0.86, 0], [0.28, 0.62, 0.2], [0, 0, 0.2]), P('cone', b, [0.5, 0.86, 0], [0.28, 0.62, 0.2], [0, 0, -0.2]), P('sph', bl, [0, -0.18, 0.72], [0.34, 0.24, 0.5]), P('sph', ac, [0, -0.04, 1.2], [0.12, 0.09, 0.08]), P('cone', 0xffffff, [-0.16, -0.38, 1.02], [0.05, 0.16, 0.05], [3.14, 0, 0]), P('cone', 0xffffff, [0.16, -0.38, 1.02], [0.05, 0.16, 0.05], [3.14, 0, 0]), P('box', ac, [-0.32, 0.32, 0.74], [0.32, 0.07, 0.06], [0, 0, -0.35]), P('box', ac, [0.32, 0.32, 0.74], [0.32, 0.07, 0.06], [0, 0, 0.35]));
  return r;
}
const costumeParts = [
  () => [P('cone', 0xff5fa8, [0, 1.13, 0], [0.42, 0.45, 0.42]), P('sph', 0xfff04a, [0, 1.62, 0], [0.14, 0.14, 0.14]), P('cyl', 0xffe14a, [0, 0.8, 0], [0.4, 0.03, 0.4])],
  () => {
    const r = [P('cyl', 0xffd23a, [0, 0.82, 0], [0.6, 0.13, 0.6]), P('sph', 0xff3a5a, [0, 0.82, 0.6], [0.09, 0.09, 0.06])];
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5;
      r.push(P('cone', 0xffd23a, [Math.sin(a) * 0.5, 1.1, Math.cos(a) * 0.5], [0.12, 0.17, 0.12]));
    }
    return r;
  },
  () => [P('cyl', 0xffffff, [0, 0.95, 0], [0.52, 0.2, 0.52]), P('sph', 0xffffff, [0, 1.3, 0], [0.6, 0.38, 0.6]), P('sph', 0xffffff, [-0.38, 1.2, 0], [0.3, 0.3, 0.3]), P('sph', 0xffffff, [0.38, 1.2, 0], [0.3, 0.3, 0.3])],
  () => [P('cone', 0xff4a6a, [-0.3, 0.95, 0.15], [0.28, 0.3, 0.14], [0, 0, -1.57]), P('cone', 0xff4a6a, [0.3, 0.95, 0.15], [0.28, 0.3, 0.14], [0, 0, 1.57]), P('sph', 0xd02a4a, [0, 0.95, 0.15], [0.12, 0.12, 0.12])],
  () => [P('arc', 0x2a2a4a, [0, 0, 0], [0.95, 0.95, 0.95]), P('cyl', 0x3a7aff, [-0.92, 0, 0], [0.28, 0.14, 0.28], [0, 0, 1.5708]), P('cyl', 0x3a7aff, [0.92, 0, 0], [0.28, 0.14, 0.28], [0, 0, 1.5708])],
  () => [P('cyl', 0x151525, [-0.3, 0.13, 0.76], [0.23, 0.04, 0.2], [1.5708, 0, 0]), P('cyl', 0x151525, [0.3, 0.13, 0.76], [0.23, 0.04, 0.2], [1.5708, 0, 0]), P('box', 0x151525, [0, 0.13, 0.78], [0.12, 0.03, 0.03])],
  () => [P('cone', 0x4a2a9a, [0, 1.3, 0], [0.46, 0.78, 0.46]), P('cyl', 0x3a1f7a, [0, 0.82, 0], [0.66, 0.05, 0.66]), P('sph', 0xffe14a, [0, 1.0, 0.44], [0.1, 0.1, 0.05]), P('sph', 0xffe14a, [0.14, 1.32, 0.3], [0.06, 0.06, 0.04])],
  () => {
    const r = [];
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI * 2) / 10;
      r.push(P('sph', 0xffe98a, [Math.sin(a) * 0.46, 1.3, Math.cos(a) * 0.46], [0.09, 0.09, 0.09]));
    }
    return r;
  },
  () => [P('cyl', 0x22243a, [0, 0.5, 0], [0.7, 0.1, 0.7]), P('box', 0xc83a4a, [0, 0.5, 0.7], [0.22, 0.08, 0.03]), P('sph', 0x22243a, [-0.68, 0.46, -0.2], [0.1, 0.1, 0.1])],
  () => {
    const r = [P('sph', 0xffd84a, [0.5, 0.78, 0.34], [0.07, 0.07, 0.05])];
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5;
      r.push(P('sph', 0xff7aa8, [0.5 + Math.cos(a) * 0.12, 0.78 + Math.sin(a) * 0.12, 0.32], [0.07, 0.07, 0.04]));
    }
    return r;
  }
];
const costumeGeo = costumeParts.map((f) => mergeParts(f()));
const animalMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const lockedMat = new THREE.MeshLambertMaterial({ color: 0x241a44, emissive: 0x120a2a });
const mouthMat = new THREE.MeshBasicMaterial({ color: 0x3a0f1a });
const AN = [];
function makeAnimal(spec, scale, x, y, z) {
  const g = new THREE.Group();
  const pivot = new THREE.Group();
  g.add(pivot);
  const body = new THREE.Mesh(mergeParts(bodyParts(spec)), animalMat);
  pivot.add(body);
  const headG = new THREE.Group();
  headG.position.set(0, 2.3, 0);
  pivot.add(headG);
  const head = new THREE.Mesh(mergeParts(headParts(spec)), animalMat);
  headG.add(head);
  const mouth = new THREE.Mesh(GEO.sph, mouthMat);
  mouth.position.set(0, -0.3, 0.72);
  mouth.scale.set(0.2, 0.04, 0.06);
  headG.add(mouth);
  const hat = new THREE.Mesh(costumeGeo[0], animalMat);
  hat.visible = false;
  headG.add(hat);
  const armGeo = mergeParts([P('sph', spec.body, [0, -0.45, 0], [0.2, 0.5, 0.2])]);
  const armL = new THREE.Mesh(armGeo, animalMat);
  const armR = new THREE.Mesh(armGeo, animalMat);
  armL.position.set(-0.95, 1.75, 0);
  armR.position.set(0.95, 1.75, 0);
  pivot.add(armL, armR);
  for (const m of [body, head, armL, armR]) m.castShadow = true;
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  stage.add(g);
  return { g, pivot, body, head, headG, mouth, hat, armL, armR, sing: 0, pop: 0, wob: 0, fall: 0, dir: 1, locked: false, base: scale, y };
}
CONFIG.animals.forEach((s, i) => AN.push(makeAnimal(s, CONFIG.stageAnimal.scale, s.x, CONFIG.stageAnimal.y, CONFIG.stageAnimal.z)));
const BOSS = makeAnimal({ kind: 'wolf', body: CONFIG.boss.body, belly: CONFIG.boss.belly, accent: CONFIG.boss.accent }, CONFIG.boss.scale, CONFIG.boss.x, CONFIG.stageAnimal.y, CONFIG.boss.z);
BOSS.hat.geometry = costumeGeo[1];
BOSS.hat.visible = true;
BOSS.g.visible = false;
AN.push(BOSS);
function applyAnimalState() {
  for (let i = 0; i < 4; i++) {
    const a = AN[i];
    const lock = !SAVE.animals[i];
    a.locked = lock;
    const m = lock ? lockedMat : animalMat;
    a.body.material = a.head.material = a.armL.material = a.armR.material = m;
    a.mouth.visible = !lock;
    const eq = SAVE.equip[i];
    a.hat.visible = !lock && eq >= 0 && eq < costumeGeo.length;
    if (a.hat.visible) a.hat.geometry = costumeGeo[eq];
  }
}
function fallAnimal(i) {
  const a = AN[i];
  if (a.fall > 0 || a.locked) return;
  a.fall = CONFIG.fx.fallTime;
  a.dir = Math.random() < 0.5 ? -1 : 1;
  burst(a.g.position.x, 5.3, -29, 10, 0xffe14a, 3, 2, 0.8, 0.2, 6);
  SFX.fall();
}
function animalHeadPos(i) {
  return AN[i].g.position.x;
}
function updateAnimals(dt, tm) {
  const amp = 0.55 + G.tier * 0.15 + (G.feverOn ? 0.35 : 0);
  const ph = G.beatPhase;
  const pulse = G.beatPulse;
  for (let i = 0; i < AN.length; i++) {
    const a = AN[i];
    if (!a.g.visible) continue;
    if (a.sing > 0) a.sing -= dt;
    if (a.pop > 0) a.pop -= dt * 3;
    if (a.wob > 0) a.wob -= dt;
    const off = i * 0.22;
    if (a.locked) {
      a.pivot.position.y = Math.abs(Math.sin(tm * 2 + i)) * 0.05;
      a.pivot.scale.set(1, 1, 1);
      continue;
    }
    let hop = Math.abs(Math.sin(Math.PI * (ph + off))) * amp;
    let rz = 0;
    let ry = 0;
    let hz = 0;
    const style = i % 4;
    if (style === 0) {
      rz = Math.sin(tm * 3.2 + off) * 0.1 * amp;
      hop *= 0.35;
    } else if (style === 1) hop *= 0.95;
    else if (style === 2) {
      ry = Math.sin(tm * 2 + off) * 0.35;
      hz = Math.sin(tm * 4) * 0.2 * amp;
      hop *= 0.4;
    } else {
      rz = Math.sin(tm * 9) * 0.12 * amp;
      hop *= 0.3;
    }
    if (i === 4) hop *= 0.4;
    let sx = 1 + (1 - hop) * 0.04 * pulse;
    let sy = 1 - pulse * 0.07 + a.pop * 0.12;
    let py = hop;
    if (a.fall > 0) {
      a.fall -= dt;
      const p = clamp(1 - a.fall / CONFIG.fx.fallTime, 0, 1);
      const tilt = p < 0.78 ? Math.min(1, p * 6) : 1 - (p - 0.78) / 0.22;
      rz = a.dir * 1.5 * tilt;
      py = -0.15 * tilt;
      sx = 1.12;
      sy = 0.85;
      hz = Math.sin(tm * 22) * 0.35 * tilt;
    }
    if (a.wob > 0) rz += Math.sin(tm * 30) * 0.12 * (a.wob / CONFIG.fx.wobbleTime);
    if (G.feverOn && a.fall <= 0) ry = tm * 5 * (i % 2 ? 1 : -1);
    a.g.rotation.z = rz;
    a.g.rotation.y = ry;
    a.pivot.position.y = py;
    a.pivot.scale.set(sx, sy, sx);
    a.headG.rotation.z = hz;
    const sg = a.sing > 0 ? a.sing / CONFIG.fx.singTime : 0;
    a.mouth.scale.y = 0.04 + sg * 0.2 * (0.6 + 0.4 * Math.sin(tm * 40));
    const sw = Math.sin(tm * 6 + off) * 0.6 * amp;
    a.armL.rotation.z = 0.45 + sw + sg * 1.4;
    a.armR.rotation.z = -0.45 + sw * 0.8 - sg * 1.4;
  }
}
frameFns.push((dt, tm) => updateAnimals(dt, tm));
function singAnimal(i) {
  const a = AN[i];
  if (!a || a.locked) return;
  a.sing = CONFIG.fx.singTime;
  a.pop = 1;
}

const FW_COLORS = [0xff5fa8, 0xffe14a, 0x4ac8ff, 0x7dffb0, 0xb04aff, 0xff8a3a];
function fireworks(n) {
  for (let k = 0; k < n; k++) {
    const x = (Math.random() - 0.5) * 22;
    const y = 6 + Math.random() * 6;
    burst(x, y, -30 + Math.random() * 4, 30, FW_COLORS[(Math.random() * FW_COLORS.length) | 0], 7, 2, 1.1, 0.22, 5);
  }
}
