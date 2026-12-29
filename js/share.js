'use strict';
function classify(res) {
  const n = Math.max(1, res.total);
  const miss = res.counts[3];
  const per = res.counts[0] / n;
  const good = res.counts[2] / n;
  const cr = res.maxCombo / n;
  const acc = res.acc;
  if (res.failed) return CONFIG.types[CONFIG.types.length - 1];
  for (const o of CONFIG.types) {
    const r = o.r;
    if (r.maxMiss != null && miss > r.maxMiss) continue;
    if (r.minPerfect != null && per < r.minPerfect) continue;
    if (r.minAcc != null && acc < r.minAcc) continue;
    if (r.minCombo != null && cr < r.minCombo) continue;
    if (r.maxCombo != null && cr >= r.maxCombo) continue;
    if (r.minGood != null && good < r.minGood) continue;
    return o;
  }
  return CONFIG.types[CONFIG.types.length - 1];
}
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
let curType = null;
let typeIsNew = false;
function typeCount() {
  let c = 0;
  for (const o of CONFIG.types) if (SAVE.types[o.id]) c++;
  return c;
}
function isQuickRun() {
  return !!(G.song && G.song.quick);
}
function shareLink(res) {
  if (!res || res.failed) return BASE_URL;
  let u = BASE_URL + '?vs=' + res.score + '&g=' + res.grade;
  if (curType) u += '&t=' + curType.id;
  return isQuickRun() ? u : BASE_URL;
}
function shareMsg(res) {
  if (!res || res.failed || !curType) return t('shareTxtPlain');
  return t('shareTxtT')
    .replace('{ty}', t('ty_' + curType.id))
    .replace('{st}', stars(curType.star))
    .replace('{ln}', t('tl_' + curType.id));
}
function refreshShareUi() {
  const res = G.result;
  btnShare.textContent = t(res && !res.failed ? 'shareBtn' : 'shareBtnPlain');
  btnCard.textContent = t('cardBtn');
  btnCopy.textContent = t('copyBtn');
  btnFull.textContent = t('fullBtn');
  btnCard.style.display = res && !res.failed ? '' : 'none';
  btnFull.style.display = isQuickRun() ? '' : 'none';
  shareNote.textContent = res && !res.failed && IG ? t('cardTag') : '';
}
on('lang', refreshShareUi);
on('end', (res) => {
  curType = classify(res);
  typeIsNew = !res.failed && !SAVE.types[curType.id];
  if (!res.failed) {
    SAVE.types[curType.id] = 1;
    if (typeIsNew) saveNow();
  }
});
on('result-rows', (res, box) => {
  refreshShareUi();
  if (curType) {
    const h = el('div', 'ty-hero', '<div class="emb lg"></div><div class="tt"><small></small><b></b><i></i><span></span></div>');
    box.insertBefore(h, box.firstChild);
    const em = h.firstChild;
    em.style.setProperty('--c', curType.col);
    em.textContent = curType.ic;
    const q = h.lastChild.children;
    q[0].textContent = t('typeLabel') + (typeIsNew ? ' · ' + t('typeNew') : '');
    q[1].textContent = t('ty_' + curType.id);
    q[2].textContent = stars(curType.star) + '  ' + t('typeCount').replace('{n}', typeCount());
    q[3].textContent = t('tl_' + curType.id);
    if (typeIsNew) fireworks(4);
  }
  if (VS && isQuickRun() && !res.failed) {
    const win = res.score > VS;
    const d = el('div', 'rwd', '<span></span><b></b>');
    box.insertBefore(d, box.firstChild);
    d.firstChild.textContent = win ? t('vsWin') : t('vsLose').replace('{d}', VS - res.score);
    d.lastChild.textContent = win ? '🔥' : '';
    d.style.background = win ? 'linear-gradient(90deg,#ffd24a55,#ff5fa855)' : '';
    if (win) fireworks(8);
  }
});

function copyText(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(txt).catch(() => legacyCopy(txt));
  }
  return legacyCopy(txt);
}
function legacyCopy(txt) {
  return new Promise((resolve) => {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {}
    ta.remove();
    resolve();
  });
}

const GRADE_COL = { S: ['#fff3b0', '#ffb020'], A: ['#ffd0ea', '#ff5fa8'], B: ['#d0eaff', '#4ac8ff'], C: ['#d8ffd0', '#5fd06a'], D: ['#eeeeee', '#9a9aa8'] };
function makeCard(res) {
  const W = 1080;
  const H = 1920;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  let drew = false;
  try {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    const sc = Math.max(W / src.width, H / src.height);
    const dw = src.width * sc;
    const dh = src.height * sc;
    c.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    drew = true;
  } catch (e) {
    drew = false;
  }
  if (!drew) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#e85a2c');
    g.addColorStop(1, '#7a2a14');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  const ov = c.createLinearGradient(0, 0, 0, H);
  ov.addColorStop(0, 'rgba(8,4,24,.85)');
  ov.addColorStop(0.35, 'rgba(8,4,24,.25)');
  ov.addColorStop(0.62, 'rgba(8,4,24,.55)');
  ov.addColorStop(1, 'rgba(8,4,24,.92)');
  c.fillStyle = ov;
  c.fillRect(0, 0, W, H);
  const FF = 'system-ui,-apple-system,"Segoe UI","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffd86b';
  c.font = '700 40px ' + FF;
  if ('letterSpacing' in c) c.letterSpacing = '14px';
  c.fillText(t('cardEye'), W / 2, 150);
  if ('letterSpacing' in c) c.letterSpacing = '4px';
  c.fillStyle = '#ffffff';
  c.font = '900 92px ' + FF;
  c.fillText(t('title'), W / 2, 260);
  const col = GRADE_COL[res.grade] || GRADE_COL.D;
  const ty = curType || CONFIG.types[CONFIG.types.length - 1];
  if ('letterSpacing' in c) c.letterSpacing = '10px';
  const eg = c.createRadialGradient(W / 2 - 30, 380, 10, W / 2, 420, 120);
  eg.addColorStop(0, '#ffffff');
  eg.addColorStop(0.55, ty.col);
  eg.addColorStop(1, 'rgba(0,0,0,.45)');
  c.shadowColor = ty.col;
  c.shadowBlur = 60;
  c.fillStyle = eg;
  c.beginPath();
  c.arc(W / 2, 420, 110, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  c.font = '120px ' + FF + ',"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';
  c.fillStyle = '#fff';
  c.fillText(ty.ic, W / 2, 462);
  c.fillStyle = '#ffd86b';
  c.font = '700 44px ' + FF;
  c.fillText(t('typeLabel'), W / 2, 590);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  const nm = t('ty_' + ty.id);
  let fs = 150;
  c.font = '900 ' + fs + 'px ' + FF;
  while (c.measureText(nm).width > W - 120 && fs > 60) {
    fs -= 6;
    c.font = '900 ' + fs + 'px ' + FF;
  }
  const gg = c.createLinearGradient(0, 640, 0, 780);
  gg.addColorStop(0, '#fff3b0');
  gg.addColorStop(1, '#ff8ac0');
  c.shadowColor = '#ffd23a';
  c.shadowBlur = 50;
  c.fillStyle = gg;
  c.fillText(nm, W / 2, 740);
  c.shadowBlur = 0;
  c.fillStyle = '#ffd86b';
  c.font = '700 76px ' + FF;
  c.fillText(stars(ty.star), W / 2, 860);
  c.fillStyle = '#ffffff';
  c.font = '700 54px ' + FF;
  const ln = t('tl_' + ty.id);
  let row = '';
  let y = 1000;
  for (const ch of ln) {
    if (c.measureText(row + ch).width > W - 200) {
      c.fillText(row.trim(), W / 2, y);
      row = '';
      y += 80;
    }
    row += ch;
  }
  c.fillText(row.trim(), W / 2, y);
  const gg2 = c.createLinearGradient(0, 1200, 0, 1340);
  gg2.addColorStop(0, col[0]);
  gg2.addColorStop(1, col[1]);
  c.fillStyle = gg2;
  c.font = '900 150px ' + FF;
  c.fillText(res.grade, W / 2, 1330);
  c.fillStyle = '#e6e0ff';
  c.font = '700 48px ' + FF;
  c.fillText(String(res.score).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '  ·  ' + t('cardCombo') + ' ' + res.maxCombo + '  ·  ' + (res.acc * 100).toFixed(1) + '%', W / 2, 1430);
  c.fillStyle = '#ffffff';
  c.font = '900 64px ' + FF;
  c.fillText(t('cardAsk'), W / 2, 1600);
  c.fillStyle = '#ffd86b';
  c.font = '700 40px ' + FF;
  c.fillText(t('cardTag'), W / 2, 1690);
  c.fillStyle = '#ffffffcc';
  c.font = '700 36px ' + FF;
  c.fillText(BASE_URL.replace(/^https?:\/\//, '').replace(/^file:\/\/.*\//, ''), W / 2, 1790);
  return new Promise((resolve) => cv.toBlob(resolve, 'image/png'));
}

const cardScr = $('#scr-card');
const cardImg = $('#card-img');
const cardDl = $('#btn-card-dl');
const cardShareBtn = $('#btn-card-share');
let cardUrl = '';
let cardFile = null;
function showCard(blob) {
  if (cardUrl) URL.revokeObjectURL(cardUrl);
  cardUrl = URL.createObjectURL(blob);
  cardFile = blob;
  cardImg.src = cardUrl;
  cardDl.href = cardUrl;
  cardDl.textContent = t('cardSave');
  cardShareBtn.textContent = t('cardShare');
  $('#btn-card-close').textContent = t('closeBtn');
  $('#card-hint').textContent = t(IG ? 'cardHintIg' : 'cardHint');
  cardScr.classList.add('on');
}
$('#btn-card-close').addEventListener('click', () => cardScr.classList.remove('on'));
cardShareBtn.addEventListener('click', () => shareText(true));

async function shareText(withFile) {
  const res = G.result;
  const url = shareLink(res);
  const text = shareMsg(res);
  try {
    if (withFile && cardFile) {
      const f = new File([cardFile], 'animal-choir.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], text: text + ' ' + url });
        return;
      }
    }
    if (navigator.share) {
      await navigator.share({ title: t('title'), text, url });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  await copyText(text + ' ' + url);
  toast(t('linkCopied'));
}
btnShare.addEventListener('click', () => {
  SFX.ui();
  shareText(false);
});
btnCopy.addEventListener('click', async () => {
  SFX.ui();
  await copyText(shareMsg(G.result) + ' ' + shareLink(G.result));
  toast(t('linkCopied'));
});
btnCard.addEventListener('click', async () => {
  SFX.ui();
  if (!G.result) return;
  const blob = await makeCard(G.result);
  if (blob) showCard(blob);
});
btnFull.addEventListener('click', () => {
  SFX.ui();
  G.afterQuit = 'select';
  go('select');
});

on('end', () => {
  refreshShareUi();
  if (isQuickRun() && G.result && !G.result.failed) {
    hype(G.result.grade + ' RANK!', 'f');
    vibrate(50);
  }
});

applyLang();
refreshShareUi();
if (QS.get('quick') === '2') quickStart();

const colTypes = $('#col-types');
on('col-render', () => {
  colTypes.innerHTML = '';
  for (const o of CONFIG.types) {
    const done = !!SAVE.types[o.id];
    const d = el('div', 'card' + (done ? ' done' : ' lock'), '<div class="emb sm' + (done ? '' : ' off') + '"></div><b></b><span></span>', colTypes);
    d.firstChild.style.setProperty('--c', o.col);
    d.firstChild.textContent = done ? o.ic : '❔';
    d.children[1].textContent = done ? t('ty_' + o.id) : '???';
    d.lastChild.textContent = done ? stars(o.star) : t('typeCount').replace('{n}', typeCount());
  }
});

const chipsEl = el('div', 't-chips', null);
const tagEl = $('#scr-title .t-tag');
tagEl.parentNode.insertBefore(chipsEl, tagEl.nextSibling);
function renderChips() {
  chipsEl.innerHTML = '';
  for (const k of ['chip1', 'chip2', 'chip3']) el('span', 't-chip', null, chipsEl).textContent = t(k);
}
renderChips();
on('lang', renderChips);
rafId = requestAnimationFrame(frame);
