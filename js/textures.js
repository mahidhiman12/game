'use strict';
// Metro Drive · Procedural canvas textures: asphalt, pavement, grass, rims, facades, shop fronts.
// =====================================================================
// procedural textures
// =====================================================================
function canvasTex(w, h, draw, srgb, rep){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO;
  if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
function speckle(g, w, h, n, colors, rmin, rmax, rnd){ rnd = rnd || Math.random; for (let k = 0; k < n; k++){ g.fillStyle = colors[(rnd() * colors.length) | 0]; const r = rmin + rnd() * (rmax - rmin); g.fillRect(rnd() * w, rnd() * h, r, r); } }
const ROAD_REP = (SIZE + W) / 16;
const asphaltMap = canvasTex(512, 512, (g, w, h) => {
  const r = rng(21); g.fillStyle = '#46494e'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 30000, ['#3b3e42','#52565c','#303336','#5d6167','#43464a'], 1, 2.3, r);
  for (let k = 0; k < 16; k++){ g.fillStyle = r() < .5 ? 'rgba(28,30,33,.16)' : 'rgba(92,96,102,.12)'; g.beginPath(); g.ellipse(60 + r() * (w - 120), 60 + r() * (h - 120), 20 + r() * 50, 10 + r() * 34, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(22,23,25,.6)'; g.lineWidth = 1.2;
  for (let k = 0; k < 9; k++){ let x = 40 + r() * (w - 80), y = 40 + r() * (h - 80); g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 7; s++){ x += (r() - .5) * 26; y += (r() - .5) * 26; g.lineTo(x, y); } g.stroke(); }
}, true, [ROAD_REP, ROAD_REP]);
const roughDry = canvasTex(256, 256, (g, w, h) => { const r = rng(22); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 7000, ['#c6c6c6','#e8e8e8','#b8b8b8'], 1, 2, r); }, false, [ROAD_REP, ROAD_REP]);
const roughWet = canvasTex(256, 256, (g, w, h) => {
  const r = rng(23); g.fillStyle = '#5e5e5e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, ['#4e4e4e','#727272'], 1, 2, r);
  for (let k = 0; k < 8; k++){ const x = 30 + r() * (w - 60), y = 30 + r() * (h - 60), rad = 10 + r() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(10,10,10,1)'); gr.addColorStop(.65, 'rgba(10,10,10,.92)'); gr.addColorStop(1, 'rgba(10,10,10,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad, rad * .6, r() * 3, 0, 7); g.fill(); }
}, false, [ROAD_REP, ROAD_REP]);
const walkMap = canvasTex(512, 512, (g, w, h) => {
  const r = rng(24); g.fillStyle = '#b4b0a8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 11000, ['#a8a49c','#bfbbb3','#9e9a92'], 1, 2, r);
  for (let k = 0; k < 46; k++){ g.fillStyle = r() < .5 ? 'rgba(90,88,82,.1)' : 'rgba(255,255,255,.06)'; g.fillRect(((r() * 8) | 0) * 64, ((r() * 8) | 0) * 64, 64, 64); }
  g.strokeStyle = 'rgba(78,76,72,.55)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 8; k++){ g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); } g.stroke();
}, true, [6.25, 6.25]);
const grassMap = canvasTex(256, 256, (g, w, h) => { const r = rng(25); g.fillStyle = '#5c8743'; g.fillRect(0, 0, w, h); speckle(g, w, h, 16000, ['#527c3b','#689550','#4a6f34','#76a058','#5f7c3c'], 1, 2.5, r); }, true, [300, 300]);
const parkGrass = grassMap.clone(); parkGrass.repeat.set(9, 9); parkGrass.needsUpdate = true;
const lotMap = asphaltMap.clone(); lotMap.repeat.set(3.2, 3.2); lotMap.needsUpdate = true;
const glowTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.22, 'rgba(255,255,255,.55)'); gr.addColorStop(.55, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
const rimMap = canvasTex(128, 128, g => {
  g.fillStyle = '#161616'; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 50); gr.addColorStop(0, '#e2e6ea'); gr.addColorStop(1, '#8b9197');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
  g.fillStyle = '#1d2023';
  for (let k = 0; k < 5; k++){ g.save(); g.translate(64, 64); g.rotate(k * Math.PI * 2 / 5 + .3); g.beginPath(); g.moveTo(12, -7); g.lineTo(42, -15); g.lineTo(42, 15); g.lineTo(12, 7); g.closePath(); g.fill(); g.restore(); }
  g.fillStyle = '#70767c'; g.beginPath(); g.arc(64, 64, 10, 0, 7); g.fill();
}, true);

// facades: 0 concrete, 1 brick, 2 glass curtain wall. 8x8 windows per 24 m tile.
function facadeTextures(style){
  const S = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const cd = mk(), cr = mk(), ce = mk(), d = cd.getContext('2d'), r = cr.getContext('2d'), e = ce.getContext('2d');
  const rnd = rng(100 + style);
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  if (style === 0) { d.fillStyle = '#cdc6b9'; d.fillRect(0, 0, S, S); speckle(d, S, S, 14000, ['#c2bbae','#d7d1c5','#b9b2a5'], 1, 2, rnd); r.fillStyle = '#e6e6e6'; r.fillRect(0, 0, S, S); for (let y = 0; y < 8; y++){ d.fillStyle = 'rgba(0,0,0,.06)'; d.fillRect(0, y * 64 + 60, S, 4); } }
  else if (style === 1) {
    d.fillStyle = '#a3968a'; d.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 8){ const off = (y / 8) % 2 ? 8 : 0; for (let x = -16; x < S; x += 16){ const v = 112 + rnd() * 42 | 0; d.fillStyle = `rgb(${v + 26},${v * .56 | 0},${v * .42 | 0})`; d.fillRect(x + off + 1, y + 1, 14, 6); } }
    r.fillStyle = '#f2f2f2'; r.fillRect(0, 0, S, S);
  }
  if (style !== 2) {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++){
      const wx = x * 64 + 12, wy = y * 64 + 12, ww = 40, wh = 38;
      if (style === 1) { d.fillStyle = '#e4ded2'; d.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); }
      const g = d.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, '#62788d'); g.addColorStop(.5, '#2a3846'); g.addColorStop(1, '#19222b');
      d.fillStyle = g; d.fillRect(wx, wy, ww, wh);
      if (rnd() < .3) { d.fillStyle = 'rgba(214,204,186,.4)'; d.fillRect(wx, wy, ww, wh * (.25 + rnd() * .45)); }
      d.fillStyle = 'rgba(20,24,28,.55)'; d.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      d.fillStyle = style === 1 ? '#d6cfc1' : '#e2dccf'; d.fillRect(wx - 4, wy + wh + 2, ww + 8, 4);
      r.fillStyle = '#161616'; r.fillRect(wx, wy, ww, wh);
      if (rnd() < .45) { const c = ['#ffd99e','#ffe7c2','#f0ba70','#d4e5ff'][rnd() * 4 | 0]; const g2 = e.createLinearGradient(0, wy, 0, wy + wh); g2.addColorStop(0, c); g2.addColorStop(1, '#4a3216'); e.fillStyle = g2; e.fillRect(wx, wy, ww, wh); }
    }
  } else {
    r.fillStyle = '#141414'; r.fillRect(0, 0, S, S);
    for (let y = 0; y < 8; y++){
      const g = d.createLinearGradient(0, y * 64, 0, y * 64 + 64); g.addColorStop(0, '#7590a3'); g.addColorStop(.55, '#2c3f4e'); g.addColorStop(1, '#1b2832');
      d.fillStyle = g; d.fillRect(0, y * 64, S, 64);
      d.fillStyle = '#1a242c'; d.fillRect(0, y * 64 + 50, S, 14); r.fillStyle = '#8a8a8a'; r.fillRect(0, y * 64 + 50, S, 14);
      for (let x = 0; x < 16; x++) if (rnd() < .38) { e.globalAlpha = .5 + rnd() * .5; e.fillStyle = ['#ffe1ad','#fff0d4','#cfe0ff'][rnd() * 3 | 0]; e.fillRect(x * 32 + 2, y * 64 + 2, 28, 46); e.globalAlpha = 1; }
    }
    d.fillStyle = '#98a4ae'; r.fillStyle = '#7a7a7a'; for (let x = 0; x <= 16; x++){ d.fillRect(x * 32 - 1, 0, 3, S); r.fillRect(x * 32 - 1, 0, 3, S); }
  }
  const t = (c, srgb) => { const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = MAX_ANISO; if (srgb) tx.encoding = THREE.sRGBEncoding; return tx; };
  return { map:t(cd, true), rough:t(cr, false), emis:t(ce, true) };
}
function storeTextures(){
  const w = 512, h = 256, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cd = mk(), cr = mk(), ce = mk(), d = cd.getContext('2d'), r = cr.getContext('2d'), e = ce.getContext('2d');
  const rnd = rng(31), awn = ['#7a2a2a','#1f4e69','#2c5a33','#6e4a1c','#4a4a4e','#5a2a5e'];
  d.fillStyle = '#2e2f33'; d.fillRect(0, 0, w, h); r.fillStyle = '#9a9a9a'; r.fillRect(0, 0, w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
  for (let u = 0; u < 4; u++){
    const x = u * 128, a = awn[rnd() * awn.length | 0];
    for (let s = 0; s < 8; s++){ d.fillStyle = s % 2 ? a : '#d9d4c8'; d.fillRect(x + s * 16, 0, 16, 46); }
    d.fillStyle = 'rgba(0,0,0,.35)'; d.fillRect(x, 40, 128, 6);
    d.fillStyle = '#18191c'; d.fillRect(x, 48, 128, 26);
    e.fillStyle = ['#ffd27a','#9fe1ff','#ff9a8a','#c6ffb0'][rnd() * 4 | 0]; e.fillRect(x + 24 + rnd() * 20, 54, 50, 14);
    d.fillStyle = '#bfb8a8'; d.fillRect(x + 24, 54, 50, 14);
    const g = d.createLinearGradient(x, 80, x + 128, 236); g.addColorStop(0, '#6f8597'); g.addColorStop(.5, '#26313b'); g.addColorStop(1, '#151b21');
    d.fillStyle = g; d.fillRect(x + 8, 80, 112, 156);
    d.fillStyle = '#2e2f33'; d.fillRect(x + 62, 80, 4, 156);
    r.fillStyle = '#121212'; r.fillRect(x + 8, 80, 112, 156);
    if (rnd() < .8) { const gg = e.createLinearGradient(0, 80, 0, 236); gg.addColorStop(0, '#ffe2a8'); gg.addColorStop(1, '#a8682a'); e.fillStyle = gg; e.fillRect(x + 8, 80, 112, 156); }
    d.fillStyle = '#25262a'; d.fillRect(x, 236, 128, 20);
  }
  const t = (c, srgb) => { const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = MAX_ANISO; if (srgb) tx.encoding = THREE.sRGBEncoding; return tx; };
  return { map:t(cd, true), rough:t(cr, false), emis:t(ce, true) };
}

