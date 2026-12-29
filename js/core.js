'use strict';
const lerp = (a, b, k) => a + (b - a) * k;
const clone = (o) => JSON.parse(JSON.stringify(o));
const now = () => performance.now();
function el(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Bus = {};
const on = (n, f) => (Bus[n] || (Bus[n] = [])).push(f);
function emit(n, a, b, c, d) {
  const l = Bus[n];
  if (!l) return;
  for (let i = 0; i < l.length; i++) l[i](a, b, c, d);
}

const Store = (() => {
  let ok = true;
  const mem = {};
  try {
    localStorage.setItem('__t', '1');
    localStorage.removeItem('__t');
  } catch (e) {
    ok = false;
  }
  return {
    get(k) {
      try {
        return ok ? localStorage.getItem(k) : mem[k] ?? null;
      } catch (e) {
        ok = false;
        return mem[k] ?? null;
      }
    },
    set(k, v) {
      try {
        if (ok) localStorage.setItem(k, v);
        else mem[k] = v;
      } catch (e) {
        ok = false;
        mem[k] = v;
      }
    },
    del(k) {
      try {
        if (ok) localStorage.removeItem(k);
      } catch (e) {
        ok = false;
      }
      delete mem[k];
    },
    persistent: () => ok
  };
})();

function sanitize(raw, def, depth = 0) {
  if (Array.isArray(def)) {
    if (!def.length) return Array.isArray(raw) ? raw.filter((x) => typeof x === 'number' && isFinite(x)).slice(0, 200) : [];
    return def.map((d, i) => sanitize(Array.isArray(raw) ? raw[i] : undefined, d, depth + 1));
  }
  if (def && typeof def === 'object') {
    const keys = Object.keys(def);
    const out = {};
    if (!keys.length) {
      if (raw && typeof raw === 'object' && !Array.isArray(raw) && depth < 4) {
        for (const k of Object.keys(raw).slice(0, 200)) {
          const v = raw[k];
          if (typeof v === 'number' && isFinite(v)) out[k] = v;
          else if (typeof v === 'boolean') out[k] = v ? 1 : 0;
          else if (v && typeof v === 'object') out[k] = sanitize(v, {}, depth + 1);
        }
      }
      return out;
    }
    for (const k of keys) out[k] = sanitize(raw && typeof raw === 'object' ? raw[k] : undefined, def[k], depth + 1);
    return out;
  }
  if (typeof def === 'number') return typeof raw === 'number' && isFinite(raw) ? raw : def;
  if (typeof def === 'string') return typeof raw === 'string' && raw.length < 200 ? raw : def;
  if (typeof def === 'boolean') return typeof raw === 'boolean' ? raw : def;
  return def;
}
const SLOTS = 3;
const progDefaults = () => {
  const d = clone(CONFIG.defaults);
  delete d.settings;
  return d;
};
const PROG_KEYS = Object.keys(progDefaults());
function loadRoot() {
  const root = { settings: clone(CONFIG.defaults.settings), slots: [null, null, null] };
  let p = null;
  try {
    p = JSON.parse(Store.get(CONFIG.slotKey));
  } catch (e) {
    p = null;
  }
  if (p && typeof p === 'object' && p.v === 2) {
    root.settings = sanitize(p.settings, CONFIG.defaults.settings);
    if (Array.isArray(p.slots)) {
      for (let i = 0; i < SLOTS; i++) {
        const s = p.slots[i];
        if (s && typeof s === 'object') root.slots[i] = sanitize(s, progDefaults());
      }
    }
    return root;
  }
  let old = null;
  try {
    old = JSON.parse(Store.get(CONFIG.saveKey));
  } catch (e) {
    old = null;
  }
  if (old && typeof old === 'object' && typeof old.v === 'number' && old.v <= CONFIG.version) {
    root.settings = sanitize(old.settings, CONFIG.defaults.settings);
    root.slots[0] = sanitize(old, progDefaults());
    root.slots[0].ts = Date.now();
  }
  return root;
}
const ROOT = loadRoot();
const SAVE = Object.assign(progDefaults(), { settings: ROOT.settings, slot: -1 });
const SET = SAVE.settings;
const snapshot = () => {
  const o = {};
  for (const k of PROG_KEYS) o[k] = SAVE[k];
  return JSON.parse(JSON.stringify(o));
};
function slotInfo(i) {
  const s = ROOT.slots[i];
  if (!s) return null;
  return { lvl: s.lvl, gold: s.gold, clears: Object.keys(s.clears).length, ach: Object.keys(s.ach).length, animals: s.animals.filter((v) => v).length, ts: s.ts };
}
function selectSlot(i) {
  const d = ROOT.slots[i] ? clone(ROOT.slots[i]) : progDefaults();
  for (const k of PROG_KEYS) SAVE[k] = d[k];
  SAVE.slot = i;
  saveNow();
}
function deleteSlot(i) {
  ROOT.slots[i] = null;
  if (SAVE.slot === i) {
    const d = progDefaults();
    for (const k of PROG_KEYS) SAVE[k] = d[k];
    SAVE.slot = -1;
  }
  saveNow();
}
