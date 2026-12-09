'use strict';
// Metro Drive · Realism pass for the textures: everything here is drawn procedurally on canvases (no photos).
// Weathered asphalt, broken footpaths, monsoon-stained plaster, unplastered brick houses, cluttered shop fronts,
// faded road paint and leafy trees, each with a normal map so the surfaces catch the light.
const REAL = (() => {
  const HQ = HIGH ? 2 : 1;                       // texture resolution multiplier
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO; if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep[0], rep[1]); return t; };
  // draw something that wraps around the edges so the texture tiles without seams
  const wrap = (w, h, x, y, r, fn) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]){ const X = x + dx, Y = y + dy; if (X + r < 0 || Y + r < 0 || X - r > w || Y - r > h) continue; fn(X, Y); } };
  const blob = (g, x, y, r, color, a0, a1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color.replace('A', a0)); gr.addColorStop(1, color.replace('A', a1 ?? 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const dots = (g, w, h, n, cols, r0, r1, R) => { for (let k = 0; k < n; k++){ g.fillStyle = cols[R() * cols.length | 0]; const r = r0 + R() * (r1 - r0); g.fillRect(R() * w, R() * h, r, r); } };
  function crack(gs, R, x, y, len, w0, cols){
    let a = R() * 6.28;
    const step = (x0, y0, n, wd) => { let px = x0, py = y0; for (let s = 0; s < n; s++){ a += (R() - .5) * 1.1; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len;
      gs.forEach((g, i) => { g.strokeStyle = cols[i]; g.lineWidth = wd; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); });
      if (R() < .18 && n > 3) step(nx, ny, n >> 1, wd * .7); px = nx; py = ny; } };
    step(x, y, 4 + R() * 6 | 0, w0);
  }
  // normal map from a grey height canvas (bright = raised)
  function normalTex(hc, strength, rep){
    const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = mk(w, h), og = out.getContext('2d'), img = og.createImageData(w, h), d = img.data;
    const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
    }
    og.putImageData(img, 0, 0); return tex(out, false, rep);
  }
  const replace = (t, c) => { t.image = c; t.needsUpdate = true; };

  // ---------------- asphalt ----------------
  function asphalt(india){
    const S = 512 * HQ, R = rng(india ? 501 : 502), c = mk(S, S), g = c.getContext('2d'), hc = mk(S, S), hg = hc.getContext('2d'), rc = mk(S / 2, S / 2), rg = rc.getContext('2d');
    g.fillStyle = india ? '#58595b' : '#46484c'; g.fillRect(0, 0, S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); rg.fillStyle = 'rgb(255,224,0)'; rg.fillRect(0, 0, S / 2, S / 2);
    // big soft mottling
    for (let k = 0; k < 90; k++){ const x = R() * S, y = R() * S, r = 40 + R() * 160 * HQ; wrap(S, S, x, y, r, (X, Y) => blob(g, X, Y, r, R() < .5 ? 'rgba(30,30,32,A)' : 'rgba(120,118,112,A)', (.05 + R() * .07).toFixed(3))); }
    // aggregate: fine grain plus a few light stones
    dots(g, S, S, 70000 * HQ * HQ, ['#4b4c4e','#626366','#3f4042','#6d6e70','#555452'], 1, 2, R);
    dots(g, S, S, 2500 * HQ, ['#8b8a86','#9a968e','#7f7c76'], 1, 2.5, R);
    dots(hg, S, S, 50000 * HQ * HQ, ['#707070','#909090','#a0a0a0','#606060'], 1, 2, R);
    if (india){
      // tar repair patches: darker, smoother, slightly raised, with crisp irregular edges
      for (let k = 0; k < 4; k++){
        const x = R() * S, y = R() * S, rw = (22 + R() * 45) * HQ, rh = (16 + R() * 34) * HQ, pts = [];
        for (let q = 0; q < 9; q++){ const a = q / 9 * 6.28, rr = .75 + R() * .35; pts.push([Math.cos(a) * rw * rr, Math.sin(a) * rh * rr]); }
        wrap(S, S, x, y, Math.max(rw, rh) * 1.2, (X, Y) => {
          for (const [gg, fill] of [[g, 'rgba(40,41,43,.38)'], [hg, '#888888'], [rg, '#b0b0b0']]){ const sc = gg === rg ? .5 : 1; gg.fillStyle = fill; gg.beginPath(); pts.forEach(([px, py], i) => (i ? gg.lineTo : gg.moveTo).call(gg, (X + px) * sc, (Y + py) * sc)); gg.closePath(); gg.fill(); }
          g.strokeStyle = 'rgba(25,25,27,.35)'; g.lineWidth = 1.2; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo : g.moveTo).call(g, X + px, Y + py)); g.closePath(); g.stroke();
        });
      }
      // dust drifts and paan / oil stains
      for (let k = 0; k < 26; k++){ const x = R() * S, y = R() * S, r = (30 + R() * 110) * HQ; wrap(S, S, x, y, r, (X, Y) => blob(g, X, Y, r, 'rgba(160,136,100,A)', (.07 + R() * .1).toFixed(3))); }
      for (let k = 0; k < 14; k++){ const x = R() * S, y = R() * S, r = (6 + R() * 22) * HQ; wrap(S, S, x, y, r, (X, Y) => { blob(g, X, Y, r, 'rgba(18,16,14,A)', .5, .0); blob(rg, X / 2, Y / 2, r / 2, 'rgba(60,60,60,A)', .9, 0); }); }
    }
    // cracks (dark lines, dug into the height map)
    for (let k = 0; k < (india ? 12 : 6); k++) crack([g, hg], R, R() * S, R() * S, (4 + R() * 6) * HQ, (.6 + R() * .7) * HQ, ['rgba(26,26,28,.45)', '#505050']);
    const rep = [ROAD_REP, ROAD_REP];
    return { map:tex(c, true, rep), normal:normalTex(hc, 2.2, rep), rough:rc };
  }
  // ---------------- footpath tiles ----------------
  function footpath(ph){
    const S = 512 * HQ, R = rng(511), c = mk(S, S), g = c.getContext('2d'), hc = mk(S, S), hg = hc.getContext('2d'), T = S / 8, rc = mk(64, 64), rcg = rc.getContext('2d');
    g.fillStyle = ph ? '#a29a8e' : '#9b9387'; g.fillRect(0, 0, S, S); hg.fillStyle = '#909090'; hg.fillRect(0, 0, S, S); rcg.fillStyle = 'rgb(255,235,0)'; rcg.fillRect(0, 0, 64, 64);
    if (ph) for (let k = 0; k < 7; k++){ const X = R() * S, Y = R() * S, w = (30 + R() * 50) * HQ, hh = (24 + R() * 40) * HQ; g.fillStyle = '#6f5f48'; g.fillRect(X, Y, w, hh); dots(g, S, S, 0, [], 1, 1, R); hg.fillStyle = '#505050'; hg.fillRect(X, Y, w, hh); rcg.fillStyle = 'rgb(0,245,0)'; rcg.fillRect(X / S * 64, Y / S * 64, w / S * 64 + 1, hh / S * 64 + 1); }
    if (!ph) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++){
      const v = R(), X = x * T, Y = y * T;
      if (v < .07){ g.fillStyle = '#6f5f48'; g.fillRect(X + 2, Y + 2, T - 4, T - 4); dots(g, T, T, 400 * HQ, ['#5d4f3b', '#86745a'], 1, 3, R); hg.fillStyle = '#505050'; hg.fillRect(X + 2, Y + 2, T - 4, T - 4); continue; } // missing tile, dirt showing
      const sh = 140 + R() * 30 | 0; g.fillStyle = `rgb(${sh},${sh - 6},${sh - 16})`; g.fillRect(X + 2, Y + 2, T - 4, T - 4);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(X + 2, Y + 2, T - 4, 3);
      if (v < .22){ crack([g, hg], R, X + R() * T, Y + R() * T, T / 6, 1.4 * HQ, ['rgba(50,44,36,.7)', '#404040']); }
      hg.fillStyle = `rgb(${190 + R() * 30 | 0},0,0)`; hg.fillRect(X + 3, Y + 3, T - 6, T - 6);
    }
    // re-colour the height map's raised tiles grey (it was drawn in red for speed)
    { const id = hg.getImageData(0, 0, S, S), d = id.data; for (let i = 0; i < d.length; i += 4){ const v = Math.max(d[i], d[i + 1]); d[i] = d[i + 1] = d[i + 2] = v; } hg.putImageData(id, 0, 0); }
    dots(g, S, S, ph ? 6000 * HQ * HQ : 26000 * HQ * HQ, ['rgba(80,72,60,.35)', 'rgba(190,182,168,.3)'], 1, 2, R);
    for (let k = 0; k < 40; k++){ const x = R() * S, y = R() * S, r = (8 + R() * 30) * HQ; wrap(S, S, x, y, r, (X, Y) => blob(g, X, Y, r, 'rgba(70,56,40,A)', (.12 + R() * .15).toFixed(3))); }
    // paan stains: dark red splats
    for (let k = 0; k < 7; k++){ const x = R() * S, y = R() * S; for (let q = 0; q < 5; q++) blob(g, x + (R() - .5) * 12 * HQ, y + (R() - .5) * 12 * HQ, (2 + R() * 6) * HQ, 'rgba(92,30,24,A)', .42, .0); }
    return { map:tex(c, true, [6.25, 6.25]), normal:normalTex(hc, 3, [6.25, 6.25]), rough:tex(rc, false, [6.25, 6.25]) };
  }

  // ---------------- facades (6 m x 6.2 m tile: two floors, two windows each) ----------------
  const GRILL = ['#2f5d4a', '#2b4a6b', '#3a3a3a', '#5a2f2a', '#d8d2c2', '#5e6b2f'];
  function windowAt(d, h, r, e, R, x, y, w, ht, style){
    r.fillStyle = 'rgb(0,40,0)'; r.fillRect(x - 6, y - 6, w + 12, ht + 12);
    // recess and glass
    d.fillStyle = 'rgba(0,0,0,.35)'; d.fillRect(x - 6, y - 6, w + 12, ht + 12);
    const gl = d.createLinearGradient(x, y, x + w * .6, y + ht); gl.addColorStop(0, '#6e7f8a'); gl.addColorStop(.45, '#2c3a44'); gl.addColorStop(1, '#151b20'); d.fillStyle = gl; d.fillRect(x, y, w, ht);
    h.fillStyle = '#3a3a3a'; h.fillRect(x, y, w, ht); r.fillStyle = 'rgb(0,26,0)'; r.fillRect(x, y, w, ht);
    // curtains
    if (R() < .7){ const cc = ['#b0413e','#d9a43b','#3f6fa8','#6a9a52','#e2d6c0','#8a4f8f','#c9773a'][R() * 7 | 0], cw = w * (.3 + R() * .5); d.fillStyle = cc; d.globalAlpha = .82; d.fillRect(R() < .5 ? x : x + w - cw, y, cw, ht); d.globalAlpha = .25; d.fillStyle = '#000'; for (let k = 0; k < 6; k++) d.fillRect(x + R() * w, y, 2, ht); d.globalAlpha = 1; r.fillStyle = 'rgb(0,200,0)'; r.fillRect(x, y, w, ht); }
    // night light behind the curtain
    if (R() < .5){ const lc = R() < .6 ? '#f3f7ff' : '#ffd28e'; e.fillStyle = lc; e.fillRect(x, y, w, ht); }
    const fc = GRILL[R() * GRILL.length | 0];
    if (style === 0){ // painted steel grill
      d.strokeStyle = fc; h.strokeStyle = '#e0e0e0'; const lw = 4 * HQ; d.lineWidth = h.lineWidth = lw;
      for (const gg of [d, h]){ gg.beginPath(); for (let gx = x + w / 7; gx < x + w - 2; gx += w / 7){ gg.moveTo(gx, y); gg.lineTo(gx, y + ht); } for (const fy of [.33, .66]){ gg.moveTo(x, y + ht * fy); gg.lineTo(x + w, y + ht * fy); } gg.stroke(); }
      d.lineWidth = 2 * HQ; d.beginPath(); for (let k = 0; k < 4; k++){ const cx = x + w * (k + .5) / 4, cy = y + ht * .5; d.moveTo(cx + 10 * HQ, cy); d.arc(cx, cy, 10 * HQ, 0, 6.28); } d.stroke();
    } else if (style === 1){ // wooden shutters, often half open
      const wood = ['#6b4a2b','#3f5e3a','#4a5f7a','#7a3b2b'][R() * 4 | 0], open = R();
      for (const side of [0, 1]){ if (open < .4 && side) continue; const sx = side ? x + w / 2 : x; d.fillStyle = wood; d.fillRect(sx + 3, y + 3, w / 2 - 6, ht - 6); h.fillStyle = '#b0b0b0'; h.fillRect(sx + 3, y + 3, w / 2 - 6, ht - 6); d.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 1; k < 6; k++) d.fillRect(sx + 8, y + ht * k / 6, w / 2 - 16, 3 * HQ); r.fillStyle = 'rgb(0,208,0)'; r.fillRect(sx, y, w / 2, ht); }
    } else { // aluminium sliding window with a mosquito net
      d.strokeStyle = '#b9bcbd'; d.lineWidth = 6 * HQ; d.strokeRect(x + 3, y + 3, w - 6, ht - 6); d.beginPath(); d.moveTo(x + w / 2, y); d.lineTo(x + w / 2, y + ht); d.stroke();
      h.strokeStyle = '#c8c8c8'; h.lineWidth = 6 * HQ; h.strokeRect(x + 3, y + 3, w - 6, ht - 6);
      d.fillStyle = 'rgba(40,45,50,.35)'; d.fillRect(x + w / 2, y, w / 2, ht);
    }
  }
  function streaks(d, R, x, y, w, len, n){ for (let k = 0; k < n; k++){ const sx = x + R() * w, sw = (2 + R() * 9) * HQ, sl = len * (.4 + R() * .6), gr = d.createLinearGradient(0, y, 0, y + sl); gr.addColorStop(0, 'rgba(35,32,28,.2)'); gr.addColorStop(1, 'rgba(35,32,28,0)'); d.fillStyle = gr; d.fillRect(sx, y, sw, sl); } }
  function facade(brick, ph){
    const S = 512 * HQ, R = rng(brick ? 521 : 520), FH = S / 2;
    const cd = mk(S, S), cr = mk(S, S), ce = mk(S, S), ch = mk(S, S), d = cd.getContext('2d'), r = cr.getContext('2d'), e = ce.getContext('2d'), h = ch.getContext('2d');
    r.fillStyle = 'rgb(255,240,0)'; r.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
    if (!brick){
      d.fillStyle = '#eee8dc'; d.fillRect(0, 0, S, S);
      for (let k = 0; k < 70; k++){ const x = R() * S, y = R() * S, rr = (20 + R() * 90) * HQ; wrap(S, S, x, y, rr, (X, Y) => blob(d, X, Y, rr, R() < .5 ? 'rgba(120,108,90,A)' : 'rgba(255,252,245,A)', (.04 + R() * .07).toFixed(3))); }
      dots(d, S, S, (ph ? 8000 : 40000) * HQ * HQ, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.07)', 'rgba(90,80,64,.06)'], 1, 2, R);
      dots(h, S, S, 30000 * HQ * HQ, ['#787878', '#8a8a8a', '#747474', '#8f8f8f'], 1, 2.5, R);
      // patches of fresher paint and peeling plaster showing cement and brick
      for (let k = 0; k < 6; k++){ d.fillStyle = `rgba(255,250,240,${.12 + R() * .1})`; d.fillRect(R() * S, R() * S, (40 + R() * 120) * HQ, (30 + R() * 90) * HQ); }
      for (let k = 0; k < 7; k++){
        const x = R() * S, y = R() * S, pw = (14 + R() * 46) * HQ, ph = (10 + R() * 30) * HQ, inner = R() < .45;
        d.fillStyle = '#b7b1a6'; d.beginPath(); d.ellipse(x, y, pw, ph, R() * 3, 0, 7); d.fill(); h.fillStyle = '#5e5e5e'; h.beginPath(); h.ellipse(x, y, pw, ph, 0, 0, 7); h.fill();
        if (inner){ d.save(); d.beginPath(); d.ellipse(x, y, pw * .6, ph * .55, 0, 0, 7); d.clip(); for (let by = y - ph; by < y + ph; by += 7 * HQ) for (let bx = x - pw - ((by / (7 * HQ)) % 2) * 8 * HQ; bx < x + pw; bx += 16 * HQ){ d.fillStyle = `rgb(${150 + R() * 40 | 0},${70 + R() * 20 | 0},${50 + R() * 15 | 0})`; d.fillRect(bx, by, 14 * HQ, 5.5 * HQ); } d.restore(); }
      }
    } else {
      // exposed brick with a grey concrete frame: columns at the tile edges, a beam at each floor
      d.fillStyle = ph ? '#c49a7c' : '#8f8678'; d.fillRect(0, 0, S, S); h.fillStyle = ph ? '#808080' : '#4a4a4a'; h.fillRect(0, 0, S, S);
      const bh = 9 * HQ, bw = 22 * HQ;
      if (!ph) for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw){
        const v = R(); d.fillStyle = `rgb(${142 + v * 50 | 0},${62 + v * 26 | 0},${44 + v * 18 | 0})`; d.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
        h.fillStyle = `rgb(${150 + R() * 40 | 0},0,0)`; h.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
      }
      const id = h.getImageData(0, 0, S, S), dd = id.data; for (let i = 0; i < dd.length; i += 4){ const v = Math.max(dd[i], dd[i + 1]); dd[i] = dd[i + 1] = dd[i + 2] = v; } h.putImageData(id, 0, 0);
      for (let fl = 0; fl < 2; fl++){ const by = fl * FH + FH - 30 * HQ; d.fillStyle = '#b5b1a7'; d.fillRect(0, by, S, 30 * HQ); h.fillStyle = '#b0b0b0'; h.fillRect(0, by, S, 30 * HQ); r.fillStyle = 'rgb(255,225,255)'; r.fillRect(0, by, S, 30 * HQ); }
      for (const cx of [0, S - 26 * HQ]){ d.fillStyle = '#b1aca2'; d.fillRect(cx, 0, 26 * HQ, S); h.fillStyle = '#b4b4b4'; h.fillRect(cx, 0, 26 * HQ, S); r.fillStyle = 'rgb(255,225,255)'; r.fillRect(cx, 0, 26 * HQ, S); }
      dots(d, S, S, 30000 * HQ * HQ, ['rgba(0,0,0,.08)', 'rgba(255,240,220,.05)'], 1, 2, R);
      for (let k = 0; k < 30; k++){ const x = R() * S, y = R() * S, rr = (20 + R() * 70) * HQ; blob(d, x, y, rr, 'rgba(40,34,28,A)', (.05 + R() * .1).toFixed(3)); }
    }
    for (let fl = 0; fl < 2; fl++){
      const y0 = fl * FH;
      // floor slab edge
      d.fillStyle = 'rgba(0,0,0,.18)'; d.fillRect(0, y0 + FH - 8 * HQ, S, 8 * HQ); h.fillStyle = '#a8a8a8'; h.fillRect(0, y0 + FH - 12 * HQ, S, 10 * HQ);
      for (let k = 0; k < 2; k++){
        const w = 112 * HQ, ht = 104 * HQ, x = k * S / 2 + (S / 2 - w) / 2 + (R() - .5) * 14 * HQ, y = y0 + 62 * HQ, style = R() < .5 ? 0 : R() < .5 ? 1 : 2;
        if (!brick || R() < .8) windowAt(d, h, r, e, R, x, y, w, ht, style);
        else { d.fillStyle = '#2a5a9a'; d.fillRect(x, y, w, ht); d.fillStyle = 'rgba(0,0,0,.3)'; for (let q = 0; q < 5; q++) d.fillRect(x + R() * w, y, 3, ht); } // blue tarp over an unfinished window
        // chajja (sunshade) above, sill below, both raised, with the shadow and drip stains they cause
        const cx0 = x - 22 * HQ, cw = w + 44 * HQ;
        d.fillStyle = brick ? '#a9a59b' : '#e6e0d3'; d.fillRect(cx0, y - 26 * HQ, cw, 12 * HQ); h.fillStyle = '#e8e8e8'; h.fillRect(cx0, y - 26 * HQ, cw, 12 * HQ);
        const sh = d.createLinearGradient(0, y - 14 * HQ, 0, y + 18 * HQ); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = sh; d.fillRect(cx0, y - 14 * HQ, cw, 32 * HQ);
        d.fillStyle = brick ? '#a9a59b' : '#ddd6c8'; d.fillRect(x - 8 * HQ, y + ht + 4 * HQ, w + 16 * HQ, 8 * HQ); h.fillStyle = '#d0d0d0'; h.fillRect(x - 8 * HQ, y + ht + 4 * HQ, w + 16 * HQ, 8 * HQ);
        streaks(d, R, cx0, y - 14 * HQ, cw, 50 * HQ, 5); streaks(d, R, x - 8 * HQ, y + ht + 12 * HQ, w + 16 * HQ, 95 * HQ, 7);
        r.fillStyle = 'rgb(255,154,255)'; r.fillRect(cx0, y - 26 * HQ, cw, 12 * HQ); r.fillRect(x - 8 * HQ, y + ht + 4 * HQ, w + 16 * HQ, 8 * HQ);
      }
    }
    // dirt that collects toward the top, a few hairline cracks
    const top = d.createLinearGradient(0, 0, 0, 60 * HQ); top.addColorStop(0, 'rgba(40,36,30,.18)'); top.addColorStop(1, 'rgba(40,36,30,0)'); d.fillStyle = top; d.fillRect(0, 0, S, 60 * HQ);
    if (!brick) for (let k = 0; k < 5; k++) crack([d, h], R, R() * S, R() * S, 9 * HQ, 1.2 * HQ, ['rgba(60,52,42,.55)', '#606060']);
    return { map:tex(cd, true), rough:tex(cr, false), emis:tex(ce, true), normal:normalTex(ch, 2.6) };
  }
  // ---------------- shop fronts (two 4 m shops per tile, 3.6 m tall) ----------------
  function shops(ph){
    const w = 512 * HQ, hh = 256 * HQ, R = rng(531), cd = mk(w, hh), cr = mk(w, hh), ce = mk(w, hh), ch = mk(w, hh), d = cd.getContext('2d'), r = cr.getContext('2d'), e = ce.getContext('2d'), h = ch.getContext('2d');
    d.fillStyle = '#cfc6b6'; d.fillRect(0, 0, w, hh); r.fillStyle = 'rgb(255,224,0)'; r.fillRect(0, 0, w, hh); e.fillStyle = '#000'; e.fillRect(0, 0, w, hh); h.fillStyle = '#808080'; h.fillRect(0, 0, w, hh);
    dots(d, w, hh, 20000 * HQ * HQ, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.05)'], 1, 2, R);
    const P2 = HQ;
    for (let u = 0; u < 2; u++){
      const x = u * w / 2 + 12 * P2, y = 40 * P2, sw = w / 2 - 24 * P2, sh = hh - y - 18 * P2;
      // shutter box and guide rails
      d.fillStyle = '#4b4e52'; d.fillRect(x - 4 * P2, y - 14 * P2, sw + 8 * P2, 14 * P2); h.fillStyle = '#b8b8b8'; h.fillRect(x - 4 * P2, y - 14 * P2, sw + 8 * P2, 14 * P2);
      const open = R() < .72, part = open && R() < .3 ? .25 + R() * .25 : 0;
      if (open){
        // deep, dim interior with shelves of goods
        const gi = d.createLinearGradient(0, y, 0, y + sh); gi.addColorStop(0, '#3a2d22'); gi.addColorStop(1, '#17110c'); d.fillStyle = gi; d.fillRect(x, y, sw, sh);
        h.fillStyle = '#303030'; h.fillRect(x, y, sw, sh); r.fillStyle = 'rgb(0,112,0)'; r.fillRect(x, y, sw, sh);
        for (let row = 0; row < 4; row++){
          const ry = y + 18 * P2 + row * 36 * P2; d.fillStyle = '#5a4632'; d.fillRect(x + 4, ry + 28 * P2, sw - 8, 3 * P2);
          for (let gx = x + 6; gx < x + sw - 10;){ const bw = (6 + R() * 16) * P2, bh = (12 + R() * 15) * P2, tone = R(); d.fillStyle = tone < .7 ? ['#7a6a52','#8f7d62','#5f5040','#a08c6e','#6a6258'][R() * 5 | 0] : ['#8b3b33','#2f4f7f','#a8903a','#4f6f3f','#c8c0b0'][R() * 5 | 0]; d.globalAlpha = .8; d.fillRect(gx, ry + 28 * P2 - bh, bw, bh); gx += bw + R() * 3 * P2; }
          d.globalAlpha = 1;
        }
        { const sh2 = d.createLinearGradient(0, y, 0, y + sh); sh2.addColorStop(0, 'rgba(10,6,3,.75)'); sh2.addColorStop(.5, 'rgba(10,6,3,.45)'); sh2.addColorStop(1, 'rgba(10,6,3,.6)'); d.fillStyle = sh2; d.fillRect(x, y, sw, sh); }
        // strips of chips and shampoo sachets hanging at the front
        for (let s = 0; s < 2 + R() * 4; s++){ const sx = x + R() * sw, n = 4 + R() * 6 | 0; for (let q = 0; q < n; q++){ d.fillStyle = ['#e8352b','#f2c21b','#1e88e5','#43a047','#fb8c00','#8e24aa','#00acc1'][R() * 7 | 0]; d.fillRect(sx, y + 2 * P2 + q * 9 * P2, 7 * P2, 8 * P2); } }
        // counter with glass jars
        d.fillStyle = '#5e4a36'; d.fillRect(x + 8 * P2, y + sh - 44 * P2, sw - 16 * P2, 44 * P2); d.fillStyle = 'rgba(200,220,230,.28)'; d.fillRect(x + 8 * P2, y + sh - 44 * P2, sw - 16 * P2, 18 * P2);
        for (let q = 0; q < 6; q++){ d.fillStyle = ['#e0b04a','#c85a3a','#e8e0c8','#7a9a4a'][R() * 4 | 0]; d.fillRect(x + 16 * P2 + q * (sw - 40 * P2) / 6, y + sh - 60 * P2, 18 * P2, 16 * P2); }
        h.fillStyle = '#a0a0a0'; h.fillRect(x + 8 * P2, y + sh - 44 * P2, sw - 16 * P2, 44 * P2);
        // a tube light inside
        d.fillStyle = '#e8eef0'; d.fillRect(x + sw * .2, y + 6 * P2, sw * .6, 3 * P2);
        const ge = e.createLinearGradient(0, y, 0, y + sh); ge.addColorStop(0, '#e8f0ff'); ge.addColorStop(.6, '#7a6a52'); ge.addColorStop(1, '#2a2218'); e.fillStyle = ge; e.fillRect(x, y, sw, sh); e.fillStyle = '#ffffff'; e.fillRect(x + sw * .2, y + 5 * P2, sw * .6, 5 * P2);
        if (part){ // shutter half down
          shutter(d, h, r, R, x, y, sw, sh * part, ph); e.fillStyle = '#000'; e.fillRect(x, y, sw, sh * part);
        }
      } else shutter(d, h, r, R, x, y, sw, sh, ph);
      // pillar between shops, dirty at the bottom
      d.fillStyle = '#bdb3a2'; d.fillRect(u * w / 2, y - 14 * P2, 12 * P2, hh); d.fillRect(u * w / 2 + w / 2 - 12 * P2, y - 14 * P2, 12 * P2, hh);
    }
    const dirt = d.createLinearGradient(0, hh - 50 * P2, 0, hh); dirt.addColorStop(0, 'rgba(60,48,34,0)'); dirt.addColorStop(1, 'rgba(60,48,34,.55)'); d.fillStyle = dirt; d.fillRect(0, hh - 50 * P2, w, 50 * P2);
    d.fillStyle = '#6e665a'; d.fillRect(0, hh - 18 * P2, w, 18 * P2);
    return { map:tex(cd, true), rough:tex(cr, false), emis:tex(ce, true), normal:normalTex(ch, 2.4) };
  }
  function shutter(d, h, r, R, x, y, sw, sh, ph){
    const base = ['#9da1a6', '#8f9398', '#aaa090', '#7f8f9d'][R() * 4 | 0];
    if (ph){ d.fillStyle = base; d.fillRect(x, y, sw, sh); h.fillStyle = '#808080'; h.fillRect(x, y, sw, sh); }
    else for (let k = 0; k < sh; k += 5 * HQ){ d.fillStyle = (k / (5 * HQ)) % 2 < 1 ? base : 'rgba(0,0,0,.25)'; d.fillRect(x, y + k, sw, 5 * HQ); h.fillStyle = (k / (5 * HQ)) % 2 < 1 ? '#b0b0b0' : '#606060'; h.fillRect(x, y + k, sw, 5 * HQ); }
    d.fillStyle = base; d.globalAlpha = .55; d.fillRect(x, y, sw, sh); d.globalAlpha = 1;
    for (let k = 0; k < 10; k++){ const sx = x + R() * sw, gr = d.createLinearGradient(0, y, 0, y + sh); gr.addColorStop(0, 'rgba(120,64,30,0)'); gr.addColorStop(1, 'rgba(120,64,30,.45)'); d.fillStyle = gr; d.fillRect(sx, y + sh * R() * .5, (3 + R() * 10) * HQ, sh); }
    if (R() < .5){ d.fillStyle = 'rgba(200,40,40,.5)'; d.font = `800 ${22 * HQ}px sans-serif`; d.textAlign = 'center'; d.fillText(['NO PARKING', 'TO-LET', 'SALE', 'JAI HIND'][R() * 4 | 0], x + sw / 2, y + sh * .55); }
    d.fillStyle = '#c8a03a'; d.fillRect(x + sw / 2 - 6 * HQ, y + sh - 14 * HQ, 12 * HQ, 10 * HQ);
    r.fillStyle = 'rgb(255,122,255)'; r.fillRect(x, y, sw, sh);
  }
  // ---------------- worn road paint, leaves ----------------
  function wornPaint(){
    const c = mk(128, 256), g = c.getContext('2d'), R = rng(541); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256);
    for (let k = 0; k < 60; k++){ g.fillStyle = `rgba(0,0,0,${.4 + R() * .6})`; g.beginPath(); g.ellipse(R() * 128, R() * 256, 3 + R() * 14, 2 + R() * 9, R() * 3, 0, 7); g.fill(); }
    dots(g, 128, 256, 3000, ['#000', '#333'], 1, 2, R);
    const t = tex(c, false); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  function leaves(){
    const S = 256, R = rng(551), c = mk(S, S), g = c.getContext('2d'), hc = mk(S, S), hg = hc.getContext('2d');
    g.fillStyle = '#b8c4ac'; g.fillRect(0, 0, S, S); hg.fillStyle = '#606060'; hg.fillRect(0, 0, S, S);
    for (let k = 0; k < 1500; k++){ const x = R() * S, y = R() * S, rr = 3 + R() * 7, v = R(); wrap(S, S, x, y, rr, (X, Y) => { g.fillStyle = `rgb(${150 + v * 105 | 0},${165 + v * 90 | 0},${135 + v * 95 | 0})`; g.beginPath(); g.ellipse(X, Y, rr, rr * .55, R() * 3, 0, 7); g.fill(); hg.fillStyle = `rgb(${120 + v * 120 | 0},${120 + v * 120 | 0},${120 + v * 120 | 0})`; hg.beginPath(); hg.ellipse(X, Y, rr, rr * .55, 0, 0, 7); hg.fill(); }); }
    return { map:tex(c, true, [3, 3]), normal:normalTex(hc, 2.5, [3, 3]) };
  }

  // ---------------- apply ----------------
  const road = asphalt(INDIA);
  M.road.map = road.map; M.road.normalMap = road.normal; M.road.normalScale.set(.9, .9);
  replace(roughDry, road.rough); roughDry.repeat.set(ROAD_REP, ROAD_REP);
  if (IND) IND.asphalt = road.map; else asphaltMap.image = road.map.image;
  const paint = wornPaint();
  for (const m of [M.white, M.yellow]){ m.alphaMap = paint; m.alphaTest = .45; m.needsUpdate = true; }
  // a cluster of leaves on a transparent card: trees are built from many of these, like in real games
  function leafCluster(){
    const S = 256, R = rng(552), c = mk(S, S), g = c.getContext('2d');
    // a solid-ish core under the leaves keeps the crown full when the card is seen from far away (small mip levels)
    { const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * .36); gr.addColorStop(0, 'rgba(150,170,118,.95)'); gr.addColorStop(.7, 'rgba(140,162,110,.75)'); gr.addColorStop(1, 'rgba(140,162,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    for (let k = 0; k < 150; k++){
      const a = R() * 6.28, rr = Math.sqrt(R()) * S * .4, x = S / 2 + Math.cos(a) * rr, y = S / 2 + Math.sin(a) * rr, L = 14 + R() * 14, v = R(), ang = a + (R() - .5) * 1.4;
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = `rgb(${150 + v * 90 | 0},${175 + v * 70 | 0},${120 + v * 60 | 0})`; g.beginPath(); g.ellipse(0, 0, L, L * .42, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,70,40,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, L * .14, L * .9, L * .2, 0, 0, 3.14); g.fill();
      g.restore();
    }
    const t = tex(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = MAX_ANISO; return t;
  }
  const lfc = leafCluster();
  Object.assign(M.leaf, { map:lfc, normalMap:null, alphaTest:.45, side:THREE.DoubleSide, vertexColors:true, roughness:.8 }); M.leaf.needsUpdate = true;
  M.leafDepth = new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking, map:lfc, alphaTest:.45, side:THREE.DoubleSide });
  let brickMat = null, acMat = null, pipeMat = null;
  if (IND){
    const fp = footpath(false); M.walk.map = fp.map; M.walk.normalMap = fp.normal; M.walk.roughnessMap = fp.rough; IND.walk = fp.map;
    const f = facade(false, false); Object.assign(IND.facMat, { map:f.map, roughnessMap:f.rough, emissiveMap:f.emis, normalMap:f.normal }); IND.facMat.normalScale.set(.8, .8); IND.facMat.needsUpdate = true;
    const b = facade(true, false); brickMat = std(0xffffff, 1, 0, { map:b.map, roughnessMap:b.rough, emissiveMap:b.emis, emissive:new THREE.Color(0), normalMap:b.normal });
    const s = shops(false); Object.assign(IND.shopMat, { map:s.map, roughnessMap:s.rough, emissiveMap:s.emis, normalMap:s.normal, metalness:.1 }); IND.shopMat.needsUpdate = true;
    // weather the shop signs and billboards a little
    for (const m of [IND.signMat, IND.boardMat]){
      const im = m.map.image, g = im.getContext('2d'), R = rng(561);
      dots(g, im.width, im.height, 20000, ['rgba(60,50,40,.10)', 'rgba(255,255,255,.06)'], 1, 3, R);
      for (let k = 0; k < 40; k++) blob(g, R() * im.width, R() * im.height, 20 + R() * 60, 'rgba(70,60,48,A)', (.06 + R() * .1).toFixed(3));
      m.map.needsUpdate = true;
    }
    // AC outdoor units and drain pipes stuck on the buildings (city.js places them)
    const acC = mk(128, 96), ag = acC.getContext('2d'); ag.fillStyle = '#d9d6cf'; ag.fillRect(0, 0, 128, 96); ag.fillStyle = '#3a3a3a'; ag.beginPath(); ag.arc(80, 48, 34, 0, 7); ag.fill(); ag.strokeStyle = '#8a8a8a'; ag.lineWidth = 2; for (let k = 0; k < 9; k++){ ag.beginPath(); ag.arc(80, 48, 4 + k * 3.6, 0, 7); ag.stroke(); }
    ag.fillStyle = 'rgba(90,70,40,.25)'; ag.fillRect(0, 70, 128, 26);
    acMat = std(0xffffff, .6, .1, { map:tex(acC, true) }); pipeMat = std(0x3b3f42, .6, .1);
    IND.facBrickMat = brickMat; IND.acMat = acMat; IND.pipeMat = pipeMat;
  }

  // ---------------- photo detail (CC0 scans from Poly Haven, in assets/tex) ----------------
  // Each material keeps its drawn texture for the big picture (windows, stains, patches) and multiplies in up to two
  // tiling photos for the close-up grain. The drawn roughness map says where: red = how much photo, blue = which one.
  const PH = {
    asphalt:{ m:4, k:1, lin:[.2374, .2216, .2098] }, pavers:{ m:2, k:1, lin:[.1691, .1177, .0806] }, plaster:{ m:2.6, k:.3, lin:[.3407, .3407, .3407] },
    brick:{ m:.9, k:1, lin:[.3087, .1643, .0842] }, concrete:{ m:2.7, k:.55, lin:[.2658, .2365, .1613] }, shutter:{ m:2.7, k:.9, lin:[.0992, .0975, .0825] }, dirt:{ m:2, k:1, lin:[.1251, .085, .0486] },
  };
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), flatN = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  blank.needsUpdate = flatN.needsUpdate = true;
  const detailMats = [];
  // unit: metres per vUv unit on this material, [u, v]
  function detail(mat, A, B, unit, opts){
    opts = opts || {};
    const u = { dOn:{ value:0 }, dNS:{ value:opts.ns ?? 1 }, dRB:{ value:opts.rotB ? 1 : 0 },
      dA:{ value:blank }, dAn:{ value:flatN }, dB:{ value:blank }, dBn:{ value:flatN },
      dSA:{ value:new THREE.Vector2(unit[0] / PH[A].m, unit[1] / PH[A].m) }, dSB:{ value:new THREE.Vector2(unit[0] / PH[B].m, unit[1] / PH[B].m) },
      dMA:{ value:new THREE.Vector3(...PH[A].lin) }, dMB:{ value:new THREE.Vector3(...PH[B].lin) }, dK:{ value:new THREE.Vector2(PH[A].k, PH[B].k) } };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform sampler2D dA, dAn, dB, dBn; uniform vec2 dSA, dSB; uniform vec3 dMA, dMB; uniform float dOn, dNS, dRB; uniform vec2 dK;\n' +
        sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          { vec4 dk = texture2D(roughnessMap, vUv); float dw = dk.r * dOn; vec2 qb = vUv * dSB; if (dRB > .5) qb = qb.yx;
            vec3 ca = mix(vec3(1.), sRGBToLinear(texture2D(dA, vUv * dSA)).rgb / dMA, dK.x), cb = mix(vec3(1.), sRGBToLinear(texture2D(dB, qb)).rgb / dMB, dK.y);
            diffuseColor.rgb *= mix(vec3(1.), clamp(mix(ca, cb, dk.b), 0., 2.6), dw); }`)
        .replace('vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;', `vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;
          { vec4 dk = texture2D(roughnessMap, vUv); vec2 qb = vUv * dSB; if (dRB > .5) qb = qb.yx; vec3 na = texture2D(dAn, vUv * dSA).xyz * 2. - 1., nb = texture2D(dBn, qb).xyz * 2. - 1.;
            if (dRB > .5) nb.xy = nb.yx; mapN.xy += mix(na.xy * dK.x, nb.xy * dK.y, dk.b) * dk.r * dOn * dNS; }`);
    };
    mat.needsUpdate = true;
    detailMats.push({ mat, A, B, u });
  }
  detail(M.road, 'asphalt', 'asphalt', [16, 16], { ns:.9 });
  if (IND) detail(M.lot, 'dirt', 'dirt', [15.6, 15.6], { ns:.8 });
  if (IND){
    detail(M.walk, 'pavers', 'pavers', [8, 8], { ns:1.2 });
    detail(IND.facMat, 'plaster', 'concrete', [6, 6.2], { ns:.9 });
    detail(brickMat, 'brick', 'concrete', [6, 6.2], { ns:1.3 });
    detail(IND.shopMat, 'plaster', 'shutter', [8, 3.6], { ns:1.1, rotB:true });
  }
  // Load the photos. Opened straight from disk (file://) some browsers refuse to let WebGL read local images;
  // check with a test image first and keep the drawn textures if so.
  const BASE = 'assets/tex/';
  const probe = new Image();
  probe.onload = () => {
    try { const c = mk(1, 1), g = c.getContext('2d'); g.drawImage(probe, 0, 0); g.getImageData(0, 0, 1, 1); } catch (e) { console.info('Photo textures need the game served over http; using drawn textures.'); return; }
    const need = [...new Set(detailMats.flatMap(d => [d.A, d.B]))], got = {};
    let left = need.length * 2;
    const L = new THREE.TextureLoader();
    const done = () => { if (--left) return; usePhotos(got); };
    for (const k of need) for (const n of ['', '_n']){
      L.load(BASE + k + n + '.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO; (got[k] = got[k] || {})[n ? 'n' : 'c'] = t; done(); }, undefined, () => { left = -1; });
    }
  };
  probe.src = BASE + 'concrete_n.jpg';
  function swap(tex, fresh){ if (!tex || !fresh) return; tex.image = fresh.image; tex.needsUpdate = true; }
  function usePhotos(got){
    for (const d of detailMats){
      d.u.dA.value = got[d.A].c; d.u.dAn.value = got[d.A].n; d.u.dB.value = got[d.B].c; d.u.dBn.value = got[d.B].n; d.u.dOn.value = 1;
    }
    if (IND){
      // redraw the drawn layers without the patterns the photos now provide (tile grid, brick courses, shutter slats)
      const fp = footpath(true); swap(M.walk.map, fp.map); swap(M.walk.normalMap, fp.normal); swap(M.walk.roughnessMap, fp.rough);
      const f = facade(false, true); swap(IND.facMat.map, f.map); swap(IND.facMat.roughnessMap, f.rough); swap(IND.facMat.normalMap, f.normal);
      const b = facade(true, true); swap(brickMat.map, b.map); swap(brickMat.roughnessMap, b.rough); swap(brickMat.normalMap, b.normal);
      const s = shops(true); swap(IND.shopMat.map, s.map); swap(IND.shopMat.roughnessMap, s.rough); swap(IND.shopMat.normalMap, s.normal);
    }
    REAL.photos = true;
  }
  return { tex, mk, normalTex, dots, blob, photos:false };
})();
