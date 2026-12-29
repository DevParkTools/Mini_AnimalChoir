'use strict';
const AU = { ctx: null, master: null, bgm: null, sfx: null, noise: null, origin: 0 };
function audioInit() {
  if (AU.ctx) return;
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = new C({ latencyHint: 'interactive' });
    AU.ctx = c;
    AU.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    AU.master.connect(comp);
    comp.connect(c.destination);
    AU.bgm = c.createGain();
    AU.sfx = c.createGain();
    AU.bgm.connect(AU.master);
    AU.sfx.connect(AU.master);
    const len = c.sampleRate;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    const r = mulberry(3);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    AU.noise = buf;
    applyVolumes();
    c.onstatechange = () => {
      if (c.state === 'interrupted' && G.state === 'play') pauseGame();
    };
  } catch (e) {
    AU.ctx = null;
  }
}
function applyVolumes() {
  if (!AU.ctx) return;
  AU.master.gain.value = SET.master;
  AU.bgm.gain.value = SET.bgm;
  AU.sfx.gain.value = SET.sfx;
}
function audioResume() {
  if (AU.ctx && AU.ctx.state !== 'running') return AU.ctx.resume().catch(() => {});
  return Promise.resolve();
}
function tone(type, f, tm, d, v, bus, f2) {
  const c = AU.ctx;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, tm);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, tm + d);
  g.gain.setValueAtTime(0.0001, tm);
  g.gain.linearRampToValueAtTime(v, tm + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, tm + d);
  o.connect(g);
  g.connect(bus);
  o.start(tm);
  o.stop(tm + d + 0.03);
}
function noiseHit(tm, d, v, bus, freq, type) {
  const c = AU.ctx;
  const s = c.createBufferSource();
  s.buffer = AU.noise;
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = type || 'highpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(v, tm);
  g.gain.exponentialRampToValueAtTime(0.0001, tm + d);
  s.connect(f);
  f.connect(g);
  g.connect(bus);
  s.start(tm, Math.random() * 0.5);
  s.stop(tm + d + 0.03);
}
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SFX = {
  ready: () => AU.ctx && AU.ctx.state === 'running',
  hit(j) {
    if (!this.ready()) return;
    const tm = AU.ctx.currentTime;
    if (j === 0) {
      tone('triangle', 1320, tm, 0.12, 0.35, AU.sfx);
      tone('sine', 1980, tm, 0.16, 0.2, AU.sfx);
    } else if (j === 1) tone('triangle', 988, tm, 0.1, 0.3, AU.sfx);
    else tone('square', 330, tm, 0.08, 0.14, AU.sfx);
  },
  miss() {
    if (!this.ready()) return;
    const tm = AU.ctx.currentTime;
    tone('sawtooth', 220, tm, 0.22, 0.2, AU.sfx, 70);
  },
  ui() {
    if (!this.ready()) return;
    tone('triangle', 880, AU.ctx.currentTime, 0.09, 0.25, AU.sfx, 1320);
  }
};
const MU = { step: 0, total: 0, stepFn: null };
function stepTime(s) {
  return s * G.stepDur;
}
MU.stepFn = (song, s, tm) => {
  if (s < 0) {
    if (s % 4 === 0) tone('square', 1200 + (s === -4 ? 400 : 0), tm, 0.05, 0.25, AU.bgm);
    return;
  }
  if (s % 4 === 0) {
    tone('sine', 140, tm, 0.16, 0.7, AU.bgm, 45);
    noiseHit(tm, 0.03, 0.2, AU.bgm, 3000);
  }
  if (s % 2 === 0) noiseHit(tm, 0.04, 0.12, AU.bgm, 7000);
};
function musicSchedule() {
  const c = AU.ctx;
  if (!c || c.state !== 'running' || !G.runAudio) return;
  const lim = G.t + CONFIG.audio.lookahead;
  while (MU.step < MU.total && stepTime(MU.step) < lim) {
    const tm = AU.origin + stepTime(MU.step);
    if (tm >= c.currentTime - CONFIG.audio.dropLate) MU.stepFn(G.song, MU.step, Math.max(tm, c.currentTime));
    MU.step++;
  }
}
