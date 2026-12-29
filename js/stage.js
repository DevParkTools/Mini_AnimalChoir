'use strict';
const laneColor = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
function applyLaneColors() {
  const src = SET.cb ? CONFIG.laneColorsCB : CONFIG.laneColors;
  for (let i = 0; i < 3; i++) {
    laneColor[i].set(src[i]);
    document.documentElement.style.setProperty('--c' + i, '#' + laneColor[i].getHexString());
  }
  for (const p of $$('.pad')) p.style.setProperty('--pc', 'var(--c' + p.dataset.l + ')');
  emit('colors');
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  if (repeat) {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  }
  return tx;
}

const hemi = new THREE.HemisphereLight(0xb8b0ff, 0x302050, 1.1);
scene.add(hemi);
const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
dirLight.position.set(4, 14, 8);
scene.add(dirLight);
const stageLights = [new THREE.PointLight(0xff6fb5, 40, 40, 1.6), new THREE.PointLight(0x7a5cff, 40, 40, 1.6)];
stageLights[0].position.set(-5, 6, -24);
stageLights[1].position.set(5, 6, -24);
scene.add(stageLights[0], stageLights[1]);

const floorTex = canvasTex(
  256,
  256,
  (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    const n = CONFIG.lane.count;
    const lw = (CONFIG.lane.width / trackW) * w;
    for (let i = 0; i < n; i++) {
      const cx = (0.5 + (LX[i] / trackW)) * w;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#f2dcc0');
      gr.addColorStop(1, '#d9b88f');
      g.fillStyle = gr;
      g.fillRect(cx - lw / 2, 0, lw, h);
      g.fillStyle = '#8a5a30';
      g.fillRect(cx - lw / 2, 0, 3, h);
      g.fillRect(cx + lw / 2 - 3, 0, 3, h);
    }
    g.fillStyle = '#ffffffcc';
    g.fillRect(0, 0, w, 5);
  },
  true
);
floorTex.repeat.set(1, trackLen / 4);
const floorMat = new THREE.MeshLambertMaterial({ map: floorTex, color: 0x3a2f7a });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(trackW, trackLen), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, (CONFIG.track.floorFront + CONFIG.track.floorBack) / 2);
floor.receiveShadow = true;
scene.add(floor);
const sideMat = new THREE.MeshLambertMaterial({ color: 0x6cb544 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), sideMat);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.05, -20);
scene.add(ground);

const glowGeo = new THREE.PlaneGeometry(CONFIG.lane.width, trackLen);
const glowMats = [];
const glowMeshes = [];
const laneGlow = new Float32Array(3);
for (let i = 0; i < 3; i++) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const g = new THREE.Mesh(glowGeo, m);
  g.rotation.x = -Math.PI / 2;
  g.position.set(LX[i], 0.02, floor.position.z);
  scene.add(g);
  glowMats.push(m);
  glowMeshes.push(g);
}
const judgeBar = new THREE.Mesh(new THREE.BoxGeometry(trackW, 0.06, 0.16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
judgeBar.position.set(0, 0.06, CONFIG.track.judgeZ);
scene.add(judgeBar);
const ringGeo = new THREE.TorusGeometry(0.66, 0.07, 8, 28);
const ringMats = [];
const rings = [];
for (let i = 0; i < 3; i++) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const r = new THREE.Mesh(ringGeo, m);
  r.rotation.x = -Math.PI / 2;
  r.position.set(LX[i], 0.1, CONFIG.track.judgeZ);
  scene.add(r);
  ringMats.push(m);
  rings.push(r);
}

const stage = new THREE.Group();
stage.position.set(0, 0, -29);
scene.add(stage);
const stageMat = new THREE.MeshLambertMaterial({ color: 0xe8b04a });
const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10.2, 0.7, 28), stageMat);
stageBase.position.y = 0.05;
stageBase.receiveShadow = true;
stage.add(stageBase);
const curtainTex = canvasTex(1024, 400, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#4fb4e6');
  gr.addColorStop(1, '#fff0bd');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff7d0';
  g.beginPath();
  g.arc(w * 0.76, h * 0.3, 42, 0, 7);
  g.fill();
  g.fillStyle = '#ffffffd9';
  for (const [x, y, s] of [[120, 90, 1], [330, 60, 0.7], [640, 110, 0.8], [920, 70, 0.9]]) {
    for (const [dx, dy, rr] of [[-34, 6, 20], [0, -6, 30], [34, 6, 22]]) {
      g.beginPath();
      g.arc(x + dx * s, y + dy * s, rr * s, 0, 7);
      g.fill();
    }
  }
  const hill = (c, y, a, f) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * f) * a);
    g.lineTo(w, h);
    g.fill();
  };
  hill('#8fce62', h * 0.72, 18, 0.011);
  g.fillStyle = '#c8402e';
  g.fillRect(400, 190, 210, 140);
  g.beginPath();
  g.moveTo(380, 196);
  g.lineTo(430, 130);
  g.lineTo(580, 130);
  g.lineTo(630, 196);
  g.fill();
  g.strokeStyle = '#fff3dc';
  g.lineWidth = 7;
  g.strokeRect(462, 236, 86, 94);
  g.beginPath();
  g.moveTo(462, 236);
  g.lineTo(548, 330);
  g.moveTo(548, 236);
  g.lineTo(462, 330);
  g.moveTo(384, 196);
  g.lineTo(626, 196);
  g.stroke();
  hill('#6cb544', h * 0.82, 10, 0.017);
});
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(46, 18), new THREE.MeshBasicMaterial({ map: curtainTex, fog: false, color: 0xffffff }));
backdrop.position.set(0, 7, -37);
scene.add(backdrop);
const beamGeo = new THREE.ConeGeometry(2.2, 22, 14, 1, true);
const beamMats = [];
const beams = [];
for (let i = 0; i < 3; i++) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const b = new THREE.Mesh(beamGeo, m);
  b.position.set((i - 1) * 9, 12, -34);
  scene.add(b);
  beamMats.push(m);
  beams.push(b);
}
const bokehGeo = new THREE.SphereGeometry(0.22, 8, 6);
const bokehMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
const bokeh = new THREE.InstancedMesh(bokehGeo, bokehMat, CONFIG.pool.bokeh);
bokeh.frustumCulled = false;
const bokehSeed = [];
{
  const r = mulberry(77);
  for (let i = 0; i < CONFIG.pool.bokeh; i++) bokehSeed.push([(r() - 0.5) * 34, 1 + r() * 9, -4 - r() * 30, r() * 6.28, 0.3 + r() * 0.8]);
}
scene.add(bokeh);

const noteGeo = new THREE.CylinderGeometry(0.64, 0.64, 0.26, 22);
const pawTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a3a20';
  g.beginPath();
  g.ellipse(64, 78, 22, 18, 0, 0, 7);
  g.fill();
  for (const [x, y] of [[36, 50], [54, 36], [74, 36], [92, 50]]) {
    g.beginPath();
    g.ellipse(x, y, 8, 11, 0, 0, 7);
    g.fill();
  }
});
