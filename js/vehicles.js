'use strict';
// Metro Drive · Lanes, the player vehicle and parked cars.
// =====================================================================
// lanes & vehicles
// =====================================================================
function laneGeom(a, b){ const dx = b[0] - a[0], dz = b[1] - a[1], rx = -dz, rz = dx; return { dx, dz, rx, rz, sx:a[0] * P + dx * HALF + rx * LANE * SIDE, sz:a[1] * P + dz * HALF + rz * LANE * SIDE, len:P - W }; }
const nodeOk = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;
function randomLane(r){ for (;;){ const a = [Math.floor(r() * (N + 1)), Math.floor(r() * (N + 1))], d = DIRS[Math.floor(r() * 4)], b = [a[0] + d[0], a[1] + d[1]]; if (edgeOk(a, b)) return { a, b, lg:laneGeom(a, b) }; } }

const player = { half:2.2, bob:0, x:0, z:0, h:0, v:0, gear:'P', sub:0, rpm:800, steerVis:0, skid:0, braking:false, mesh:null };
const headL = new THREE.SpotLight(0xfff1cf, 0, 70, .52, .45, 1.2), headT = new THREE.Object3D();
headT.position.set(0, 0, 22); headL.target = headT;
function buildPlayerCar(carId, paintIdx, veh){
  if (player.mesh){ player.mesh.remove(headL, headT); scene.remove(player.mesh); }
  const C = carById(carId), pt = PAINTS[paintIdx] || PAINTS[0], kind = veh || C.vehicle || 'car';
  player.body = C.body; player.paintHex = pt.hex;   // for the inside view (cockpit.js)
  const real = kind === 'car' && C.model ? CarModels.make(C.model, { color:pt.hex, metal:pt.metal, roof:pt.roof, rusty:C.rusty }) : null;
  if (real){
    player.mesh = real; const u = real.userData;
    Object.assign(player, { kind:'car', half:u.half, offs:[-u.half * .6, 0, u.half * .6], cr:CR, wb:WB });
    headL.position.set(0, u.lf.y, u.lf.z);
  } else if (kind === 'car'){
    player.mesh = makeCar({ body:C.body, color:pt.hex, metal:pt.metal, kind:'player', rusty:C.rusty, roof:pt.roof, art:pt.art });
    const t = BODY[C.body]; Object.assign(player, { kind:'car', half:t.len / 2, offs:OFFS, cr:CR, wb:WB });
    headL.position.set(0, t.hood - .1, t.len / 2);
    // a real model still loading: show the drawn car until it arrives, then swap it in (if we're still in this car)
    if (C.model) CarModels.whenReady(C.model, () => {
      const m = player.mesh; if (!m || player.modelWait !== m) return;
      const tag = m.userData.carId, vis = m.visible, px = player.x, pz = player.z;
      buildPlayerCar(carId, paintIdx, veh); player.mesh.userData.carId = tag; player.mesh.visible = vis; player.x = px; player.z = pz;
    });
  } else {
    player.mesh = makeVehicle(kind, { color:pt.hex, roadways:true, player:true, top:pt.roof, art:pt.art });
    const u = player.mesh.userData; Object.assign(player, { kind, half:u.half, offs:u.offs, cr:u.cr, wb:{ auto:1.75, bike:1.3, bus:6.2 }[kind] });
    headL.position.set(0, u.lf.y, u.lf.z);
  }
  player.modelWait = kind === 'car' && C.model && !real ? player.mesh : null;
  player.mesh.add(headL, headT); scene.add(player.mesh);
  player.mesh.position.set(player.x, 0, player.z); player.mesh.rotation.y = player.h;
}

let traffic = [], parked = [], cows = [];
const TRAFFIC_COLORS = [0x2a5fb8,0xe6e9ec,0x24282d,0x8e979f,0x245e3e,0x6b2f9a,0x9e2a26,0x1b8a95,0xc2802a,0xb8bec4];
const TRAFFIC_BODIES = ['hatch','sedan','sedan','suv','ev','hatch','sedan'];
function chooseNext(c){
  const opts = [];
  for (const [dx, dz] of DIRS){ const n = [c.b[0] + dx, c.b[1] + dz]; if (edgeOk(c.b, n) && !(n[0] === c.a[0] && n[1] === c.a[1])) opts.push(n); }
  // under the flyover: traffic up on it carries straight on, traffic crossing below can't turn up onto it
  if (underFly(c.b)){ const along = c.lg.dx !== 0, ok = opts.filter(n => (n[1] === c.b[1]) === along); if (ok.length) opts.splice(0, opts.length, ...ok); }
  const free = opts.filter(n => !Jaam.blockedAI(c.b, n)), pool = free.length ? free : opts;
  c.next = pool[Math.floor(Math.random() * pool.length)];
  c.nextTurn = (c.next[0] - c.b[0]) !== c.lg.dx || (c.next[1] - c.b[1]) !== c.lg.dz;
}
function placeLane(c){ const lg = c.lg, l = (c.lat || 0) * SIDE; c.x = lg.sx + lg.dx * c.s + lg.rx * l; c.z = lg.sz + lg.dz * c.s + lg.rz * l; c.h = Math.atan2(lg.dx, lg.dz); }
function startTurn(c){
  const l1 = c.lg, l2 = laneGeom(c.b, c.next);
  const p0 = [l1.sx + l1.dx * l1.len, l1.sz + l1.dz * l1.len], p2 = [l2.sx, l2.sz];
  const p1 = c.nextTurn ? [c.b[0] * P + (l1.rx + l2.rx) * LANE * SIDE, c.b[1] * P + (l1.rz + l2.rz) * LANE * SIDE] : [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
  let len = 0, px = p0[0], pz = p0[1];
  for (let k = 1; k <= 8; k++){ const u = k / 8, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u; const x = a * p0[0] + b * p1[0] + d * p2[0], z = a * p0[1] + b * p1[1] + d * p2[1]; len += Math.hypot(x - px, z - pz); px = x; pz = z; }
  c.bez = { p0, p1, p2, len }; c.u = 0; c.mode = 'turn'; c.turning = c.nextTurn; c.rpath = null;
  if (isRound(c.b)){ c.rpath = roundPath(c.b, l1, l2, p0, p2); c.turning = true; }
}
// the way round a gol chakkar, from the end of one lane to the start of the next: a short straight in, round the
// island at RB_RC (the angle about the centre grows when driving on the left), and out again. Points plus lengths.
function roundPath(n, l1, l2, p0, p2){
  const cx = n[0] * P, cz = n[1] * P, dir = -SIDE, e0 = [p0[0] + l1.dx * 1.5, p0[1] + l1.dz * 1.5], e2 = [p2[0] - l2.dx * 1.5, p2[1] - l2.dz * 1.5];
  const a0 = Math.atan2(e0[1] - cz, e0[0] - cx), r0 = Math.hypot(e0[0] - cx, e0[1] - cz), r1 = Math.hypot(e2[0] - cx, e2[1] - cz);
  let da = Math.atan2(e2[1] - cz, e2[0] - cx) - a0;
  if (dir > 0) while (da <= .05) da += Math.PI * 2; else while (da >= -.05) da -= Math.PI * 2;
  const pts = [p0], ad = Math.abs(da), n2 = Math.max(6, Math.ceil(ad * RB_RC / 1.1)), ss = t => t * t * (3 - 2 * t);
  for (let k = 0; k <= n2; k++){
    const u = k / n2, a = a0 + da * u, wi = ss(clamp(u * ad / .7, 0, 1)), wo = ss(clamp((1 - u) * ad / .7, 0, 1));
    const r = RB_RC + (r0 - RB_RC) * (1 - wi) + (r1 - RB_RC) * (1 - wo);
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  pts.push(p2);
  const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { pts, cum, len:cum[cum.length - 1] };
}
function roundAt(rp, s){
  s = clamp(s, 0, rp.len); let k = 1; while (k < rp.cum.length - 1 && rp.cum[k] < s) k++;
  const a = rp.pts[k - 1], b = rp.pts[k], t = (s - rp.cum[k - 1]) / Math.max(1e-6, rp.cum[k] - rp.cum[k - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function advance(c, ds){
  for (let guard = 0; guard < 4; guard++){
    if (c.mode === 'lane'){ c.s += ds; if (c.s < c.lg.len){ placeLane(c); return; } ds = c.s - c.lg.len; startTurn(c); }
    else {
      if (c.rpath){
        const rp = c.rpath; c.u += ds / rp.len;
        if (c.u < 1){
          const s = c.u * rp.len, [x, z] = roundAt(rp, s), f = roundAt(rp, s + 1.2), b = roundAt(rp, s - 1.2);
          c.x = x; c.z = z; c.h = Math.atan2(f[0] - b[0], f[1] - b[1]); return;
        }
        ds = (c.u - 1) * rp.len; c.rpath = null; c.a = c.b; c.b = c.next; c.lg = laneGeom(c.a, c.b); c.s = 0; c.mode = 'lane'; chooseNext(c); continue;
      }
      c.u += ds / c.bez.len;
      if (c.u < 1){
        const { p0, p1, p2 } = c.bez, u = c.u, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
        c.x = a * p0[0] + b * p1[0] + d * p2[0]; c.z = a * p0[1] + b * p1[1] + d * p2[1];
        c.h = Math.atan2(2 * (1 - u) * (p1[0] - p0[0]) + 2 * u * (p2[0] - p1[0]), 2 * (1 - u) * (p1[1] - p0[1]) + 2 * u * (p2[1] - p1[1])); return;
      }
      ds = (c.u - 1) * c.bez.len; c.a = c.b; c.b = c.next; c.lg = laneGeom(c.a, c.b); c.s = 0; c.mode = 'lane'; chooseNext(c);
    }
  }
}
function spawnTraffic(count, avoidX, avoidZ){
  for (const c of traffic) scene.remove(c.mesh);
  traffic = []; count = Math.min(count, MAX_TRAFFIC);
  let tries = 0;
  while (traffic.length < count && tries++ < 700){
    const ln = randomLane(Math.random);
    const c = { a:ln.a, b:ln.b, lg:ln.lg, s:4 + Math.random() * (ln.lg.len - 8), mode:'lane', v:0, cruise:8 + Math.random() * 3.5, wait:0, ghost:0, stun:0, traffic:true, braking:false };
    placeLane(c);
    if (Math.hypot(c.x - avoidX, c.z - avoidZ) < 30) continue;
    if (traffic.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 14)) continue;
    chooseNext(c); dressTraffic(c, INDIA ? pickKind() : 'car');
    c.v = c.cruise * .6; scene.add(c.mesh); traffic.push(c);
  }
}
// give a traffic vehicle its body. o can ask for a particular body, colour or rust (Free Roam's export list).
// Body, colour and rust are kept on the car so a stolen one (onfoot.js) looks like the one you took.
function dressTraffic(c, kind, o){
  o = o || {};
  if (kind === 'car'){
    const taxi = !INDIA && o.body == null && Math.random() < .14;
    c.body = o.body || (taxi ? 'sedan' : TRAFFIC_BODIES[Math.floor(Math.random() * TRAFFIC_BODIES.length)]);
    c.col = o.col != null ? o.col : taxi ? 0xefb40b : TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
    c.rusty = o.rusty != null ? o.rusty : INDIA && Math.random() < .12;
    c.mesh = makeCar({ body:c.body, color:c.col, taxi, kind:'traffic', rusty:c.rusty, model:o.model });
    c.half = c.mesh.userData.half || 2.2;
  } else { c.mesh = makeVehicle(kind); const u = c.mesh.userData; c.half = u.half; c.cr = u.cr; c.offs = u.offs; c.cruise = CRUISE[kind](); }
  c.kind = kind; c.lat = 0; c.latT = 0; c.latTimer = Math.random() * 2;
}
// one more vehicle on a random lane well out of sight (Free Roam keeps the streets full as you steal cars)
function addTraffic(o){
  o = o || {};
  for (let t = 0; t < 80; t++){
    const ln = randomLane(Math.random);
    const c = { a:ln.a, b:ln.b, lg:ln.lg, s:4 + Math.random() * (ln.lg.len - 8), mode:'lane', v:0, cruise:8 + Math.random() * 3.5, wait:0, ghost:0, stun:0, traffic:true, braking:false };
    placeLane(c);
    if (Math.hypot(c.x - player.x, c.z - player.z) < 90 || traffic.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 14)) continue;
    chooseNext(c); dressTraffic(c, o.kind || (INDIA ? pickKind() : 'car'), o);
    c.v = c.cruise * .6; scene.add(c.mesh); traffic.push(c); return c;
  }
  return null;
}
function clearParked(){ for (const o of parked) scene.remove(o.mesh); parked = []; }
