'use strict';
// Metro Drive · On foot (Free Roam): stop, press F to get out of the car, walk or run, hold up a shop with T,
// then run back to your car and lose the police. Nobody gets shot: you only wave the pistol and the shopkeeper
// fills the bag. The cash counts once you've escaped (roam.js keeps it as "loot" until then).
// Stealing: walk up to any car, auto or bike that isn't going fast (they slow down near people on foot), a car
// parked at the kerb or in a parking lot, or a scooter or motorbike parked outside the shops, and press F. A driver
// jumps out shouting and runs off; a parked one gets hot-wired. Hold Shift to run (on touch, keep the pedal down). Every car you leave behind stays parked where you
// left it (grey squares on the map) and F gets you back into it.
const Foot = (() => {
  const tobs = [];             // your parked car, so traffic stops for it (traffic.js reads this)
  const left = [];             // cars you swapped for another at a metro station: still parked where you left them
  const shops = [];
  let on = false, man = null, gun = null, car = null, saved = null, ph = 0, spd = 0, yaw = 0, y = 0, rob = null, hint = null, bF = null, bT = null, alarmT = 0, built = false;
  const R = .35;
  const DEF = [
    { name:'Sharma Kirana Store', owner:'Sharma ji', loot:[220, 380], stars:1, t:5 },
    { name:'Verma Medical Hall', owner:'Verma ji', loot:[300, 480], stars:1, t:6 },
    { name:'Gupta Sweets', owner:'Gupta ji', loot:[400, 650], stars:2, t:7 },
    { name:'Bansal Hardware', owner:'Bansal uncle', loot:[450, 700], stars:2, t:7 },
    { name:'Raju Mobile Point', owner:'Raju', loot:[800, 1200], stars:3, t:9 },
    { name:'Lakshmi Jewellers', owner:'Seth Kishorilal', loot:[1500, 2400], stars:4, t:12 },
  ];
  const LINES = [
    ['Arre bhai, goli mat chalana! Sab le lo!', "Don't shoot, brother! Take it all!"],
    ['Le lo, le lo! Galla khali kar deta hoon...', "Take it! I'm emptying the till..."],
    ['Bhagwan ke liye! Mere bachche chhote hain!', 'For God\'s sake, my kids are small!'],
    ['Ye lo... par CCTV mein sab record ho raha hai!', 'Here... but the CCTV is recording everything!'],
  ];
  const pick = a => a[Math.random() * a.length | 0];
  const allowed = () => Roam.active() && state === 'play';
  const STEAL = { car:'car', auto:'auto', bike:'bike' }, KEEP = 6;
  const JACK = {
    car:[['Arre! Meri gaadi! Abhi EMI bhi baaki hai!', "Hey! My car! I haven't even paid off the loan!"], ['Bhai sahab, kam se kam tiffin toh nikalne do!', 'At least let me take my lunchbox out!'], ['Dinner tak lauta dena, haan?', 'Bring it back by dinner, okay?']],
    auto:[['Meri roti-rozi hai ye auto! Police! Police!', 'This auto is my livelihood! Police! Police!'], ['Meter toh band kar do kam se kam!', 'At least switch the meter off!']],
    bike:[['Helmet toh de do kam se kam!', 'At least give me the helmet!'], ['Papa ki bike hai! Ghar pe maar padegi!', "It's my dad's bike! I'll get thrashed at home!"]],
  };
  const WHO = { car:'Car owner', auto:'Auto-wala', bike:'Bike-wala' };
  const peds = [];            // drivers running off after you take their ride
  let curPaint = null, stolen = false, runT = 0;
  // the closest plain paint to a traffic car's colour, so the car you steal looks like the one you took
  function paintFor(hex){
    let bi = 0, bd = Infinity;
    PAINTS.forEach((q, i) => { if (q.art || q.roof != null) return; let d = 0; for (const k of [16, 8, 0]) d += (((q.hex >> k) & 255) - ((hex >> k) & 255)) ** 2; if (d < bd){ bd = d; bi = i; } });
    return bi;
  }
  // the garage car closest to a traffic vehicle: the same 3D model if the garage has it, else the same body shape
  const rideId = o => {
    if (o.kind === 'auto' || o.kind === 'bike') return o.kind;
    const m = o.mesh && o.mesh.userData.standIn, c = m && CARS.find(q => q.model === m && !q.vehicle);
    if (c && (c.id !== 'rusty' || o.rusty)) return c.id;
    return o.rusty ? 'rusty' : ({ hatch:'hatch', sedan:'sedan', suv:'suv', ev:'ev', coupe:'coupe' })[o.body] || 'sedan';
  };
  const rideName = o => o.kind === 'auto' ? 'auto' : o.kind === 'bike' ? 'bike' : 'car';

  // ---------------- the player on foot ----------------
  function makeMan(){
    man = Human.make(Math.random, { kind:'shirt' }); man.visible = false; scene.add(man);
    const B = man.userData.human.B, mat = vm(0x1b1c1f, .35, .75);
    gun = new THREE.Group();
    const barrel = new THREE.Mesh(VBOX, mat); barrel.scale.set(.036, .2, .05); barrel.position.set(0, -.36, .015); gun.add(barrel);
    const grip = new THREE.Mesh(VBOX, mat); grip.scale.set(.032, .05, .11); grip.position.set(0, -.29, -.05); gun.add(grip);
    gun.visible = false; B.foreR.add(gun);
  }
  function aim(v){
    const h = man.userData.human, B = h.B;
    if (v){ h.raise = 1; B.armR.rotation.set(-1.5, 0, -.05); B.foreR.rotation.set(0, 0, 0); gun.visible = true; }
    else { h.raise = 0; B.armR.rotation.set(0, 0, -.07); B.foreR.rotation.set(-.15, 0, 0); }
  }
  function handsUp(k, v){
    const h = k.man.userData.human, B = h.B;
    if (v){ h.raise = 1; B.armL.rotation.set(0, 0, 2.6); B.armR.rotation.set(0, 0, -2.6); B.foreL.rotation.set(-.5, 0, 0); B.foreR.rotation.set(-.5, 0, 0); }
    else { h.raise = 0; B.armL.rotation.set(0, 0, .07); B.armR.rotation.set(0, 0, -.07); B.foreL.rotation.set(-.15, 0, 0); B.foreR.rotation.set(-.15, 0, 0); }
  }

  // ---------------- shops you can hold up ----------------
  function marker(d){
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = 'rgba(20,20,24,.78)'; x.beginPath(); x.roundRect ? x.roundRect(8, 70, 240, 48, 12) : x.rect(8, 70, 240, 48); x.fill();
    x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(128, 36, 32, 0, 7); x.fill();
    x.fillStyle = '#2a1c00'; x.font = '700 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('₹', 128, 38);
    x.fillStyle = '#fff'; x.font = '600 24px "Chakra Petch",sans-serif'; x.fillText(d.name, 128, 95);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, transparent:true, depthWrite:false, toneMapped:false })); s.scale.set(2.4, 1.2, 1);
    return s;
  }
  function buildShops(){
    built = true;
    const avoid = Roam._debug().places.map(q => [q.x, q.z]);
    const cand = blocks.filter(b => b.type === 'build').sort(() => Math.random() - .5);
    for (const d of DEF){
      for (const b of cand){
        const top = Math.random() < .5, fixed = top ? b.z0 + 1.6 : b.z1 - 1.6, out = top ? -1 : 1;
        const along = b.x0 + 9 + Math.random() * (b.x1 - b.x0 - 18), kx = along, kz = fixed + out * .4;
        if (nearMouth(kx, kz, 4)) continue;
        if (avoid.some(([x, z]) => Math.hypot(x - kx, z - kz) < 40) || shops.some(s => Math.hypot(s.x - kx, s.z - kz) < 90)) continue;
        const k = { d, x:kx, z:kz, h:out > 0 ? 0 : Math.PI, sx:kx, sz:fixed + out * 1.45, robbed:false, reopen:0, closeT:0 };
        k.man = Human.make(Math.random, { kind:'kurta' }); k.man.position.set(kx, .3, kz); k.man.rotation.y = k.h;
        k.mark = marker(d); k.mark.position.set(kx, 3.1, kz);
        shops.push(k); break;
      }
    }
  }
  function showShops(v){ for (const k of shops){ if (v && !k.robbed){ scene.add(k.man, k.mark); handsUp(k, false); } else { scene.remove(k.man); scene.remove(k.mark); } } }
  function nearShop(){ const p = player; let best = null, bd = 3.2; for (const k of shops){ if (k.robbed) continue; const d = Math.hypot(p.x - k.sx, p.z - k.sz); if (d < bd){ bd = d; best = k; } } return best; }

  // ---------------- getting in and out ----------------
  function inBuilding(x, z){
    const b = blockAt(Math.floor(x / P), Math.floor(z / P));
    if (b && b.foot) return b.foot.some(q => x > q.x0 - R && x < q.x1 + R && z > q.z0 - R && z < q.z1 + R);
    return !!b && b.type === 'build' && x > b.x0 + 1.6 - R && x < b.x1 - 1.6 + R && z > b.z0 + 1.6 - R && z < b.z1 - 1.6 + R;
  }
  function exit(){
    if (on || !allowed()) return;
    if (Math.abs(player.v) > 1.5) return toast('Stop the car first', 'info', 1100);
    if (player.fly) return toast("You can't get out on the flyover", 'info', 1300);
    if (!man) makeMan();
    const p = player, side = (p.kind === 'bike' ? .9 : 1.7);
    saved = { half:p.half, offs:p.offs, cr:p.cr };
    car = { x:p.x, z:p.z, h:p.h, v:0, half:p.half || 2.2, offs:p.offs || OFFS, cr:p.cr || CR, kind:p.kind };
    tobs.length = 0; tobs.push(car);
    let rx = -Math.cos(p.h) * side, rz = Math.sin(p.h) * side;
    if (inBuilding(p.x + rx, p.z + rz)){ rx = -rx; rz = -rz; }
    p.x += rx; p.z += rz; p.v = 0; p.half = .01; p.offs = [0]; p.cr = R; spd = 0;
    on = true; yaw = p.h; man.visible = true; aim(false); gun.visible = false;
    if (cam.mode === 2) cam.mode = 0;
    Sound.tone(150, .12, 'square', .07); Sound.skid(0);
  }
  function enter(){
    if (!on || rob) return;
    const p = player;
    if (car.gone) return toast(car.gone === 'home' ? 'That car is in your safehouse garage. Take it out there, or steal another' : 'Pappu Bhai kept that one. Steal another, or walk to one of your parked cars', 'info', 2200);
    if (Math.hypot(p.x - car.x, p.z - car.z) > 3.8) return toast('Walk back to your car, or up to any stopped car to steal it', 'info', 1600);
    restore(true); Sound.tone(150, .12, 'square', .07);
  }
  // ---------------- taking other cars ----------------
  // how far the walker is from the body of a vehicle (0 = touching it)
  function gap(o){
    const dx = player.x - o.x, dz = player.z - o.z, s = Math.sin(o.h), c = Math.cos(o.h);
    const half = o.half || (o.mesh && o.mesh.userData.half) || 2.1, wide = o.kind === 'bike' || o.life ? .4 : .9;
    const al = Math.abs(dx * s + dz * c) - half, ac = Math.abs(dx * c - dz * s) - wide;
    return Math.hypot(Math.max(0, al), Math.max(0, ac));
  }
  function nearRide(){
    for (const o of left) if (gap(o) < 1.6) return { o, mine:true };
    let best = null, bd = Infinity, from = null;
    const consider = (o, src, reach) => { const g = gap(o); if (g < reach && g < bd){ bd = g; best = o; from = src; } };
    for (const o of traffic){
      if (o.amb || o.target || o.baraat || !STEAL[o.kind] || Math.abs(o.v) > 9 || (o.fy || 0) > .5) continue;
      consider(o, 'traffic', 4);
    }
    // parked cars (kerbs and parking lots), but not the ones you left about yourself
    for (const o of parked){ if (!o.mesh || o.id !== undefined || (o.x - player.x) ** 2 + (o.z - player.z) ** 2 > 64) continue; consider(o, 'parked', 1.8); }
    // scooters and motorbikes parked outside the shops (streetlife.js)
    for (const o of Life.bikes){ if (!o.on || (o.x - player.x) ** 2 + (o.z - player.z) ** 2 > 16) continue; consider(o, 'life', 1.4); }
    return best ? { o:best, src:from } : null;
  }
  const rideLabel = r => r.src === 'life' ? (r.o.kind === 'scooter' ? 'scooter' : 'motorbike') : r.src === 'parked' ? 'parked car' : rideName(r.o);
  function useF(){
    if (!on) return exit();
    if (rob) return;
    if (!car.gone && Math.hypot(player.x - car.x, player.z - car.z) <= 3.8) return enter();
    const r = nearRide();
    if (r && r.mine) return retake(r.o);
    if (r) return jack(r.o, r.src);
    enter();
  }
  function jack(o, src){
    src = src || 'traffic';
    const kind = src === 'life' ? 'bike' : src === 'parked' ? 'car' : rideName(o), id = src === 'life' ? 'bike' : rideId(o);
    const paint = src === 'life' ? paintFor(o.color) : kind === 'car' ? paintFor(o.col != null ? o.col : 0x8e979f) : kind === 'auto' ? 13 : Math.random() * 10 | 0;
    if (src === 'traffic'){ const i = traffic.indexOf(o); if (i < 0) return; traffic.splice(i, 1); scene.remove(o.mesh); }
    else if (src === 'parked'){ const i = parked.indexOf(o); if (i < 0) return; parked.splice(i, 1); scene.remove(o.mesh); }
    else Life.take(o);
    swapCar(o.x, o.z, o.h, id, paint); stolen = true; restore(true);
    Sound.tone(220, .08, 'square', .08); setTimeout(() => Sound.tone(330, .1, 'square', .07), 90); cam.shake = .15;
    if (src !== 'traffic'){
      // nobody in it: hot-wire it. Now and then a parked car's alarm goes off
      toast(src === 'life' ? 'Two wires, one kick-start… it\'s yours' : 'Hot-wired! It\'s yours', 'info', 1600);
      if (src === 'parked' && Math.random() < .35){ toast('Car alarm!', 'bad', 1400); for (let k = 0; k < 8; k++) setTimeout(() => Sound.tone(k % 2 ? 880 : 660, .22, 'square', .05), k * 260); }
      Roam.jacked(kind, carById(id).name, true);
      return;
    }
    // the driver hops out on the kerb side and runs back the way they came
    const m = Human.make(Math.random, { kind:Math.random() < .5 ? 'shirt' : 'kurta' }), sx = -Math.cos(o.h) * SIDE * 1.6, sz = Math.sin(o.h) * SIDE * 1.6;
    m.position.set(o.x + sx, 0, o.z + sz); m.rotation.y = o.h + Math.PI; scene.add(m);
    peds.push({ m, x:o.x + sx, z:o.z + sz, h:o.h + Math.PI, t:0, ph:0 });
    const l = pick(JACK[kind]); say(WHO[kind], l[0], l[1], 3000);
    Roam.jacked(kind, carById(id).name);
  }
  function retake(pk){
    const i = left.indexOf(pk); if (i < 0) return;
    left.splice(i, 1); const j = parked.indexOf(pk); if (j >= 0) parked.splice(j, 1); scene.remove(pk.mesh);
    swapCar(pk.x, pk.z, pk.h, pk.id, pk.paint); damage = pk.dmg || 0; stolen = !!pk.stolen; restore(true);
    Sound.tone(150, .12, 'square', .07); toast('Back in the ' + carById(pk.id).name, 'info', 1300);
  }
  function pedTick(dt){
    for (const q of peds.slice()){
      q.t += dt; const sp = q.t < .5 ? 0 : 3.4;
      q.x += Math.sin(q.h) * sp * dt; q.z += Math.cos(q.h) * sp * dt; q.ph += dt * sp * 2.6;
      q.m.position.set(q.x, 0, q.z); q.m.rotation.y = q.h;
      if (sp) Human.walk(q.m, q.ph, 1); else Human.idle(q.m, worldT);
      if (q.t > 7){ scene.remove(q.m); peds.splice(peds.indexOf(q), 1); }
    }
  }
  function restore(toCar){
    if (!on) return;
    const p = player;
    if (toCar){ p.x = car.x; p.z = car.z; p.h = car.h; }
    p.v = 0; p.half = saved.half; p.offs = saved.offs; p.cr = saved.cr;
    tobs.length = 0; on = false; rob = null; if (man){ man.visible = false; aim(false); gun.visible = false; }
    $('parkMeter').classList.add('hidden');
  }

  // ---------------- the hold-up ----------------
  function startRob(){
    if (!on || rob || !allowed()) return;
    const k = nearShop(); if (!k) return toast('Walk up to a shop with a ₹ sign', 'info', 1300);
    const p = player, [lo, hi] = k.d.loot;
    rob = { k, t:0, lock:.6, loot:Math.round((lo + Math.random() * (hi - lo)) / 10) * 10 };
    p.h = Math.atan2(k.x - p.x, k.z - p.z); spd = 0;
    aim(true); handsUp(k, true); const l = pick(LINES); say(k.d.owner, l[0], l[1], 3400);
    alarmT = 0;
  }
  function robTick(dt){
    const k = rob.k; rob.t += dt; rob.lock -= dt; alarmT -= dt;
    if (!rob.called && rob.t > k.d.t * .4){ rob.called = true; Roam.notice(); toast(k.d.owner + ' pressed the alarm!', 'bad', 1500); }
    if (alarmT <= 0){ alarmT = .45; Sound.tone(rob.t % .9 < .45 ? 980 : 760, .28, 'square', .045); }
    $('parkMeter').classList.remove('hidden'); $('pmText').textContent = 'HAATH UPAR! Filling the bag… ' + money(Math.round(rob.loot * Math.min(1, rob.t / k.d.t) / 10) * 10);
    $('parkFill').style.width = clamp(rob.t / k.d.t, 0, 1) * 100 + '%';
    if (rob.t >= k.d.t) endRob(true);
  }
  function endRob(full){
    const k = rob.k, share = full ? 1 : clamp(rob.t / k.d.t, 0, 1) * .8, amt = Math.round(rob.loot * share / 10) * 10;
    rob = null; $('parkMeter').classList.add('hidden'); aim(false);
    k.robbed = true; k.closeT = 3.5; k.reopen = worldT + 300; scene.remove(k.mark);
    Roam.alarm(k.d.stars, amt, k.d.name);
    toast(full ? `Got ${money(amt)}! Bhaago, run to your car` : `You ran off with only ${money(amt)}`, 'bad', 2400);
    setTimeout(() => { if (on || Roam.active()) say(k.d.owner, 'Chor! Chor! Police ko bulao!', 'Thief! Thief! Call the police!', 2600); }, 1200);
  }

  // ---------------- moving about ----------------
  function collideFoot(){
    const p = player, bi = Math.floor(p.x / P), bj = Math.floor(p.z / P), seen = [];
    for (let i = bi - 1; i <= bi + 1; i++) for (let j = bj - 1; j <= bj + 1; j++){
      const bk = blockAt(i, j); if (!bk || bk.type !== 'build' || seen.includes(bk)) continue; seen.push(bk);
      for (const q of bk.foot || [{ x0:bk.x0 + 1.6, x1:bk.x1 - 1.6, z0:bk.z0 + 1.6, z1:bk.z1 - 1.6 }]){
      const { x0, x1, z0, z1 } = q;
      const qx = clamp(p.x, x0, x1), qz = clamp(p.z, z0, z1), dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 < 1e-8){ const pen = [[p.x - x0, -1, 0], [x1 - p.x, 1, 0], [p.z - z0, 0, -1], [z1 - p.z, 0, 1]].sort((u, w) => u[0] - w[0])[0]; p.x += pen[1] * (pen[0] + R); p.z += pen[2] * (pen[0] + R); }
      else { const d = Math.sqrt(d2); p.x += dx / d * (R - d); p.z += dz / d * (R - d); }
      }
    }
    p.x = clamp(p.x, -HALF + R, SIZE + HALF - R); p.z = clamp(p.z, -HALF + R, SIZE + HALF - R);
    for (const list of [traffic, cows, policeObs, jamObs, Roam.obs, tobs]) for (const o of list){
      if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 > 49) continue;
      const oo = o.offs || OFFS, ocr = o.cr || CR;
      for (const off of oo){
        const bx = o.x + Math.sin(o.h) * off, bz = o.z + Math.cos(o.h) * off, dx = p.x - bx, dz = p.z - bz, d = Math.hypot(dx, dz);
        if (d >= R + ocr || d < 1e-5) continue;
        p.x += dx / d * (R + ocr - d); p.z += dz / d * (R + ocr - d);
        if (o.v && Math.abs(o.v) > 5 && !o.parked){ cam.shake = .3; spd = 0; }
      }
    }
  }
  function step(dt){
    if (!on) return 0;
    const p = player;
    if (rob){
      robTick(dt);
      if (rob && rob.lock <= 0 && (input.gas || input.brake)) endRob(false);
    } else {
      // W/S walk away from / toward the camera, A/D walk left / right of it; you turn to face where you're going.
      // The camera only swings round behind you while you walk forward, so it never spins with you.
      const live = state === 'play';
      const fw = live ? (input.gas ? 1 : 0) - (input.brake ? 1 : 0) : 0;
      const st = live ? (touch.wheelHeld ? clamp(touch.wheelAngle / WMAX, -1, 1) : ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0)) : 0;
      const mx = Math.sin(yaw) * fw - Math.cos(yaw) * st, mz = Math.cos(yaw) * fw + Math.sin(yaw) * st, m = Math.hypot(mx, mz);
      if (m > .1){
        const want = Math.atan2(mx, mz); let dh = want - p.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        p.h += clamp(dh, -12 * dt, 12 * dt);
        if (fw > 0){ let dy = p.h - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * Math.min(1, 2.2 * dt); }
      }
      // Shift runs; on touch, keeping the pedal down breaks into a run after a moment
      runT = live && touch.gas ? runT + dt : 0;
      const run = live && (keys.ShiftLeft || keys.ShiftRight || runT > 1.1);
      spd = approach(spd, m > .1 ? (run ? 8.2 : 4.8) : 0, 18 * dt);
      p.x += Math.sin(p.h) * spd * dt; p.z += Math.cos(p.h) * spd * dt;
    }
    collideFoot();
    p.v = 0; p.rpm = 800; p.skid = 0;
    return 0;
  }

  // ---------------- every frame ----------------
  function ui(){
    if (hint) return;
    hint = document.createElement('div'); hint.id = 'footHint'; hint.className = 'glass hidden'; $('hud').appendChild(hint);
    bF = document.createElement('button'); bF.id = 'bFoot'; bF.className = 'glass hidden roam-act'; bF.onclick = () => useF(); $('hud').appendChild(bF);
    bT = document.createElement('button'); bT.id = 'bRob'; bT.className = 'glass hidden roam-act'; bT.textContent = '🔫 Rob · T'; bT.onclick = () => startRob(); $('hud').appendChild(bT);
  }
  function frame(dt){
    if (!built && Roam.active()) buildShops(), showShops(true);
    if (!Roam.active()){ if (hint) { hint.classList.add('hidden'); bF.classList.add('hidden'); bT.classList.add('hidden'); } return; }
    ui();
    const p = player;
    pedTick(dt);
    // shopkeepers: idle, then pull the shutter down a few seconds after a hold-up; reopen after a while
    for (const k of shops){
      if (k.robbed && k.closeT > 0){ k.closeT -= dt; if (k.closeT <= 0) scene.remove(k.man); }
      if (k.robbed && k.closeT <= 0 && worldT > k.reopen){ k.robbed = false; scene.add(k.man, k.mark); handsUp(k, false); }
      if (!k.robbed){ if (Math.hypot(k.x - p.x, k.z - p.z) < 70){ Human.idle(k.man, worldT); k.man.rotation.y = k.h; } k.mark.position.y = 3.1 + Math.sin(worldT * 2.5 + k.x) * .1; }
      else if (k.closeT > 0){ k.man.rotation.y = k.h; }
    }
    if (on){
      const ground = (() => { const b = blockAt(Math.floor(p.x / P), Math.floor(p.z / P)); return b && b.type !== 'lot' && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && (!b.rects || solidAt(p.x, p.z)) ? .3 : 0; })();
      y = approach(y, ground, dt * 2.5);
      man.position.set(p.x, y, p.z); man.rotation.y = p.h;
      if (Math.abs(spd) > .2){
        ph += dt * Math.abs(spd) * (spd > 5.5 ? 1.9 : 2.4); Human.walk(man, ph, clamp(Math.abs(spd) / 2, 0, 1));
        // running: lean in, longer strides, arms pumping with bent elbows
        if (spd > 5.5 && !rob){ const B = man.userData.human.B; B.spine.rotation.x = .2; for (const k of ['legL', 'legR', 'shinL', 'shinR']) B[k].rotation.x *= 1.5; B.armL.rotation.x *= 1.8; B.armR.rotation.x *= 1.8; B.foreL.rotation.x = B.foreR.rotation.x = -1.25; }
      } else Human.idle(man, worldT);
      if (rob) { const h = man.userData.human; h.B.armR.rotation.x = -1.5 + Math.sin(worldT * 9) * .03; }
      if (cam.mode === 2) cam.mode = 0;
    }
    // prompts and touch buttons
    const k = on && !rob ? nearShop() : null, dCar = on ? (car.gone ? Infinity : Math.hypot(p.x - car.x, p.z - car.z)) : 0, canExit = !on && state === 'play' && Math.abs(p.v) < 1.5;
    const ride = on && !rob && !k && dCar >= 3.8 ? nearRide() : null;
    let t = '';
    const mh = !rob ? Metro.hint() : '';
    if (rob) t = 'Keep your aim · moving away now means less cash';
    else if (k) t = `<b>T</b> Rob ${escHtml(k.d.name)} · ${'★'.repeat(k.d.stars)}`;
    else if (mh) t = mh;
    else if (on && dCar < 3.8) t = '<b>F</b> Get in the car';
    else if (ride && ride.mine) t = `<b>F</b> Get back in the ${escHtml(carById(ride.o.id).name)}`;
    else if (ride) t = `<b>F</b> Steal this ${rideLabel(ride)} · ★`;
    else if (on && car.gone) t = 'On foot · walk up to any car or scooter and press <b>F</b> to take it · <b>Shift</b> run';
    else if (on) t = Roam.loot() ? 'Run to your car! Hold <b>Shift</b> (white square on the map)' : 'On foot · <b>F</b> near your car to get in · <b>Shift</b> run';
    else if (canExit) t = '<b>F</b> Get out of the car';
    hint.innerHTML = t; hint.classList.toggle('hidden', !t || state !== 'play');
    bF.textContent = !on ? '🚶 Get out · F' : dCar >= 3.8 && ride && !ride.mine ? '🔑 Steal · F' : '🚗 Get in · F';
    bF.classList.toggle('hidden', state !== 'play' || !(on ? dCar < 3.8 || !!ride : canExit));
    bT.classList.toggle('hidden', !k || state !== 'play');
  }
  function drawMap(c){
    if (!Roam.active()) return;
    for (const k of shops){ if (k.robbed) continue; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(k.x, k.z, 5.5, 0, 7); c.fill(); c.save(); c.translate(k.x, k.z); c.rotate(-(player.h - Math.PI)); c.fillStyle = '#2a1c00'; c.font = '700 8px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 0, .5); c.restore(); }
    for (const o of left){ c.save(); c.translate(o.x, o.z); c.rotate(-o.h); c.fillStyle = 'rgba(200,205,210,.75)'; c.fillRect(-2.5, -4, 5, 8); c.restore(); }
    if (on && !car.gone){ c.save(); c.translate(car.x, car.z); c.rotate(-car.h); c.fillStyle = '#fff'; c.fillRect(-3, -5, 6, 10); c.restore(); }
  }
  // ---------------- for the metro (metro.js) ----------------
  // put the walker somewhere else (getting off at another station), or hide them while they ride
  function teleport(x, z, h){ if (!on) return; player.x = x; player.z = z; player.h = h; spd = 0; y = .3; man.position.set(x, y, z); }
  function hide(v){ if (man) man.visible = on && !v; }
  // a different car to drive from here: the one you came in stays where you left it, parked; this one becomes
  // "your car" (the white square on the map, the one F gets you into)
  function swapCar(x, z, h, carId, paint){
    if (!on) return;
    const p = player, old = p.mesh;
    old.remove(headL, headT); p.mesh = null;
    if (car.gone) scene.remove(old);   // handed over to Pappu Bhai: nothing left to park
    else {
      const pk = { x:car.x, z:car.z, h:car.h, v:0, half:car.half, offs:car.offs, cr:car.cr, mesh:old, id:drive.id, paint:curPaint != null ? curPaint : save.paint, dmg:damage, stolen }; parked.push(pk); left.push(pk);
      // only the last few stay parked about the city; the oldest one gets towed
      while (left.length > KEEP){ const q = left.shift(), j = parked.indexOf(q); if (j >= 0) parked.splice(j, 1); scene.remove(q.mesh); }
    }
    curPaint = paint; stolen = false;
    const fx = { half:p.half, offs:p.offs, cr:p.cr, kind:p.kind };
    buildPlayerCar(carId, paint);
    saved = { half:p.half, offs:p.offs, cr:p.cr };
    car = { x, z, h, v:0, half:p.half || 2.2, offs:p.offs || OFFS, cr:p.cr || CR, kind:p.kind };
    tobs.length = 0; tobs.push(car);
    p.mesh.position.set(x, 0, z); p.mesh.rotation.set(0, h, 0);
    Object.assign(p, { half:fx.half, offs:fx.offs, cr:fx.cr });
    drive = carById(carId); damage = 0;
  }
  // the car you're sitting in is taken off you (an export delivery, or parked in your safehouse): you're left standing
  // beside the empty spot
  function handOver(why){
    if (on) return false; exit(); if (!on) return false;
    car.gone = why || 'export'; tobs.length = 0; player.mesh.visible = false; stolen = false; return true;
  }
  // what you're driving, to keep in a safehouse garage
  const ride = () => ({ id:drive.id, paint:curPaint != null ? curPaint : save.paint, dmg:Math.round(damage), stolen });
  // a car out of a safehouse garage, at the kerb: get straight in
  function takeOut(x, z, h, c){
    if (!on) return;
    swapCar(x, z, h, c.id, c.paint); damage = c.dmg || 0; stolen = !!c.stolen; restore(true); Sound.tone(150, .12, 'square', .07);
  }
  function reset(show){ restore(false); left.length = 0; curPaint = null; stolen = false; for (const q of peds) scene.remove(q.m); peds.length = 0; for (const k of shops){ k.robbed = false; k.closeT = 0; } if (built) showShops(!!show); if (!show && hint){ hint.classList.add('hidden'); bF.classList.add('hidden'); bT.classList.add('hidden'); } }
  addEventListener('keydown', e => {
    if (e.repeat || !allowed()) return;
    if (e.code === 'KeyF') useF();
    if (e.code === 'KeyT') startRob();
  });
  return { get paint(){ return curPaint; }, get stolen(){ return stolen && !on; }, paintFor, handOver, ride, takeOut, get on(){ return on; }, get car(){ return car; }, get yaw(){ return yaw; }, get robbing(){ return !!rob; }, tobs, left, step, frame, drawMap, reset, exit, enter, startRob, teleport, hide, swapCar, _shops:shops };
})();
