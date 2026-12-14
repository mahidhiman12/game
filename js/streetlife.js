'use strict';
// Metro Drive · Street life: scooters and motorcycles parked along the curb (instanced, so hundreds cost a few
// draw calls), handcarts and footpath clutter (merged into one mesh), and people walking on the footpaths.
const Life = (() => {
  const R = rng(611);
  // the kiosk, stairs and parking spot of a metro station
  const nearStation = (x, z) => METRO_STATIONS.some(s => x > s.x + 3 && x < s.x + 11 && z > s.z - 14 && z < s.z + 17);
  const add = (list, geo, x, y, z, c, ry) => { if (ry) geo.rotateY(ry); geo.translate(x, y, z); list.push(c ? tint(geo, col(c)) : geo); return geo; };
  const box = (sx, sy, sz) => new THREE.BoxGeometry(sx, sy, sz);
  // block sides: a point `t` metres along a side, `inset` metres from the road edge into the block (negative: onto the road)
  function sidePt(b, side, t, inset){
    if (side === 0) return [b.x0 + t, b.z0 + inset, Math.PI];
    if (side === 1) return [b.x0 + t, b.z1 - inset, 0];
    if (side === 2) return [b.x0 + inset, b.z0 + t, -Math.PI / 2];
    return [b.x1 - inset, b.z0 + t, Math.PI / 2];
  }

  // ---------------- parked two-wheelers ----------------
  const twoW = { scooter:[], moto:[] }, obs = [];
  function proto(kind){
    // local space: facing +z, wheels on the ground. Returns [geometry, material] parts.
    const P = [], body = std(0xffffff, .35, .35, { envMapIntensity:1.2 }), dark = vm(0x1b1b1b, .6), chrome = vm(0xa8acae, .25, .85), seat = vm(0x141414, .8);
    const wheel = (r, z) => { const g = new THREE.CylinderGeometry(r, r, .11, 14); g.rotateZ(Math.PI / 2); g.translate(0, r, z); P.push([g, M.tire]); const h = new THREE.CylinderGeometry(r * .45, r * .45, .12, 10); h.rotateZ(Math.PI / 2); h.translate(0, r, z); P.push([h, chrome]); };
    const bx = (sx, sy, sz, x, y, z, m) => { const g = box(sx, sy, sz); g.translate(x, y, z); P.push([g, m]); return g; };
    if (kind === 'scooter'){
      wheel(.23, .62); wheel(.23, -.6);
      bx(.6, .46, .88, 0, .58, -.24, body); bx(.42, .1, .55, 0, .3, .24, dark); bx(.5, .78, .14, 0, .72, .56, body);
      bx(.36, .12, .72, 0, .87, -.24, seat); bx(.66, .06, .06, 0, 1.12, .6, dark); bx(.2, .12, .07, 0, 1.03, .66, M.headlamp); bx(.16, .09, .05, 0, .66, -.69, M.taillamp);
      bx(.08, .5, .08, 0, .85, .62, dark);
    } else {
      wheel(.3, .7); wheel(.3, -.68);
      bx(.3, .3, .46, 0, .46, 0, M.darkMetal); bx(.34, .24, .5, 0, .86, .22, body); bx(.3, .1, .62, 0, .84, -.34, seat);
      bx(.06, .06, .9, .12, .38, -.25, chrome); bx(.72, .05, .05, 0, 1.08, .58, dark); bx(.18, .16, .1, 0, 1.0, .66, M.headlamp);
      bx(.06, .55, .06, 0, .78, .6, chrome); bx(.36, .08, .3, 0, .62, -.72, body); bx(.14, .08, .05, 0, .68, -.88, M.taillamp);
    }
    const by = new Map(); for (const [g, m] of P){ if (!by.has(m)) by.set(m, []); by.get(m).push(g); }
    return [...by].map(([m, list]) => [mergeGeos(list), m]);
  }
  function buildTwoWheelers(){
    if (!INDIA) return;
    const spots = [], pct = HIGH ? .5 : .32;
    for (const b of blocks){
      if (b.type !== 'build') continue;
      for (let side = 0; side < 4; side++){
        const S = side < 2 ? b.x1 - b.x0 : b.z1 - b.z0;
        if (R() > pct) continue;
        const n = 2 + (R() * 5 | 0); let t = 8 + R() * (S - 16 - n * .8);
        for (let k = 0; k < n && t < S - 8; k++, t += .72 + R() * .2){
          const [x, z, h] = sidePt(b, side, t, -1.0); if (nearMouth(x, z, 1.2)) continue;
          if (FLY && Math.abs(z - FLY.z) < FLY.half + .5 && x > FLY.xa - 1 && x < FLY.xb + 1) continue;   // not under the flyover ramps
          if (nearStation(x, z)) continue;
          spots.push({ x, z, h:h + (R() - .5) * .5, kind:R() < .62 ? 'scooter' : 'moto', color:[0xd8d8d8, 0x1a1a1a, 0xb3202a, 0x2a4f9a, 0x7a7d80, 0x4a6b3a, 0xe0d2b0, 0x8a1c2a][R() * 8 | 0] });
        }
      }
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), c = new THREE.Color();
    for (const kind of ['scooter', 'moto']){
      const list = spots.filter(s => s.kind === kind); if (!list.length) continue;
      for (const [geo, mat] of proto(kind)){
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((s, k) => { q.setFromAxisAngle(up, s.h); m4.compose(v.set(s.x, 0, s.z), q, one); im.setMatrixAt(k, m4); if (mat.color && mat.color.getHex() === 0xffffff && !mat.map) im.setColorAt(k, c.setHex(s.color).convertSRGBToLinear()); });
        im.castShadow = HIGH; im.receiveShadow = HIGH; im.frustumCulled = false; scene.add(im); twoW[kind].push(im);
      }
      list.forEach((s, k) => { s.k = k; obs.push(Object.assign(s, { v:0, offs:[-.55, .55], cr:.32, half:.95, life:true, on:true })); });
    }
  }
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  // hide the bikes that would sit on a parking spot, a stop or where the player starts
  function levelStart(){
    for (const p of peds) place(p, true);
    if (!obs.length) return;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    const keep = s => Math.hypot(s.x - player.x, s.z - player.z) > 12 && !goals.some(g => Math.hypot(g.x - s.x, g.z - s.z) < 18);
    for (const s of obs){
      const on = keep(s); if (on === s.on) continue; s.on = on;
      q.setFromAxisAngle(up, s.h); m4.compose(v.set(s.x, 0, s.z), q, one);
      for (const im of twoW[s.kind]){ im.setMatrixAt(s.k, on ? m4 : HIDE); im.instanceMatrix.needsUpdate = true; }
    }
    for (let k = fixedObs.length - 1; k >= 0; k--) if (fixedObs[k].life) fixedObs.splice(k, 1);
    for (const s of obs) if (s.on) fixedObs.push(s);
  }

  // ---------------- handcarts and footpath clutter (no collisions: you'd have to drive on the footpath) ----------------
  function buildClutter(){
    if (!INDIA) return;
    const L = [];
    const produce = [0xc0392b, 0x8e3b6e, 0xf1c40f, 0x3f8f3a, 0xe67e22, 0x6b8e23, 0xd35400];
    for (const b of blocks){
      if (b.type !== 'build') continue;
      for (let side = 0; side < 4; side++){
        const S = side < 2 ? b.x1 - b.x0 : b.z1 - b.z0;
        // a few things in front of the shops
        for (let k = 0; k < 3; k++){
          if (R() < .35) continue;
          const t = 4 + R() * (S - 8), [x, z, h] = sidePt(b, side, t, 1.3), r = R(); if (nearMouth(x, z, 1.2) || nearStation(x, z)) continue;
          if (r < .25){ for (let q = 0; q < 2 + (R() * 3 | 0); q++) add(L, box(.55, .32, .4), x + (R() - .5) * .3, .3 + .16 + q * .33, z + (R() - .5) * .3, [0x2e7d32, 0xc62828, 0x1565c0, 0x8d6e63][R() * 4 | 0], R()); }
          else if (r < .45){ for (let q = 0; q < 3; q++) add(L, new THREE.SphereGeometry(.3, 8, 6).scale(1, .75, .8), x + (q - 1) * .45, .3 + .22, z, [0xd7c8a0, 0xc2b280, 0xe0d5b8][R() * 3 | 0]); }
          else if (r < .58){ add(L, new THREE.CylinderGeometry(.17, .17, .62, 12), x, .3 + .31, z, 0xc0392b); add(L, new THREE.CylinderGeometry(.06, .06, .08, 8), x, .3 + .66, z, 0x555555); }
          else if (r < .7){ add(L, new THREE.CylinderGeometry(.3, .28, .85, 14), x, .3 + .42, z, 0x1f5fbf); }
          else if (r < .82){ // plastic chairs
            const c = [0xeeeeee, 0x2e7d32, 0xc62828][R() * 3 | 0];
            for (let q = 0; q < 2; q++){ const ox = (q - .5) * .7; add(L, box(.42, .05, .42), x + ox, .3 + .45, z, c, h); add(L, box(.42, .45, .05), x + ox - Math.sin(h) * .2, .3 + .7, z - Math.cos(h) * .2, c, h); for (const [lx, lz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) add(L, box(.04, .45, .04), x + ox + lx, .3 + .22, z + lz, c); }
          } else { // potted plants
            add(L, new THREE.CylinderGeometry(.2, .15, .35, 10), x, .3 + .17, z, 0xa0522d); add(L, new THREE.IcosahedronGeometry(.3, 1), x, .3 + .55, z, 0x3e7b2c);
          }
        }
        // a handcart with fruit and vegetables
        if (R() < .16){
          const t = 8 + R() * (S - 16), [x, z, h] = sidePt(b, side, t, .8), c0 = [x, z], along = (side < 2);
          if (!nearMouth(x, z, 2.2) && !nearStation(x, z)){
            const sx = along ? 1.7 : .9, sz = along ? .9 : 1.7;
            add(L, box(sx, .08, sz), c0[0], .3 + .82, c0[1], 0x7a5230); add(L, box(sx + .06, .14, .06), c0[0], .3 + .92, c0[1] + (along ? sz / 2 : 0), 0x6a4528); add(L, box(along ? .06 : sx + .06, .14, along ? sz + .06 : .06), c0[0] + (along ? 0 : sx / 2), .3 + .92, c0[1], 0x6a4528);
            for (const s of [-1, 1]){ const w = new THREE.CylinderGeometry(.32, .32, .05, 14); w.rotateZ(Math.PI / 2); if (!along) w.rotateY(Math.PI / 2); add(L, w, c0[0] + (along ? 0 : s * sx * .35), .3 + .32, c0[1] + (along ? s * sz * .42 : 0), 0x333333); }
            for (let q = 0; q < 26; q++){ const pc = produce[(q / 7 | 0) % produce.length], s2 = .07 + R() * .05; add(L, new THREE.SphereGeometry(s2, 7, 5), c0[0] + (R() - .5) * sx * .8, .3 + .9 + R() * .12, c0[1] + (R() - .5) * sz * .8, pc); }
            add(L, box(.03, 1.5, .03), c0[0], .3 + 1.6, c0[1], 0x555555); add(L, new THREE.ConeGeometry(1.0, .35, 10, 1, true), c0[0], .3 + 2.35, c0[1], [0x1565c0, 0xc62828, 0xf9a825][R() * 3 | 0]);
          }
        }
      }
      // garbage at one corner of some blocks, and a dog asleep in the shade
      if (R() < .35){
        const cx = (R() < .5 ? b.x0 + 1.1 : b.x1 - 1.1), cz = (R() < .5 ? b.z0 + 1.1 : b.z1 - 1.1);
        for (let q = 0; q < 9; q++) add(L, new THREE.IcosahedronGeometry(.16 + R() * .2, 0).scale(1, .55, 1), cx + (R() - .5) * 1.1, .3 + .06, cz + (R() - .5) * 1.1, [0x4a3b2a, 0x6d5a3e, 0x2f6fb0, 0xe8e8e8, 0xc0392b, 0x2e7d32, 0x222222][R() * 7 | 0]);
        add(L, new THREE.CylinderGeometry(.32, .28, .8, 12), cx + .6, .3 + .4, cz + .6, 0x2e7d32);
      }
      if (R() < .22){
        const sd = R() * 4 | 0, [x, z] = sidePt(b, sd, 6 + R() * ((sd < 2 ? b.x1 - b.x0 : b.z1 - b.z0) - 12), .9), dc = [0xb08850, 0x8a6a40, 0xd8c8a8, 0x3a2e24][R() * 4 | 0], a = R() * 6;
        add(L, box(.3, .22, .7), x, .3 + .11, z, dc, a); add(L, box(.2, .18, .24), x + Math.sin(a) * .42, .3 + .12, z + Math.cos(a) * .42, dc, a); add(L, box(.06, .06, .3), x - Math.sin(a) * .45, .3 + .05, z - Math.cos(a) * .45, dc, a);
      }
    }
    if (L.length){ const m = addMerged(L, IND.stallMat, true, true); }
  }

  // ---------------- pedestrians ----------------
  const walker = r => Human.make(r);
  const peds = [], NP = INDIA ? (HIGH ? 46 : 18) : (HIGH ? 26 : 10);
  function perim(b, t, inset){
    const x0 = b.x0 + inset, x1 = b.x1 - inset, z0 = b.z0 + inset, z1 = b.z1 - inset, Lx = x1 - x0, Lz = z1 - z0, T = 2 * (Lx + Lz); t = ((t % T) + T) % T;
    if (t < Lx) return [x0 + t, z0, Math.PI / 2];
    if (t < Lx + Lz) return [x1, z0 + t - Lx, 0];
    if (t < 2 * Lx + Lz) return [x1 - (t - Lx - Lz), z1, -Math.PI / 2];
    return [x0, z1 - (t - 2 * Lx - Lz), Math.PI];
  }
  function place(p, near){
    const cand = blocks.filter(b => { if (b.type !== 'build') return false; const d = Math.hypot((b.x0 + b.x1) / 2 - player.x, (b.z0 + b.z1) / 2 - player.z); return near ? d < 90 : d > 35 && d < 100; });
    const any = blocks.filter(b => b.type === 'build'); p.b = (cand.length ? cand : any)[R() * (cand.length || any.length) | 0];
    p.t = R() * 200; p.dir = R() < .5 ? 1 : -1; p.sp = .9 + R() * .6; p.idle = R() < .22; p.push = 0; p.ph = R() * 6;
  }
  function buildPeds(){ for (let k = 0; k < NP; k++){ const m = walker(R), p = { m }; place(p, true); scene.add(m); peds.push(p); } }
  function frame(dt){
    if (!peds.length) return;
    const fast = Math.abs(player.v) > 1;
    for (const p of peds){
      const [x0, z0] = perim(p.b, p.t, .8);
      if (Math.hypot(x0 - player.x, z0 - player.z) > 130){ place(p, false); continue; }
      if (!p.idle) p.t += p.dir * p.sp * dt;
      const [x, z, h] = perim(p.b, p.t, .8 + p.push), dp = Math.hypot(x - player.x, z - player.z);
      // step out of the way of a car on the footpath
      p.push = dp < 3.2 && fast ? Math.min(.7, p.push + dt * 3) : Math.max(0, p.push - dt * .5);
      const walk = !p.idle; if (walk) p.ph += dt * p.sp * 4.6;
      p.m.position.set(x, nearMouth(x, z, 0) ? 0 : .3, z);
      if (Math.hypot(x - camera.position.x, z - camera.position.z) < 70){ if (walk) Human.walk(p.m, p.ph, Math.min(1, p.sp)); else Human.idle(p.m, worldT); }
      p.m.rotation.y = p.idle ? h - Math.PI / 2 : h + (p.dir > 0 ? 0 : Math.PI);
    }
  }
  buildTwoWheelers(); buildClutter(); buildPeds();
  // a parked two-wheeler you ride off on (onfoot.js): gone from the kerb until the next level
  function take(s){
    s.on = false; for (const im of twoW[s.kind]){ im.setMatrixAt(s.k, HIDE); im.instanceMatrix.needsUpdate = true; }
    const i = fixedObs.indexOf(s); if (i >= 0) fixedObs.splice(i, 1);
  }
  return { frame, levelStart, take, bikes:obs, get count(){ return { peds:peds.length, bikes:obs.length }; } };
})();
