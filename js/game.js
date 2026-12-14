'use strict';
// Metro Drive · Game state, driving physics, collisions and level setup.
// =====================================================================
// game state & physics
// =====================================================================
let reds = 0, wasInside = false, hintCool = 0, lastGearShown = '', busPax = 0, busTotal = 0, lastGas = 0, fines = 0, chTimer = 0;
let drive = car();
let state = 'menu', curLevel = 0, goals = [], gi = 0, timeLeft = 0, hits = 0, damage = 0, fuel = null, parkHold = 0, hitCool = 0, countT = 0, lastCount = 0, routePath = [], routeT = 0;
const cam = { mode:0, x:0, y:10, z:0, shake:0, orbit:0 };
function circ(o, k){ const of = o.offs || OFFS; return [o.x + Math.sin(o.h) * of[k], o.z + Math.cos(o.h) * of[k]]; }
const GEARS = ['P','R','N','D'];
function shiftTo(g){
  if (g === player.gear || (state !== 'play' && state !== 'countdown')) return;
  const v = player.v;
  if ((g === 'P' && Math.abs(v) > 1) || (g === 'R' && v > 1) || (g === 'D' && v < -1)){ toast('Stop before shifting to ' + g, 'bad', 1100); Sound.tone(110, .25, 'sawtooth', .07); return; }
  player.gear = g; Sound.tone(g === 'P' ? 300 : 700, .06, 'square', .05);
}
const shiftBy = d => shiftTo(GEARS[clamp(GEARS.indexOf(player.gear) + d, 0, 3)]);
function updatePlayer(dt){
  const p = player, C = Cheats.on.nitro ? Cheats.nitro(drive) : drive, w = WX[curWx];
  let gas = state === 'play' ? input.gas : 0;
  // the handbrake brakes the rear wheels only: about half as hard as the pedal
  const brk = state === 'result' ? 0 : input.brake ? 1 : input.hb ? .45 : 0;
  if (fuel !== null && fuel <= 0) gas = 0;
  const grip = C.grip * w.grip, dir = p.gear === 'D' ? 1 : p.gear === 'R' ? -1 : 0;
  if (p.gear === 'P') p.v = approach(p.v, 0, 25 * dt);
  else {
    let v = p.v;
    if (gas && dir){ const vd = v * dir, maxv = dir > 0 ? C.top : MAXREV; v += dir * C.acc * (dir > 0 ? 1 : .8) * Math.min(1, .7 + .3 * grip) * (1 - Math.max(0, vd) / maxv) * dt; }
    const resist = (brk ? brk * C.brake * Math.min(1, .48 + .52 * grip) : 0) + .55 + (C.drag ?? DRAG) * v * v;
    v = v > 0 ? Math.max(0, v - resist * dt) : Math.min(0, v + resist * dt);
    p.v = v;
  }
  const sp = Math.abs(p.v);
  if (C.ev){ p.sub = 0; p.rpm = 800 + sp * 160; }
  else if (dir > 0){ const gk = Math.max(1, realTop(C) / 22), b = [0, 5, 10, 15, 20, 26].map(x => x * gk); let g = 1; while (g < 5 && sp > b[g]) g++; p.sub = g; p.rpm = (g === 1 ? 900 : 1500) + clamp((sp - b[g - 1]) / (b[g] - b[g - 1]), 0, 1) * 4200 * (gas ? 1 : .8); }
  else if (dir < 0){ p.sub = 0; p.rpm = 900 + sp / MAXREV * 3800; }
  else { p.sub = 0; p.rpm = approach(p.rpm || 800, gas ? 5600 : 800, (gas ? 9000 : 6000) * dt); }
  if (hintCool > 0) hintCool -= dt;
  if (gas && !dir && state === 'play' && hintCool <= 0){ toast(p.gear === 'P' ? 'In P. Shift to D to drive (E key or D button)' : 'In N. Shift to D or R', 'info', 1800); hintCool = 3; }
  // steering: more lock than before, and it fades less with speed, so the car turns tighter
  const maxSteer = .7 * C.steer / (1 + sp / 22), delta = input.steer * maxSteer;
  let yaw = -(p.v / (p.wb || WB)) * Math.tan(delta);
  const lim = 13 * grip / Math.max(sp, 2), want = yaw;
  p.skid = 0;
  // drifting: the handbrake (Space) or a hard turn at speed breaks the rear loose. Then the car can point one way
  // and travel another (p.vh, its travel heading); grip slowly pulls the two back together. Steer into the slide
  // to hold it, countersteer or let go to catch it. Off the drift, travel heading and heading are the same.
  const canDrift = (p.kind === 'car' || p.kind === 'auto') && drive !== BUS_STATS && !p.fly && p.v > 0;
  const hb = !!input.hb && state === 'play';
  if (!canDrift) p.drift = false;
  else if (!p.drift && ((hb && sp > 6) || (sp > 13 && Math.abs(input.steer) > .85 && Math.abs(want) > lim * 1.25 && gas))){ p.drift = true; p.vh = p.h; }
  if (p.drift){
    // the rear is loose: the nose swings further than the front wheels alone would take it, up to a limit
    yaw = clamp(want, -1.3, 1.3);
    if (hb) yaw += Math.sign(want) * .5 * Math.min(1, sp / 12);   // a handbrake flick throws the tail out harder
    p.h += yaw * dt;
    let slip = Math.atan2(Math.sin(p.h - p.vh), Math.cos(p.h - p.vh));
    // grip pulls the travel direction round to where the car points: slowly in a drift, faster off the power
    const pull = (hb ? .8 : gas ? 2.6 : 4.2) * grip;
    p.vh += slip * Math.min(1, pull * dt);
    slip = Math.atan2(Math.sin(p.h - p.vh), Math.cos(p.h - p.vh));
    if (Math.abs(slip) > 1.15){ p.vh = p.h - Math.sign(slip) * 1.15; slip = Math.sign(slip) * 1.15; }   // no more than about 65 degrees sideways
    // sliding scrubs speed off (more with the handbrake on)
    p.v = Math.max(0, p.v - Math.abs(Math.sin(slip)) * 5.5 * dt);
    p.slip = slip;
    p.skid = Math.min(1, Math.abs(slip) / .45) * Math.min(1, sp / 6);
    // caught it: travelling where it points again
    if ((Math.abs(slip) < .06 && !hb && Math.abs(want) < lim * 1.1) || sp < 3){ p.drift = false; p.vh = p.h; }
    p.x += Math.sin(p.vh) * p.v * dt; p.z += Math.cos(p.vh) * p.v * dt;
  } else {
    if (Math.abs(yaw) > lim){ p.skid = Math.min(1, (Math.abs(yaw) / lim - 1) * 2) * Math.min(1, sp / 8); yaw = Math.sign(yaw) * lim; }
    p.h += yaw * dt; p.vh = p.h; p.slip = 0;
    p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt;
  }
  if (brk && sp > 7 && grip < .8) p.skid = Math.max(p.skid, .55);
  p.yaw = yaw;
  p.steerVis = delta; p.braking = !!brk && state !== 'result';
  if (fuel !== null && state === 'play') fuel = Math.max(0, fuel - (Math.abs(p.v * dt) * (.05 + .1 * (p.v / C.top) ** 2) + gas * dt * .35) * C.fuel);
  return gas;
}
// on or off the flyover: you get onto it only at the foot of a ramp, and off it only past the other end
function flyTick(dt){
  const p = player; if (!FLY || Foot.on){ p.fy = p.fy || 0; return; }
  const inZ = Math.abs(p.z - FLY.z) < FLY.half, inX = p.x > FLY.xa && p.x < FLY.xb;
  if (!p.fly && inZ && inX && flyH(p.x) < .6) p.fly = true;
  if (p.fly && !inX) p.fly = false;
  p.fy = p.fly ? flyH(p.x) : 0;
  // the ramps pull at you a little: slower going up, faster coming down
  if (p.fly && state === 'play') p.v -= 9.8 * .45 * flySlope(p.x) * Math.sin(p.h) * dt;
}
function collide(){
  const p = player, fx = Math.sin(p.h), fz = Math.cos(p.h);
  let pow = 0, hitWhat = null;
  const wallHit = (nx, nz) => { const dn = fx * nx + fz * nz, into = -dn * p.v; if (into > 0) p.v *= (1 - .85 * Math.abs(dn)); return Math.max(0, into); };
  const pc = p.cr || CR, po = p.offs || OFFS;
  const fly = !!p.fly;
  for (let k = 0; k < po.length; k++){
    let [cx, cz] = circ(p, k);
    // up on the flyover only the crash barriers along its edges matter
    if (fly){
      const lim = FLY.half - .35 - pc, dz = cz - FLY.z;
      if (dz > lim){ p.z -= dz - lim; pow = Math.max(pow, wallHit(0, -1)); }
      else if (dz < -lim){ p.z += -lim - dz; pow = Math.max(pow, wallHit(0, 1)); }
      continue;
    }
    // down below: the flyover's piers, and the solid ends of its ramps
    if (FLY && Math.abs(cz - FLY.z) < FLY.half + pc){
      for (const x of FLY.piers){
        const qx = clamp(cx, x - .7, x + .7), qz = clamp(cz, FLY.z - 1.5, FLY.z + 1.5), dx = cx - qx, dz = cz - qz, d = Math.hypot(dx, dz);
        if (d >= pc) continue;
        const nx = d > 1e-6 ? dx / d : Math.sign(cx - x) || 1, nz = d > 1e-6 ? dz / d : 0, push = pc - d;
        p.x += nx * push; p.z += nz * push; cx += nx * push; cz += nz * push; pow = Math.max(pow, wallHit(nx, nz));
      }
      if (Math.abs(cz - FLY.z) < FLY.half && flyH(cx) > 1){
        if (cx < (FLY.xa + FLY.xb) / 2){ const t = FLY.xa + FLY.RL + pc - cx; p.x += t; cx += t; pow = Math.max(pow, wallHit(1, 0)); }
        else { const t = cx - (FLY.xb - FLY.RL - pc); p.x -= t; cx -= t; pow = Math.max(pow, wallHit(-1, 0)); }
      }
    }
    const bi = Math.floor(cx / P), bj = Math.floor(cz / P), seenB = [];
    for (let i = bi - 1; i <= bi + 1; i++) for (let j = bj - 1; j <= bj + 1; j++){
      const bk = blockAt(i, j); if (!bk || !bk.solid || seenB.includes(bk)) continue; seenB.push(bk);
      // a mohalla is several solid pieces with galis between them
      for (const b of solidRects(bk)){
      if (cx < b.x0 - pc || cx > b.x1 + pc || cz < b.z0 - pc || cz > b.z1 + pc) continue;
      const qx = clamp(cx, b.x0, b.x1), qz = clamp(cz, b.z0, b.z1), dx = cx - qx, dz = cz - qz, d2 = dx * dx + dz * dz;
      if (d2 >= pc * pc) continue;
      let nx, nz, push;
      if (d2 < 1e-8){ const pen = [[cx - b.x0, -1, 0],[b.x1 - cx, 1, 0],[cz - b.z0, 0, -1],[b.z1 - cz, 0, 1]].sort((u, w) => u[0] - w[0])[0]; nx = pen[1]; nz = pen[2]; push = pen[0] + pc; }
      else { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; push = pc - d; }
      p.x += nx * push; p.z += nz * push; cx += nx * push; cz += nz * push;
      // clipping the corner of a building (a gali mouth, a turn): glance off it and swing the nose past it
      // instead of stopping dead, so turning into a narrow lane doesn't pin the car against the corner
      const corner = d2 >= 1e-8 && (qx === b.x0 || qx === b.x1) && (qz === b.z0 || qz === b.z1);
      if (corner && Math.abs(p.v) > .3){
        const sg = Math.sign(p.v), dn = (fx * nx + fz * nz) * sg;
        if (dn < 0){
          let tx = -nz, tz = nx; if ((tx * fx + tz * fz) * sg < 0){ tx = -tx; tz = -tz; }
          let da = Math.atan2(tx * sg, tz * sg) - p.h; da = Math.atan2(Math.sin(da), Math.cos(da));
          p.h += clamp(da, -.06, .06); p.v *= 1 - .18 * -dn;
          pow = Math.max(pow, -dn * Math.abs(p.v) * .5);
        }
      } else pow = Math.max(pow, wallHit(nx, nz));
      }
    }
    // raised medians and metro columns on the main roads: a kerb you scrape along, not a wall you stop dead on
    for (const b of MEDIANS){
      if (cx < b.x0 - pc || cx > b.x1 + pc || cz < b.z0 - pc || cz > b.z1 + pc) continue;
      const qx = clamp(cx, b.x0, b.x1), qz = clamp(cz, b.z0, b.z1), dx = cx - qx, dz = cz - qz, d2 = dx * dx + dz * dz;
      if (d2 >= pc * pc) continue;
      let nx, nz, push;
      if (d2 < 1e-8){ const pen = [[cx - b.x0, -1, 0],[b.x1 - cx, 1, 0],[cz - b.z0, 0, -1],[b.z1 - cz, 0, 1]].sort((u, w) => u[0] - w[0])[0]; nx = pen[1]; nz = pen[2]; push = pen[0] + pc; }
      else { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; push = pc - d; }
      p.x += nx * push; p.z += nz * push; cx += nx * push; cz += nz * push;
      pow = Math.max(pow, wallHit(nx, nz) * .6);
    }
    // gol chakkar islands
    for (const [i, j] of ROUNDABOUTS){
      const dx = cx - i * P, dz = cz - j * P, d = Math.hypot(dx, dz), rr = RB_ISLAND + .15 + pc;
      if (d >= rr || d < 1e-5) continue;
      const nx = dx / d, nz = dz / d, push = rr - d; p.x += nx * push; p.z += nz * push; cx += nx * push; cz += nz * push;
      pow = Math.max(pow, wallHit(nx, nz) * .6);
    }
    const lo = -HALF + pc, hi = SIZE + HALF - pc;
    if (cx < lo){ p.x += lo - cx; pow = Math.max(pow, wallHit(1, 0)); }
    if (cx > hi){ p.x -= cx - hi; pow = Math.max(pow, wallHit(-1, 0)); }
    if (cz < lo){ p.z += lo - cz; pow = Math.max(pow, wallHit(0, 1)); }
    if (cz > hi){ p.z -= cz - hi; pow = Math.max(pow, wallHit(0, -1)); }
  }
  // Bhoot Mode (a cheat): drive through everything except walls
  for (const list of Cheats.on.bhoot ? [] : [traffic, parked, cows, policeObs, fixedObs, Bazaar.obs, MP.obstacles, jamObs, Roam.obs]) for (const o of list){
    if (Math.abs((o.fy || 0) - (p.fy || 0)) > 2 || (fly && list !== traffic)) continue;   // a different level
    const oo = o.offs || OFFS, ocr = o.cr || CR, reach = 4 + (o.half || 2.1);
    if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 > reach * reach) continue;
    for (let a = 0; a < po.length; a++) for (let b = 0; b < oo.length; b++){
      const [ax, az] = circ(p, a), bx = o.x + Math.sin(o.h) * oo[b], bz = o.z + Math.cos(o.h) * oo[b];
      const dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz);
      if (d >= pc + ocr || d < 1e-5) continue;
      if (o.cow) hitWhat = 'cow'; if (o.cop) hitWhat = 'cop'; if (o.remoteId) MP.bump(o.remoteId);
      const nx = dx / d, nz = dz / d, push = pc + ocr - d;
      p.x += nx * push; p.z += nz * push;
      const rel = -((fx * p.v - Math.sin(o.h) * o.v) * nx + (fz * p.v - Math.cos(o.h) * o.v) * nz);
      if (rel > 0) p.v *= .45;
      pow = Math.max(pow, rel);
      if (o.traffic) o.stun = 2.5;
    }
  }
  if (pow > 1.4) registerHit(pow, hitWhat);
}
function registerHit(pow, what){
  if (hitCool > 0 || state !== 'play') return;
  hitCool = .7; hits++;
  const add = clamp(pow * 4, 4, 40) * drive.armor;
  damage = Math.min(100, damage + add);
  cam.shake = clamp(pow / 10, .15, .6);
  Sound.crash(pow);
  const L = LEVELS[curLevel];
  Desi.onHit(what);
  if (what === 'cop') issueChallan(police ? police.b : [1, 1], 'Hitting a police officer', 300, true);
  if (L.test){ testDeduct(15, what === 'cow' ? 'You hit a cow' : what === 'cop' ? 'You hit a police officer' : 'You hit something'); if (state !== 'play') return; }
  if (L.fragile) return finish(false, cargoRuined(L));
  if (L.noCrash) return finish(false, what === 'cow' ? 'You hit a cow. This job needs a clean run.' : 'You bumped into something. This job needs a clean run.');
  if (damage >= 100){ if (L.roam) return Roam.wreck(); return finish(false, 'The car is wrecked.'); }
  if (L.maxHits){ if (hits >= L.maxHits) return finish(false, L.hitMsg || 'Too many bumps.'); toast('Careful! Bump ' + hits + ' of ' + L.maxHits, 'bad', 1500); return; }
  if (L.comfort && damage >= 50) return finish(false, 'Passengers complained about the rough ride.');
  if (what !== 'cop') toast((what === 'cow' ? 'You hit a cow! +' : 'Bump! +') + Math.round(add) + '% damage', 'bad');
}

// =====================================================================
// levels
// =====================================================================
function startLevel(idx){
  curLevel = idx; const L = LEVELS[idx], r = rng(1000 + idx * 77);
  const veh = L.vehicle || null, tag = save.car + '/' + save.paint + '/' + (veh || '');
  drive = veh === 'bus' ? BUS_STATS : veh === 'auto' ? carById('auto') : car();
  if (player.mesh.userData.carId !== tag){ buildPlayerCar(save.car, save.paint, veh); player.mesh.userData.carId = tag; }
  const st = randomLane(r);
  const s0 = 8 + (MP.active ? MP.slot : 0) * 7; player.fly = false; player.fy = 0; player.x = st.lg.sx + st.lg.dx * s0; player.z = st.lg.sz + st.lg.dz * s0; player.h = Math.atan2(st.lg.dx, st.lg.dz);
  player.v = 0; player.bob = 0; player.gear = 'P'; player.rpm = 800; input.steer = 0; touch.wheelAngle = 0; player.mesh.visible = true;
  goals = []; let px = player.x, pz = player.z;
  clearParked();
  const addParked = (x, z, h) => { const o = { x, z, h, v:0, body:TRAFFIC_BODIES[Math.floor(r() * TRAFFIC_BODIES.length)], col:TRAFFIC_COLORS[Math.floor(r() * TRAFFIC_COLORS.length)] }; o.mesh = makeCar({ body:o.body, color:o.col, kind:'parked' }); o.mesh.position.set(x, 0, z); o.mesh.rotation.y = h; scene.add(o.mesh); parked.push(o); };
  for (const kind of L.goals){
    if (kind === 'cp' || kind === 'far'){
      // 'far' is a long leg across the city, for the reach-on-time jaam missions
      const [lo, hi] = kind === 'far' ? [6 * P, 11 * P] : [2.3 * P, 4.2 * P];
      let best = null;
      for (let t = 0; t < 400; t++){
        const ln = randomLane(r), lg = ln.lg, x = lg.sx + lg.dx * lg.len / 2, z = lg.sz + lg.dz * lg.len / 2, d = Math.abs(x - px) + Math.abs(z - pz);
        best = { kind:'cp', x, z }; if (d >= lo && d <= hi) break;
      }
      goals.push(best); px = best.x; pz = best.z;
    } else if (kind === 'parallel'){
      let ln;
      for (let t = 0; t < 400; t++){
        ln = randomLane(r); const lg = ln.lg, mx = lg.sx + lg.dx * lg.len / 2, mz = lg.sz + lg.dz * lg.len / 2;
        const b = blockAt(Math.floor((mx + lg.rx * SIDE * (HALF + 3)) / P), Math.floor((mz + lg.rz * SIDE * (HALF + 3)) / P)), d = Math.abs(mx - px) + Math.abs(mz - pz);
        if (b && b.solid && d >= 2 * P && d <= 4.5 * P) break;
      }
      const lg = ln.lg, h = Math.atan2(lg.dx, lg.dz), gap = L.gap || 7;
      const cx = lg.sx + lg.dx * lg.len / 2 + lg.rx * 2.2 * SIDE, cz = lg.sz + lg.dz * lg.len / 2 + lg.rz * 2.2 * SIDE;
      goals.push({ kind:'park', style:'parallel', x:cx, z:cz, h, w:2.4, l:gap, tolLat:.45, tolLon:Math.max(.35, (gap - 4.4) / 2), tolAng:.12, dirReq:false, rx:cx, rz:cz });
      for (const sg of [-1, 1]){ const off = gap / 2 + 2.25; addParked(cx + lg.dx * off * sg, cz + lg.dz * off * sg, h); if (r() < .7) addParked(cx + lg.dx * (off + 5.6) * sg, cz + lg.dz * (off + 5.6) * sg, h); }
      px = cx; pz = cz;
    } else if (kind === 'stop' || kind === 'stand'){
      let ln;
      for (let t = 0; t < 400; t++){
        ln = randomLane(r); const lg = ln.lg, mx = lg.sx + lg.dx * lg.len / 2, mz = lg.sz + lg.dz * lg.len / 2;
        const b = blockAt(Math.floor((mx + lg.rx * SIDE * (HALF + 3)) / P), Math.floor((mz + lg.rz * SIDE * (HALF + 3)) / P)), d = Math.abs(mx - px) + Math.abs(mz - pz);
        if (b && b.type === 'build' && d >= 1.6 * P && d <= 4 * P && !goals.some(q => Math.hypot(q.x - mx, q.z - mz) < 40)) break;
      }
      const lg = ln.lg, h = Math.atan2(lg.dx, lg.dz), mx = lg.sx + lg.dx * lg.len / 2, mz = lg.sz + lg.dz * lg.len / 2;
      const cx = mx + lg.rx * SIDE * 1.2, cz = mz + lg.rz * SIDE * 1.2;
      goals.push({ kind:'stop', final:kind === 'stand', x:cx, z:cz, h, w:3.4, l:12, tolLat:1.8, tolLon:3.8, lg, mx, mz, pax:kind === 'stand' ? 0 : 3 + (r() * 5 | 0), hold:0, bt:0, boarding:false, people:[], rx:cx, rz:cz });
      px = cx; pz = cz;
    } else if (kind === 'hunt'){
      const hs = Desi.huntSpot(r, px, pz); goals.push(hs); px = hs.x; pz = hs.z;
    } else {
      let lot = lots[0];
      for (let t = 0; t < 50; t++){ lot = lots[Math.floor(r() * lots.length)]; const b = lot.block; if (Math.abs((b.x0 + b.x1) / 2 - px) + Math.abs((b.z0 + b.z1) / 2 - pz) > 1.6 * P) break; }
      const spot = lot.spots[Math.floor(r() * 2) * 13 + 2 + Math.floor(r() * 9)], back = kind === 'backin';
      goals.push({ kind:'park', style:back ? 'backin' : 'lot', x:spot.x, z:spot.z, h:back ? (spot.row < 0 ? Math.PI : 0) : 0, w:3, l:5.5, tolLat:.55, tolLon:.75, tolAng:back ? .2 : .15, dirReq:back, spot, lot, rx:(lot.block.x0 + lot.block.x1) / 2, rz:(lot.block.z0 + lot.block.z1) / 2 });
      px = spot.x; pz = spot.z;
    }
  }
  for (const lot of lots){
    const tg = goals.find(g => g.lot === lot);
    for (const s of lot.spots){
      if (tg && s === tg.spot) continue;
      const near = tg && s.row === tg.spot.row && Math.abs(s.col - tg.spot.col) === 1;
      if ((near && L.tight) || r() < (tg ? (L.fill ?? .4) : .35)) addParked(s.x, s.z, (r() < .5 ? 0 : Math.PI) + (r() - .5) * .06);
    }
  }
  buildStops(r); busPax = 0; busTotal = 0;
  clearCows(); if (INDIA) spawnCows(crowd(L.cows || 6), r);
  spawnTraffic(crowd(L.traffic), player.x, player.z);
  followTarget = null;
  if (L.follow){ followTarget = addTarget(st, 30); goals = [{ kind:'follow', x:followTarget.x, z:followTarget.z }]; }
  setEnvironment(L.tod || 'day', L.wx || 'clear');
  reds = 0; fines = 0; wasInside = true; lineMem = null; hintCool = 0;
  Metro.reset(); Desi.levelStart(L, r); Roam.levelStart(L); Cheats.levelStart();
  clearPolice(); policeCool = 6 + Math.random() * 6; policeCount = 0; policeTry = ''; lastCheckHits = 0; $('police').classList.add('hidden');
  testScore = 100; overT = 0; legLeft = L.legTime || 0; lostT = 0; $('challan').classList.add('hidden'); $('challan').classList.remove('show');
  gi = 0; timeLeft = L.time; hits = 0; damage = 0; fuel = L.fuel ?? null; parkHold = 0; hitCool = 0; routeT = 0;
  countT = 3; lastCount = 4; state = 'countdown';
  cam.x = player.x - Math.sin(player.h) * 9; cam.z = player.z - Math.cos(player.h) * 9; cam.y = 4;
  $('mName').textContent = L.name;
  $('mWx').textContent = TOD_LABEL[L.tod || 'day'] + ' · ' + WX[L.wx || 'clear'].label;
  $('fuelWrap').classList.toggle('hidden', fuel === null); $('fuelLabel').textContent = drive.ev ? 'CHARGE' : 'FUEL';
  renderSteps(); showGoal(); updateRoute();
  $('pDesc').textContent = L.desc;
  for (const id of ['menu','result','pauseOv','shop','mp']) $(id).classList.add('hidden');
  $('hud').classList.remove('hidden'); $('count').classList.remove('hidden');
  toast(L.desc, 'info', 2600);
}
function renderSteps(){ $('mSteps').innerHTML = goals.map((g, k) => `<i class="${k < gi ? 'done' : k === gi ? 'now' : ''}"></i>`).join(''); }
function showGoal(){
  const g = goals[gi];
  beacon.visible = !!g && !g.hidden; bay.visible = !!g && (g.kind === 'park' || g.kind === 'stop');
  if (!g){ bayArrow.visible = false; return; }
  beacon.position.set(g.x, 0, g.z);
  const s = g.kind === 'park' || g.kind === 'follow' ? .55 : 1; beacon.scale.set(s, g.kind === 'park' ? .6 : 1, s);
  bayArrow.visible = g.kind === 'park' && g.dirReq;
  if (g.kind === 'park' || g.kind === 'stop'){ bay.position.set(g.x, .07, g.z); bay.scale.set(g.w, 1, g.l); bay.rotation.y = g.h; bayMat.color.setHex(0xf6b42c); bayArrow.position.set(g.x, .09, g.z); bayArrow.rotation.y = g.h; }
}
function completeGoal(){
  gi++; renderSteps(); Sound.chime(); legLeft = LEVELS[curLevel].legTime || 0;
  const gt = Desi.onGoal(goals[gi - 1]);
  if (gi >= goals.length) return finish(true);
  toast(gt || (goals[gi - 1].kind === 'cp' ? 'Checkpoint!' : goals[gi - 1].kind === 'stop' ? 'All aboard! Next stop' : 'Parked!'), 'good');
  showGoal(); routeT = 0;
}
function finish(ok, reason){
  if (state === 'result') return;
  const L = LEVELS[curLevel];
  state = 'result'; $('parkMeter').classList.add('hidden'); $('count').classList.add('hidden'); Sound.skid(0);
  Desi.onFinish(ok, L);
  let stars = 0, coins = 0, dov = {};
  if (ok){
    stars = 1 + (timeLeft / L.time > .3 ? 1 : 0) + ((fuel !== null ? fuel / L.fuel > .2 : hits === 0 && reds === 0) ? 1 : 0);
    if (L.test) stars = testScore >= 95 ? 3 : testScore >= 85 ? 2 : 1;
    if (L.follow) stars = 1 + (hits === 0 ? 1 : 0) + (reds === 0 ? 1 : 0);
    coins = 30 + stars * 40 + (L.wx === 'rain' || L.wx === 'storm' || L.wx === 'fog' ? 30 : 0) + (L.tod === 'night' ? 20 : 0) + (L.vehicle === 'bus' ? busTotal * 5 : 0);
    dov = Desi.result(true, L, stars, coins) || {}; if (dov.stars != null) stars = dov.stars; if (dov.coins != null) coins = dov.coins;
    prog().stars[curLevel] = Math.max(prog().stars[curLevel] || 0, stars);
    if (L.unlockAt == null) prog().unlocked = Math.max(prog().unlocked, Math.min(BASE_LEVELS, curLevel + 2));
    save.coins += coins; persist();
    toast('Mission complete!', 'good');
  } else { Sound.fail(); toast(reason.split('.')[0], 'bad', 1600); }
  $('rTitle').textContent = ok ? 'Mission complete' : 'Mission failed';
  $('rTitle').className = ok ? 'ok' : 'no';
  $('rReason').textContent = ok ? (dov.reason || (L.test ? 'You passed with ' + testScore + ' points. Licence approved!' : L.follow ? (INDIA ? 'You stayed on the auto. The bag is back with its owner.' : 'You never lost the taxi.') : stars === 3 ? 'Perfect run.' : stars === 2 ? 'Nice driving.' : 'Done. Go faster and cleaner for more stars.')) + (dov.tip || '') + ' You earned ' + money(coins) + '.' + (fines ? ' Challans cost you ' + money(fines) + '.' : '') : reason + (fines ? ' Challans cost you ' + money(fines) + '.' : '');
  $('rStars').innerHTML = '★'.repeat(stars) + '<s>' + '★'.repeat(3 - stars) + '</s>';
  const stat = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
  $('rStats').innerHTML = stat('TIME LEFT', fmt(Math.max(0, timeLeft))) + stat('BUMPS', hits) + stat('CHALLANS', reds ? reds + ' · −' + fines : '0') + (L.test ? stat('SCORE', testScore) : fuel !== null ? stat('FUEL LEFT', Math.round(fuel / L.fuel * 100) + '%') : stat('DAMAGE', Math.round(damage) + '%'));
  const hasNext = curLevel + 1 < LEVELS.length && isUnlocked(curLevel + 1);
  $('rNext').classList.toggle('hidden', !hasNext); $('rRetry').classList.toggle('primary', !hasNext);
  if (MP.active && (L.race || L.free || L.tag)){ $('rNext').classList.add('hidden'); $('rRetry').classList.add('hidden'); $('rMenu').textContent = 'Back to room'; } else { $('rRetry').classList.remove('hidden'); $('rMenu').textContent = 'Levels'; }
  MP.onResult(ok, L);
  setTimeout(() => { if (state === 'result') $('result').classList.remove('hidden'); }, 1100);
}
function tags(L){
  const t = [];
  if (L.tod === 'night') t.push('<b class="night">Night</b>'); else if (L.tod === 'dusk') t.push('<b class="night">Dusk</b>');
  if (L.wx && WX[L.wx].short) t.push(`<b class="${WX[L.wx].wet ? 'wet' : ''}">${WX[L.wx].short}</b>`);
  if (L.goals.includes('parallel')) t.push('<b>Parallel</b>');
  if (L.goals.includes('backin')) t.push('<b>Reverse</b>');
  if (L.strict) t.push('<b>Strict lights</b>');
  if (L.noCrash) t.push('<b>No bumps</b>');
  if (L.vehicle === 'bus') t.push('<b class="bus">Bus</b>');
  if (L.comfort) t.push('<b>Comfort</b>');
  if (L.police > .5) t.push('<b>Police</b>');
  if (L.follow) t.push('<b>Chase</b>');
  if (L.fragile) t.push('<b>Fragile</b>');
  if (L.test) t.push('<b>Exam</b>');
  if (L.bumpStrict) t.push('<b>Speed breakers</b>');
  if (L.fuel) t.push('<b>Fuel</b>');
  if (L.fest) t.push(`<b class="fest">${FESTS[L.fest].name}</b>`);
  if (L.shift) t.push('<b class="fest">Auto · Haggle</b>');
  if (L.baraat) t.push('<b class="fest">Baraat</b>');
  if (L.holi) t.push('<b>Balloons</b>');
  if (L.gully) t.push('<b>Cricket</b>');
  if (L.amb) t.push('<b>Ambulance</b>');
  if (L.goals.includes('hunt')) t.push('<b>No map</b>');
  if (L.jaam) t.push('<b class="fest">Jaam</b>');
  if (L.goals.includes('far')) t.push('<b>Long route</b>');
  if (L.dabba) t.push('<b>Dabbas</b>');
  if (L.maxHits) t.push('<b>' + L.maxHits + ' bumps max</b>');
  return t.join('');
}
function openMenu(){
  state = 'menu'; setEnvironment('day', 'clear'); Radio.stop(); $('radio').classList.add('hidden'); $('challan').classList.add('hidden'); clearPolice(); $('police').classList.add('hidden');
  for (const id of ['result','pauseOv','hud','count','shop']) $(id).classList.add('hidden');
  beacon.visible = bay.visible = arrow.visible = bayArrow.visible = false; player.mesh.visible = false; Sound.skid(0);
  $('coins').textContent = save.coins;
  $('bGfx').textContent = 'Graphics: ' + (HIGH ? 'High' : 'Low');
  $('cMetro').classList.toggle('on', !INDIA); $('cIndia').classList.toggle('on', INDIA);
  $('brandSub').textContent = INDIA ? 'Rang Nagar, India: autos, bikes, cows and speed breakers. Traffic drives on the left.' : 'City missions in any weather. Drive clean, park tight, beat the clock.';
  $('levels').innerHTML = LEVELS.map((L, k) => {
    if (L.hidden) return '';
    const locked = !isUnlocked(k), s = prog().stars[k] || 0;
    return `<button class="lvl" data-k="${k}" ${locked ? 'disabled' : ''}><span class="no">${L.vehicle === 'bus' ? 'BUS ROUTE' : 'LEVEL ' + (k + 1)}${locked ? ' · LOCKED' : ''}</span><span class="nm">${L.name}</span><span class="tags">${tags(L)}</span><span class="st">${'★'.repeat(s)}<s>${'★'.repeat(3 - s)}</s></span></button>`;
  }).join('');
  $('menu').classList.remove('hidden');
  if (!traffic.length) spawnTraffic(crowd(26), -999, -999);
  if (INDIA && !cows.length) spawnCows(crowd(10), Math.random);
  Metro.reset(); Desi.menu(); Roam.leave(); $('bRoam').classList.toggle('hidden', ROAM_LEVEL < 0);
}

