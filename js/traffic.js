'use strict';
// Metro Drive · Cows, honking, potholes, speed breakers and the traffic AI.
const CRUISE = { auto:() => 6.5 + Math.random() * 2.5, bike:() => 9 + Math.random() * 3.5, bus:() => 6 + Math.random() * 2, truck:() => 5.8 + Math.random() * 1.7 };
const pickKind = () => { const r = Math.random(); return r < .28 ? 'auto' : r < .55 ? 'bike' : r < .82 ? 'car' : r < .92 ? 'bus' : 'truck'; };
const cowMats = {};
function makeCow(r){
  const g = new THREE.Group(), cc = [0xe9e3d6, 0xd8d2c4, 0x8f877b, 0x6e5238][r() * 4 | 0], m = cowMats[cc] || (cowMats[cc] = std(cc, .9)), dark = vm(0x2a2420, .8);
  const bx = (mat, sx, sy, sz, x, y, z, parent) => { const o = new THREE.Mesh(G.box, mat); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = HIGH; (parent || g).add(o); return o; };
  bx(m, .62, .62, 1.5, 0, 1.0, 0); bx(m, .42, .3, .45, 0, 1.38, .42);
  for (const [x, z] of [[.2, .55], [-.2, .55], [.2, -.55], [-.2, -.55]]){ bx(m, .14, .7, .14, x, .37, z); bx(dark, .15, .08, .15, x, .04, z); }
  const head = new THREE.Group(); head.position.set(0, 1.12, .82); g.add(head);
  bx(m, .34, .38, .52, 0, 0, .22, head); bx(dark, .28, .2, .12, 0, -.08, .5, head); bx(m, .2, .08, .14, .24, .12, .05, head); bx(m, .2, .08, .14, -.24, .12, .05, head);
  for (const sgn of [-1, 1]){ const h = new THREE.Mesh(new THREE.ConeGeometry(.04, .34, 6), vm(0xd9cdb4, .6)); h.position.set(sgn * .14, .28, .08); h.rotation.z = -sgn * .5; head.add(h); }
  bx(m, .05, .62, .05, 0, .82, -.77);
  g.userData = { head };
  return g;
}
function clearCows(){ for (const c of cows) scene.remove(c.mesh); cows = []; }
function spawnCows(n, r){
  let tries = 0;
  while (cows.length < n && tries++ < 400){
    const ln = randomLane(r), lg = ln.lg, s = 8 + r() * (lg.len - 16);
    if (FLY_SEGS.has(segKey(ln.a, ln.b))) continue;
    const x = lg.sx + lg.dx * s + lg.rx * SIDE * 2.6, z = lg.sz + lg.dz * s + lg.rz * SIDE * 2.6;
    if (Math.hypot(x - player.x, z - player.z) < 35) continue;
    if (goals.some(g => Math.hypot(g.x - x, g.z - z) < 18)) continue;
    if (cows.some(c => Math.hypot(c.x - x, c.z - z) < 12)) continue;
    const cw = { lg, s, x, z, h:Math.atan2(lg.dx, lg.dz), v:0, vel:0, vt:0, t:r() * 3, ph:r() * 6, offs:[-.55, .55], cr:.5, half:.9, cow:true, mesh:makeCow(r) };
    cw.mesh.position.set(x, 0, z); cw.mesh.rotation.y = cw.h; scene.add(cw.mesh); cows.push(cw);
  }
}
function updateCows(dt){
  for (const cw of cows){
    cw.t -= dt;
    if (cw.t <= 0){ cw.t = 2 + Math.random() * 5; cw.vt = Math.random() < .5 ? 0 : (Math.random() < .5 ? -1 : 1) * .35; }
    // firecrackers scare cows into the road for a few seconds (desi.js sets cw.scare)
    if (cw.scare > 0){ cw.scare -= dt; cw.lo = approach(cw.lo || 0, -2.6, 2.2 * dt); if (cw.scare <= 0) cw.vt = 0; } else if (cw.lo) cw.lo = approach(cw.lo, 0, .8 * dt);
    cw.vel = approach(cw.vel, cw.vt, (cw.scare > 0 ? 2 : .3) * dt); cw.s += cw.vel * dt;
    if (cw.s < 6 || cw.s > cw.lg.len - 6){ cw.s = clamp(cw.s, 6, cw.lg.len - 6); cw.vt = cw.vel = 0; }
    const co = 2.6 + (cw.lo || 0); cw.x = cw.lg.sx + cw.lg.dx * cw.s + cw.lg.rx * SIDE * co; cw.z = cw.lg.sz + cw.lg.dz * cw.s + cw.lg.rz * SIDE * co;
    if (Math.abs(cw.vel) > .05) cw.h = Math.atan2(cw.lg.dx, cw.lg.dz) + (cw.vel < 0 ? Math.PI : 0);
    cw.v = Math.abs(cw.vel);
    cw.mesh.position.set(cw.x, 0, cw.z); cw.mesh.rotation.y = cw.h;
    cw.mesh.userData.head.rotation.x = .15 + Math.sin(worldT * 1.3 + cw.ph) * .15;
  }
}
let honkT = 2;
function ambientHonk(dt){
  if (state === 'menu' || state === 'shop' || state === 'paused') return;
  honkT -= dt; if (honkT > 0) return; honkT = 1.2 + Math.random() * 3.5;
  const near = traffic.filter(c => (c.x - player.x) ** 2 + (c.z - player.z) ** 2 < 3600); if (!near.length) return;
  const c = near[Math.random() * near.length | 0]; Sound.honk(c.kind, clamp(1 - Math.hypot(c.x - player.x, c.z - player.z) / 60, .1, 1));
}
function roadHazards(dt){
  const p = player, sp = Math.abs(p.v);
  if (p.fy > .3){ p.bob = 0; return; }   // up on the flyover: the potholes are down below
  for (const b of BUMPS){
    const along = b.ax === 0 ? p.x - b.x : p.z - b.z, across = b.ax === 0 ? p.z - b.z : p.x - b.x;
    if (Math.abs(across) > HALF + 1 || Math.abs(along) > 6){ b.prev = undefined; continue; }
    if (b.prev !== undefined && along !== 0 && Math.sign(b.prev) !== Math.sign(along)) bumpHit(sp);
    b.prev = along;
    if (state !== 'play') return;
  }
  for (const h of POTHOLES){
    if (h.cool > 0){ h.cool -= dt; continue; }
    if ((p.x - h.x) ** 2 + (p.z - h.z) ** 2 < (h.r + .5) ** 2 && sp > 4){
      h.cool = 1.5; cam.shake = Math.max(cam.shake, clamp(sp / 40, .08, .3)); p.v *= .92; Sound.burst(.18, 220, .35, 3); Desi.onPothole(sp);
      { const LL = LEVELS[curLevel]; if (LL.fragile && sp * 3.6 > 15) return finish(false, cargoRuined(LL)); if (LL.test && sp * 3.6 > 20) testDeduct(5, 'Pothole too fast'); if (state !== 'play') return; }
      if (sp > 12) toast(curWx === 'rain' || curWx === 'storm' ? 'Splash! Pothole' : 'Pothole!', 'bad', 900);
    }
  }
  let y = 0;
  for (const b of BUMPS){ const along = b.ax === 0 ? p.x - b.x : p.z - b.z, across = b.ax === 0 ? p.z - b.z : p.x - b.x; if (Math.abs(across) < HALF && Math.abs(along) < 1.2) y = Math.max(y, .13 * (1 - (along / 1.2) ** 2)); }
  p.bob = y;
}
function bumpHit(sp){
  const kmh = sp * 3.6, L = LEVELS[curLevel];
  Sound.burst(.25, 180, clamp(kmh / 60, .2, .6), 2.5); Desi.onBreaker(kmh);
  if (L.fragile && kmh > 20) return finish(false, cargoRuined(L));
  if (L.test && kmh > 20){ testDeduct(10, 'Speed breaker too fast'); if (state !== 'play') return; }
  if (L.comfort && kmh > 20) toast('Passengers: slow down at the breakers!', 'bad', 1300);
  if (kmh > 20 && L.bumpStrict) return finish(false, 'You crossed a speed breaker at ' + Math.round(kmh) + ' km/h. Slow to under 20 before crossing.');
  if (kmh > 25){
    const add = Math.min(25, (kmh - 25) * .8) * drive.armor; damage = Math.min(100, damage + add); cam.shake = clamp(kmh / 90, .2, .7);
    toast('Speed breaker! +' + Math.round(add) + '% damage', 'bad');
    if (damage >= 100){ if (L.roam) Roam.wreck(); else finish(false, 'The car is wrecked.'); }
  } else cam.shake = Math.max(cam.shake, .1);
}

let wxSlow = 1;
// traffic on the flyover is lifted to the road surface there
const carFlyH = c => FLY && c.lg.dx !== 0 && c.a[1] === FLY.j && c.b[1] === FLY.j ? flyH(c.x) : 0;
function updateTraffic(c, dt){
  c.fy = carFlyH(c);
  let desired = c.cruise * wxSlow;
  if (c.mode === 'turn'){ if (c.turning) desired = 5.5 * Math.min(1, wxSlow + .1); }
  else {
    const remain = c.lg.len - c.s; if ((c.nextTurn || isRound(c.b)) && remain < 16) desired = Math.min(desired, 5.5 + remain * .4);
    if (hasLight(c.b) && !c.amb){
      const ls = lightState(c.b, c.lg.dx !== 0 ? 0 : 1), stopAt = c.lg.len - 3.6 - (c.half || 2.1) - c.s;
      if (ls !== 'g' && stopAt > -.4 && (ls === 'r' || stopAt > 4)) desired = Math.min(desired, Math.max(0, stopAt - .2) * .9);
    }
    // the bazaar: nobody gets out of second gear
    if (BAZAAR_SEG.has(segKey(c.a, c.b))) desired = Math.min(desired, 4.2);
    if (INDIA){ const arr = BUMP_SEG.get(segKey(c.a, c.b)); if (arr) for (const bp of arr){ const sb = (bp.x - c.lg.sx) * c.lg.dx + (bp.z - c.lg.sz) * c.lg.dz - c.s; if (sb > -1 && sb < 14) desired = Math.min(desired, 3 + Math.max(0, sb) * .45); } }
  }
  const fx = Math.sin(c.h), fz = Math.cos(c.h);
  let block = Infinity, blocker = null;
  const check = o => {
    if (Math.abs((o.fy || 0) - c.fy) > 2) return;   // one of you is up on the flyover
    const vx = o.x - c.x, vz = o.z - c.z, ah = vx * fx + vz * fz;
    if (ah <= 0 || ah > 18) return;
    if (Math.abs(vx * fz - vz * fx) < ((c.kind === 'bike' || o.kind === 'bike') ? 1.25 : 2.0) && ah < block){ block = ah; blocker = o; }
  };
  if (!(c.ghost > 0)){ for (const o of traffic) if (o !== c) check(o); for (const o of Bazaar.obs) check(o); for (const o of Foot.left) check(o); for (const o of tobs) check(o); for (const o of jamObs) check(o); for (const o of Foot.tobs) check(o); }
  if (state !== 'menu' && state !== 'shop' && !c.noPlayer) check(player);
  if (blocker) desired = Math.min(desired, Math.max(0, (block - (c.half || 2.1) - (blocker.half || 2.1) - 2.3) * 1.3));
  c.blk = blocker;
  if (c.stun > 0){ c.stun -= dt; desired = 0; }
  const jam = blocker && blocker !== player && (c.mode === 'turn' || blocker.mode === 'turn');
  if (c.v < .3 && block < 10 && jam) c.wait += dt; else c.wait = 0;
  if (blocker === player && c.v < .5){ c.hw = (c.hw || 0) + dt; if (c.hw > (INDIA ? 1.2 : 2.5)){ c.hw = INDIA ? -1.5 : -4; Sound.honk(c.kind || 'car', clamp(1 - Math.hypot(c.x - player.x, c.z - player.z) / 50, .15, 1)); } } else c.hw = 0;
  if (c.wait > 4.5){ c.ghost = 2.5; c.wait = 0; }
  if (c.ghost > 0) c.ghost -= dt;
  // honked at: pull toward the curb and slow down so the player can pass (desi.js sets yieldT); ambulances squeeze past
  if (c.yieldT > 0){ c.yieldT -= dt; c.latT = c.kind === 'bike' ? 1.5 : c.kind === 'auto' ? 1.25 : c.kind === 'car' ? 1.05 : .6; desired = Math.min(desired, c.cruise * .55); }
  else if (c.amb) c.latT = c.ambLat || 0;
  else if (c.kind === 'bike' || c.kind === 'auto'){
    c.latTimer -= dt; if (c.latTimer <= 0){ c.latTimer = 1.5 + Math.random() * 3; c.latT = c.kind === 'bike' ? -1.1 + Math.random() * 2.4 : -.5 + Math.random() * 1.2; }
  } else c.latT = 0;
  if (c.mode !== 'lane' || c.lg.len - c.s < 14) c.latT = 0; c.lat = approach(c.lat || 0, c.latT || 0, 1.1 * dt);
  c.braking = desired < c.v - .4 || (c.v < .4 && desired < .4);
  const acc = desired > c.v ? 3.2 : 10 * Math.max(.6, wxSlow);
  c.v += clamp(desired - c.v, -acc * dt, acc * dt);
  advance(c, c.v * dt);
}
function syncCar(o, dt, steer){
  o.mesh.position.set(o.x, o.fy || 0, o.z); o.mesh.rotation.order = 'YXZ'; o.mesh.rotation.y = o.h;
  // nose up or down on the flyover ramps
  o.mesh.rotation.x = o.fy ? -Math.atan(flySlope(o.x) * Math.sin(o.h)) : 0;
  const u = o.mesh.userData;
  if (u.axis === 'x') for (const w of u.wheels) w.rotation.x += o.v * dt / u.wr; else for (const w of u.wheels) w.rotation.z -= o.v * dt / u.wr;
  if (steer !== undefined) for (const f of u.fronts) f.rotation.y = -steer;
  if (o !== player) Susp.apply(o, dt);   // the player's is done in the main loop, after its height is set
}

