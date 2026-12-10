'use strict';
// Metro Drive · City layout and construction for Metro and Rang Nagar.
// =====================================================================
// city
// =====================================================================
// ---------------- Rang Nagar builders ----------------
// faded, sun-bleached paint: the colours real Indian houses end up after a few monsoons
const PASTELS = [0xe8d9b5,0xd9c7a1,0xc9d6c3,0xb9cfd9,0xe3b9a3,0xe6cf8f,0xd6a98c,0xc7c1b6,0xa9bfa8,0xe0c4c9,0x9fb7c4,0xf0e8da,0xd2b48c,0xb5c7a0,0xcfa6a6,0xd8d2c4];
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++){ a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function wire(list, x1, y1, z1, x2, y2, z2, sag){ let px = x1, py = y1, pz = z1; for (let k = 1; k <= 10; k++){ const t = k / 10, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = lerp(y1, y2, t) - sag * 4 * t * (1 - t); list.push(px, py, pz, x, y, z); px = x; py = y; pz = z; } }
function indiaHouse(IL, cr, x, z, bw, bd, h, floors, sd){
  // about one house in five is unplastered brick in a concrete frame
  const brick = cr() < .2, c = brick ? col(0xffffff) : col(PASTELS[cr() * PASTELS.length | 0]);
  const uo = (cr() * 2 | 0) * .5, up = []; facadePlanes(up, x, .3 + 3.6, z, bw, h - 3.6, bd, 6, 6.2, uo);
  for (const g of up) (brick ? IL.facB : IL.fac).push(tint(g, c));
  // real sunshades (chajjas) and sills over the painted windows on the street side, so they throw real shadows
  { const ax0 = sd.ax, o0 = sd.out, len = ax0 === 'x' ? bw : bd, rot = ax0 === 'x' ? (o0 > 0 ? 0 : Math.PI) : (o0 > 0 ? Math.PI / 2 : -Math.PI / 2);
    const px = ax0 === 'x' ? x : x + o0 * bw / 2, pz = ax0 === 'x' ? z + o0 * bd / 2 : z, cs = Math.cos(rot), sn = Math.sin(rot), ph = h - 3.6, y0 = .3 + 3.6;
    const put = (list, sx, sy, sz, xl, y, zl) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.rotateY(rot); g.translate(px + xl * cs + zl * sn, y, pz - xl * sn + zl * cs); list.push(g); };
    for (let n = -1; n * 6 < len + 6; n++) for (const cu of [.25, .75]){
      const xl = (n + cu - uo) * 6 - len / 2; if (xl < -len / 2 + 1.1 || xl > len / 2 - 1.1) continue;
      for (let t = 0; t * 6.2 < ph; t++) for (const [cy, sy] of [[2.591, .993], [5.691, 4.093]]){
        if (t * 6.2 + cy > ph - .25) continue;
        put(IL.bal, 1.86, .1, .52, xl, y0 + t * 6.2 + cy, .26);
        if (HIGH) put(IL.bal, 1.52, .07, .16, xl, y0 + t * 6.2 + sy, .08);
      }
    }
  }
  facadePlanes(IL.shop, x, .3, z, bw + .04, 3.6, bd + .04, 8, 3.6, (cr() * 4 | 0) * .25);
  boxAt(IL.bal, bw + .25, .6, bd + .25, x, .3 + h + .3, z);
  boxAt(IL.bal, bw + .3, .18, bd + .3, x, .3 + 3.6, z);
  const ax = sd.ax, out = sd.out, front = sd.fixed, along = ax === 'x' ? x : z, wAlong = ax === 'x' ? bw : bd;
  // the gali shops (the second half of the sign sheet) only in the galis, mostly
  const NS = IND.signN, half = NS / 2, idx = sd.gali ? (cr() < .75 ? half + (cr() * half | 0) : cr() * half | 0) : cr() * (cr() < .8 ? half : NS) | 0;
  const sw = Math.min(wAlong * .86, 7.5), u0 = (idx % 2) * .5, v0 = 1 - ((idx >> 1) + 1) / half;
  const sg = new THREE.PlaneGeometry(sw, .95), uv = sg.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * .5, v0 + uv.getY(k) / half);
  sg.rotateY(ax === 'x' ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2));
  const so = front + out * .14; sg.translate(ax === 'x' ? along : so, .3 + 3.15, ax === 'x' ? so : along); IL.sign.push(sg);
  if (cr() < (sd.gali ? .92 : .4)) shopDress(IL, cr, IND.signKind[idx], sd, along, wAlong);
  for (let f = 1; f < floors; f++){
    if (cr() > .5) continue;
    const bwid = Math.min(wAlong * (.45 + cr() * .3), 6), p = along + (cr() - .5) * (wAlong - bwid) * .8, y = .3 + 3.6 + (f - 1) * 3.1, dp = .95;
    if (ax === 'x'){ boxAt(IL.bal, bwid, .14, dp, p, y + .07, front + out * dp / 2); boxAt(IL.rail, bwid, .85, .05, p, y + .5, front + out * dp); boxAt(IL.rail, .05, .85, dp, p - bwid / 2, y + .5, front + out * dp / 2); boxAt(IL.rail, .05, .85, dp, p + bwid / 2, y + .5, front + out * dp / 2); }
    else { boxAt(IL.bal, dp, .14, bwid, front + out * dp / 2, y + .07, p); boxAt(IL.rail, .05, .85, bwid, front + out * dp, y + .5, p); boxAt(IL.rail, dp, .85, .05, front + out * dp / 2, y + .5, p - bwid / 2); boxAt(IL.rail, dp, .85, .05, front + out * dp / 2, y + .5, p + bwid / 2); }
  }
  // AC outdoor units, a drain pipe down the front
  for (let f = 1; f < floors; f++) if (cr() < .42){
    const p = along + (cr() - .5) * Math.max(0, wAlong - 1.4), y = .3 + 3.6 + (f - 1) * 3.1 + .45 + cr() * 1.4, o = front + out * .17;
    if (ax === 'x') boxAt(IL.ac, .86, .56, .32, p, y, o); else boxAt(IL.ac, .32, .56, .86, o, y, p);
  }
  if (cr() < .6){ const p = along + (cr() < .5 ? -1 : 1) * (wAlong / 2 - .22), g = new THREE.CylinderGeometry(.055, .055, h - 3.4, 6); g.translate(ax === 'x' ? p : front + out * .08, 3.9 + (h - 3.4) / 2, ax === 'x' ? front + out * .08 : p); IL.pipe.push(g); }
  // roof clutter: a stair room, bare rebar waiting for the next floor, a dish, washing on a line
  { const rt = .3 + h + .6, ox = (cr() - .5) * Math.max(0, bw - 3), oz = (cr() - .5) * Math.max(0, bd - 3);
    if (floors >= 3 && cr() < .35){ boxAt(IL.bal, 2.3, 2.5, 2.4, x + ox, rt + 1.25, z + oz); boxAt(IL.bal, 2.6, .12, 2.7, x + ox, rt + 2.56, z + oz); }
    if (cr() < .25) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const px = x + sx * (bw / 2 - .5), pz = z + sz * (bd / 2 - .5); boxAt(IL.bal, .32, .45, .32, px, rt + .22, pz); for (const d of [-.08, .08]) for (const e2 of [-.08, .08]) boxAt(IL.rail, .025, 1.25, .025, px + d, rt + 1.05, pz + e2); }
    if (cr() < .25){ const g = new THREE.CylinderGeometry(.42, .3, .07, 14); g.rotateX(-.9); g.rotateY(cr() * 6); g.translate(x - ox * .6, rt + 1.1, z - oz * .6); IL.wall.push(g); boxAt(IL.rail, .04, 1.0, .04, x - ox * .6, rt + .5, z - oz * .6); }
    if (cr() < .32){
      const len = Math.min(bw, bd) - 1.2, px = x - ox * .4, pz = z - oz * .4, along2 = bw > bd;
      for (const e2 of [-1, 1]) boxAt(IL.rail, .04, 1.7, .04, px + (along2 ? e2 * len / 2 : 0), rt + .85, pz + (along2 ? 0 : e2 * len / 2));
      boxAt(IL.rail, along2 ? len : .015, .015, along2 ? .015 : len, px, rt + 1.68, pz);
      for (let q = 0; q < 3 + (cr() * 4 | 0); q++){ const t = (q + .5) / 6 - .5, cw = .45 + cr() * .3, chh = .5 + cr() * .45, g = new THREE.BoxGeometry(along2 ? cw : .02, chh, along2 ? .02 : cw); g.translate(px + (along2 ? t * len : 0), rt + 1.66 - chh / 2, pz + (along2 ? 0 : t * len)); IL.stall.push(tint(g, col([0xc0392b, 0xf1c40f, 0x2e86c1, 0x27ae60, 0xffffff, 0x8e44ad, 0xe67e22, 0xec7fa9][cr() * 8 | 0]))); }
    }
  }
  const ty = .3 + h + .6, nt = cr() < .75 ? (cr() < .3 ? 2 : 1) : 0;
  for (let k = 0; k < nt; k++){ const g = new THREE.CylinderGeometry(.62, .62, 1.25, 14); g.translate(x + (cr() - .5) * Math.max(0, bw - 2), ty + .625, z + (cr() - .5) * Math.max(0, bd - 2)); IL.tank.push(g); }
  IL.roofs.push({ sx:ax === 'x' ? x : front - out * 1.4, sz:ax === 'x' ? front - out * 1.4 : z, h, ax });
}
function indiaBuildings(b, cr, IL){
  const x0 = b.x0 + 1.6, x1 = b.x1 - 1.6, z0 = b.z0 + 1.6, z1 = b.z1 - 1.6;
  const sides = [{ ax:'x', from:x0, to:x1, fixed:z0, out:-1 }, { ax:'x', from:x0, to:x1, fixed:z1, out:1 }, { ax:'z', from:z0 + 12, to:z1 - 12, fixed:x0, out:-1 }, { ax:'z', from:z0 + 12, to:z1 - 12, fixed:x1, out:1 }];
  for (const sd of sides){
    let t = sd.from;
    while (t < sd.to - 3){
      const w = Math.min(sd.to - t, 6 + cr() * 6), d = 10 + cr() * 3;
      const floors = cr() < .1 ? 6 + (cr() * 3 | 0) : 2 + (cr() * 4 | 0), h = 3.6 + (floors - 1) * 3.1, along = t + w / 2;
      const x = sd.ax === 'x' ? along : sd.fixed - sd.out * d / 2, z = sd.ax === 'x' ? sd.fixed - sd.out * d / 2 : along;
      indiaHouse(IL, cr, x, z, sd.ax === 'x' ? w : d, sd.ax === 'x' ? d : w, h, floors, sd);
      t += w;
    }
  }
}
function indiaStalls(b, cr, IL){
  const SX = b.x1 - b.x0, SZ = b.z1 - b.z0;
  for (let k = 0; k < (b.mohalla ? 4 : 2); k++){
    if (cr() < .35) continue;
    const sn = cr() * 4 | 0, t = 5 + cr() * ((sn < 2 ? SX : SZ) - 10);
    const [x, z, ax] = sn === 0 ? [b.x0 + t, b.z0 + .95, 'x'] : sn === 1 ? [b.x0 + t, b.z1 - .95, 'x'] : sn === 2 ? [b.x0 + .95, b.z0 + t, 'z'] : [b.x1 - .95, b.z0 + t, 'z'];
    if (nearMouth(x, z, 2)) continue;
    const tarp = col([0x2f6fd0, 0xe8641a, 0xc8282a, 0x2a9a5a][cr() * 4 | 0]), [lx, lz] = ax === 'x' ? [1.7, .75] : [.75, 1.7];
    const g1 = new THREE.BoxGeometry(lx, .95, lz); g1.translate(x, .3 + .475, z); IL.stall.push(tint(g1, col(0x8a5a33)));
    const g2 = new THREE.BoxGeometry(lx + .5, .06, lz + .6); g2.translate(x, .3 + 2.15, z); IL.stall.push(tint(g2, tarp));
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const g3 = new THREE.BoxGeometry(.05, 1.2, .05); g3.translate(x + px * lx / 2, .3 + 1.55, z + pz * lz / 2); IL.stall.push(tint(g3, col(0x9aa0a6))); }
    const g4 = new THREE.CylinderGeometry(.14, .16, .3, 10); g4.translate(x, .3 + 1.1, z); IL.stall.push(tint(g4, col(0xbababa)));
  }
}
function indiaCurb(b, IL){
  // black and yellow painted curb stones, one metre each
  const SX = b.x1 - b.x0, SZ = b.z1 - b.z0, nx = Math.round(SX), nz = Math.round(SZ), LX = SX / nx, LZ = SZ / nz;
  const put = (list, w, d, x, z) => { if (!nearMouth(x, z, .2)) boxAt(list, w, .34, d, x, .17, z); };
  for (let k = 0; k < nx; k++){ const list = k % 2 ? IL.curbY : IL.curbK, p = b.x0 + (k + .5) * LX; put(list, LX, .38, p, b.z0 + .19); put(list, LX, .38, p, b.z1 - .19); }
  for (let k = 1; k < nz - 1; k++){ const list = k % 2 ? IL.curbY : IL.curbK, q = b.z0 + (k + .5) * LZ; put(list, .38, LZ, b.x0 + .19, q); put(list, .38, LZ, b.x1 - .19, q); }
}
// goods out in front of a shop, matching what it sells: an awning, packets hanging by the door, a sweets counter,
// a tawa and gas cylinder, clothes on a rail, garlands, fruit crates, tyres. On a main road they stand on the
// footpath; in a gali they sit on the gali floor and stay within 0.8 m of the wall so a bike still gets through.
const TARPS = [0x2f6fd0, 0xe8641a, 0xc8282a, 0x2a9a5a, 0x9aa0a6, 0xf1c40f], BRIGHT = [0xc0392b, 0xf1c40f, 0x2e86c1, 0x27ae60, 0xe67e22, 0x8e44ad, 0xec7fa9, 0xffffff, 0x16a085];
function shopDress(IL, cr, kind, sd, along, wAlong){
  const ax = sd.ax, out = sd.out, front = sd.fixed, W = Math.min(wAlong - .8, 6), base = sd.gali ? .03 : .3, pk = a => a[cr() * a.length | 0];
  // a box centred `a` m along the shop front and `o` m out from it, standing on height y
  const put = (sa, sy, so, a, o, y, c) => { const g = new THREE.BoxGeometry(ax === 'x' ? sa : so, sy, ax === 'x' ? so : sa); g.translate(ax === 'x' ? along + a : front + out * o, y + sy / 2, ax === 'x' ? front + out * o : along + a); IL.stall.push(tint(g, col(c))); };
  const can = (r, h, a, o, y, c, seg) => { const g = new THREE.CylinderGeometry(r, r, h, seg || 12); g.translate(ax === 'x' ? along + a : front + out * o, y + h / 2, ax === 'x' ? front + out * o : along + a); IL.stall.push(tint(g, col(c))); };
  if (W < 1.6) return;
  const side = cr() < .5 ? -1 : 1, edge = W / 2 - .45;
  if (cr() < (sd.gali ? .7 : .55)){ const c = pk(TARPS), d = sd.gali ? .75 : 1.1; put(W, .05, d, 0, d / 2, 2.8, c); put(W, .3, .03, 0, d, 2.5, c); }
  if (kind === 'kirana'){
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) put(.3, .17, .05, s * edge, .08, 1.25 + k * .2, pk(BRIGHT));
    for (let k = 0; k < 2 + (cr() * 2 | 0); k++) put(.5, .55, .42, side * (edge - .15) - side * k * .55, .3, base, 0xd8c8a0);
  } else if (kind === 'sweets'){
    put(Math.min(W * .6, 2.2), .9, .55, 0, .32, base, 0xb9c2c6);
    for (let k = 0; k < 5; k++) put(.34, .07, .28, (k - 2) * .4, .32, base + .9, pk([0xf39c12, 0xf7dc6f, 0xfdfefe, 0xe59866, 0x7dcea0]));
  } else if (kind === 'food'){
    put(1.4, .85, .6, side * (edge - .5), .35, base, 0xb8bcc0); can(.32, .08, side * (edge - .5), .35, base + .85, 0x1c1c1c, 16);
    can(.16, .62, side * (edge - 1.4), .25, base, 0xc0392b); put(1.2, .42, .34, -side * (edge - .5), .3, base, 0x8a5a33);
  } else if (kind === 'cloth'){
    put(W * .8, .03, .03, 0, .3, 2.42, 0x777777);
    for (let k = 0; k < 6; k++) put(.42, .7 + cr() * .4, .04, (k / 5 - .5) * W * .7, .3, 1.55, pk(BRIGHT));
  } else if (kind === 'flowers'){
    for (let k = 0; k < 8; k++) put(.07, .9, .07, (k / 7 - .5) * W * .8, .12, 1.5, k % 2 ? 0xf39c12 : 0xf4d03f);
    for (const s of [-1, 1]) can(.3, .25, s * edge, .35, base, 0x8a6a3a);
  } else if (kind === 'fruit'){
    for (let t = 0; t < 3; t++){ put(1.3, .28, .5, side * (edge - .5), .3 + t * .1, base + t * .28, 0x8a6a3a); put(1.2, .08, .42, side * (edge - .5), .3 + t * .1, base + t * .28 + .28, pk([0xc0392b, 0xf1c40f, 0x27ae60, 0xe67e22])); }
  } else if (kind === 'mobile'){
    put(.6, 1.4, .4, side * edge, .25, base, 0xdcdcdc);
    for (let k = 0; k < 3; k++) put(.5, .45, .02, side * edge, .46, base + .25 + k * .4, pk(BRIGHT));
  } else if (kind === 'paan'){
    put(1.0, 1.0, .6, 0, .35, base, 0x1e8449); put(.6, .45, .04, 0, .08, base + 1.15, 0xbfe3f0); put(1.1, .06, .65, 0, .35, base + 1.0, 0x6e2c00);
  } else if (kind === 'hardware'){
    for (let k = 0; k < 4; k++){ const g = new THREE.TorusGeometry(.3, .11, 6, 14); g.rotateX(Math.PI / 2); g.translate(ax === 'x' ? along + side * edge : front + out * .4, base + .11 + k * .22, ax === 'x' ? front + out * .4 : along + side * edge); IL.stall.push(tint(g, col(0x1c1c1c))); }
    for (let k = 0; k < 3; k++) put(.08, 2.2, .08, -side * (edge - k * .15), .15, base, 0x9aa0a6);
  }
  // a bit of everyday clutter
  if (sd.gali && cr() < .35) can(.16, .62, (cr() - .5) * W, .3, base, 0xc0392b);
  if (cr() < .25) put(.45, .35, .35, (cr() - .5) * W, .3, base, pk([0x2e7d32, 0x1565c0, 0x8d6e63]));
}
// a merged mohalla: every row of houses from layoutMohalla, with shop fronts on the road or the gali
function indiaMohalla(b, cr, IL){
  for (const rw of b.rows){
    for (const [a, e] of cutSpan(rw.from, rw.to, rw.cuts.map(([c0, c1]) => [c0 - .25, c1 + .25]))){
      let t = a;
      while (e - t > 1.5){
        let w = Math.min(e - t, (rw.gali ? 4.5 : 6) + cr() * 5); if (e - t - w < 3) w = e - t;
        const floors = rw.floors[0] + (cr() * (rw.floors[1] - rw.floors[0] + 1) | 0), h = 3.6 + (floors - 1) * 3.1, dd = rw.depth - cr() * .7;
        const along = t + w / 2, across = rw.fixed - rw.out * dd / 2, x = rw.ax === 'x' ? along : across, z = rw.ax === 'x' ? across : along;
        indiaHouse(IL, cr, x, z, rw.ax === 'x' ? w : dd, rw.ax === 'x' ? dd : w, h, floors, rw);
        t += w;
      }
    }
  }
  // overhead: bundles of wires across the gali, washing lines, and shop signs sticking out from the walls
  const NS = IND.signN, half = NS / 2;
  for (const q of b.galis){
    const lx = q.x1 - q.x0 >= q.z1 - q.z0, a0 = lx ? q.x0 : q.z0, a1 = lx ? q.x1 : q.z1, w0 = lx ? q.z0 : q.x0, w1 = lx ? q.z1 : q.x1;
    const P3 = (a, w, y) => lx ? [a, y, w] : [w, y, a];
    for (let t = a0 + 3 + cr() * 4; t < a1 - 2; t += 5 + cr() * 6){
      for (let k = 0; k < 2 + (cr() * 3 | 0); k++){ const y = 5.6 + cr() * 2, d = (cr() - .5) * 2.5, [x1, y1, z1] = P3(t, w0, y), [x2, y2, z2] = P3(t + d, w1, y + (cr() - .5)); wire(IL.wires, x1, y1, z1, x2, y2, z2, .4 + cr() * .5); }
      if (cr() < .3){
        const y = 4.3 + cr() * .6, [x1, y1, z1] = P3(t + 1.5, w0, y), [x2, y2, z2] = P3(t + 1.5, w1, y); wire(IL.wires, x1, y1, z1, x2, y2, z2, .25);
        for (let k = 0; k < 4 + (cr() * 4 | 0); k++){ const f = (k + .7) / 8.5, wv = lerp(w0, w1, f), sz = .5 + cr() * .35, g = new THREE.BoxGeometry(lx ? .03 : sz, sz * 1.2, lx ? sz : .03), [cx, , cz] = P3(t + 1.5, wv, 0); g.translate(cx, y - .25 * 4 * f * (1 - f) - sz * .6, cz); IL.stall.push(tint(g, col(BRIGHT[cr() * BRIGHT.length | 0]))); }
      }
      if (cr() < .35){
        // a blade sign: printed on both faces, sticking out from one wall
        const idx = half + (cr() * half | 0), u0 = (idx % 2) * .5, v0 = 1 - ((idx >> 1) + 1) / half, wall = cr() < .5 ? w0 + .65 : w1 - .65;
        for (const flip of [0, Math.PI]){
          const g = new THREE.PlaneGeometry(1.2, .32), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * .5, v0 + uv.getY(k) / half);
          g.rotateY((lx ? Math.PI / 2 : 0) + flip); const [cx, , cz] = P3(t + .01 * (flip ? -1 : 1), wall, 0); g.translate(cx, 3.6, cz); IL.sign.push(g);
        }
      }
    }
  }
}
function indiaPark(b, cr, IL, S, cx, cz){
  boxAt(IL.wall, S - 1, .9, .25, cx, .3 + .45, b.z0 + .7); boxAt(IL.wall, S - 1, .9, .25, cx, .3 + .45, b.z1 - .7);
  boxAt(IL.wall, .25, .9, S - 1.4, b.x0 + .7, .3 + .45, cz); boxAt(IL.wall, .25, .9, S - 1.4, b.x1 - .7, .3 + .45, cz);
  for (let k = 0; k < 12; k++){ const t = 3 + cr() * (S - 6), e = cr() * 4; const q = [[b.x0 + 2.5 + e, b.z0 + t], [b.x1 - 2.5 - e, b.z0 + t], [b.x0 + t, b.z0 + 2.5 + e], [b.x0 + t, b.z1 - 2.5 - e]][k % 4]; treeSpots.push([q[0], q[1], 1.2 + cr() * 1.1]); }
}
function finishIndia(IL, cr){
  const am = (list, mat, cast) => addMerged(list, mat, cast, true);
  am(IL.fac, IND.facMat, true); am(IL.facB, IND.facBrickMat, true); am(IL.ac, IND.acMat, true); am(IL.pipe, IND.pipeMat, true); am(IL.shop, IND.shopMat, true); am(IL.sign, IND.signMat, false); am(IL.bal, IND.concMat, true); am(IL.rail, IND.railMat, true);
  am(IL.tank, IND.tankMat, true); am(IL.curbY, IND.curbY, false); am(IL.curbK, IND.curbK, false); am(IL.wall, IND.wallMat, true); am(IL.stall, IND.stallMat, true);
  const edges = [], bumps = [], pots = [], poles = [], wires = [], boards = [], posts = [];
  const segs = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++){
    if (edgeOk([i, j], [i + 1, j])) segs.push({ ax:0, c:j * P, s0:i * P + HALF, s1:(i + 1) * P - HALF, key:'h' + i + ',' + j });
    if (edgeOk([j, i], [j, i + 1])) segs.push({ ax:1, c:j * P, s0:i * P + HALF, s1:(i + 1) * P - HALF, key:'v' + j + ',' + i });
  }
  const pos = (sg, along, across) => sg.ax === 0 ? [along, sg.c + across] : [sg.c + across, along];
  const blockOnSide = (sg, side) => { const [x, z] = pos(sg, (sg.s0 + sg.s1) / 2, side * (HALF + 3)); return blockAt(Math.floor(x / P), Math.floor(z / P)); };
  for (const sg of segs){
    const len = sg.s1 - sg.s0, mid = (sg.s0 + sg.s1) / 2;
    for (const side of [-1, 1]){
      const g = new THREE.PlaneGeometry(len, 1.8); g.rotateX(-Math.PI / 2);
      const uv = g.attributes.uv, uo = cr(); for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / 8 + uo);
      g.rotateY(sg.ax === 0 ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2));
      const [x, z] = pos(sg, mid, side * (HALF - .9)); g.translate(x, .012, z); edges.push(g);
    }
    if (cr() < .24){
      const along = sg.s0 + 14 + cr() * (len - 28), g = new THREE.BoxGeometry(1.1, .13, W - .2), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * 2);
      if (sg.ax === 1) g.rotateY(Math.PI / 2);
      const [x, z] = pos(sg, along, 0); g.translate(x, .065, z); bumps.push(g);
      BUMPS.push({ x, z, ax:sg.ax }); const arr = BUMP_SEG.get(sg.key) || []; arr.push({ x, z }); BUMP_SEG.set(sg.key, arr);
    }
    const np = cr() < .5 ? 1 : cr() < .5 ? 2 : 0;
    for (let k = 0; k < np; k++){
      const along = sg.s0 + 6 + cr() * (len - 12), across = (cr() < .5 ? -1 : 1) * (1.5 + cr() * 3.5), rr = .45 + cr() * .45;
      const g = new THREE.CircleGeometry(1, 12); g.rotateX(-Math.PI / 2); g.scale(rr * (1 + cr() * .5), 1, rr); g.rotateY(cr() * 3);
      const [x, z] = pos(sg, along, across); g.translate(x, .016, z); pots.push(g); POTHOLES.push({ x, z, r:rr, cool:0 });
    }
    const side = cr() < .5 ? -1 : 1;
    if (blockOnSide(sg, side)){
      const pts = [];
      for (const a of [sg.s0 + 3, sg.s0 + 19, sg.s0 + 35, sg.s1 - 2]){ let [x, z] = pos(sg, a, side * (HALF + .9)); if (nearMouth(x, z, .8)){ const m = MOUTHS.find(q => x > q.x0 - .8 && x < q.x1 + .8 && z > q.z0 - .8 && z < q.z1 + .8); if (sg.ax === 0) x = x < (m.x0 + m.x1) / 2 ? m.x0 - 1 : m.x1 + 1; else z = z < (m.z0 + m.z1) / 2 ? m.z0 - 1 : m.z1 + 1; } pts.push([x, z]); poles.push([x, z, sg.ax]); }
      for (let k = 0; k + 1 < pts.length; k++) for (const off of [-.6, -.2, .2, .6]){ const ox = sg.ax === 0 ? 0 : off, oz = sg.ax === 0 ? off : 0; wire(wires, pts[k][0] + ox, 8.4, pts[k][1] + oz, pts[k + 1][0] + ox, 8.4, pts[k + 1][1] + oz, .5 + cr() * .35); }
      for (let k = 0; k < pts.length; k++) if (cr() < .7){
        const across = cr() < .5 ? -side : side, along = (sg.ax === 0 ? pts[k][0] : pts[k][1]) + (cr() - .5) * 8, [x, z] = pos(sg, along, across * (HALF + 1.7));
        wire(wires, pts[k][0], 8.2, pts[k][1], x, 5 + cr() * 2.5, z, .35 + cr() * .3);
      }
    }
  }
  for (const v of IL.wires) wires.push(v);
  addMerged(edges, IND.edgeMat, false, true).renderOrder = 1; addMerged(bumps, IND.bumpMat, false, true); addMerged(pots, IND.potMat, false, true);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wires), 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color:0x101010 })));
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3(), qq = new THREE.Quaternion();
  const pm = new THREE.InstancedMesh(IND.poleGeo, IND.poleMat, poles.length), arm = new THREE.InstancedMesh(G.box, IND.poleMat, poles.length);
  poles.forEach(([x, z, ax], k) => { m4.compose(v.set(x, 0, z), qq, sc.set(1, 1, 1)); pm.setMatrixAt(k, m4); m4.compose(v.set(x, 8.4, z), qq, ax === 0 ? sc.set(.12, .12, 1.7) : sc.set(1.7, .12, .12)); arm.setMatrixAt(k, m4); });
  pm.castShadow = arm.castShadow = HIGH; scene.add(pm, arm);
  const roofs = IL.roofs.filter(r => r.h > 9);
  for (let k = 0; k < 8 && roofs.length; k++){
    const rf = roofs.splice(cr() * roofs.length | 0, 1)[0], cell = k % 4, u0 = (cell % 2) * .5, v0 = cell < 2 ? .5 : 0;
    const g = new THREE.BoxGeometry(7, 3.2, .18), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * .5, v0 + uv.getY(i) * .5);
    if (rf.ax === 'z') g.rotateY(Math.PI / 2);
    const by = .3 + rf.h + .6; g.translate(rf.sx, by + 2 + 1.6, rf.sz); boards.push(g);
    for (const s2 of [-2.6, 2.6]) boxAt(posts, .16, 2.2, .16, rf.ax === 'x' ? rf.sx + s2 : rf.sx, by + 1.1, rf.ax === 'x' ? rf.sz : rf.sz + s2);
  }
  addMerged(boards, IND.boardMat, true, true); addMerged(posts, IND.railMat, true, true);
  // temple in the first park, cricket pitch in the second
  const tb = blockAt(PARKS[0][0], PARKS[0][1]), tx = (tb.x0 + tb.x1) / 2, tz = (tb.z0 + tb.z1) / 2;
  const mk = (geo, mat, x, y, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = HIGH; m.receiveShadow = HIGH; scene.add(m); return m; };
  mk(new THREE.BoxGeometry(7, 1.2, 7), IND.templeMat, tx, .3 + .6, tz);
  mk(new THREE.BoxGeometry(4.4, 2.8, 4.4), IND.templeMat, tx, 1.5 + 1.4, tz);
  mk(new THREE.ConeGeometry(2.6, 7.5, 4), IND.shikharaMat, tx, 4.3 + 3.75, tz, Math.PI / 4);
  mk(new THREE.SphereGeometry(.38, 12, 10), IND.gold, tx, 4.3 + 7.6, tz);
  mk(new THREE.BoxGeometry(.06, 2.4, .06), IND.railMat, tx, 4.3 + 8.6, tz);
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(1.3, -.35); tri.lineTo(0, -.7); tri.lineTo(0, 0);
  mk(new THREE.ShapeGeometry(tri), IND.saffron, tx + .03, 4.3 + 9.8, tz);
  const pb = blockAt(PARKS[1][0], PARKS[1][1]), pitch = new THREE.Mesh(G.mark, IND.pitchMat); pitch.scale.set(3, 1, 20); pitch.position.set((pb.x0 + pb.x1) / 2, .31, (pb.z0 + pb.z1) / 2); pitch.receiveShadow = HIGH; scene.add(pitch);
}
const LOTS = [[1,1],[4,3],[2,5],[5,0],[7,2],[6,6],[1,8],[8,5],[3,7]], PARKS = [[3,1],[0,4],[5,5],[7,4],[2,7],[6,8]];
const has = (arr, i, j) => arr.some(a => a[0] === i && a[1] === j);
// blocks: one per grid cell, except that a merged mohalla (MERGES in core.js) is one big block that every cell it
// covers points to. `blocks` lists each block once; blockAt looks a cell up.
const blocks = [], cellBlock = new Array(N * N);
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){
  const m = MERGES.find(([a, c, w, d]) => i >= a && i < a + w && j >= c && j < c + d);
  if (m && (i !== m[0] || j !== m[1])){ cellBlock[i * N + j] = cellBlock[m[0] * N + m[1]]; continue; }
  const type = m ? 'build' : has(LOTS, i, j) ? 'lot' : has(PARKS, i, j) ? 'park' : 'build';
  const b = { i, j, type, x0:i * P + HALF, x1:(i + (m ? m[2] : 1)) * P - HALF, z0:j * P + HALF, z1:(j + (m ? m[3] : 1)) * P - HALF, solid:type !== 'lot', mohalla:!!m };
  blocks.push(b); cellBlock[i * N + j] = b;
}
const blockAt = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? null : cellBlock[i * N + j];

// ---------------- galis: narrow lanes through the merged mohallas ----------------
// A mohalla is a ring of houses facing the main roads, and inside it rows of houses facing narrow galis. A house built
// across a gali makes a dead end, short cross-galis link the galis to each other, and gaps in the ring let them out onto
// the roads. Collision uses b.rects (solid pieces) instead of the whole block; b.galis are the open lanes.
const GALI = 5.2, RING = 14.8, MOUTHS = [], GALI_LAMPS = [];
const nearMouth = (x, z, pad) => MOUTHS.some(m => x > m.x0 - pad && x < m.x1 + pad && z > m.z0 - pad && z < m.z1 + pad);
const solidRects = b => b.rects || [b];
// the solid piece of a block under a point, or null
function solidAt(x, z){
  const b = blockAt(Math.floor(x / P), Math.floor(z / P)); if (!b || !b.solid) return null;
  for (const r of solidRects(b)) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r;
  return null;
}
// [a, b] minus a list of [from, to] intervals
function cutSpan(a, b, cuts){
  const out = []; let s = a;
  for (const [c0, c1] of cuts.slice().sort((p, q) => p[0] - q[0])){ if (c1 <= s || c0 >= b) continue; if (c0 > s) out.push([s, c0]); s = Math.max(s, c1); }
  if (b - s > .01) out.push([s, b]); return out;
}
function layoutMohalla(b){
  const r = rng(900 + b.i * 31 + b.j * 7), G = GALI, H = G / 2;
  // u runs along the long side of the block, v across it
  const alongX = b.x1 - b.x0 >= b.z1 - b.z0;
  const U0 = alongX ? b.x0 : b.z0, U1 = alongX ? b.x1 : b.z1, V0 = alongX ? b.z0 : b.x0, V1 = alongX ? b.z1 : b.x1;
  const rect = (u0, u1, v0, v1) => alongX ? { x0:u0, x1:u1, z0:v0, z1:v1 } : { x0:v0, x1:v1, z0:u0, z1:u1 };
  const iu0 = U0 + RING, iu1 = U1 - RING, iv0 = V0 + RING, iv1 = V1 - RING;
  const n = Math.max(1, Math.floor((iv1 - iv0) / 25)), st = (iv1 - iv0) / n, c = k => iv0 + st * (k + .5);
  // things that cut across a gali (a blocking house, a cross-gali, an exit) are kept 12 m apart along it
  const used = Array.from({ length:n }, () => []);
  const pickU = (ks, lo, hi) => { for (let t = 0; t < 40; t++){ const p = lo + r() * (hi - lo); if (ks.every(k => used[k].every(q => Math.abs(q - p) > 12))){ ks.forEach(k => used[k].push(p)); return p; } } return null; };
  const lo = iu0 + G + 2, hi = iu1 - G - 2;
  const blockers = [], cross = [], side0 = [], side1 = [];
  for (let k = 0; k < n; k++) if (r() < .55){ const p = pickU([k], lo + 10, hi - 10); if (p != null) blockers.push([k, p]); }
  for (let k = 0; k + 1 < n; k++) for (let m = 0; m < (r() < .6 ? 2 : 1); m++){ const p = pickU([k, k + 1], lo, hi); if (p != null) cross.push([k, p]); }
  for (let m = 0; m < (r() < .5 ? 2 : 1); m++){ const p = pickU([0], lo, hi); if (p != null) side0.push(p); }
  for (let m = 0; m < (r() < .5 ? 2 : 1); m++){ const p = pickU([n - 1], lo, hi); if (p != null) side1.push(p); }
  // the stretches of each gali between blocking houses, and whether their ends open onto the road
  const segs = [];
  for (let k = 0; k < n; k++){ const bl = blockers.find(q => q[0] === k); if (bl) segs.push({ k, a:iu0, b:bl[1] - 3.5 }, { k, a:bl[1] + 3.5, b:iu1 }); else segs.push({ k, a:iu0, b:iu1 }); }
  for (const g of segs){ g.open0 = g.a === iu0 && r() < .4; g.open1 = g.b === iu1 && r() < .4; }
  const segAt = (k, p) => segs.findIndex(g => g.k === k && p > g.a && p < g.b);
  // every stretch must reach the road: if one can't, open its end
  const OUT = segs.length, par = [];
  const find = x => par[x] === x ? x : (par[x] = find(par[x])), join = (x, y) => { if (x >= 0 && y >= 0) par[find(x)] = find(y); };
  const link = () => {
    for (let i = 0; i <= OUT; i++) par[i] = i;
    segs.forEach((g, i) => { if (g.open0 || g.open1) join(i, OUT); });
    for (const p of side0) join(segAt(0, p), OUT);
    for (const p of side1) join(segAt(n - 1, p), OUT);
    for (const [k, p] of cross) join(segAt(k, p), segAt(k + 1, p));
  };
  link();
  for (let i = 0; i < segs.length; i++) if (find(i) !== find(OUT)){ if (segs[i].a === iu0) segs[i].open0 = true; else segs[i].open1 = true; link(); }

  const rects = [], galis = [], rows = [], mouths = [];
  // dead ends: the closed end of a stretch of gali (the cheat chits hide in some of them)
  const nooks = [];
  for (const g of segs){ if (!g.open0) nooks.push(alongX ? [g.a + 2.6, c(g.k)] : [c(g.k), g.a + 2.6]); if (!g.open1) nooks.push(alongX ? [g.b - 2.6, c(g.k)] : [c(g.k), g.b - 2.6]); }
  const cv0 = side0.map(p => [p - H, p + H]), cv1 = side1.map(p => [p - H, p + H]);
  const ce0 = segs.filter(g => g.open0).map(g => [c(g.k) - H, c(g.k) + H]), ce1 = segs.filter(g => g.open1).map(g => [c(g.k) - H, c(g.k) + H]);
  // the ring: solid bands along the four edges, with gaps where galis come out
  for (const [a, e] of cutSpan(U0, U1, cv0)) rects.push(rect(a, e, V0, iv0));
  for (const [a, e] of cutSpan(U0, U1, cv1)) rects.push(rect(a, e, iv1, V1));
  for (const [a, e] of cutSpan(iv0, iv1, ce0)) rects.push(rect(U0, iu0, a, e));
  for (const [a, e] of cutSpan(iv0, iv1, ce1)) rects.push(rect(iu1, U1, a, e));
  // rows: ax is the direction the street in front runs, fixed/out place the shop fronts (as in indiaHouse)
  const axU = alongX ? 'x' : 'z', axV = alongX ? 'z' : 'x', dRing = RING - 1.6 - .3;
  rows.push({ ax:axU, fixed:V0 + 1.6, out:-1, from:U0 + 1.6, to:U1 - 1.6, cuts:cv0, depth:dRing, floors:[2, 5] });
  rows.push({ ax:axU, fixed:V1 - 1.6, out:1, from:U0 + 1.6, to:U1 - 1.6, cuts:cv1, depth:dRing, floors:[2, 5] });
  rows.push({ ax:axV, fixed:U0 + 1.6, out:-1, from:iv0, to:iv1, cuts:ce0, depth:dRing, floors:[2, 5] });
  rows.push({ ax:axV, fixed:U1 - 1.6, out:1, from:iv0, to:iv1, cuts:ce1, depth:dRing, floors:[2, 5] });
  // house rows on both sides of every gali, broken where cross-galis and exits pass
  for (let k = 0; k < n; k++){
    const lowCuts = cross.filter(q => q[0] === k - 1).map(q => [q[1] - H, q[1] + H]).concat(k === 0 ? cv0 : []);
    const upCuts = cross.filter(q => q[0] === k).map(q => [q[1] - H, q[1] + H]).concat(k === n - 1 ? cv1 : []);
    for (const [a, e] of cutSpan(iu0, iu1, lowCuts)) rects.push(rect(a, e, c(k) - st / 2, c(k) - H));
    for (const [a, e] of cutSpan(iu0, iu1, upCuts)) rects.push(rect(a, e, c(k) + H, c(k) + st / 2));
    const d = st / 2 - H - .2;
    rows.push({ ax:axU, fixed:c(k) - H, out:1, from:iu0, to:iu1, cuts:lowCuts, depth:d, floors:[2, 4], gali:true });
    rows.push({ ax:axU, fixed:c(k) + H, out:-1, from:iu0, to:iu1, cuts:upCuts, depth:d, floors:[2, 4], gali:true });
  }
  // a house built right across the gali
  for (const [k, p] of blockers){
    rects.push(rect(p - 3.5, p + 3.5, c(k) - H, c(k) + H));
    rows.push({ ax:axV, fixed:p - 3.5, out:-1, from:c(k) - H - .1, to:c(k) + H + .1, cuts:[], depth:6.8, floors:[2, 4], gali:true });
  }
  // the open lanes, the gaps in the ring (mouths) and lamps on the gali walls
  const lamp = (u, v, du, dv) => GALI_LAMPS.push(alongX ? [u, v, du, dv] : [v, u, dv, du]);
  for (const g of segs){
    const a = g.open0 ? U0 : g.a, e = g.open1 ? U1 : g.b; galis.push(rect(a, e, c(g.k) - H, c(g.k) + H));
    for (let t = g.a + 9, sd = 1; t < g.b - 4; t += 21, sd = -sd) lamp(t, c(g.k) + sd * (H - .35), 0, -sd);
    if (g.open0) mouths.push(rect(U0, U0 + 3, c(g.k) - H, c(g.k) + H));
    if (g.open1) mouths.push(rect(U1 - 3, U1, c(g.k) - H, c(g.k) + H));
  }
  for (const [k, p] of cross) galis.push(rect(p - H, p + H, c(k) + H, c(k + 1) - H));
  for (const p of side0){ galis.push(rect(p - H, p + H, V0, c(0) - H)); mouths.push(rect(p - H, p + H, V0, V0 + 3)); }
  for (const p of side1){ galis.push(rect(p - H, p + H, c(n - 1) + H, V1)); mouths.push(rect(p - H, p + H, V1 - 3, V1)); }
  // people on foot walk up to the shop fronts: the solid pieces, pulled in from the main road like a normal block
  const foot = rects.map(q => ({ x0:q.x0 === b.x0 ? q.x0 + 1.6 : q.x0, x1:q.x1 === b.x1 ? q.x1 - 1.6 : q.x1, z0:q.z0 === b.z0 ? q.z0 + 1.6 : q.z0, z1:q.z1 === b.z1 ? q.z1 - 1.6 : q.z1 }));
  Object.assign(b, { rects, galis, rows, mouths, foot, nooks }); MOUTHS.push(...mouths);
}
for (const b of blocks) if (b.mohalla) layoutMohalla(b);
function flat(w, d, mat, x, y, z){ const m = new THREE.Mesh(G.mark, mat); m.scale.set(w, 1, d); m.position.set(x, y, z); m.receiveShadow = HIGH; scene.add(m); return m; }
flat(1800, 1800, M.grass, SIZE / 2, -0.06, SIZE / 2);
flat(SIZE + W, SIZE + W, M.road, SIZE / 2, 0, SIZE / 2);

const treeSpots = [], whiteMarks = [], yellowMarks = [], lots = [];
const qAlongX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), q0 = new THREE.Quaternion();
function mark(list, x, z, alongX, width, length, y){ list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y || .03, z), alongX ? qAlongX : q0, new THREE.Vector3(width, 1, length))); }
{
  const cr = rng(11);
  const L = { walk:[], park:[], curb:[], trim:[], gear:[], store:[], wall:[], gali:[] }, F = facadeMats.map(() => []);
  const IL = INDIA ? { facB:[], ac:[], pipe:[], fac:[], shop:[], sign:[], bal:[], rail:[], tank:[], curbY:[], curbK:[], wall:[], stall:[], roofs:[], wires:[] } : null;
  // perimeter barrier
  { const t = .7, len = SIZE + W + t * 2, c = SIZE / 2;
    for (const [x, z, w, d] of [[c, -HALF - t / 2, len, t],[c, SIZE + HALF + t / 2, len, t],[-HALF - t / 2, c, t, len],[SIZE + HALF + t / 2, c, t, len]]) boxAt(L.wall, w, .9, d, x, .45, z); }
  for (const b of blocks){
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, S = b.x1 - b.x0, SX = S, SZ = b.z1 - b.z0;
    if (b.type === 'lot'){
      flat(S, S, M.lot, cx, .015, cz);
      const lot = { block:b, spots:[] };
      for (const row of [-1, 1]) for (let col_ = 0; col_ < 13; col_++) lot.spots.push({ x:cx + (col_ - 6) * 3.2, z:cz + row * 3, row, col:col_, lot });
      for (const row of [-1, 1]) for (let k = 0; k <= 13; k++) mark(whiteMarks, cx + (k - 6.5) * 3.2, cz + row * 3, false, .15, 5.5, .05);
      mark(whiteMarks, cx, cz, true, .15, 13 * 3.2, .05);
      lots.push(lot); continue;
    }
    if (b.mohalla){
      // raised pavement only under the houses; the galis are paved at road level
      for (const q of b.rects) boxAt(L.walk, q.x1 - q.x0, .3, q.z1 - q.z0, (q.x0 + q.x1) / 2, .15, (q.z0 + q.z1) / 2);
      for (const q of b.galis) boxAt(L.gali, q.x1 - q.x0, .03, q.z1 - q.z0, (q.x0 + q.x1) / 2, .015, (q.z0 + q.z1) / 2);
    } else boxAt(b.type === 'park' ? L.park : L.walk, SX, .3, SZ, cx, .15, cz);
    if (INDIA) indiaCurb(b, IL); else {
    boxAt(L.curb, S, .34, .38, cx, .17, b.z0 + .19); boxAt(L.curb, S, .34, .38, cx, .17, b.z1 - .19);
    boxAt(L.curb, .38, .34, S - .76, b.x0 + .19, .17, cz); boxAt(L.curb, .38, .34, S - .76, b.x1 - .19, .17, cz);
    }
    if (b.type === 'park' && INDIA){ indiaPark(b, cr, IL, S, cx, cz); continue; }
    if (b.type === 'park'){ for (let k = 0; k < 24; k++) treeSpots.push([b.x0 + 4 + cr() * (S - 8), b.z0 + 4 + cr() * (S - 8), .85 + cr() * .6]); continue; }
    if (INDIA){ if (b.mohalla) indiaMohalla(b, cr, IL); else indiaBuildings(b, cr, IL); indiaStalls(b, cr, IL); } else {
    const inner = S - 7, x0 = b.x0 + 3.5, z0 = b.z0 + 3.5, cell = inner / 2;
    const center = 1 - Math.hypot(cx - SIZE / 2, cz - SIZE / 2) / (SIZE * .72);
    const parts = cr() < .3 ? [[0,0,2,1],[0,1,2,1]] : [[0,0,1,1],[1,0,1,1],[0,1,1,1],[1,1,1,1]];
    for (const [ci, cj, wi, dj] of parts){
      const w = cell * wi - 2.2 - cr() * 3, d = cell * dj - 2.2 - cr() * 3;
      const h = 12 + cr() * 22 + Math.max(0, center) * 34 * cr();
      const x = x0 + (ci + wi / 2) * cell, z = z0 + (cj + dj / 2) * cell;
      const style = Math.floor(cr() * 3), mi = style * 3 + Math.floor(cr() * 3);
      facadePlanes(L.store, x, .3, z, w + .5, 4.2, d + .5, 8, 4.2, cr());
      boxAt(L.trim, w + .8, .28, d + .8, x, .3 + 4.2 + .14, z);
      facadePlanes(F[mi], x, .3 + 4.48, z, w, h - 4.48, d, 24, 24, cr());
      boxAt(L.trim, w + .35, .6, d + .35, x, .3 + h + .3 - .05, z);
      const ac = 1 + Math.floor(cr() * 3);
      for (let k = 0; k < ac; k++) boxAt(L.gear, 1.4 + cr(), .9, 1.1 + cr(), x + (cr() - .5) * (w - 4), .3 + h + .25 + .45, z + (cr() - .5) * (d - 4));
      if (cr() < .25){ const g = new THREE.CylinderGeometry(1.2, 1.2, 2.4, 14); g.translate(x + (cr() - .5) * (w - 5), .3 + h + .25 + 1.6, z + (cr() - .5) * (d - 5)); L.gear.push(g); }
    }
    }
    const tree = (x, z) => { if (!nearMouth(x, z, 1.5)) treeSpots.push([x, z, .62]); };
    for (let t = 6; t < Math.max(SX, SZ) - 4; t += 11){
      if (t < SX - 4 && cr() < .45) tree(b.x0 + t, b.z0 + 1.5);
      if (t < SX - 4 && cr() < .45) tree(b.x0 + t, b.z1 - 1.5);
      if (t < SZ - 4 && cr() < .45) tree(b.x0 + 1.5, b.z0 + t);
      if (t < SZ - 4 && cr() < .45) tree(b.x1 - 1.5, b.z0 + t);
    }
  }
  if (L.gali.length){ const gm = M.walk.clone(); gm.color = col(0xa89a86); addMerged(L.gali, gm, false, true); }
  addMerged(L.walk, M.walk, false, true); addMerged(L.park, M.parkG, false, true); addMerged(L.curb, M.curb, false, true);
  addMerged(L.trim, M.trimC, true, true); addMerged(L.gear, M.roofGear, true, true); addMerged(L.store, storeMat, true, true); addMerged(L.wall, M.wall, true, true);
  F.forEach((list, k) => addMerged(list, facadeMats[k], true, true));
  if (INDIA) finishIndia(IL, cr);
  // perimeter forest
  for (let k = 0; k < 220; k++){
    const side = k % 4, s = cr() * (SIZE + 120) - 60, o = 14 + cr() * 50;
    const x = side === 0 ? s : side === 1 ? s : side === 2 ? -HALF - o : SIZE + HALF + o;
    const z = side === 0 ? -HALF - o : side === 1 ? SIZE + HALF + o : s;
    treeSpots.push([x, z, 1.1 + cr() * .9, -0.3]);
  }
  // road markings
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++){
    const s = i * P + HALF, e = (i + 1) * P - HALF;
    const hOk = edgeOk([i, j], [i + 1, j]), vOk = edgeOk([j, i], [j, i + 1]);
    for (let t = s + 5.5; t < e - 4; t += INDIA ? 7 : 5){ if (hOk) mark(INDIA ? whiteMarks : yellowMarks, t, j * P, true, .2, 2.6); if (vOk) mark(INDIA ? whiteMarks : yellowMarks, j * P, t, false, .2, 2.6); }
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (const [dx, dz] of DIRS){
    const ni = i + dx, nj = j + dz; if (!edgeOk([i, j], [ni, nj])) continue;
    const px = i * P + dx * (HALF + 1.6), pz = j * P + dz * (HALF + 1.6);
    for (let o = -HALF + 1.2; o <= HALF - 1.2; o += 1.3){ if (dx) mark(whiteMarks, px, pz + o, true, .6, 2.6); else mark(whiteMarks, px + o, pz, false, .6, 2.6); }
  }
  for (const [list, mat] of [[whiteMarks, M.white], [yellowMarks, M.yellow]]){
    const im = new THREE.InstancedMesh(G.mark, mat, list.length); list.forEach((m, k) => im.setMatrixAt(k, m)); im.receiveShadow = HIGH; scene.add(im);
  }
  // trees
  // trees: a trunk that forks into branches, and a crown of leaf cards around a few clumps. Each card's normal points
  // out from the crown's centre, so the whole crown shades like one soft volume while the edges stay leafy.
  const tg = [], tR = rng(77);
  { const t0 = new THREE.CylinderGeometry(.13, .24, 2.9, 8); t0.translate(0, 1.45, 0); tg.push(t0); }
  const CL = [[0, 4.1, 0, 1.55], [1.0, 3.6, .5, 1.1], [-.9, 3.7, -.5, 1.15], [.2, 5.0, -.2, 1.0], [-.4, 3.5, .95, .95], [.8, 4.3, -.95, .9], [-1.1, 4.5, .4, .85]];
  for (const [x, y, z] of CL.slice(1, HIGH ? 7 : 4)){ const a = new THREE.Vector3(0, 2.6, 0), b = new THREE.Vector3(x * .8, y - .2, z * .8), d = b.clone().sub(a), g = new THREE.CylinderGeometry(.05, .1, d.length(), 6); g.translate(0, d.length() / 2, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()))); g.translate(a.x, a.y, a.z); tg.push(g); }
  const trunkG = mergeGeos(tg);
  const cards = [], NC = HIGH ? 96 : 44, ctr = new THREE.Vector3(0, 4.1, 0);
  for (let k = 0; k < NC; k++){
    const [cx, cy, cz, cs] = CL[k % CL.length], u = tR() * 6.28, w = Math.acos(2 * tR() - 1), rr = cs * (.45 + .55 * Math.cbrt(tR()));
    const px = cx + Math.sin(w) * Math.cos(u) * rr, py = cy + Math.cos(w) * rr * .8, pz = cz + Math.sin(w) * Math.sin(u) * rr, sz = 1.0 + tR() * .7;
    const g = new THREE.PlaneGeometry(sz, sz); g.rotateX((tR() - .5) * 3); g.rotateY(tR() * 6.28); g.rotateZ((tR() - .5) * 1.2); g.translate(px, py, pz);
    const n = g.attributes.normal, p = g.attributes.position, cl = new Float32Array(p.count * 3), o = new THREE.Vector3();
    for (let i = 0; i < p.count; i++){
      o.set(p.getX(i), p.getY(i), p.getZ(i)).sub(ctr); const out = o.length() / 2.4; o.normalize(); n.setXYZ(i, o.x, o.y, o.z);
      const v = clamp(.55 + .4 * (p.getY(i) - 2.6) / 3.2 + .22 * out, .5, 1.1); cl[i * 3] = cl[i * 3 + 1] = cl[i * 3 + 2] = v;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); cards.push(g);
  }
  const leafG = mergeGeos(cards);
  const tr = new THREE.InstancedMesh(trunkG, M.trunk, treeSpots.length), lf = new THREE.InstancedMesh(leafG, M.leaf, treeSpots.length);
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Color(), tr2 = rng(41);
  treeSpots.forEach(([x, z, sc, y], k) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * 1.7);
    m4.compose(v.set(x, y ?? .3, z), q, s.set(sc, sc * (.9 + tr2() * .25), sc)); tr.setMatrixAt(k, m4); lf.setMatrixAt(k, m4);
    lf.setColorAt(k, c.setHSL(.24 + tr2() * .07, .42 + tr2() * .2, .2 + tr2() * .1).convertSRGBToLinear());
  });
  lf.customDepthMaterial = M.leafDepth; tr.castShadow = lf.castShadow = HIGH; lf.receiveShadow = HIGH; tr.receiveShadow = HIGH; scene.add(tr, lf);
}

