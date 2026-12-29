'use strict';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 1.5, powerPreference: 'high-performance', alpha: false });
renderer.setClearColor(0x4fa9d8, 1);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x241a4d);
scene.fog = new THREE.Fog(0x241a4d, CONFIG.track.fogNear, CONFIG.track.fogFar);
const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.1, 120);
const camBase = new THREE.Vector3().fromArray(CONFIG.camera.pos);
const camLook = new THREE.Vector3().fromArray(CONFIG.camera.look);
camera.position.copy(camBase);
camera.lookAt(camLook);

function detectQuality() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  if (mem <= 2 || cores <= 2) return 'low';
  if (mobile || mem <= 4) return 'medium';
  return 'high';
}
G.autoQ = detectQuality();
const qName = () => (SET.quality === 'auto' ? G.autoQ : SET.quality);
const Q = () => CONFIG.quality[qName()] || CONFIG.quality.medium;

function applyRes() {
  const pr = clamp(Math.min(window.devicePixelRatio || 1, CONFIG.render.prMax, Q().pr) * SET.res * G.autoScale, CONFIG.render.prMin, CONFIG.render.prMax);
  renderer.setPixelRatio(pr);
  renderer.setSize(G.w, G.h, false);
  G.pr = pr;
}
function resize() {
  const w = Math.max(1, app.clientWidth);
  const h = Math.max(1, app.clientHeight);
  G.w = w;
  G.h = h;
  const asp = w / h;
  const need = ((2 * Math.atan(Math.tan((CONFIG.camera.minHalfW * Math.PI) / 180) / asp)) * 180) / Math.PI;
  camera.fov = clamp(Math.max(CONFIG.camera.fov, need), CONFIG.camera.fov, CONFIG.camera.maxFov);
  camera.aspect = asp;
  camera.updateProjectionMatrix();
  applyRes();
  emit('resize');
}
let resizeQueued = false;
function queueResize() {
  resizeQueued = true;
}
window.addEventListener('resize', queueResize);
window.addEventListener('orientationchange', () => {
  queueResize();
  setTimeout(queueResize, 120);
  setTimeout(queueResize, 400);
});
if (window.visualViewport) window.visualViewport.addEventListener('resize', queueResize);
if (window.ResizeObserver) new ResizeObserver(queueResize).observe(app);

const LX = [];
for (let i = 0; i < CONFIG.lane.count; i++) LX.push((i - (CONFIG.lane.count - 1) / 2) * CONFIG.lane.gap);
const trackW = (CONFIG.lane.count - 1) * CONFIG.lane.gap + CONFIG.lane.width + 0.5;
const trackLen = CONFIG.track.floorFront - CONFIG.track.floorBack;
