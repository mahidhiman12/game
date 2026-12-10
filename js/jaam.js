'use strict';
// Metro Drive · Jaam: traffic jams in Rang Nagar.
// A street fills with stuck vehicles behind a cause: a broken-down truck, cows sitting in the road, a VIP
// barricade, a baraat dancing in the street, a dug-up road or a waterlogged dip. Once you know about a jaam
// (you saw it, or the radio announced it) its street turns red on the minimap and the route goes round it.
// Wait it out, turn back, or squeeze past on the wrong side. AI traffic avoids jammed streets too.
let jams = [], jamObs = [];
const Jaam = (() => {
  const CAUSES = {
    truck:  { sign:'TRUCK KHARAB', en:'a broken-down truck', who:'Truck driver', lines:[['Axle toot gaya, bhai. Mechanic aa raha hai... aadhe ghante mein.', 'The axle broke. The mechanic is coming... in half an hour.'], ['Dhakka lagao toh shayad chal jaaye!', 'Give it a push and maybe it will start!']] },
    cows:   { sign:'GAAY BAITHI HAI', en:'cows sitting in the road', who:'Auto wala', lines:[['Gaay maata ko koi nahi uthayega. Baitho aaram se.', 'Nobody is moving the cows. Sit back and relax.']] },
    vip:    { sign:'VIP MOVEMENT', en:'a VIP convoy, road closed', who:'Havaldar', both:true, lines:[['Road band hai! Mantri ji guzar rahe hain.', 'Road closed! The minister is passing.'], ['Peeche lo gaadi, peeche!', 'Back up, back up!']] },
    baraat: { sign:'BARAAT', en:'a baraat dancing in the road', who:'Baraati chacha', both:true, lines:[['Arre aao, tum bhi naacho! Jaldi kis baat ki?', 'Come and dance with us! What is the hurry?']] },
    dig:    { sign:'KHUDAI CHALU', en:'the road dug up for pipes', who:'Thekedaar', lines:[['Teen mahine se khud raha hai. Teen mahine aur.', 'Dug up for three months. Three more to go.']] },
    water:  { sign:'PAANI BHARA', en:'a waterlogged road', who:'Scooter uncle', lines:[['Gaadi andar mat daalna, engine mein paani jayega!', "Don't drive in, the engine will flood!"]] },
  };
  const STUCK = [
    ['Horn bajane se jaam nahi khulta, bhai!', 'Honking does not clear a jaam, brother!'],
    ['Aage kya hua hai? Koi dekho!', 'What happened up ahead? Someone go and look!'],
    ['Roz ka hai yeh. Roz ka.', 'This happens every day. Every single day.'],
    ['Ghar pe biryani thandi ho rahi hai...', 'The biryani at home is getting cold...'],
    ['Uncle, thoda side lo na!', 'Uncle, move a little to the side!'],
    ['Pom pom pom! Haan bhai, sabko jaldi hai.', 'Honk honk honk! Yes, everyone is in a hurry.'],
  ];
  const VEND = [['Paani ki bottle! Bhutta! Gajra le lo!', 'Water bottles! Roasted corn! Flower garlands!'], ['Phone charger, sirf sau rupaye!', 'Phone chargers, only a hundred rupees!'], ['Garam moongphali! Jaam ka time pass!', 'Hot peanuts! Something to pass the jaam!']];
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  const toNode = ([x, z]) => [Math.round(x / P), Math.round(z / P)];
  const isNodePt = ([x, z]) => Math.abs(x - Math.round(x / P) * P) < .01 && Math.abs(z - Math.round(z / P) * P) < .01;
  const clock = (h, m, secs) => { let t = h * 60 + m - secs / 10; t = ((t % 1440) + 1440) % 1440; const hh = Math.floor(t / 60), mm = Math.floor(t % 60); return ((hh + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + (hh < 12 ? ' AM' : ' PM'); };
  let plan = [], spawnT = 0, stuckJ = null, honkQ = [], reroutes = 0, seenN = 0, wrongSaid = null, waterHit = 0;
  let glow = null; const GN = 220;

  // ---------------- building a jaam ----------------
  function jamVeh(kind){
    let mesh, half, offs, cr;
    if (kind === 'car'){ mesh = makeCar({ body:pick(TRAFFIC_BODIES), color:pick(TRAFFIC_COLORS), kind:'traffic', rusty:Math.random() < .12 }); half = 2.2; }
    else { mesh = makeVehicle(kind); const u = mesh.userData; half = u.half; offs = u.offs; cr = u.cr; }
    return { mesh, half, offs, cr, kind };
  }
  function put(j, o, lg, s, out, hOff){
    const [x, z] = lanePt(lg, s, out), h = Math.atan2(lg.dx, lg.dz) + (hOff || 0);
    Object.assign(o, { x, z, h, v:0, s, out, lg, jam:true }); o.mesh.position.set(x, o.y || 0, z); o.mesh.rotation.y = h; scene.add(o.mesh);
    j.parts.push(o.mesh); o.owner = j; jamObs.push(o); return o;
  }
  function deco(j, mesh, x, y, z, h){ mesh.position.set(x, y, z); mesh.rotation.y = h || 0; scene.add(mesh); j.parts.push(mesh); return mesh; }
  function barricade(j, lg, s, out){
    const g = new THREE.Group(), red = vm(0xd32f2f, .6), white = vm(0xf2f2f2, .6);
    for (let k = 0; k < 5; k++){ const b = new THREE.Mesh(G.box, k % 2 ? white : red); b.scale.set(.64, .32, .14); b.position.set((k - 2) * .64, .9, 0); g.add(b); }
    for (const sx of [-1.4, 1.4]){ const l = new THREE.Mesh(G.box, vm(0x333333, .7)); l.scale.set(.08, .9, .5); l.position.set(sx, .45, 0); g.add(l); }
    return put(j, { mesh:g, offs:[-1.1, 0, 1.1], cr:.5, half:1.6 }, lg, s, out, Math.PI / 2);
  }
  function addCause(j, lg, s){
    const k = j.key, mid = j.both ? -LANE : 0;
    if (k === 'truck'){
      const t = jamVeh('truck'); put(j, t, lg, s - t.half, .25); j.truck = t; j.head = s - t.half;
      const d = makePerson(Math.random); addRaisedArm(d); const [x, z] = lanePt(lg, s - t.half * 2 - .8, 2.9); deco(j, d, x, 0, z, Math.atan2(-lg.dx, -lg.dz)); j.ppl.push(d);
      return s - t.half * 2;
    }
    if (k === 'cows'){
      const n = j.both ? 5 : 3;
      for (let q = 0; q < n; q++){
        const cw = { mesh:makeCow(Math.random), offs:[-.55, .55], cr:.5, half:.9, cow:true, y:-.42 };
        put(j, cw, lg, s - q * 1.7 - Math.random(), (j.both ? -LANE * 2 * (q / (n - 1)) + 1 : (Math.random() - .5) * 2.2), Math.random() * 6.28);
      }
      return s - n * 1.7 - 1.5;
    }
    if (k === 'vip'){
      barricade(j, lg, s, 0); barricade(j, lg, s, -LANE * 2);
      const cop = makeCop(); const [x, z] = lanePt(lg, s - 1.6, -LANE); deco(j, cop, x, 0, z, Math.atan2(-lg.dx, -lg.dz)); j.ppl.push(cop);
      jamObs.push({ x, z, h:0, v:0, offs:[0], cr:.5, half:.6, jam:true, owner:j });
      return s - 3;
    }
    if (k === 'baraat'){
      const b = { mesh:makeBaraat(), half:6, cr:1.15 }; b.offs = b.mesh.userData.offs;
      put(j, b, lg, s - 6, mid); j.baraat = b;
      for (const sd of [-2.1, 2.1]){ const [x, z] = lanePt(lg, s - 4.4, mid + sd); jamObs.push({ x, z, h:b.h, v:0, offs:[-1.5, 1.5], cr:.7, half:2, jam:true, owner:j }); }
      return s - 12.5;
    }
    if (k === 'dig'){
      const mound = { mesh:new THREE.Mesh(SPH, vm(0x7a5634, .95)), offs:[-1.6, 0, 1.6], cr:1.2, half:2.6 }; mound.mesh.scale.set(1.5, .55, 2.8);
      put(j, mound, lg, s - 3, 0);
      barricade(j, lg, s - 6.4, 0);
      for (const ds of [-1, 1]){ const c = new THREE.Mesh(new THREE.ConeGeometry(.22, .7, 10), vm(0xff6a00, .6)); const [x, z] = lanePt(lg, s - 3 + ds * 2.6, -1.9); deco(j, c, x, .35, z); }
      return s - 7.6;
    }
    // water: a big puddle across the road and a scooter that died in it; you can drive through, carefully
    const pud = new THREE.Mesh(G.mark, std(0x4d6f80, .05, .3, { transparent:true, opacity:.78 })); pud.scale.set(lg.dx ? 16 : W - 1, 1, lg.dx ? W - 1 : 16);
    const [px, pz] = lanePt(lg, s - 7, -LANE); deco(j, pud, px, .05, pz); j.puddle = { x:px, z:pz, r:8, lg };
    const sc = jamVeh('bike'); put(j, sc, lg, s - 8, .4, .5);
    return s - 16;
  }
  // stuck vehicles from s back toward the start of the lane; returns the tail position
  function queue(j, lg, s, maxN){
    let n = 0; const lane = [];
    while (n < maxN){
      const r = Math.random(), kind = r < .5 ? 'car' : r < .8 ? 'auto' : r < .9 && n > 0 ? 'bus' : n > 0 ? 'truck' : 'car';
      const v = jamVeh(kind); s -= v.half + .9 + Math.random() * 1.1;
      if (s - v.half < 3){ break; }
      put(j, v, lg, s, (Math.random() - .5) * .7); lane.push(v); j.veh.push(v); v.lane = lg; s -= v.half; n++;
    }
    // bikes squeeze in along the curb
    for (let q = 0; q < Math.min(3, n); q++){ const b = jamVeh('bike'), sb = s + 4 + Math.random() * (lg.len - s - 10); put(j, b, lg, sb, 2.1); j.veh.push(b); b.lane = lg; }
    return s;
  }
  function build(a, b, key, life, known){
    const lg = laneGeom(a, b), C = CAUSES[key];
    const j = { a, b, lg, key, C, both:!!C.both, life, max:life, known, parts:[], veh:[], ppl:[], name:junctionName(b), stuckT:0, vendSaid:false, said:false, lineN:0 };
    const front = j.both ? lg.len / 2 + 4 : lg.len - 8;
    const qs = addCause(j, lg, front);
    j.tailA = queue(j, lg, qs, key === 'water' ? 3 : 4 + (Math.random() * 4 | 0));
    if (j.both){ const lg2 = laneGeom(b, a); j.lg2 = lg2; j.tailB = queue(j, lg2, lg2.len - front + (key === 'baraat' ? -1 : 0) - 1, 3 + (Math.random() * 3 | 0)); }
    // a sign over the cause, and a big JAAM! over the back of the queue so you see it from a distance
    const sg = textSprite(C.sign, '#c62828', '#ffffff', 64 + C.sign.length * 21); const [sx, sz] = lanePt(lg, front - 2, j.both ? -LANE : 0); sg.scale.multiplyScalar(1.6); deco(j, sg, sx, 5.2, sz);
    const tg = textSprite('JAAM!', '#ffb300', '#1d1300', 190); const [tx, tz] = lanePt(lg, Math.max(4, j.tailA + 2), 0); tg.scale.multiplyScalar(1.8); deco(j, tg, tx, 4.6, tz); j.tag = tg;
    // a vendor walking between the cars
    if (j.veh.length >= 5){ const v = makePerson(Math.random); addRaisedArm(v, vm(0xd8a531, .5)); deco(j, v, tx, 0, tz); j.vendor = { m:v, s:j.tailA + 3, dir:1 }; j.ppl.push(v); }
    jams.push(j); if (known) seenN++;
    return j;
  }
  function edgeFree(a, b){
    // not on the main roads: their median would leave no wrong side to squeeze past on
    if (!edgeOk(a, b) || onMainSeg(a, b)) return false;
    if (jams.some(j => (same(j.a, a) && same(j.b, b)) || (same(j.a, b) && same(j.b, a)))) return false;
    const mx = (a[0] + b[0]) / 2 * P, mz = (a[1] + b[1]) / 2 * P;
    if (Math.hypot(mx - player.x, mz - player.z) < 75) return false;
    for (let k = Math.max(0, gi); k < goals.length; k++){ const g = goals[k]; if (Math.hypot(g.x - mx, g.z - mz) < 34) return false; }
    if (chais && chais.some(c => Math.hypot(c.x - mx, c.z - mz) < 20)) return false;
    return true;
  }
  function pickCause(L){
    const list = (L.jaam && L.jaam.causes) || (curWx === 'rain' || curWx === 'storm' ? ['water', 'water', 'truck', 'cows', 'dig'] : ['truck', 'truck', 'cows', 'vip', 'dig', 'baraat']);
    return pick(list);
  }
  // a jaam on the road ahead of the player (on the current route), or anywhere if there's no route
  function spawnAhead(L, life, known){
    const path = routePath.filter(isNodePt).map(toNode), cand = [];
    for (let k = 1; k + 1 < path.length && k <= 5; k++) if (edgeFree(path[k], path[k + 1])) cand.push([path[k], path[k + 1], k]);
    const c = cand.find(e => e[2] >= 2) || cand[0];
    if (c) return build(c[0], c[1], pickCause(L), life, known);
    return spawnRandom(L, life, known);
  }
  function spawnRandom(L, life, known){
    for (let t = 0; t < 60; t++){ const ln = randomLane(Math.random); if (edgeFree(ln.a, ln.b)) return build(ln.a, ln.b, pickCause(L), life, known); }
    return null;
  }
  function announce(j, hot){
    j.known = true; seenN++;
    showRj([`TRAFFIC ALERT! ${j.name} ke paas jaam: ${j.C.sign.toLowerCase()}. Doosra rasta lo!`, `Jaam near ${j.name}: ${j.C.en}. Take another road.`]);
    if (hot) toast('Jaam ahead near ' + j.name + '! Route changed', 'bad', 2200);
  }

  // ---------------- clearing ----------------
  function clear(j, quiet){
    const near = Math.hypot(j.lg.sx + j.lg.dx * j.lg.len / 2 - player.x, j.lg.sz + j.lg.dz * j.lg.len / 2 - player.z) < 90;
    const keep = new Set();
    if (!quiet){
      // the stuck vehicles join the traffic and drive off, front first
      const movers = j.veh.concat(j.truck ? [j.truck] : []).sort((p, q) => (q.lane === j.lg ? 0 : 1) - (p.lane === j.lg ? 0 : 1) || q.s - p.s);
      let k = 0;
      for (const v of movers){
        if (traffic.length >= MAX_TRAFFIC) break;
        const lg = v.lane || j.lg, forward = lg === j.lg, a = forward ? j.a : j.b, b = forward ? j.b : j.a;
        const c = { a, b, lg, s:v.s, mode:'lane', v:0, cruise:v.kind === 'car' ? 8 + Math.random() * 3.5 : CRUISE[v.kind](), wait:0, ghost:0, stun:.4 + k++ * .55, traffic:true, braking:true, kind:v.kind, half:v.half, cr:v.cr, offs:v.offs, lat:v.out, latT:0, latTimer:1 + Math.random() * 2, mesh:v.mesh, x:v.x, z:v.z, h:v.h };
        chooseNext(c); traffic.push(c); keep.add(v.mesh);
      }
      if (near){ toast('Jaam khul gaya! The road near ' + j.name + ' is moving again', 'good', 2200); if (stuckJ === j && j.stuckT > 12) ach('jaam'); }
      const [cx, cz] = lanePt(j.lg, j.lg.len / 2, j.both ? -LANE : 0); if (near) fxBurst(cx, .6, cz, 30, 4, [0xb59a76, 0x8f7a5c], 1.1, 2);
    }
    for (const m of j.parts) if (!keep.has(m)) scene.remove(m);
    jamObs = jamObs.filter(o => o.owner !== j);
    jams = jams.filter(q => q !== j); if (stuckJ === j) leaveStuck();
    routeT = 0;
  }
  function clearAll(){ for (const j of jams.slice()) clear(j, true); jams = []; jamObs = []; plan = []; stuckJ = null; honkQ = []; if (glow) hideGlow(); }
  function hideGlow(){ const pa = glow.geometry.attributes.position; for (let k = 0; k < GN; k++) pa.setXYZ(k, 0, -80, 0); pa.needsUpdate = true; }
  function leaveStuck(){ stuckJ = null; placeName = ''; }

  // ---------------- every frame ----------------
  function lights(){
    if (!glow) glow = glowPoints(GN, 1.25);
    const pa = glow.geometry.attributes.position, ca = glow.geometry.attributes.color, br = .45 + lampLit * .75, blink = Math.floor(worldT * 2.2) % 2;
    let k = 0;
    const set = (x, y, z, r, g, b) => { if (k >= GN) return; pa.setXYZ(k, x, y, z); ca.setXYZ(k, r, g, b); k++; };
    for (const j of jams){
      for (const v of j.veh){ if (v.kind === 'bike') continue; const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = fz, rz = -fx, bk = v.half + .05, w = v.kind === 'auto' ? .5 : .7, y = v.kind === 'bus' ? 1 : .8;
        for (const sd of [-1, 1]) set(v.x - fx * bk + rx * w * sd, y, v.z - fz * bk + rz * w * sd, .95 * br, .1 * br, .06 * br); }
      if (j.truck && blink){ const v = j.truck, fx = Math.sin(v.h), fz = Math.cos(v.h); for (const e of [-1, 1]) for (const sd of [-1, 1]) set(v.x + fx * v.half * e + fz * 1.1 * sd, 1.1, v.z + fz * v.half * e - fx * 1.1 * sd, 1, .55, 0); }
    }
    for (; k < GN; k++) pa.setXYZ(k, 0, -80, 0);
    pa.needsUpdate = true; ca.needsUpdate = true;
  }
  function onLane(j, pl){
    if (!pl) return null;
    if (same(pl.a, j.a) && same(pl.b, j.b)) return { tail:j.tailA, lg:j.lg, lat:pl.lat, s:pl.s };
    if (j.both && same(pl.a, j.b) && same(pl.b, j.a)) return { tail:j.tailB, lg:j.lg2, lat:pl.lat, s:pl.s };
    return null;
  }
  function frame(dt, L){
    if (!jams.length && !plan.length && !(L.jaam && L.jaam.every)) return;
    // planned jaams (level start and ambient ones)
    for (const p of plan) p.t -= dt;
    for (const p of plan.filter(q => q.t <= 0)){ if (p.ahead && !Roam.mayInterrupt()){ p.t = 6; continue; } if (p.ahead) Roam.interrupted(); plan.splice(plan.indexOf(p), 1); const j = p.ahead ? spawnAhead(L, p.life, false) : spawnRandom(L, p.life, false); if (j && p.announce) announce(j, onRoute(j)); }
    if (L.jaam && L.jaam.every){ spawnT -= dt; if (spawnT <= 0){ spawnT = L.jaam.every * (.75 + Math.random() * .5); if (!Roam.mayInterrupt()) spawnT = 8; else if (jams.length < (L.jaam.max || 4)){ const j = spawnAhead(L, 60 + Math.random() * 35, false); if (j) Roam.interrupted(); if (j && Math.random() < .65) announce(j, onRoute(j)); } } }
    const pl = playerLane(), sp = Math.abs(player.v);
    let stuck = null;
    for (const j of jams.slice()){
      j.life -= dt; if (j.life <= 0){ clear(j); continue; }
      const mx = j.lg.sx + j.lg.dx * j.lg.len / 2, mz = j.lg.sz + j.lg.dz * j.lg.len / 2, d = Math.hypot(mx - player.x, mz - player.z);
      // you find out about a jaam by seeing it
      if (!j.known && d < 80){ const on = onRoute(j); j.known = true; seenN++; if (on){ reroutes++; toast('Jaam! ' + j.C.sign + ' near ' + j.name + '. Finding another way', 'bad', 2200); routeT = 0; } }
      const ln = onLane(j, pl);
      if (ln && ln.s < ln.tail + 2 && ln.s > ln.tail - 45 && Math.abs(ln.lat) < 2.6 && sp < 1.2) stuck = j;
      // squeezing past on the wrong side
      if (pl && same(pl.a, j.a) && same(pl.b, j.b) && pl.lat < -4.2 && pl.s > j.tailA && pl.s < j.lg.len - 6 && wrongSaid !== j && sp > 2){ wrongSaid = j; toast('Wrong side! Watch for oncoming traffic', 'bad', 1600); if (sayCool <= 0) say(pick(['Auto wala', 'Bike wala', 'Truck driver']), pick([['Oye! Ulta kahan ja raha hai?', 'Oi! Where are you going on the wrong side?'], ['Hero banega? Line mein lag!', 'Trying to be a hero? Get in line!']])[0], '', 2200); stat('wrongSide'); }
      // the baraat dances, the vendor walks
      if (j.baraat && d < 120) for (const dn of j.baraat.mesh.userData.dancers){ dn.m.position.y = Math.abs(Math.sin(worldT * 7 + dn.ph)) * .25; dn.m.rotation.y = Math.sin(worldT * 3 + dn.ph) * .6; dn.arms.rotation.z = Math.sin(worldT * 8 + dn.ph) * .5; }
      if (j.vendor && d < 120){ const v = j.vendor; v.s += v.dir * .9 * dt; if (v.s > j.lg.len - 12 || v.s < j.tailA + 1) v.dir *= -1; const [x, z] = lanePt(j.lg, v.s, 2.9); v.m.position.set(x, 0, z); v.m.rotation.y = Math.atan2(j.lg.dx * v.dir, j.lg.dz * v.dir); }
      if (j.tag){ j.tag.position.y = 4.6 + Math.sin(worldT * 3) * .15; j.tag.visible = Math.hypot(j.tag.position.x - player.x, j.tag.position.z - player.z) > 22; }
      if (j.puddle) water(j, dt);
      // ambient honking when you're near a jaam
      if (d < 70 && Math.random() < dt * .8){ const v = pick(j.veh); if (v) Sound.honk(v.kind, clamp(1 - Math.hypot(v.x - player.x, v.z - player.z) / 70, .08, .6)); }
    }
    if (stuck){
      if (stuckJ !== stuck){ stuckJ = stuck; stuck.stuckT = 0; }
      stuck.stuckT += dt;
      if (stuck.stuckT > 1.5 && !stuck.said && sayCool <= 0){ stuck.said = true; const [l, s] = pick(stuck.C.lines); say(stuck.C.who, l, s, 3600); }
      if (stuck.vendor && !stuck.vendSaid && stuck.stuckT > 6 && sayCool <= 0 && Math.hypot(stuck.vendor.m.position.x - player.x, stuck.vendor.m.position.z - player.z) < 9){ stuck.vendSaid = true; const [l, s] = pick(VEND); say('Bhutta wala', l, s, 3000); }
      if (stuck.stuckT > 14 && stuck.lineN < 2 && sayCool <= 0 && Math.random() < dt * .25){ stuck.lineN++; const [l, s] = pick(STUCK); say(pick(['Auto wala', 'Bike wala', 'Taxi uncle', 'Bus conductor']), l, s, 3000); }
      $('mPlace').textContent = 'JAAM near ' + stuck.name + ' · clears in about ' + fmt(Math.max(5, Math.ceil(stuck.life / 5) * 5));
    } else if (stuckJ) leaveStuck();
    for (const h of honkQ) h.t -= dt;
    for (const h of honkQ.filter(q => q.t <= 0)){ honkQ.splice(honkQ.indexOf(h), 1); Sound.honk(h.kind, h.vol); }
    lights();
  }
  function water(j, dt){
    const p = j.puddle, sp = Math.abs(player.v);
    if (Math.hypot(player.x - p.x, player.z - p.z) > p.r || sp < 1.5) return;
    player.v *= Math.pow(.55, dt);
    if (Math.random() < .5) for (const sd of [-1, 1]) fx(player.x + Math.cos(player.h) * sd, .3, player.z - Math.sin(player.h) * sd, Math.cos(player.h) * sd * 2.5, 2 + sp * .25, -Math.sin(player.h) * sd * 2.5, .7, 0xcfe3ee, 9, .7);
    if (sp * 3.6 > 22 && worldT - waterHit > 4){ waterHit = worldT; damage = Math.min(100, damage + 8 * drive.armor); cam.shake = .25; toast('Engine mein paani! +8% damage. Slow down in water', 'bad', 1800); if (sayCool <= 0){ const [l, s] = j.C.lines[0]; say(j.C.who, l, s, 2600); } if (damage >= 100) finish(false, 'The engine flooded in the waterlogged road.'); }
  }
  // is this jaam on the route the player is following right now?
  function onRoute(j){
    const path = routePath.filter(isNodePt).map(toNode);
    for (let k = 0; k + 1 < path.length; k++){ const a = path[k], b = path[k + 1]; if ((same(a, j.a) && same(b, j.b)) || (j.both && same(a, j.b) && same(b, j.a))) return true; }
    return false;
  }

  // ---------------- hooks ----------------
  return {
    levelStart(L){
      clearAll(); reroutes = 0; seenN = 0; wrongSaid = null;
      if (!INDIA || L.race || L.tag || L.free || L.follow || L.test || L.shift) return;
      const J = L.jaam;
      if (J){
        // the first jaam sits on the road you'll take; you only find out when you see it (or the radio tells you)
        for (let k = 0; k < (J.n || 3); k++) plan.push({ t:k === 0 ? .6 : 1 + k * .3, ahead:k === 0, life:80 + Math.random() * 40, announce:false });
        spawnT = J.every * (.7 + Math.random() * .4);
      } else if (Math.random() < .55) plan.push({ t:25 + Math.random() * 45, ahead:Math.random() < .6, life:50 + Math.random() * 30, announce:Math.random() < .6 });
    },
    frame(dt){ const L = LEVELS[curLevel]; if (state === 'play') frame(dt, L); else if (jams.length) lights(); },
    clear:clearAll,
    // for the route and the AI: jaams the player knows about, or all of them
    blocked(a, b){ for (const j of jams) if (j.known && ((same(j.a, a) && same(j.b, b)) || (j.both && same(j.a, b) && same(j.b, a)))) return true; return false; },
    blockedAI(a, b){ for (const j of jams) if ((same(j.a, a) && same(j.b, b)) || (j.both && same(j.a, b) && same(j.b, a))) return true; return false; },
    onHorn(){
      if (!stuckJ) return false;
      for (let k = 0; k < 3 + (Math.random() * 3 | 0); k++){ const v = pick(stuckJ.veh); if (v) honkQ.push({ t:.25 + k * (.18 + Math.random() * .25), kind:v.kind, vol:clamp(1 - Math.hypot(v.x - player.x, v.z - player.z) / 50, .15, .8) }); }
      if (sayCool <= 0){ const [l, s] = pick(STUCK); say(pick(['Auto wala', 'Bike wala', 'Taxi uncle']), l, s, 2600); }
      if (stat('jaamHonk') >= 20) ach('pompom');
      return true;
    },
    drawMap(c){
      for (const j of jams){
        if (!j.known) continue;
        const pulse = .65 + Math.sin(worldT * 5) * .35;
        c.strokeStyle = `rgba(255,59,48,${pulse})`; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath();
        const o = j.both ? -LANE : 0, [x0, z0] = lanePt(j.lg, 1, o), [x1, z1] = lanePt(j.lg, j.lg.len - 1, o); c.moveTo(x0, z0); c.lineTo(x1, z1); c.stroke();
      }
    },
    objText(g, L){
      if (!g || !L.stops) return null;
      const d = Math.round(Math.hypot(g.x - player.x, g.z - player.z)), [h, m, what] = L.deadline || [];
      return `${L.stops[gi] || 'Checkpoint'} · ${d} m` + (L.deadline ? ` · ${clock(h, m, timeLeft)}, ${what} at ${clock(h, m, 0)}` : '');
    },
    lateMsg(L){ if (!L.deadline) return null; const [h, m] = L.deadline; return L.lateMsg || `It's ${clock(h, m, 0)} and you're still stuck in Rang Nagar traffic.`; },
    result(L, tip){
      if (!L.jaam) return null;
      const [h, m, what] = L.deadline || [9, 30, 'deadline'], spare = Math.floor(timeLeft / 10);
      if (timeLeft >= 30) ach('ontime'); if (reroutes >= 3) ach('shortcut');
      return { reason:`Pahunch gaye! You made it at ${clock(h, m, timeLeft)}, ${spare} minute${spare === 1 ? '' : 's'} before the ${what}. You ran into ${seenN} jaam${seenN === 1 ? '' : 's'} and the route changed ${reroutes} time${reroutes === 1 ? '' : 's'}.` + (tip || '') };
    },
    get count(){ return jams.length; },
  };
})();
ACH.push(
  ['jaam', 'Jaam Mein Phase', 'Sit in a jaam until it clears.'],
  ['pompom', 'Pom Pom', 'Honk in a jaam 20 times. It did not help.'],
  ['shortcut', 'Shortcut King', 'Finish a jaam mission after the route changed 3 times.'],
  ['ontime', 'Time Pe Pahuncha', 'Finish a jaam mission with 30 seconds to spare.'],
);
renderAch();
