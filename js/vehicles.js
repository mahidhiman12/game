'use strict';
// Metro Drive · Lanes, the player vehicle and parked cars.
// =====================================================================
// lanes & vehicles
// =====================================================================
function laneGeom(a, b){ const dx = b[0] - a[0], dz = b[1] - a[1], rx = -dz, rz = dx; return { dx, dz, rx, rz, sx:a[0] * P + dx * HALF + rx * LANE * SIDE, sz:a[1] * P + dz * HALF + rz * LANE * SIDE, len:P - W }; }
const nodeOk = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;
function randomLane(r){ for (;;){ const a = [Math.floor(r() * (N + 1)), Math.floor(r() * (N + 1))], d = DIRS[Math.floor(r() * 4)], b = [a[0] + d[0], a[1] + d[1]]; if (nodeOk(b[0], b[1])) return { a, b, lg:laneGeom(a, b) }; } }

const player = { half:2.2, bob:0, x:0, z:0, h:0, v:0, gear:'P', sub:0, rpm:800, steerVis:0, skid:0, braking:false, mesh:null };
const headL = new THREE.SpotLight(0xfff1cf, 0, 70, .52, .45, 1.2), headT = new THREE.Object3D();
headT.position.set(0, 0, 22); headL.target = headT;
function buildPlayerCar(carId, paintIdx, veh){
  if (player.mesh){ player.mesh.remove(headL, headT); scene.remove(player.mesh); }
  const C = carById(carId), pt = PAINTS[paintIdx] || PAINTS[0], kind = veh || C.vehicle || 'car';
  if (kind === 'car'){
    player.mesh = makeCar({ body:C.body, color:pt.hex, metal:pt.metal, kind:'player', rusty:C.rusty, roof:pt.roof, art:pt.art });
    const t = BODY[C.body]; Object.assign(player, { kind:'car', half:t.len / 2, offs:OFFS, cr:CR, wb:WB });
    headL.position.set(0, t.hood - .1, t.len / 2);
  } else {
    player.mesh = makeVehicle(kind, { color:pt.hex, roadways:true, player:true, top:pt.roof, art:pt.art });
    const u = player.mesh.userData; Object.assign(player, { kind, half:u.half, offs:u.offs, cr:u.cr, wb:{ auto:1.75, bike:1.3, bus:6.2 }[kind] });
    headL.position.set(0, u.lf.y, u.lf.z);
  }
  player.mesh.add(headL, headT); scene.add(player.mesh);
  player.mesh.position.set(player.x, 0, player.z); player.mesh.rotation.y = player.h;
}

let traffic = [], parked = [], cows = [];
const TRAFFIC_COLORS = [0x2a5fb8,0xe6e9ec,0x24282d,0x8e979f,0x245e3e,0x6b2f9a,0x9e2a26,0x1b8a95,0xc2802a,0xb8bec4];
const TRAFFIC_BODIES = ['hatch','sedan','sedan','suv','ev','hatch','sedan'];
function chooseNext(c){
  const opts = [];
  for (const [dx, dz] of DIRS){ const n = [c.b[0] + dx, c.b[1] + dz]; if (nodeOk(n[0], n[1]) && !(n[0] === c.a[0] && n[1] === c.a[1])) opts.push(n); }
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
  c.bez = { p0, p1, p2, len }; c.u = 0; c.mode = 'turn'; c.turning = c.nextTurn;
}
function advance(c, ds){
  for (let guard = 0; guard < 4; guard++){
    if (c.mode === 'lane'){ c.s += ds; if (c.s < c.lg.len){ placeLane(c); return; } ds = c.s - c.lg.len; startTurn(c); }
    else {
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
    chooseNext(c);
    const kind = INDIA ? pickKind() : 'car';
    if (kind === 'car'){
      const taxi = !INDIA && Math.random() < .14;
      c.mesh = makeCar({ body:taxi ? 'sedan' : TRAFFIC_BODIES[Math.floor(Math.random() * TRAFFIC_BODIES.length)], color:taxi ? 0xefb40b : TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)], taxi, kind:'traffic', rusty:INDIA && Math.random() < .12 });
      c.half = 2.2;
    } else { c.mesh = makeVehicle(kind); const u = c.mesh.userData; c.half = u.half; c.cr = u.cr; c.offs = u.offs; c.cruise = CRUISE[kind](); }
    c.kind = kind; c.lat = 0; c.latT = 0; c.latTimer = Math.random() * 2;
    c.v = c.cruise * .6; scene.add(c.mesh); traffic.push(c);
  }
}
function clearParked(){ for (const o of parked) scene.remove(o.mesh); parked = []; }
