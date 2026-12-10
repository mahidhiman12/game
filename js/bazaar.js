'use strict';
// Metro Drive · The bazaar (Rang Nagar): an old-city market street on the road BAZAAR (core.js) describes. A gate at
// each end, tarp awnings and hanging shop boards down both footpaths, bunting strung across the road, crowds that
// spill onto the road and jump back when you come through, and cycle-rickshaws and handcarts creeping along the
// kerb. Traffic (traffic.js) caps its speed here and queues behind the rickshaws, so the whole street crawls.
const Bazaar = (() => {
  const obs = [];   // rickshaws and handcarts: solid for the player (game.js) and for traffic (traffic.js)
  if (!BAZAAR || !BAZAAR_SEG.size) return { obs, frame(){} };
  const R = rng(915), J = BAZAAR.j * P;
  const pick = a => a[R() * a.length | 0];
  // the stretches of road between junction boxes
  const runs = [];
  for (let i = BAZAAR.i0; i < BAZAAR.i1; i++) if (BAZAAR_SEG.has(segKey([i, BAZAAR.j], [i + 1, BAZAAR.j]))) runs.push([i * P + HALF, (i + 1) * P - HALF]);
  const X0 = runs[0][0], X1 = runs[runs.length - 1][1];
  const onRun = x => runs.some(([a, b]) => x > a && x < b);
  // is there a row of shops on side sd (-1: north, +1: south) at x?
  const shopsAt = (x, sd) => { const b = blockAt(Math.floor(x / P), Math.floor((J + sd * (HALF + 3)) / P)); return !!b && b.type === 'build'; };
  const sideOk = (x, sd, pad) => onRun(x) && shopsAt(x, sd) && !nearMouth(x, J + sd * (HALF + 1.5), pad);
  const colorGeo = (g, c) => tint(g, col(c));

  // ---------------- the street dressing (merged, built once) ----------------
  {
    const tarps = [], poles = [], flags = [], lines = [], stone = [], cream = [], boards = [], backs = [];
    const TARP = [0x2f6fd0, 0xe8641a, 0xc8282a, 0x2a9a5a, 0xf1c40f, 0x8e44ad, 0xe0d2b0];
    const FLAG = [0xff9933, 0xffffff, 0x138808, 0xc0392b, 0xf1c40f, 0x2e86c1, 0xec7fa9];
    for (const sd of [-1, 1]){
      // awnings: one tarp per shop front, sloping down towards the road, on two thin poles
      for (let x = X0 + 1.8; x < X1 - 1.5; x += 3.3){
        if (!sideOk(x, sd, 1.2)) continue;
        const g = new THREE.PlaneGeometry(3.15, 2.5); g.rotateX(-Math.PI / 2); g.rotateX(-sd * .25);
        g.translate(x, 3.05, J + sd * (HALF + 1.75)); tarps.push(colorGeo(g, pick(TARP)));
        for (const dx of [-1.5, 1.5]) boxAt(poles, .05, 2.5, .05, x + dx, .3 + 1.25, J + sd * (HALF + .55));
      }
      // shop boards hanging out over the footpath, readable from up and down the street
      for (let x = X0 + 3; x < X1 - 2; x += 4.5 + R() * 2.5){
        if (!sideOk(x, sd, 1.5)) continue;
        const cell = R() * 8 | 0, y = 4.5 + R() * 1.2, z = J + sd * (HALF + 2.3);
        for (const f of [1, -1]){
          const g = new THREE.PlaneGeometry(1.9, .95), uv = g.attributes.uv;
          for (let k = 0; k < uv.count; k++) uv.setXY(k, ((cell % 4) + uv.getX(k)) / 4, ((cell < 4 ? 1 : 0) + uv.getY(k)) / 2);
          g.rotateY(f * Math.PI / 2); g.translate(x + f * .03, y, z); boards.push(g);
        }
        boxAt(poles, .05, .05, 1.9, x, y + .52, z);
      }
    }
    // bunting: strings of little triangular flags across the street every few metres
    for (const [a, b] of runs) for (let x = a + 3; x < b - 2; x += 5.5){
      if (Math.abs(x - (X0 + 3)) < 2.5 || Math.abs(x - (X1 - 3)) < 2.5) continue;   // keep clear of the gates
      const za = J - HALF - 2, zb = J + HALF + 2, n = Math.round((zb - za) / .55);
      wire(lines, x, 6.6, za, x, 6.6, zb, .75);
      for (let k = 1; k < n; k++){
        const t = k / n, z = za + (zb - za) * t, y = 6.6 - .75 * 4 * t * (1 - t), g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, y, z - .2, x, y, z + .2, x, y - .42, z]), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 1, 0, 0, 1, 0, 0]), 3));
        flags.push(colorGeo(g, FLAG[(k + Math.round(x)) % FLAG.length]));
      }
    }
    // the gates: two sandstone pillars with little domes, a beam across with a stepped arch under it, the name board
    const gateXs = [X0 + 3, X1 - 3];
    for (const gx of gateXs){
      for (const sd of [-1, 1]){
        const z = J + sd * (HALF + 1);
        boxAt(stone, 1.2, 7, 1.2, gx, .3 + 3.5, z); boxAt(cream, 1.45, .25, 1.45, gx, 7.4, z);
        const d = new THREE.SphereGeometry(.65, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); d.translate(gx, 7.52, z); cream.push(d);
        boxAt(cream, 1.4, .3, 1.4, gx, .45, z);
      }
      boxAt(stone, .9, 1.1, W + 2.6, gx, 7.0, J);
      boxAt(cream, 1.0, .18, W + 2.8, gx, 6.4, J);
      for (let k = -5; k <= 5; k++){ const z = J + k * 1.15, h = .9 * (1 - (k / 5.6) ** 2); boxAt(stone, .7, h, 1.1, gx, 6.45 - h / 2, z); }
      boxAt(backs, .5, 2.4, 8.8, gx, 8.55, J);
    }
    const stoneMat = std(0xa8523a, .85);
    addMerged(tarps, std(0xffffff, .85, 0, { vertexColors:true, side:THREE.DoubleSide }), true, true);
    addMerged(flags, std(0xffffff, .8, 0, { vertexColors:true, side:THREE.DoubleSide }), false, false);
    addMerged(poles, std(0x5a5f66, .5, .6), true, true);
    addMerged(stone.concat(backs), stoneMat, true, true); addMerged(cream, std(0xe8dcc0, .8), true, true);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lines), 3));
    scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color:0x2a2a2a })));
    // shop board atlas: 8 made-up shops, Hindi above, English below
    const SHOPS = [['शर्मा साड़ी केंद्र', 'Sharma Saree Kendra', '#8e1b3a'], ['जैन ड्राई फ्रूट्स', 'Jain Dry Fruits', '#1d4f9c'], ['लकी शू हाउस', 'Lucky Shoe House', '#b03a12'], ['गुप्ता बर्तन भंडार', 'Gupta Bartan Bhandar', '#2a6b3a'],
      ['मिश्रा जलेबी कॉर्नर', 'Mishra Jalebi Corner', '#c27a00'], ['कुमार इलेक्ट्रिकल्स', 'Kumar Electricals', '#3a3a8e'], ['बॉम्बे क्लॉथ हाउस', 'Bombay Cloth House', '#6a1b6a'], ['अग्रवाल मिठाई', 'Agarwal Mithai', '#a31c1c']];
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c2 = cv.getContext('2d');
    SHOPS.forEach(([hi, en, bg], k) => {
      const x = (k % 4) * 256, y = k < 4 ? 0 : 128;
      c2.fillStyle = bg; c2.fillRect(x, y, 256, 128); c2.strokeStyle = '#f4e3b0'; c2.lineWidth = 5; c2.strokeRect(x + 5, y + 5, 246, 118);
      c2.fillStyle = '#fff8e0'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.font = '700 30px "Nirmala UI","Noto Sans Devanagari",sans-serif'; c2.fillText(hi, x + 128, y + 46, 236);
      c2.font = '700 22px sans-serif'; c2.fillText(en.toUpperCase(), x + 128, y + 92, 236);
    });
    const bt = new THREE.CanvasTexture(cv); bt.encoding = THREE.sRGBEncoding; bt.anisotropy = 4;
    addMerged(boards, new THREE.MeshStandardMaterial({ map:bt, roughness:.7, emissive:0xffffff, emissiveMap:bt, emissiveIntensity:.12 }), true, false);
    // the name board on each gate, on both faces
    const gc = document.createElement('canvas'); gc.width = 1024; gc.height = 256; const g2 = gc.getContext('2d');
    g2.fillStyle = '#f2e6c8'; g2.fillRect(0, 0, 1024, 256); g2.strokeStyle = '#8a3a22'; g2.lineWidth = 14; g2.strokeRect(10, 10, 1004, 236);
    g2.fillStyle = '#8a1f12'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.font = '700 92px "Nirmala UI","Noto Sans Devanagari",sans-serif'; g2.fillText(BAZAAR.hi, 512, 98);
    g2.font = '700 58px sans-serif'; g2.fillText(BAZAAR.name.toUpperCase(), 512, 190);
    const gt = new THREE.CanvasTexture(gc); gt.encoding = THREE.sRGBEncoding; gt.anisotropy = 4;
    const gg = [];
    for (const gx of gateXs) for (const f of [1, -1]){ const g = new THREE.PlaneGeometry(8.4, 2.1); g.rotateY(f * Math.PI / 2); g.translate(gx + f * .27, 8.55, J); gg.push(g); }
    addMerged(gg, new THREE.MeshStandardMaterial({ map:gt, roughness:.7 }), false, false);
  }

  // ---------------- the crowd ----------------
  const NP = HIGH ? 36 : 16, peds = [];
  for (let k = 0; k < NP; k++){
    const m = Human.make(R), sd = R() < .5 ? -1 : 1, road = R() < .4, run = pick(runs);
    const p = { m, sd, x:run[0] + 2 + R() * (run[1] - run[0] - 4), home:road ? HALF - .9 - R() * .6 : HALF + .8 + R() * 1.6, dir:R() < .5 ? 1 : -1, sp:.6 + R() * .6, idle:R() < .25, ph:R() * 6 };
    p.lat = p.home; scene.add(m); peds.push(p);
  }

  // ---------------- rickshaws and handcarts ----------------
  const wheelG = new THREE.CylinderGeometry(.33, .33, .05, 16); wheelG.rotateZ(Math.PI / 2);
  const SPH_S = new THREE.SphereGeometry(1, 8, 6);
  function rickshaw(){
    const g = new THREE.Group(), frame = vm(0x1d4f9c, .5, .3), dark = vm(0x1b1b1b, .7), seat = vm(0x7a1f1f, .7);
    const hood = std(pick([0x1b1b1b, 0x2a4f2a, 0x5a1a1a]), .8, 0, { side:THREE.DoubleSide });
    const bx = (m, sx, sy, sz, x, y, z) => { const o = new THREE.Mesh(G.box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = HIGH; g.add(o); return o; };
    for (const [x, z] of [[0, 1.05], [-.55, -.55], [.55, -.55]]){ const w = new THREE.Mesh(wheelG, dark); w.position.set(x, .33, z); g.add(w); }
    bx(frame, .06, .06, 1.7, 0, .5, .25); bx(frame, 1.2, .06, .06, 0, .4, -.55); bx(frame, .05, .7, .05, 0, .75, 1.0);
    bx(frame, .5, .06, .06, 0, 1.1, 1.0);                                        // handlebar
    bx(seat, 1.0, .18, .6, 0, .95, -.5); bx(seat, 1.0, .55, .12, 0, 1.25, -.8);  // passenger seat and back
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.05, 12, 1, true, 0, Math.PI), hood); hd.rotation.set(0, Math.PI / 2, Math.PI / 2); hd.position.set(0, 1.45, -.75); g.add(hd);
    const man = Human.make(R, { kind:pick(['kurta', 'shirt', 'lungi']) }); man.position.set(0, .15, .55); g.add(man);
    if (R() < .6){ const pax = Human.make(R); pax.position.set(0, -.05, -.45); pax.scale.setScalar(.95); g.add(pax); }
    return { g, man };
  }
  function handcart(){
    const g = new THREE.Group(), wood = vm(0x7a5230, .85), dark = vm(0x1b1b1b, .7);
    const bx = (m, sx, sy, sz, x, y, z) => { const o = new THREE.Mesh(G.box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = HIGH; g.add(o); return o; };
    bx(wood, .95, .08, 1.9, 0, .78, .2); bx(wood, .05, .05, .9, .4, .82, -1.1); bx(wood, .05, .05, .9, -.4, .82, -1.1);
    for (const x of [-.5, .5]){ const w = new THREE.Mesh(wheelG, dark); w.position.set(x, .33, .2); g.add(w); }
    const fm = vm([0xc0392b, 0xf1c40f, 0x3f8f3a, 0xe67e22][R() * 4 | 0], .6);
    for (let k = 0; k < 18; k++){ const s = new THREE.Mesh(SPH_S, fm); s.scale.setScalar(.09 + R() * .05); s.position.set((R() - .5) * .75, .9 + R() * .14, .2 + (R() - .5) * 1.6); g.add(s); }
    const man = Human.make(R, { kind:pick(['kurta', 'shirt', 'lungi']) }); man.position.set(0, 0, -1.45); g.add(man);
    return { g, man };
  }
  const laneZ = (dir, lat) => J + dir * SIDE * lat;   // the kerb side of the lane going `dir` along x (see laneGeom)
  for (let k = 0; k < (HIGH ? 7 : 4); k++){
    const cart = k % 3 === 2, { g, man } = cart ? handcart() : rickshaw(), dir = k % 2 ? 1 : -1;
    const o = { g, man, cart, dir, x:X0 + 6 + R() * (X1 - X0 - 12), lat:4.75, v:0, sp:cart ? 1.0 + R() * .4 : 1.9 + R() * .9, ph:R() * 6, offs:[-.75, .75], cr:.6, half:1.5, h:Math.atan2(dir, 0), z:0 };
    o.z = laneZ(dir, o.lat); scene.add(g); obs.push(o);
  }

  // ---------------- every frame ----------------
  const SHOUT = [['Arre dheere! Bazaar hai, race track nahi!', 'Slow down! This is a market, not a race track!'], ['Bhaiya, gaadi andar kyun laaye? Yahan log paidal chalte hain!', 'Why bring a car in here? People walk here!'],
    ['Oye! Meri jalebi gira di!', 'Hey! You knocked my jalebis over!'], ['Horn bajao, par dheere chalao!', 'Honk if you must, but go slowly!'], ['Dekh ke! Bachche hain yahan!', 'Watch out! There are children here!']];
  let wasIn = false, shoutCool = 0;
  function frame(dt){
    if (!dt) return;
    const p = player, cx = camera.position.x, cz = camera.position.z, fast = Math.abs(p.v) > 1.2, speed = Math.abs(p.v);
    // the crowd: wander up and down, step up onto the kerb when a vehicle comes close
    for (const q of peds){
      if (!q.idle){ q.x += q.dir * q.sp * dt; if (!onRun(q.x) || !onRun(q.x + q.dir * 1.5)) q.dir = -q.dir; }
      const z0 = J + q.sd * q.lat;
      let want = q.home;
      if (q.home < HALF){
        if (fast && Math.hypot(q.x - p.x, z0 - p.z) < 5) want = HALF + .7;
        for (const o of obs) if (Math.abs(o.x - q.x) < 3 && Math.abs(o.z - z0) < 1.8) want = HALF + .7;
      }
      q.lat = approach(q.lat, want, (want > q.lat ? 3.5 : .6) * dt);
      const z = J + q.sd * q.lat;
      q.m.position.set(q.x, q.lat > HALF + .2 ? .3 : 0, z);
      if (Math.hypot(q.x - cx, z - cz) < 75){ if (q.idle) Human.idle(q.m, worldT); else { q.ph += dt * q.sp * 4.6; Human.walk(q.m, q.ph, Math.min(1, q.sp)); } }
      q.m.rotation.y = q.idle ? (q.sd > 0 ? Math.PI : 0) : (q.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
    // rickshaws and carts: pedal along the kerb, stop for whatever is in front, and at the far end pull over, then
    // (once nobody is looking) start again from the other end
    for (const o of obs){
      const end = o.dir > 0 ? X1 - 3 : X0 + 3, start = o.dir > 0 ? X0 + 3 : X1 - 3;
      const ahead = q => { const d = (q.x - o.x) * o.dir; return d > 0 && d < 4.2 + (q.half || 2) && Math.abs(q.z - o.z) < 1.9; };
      let want = o.sp;
      if (ahead(p)) want = 0;
      for (const c of traffic) if (ahead(c)) want = 0;
      for (const c of obs) if (c !== o && ahead(c)) want = 0;
      if ((end - o.x) * o.dir <= 0){
        want = 0; o.lat = approach(o.lat, 6.2, dt);
        const far = (x, z) => Math.hypot(x - cx, z - cz) > 55;
        if (far(o.x, o.z) && far(start, laneZ(o.dir, 4.75))){ o.x = start; o.lat = 4.75; }
      }
      o.v = approach(o.v, want, 2.5 * dt); o.x += o.v * o.dir * dt; o.z = laneZ(o.dir, o.lat);
      o.g.position.set(o.x, 0, o.z); o.g.rotation.y = o.h;
      if (o.cart && Math.hypot(o.x - cx, o.z - cz) < 70){ if (o.v > .2){ o.ph += dt * o.v * 4.6; Human.walk(o.man, o.ph, .8); } else Human.idle(o.man, worldT); }
    }
    // driving through: a name toast on the way in, and shopkeepers shouting if you go too fast
    const inside = state === 'play' && !Foot.on && inBazaar(p.x, p.z);
    if (inside && !wasIn) toast(BAZAAR.name + ' · ' + BAZAAR.hi + ' · go slow, it is a bazaar', 'info', 2600);
    wasIn = inside; shoutCool -= dt;
    if (inside && speed > 7 && shoutCool <= 0){ shoutCool = 7; const l = pick(SHOUT); say(pick(['Dukaandaar', 'Halwai', 'Chachi', 'Rickshaw wala']), l[0], l[1], 2600); Sound.honk('auto', .5); }
  }
  return { obs, frame };
})();
