'use strict';
// Metro Drive · City layout and construction for Metro and Rang Nagar.
// =====================================================================
// city
// =====================================================================
// ---------------- Rang Nagar builders ----------------
const PASTELS = [0xf2b8c6,0x7fd1c7,0xf3d36b,0xb5e3b0,0xf4a259,0x9fc9ef,0xcde57a,0xf6c6a0,0xc7b8ea,0xeeeae2,0xb8b2a8,0x8fb2c9,0xe8a0a0,0xffe0a8];
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++){ a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function wire(list, x1, y1, z1, x2, y2, z2, sag){ let px = x1, py = y1, pz = z1; for (let k = 1; k <= 10; k++){ const t = k / 10, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = lerp(y1, y2, t) - sag * 4 * t * (1 - t); list.push(px, py, pz, x, y, z); px = x; py = y; pz = z; } }
function indiaHouse(IL, cr, x, z, bw, bd, h, floors, sd){
  const c = col(PASTELS[cr() * PASTELS.length | 0]);
  const up = []; facadePlanes(up, x, .3 + 3.6, z, bw, h - 3.6, bd, 6, 6.2, (cr() * 2 | 0) * .5);
  for (const g of up) IL.fac.push(tint(g, c));
  facadePlanes(IL.shop, x, .3, z, bw + .04, 3.6, bd + .04, 8, 3.6, (cr() * 4 | 0) * .25);
  boxAt(IL.bal, bw + .25, .6, bd + .25, x, .3 + h + .3, z);
  boxAt(IL.bal, bw + .3, .18, bd + .3, x, .3 + 3.6, z);
  const ax = sd.ax, out = sd.out, front = sd.fixed, along = ax === 'x' ? x : z, wAlong = ax === 'x' ? bw : bd;
  const sw = Math.min(wAlong * .86, 7.5), idx = cr() * 16 | 0, u0 = (idx % 2) * .5, v0 = 1 - ((idx >> 1) + 1) / 8;
  const sg = new THREE.PlaneGeometry(sw, .95), uv = sg.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * .5, v0 + uv.getY(k) / 8);
  sg.rotateY(ax === 'x' ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2));
  const so = front + out * .14; sg.translate(ax === 'x' ? along : so, .3 + 3.15, ax === 'x' ? so : along); IL.sign.push(sg);
  for (let f = 1; f < floors; f++){
    if (cr() > .5) continue;
    const bwid = Math.min(wAlong * (.45 + cr() * .3), 6), p = along + (cr() - .5) * (wAlong - bwid) * .8, y = .3 + 3.6 + (f - 1) * 3.1, dp = .95;
    if (ax === 'x'){ boxAt(IL.bal, bwid, .14, dp, p, y + .07, front + out * dp / 2); boxAt(IL.rail, bwid, .85, .05, p, y + .5, front + out * dp); boxAt(IL.rail, .05, .85, dp, p - bwid / 2, y + .5, front + out * dp / 2); boxAt(IL.rail, .05, .85, dp, p + bwid / 2, y + .5, front + out * dp / 2); }
    else { boxAt(IL.bal, dp, .14, bwid, front + out * dp / 2, y + .07, p); boxAt(IL.rail, .05, .85, bwid, front + out * dp, y + .5, p); boxAt(IL.rail, dp, .85, .05, front + out * dp / 2, y + .5, p - bwid / 2); boxAt(IL.rail, dp, .85, .05, front + out * dp / 2, y + .5, p + bwid / 2); }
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
  const S = b.x1 - b.x0;
  for (let k = 0; k < 2; k++){
    if (cr() < .35) continue;
    const sn = cr() * 4 | 0, t = 5 + cr() * (S - 10);
    const [x, z, ax] = sn === 0 ? [b.x0 + t, b.z0 + .95, 'x'] : sn === 1 ? [b.x0 + t, b.z1 - .95, 'x'] : sn === 2 ? [b.x0 + .95, b.z0 + t, 'z'] : [b.x1 - .95, b.z0 + t, 'z'];
    const tarp = col([0x2f6fd0, 0xe8641a, 0xc8282a, 0x2a9a5a][cr() * 4 | 0]), [lx, lz] = ax === 'x' ? [1.7, .75] : [.75, 1.7];
    const g1 = new THREE.BoxGeometry(lx, .95, lz); g1.translate(x, .3 + .475, z); IL.stall.push(tint(g1, col(0x8a5a33)));
    const g2 = new THREE.BoxGeometry(lx + .5, .06, lz + .6); g2.translate(x, .3 + 2.15, z); IL.stall.push(tint(g2, tarp));
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const g3 = new THREE.BoxGeometry(.05, 1.2, .05); g3.translate(x + px * lx / 2, .3 + 1.55, z + pz * lz / 2); IL.stall.push(tint(g3, col(0x9aa0a6))); }
    const g4 = new THREE.CylinderGeometry(.14, .16, .3, 10); g4.translate(x, .3 + 1.1, z); IL.stall.push(tint(g4, col(0xbababa)));
  }
}
function indiaCurb(b, IL, S){
  const n = Math.round(S), L = S / n;
  for (let k = 0; k < n; k++){
    const list = k % 2 ? IL.curbY : IL.curbK, p = b.x0 + (k + .5) * L, q = b.z0 + (k + .5) * L;
    boxAt(list, L, .34, .38, p, .17, b.z0 + .19); boxAt(list, L, .34, .38, p, .17, b.z1 - .19);
    if (k > 0 && k < n - 1){ boxAt(list, .38, .34, L, b.x0 + .19, .17, q); boxAt(list, .38, .34, L, b.x1 - .19, .17, q); }
  }
}
function indiaPark(b, cr, IL, S, cx, cz){
  boxAt(IL.wall, S - 1, .9, .25, cx, .3 + .45, b.z0 + .7); boxAt(IL.wall, S - 1, .9, .25, cx, .3 + .45, b.z1 - .7);
  boxAt(IL.wall, .25, .9, S - 1.4, b.x0 + .7, .3 + .45, cz); boxAt(IL.wall, .25, .9, S - 1.4, b.x1 - .7, .3 + .45, cz);
  for (let k = 0; k < 12; k++){ const t = 3 + cr() * (S - 6), e = cr() * 4; const q = [[b.x0 + 2.5 + e, b.z0 + t], [b.x1 - 2.5 - e, b.z0 + t], [b.x0 + t, b.z0 + 2.5 + e], [b.x0 + t, b.z1 - 2.5 - e]][k % 4]; treeSpots.push([q[0], q[1], 1.2 + cr() * 1.1]); }
}
function finishIndia(IL, cr){
  const am = (list, mat, cast) => addMerged(list, mat, cast, true);
  am(IL.fac, IND.facMat, true); am(IL.shop, IND.shopMat, true); am(IL.sign, IND.signMat, false); am(IL.bal, IND.concMat, true); am(IL.rail, IND.railMat, true);
  am(IL.tank, IND.tankMat, true); am(IL.curbY, IND.curbY, false); am(IL.curbK, IND.curbK, false); am(IL.wall, IND.wallMat, true); am(IL.stall, IND.stallMat, true);
  const edges = [], bumps = [], pots = [], poles = [], wires = [], boards = [], posts = [];
  const segs = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++){
    segs.push({ ax:0, c:j * P, s0:i * P + HALF, s1:(i + 1) * P - HALF, key:'h' + i + ',' + j });
    segs.push({ ax:1, c:j * P, s0:i * P + HALF, s1:(i + 1) * P - HALF, key:'v' + j + ',' + i });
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
      for (const a of [sg.s0 + 3, sg.s0 + 19, sg.s0 + 35, sg.s1 - 2]){ const [x, z] = pos(sg, a, side * (HALF + .9)); pts.push([x, z]); poles.push([x, z, sg.ax]); }
      for (let k = 0; k + 1 < pts.length; k++) for (const off of [-.6, -.2, .2, .6]){ const ox = sg.ax === 0 ? 0 : off, oz = sg.ax === 0 ? off : 0; wire(wires, pts[k][0] + ox, 8.4, pts[k][1] + oz, pts[k + 1][0] + ox, 8.4, pts[k + 1][1] + oz, .5 + cr() * .35); }
      for (let k = 0; k < pts.length; k++) if (cr() < .7){
        const across = cr() < .5 ? -side : side, along = (sg.ax === 0 ? pts[k][0] : pts[k][1]) + (cr() - .5) * 8, [x, z] = pos(sg, along, across * (HALF + 1.7));
        wire(wires, pts[k][0], 8.2, pts[k][1], x, 5 + cr() * 2.5, z, .35 + cr() * .3);
      }
    }
  }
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
const LOTS = [[1,1],[4,3],[2,5],[5,0]], PARKS = [[3,1],[0,4],[5,5]];
const has = (arr, i, j) => arr.some(a => a[0] === i && a[1] === j);
const blocks = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){
  const type = has(LOTS, i, j) ? 'lot' : has(PARKS, i, j) ? 'park' : 'build';
  blocks.push({ i, j, type, x0:i * P + HALF, x1:(i + 1) * P - HALF, z0:j * P + HALF, z1:(j + 1) * P - HALF, solid:type !== 'lot' });
}
const blockAt = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? null : blocks[i * N + j];
function flat(w, d, mat, x, y, z){ const m = new THREE.Mesh(G.mark, mat); m.scale.set(w, 1, d); m.position.set(x, y, z); m.receiveShadow = HIGH; scene.add(m); return m; }
flat(1800, 1800, M.grass, SIZE / 2, -0.06, SIZE / 2);
flat(SIZE + W, SIZE + W, M.road, SIZE / 2, 0, SIZE / 2);

const treeSpots = [], whiteMarks = [], yellowMarks = [], lots = [];
const qAlongX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), q0 = new THREE.Quaternion();
function mark(list, x, z, alongX, width, length, y){ list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y || .03, z), alongX ? qAlongX : q0, new THREE.Vector3(width, 1, length))); }
{
  const cr = rng(11);
  const L = { walk:[], park:[], curb:[], trim:[], gear:[], store:[], wall:[] }, F = facadeMats.map(() => []);
  const IL = INDIA ? { fac:[], shop:[], sign:[], bal:[], rail:[], tank:[], curbY:[], curbK:[], wall:[], stall:[], roofs:[] } : null;
  // perimeter barrier
  { const t = .7, len = SIZE + W + t * 2, c = SIZE / 2;
    for (const [x, z, w, d] of [[c, -HALF - t / 2, len, t],[c, SIZE + HALF + t / 2, len, t],[-HALF - t / 2, c, t, len],[SIZE + HALF + t / 2, c, t, len]]) boxAt(L.wall, w, .9, d, x, .45, z); }
  for (const b of blocks){
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, S = b.x1 - b.x0;
    if (b.type === 'lot'){
      flat(S, S, M.lot, cx, .015, cz);
      const lot = { block:b, spots:[] };
      for (const row of [-1, 1]) for (let col_ = 0; col_ < 13; col_++) lot.spots.push({ x:cx + (col_ - 6) * 3.2, z:cz + row * 3, row, col:col_, lot });
      for (const row of [-1, 1]) for (let k = 0; k <= 13; k++) mark(whiteMarks, cx + (k - 6.5) * 3.2, cz + row * 3, false, .15, 5.5, .05);
      mark(whiteMarks, cx, cz, true, .15, 13 * 3.2, .05);
      lots.push(lot); continue;
    }
    boxAt(b.type === 'park' ? L.park : L.walk, S, .3, S, cx, .15, cz);
    if (INDIA) indiaCurb(b, IL, S); else {
    boxAt(L.curb, S, .34, .38, cx, .17, b.z0 + .19); boxAt(L.curb, S, .34, .38, cx, .17, b.z1 - .19);
    boxAt(L.curb, .38, .34, S - .76, b.x0 + .19, .17, cz); boxAt(L.curb, .38, .34, S - .76, b.x1 - .19, .17, cz);
    }
    if (b.type === 'park' && INDIA){ indiaPark(b, cr, IL, S, cx, cz); continue; }
    if (b.type === 'park'){ for (let k = 0; k < 24; k++) treeSpots.push([b.x0 + 4 + cr() * (S - 8), b.z0 + 4 + cr() * (S - 8), .85 + cr() * .6]); continue; }
    if (INDIA){ indiaBuildings(b, cr, IL); indiaStalls(b, cr, IL); } else {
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
    for (let t = 6; t < S - 4; t += 11){
      if (cr() < .45) treeSpots.push([b.x0 + t, b.z0 + 1.5, .62]);
      if (cr() < .45) treeSpots.push([b.x0 + t, b.z1 - 1.5, .62]);
      if (cr() < .45) treeSpots.push([b.x0 + 1.5, b.z0 + t, .62]);
      if (cr() < .45) treeSpots.push([b.x1 - 1.5, b.z0 + t, .62]);
    }
  }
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
    for (let t = s + 5.5; t < e - 4; t += INDIA ? 7 : 5){ mark(INDIA ? whiteMarks : yellowMarks, t, j * P, true, .2, 2.6); mark(INDIA ? whiteMarks : yellowMarks, j * P, t, false, .2, 2.6); }
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (const [dx, dz] of DIRS){
    const ni = i + dx, nj = j + dz; if (ni < 0 || nj < 0 || ni > N || nj > N) continue;
    const px = i * P + dx * (HALF + 1.6), pz = j * P + dz * (HALF + 1.6);
    for (let o = -HALF + 1.2; o <= HALF - 1.2; o += 1.3){ if (dx) mark(whiteMarks, px, pz + o, true, .6, 2.6); else mark(whiteMarks, px + o, pz, false, .6, 2.6); }
  }
  for (const [list, mat] of [[whiteMarks, M.white], [yellowMarks, M.yellow]]){
    const im = new THREE.InstancedMesh(G.mark, mat, list.length); list.forEach((m, k) => im.setMatrixAt(k, m)); im.receiveShadow = HIGH; scene.add(im);
  }
  // trees
  const trunkG = new THREE.CylinderGeometry(.14, .24, 2.6, 7); trunkG.translate(0, 1.3, 0);
  const blobs = [];
  for (const [x, y, z, s] of [[0, 3.6, 0, 1.6], [.75, 3.0, .35, 1.15], [-.65, 3.1, -.45, 1.2], [.1, 4.5, .1, 1.05], [-.3, 3.4, .7, 1.0]]){
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++){ const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k); const f = 1 + ((Math.sin(X * 12.9 + Y * 78.2 + Z * 37.7) * 43758.5453) % 1) * .22; p.setXYZ(k, X * f, Y * f, Z * f); }
    g.scale(s, s * .88, s); g.translate(x, y, z); blobs.push(g);
  }
  const leafG = creaseNormals(mergeGeos(blobs), 75);
  const tr = new THREE.InstancedMesh(trunkG, M.trunk, treeSpots.length), lf = new THREE.InstancedMesh(leafG, M.leaf, treeSpots.length);
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Color(), tr2 = rng(41);
  treeSpots.forEach(([x, z, sc, y], k) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * 1.7);
    m4.compose(v.set(x, y ?? .3, z), q, s.set(sc, sc * (.9 + tr2() * .25), sc)); tr.setMatrixAt(k, m4); lf.setMatrixAt(k, m4);
    lf.setColorAt(k, c.setHSL(.24 + tr2() * .07, .42 + tr2() * .2, .2 + tr2() * .1).convertSRGBToLinear());
  });
  tr.castShadow = lf.castShadow = HIGH; lf.receiveShadow = HIGH; scene.add(tr, lf);
}

