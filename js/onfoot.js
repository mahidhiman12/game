'use strict';
// Metro Drive · On foot (Free Roam): stop, press F to get out of the car, walk or run, hold up a shop with T,
// then run back to your car and lose the police. Nobody gets shot: you only wave the pistol and the shopkeeper
// fills the bag. The cash counts once you've escaped (roam.js keeps it as "loot" until then).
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
    if (Math.hypot(p.x - car.x, p.z - car.z) > 3.8) return toast('Walk back to your car first (white square on the map)', 'info', 1500);
    restore(true); Sound.tone(150, .12, 'square', .07);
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
      spd = approach(spd, m > .1 ? 4.8 : 0, 18 * dt);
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
    bF = document.createElement('button'); bF.id = 'bFoot'; bF.className = 'glass hidden roam-act'; bF.onclick = () => on ? enter() : exit(); $('hud').appendChild(bF);
    bT = document.createElement('button'); bT.id = 'bRob'; bT.className = 'glass hidden roam-act'; bT.textContent = '🔫 Rob · T'; bT.onclick = () => startRob(); $('hud').appendChild(bT);
  }
  function frame(dt){
    if (!built && Roam.active()) buildShops(), showShops(true);
    if (!Roam.active()){ if (hint) { hint.classList.add('hidden'); bF.classList.add('hidden'); bT.classList.add('hidden'); } return; }
    ui();
    const p = player;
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
      if (Math.abs(spd) > .2){ ph += dt * Math.abs(spd) * 2.4; Human.walk(man, ph, clamp(Math.abs(spd) / 2, 0, 1)); } else Human.idle(man, worldT);
      if (rob) { const h = man.userData.human; h.B.armR.rotation.x = -1.5 + Math.sin(worldT * 9) * .03; }
      if (cam.mode === 2) cam.mode = 0;
    }
    // prompts and touch buttons
    const k = on && !rob ? nearShop() : null, dCar = on ? Math.hypot(p.x - car.x, p.z - car.z) : 0, canExit = !on && state === 'play' && Math.abs(p.v) < 1.5;
    let t = '';
    const mh = !rob ? Metro.hint() : '';
    if (rob) t = 'Keep your aim · moving away now means less cash';
    else if (k) t = `<b>T</b> Rob ${escHtml(k.d.name)} · ${'★'.repeat(k.d.stars)}`;
    else if (mh) t = mh;
    else if (on && dCar < 3.8) t = '<b>F</b> Get in the car';
    else if (on) t = Roam.loot() ? 'Run to your car! (white square on the map)' : 'On foot · <b>F</b> near your car to get in';
    else if (canExit) t = '<b>F</b> Get out of the car';
    hint.innerHTML = t; hint.classList.toggle('hidden', !t || state !== 'play');
    bF.textContent = on ? '🚗 Get in · F' : '🚶 Get out · F'; bF.classList.toggle('hidden', state !== 'play' || !(on ? dCar < 3.8 : canExit));
    bT.classList.toggle('hidden', !k || state !== 'play');
  }
  function drawMap(c){
    if (!Roam.active()) return;
    for (const k of shops){ if (k.robbed) continue; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(k.x, k.z, 5.5, 0, 7); c.fill(); c.save(); c.translate(k.x, k.z); c.rotate(-(player.h - Math.PI)); c.fillStyle = '#2a1c00'; c.font = '700 8px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 0, .5); c.restore(); }
    if (on){ c.save(); c.translate(car.x, car.z); c.rotate(-car.h); c.fillStyle = '#fff'; c.fillRect(-3, -5, 6, 10); c.restore(); }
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
    const pk = { x:car.x, z:car.z, h:car.h, v:0, half:car.half, offs:car.offs, cr:car.cr, mesh:old }; parked.push(pk); left.push(pk);
    const fx = { half:p.half, offs:p.offs, cr:p.cr, kind:p.kind };
    buildPlayerCar(carId, paint);
    saved = { half:p.half, offs:p.offs, cr:p.cr };
    car = { x, z, h, v:0, half:p.half || 2.2, offs:p.offs || OFFS, cr:p.cr || CR, kind:p.kind };
    tobs.length = 0; tobs.push(car);
    p.mesh.position.set(x, 0, z); p.mesh.rotation.set(0, h, 0);
    Object.assign(p, { half:fx.half, offs:fx.offs, cr:fx.cr });
    drive = carById(carId); damage = 0;
  }
  function reset(show){ restore(false); left.length = 0; for (const k of shops){ k.robbed = false; k.closeT = 0; } if (built) showShops(!!show); if (!show && hint){ hint.classList.add('hidden'); bF.classList.add('hidden'); bT.classList.add('hidden'); } }
  addEventListener('keydown', e => {
    if (e.repeat || !allowed()) return;
    if (e.code === 'KeyF'){ if (on) enter(); else exit(); }
    if (e.code === 'KeyT') startRob();
  });
  return { get on(){ return on; }, get car(){ return car; }, get yaw(){ return yaw; }, get robbing(){ return !!rob; }, tobs, left, step, frame, drawMap, reset, exit, enter, startRob, teleport, hide, swapCar, _shops:shops };
})();
