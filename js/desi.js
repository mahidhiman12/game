'use strict';
// Metro Drive · Desi features: honk language, cop excuses, Hinglish passengers, festivals, chai breaks, the radio RJ,
// ambulances, gully cricket, Holi balloons, Diwali fireworks, the baraat, the pani puri hunt, dabbas, Auto Duty and achievements.
// Loaded after missions.js. Other files call in through the Desi object (Desi.update, Desi.onHorn, ...).
// =====================================================================
// helpers
// =====================================================================
const pick = a => a[Math.random() * a.length | 0];
const DEV_FONT = '"Nirmala UI","Noto Sans Devanagari","Mangal",sans-serif';
// point on a lane: s metres along it, `out` metres from the lane centre toward the curb (+) or the road centre (-)
const lanePt = (lg, s, out) => [lg.sx + lg.dx * s + lg.rx * SIDE * out, lg.sz + lg.dz * s + lg.rz * SIDE * out];
function playerLane(){
  const p = player, sh = Math.sin(p.h), ch = Math.cos(p.h); let a, b;
  if (Math.abs(sh) > .85){ const dir = Math.sign(sh), j = Math.round(p.z / P); if (Math.abs(p.z - j * P) > HALF) return null; const i = dir > 0 ? Math.ceil(p.x / P + .01) : Math.floor(p.x / P - .01); a = [i - dir, j]; b = [i, j]; }
  else if (Math.abs(ch) > .85){ const dir = Math.sign(ch), i = Math.round(p.x / P); if (Math.abs(p.x - i * P) > HALF) return null; const j = dir > 0 ? Math.ceil(p.z / P + .01) : Math.floor(p.z / P - .01); a = [i, j - dir]; b = [i, j]; }
  else return null;
  if (!edgeOk(a, b)) return null;
  const lg = laneGeom(a, b), dx = p.x - lg.sx, dz = p.z - lg.sz;
  return { a, b, lg, s:dx * lg.dx + dz * lg.dz, lat:(dx * lg.rx + dz * lg.rz) * SIDE };
}
function textSprite(text, bg, fg, w){
  const t = canvasTex(w || 128, 64, (c, cw, chh) => { c.fillStyle = bg; c.beginPath(); c.arc(32, 32, 30, Math.PI / 2, Math.PI * 1.5); c.arc(cw - 32, 32, 30, -Math.PI / 2, Math.PI / 2); c.fill(); c.fillStyle = fg; c.font = '700 34px "Chakra Petch",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, 34); }, true);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, transparent:true, depthWrite:false, toneMapped:false })); s.scale.set((w || 128) / 64 * .9, .9, 1); return s;
}
function signTex(key, lines, bg, fg){
  return vtex(key, 256, 128, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'center';
    c.font = `700 40px ${DEV_FONT}`; c.fillText(lines[0], w / 2, 54); c.font = '700 28px sans-serif'; c.fillText(lines[1], w / 2, 104);
  });
}
// a roadside cart (thela) with an umbrella, a vendor and a sign; faces the road
function makeThela(r, signMat, umbrella){
  const g = new THREE.Group(), wood = vm(0x7a4a26, .85), steel = vm(0xb8bec4, .35, .7);
  const bx = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(G.box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = HIGH; g.add(m); return m; };
  bx(wood, 1.9, .5, .95, 0, .95, 0); bx(vm(0x5a3418, .85), 1.95, .08, 1.0, 0, 1.22, 0);
  for (const x of [-.7, .7]){ const w = new THREE.Mesh(wheelGeo(.32, .08), [M.tire, M.rim, M.rim]); w.rotation.y = Math.PI / 2; w.position.set(x, .32, .5); g.add(w); }
  bx(vm(0xdfe8ea, .1, .1), .7, .4, .6, -.45, 1.46, 0);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, .32, 14), steel); pot.position.set(.45, 1.42, 0); g.add(pot);
  const flame = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color:0xff8a1c, toneMapped:false })); flame.scale.set(.12, .06, .12); flame.position.set(.45, 1.27, 0); g.add(flame);
  const pole = bx(steel, .05, 2.2, .05, 0, 2.1, -.3);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.4, .5, 10), vm(umbrella || 0xd4362a, .7)); umb.position.set(0, 3.25, -.3); umb.castShadow = HIGH; g.add(umb);
  const sign = bx(signMat, 1.6, .8, .05, 0, 2.55, .25); sign.castShadow = false;
  const man = makePerson(r); man.position.set(0, 0, -.95); g.add(man);
  void pole; return g;
}
function addRaisedArm(person, mat){
  if (person.userData.human) return Human.raiseArm(person, mat);
  const arm = new THREE.Mesh(G.box, mat || vm(0x8d5a3b, .7)); arm.scale.set(.1, .6, .1); arm.position.set(.28, 1.62, 0); arm.rotation.z = -.25; person.add(arm); return arm;
}
function siren(){
  // a wailing siren built once, its loudness set every frame
  if (siren.n || !Sound.ctx) return siren.n;
  const c = Sound.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
  o.type = 'square'; o.frequency.value = 720; lfo.frequency.value = .55; lg.gain.value = 260; g.gain.value = 0;
  lfo.connect(lg); lg.connect(o.frequency); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
  o.connect(f); f.connect(g); g.connect(c.destination); o.start(); lfo.start();
  return siren.n = g;
}
function setSiren(v){ const g = siren(); if (g) g.gain.setTargetAtTime(Sound.on ? v * .045 : 0, Sound.ctx.currentTime, .15); }
function sweep(f0, f1, dur, vol, type){
  if (!Sound.ctx || !Sound.on) return; const c = Sound.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .05);
}

// =====================================================================
// achievements and counters
// =====================================================================
const ACH = [
  ['first_challan', 'Pehla Challan', 'Get your first challan.'],
  ['clean10', 'Saaf Record', 'Finish 10 missions in a row without a challan.'],
  ['jugaad', 'Jugaad King', 'Talk your way out of 3 challans.'],
  ['cows25', 'Gaay Se Bachke', 'Squeeze past 25 cows at close range.'],
  ['moo', 'Gaay Ko Farak Nahi Padta', 'Honk at cows 10 times. They never move.'],
  ['makkhan', 'Makkhan Driver', 'Finish a bus route with no bumps and passengers on board.'],
  ['haggle', 'Mol-Bhaav Master', 'Win 5 fare haggles in Auto Duty.'],
  ['autoraja', 'Auto Raja', 'Earn ₹400 in one Auto Duty shift.'],
  ['naagin', 'Naagin Dance', 'Finish Baraat Escort with the dancers at 90% mood or more.'],
  ['rangeela', 'Rangeela', 'Get hit by 15 Holi balloons.'],
  ['rasta', 'Rasta Do', 'Make way for 5 ambulances.'],
  ['chai', 'Chai Pe Charcha', 'Take 10 chai breaks.'],
  ['sixer', 'Chhakka!', 'See a six in gully cricket.'],
  ['golgappa', 'Golgappa Detective', 'Find the pani puri thela in under 60 seconds.'],
  ['deepavali', 'Shubh Deepavali', 'Finish Diwali Night without hitting a cow.'],
  ['tag', 'Gaay Mukt', 'Win a round of Cow Tag.'],
];
const stat = (k, n) => { save.stat[k] = (save.stat[k] || 0) + (n ?? 1); persist(); return save.stat[k]; };
let achQ = [], achBusy = false;
function ach(id){
  if (save.ach[id]) return; const a = ACH.find(x => x[0] === id); if (!a) return;
  save.ach[id] = Date.now(); persist(); achQ.push(a); if (!achBusy) achNext();
}
function achNext(){
  const a = achQ.shift(); if (!a){ achBusy = false; return; } achBusy = true;
  const el = $('achPop'); el.innerHTML = `<small>ACHIEVEMENT UNLOCKED</small><b>${escHtml(a[1])}</b><span>${escHtml(a[2])}</span>`;
  el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show'); Sound.chime();
  setTimeout(() => { el.classList.remove('show'); setTimeout(achNext, 450); }, 3600);
}
function renderAch(){
  const n = ACH.filter(a => save.ach[a[0]]).length;
  $('bAch').textContent = 'Achievements ' + n + '/' + ACH.length;
  $('achList').innerHTML = ACH.map(a => `<li class="${save.ach[a[0]] ? 'on' : ''}"><b>${escHtml(a[1])}</b><span>${escHtml(a[2])}</span></li>`).join('');
}

// =====================================================================
// speech bubble (passengers, kids, cows, the driver ahead) and the RJ ticker
// =====================================================================
let sayT = 0, sayCool = 0;
function say(who, line, sub, ms){
  const el = $('say'); el.innerHTML = `<small>${escHtml(who)}</small><b>${escHtml(line)}</b>${sub && INDIA ? `<i>${escHtml(sub)}</i>` : ''}`;
  el.classList.remove('hidden'); el.classList.add('show'); sayT = (ms || 3200) / 1000; sayCool = 3.2;
}
function sayTick(dt){ if (sayCool > 0) sayCool -= dt; if (sayT > 0){ sayT -= dt; if (sayT <= 0) $('say').classList.remove('show'); } }
function hideSay(){ sayT = 0; $('say').classList.remove('show'); }

// =====================================================================
// festivals: by today's date, or the one picked on the menu
// =====================================================================
const FESTS = {
  diwali:      { name:'Diwali', greet:'Happy Diwali! Rang Nagar is lit up tonight.', lights:[0xffc04a, 0xff6a2a, 0xffe08a, 0xff3d6e, 0x7bd5ff], fireworks:true, diyas:true },
  holi:        { name:'Holi', greet:'Happy Holi! Watch out for colour balloons.', holi:true },
  ganesh:      { name:'Ganesh Chaturthi', greet:'Ganpati Bappa Morya! Marigolds on every street.', bunting:[0xff8c1a, 0xffc21a, 0xffffff], lights:[0xffb340, 0xff8c1a] },
  independence:{ name:'Independence Day', greet:'Happy Independence Day! Tiranga on every street.', bunting:[0xff9933, 0xffffff, 0x138808] },
  republic:    { name:'Republic Day', greet:'Happy Republic Day! Tiranga on every street.', bunting:[0xff9933, 0xffffff, 0x138808] },
  christmas:   { name:'Christmas', greet:'Merry Christmas from Rang Nagar!', lights:[0xff3030, 0x30ff60, 0xffffff, 0xffd040] },
  newyear:     { name:'New Year', greet:'Happy New Year! Fireworks tonight.', lights:[0xffffff, 0xffd040, 0x7bd5ff], fireworks:true },
};
const FEST_DAYS = { diwali:['2026-11-08', '2027-10-29', '2028-10-17', '2029-11-05'], holi:['2026-03-04', '2027-03-22', '2028-03-11', '2029-03-01'], ganesh:['2026-09-14', '2027-09-04', '2028-08-23', '2029-09-11'] };
const FEST_WIN = { diwali:[-4, 2], holi:[-1, 1], ganesh:[0, 9], independence:[-1, 1], republic:[-1, 1], christmas:[-6, 1], newyear:[-1, 1] };
function festToday(){
  const now = new Date(), day = 864e5, y = now.getFullYear(), at = (s) => new Date(s + 'T12:00:00');
  const near = (d, k) => { const diff = Math.round((now - d) / day); return diff >= FEST_WIN[k][0] && diff <= FEST_WIN[k][1]; };
  for (const k in FEST_DAYS) for (const s of FEST_DAYS[k]) if (near(at(s), k)) return k;
  const fixed = { independence:'-08-15', republic:'-01-26', christmas:'-12-25', newyear:'-01-01' };
  for (const k in fixed) for (const yy of [y - 1, y, y + 1]) if (near(at(yy + fixed[k]), k)) return k;
  return null;
}
const FEST_CYCLE = ['auto', 'off', 'diwali', 'holi', 'ganesh', 'independence', 'christmas', 'newyear'];
function festPicked(){ if (!INDIA || save.fest === 'off') return null; return save.fest === 'auto' ? festToday() : (FESTS[save.fest] ? save.fest : null); }
function festLabel(){ const f = festPicked(); return 'Festival: ' + (save.fest === 'auto' ? (f ? FESTS[f].name + ' (today)' : 'Auto') : save.fest === 'off' ? 'Off' : FESTS[save.fest].name); }

let festGroup = null, festLights = null, festLightCols = null, festKey = '';
function clearFest(){ if (festGroup){ scene.remove(festGroup); festGroup = null; } if (festLights){ scene.remove(festLights); festLights = null; } festKey = ''; }
function buildFest(f){
  if (festKey === (f || '')) return; clearFest(); festKey = f || ''; if (!f) return;
  const F = FESTS[f], r = rng(4242); festGroup = new THREE.Group(); scene.add(festGroup);
  const pts = [], cols = [];
  if (F.lights){
    // bulb strings along the shop fronts of every built block, at first-floor height
    for (const b of blocks){
      if (b.type !== 'build') continue;
      const x0 = b.x0 + 1.45, x1 = b.x1 - 1.45, z0 = b.z0 + 1.45, z1 = b.z1 - 1.45;
      for (const [ax, ay, bx2, by] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]){
        const len = Math.hypot(bx2 - ax, by - ay), n = Math.floor(len / 1.1);
        for (let k = 0; k <= n; k++){ const t = k / n; pts.push(lerp(ax, bx2, t), 6.2 + Math.sin(t * Math.PI * 9) * .18, lerp(ay, by, t)); cols.push(F.lights[(k + (r() * 2 | 0)) % F.lights.length]); }
      }
    }
  }
  if (F.diyas){
    for (const b of blocks){ if (b.type !== 'build') continue; for (let k = 0; k < 26; k++){ const side = k % 4, t = r(); const x = side < 2 ? lerp(b.x0 + 2, b.x1 - 2, t) : side === 2 ? b.x0 + .6 : b.x1 - .6, z = side >= 2 ? lerp(b.z0 + 2, b.z1 - 2, t) : side === 0 ? b.z0 + .6 : b.z1 - .6; if (nearMouth(x, z, .5)) continue; pts.push(x, .45, z); cols.push(0xff9a2a); } }
  }
  if (pts.length){
    festLights = glowPoints(pts.length / 3, .9); festLights.geometry.attributes.position.array.set(pts); festLights.geometry.attributes.position.needsUpdate = true;
    festLightCols = cols.map(h => new THREE.Color(h)); festLights.userData.t = 0; paintFestLights(0);
  }
  if (F.bunting){
    // triangle flags strung across the road in the middle of every street
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.22, 0, 0, .22, 0, 0, 0, -.5, 0]), 3)); tri.computeVertexNormals();
    const spots = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) for (const ax of [0, 1]){
      if (ax ? !edgeOk([j, i], [j + 1, i]) : !edgeOk([i, j], [i, j + 1])) continue;
      const mx = ax ? (j + .5) * P : i * P, mz = ax ? i * P : (j + .5) * P;
      for (const off of [-14, 0, 14]){ const cx = ax ? mx + off : mx, cz = ax ? mz : mz + off; spots.push([cx, cz, ax]); }
    }
    const per = 18, inst = new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial({ side:THREE.DoubleSide, toneMapped:true }), spots.length * per);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), c = new THREE.Color(); let k = 0;
    const wireP = [];
    for (const [cx, cz, ax] of spots){
      const ry = ax ? 0 : Math.PI / 2; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      for (let n = 0; n < per; n++){
        const t = n / (per - 1), along = (t - .5) * (W + 2.6), y = 7 - Math.sin(t * Math.PI) * 1.1;
        v.set(ax ? cx : cx + along, y, ax ? cz + along : cz); m4.compose(v, q, sc); inst.setMatrixAt(k, m4);
        c.setHex(F.bunting[n % F.bunting.length]).convertSRGBToLinear(); inst.setColorAt(k, c); k++;
      }
      for (let n = 0; n < 10; n++){ const t0 = n / 10, t1 = (n + 1) / 10, a0 = (t0 - .5) * (W + 2.6), a1 = (t1 - .5) * (W + 2.6);
        wireP.push(ax ? cx : cx + a0, 7 - Math.sin(t0 * Math.PI) * 1.1, ax ? cz + a0 : cz, ax ? cx : cx + a1, 7 - Math.sin(t1 * Math.PI) * 1.1, ax ? cz + a1 : cz); }
    }
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; festGroup.add(inst);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wireP), 3));
    festGroup.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color:0x333333 })));
  }
  if (F.holi){
    // gulal splashes on the roads
    const cg = new THREE.CircleGeometry(1, 14); cg.rotateX(-Math.PI / 2);
    const HC = [0xff2e93, 0xffd400, 0x00b7ff, 0x5be35b, 0xff7a00, 0x9b4dff];
    for (let k = 0; k < 140; k++){
      const ln = randomLane(r), s = r() * ln.lg.len, [x, z] = lanePt(ln.lg, s, (r() - .5) * 5);
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color:HC[k % HC.length], transparent:true, opacity:.55, depthWrite:false }));
      const sz = .6 + r() * 1.6; m.scale.set(sz, 1, sz * (.6 + r() * .6)); m.rotation.y = r() * 6; m.position.set(x, .035, z); m.renderOrder = 1; festGroup.add(m);
    }
  }
}
function paintFestLights(t){
  if (!festLights) return; const ca = festLights.geometry.attributes.color, lit = .3 + .7 * lampLit;
  for (let k = 0; k < festLightCols.length; k++){ const c = festLightCols[k], tw = .55 + .45 * Math.sin(t * 2.2 + k * 1.7); ca.setXYZ(k, c.r * lit * tw, c.g * lit * tw, c.b * lit * tw); }
  ca.needsUpdate = true;
}

// =====================================================================
// particles: fireworks, balloon splashes, gulal puffs
// =====================================================================
const FX_N = HIGH ? 1800 : 900;
let fxPts = null, fxI = 0, rockets = [], fwT = 3;
const fxP = [];
function fxInit(){ if (fxPts) return; fxPts = glowPoints(FX_N, 2.1); for (let k = 0; k < FX_N; k++) fxP.push({ life:0 }); }
function fx(x, y, z, vx, vy, vz, life, hex, grav, drag){
  fxInit(); const p = fxP[fxI]; fxI = (fxI + 1) % FX_N;
  const c = new THREE.Color(hex); Object.assign(p, { x, y, z, vx, vy, vz, life, max:life, r:c.r, g:c.g, b:c.b, grav:grav ?? 3, drag:drag ?? .6 });
}
function fxBurst(x, y, z, n, speed, hex, life, grav){
  for (let k = 0; k < n; k++){
    const u = Math.random() * 2 - 1, th = Math.random() * 6.283, s = Math.sqrt(1 - u * u), sp = speed * (.6 + Math.random() * .4);
    fx(x, y, z, s * Math.cos(th) * sp, u * sp, s * Math.sin(th) * sp, life * (.7 + Math.random() * .5), Array.isArray(hex) ? pick(hex) : hex, grav);
  }
}
function fxTick(dt){
  if (!fxPts) return;
  const pa = fxPts.geometry.attributes.position, ca = fxPts.geometry.attributes.color;
  for (let k = 0; k < FX_N; k++){
    const p = fxP[k];
    if (p.life <= 0){ pa.setXYZ(k, 0, -80, 0); continue; }
    p.life -= dt; const dr = Math.pow(p.drag, dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05){ p.y = .05; p.vy = 0; }
    const f = clamp(p.life / p.max, 0, 1) ** .7; pa.setXYZ(k, p.x, p.y, p.z); ca.setXYZ(k, p.r * f, p.g * f, p.b * f);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}
const FW_COLS = [0xff3d3d, 0xffd23d, 0x3dff7a, 0x3dc5ff, 0xff4df0, 0xffffff, 0xff8a1c];
function launchRocket(x, z){
  rockets.push({ x, y:.6, z, vy:15 + Math.random() * 5, t:0, top:1 + Math.random() * .4, col:pick(FW_COLS), col2:pick(FW_COLS) });
  const d = Math.hypot(x - player.x, z - player.z); sweep(500, 1900, 1.1, .025 * clamp(1 - d / 140, .1, 1));
}
function rocketTick(dt){
  for (let k = rockets.length - 1; k >= 0; k--){
    const r = rockets[k]; r.t += dt; r.y += r.vy * dt; r.vy -= 5 * dt;
    fx(r.x, r.y, r.z, (Math.random() - .5), -2, (Math.random() - .5), .35, 0xffc070, 1);
    if (r.t < r.top) continue;
    rockets.splice(k, 1);
    fxBurst(r.x, r.y, r.z, HIGH ? 90 : 50, 11, [r.col, r.col, r.col2], 1.7, 2.5);
    const d = Math.hypot(r.x - player.x, r.z - player.z), vol = clamp(1 - d / 160, .05, 1);
    Sound.burst(.7, 900, .32 * vol, 3); Sound.burst(.25, 3000, .12 * vol, 4);
    for (const cw of cows) if (Math.hypot(cw.x - r.x, cw.z - r.z) < 45 && Math.random() < .7){ cw.scare = 3 + Math.random() * 2; cw.vt = (Math.random() < .5 ? -1 : 1) * 1.6; cw.t = cw.scare; }
  }
}
function fireworksTick(dt, F){
  const night = curTod !== 'day';
  if (!F || !F.fireworks || !night) return;
  fwT -= dt; if (fwT > 0) return; fwT = .9 + Math.random() * 2.4;
  const a = Math.random() * 6.283, r = 25 + Math.random() * 70, fx0 = Math.sin(player.h) * 30, fz0 = Math.cos(player.h) * 30;
  launchRocket(player.x + fx0 + Math.cos(a) * r, player.z + fz0 + Math.sin(a) * r);
}

// =====================================================================
// honk language
// =====================================================================
let honkLog = [];
function onHorn(){
  if (state !== 'play') return;
  Jaam.onHorn();
  const L = LEVELS[curLevel], p = player, fx0 = Math.sin(p.h), fz0 = Math.cos(p.h), now = worldT;
  honkLog = honkLog.filter(t => now - t < 3.5); honkLog.push(now);
  let redCar = null, cow = null;
  for (const c of traffic){
    if (c.target || c.amb) continue;
    const vx = c.x - p.x, vz = c.z - p.z, ah = vx * fx0 + vz * fz0, lat = Math.abs(vx * fz0 - vz * fx0);
    if (ah < 2 || ah > 30 || lat > 3.4 || Math.cos(c.h - p.h) < .7) continue;
    if (c.mode === 'lane' && c.v < .6 && hasLight(c.b) && c.lg.len - c.s < 14 && lightState(c.b, c.lg.dx !== 0 ? 0 : 1) !== 'g'){ if (!redCar || ah < redCar.ah) redCar = Object.assign(c, { ah }); continue; }
    c.yieldT = c.kind === 'car' ? 2.6 : 3.6;
  }
  for (const cw of cows){ const vx = cw.x - p.x, vz = cw.z - p.z, ah = vx * fx0 + vz * fz0; if (ah > 0 && ah < 22 && Math.abs(vx * fz0 - vz * fx0) < 6){ cow = cw; break; } }
  if (cow){ cow.mesh.userData.head.rotation.y = .6; setTimeout(() => { cow.mesh.userData.head.rotation.y = 0; }, 900); if (sayCool <= 0) say('Gaay', 'Mooo.', 'The cow does not care.', 1800); if (stat('cowHonk') >= 10) ach('moo'); }
  else if (redCar && sayCool <= 0){
    setTimeout(() => { Sound.honk(redCar.kind || 'car', 1); say(INDIA ? 'Driver aage wala' : 'Driver ahead', INDIA ? pick(['Signal laal hai, bhai! Kahan udna hai?', 'Arre, laal batti hai! Ruko zara.', 'Horn se signal green nahi hoga!']) : pick(["It's red, pal. Where are you going to go?", 'Honking won\'t turn it green!']), pick(["It's a red light! Where do you want to fly?", 'Honking will not turn the light green.']), 2400); }, 450);
  }
  if (honkLog.length >= 5){
    honkLog = [];
    if (L.test) testDeduct(5, 'Unnecessary honking');
    else if (paxOn()) paxSay('honk');
  }
  if (police && police.phase !== 'done' && Math.hypot(police.ox - p.x, police.oz - p.z) < 45 && sayCool <= 0) say(police.name, INDIA ? 'Horn mat bajao! Yahan naka hai.' : 'Easy on the horn, this is a checkpoint.', 'Stop honking! This is a police check.', 2000);
  baraatHorn(); gullyHorn();
}

// =====================================================================
// Hinglish passengers
// =====================================================================
const PAX = {
  brake:[['Arre bhaiya, dheere!', 'Easy on the brakes!'], ['Brake hai ya bomb?', 'Is that a brake or a bomb?'], ['Meri chai gir gayi!', 'My chai spilled!']],
  skid:[['Gaadi hai ya rocket?', 'Is this a car or a rocket?'], ['Formula One nahi hai, bhaiya!', 'This is not Formula One!']],
  fast:[['Itni jaldi kya hai? Shaadi mein jaana hai?', 'Why the hurry? Late for a wedding?'], ['Dheere chalo, ghar pe bachche hain!', 'Slow down, I have kids at home!']],
  pothole:[['Haaye meri kamar!', 'Oh, my back!'], ['Yeh sadak hai ya chaand?', 'Is this a road or the moon?']],
  breaker:[['Breaker dekh ke, bhaiya!', 'Watch the speed breaker!'], ['Sar chhat se lag gaya!', 'My head hit the roof!']],
  crash:[['Arre! Dhyaan se!', 'Hey! Careful!'], ['Insurance hai na?', 'You do have insurance, right?']],
  cow:[['Haaye Ram! Gau mata!', 'Oh God, the holy cow!']],
  red:[['Laal batti thi, bhaiya!', 'That was a red light!'], ['Ab challan aayega, dekhna.', 'Now watch the challan come.']],
  honk:[['Horn kam bajao, sar dard ho raha hai.', 'Less honking, I have a headache.']],
  smooth:[['Wah! Kya smooth chalate ho.', 'Wow, such smooth driving.'], ['Makkhan jaisi ride!', 'Smooth as butter!'], ['Aap toh pro ho, bhaiya.', 'You are a pro.']],
  arrive:[['Bas yahin rok do. Shukriya!', 'Stop right here. Thanks!'], ['Pahunch gaye! Badhiya.', 'We made it! Great.']],
  idle:[['Bhaiya, AC chala do na.', 'Turn on the AC, please.'], ['Gaana badlo na.', 'Change the song.'], ['Aaj garmi bahut hai.', 'It is so hot today.'], ['Yeh shortcut hai kya?', 'Is this a shortcut?'], ['Mere bete ne IIT clear kiya hai.', 'My son cleared the IIT exam.'], ['Petrol ke daam dekhe aapne?', 'Have you seen petrol prices?']],
  sleepy:[['Zzz... hmm? Pahunch gaye?', 'Zzz... are we there?'], ['Uff, neend toot gayi!', 'Ugh, you woke me up!']],
  chacha:[['Baraat ke peeche raho, beta!', 'Stay behind the baraat, son!'], ['Dekho dulha kitna khush hai!', 'Look how happy the groom is!'], ['Horn bajao, naacho!', 'Honk, let them dance!']],
};
const PAX_NAMES = ['Sharma ji', 'Aunty ji', 'Pinky didi', 'Gupta uncle', 'Dadi ma', 'Rohan', 'College wala ladka', 'Verma madam'];
let pax = { name:'', smoothT:0, fastT:0, lastV:0, tips:0, tipSum:0, idleT:20 };
function paxKind(){
  const L = LEVELS[curLevel]; if (!INDIA || !L) return null;
  if (L.baraat) return 'chacha'; if (L.bumpStrict) return 'sleepy';
  if (player.kind === 'bus') return busPax > 0 ? 'bus' : null;
  if (L.shift) return duty.ride ? 'ride' : null;
  return L.pax ? 'pax' : null;
}
const paxOn = () => !!paxKind();
function paxWho(){ const k = paxKind(); return k === 'bus' ? 'Passengers' : k === 'chacha' ? 'Chacha ji (back seat)' : k === 'ride' ? duty.ride.name : k === 'sleepy' ? pax.name + ' (sleeping)' : pax.name; }
const BAD_EV = ['brake', 'skid', 'pothole', 'breaker', 'crash', 'cow', 'red'];
function paxSay(ev, force){
  const k = paxKind(); if (!k) return;
  if (BAD_EV.includes(ev)){ pax.smoothT = 0; if (k === 'ride') duty.ride.bad++; }
  if (sayCool > 0 && !force) return;
  let lines = PAX[ev];
  if (k === 'sleepy' && ev !== 'arrive') lines = PAX.sleepy;
  if (k === 'chacha' && (ev === 'idle' || ev === 'smooth')) lines = PAX.chacha;
  if (!lines) return; const [l, s] = pick(lines); say(paxWho(), l, s);
}
function paxTick(dt){
  const k = paxKind(), v = Math.abs(player.v), decel = (pax.lastV - v) / Math.max(dt, 1e-3), lv = pax.lastV; pax.lastV = v;
  if (!k) return;
  if (decel > 9 && lv > 7 && input.brake) paxSay('brake');
  else if (player.skid > .7 && v > 8) paxSay('skid');
  const lim = player.kind === 'bus' ? 45 : 62;
  if (v * 3.6 > lim){ pax.fastT += dt; if (pax.fastT > 3){ pax.fastT = -6; paxSay('fast'); } } else pax.fastT = Math.max(0, pax.fastT - dt);
  if (v > 4) pax.smoothT += dt;
  if (pax.smoothT > 32 && sayCool <= 0){
    pax.smoothT = 0; paxSay('smooth');
    if (pax.tips < 3 && k !== 'sleepy' && k !== 'chacha'){ pax.tips++; save.coins += 5; pax.tipSum += 5; persist(); toast('+' + money(5) + ' tip for smooth driving', 'good', 1300); }
  }
  pax.idleT -= dt; if (pax.idleT <= 0){ pax.idleT = 24 + Math.random() * 20; if (sayCool <= 0 && k !== 'sleepy') paxSay('idle'); }
}

// =====================================================================
// chai stalls: stop for a cutting chai, fix a little damage, hear some gyaan
// =====================================================================
let chais = [];
const CHAI_TIPS = [
  ['Baarish mein brake jaldi lagao, beta.', 'Brake early in the rain.'], ['Speed breaker pe 20 se neeche, warna kamar gayi.', 'Under 20 on speed breakers, or say bye to your back.'],
  ['Gaay ko horn se koi farak nahi padta.', 'Honking does nothing to a cow.'], ['Auto wale se meter pe chalne ko bolo. Haha, mazaak tha.', 'Ask an auto to go by meter. Ha, just kidding.'],
  ['Mere zamaane mein petrol ₹10 ka tha.', 'In my day petrol cost ₹10.'], ['Laal batti pe ruko. Challan mehnga hai.', 'Stop at red lights. Challans are expensive.'],
];
function clearChai(){ for (const c of chais) scene.remove(c.mesh); chais = []; }
function placeCurb(r, avoid, minGap){
  for (let t = 0; t < 300; t++){
    const ln = randomLane(r), lg = ln.lg, s = lg.len / 2 + (r() - .5) * 16, [mx, mz] = lanePt(lg, s, 0);
    const b = blockAt(Math.floor((mx + lg.rx * SIDE * (HALF + 3)) / P), Math.floor((mz + lg.rz * SIDE * (HALF + 3)) / P));
    if (!b || b.type !== 'build') continue;
    if (Math.hypot(mx - player.x, mz - player.z) < 40) continue;
    if (goals.some(g => Math.hypot(g.x - mx, g.z - mz) < 35)) continue;
    if (avoid.some(o => Math.hypot(o.x - mx, o.z - mz) < (minGap || 50))) continue;
    return { lg, s, a:ln.a, b:ln.b, x:mx, z:mz, face:Math.atan2(-lg.rx * SIDE, -lg.rz * SIDE) };
  }
  return null;
}
function buildChai(r, L){
  clearChai(); if (!INDIA || L.tag || L.race || L.shift) return;
  const sign = signTex('chaisign', ['चाय ₹10', 'CUTTING CHAI'], '#7d3c98', '#fff3d6');
  for (let k = 0; k < 3; k++){
    const sp = placeCurb(r, chais, 70); if (!sp) continue;
    const mesh = makeThela(r, sign, 0x7d3c98), [x, z] = lanePt(sp.lg, sp.s, 4.4);
    mesh.position.set(x, .3, z); mesh.rotation.y = sp.face; scene.add(mesh);
    const [sx, sz] = lanePt(sp.lg, sp.s, .8);
    chais.push({ mesh, x:sx, z:sz, kx:x, kz:z, hold:0, used:false });
  }
}
function chaiTick(dt){
  const L = LEVELS[curLevel], g = goals[gi];
  for (const c of chais){
    const d = Math.hypot(player.x - c.x, player.z - c.z);
    if (d < 40 && Math.random() < dt * 3) fx(c.kx + (Math.random() - .5) * .2, 1.75, c.kz + (Math.random() - .5) * .2, 0, .8, 0, 1.4, 0x9aa0a6, -.2, .9);
    if (c.used || d > 5 || (g && (g.kind === 'park' || g.kind === 'stop') && Math.hypot(g.x - c.x, g.z - c.z) < 25)) { if (!c.used && d <= 7) c.hold = 0; continue; }
    if (Math.abs(player.v) < .4) c.hold += dt; else c.hold = 0;
    $('parkMeter').classList.remove('hidden'); $('pmText').textContent = c.hold > 0 ? 'CHAI BREAK' : 'STOP FOR CHAI · ' + money(10);
    $('parkFill').style.width = clamp(c.hold / 1.6, 0, 1) * 100 + '%';
    if (c.hold >= 1.6){
      c.used = true; $('parkMeter').classList.add('hidden');
      const paid = Math.min(10, save.coins); save.coins -= paid; persist();
      const fixd = Math.min(damage, 20); damage -= fixd; if (fuel !== null) fuel = Math.min(L.fuel, fuel + L.fuel * .3);
      Sound.tone(880, .12, 'triangle', .08); Sound.tone(1175, .18, 'triangle', .07, .12);
      toast('Chai break! ' + (fixd ? '−' + Math.round(fixd) + '% damage' : 'Fresh again') + (fuel !== null ? ' · fuel topped up' : ''), 'good', 1800);
      if (L.police > .3 && police === null){ policeCool += 35; say('Raju chaiwala', 'Aage naka laga hai. Main tumhe gali wala raasta batata hoon.', 'There is a police check ahead. Let me show you a back lane.', 3600); }
      else { const [l, s] = pick(CHAI_TIPS); say('Raju chaiwala', l, s, 3600); }
      if (stat('chai') >= 10) ach('chai');
    }
  }
}

// =====================================================================
// the radio RJ
// =====================================================================
let rjT = 6, rjHide = 0;
const RJ_IN = [
  ['Traffic update: MG Road pe bhains baithi hai. Doosra raasta lo!', 'A buffalo is sitting on MG Road. Take another route!'],
  ['Mausam update: itni garmi hai ki omelette sadak pe ban jaye.', 'It is hot enough to fry an omelette on the road.'],
  ['Yaad rakhiye: Horn OK Please, par horn kam please!', 'Remember: Horn OK Please, but please honk less!'],
  ['Chai ka time! Raju Chai Corner pe cutting sirf das rupaye.', 'Chai time! A cutting at Raju Chai Corner is only ten rupees.'],
  ['Breaking news: ek auto wale ne meter se chalne ke liye haan bola! Shaher hairaan.', 'Breaking: an auto driver agreed to go by meter! The city is shocked.'],
  ['Agla gaana Sharma ji ke liye, jo abhi bhi parking dhoondh rahe hain.', 'The next song is for Sharma ji, who is still looking for parking.'],
  ['Aaj ka gyaan: speed breaker se bahas mat karo. Woh jeetega.', "Today's wisdom: don't argue with a speed breaker. It will win."],
  ['Listener Pinky ne poocha: laal batti ka matlab kya hai? Rukna, Pinky ji, rukna!', 'Pinky asks what a red light means. It means stop, Pinky ji!'],
];
const RJ_METRO = [['Traffic on 3rd Ave is moving, unlike my career.', ''], ['Reminder: the brake pedal is the one on the left.', ''], ["Weather: there's a chance of rain and a 100% chance of potholes.", ''], ['This one goes out to everyone stuck at a red light right now.', '']];
function rjLine(){
  const L = LEVELS[curLevel], opts = (INDIA ? RJ_IN : RJ_METRO).slice();
  if (INDIA){
    if (WX[curWx].rain > 0) opts.push(['Baarish aa gayi Rang Nagar! Pakode banao aur brake jaldi lagao.', 'Rain is here! Make pakoras and brake early.']);
    const f = curFest(); if (f) opts.push([FESTS[f].greet, '']);
    if (L.police > .5) opts.push(['Aaj shaher mein naka bandi hai. Papers ready rakho!', 'Police checks across the city today. Keep your papers ready!']);
    const ch = junctionName([1 + (Math.random() * (N - 1) | 0), 1 + (Math.random() * (N - 1) | 0)]);
    opts.push([`Ek listener ne bataya: ${ch} pe jam laga hai.`, `A listener says there is a jam at ${ch}.`]);
    if (hunt.chowk && !hunt.found) return [`Pani puri lovers! Aaj Gupta ji ka thela ${hunt.chowk} ke paas hai.`, `Pani puri lovers! Gupta ji's cart is near ${hunt.chowk} today.`];
  }
  return pick(opts);
}
function showRj(line){
  const el = $('rj'); el.innerHTML = `<small>${INDIA ? 'RANG FM 98.3 · RJ BUNTY' : 'METRO 101 · DJ MAX'}</small><span>${escHtml(line[0])}</span>${line[1] && INDIA ? `<i>${escHtml(line[1])}</i>` : ''}`;
  el.classList.remove('hidden'); el.classList.add('show'); rjHide = 7;
}
function rjTick(dt){
  if (rjHide > 0){ rjHide -= dt; if (rjHide <= 0) $('rj').classList.remove('show'); }
  if (Radio.cur < 0){ rjT = Math.min(rjT, 5); return; }
  rjT -= dt; if (rjT > 0) return; rjT = 32 + Math.random() * 24; showRj(rjLine());
}

// =====================================================================
// talking your way out of a challan (buttons added in missions.js copVerdict)
// =====================================================================
let excuses = 0;
function copWaived(line, sub){ Sound.chime(); if (stat('waived') >= 3) ach('jugaad'); showCop(line, sub, [['Challan waived', money(0), true]], [[INDIA ? 'Dhanyavaad' : 'Thank you, officer', closeCop, true]]); }
function copPay(line, sub, n, label){ Sound.whistle(); showCop(line, sub, [[label || 'Challan', money(n)]], [['Pay ' + money(n), () => payCop(n), true]]); }
function copExcuse(){
  const t = police.total, r = Math.random();
  if (excuses++ > 0) return copPay(INDIA ? 'Har naka pe emergency? Ab double challan!' : 'Another emergency? Double fine.', 'An emergency at every checkpoint? Now it is double.', t * 2, 'Double challan');
  if (r < .4) return copWaived(INDIA ? 'Achha? Jaldi jao, par dhyaan se!' : "Alright, go. Drive carefully.", 'Really? Go quickly, but carefully!');
  if (r < .75) return copPay(INDIA ? 'Emergency hai toh challan online bhar dena.' : 'Then pay it online later. Here is your ticket.', 'If it is an emergency, pay the challan online.', t);
  copPay(INDIA ? 'Bahana! Mujhe sab pata hai. Double!' : "I've heard that one before. Double.", 'An excuse! I know everything. Double!', t * 2, 'Double challan');
}
function copCall(){
  const t = police.total, r = Math.random();
  if (r < .25) return copWaived(INDIA ? 'Hello? ... Ji sir! Haan sir! ... Sorry sir, aap jaiye!' : "...Oh, it's Ms. Patel? Never mind. You're free to go.", 'Hello? Yes sir! Yes sir! Sorry, please go!');
  if (r < .7) return copPay(INDIA ? 'Mera saala bhi commissioner hai. Challan plus ₹50!' : 'Your lawyer can meet me in court. Fine plus 50.', 'My brother-in-law is a commissioner too. Fine plus 50!', t + 50, 'Challan + attitude');
  copPay(INDIA ? 'Chacha ji ka phone switch off hai? Chaliye, challan.' : 'Voicemail? Pay the ticket.', "Uncle's phone is switched off? Pay the challan.", t);
}

// =====================================================================
// ambulances: pull over and let them pass
// =====================================================================
let ambs = [], ambPlan = [], ambT = 0;
function makeAmbulance(){
  const m = makeCar({ body:'suv', color:0xf4f4f4, kind:'traffic', drawn:true }), t = BODY.suv, red = vm(0xd21f1f, .5);
  const add = (mat, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(G.box, mat); b.scale.set(sx, sy, sz); b.position.set(x, y, z); m.add(b); return b; };
  add(red, 1.9, .16, 4.3, 0, .92, 0);
  for (const sx of [-.94, .94]){ add(red, .03, .5, .14, sx, 1.42, -1.0); add(red, .03, .14, .5, sx, 1.42, -1.0); }
  const lr = add(new THREE.MeshBasicMaterial({ color:0xff2020, toneMapped:false }), .5, .14, .25, -.32, t.roofH + .12, -.3);
  const lb = add(new THREE.MeshBasicMaterial({ color:0x2a6bff, toneMapped:false }), .5, .14, .25, .32, t.roofH + .12, -.3);
  m.userData.flash = [lr, lb]; return m;
}
function spawnAmb(){
  const pl = playerLane(); if (!pl || pl.s < 0 || pl.s > pl.lg.len || Math.abs(player.v) < 2 || Math.abs(pl.lat) > 2.4) return false;
  // 40 m or so behind the player: on the same street, or on the one before it heading the same way
  let a = pl.a, b = pl.b, lg = pl.lg, s = pl.s - 40, next = null;
  if (s < 2){
    const pa = [a[0] * 2 - b[0], a[1] * 2 - b[1]]; if (!edgeOk(pa, a)) return false;
    next = b; b = a; a = pa; lg = laneGeom(a, b); s = Math.min(lg.len - 1, Math.max(4, lg.len + W + pl.s - 40));
  }
  const c = { a, b, lg, s, mode:'lane', v:12, cruise:15.5, wait:0, ghost:0, stun:0, traffic:true, braking:false, lat:0, latT:0, latTimer:99, amb:true, age:0, close:false, blockT:0, kind:'car', half:2.4 };
  placeLane(c);
  for (const o of traffic.filter(o => !o.target && Math.hypot(o.x - c.x, o.z - c.z) < 9)){ scene.remove(o.mesh); traffic.splice(traffic.indexOf(o), 1); }
  chooseNext(c); if (next){ c.next = next; c.nextTurn = false; }
  c.mesh = makeAmbulance(); scene.add(c.mesh); traffic.push(c); ambs.push(c);
  toast(INDIA ? 'Siren! Ambulance behind you. Pull over to the left' : 'Siren! Ambulance behind you. Pull over to the right', 'info', 2600);
  return true;
}
function removeAmb(a){ scene.remove(a.mesh); const i = traffic.indexOf(a); if (i >= 0) traffic.splice(i, 1); ambs.splice(ambs.indexOf(a), 1); }
function ambTick(dt){
  if (ambPlan.length && state === 'play'){ ambT -= dt; if (ambT <= 0){ if (!Roam.mayInterrupt()) ambT = 5; else if (spawnAmb()){ Roam.interrupted(); ambPlan.shift(); ambT = ambPlan[0] || 0; } else ambT = 2; } }
  const p = player, fx0 = Math.sin(p.h), fz0 = Math.cos(p.h); let loud = 0;
  for (const a of ambs.slice()){
    a.age += dt; const on = Math.floor(worldT * 5) % 2 === 0; a.mesh.userData.flash[0].visible = on; a.mesh.userData.flash[1].visible = !on;
    const vx = a.x - p.x, vz = a.z - p.z, d = Math.hypot(vx, vz), ah = vx * fx0 + vz * fz0, lat = Math.abs(vx * fz0 - vz * fx0), same = Math.cos(a.h - p.h) > .7;
    loud = Math.max(loud, clamp(1 - d / 160, 0, 1));
    const behind = same && ah < 0 && ah > -38 && lat < 4;
    a.ambLat = behind ? -1.15 : 0;
    if (behind){ a.close = true; if (a.v < 6 && -ah < 17 && a.blk === player) a.blockT += dt; }
    const afx = Math.sin(a.h), afz = Math.cos(a.h);
    for (const c of traffic){ if (c === a || c.amb || c.target) continue; const ox = c.x - a.x, oz = c.z - a.z, oa = ox * afx + oz * afz; if (oa > 0 && oa < 32 && Math.abs(ox * afz - oz * afx) < 2.4 && Math.cos(c.h - a.h) > .7) c.yieldT = Math.max(c.yieldT || 0, .6); }
    if (state === 'play' && a.blockT > 7 && !a.fined){ a.fined = true; a.noPlayer = true; issueChallan(a.b, 'Not giving way to an ambulance', 120, true); paxSay('red', true); }
    if (state === 'play' && a.close && same && ah > 4 && !a.done){
      a.done = true;
      if (!a.fined){ save.coins += 30; persist(); toast((INDIA ? 'Shabash! ' : 'Nice! ') + 'You made way for the ambulance · +' + money(30), 'good', 2200); if (stat('ambGive') >= 5) ach('rasta'); }
    }
    if (a.age > 70 || (a.done && d > 90) || (!a.close && a.age > 25 && d > 130)) removeAmb(a);
  }
  setSiren(state === 'paused' || state === 'police' ? 0 : Math.max(loud, Roam.siren()));
}

// =====================================================================
// gully cricket
// =====================================================================
let gullies = [], tobs = [];
const KID_LINES = [['Uncle, ek over toh khatam hone do!', 'Uncle, let us finish the over!'], ['Bas do ball aur, uncle!', 'Just two more balls, uncle!'], ['Arre uncle, horn mat bajao, batting chal rahi hai!', 'Stop honking, uncle, I am batting!']];
function kid(r, scale){ const m = makePerson(r); m.scale.setScalar(scale || .72); scene.add(m); return m; }
function buildGully(r, n){
  for (let k = 0; k < n; k++){
    const sp = placeCurb(r, gullies, 90); if (!sp) continue;
    const lg = sp.lg, s = sp.s, h = Math.atan2(lg.dx, lg.dz), parts = [], g = { lg, s, h, x:sp.x, z:sp.z, kids:[], parts, state:'play', balls:0, t:Math.random() * 2, hold:0, aiWait:0, asideT:0, honkCool:0, rushed:false };
    const add = (m) => { scene.add(m); parts.push(m); return m; };
    const wood = vm(0xd9b27a, .7);
    for (const o of [-.12, 0, .12]){ const st = add(new THREE.Mesh(G.box, wood)); st.scale.set(.04, .7, .04); const [x, z] = lanePt(lg, s + 10, o); st.position.set(x, .35, z); }
    const brick = add(new THREE.Mesh(G.box, vm(0xa04a2a, .9))); brick.scale.set(.4, .25, .25); { const [x, z] = lanePt(lg, s - 8, 0); brick.position.set(x, .12, z); }
    const roles = [['bat', 8.6, 0], ['keep', 11.2, .1], ['bowl', -8.5, 0], ['field', 2, -1.3], ['field', -3, 1.3], ['field', 5, 4.4]];
    for (const [role, ds, out] of roles){
      const m = kid(r, role === 'keep' ? .66 : .72); parts.push(m);
      if (role === 'bat'){ const bat = new THREE.Mesh(G.box, wood); bat.scale.set(.08, .7, .14); bat.position.set(.3, .7, .2); bat.rotation.x = .5; m.add(bat); }
      const home = lanePt(lg, s + ds, out), aside = lanePt(lg, s + ds, 4.5 + Math.random() * .4);
      m.position.set(home[0], 0, home[1]); m.rotation.y = role === 'bowl' || role === 'field' ? h : h + Math.PI;
      g.kids.push({ m, role, home, aside, ds });
    }
    g.ball = add(new THREE.Mesh(SPH, vm(0xc0231f, .4))); g.ball.scale.setScalar(.09);
    gullies.push(g);
  }
}
function clearGully(){ for (const g of gullies) for (const m of g.parts) scene.remove(m); gullies = []; tobs = []; }
function gullyTick(dt){
  tobs = [];
  const p = player, sp = Math.abs(p.v);
  for (const g of gullies){
    const lg = g.lg, dx = p.x - lg.sx, dz = p.z - lg.sz, along = dx * lg.dx + dz * lg.dz - g.s, lat = (dx * lg.rx + dz * lg.rz) * SIDE;
    const onSide = lat > -3, d = Math.hypot(p.x - g.x, p.z - g.z);
    if (g.honkCool > 0) g.honkCool -= dt;
    if (g.state === 'play'){
      for (const k of g.kids) tobs.push({ x:k.m.position.x, z:k.m.position.z, half:.4, v:0 });
      // a car coming fast at the match: kids scatter, and it counts against you
      if (state === 'play' && onSide && sp > 5 && along > -24 && along < 13 && d < (g.lastD ?? d)){
        g.state = 'aside'; g.asideT = 6;
        if (!g.rushed){ g.rushed = true; hits++; say('Bachche', INDIA ? 'Uncle, dekh ke! Hum khel rahe hain!' : 'Hey! Watch it, we are playing here!', 'Uncle, watch out! We are playing!', 2200); toast('You rushed the gully match · counts as a bump', 'bad', 1600); }
      }
      // AI traffic waiting behind the match makes the kids step aside after a few seconds
      const aiNear = traffic.some(c => c.v < .5 && Math.hypot(c.x - g.x, c.z - g.z) < 17);
      g.aiWait = aiNear ? g.aiWait + dt : 0; if (g.aiWait > 3.5){ g.state = 'aside'; g.asideT = 5; g.balls = 0; g.aiWait = 0; }
      // bowling
      g.t += dt; const T = 2.6, t = g.t;
      const bowler = g.kids.find(k => k.role === 'bowl'), bp = lanePt(lg, g.s - 8.5 + clamp(t / .8, 0, 1) * 3, 0); if (bowler) bowler.m.position.set(bp[0], 0, bp[1]);
      if (t < .8){ const [x, z] = lanePt(lg, g.s - 6, 0); g.ball.position.set(x, 1.5, z); }
      else if (t < 1.3){ const u = (t - .8) / .5, [x, z] = lanePt(lg, g.s - 6 + u * 14.4, 0); g.ball.position.set(x, u < .7 ? lerp(1.5, .05, u / .7) : lerp(.05, .6, (u - .7) / .3), z); }
      else {
        if (!g.shot){ const six = Math.random() < 1 / 7; g.shot = { six, ang:(Math.random() - .5) * 2.2, dist:six ? 34 : 9 + Math.random() * 8, h:six ? 13 : 1.5 };
          if (six && d < 45){ toast('Chhakka! What a six!', 'good', 1400); ach('sixer');
            if (d < 18 && Math.random() < .35 && state === 'play'){ damage = Math.min(100, damage + 4); cam.shake = .25; Sound.crash(3); say('Bachche', 'Sorry uncle! Ball de do please!', 'Sorry uncle! Can we have the ball back?', 2400); } } }
        const u = clamp((t - 1.3) / 1.2, 0, 1), sh = g.shot, base = lanePt(lg, g.s + 8.6, 0), fdx = -lg.dx, fdz = -lg.dz, ca = Math.cos(sh.ang), sa = Math.sin(sh.ang);
        const dirx = fdx * ca - fdz * sa, dirz = fdx * sa + fdz * ca;
        g.ball.position.set(base[0] + dirx * sh.dist * u, .6 + Math.sin(u * Math.PI) * sh.h, base[1] + dirz * sh.dist * u);
      }
      if (t >= T){ g.t = 0; g.shot = null; g.balls++; if (g.balls >= 6){ g.balls = 0; if (g.waiting){ g.state = 'aside'; g.asideT = 9; toast(INDIA ? 'Over khatam! The kids step aside' : 'Over! The kids step aside', 'good', 1500); } } }
      // the player waiting behind the match
      g.waiting = state === 'play' && onSide && Math.abs(along) < 26 && sp < 3 && d < 28;
      if (g.waiting){ $('parkMeter').classList.remove('hidden'); $('pmText').textContent = 'GULLY CRICKET · BALL ' + (g.balls + 1) + ' OF 6'; $('parkFill').style.width = (g.balls / 6 * 100) + '%'; }
    } else {
      g.asideT -= dt; g.waiting = false;
      if (g.asideT <= 0 && Math.hypot(p.x - g.x, p.z - g.z) > 18 && !traffic.some(c => Math.hypot(c.x - g.x, c.z - g.z) < 14)){ g.state = 'play'; g.t = 0; g.balls = 0; }
    }
    g.lastD = d;
    for (const k of g.kids){
      const tgt = g.state === 'play' ? k.home : k.aside, m = k.m.position, ddx = tgt[0] - m.x, ddz = tgt[1] - m.z, dd = Math.hypot(ddx, ddz);
      if (k.role === 'bowl' && g.state === 'play') continue;
      if (dd > .05){ const st = Math.min(dd, (g.state === 'play' ? 2.2 : 5.5) * dt); m.x += ddx / dd * st; m.z += ddz / dd * st; m.y = Math.abs(Math.sin(worldT * 12)) * .06; } else m.y = 0;
    }
  }
}
function gullyHorn(){
  for (const g of gullies){
    if (g.state !== 'play' || g.honkCool > 0 || Math.hypot(player.x - g.x, player.z - g.z) > 32) continue;
    g.honkCool = 1.1; g.balls = Math.min(5, g.balls + 1);
    if (sayCool <= 0){ const [l, s] = pick(KID_LINES); say('Bachche', l, s, 1800); }
  }
}

// =====================================================================
// Holi: colour balloons from the roadside
// =====================================================================
let holiKids = [], balloons = [], decals = [];
const HOLI_COLS = [0xff2e93, 0xffd400, 0x00b7ff, 0x5be35b, 0xff7a00, 0x9b4dff];
function buildHoli(r, n){
  const bucket = vm(0x2a6bff, .5);
  for (let k = 0; k < n; k++){
    const sp = placeCurb(r, holiKids, 40); if (!sp) continue;
    const grp = new THREE.Group(), [x, z] = lanePt(sp.lg, sp.s, 4.3); grp.position.set(x, .3, z); grp.rotation.y = sp.face; scene.add(grp);
    for (let j = 0; j < 3; j++){ const m = makePerson(r); m.scale.setScalar(.7); m.position.set((j - 1) * .7, 0, 0); grp.add(m); }
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.22, .18, .35, 12), bucket); b.position.set(1.2, .18, .1); grp.add(b);
    const [cx, cz] = lanePt(sp.lg, sp.s, 3.4);
    holiKids.push({ mesh:grp, x:cx, z:cz, cool:Math.random() * 2 });
  }
}
function clearHoli(){
  for (const k of holiKids) scene.remove(k.mesh); holiKids = [];
  for (const b of balloons) scene.remove(b.mesh); balloons = [];
  for (const d of decals) if (d.parent) d.parent.remove(d); decals = [];
  $('splat').innerHTML = '';
}
function splat(hex){
  const el = $('splat'), c = '#' + hex.toString(16).padStart(6, '0');
  for (let k = 0; k < 3; k++){
    const b = document.createElement('i'), sz = 18 + Math.random() * 26;
    b.style.cssText = `left:${10 + Math.random() * 70}%;top:${8 + Math.random() * 60}%;width:${sz}vmin;height:${sz * (.7 + Math.random() * .5)}vmin;background:radial-gradient(closest-side,${c} 55%,${c}cc 70%,transparent);transform:rotate(${Math.random() * 360}deg)`;
    el.appendChild(b); setTimeout(() => b.classList.add('fade'), 60); setTimeout(() => b.remove(), (WX[curWx].rain > 0 ? 2200 : 4600));
  }
}
function decal(hex){
  if (decals.length > 40){ const o = decals.shift(); if (o.parent) o.parent.remove(o); }
  const k = player.kind, w = k === 'car' ? .93 : k === 'auto' ? .67 : k === 'bus' ? 1.28 : .26, y0 = k === 'bus' ? .8 : .45, y1 = k === 'bus' ? 2.6 : k === 'car' ? .95 : 1.1, hz = (player.half || 2) * .8;
  const m = new THREE.Mesh(SPH, vm(hex, .9)), side = Math.random() < .5 ? -1 : 1;
  m.scale.set(.03, .22 + Math.random() * .2, .28 + Math.random() * .25); m.position.set(side * w, lerp(y0, y1, Math.random()), (Math.random() * 2 - 1) * hz); m.rotation.x = Math.random() * 3;
  player.mesh.add(m); decals.push(m);
}
function holiTick(dt){
  const p = player, fx0 = Math.sin(p.h), fz0 = Math.cos(p.h);
  for (const k of holiKids){
    k.cool -= dt; const d = Math.hypot(p.x - k.x, p.z - k.z);
    if (Math.random() < dt * 2 && d < 60) fx(k.x + (Math.random() - .5), .4, k.z + (Math.random() - .5), (Math.random() - .5), 1.2, (Math.random() - .5), 1.2, pick(HOLI_COLS), -.1, .8);
    if (k.cool > 0 || d > 17 || state !== 'play') continue;
    k.cool = 2.4 + Math.random() * 1.6;
    const T = .5 + d / 38, lead = Math.abs(p.v) * T * (.45 + Math.random() * .9), tx = p.x + fx0 * lead * Math.sign(p.v || 1) + (Math.random() - .5) * 1.4, tz = p.z + fz0 * lead * Math.sign(p.v || 1) + (Math.random() - .5) * 1.4;
    const col = pick(HOLI_COLS), m = new THREE.Mesh(SPH, vm(col, .3)); m.scale.setScalar(.16); scene.add(m);
    balloons.push({ mesh:m, x0:k.x, z0:k.z, x1:tx, z1:tz, T, t:0, col });
    if (sayCool <= 0 && Math.random() < .35) say('Bachche', pick(['Holi hai!', 'Bura na mano, Holi hai!', 'Rang barse!']), 'Happy Holi! Do not mind, it is Holi!', 1400);
  }
  for (let k = balloons.length - 1; k >= 0; k--){
    const b = balloons[k]; b.t += dt; const u = Math.min(1, b.t / b.T);
    b.mesh.position.set(lerp(b.x0, b.x1, u), 1.3 + Math.sin(u * Math.PI) * 2.6 - u * .7, lerp(b.z0, b.z1, u));
    if (u < 1) continue;
    scene.remove(b.mesh); balloons.splice(k, 1);
    const hit = Math.hypot(p.x - b.x1, p.z - b.z1) < 2.5 && state === 'play';
    fxBurst(b.x1, hit ? 1.2 : .3, b.z1, 26, 4, b.col, .9, 6);
    Sound.burst(.18, 1600, hit ? .3 : .12, 2.5);
    if (hit){ splat(b.col); decal(b.col); decal(b.col); if (stat('holi') >= 15) ach('rangeela'); }
  }
}

// =====================================================================
// the baraat (wedding procession) for Baraat Escort
// =====================================================================
let baraat = { mood:50, sum:0, n:0, beat:0, step:0, honkCool:0, fw:4, closeT:0 };
function makeBaraat(){
  const g = new THREE.Group(), r = rng(77), dancers = [], band = [];
  const bx = (mat, sx, sy, sz, x, y, z, parent) => { const m = new THREE.Mesh(G.box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = HIGH; (parent || g).add(m); return m; };
  const white = vm(0xf2efe8, .7), gold = vm(0xd8a531, .35, .6), red = vm(0xb3131b, .6);
  // horse with the groom, at the back
  const horse = new THREE.Group(); horse.position.set(0, 0, -4.2); g.add(horse);
  bx(white, .55, .6, 1.7, 0, 1.25, 0, horse); bx(white, .3, .75, .35, 0, 1.75, .85, horse).rotation.x = -.5; bx(white, .26, .26, .6, 0, 2.05, 1.15, horse);
  for (const [x, z] of [[.18, .65], [-.18, .65], [.18, -.65], [-.18, -.65]]) bx(white, .13, .95, .13, x, .48, z, horse);
  bx(red, .7, .1, .9, 0, 1.58, 0, horse); bx(gold, .72, .04, .92, 0, 1.64, 0, horse);
  bx(vm(0xf0d9a0, .5, .3), .42, .62, .3, 0, 2.05, -.05, horse); bx(gold, .44, .1, .32, 0, 1.8, -.05, horse);
  const head = new THREE.Mesh(SPH, vm(0x8d5a3b, .7)); head.scale.setScalar(.13); head.position.set(0, 2.5, -.05); horse.add(head);
  const safa = new THREE.Mesh(SPH, vm(0xe0251f, .6)); safa.scale.set(.17, .12, .17); safa.position.set(0, 2.62, -.07); horse.add(safa);
  bx(gold, .26, .22, .03, 0, 2.47, .1, horse);
  // band in red uniforms at the front, one with a big dhol
  for (let k = 0; k < 4; k++){
    const m = new THREE.Group(); m.position.set((k - 1.5) * .8, 0, 4.6); g.add(m);
    bx(vm(0x222222, .8), .3, .8, .2, 0, .4, 0, m); bx(red, .42, .62, .26, 0, 1.1, 0, m); bx(gold, .44, .06, .28, 0, 1.3, 0, m);
    const hd = new THREE.Mesh(SPH, vm(0x8d5a3b, .7)); hd.scale.setScalar(.13); hd.position.y = 1.56; m.add(hd);
    bx(red, .26, .14, .26, 0, 1.72, 0, m);
    if (k === 1){ const dhol = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .55, 14), vm(0xc8402a, .6)); dhol.rotation.z = Math.PI / 2; dhol.position.set(0, 1.0, .3); m.add(dhol); }
    else { const tr = new THREE.Mesh(new THREE.ConeGeometry(.09, .5, 10), gold); tr.rotation.x = -Math.PI / 2; tr.position.set(0, 1.42, .35); m.add(tr); }
    band.push(m);
  }
  // dancing relatives in the middle
  for (let k = 0; k < 7; k++){
    const m = makePerson(r); m.position.set((k % 3 - 1) * 1.0 + (r() - .5) * .3, 0, .2 + Math.floor(k / 3) * 1.3); g.add(m);
    const arms = new THREE.Group(); arms.position.y = 1.35; m.add(arms);
    for (const s of [-1, 1]){ const a = new THREE.Mesh(G.box, vm(0x8d5a3b, .7)); a.scale.set(.09, .5, .09); a.position.set(s * .27, .25, 0); a.rotation.z = s * .5; arms.add(a); }
    dancers.push({ m, arms, ph:r() * 6 });
  }
  // light bearers with lamps on their heads
  const lampM = new THREE.MeshBasicMaterial({ color:0xffd27a, toneMapped:false });
  for (const s of [-1, 1]){ const m = makePerson(r); m.position.set(s * 2.1, 0, 1.6); g.add(m); bx(lampM, .5, .35, .3, 0, 2.05, 0, m); }
  g.userData = { wheels:[], fronts:[], axis:'x', wr:1, half:6, cr:1.15, offs:[-4.5, -1.5, 1.5, 4.5], lf:{ x:2.1, y:2.2, z:1.6 }, lr:{ x:0, y:-60, z:0 }, dancers, band };
  return g;
}
function baraatTick(dt){
  const tg = followTarget; if (!tg || !tg.baraat) return;
  const u = tg.mesh.userData, d = Math.hypot(tg.x - player.x, tg.z - player.z), en = .35 + baraat.mood / 100;
  for (const dn of u.dancers){ dn.m.position.y = Math.abs(Math.sin(worldT * 7 + dn.ph)) * .28 * en; dn.m.rotation.y = Math.sin(worldT * 3 + dn.ph) * .6 * en; dn.arms.rotation.z = Math.sin(worldT * 8 + dn.ph) * .5 * en; }
  for (const b of u.band) b.position.y = Math.abs(Math.sin(worldT * 5 + b.position.x)) * .06;
  if (state !== 'play') return;
  baraat.mood = clamp(baraat.mood - 1.3 * dt + (d > 6 && d < 22 ? 1.6 * dt : 0), 0, 100); baraat.sum += baraat.mood * dt; baraat.n += dt;
  if (baraat.honkCool > 0) baraat.honkCool -= dt;
  if (d < 6.5){ baraat.closeT += dt; if (baraat.closeT > .4 && sayCool <= 0){ say('Chacha ji (back seat)', 'Arre, baraat pe chadh jaoge kya? Peeche!', 'Are you going to drive onto the baraat? Back off!', 2000); } } else baraat.closeT = 0;
  // the dhol: dha dha tin-ta, louder as you get close
  baraat.beat -= dt; const vol = clamp(1 - d / 75, 0, 1) * (Sound.on ? 1 : 0);
  if (baraat.beat <= 0 && vol > 0){
    const st = baraat.step++ % 4; baraat.beat = st === 3 ? .34 : .24;
    if (st < 2){ Sound.tone(78, .22, 'sine', .2 * vol); Sound.burst(.07, 500, .1 * vol, 5); } else Sound.tone(st === 2 ? 330 : 260, .08, 'triangle', .09 * vol);
  }
  baraat.fw -= dt; if (baraat.fw <= 0){ baraat.fw = 3 + Math.random() * 4; launchRocket(tg.x + (Math.random() - .5) * 8, tg.z + (Math.random() - .5) * 8); }
}
function baraatHorn(){
  const tg = followTarget; if (!tg || !tg.baraat || baraat.honkCool > 0) return;
  if (Math.hypot(tg.x - player.x, tg.z - player.z) > 36) return;
  baraat.honkCool = .7; baraat.mood = Math.min(100, baraat.mood + 7);
  for (const dn of tg.mesh.userData.dancers) dn.m.position.y += .3;
  if (baraat.mood > 85 && sayCool <= 0) say('Baraati', pick(['Naacho! Naacho!', 'Aaj mere yaar ki shaadi hai!', 'Balle balle!']), "Dance! It's my buddy's wedding today!", 1600);
}

// =====================================================================
// Pani Puri Hunt: no map marker, just clues, a "garam / thanda" meter and chowk names
// =====================================================================
let hunt = { chowk:'', found:false, t:0, lastD:0, warmT:0, hint:'', clue2:false, soggy:0, mesh:null };
function huntSpot(r, px, pz){
  let best = null;
  for (let t = 0; t < 400; t++){
    const ln = randomLane(r), lg = ln.lg, s = lg.len / 2 + (r() - .5) * 14, [mx, mz] = lanePt(lg, s, 0), d = Math.abs(mx - px) + Math.abs(mz - pz);
    const b = blockAt(Math.floor((mx + lg.rx * SIDE * (HALF + 3)) / P), Math.floor((mz + lg.rz * SIDE * (HALF + 3)) / P));
    if (!b || b.type !== 'build') continue;
    best = { ln, lg, s, mx, mz }; if (d >= 2.2 * P && d <= 4.5 * P) break;
  }
  const { ln, lg, s } = best, [x, z] = lanePt(lg, s, .8), [kx, kz] = lanePt(lg, s, 4.4);
  if (hunt.mesh) scene.remove(hunt.mesh);
  hunt.mesh = makeThela(r, signTex('puri', ['पानी पूरी', 'GUPTA PANI PURI'], '#13806f', '#fff6c8'), 0xf2c20f);
  hunt.mesh.position.set(kx, .3, kz); hunt.mesh.rotation.y = Math.atan2(-lg.rx * SIDE, -lg.rz * SIDE); scene.add(hunt.mesh);
  const na = Math.hypot(ln.a[0] * P - x, ln.a[1] * P - z), nb = Math.hypot(ln.b[0] * P - x, ln.b[1] * P - z);
  Object.assign(hunt, { chowk:junctionName(na < nb ? ln.a : ln.b), found:false, t:0, lastD:0, warmT:1.5, hint:'', clue2:false, soggy:0 });
  return { kind:'hunt', hidden:true, x, z };
}
function relDir(x, z){
  const dx = x - player.x, dz = z - player.z, f = dx * Math.sin(player.h) + dz * Math.cos(player.h), sd = (dx * Math.cos(player.h) - dz * Math.sin(player.h)) * SIDE * (INDIA ? -1 : 1);
  const fb = f > 25 ? 'ahead' : f < -25 ? 'behind you' : '', lr = sd > 25 ? 'to your left' : sd < -25 ? 'to your right' : '';
  return [fb, lr].filter(Boolean).join(' and ') || 'very close';
}
function huntTick(dt, g){
  hunt.t += dt; const d = Math.hypot(g.x - player.x, g.z - player.z);
  beacon.visible = d < 30;
  hunt.warmT -= dt;
  if (hunt.warmT <= 0){ hunt.warmT = 1.6; if (!hunt.lastD) hunt.lastD = d; hunt.hint = d < 30 ? 'BAS YAHIN! (right here)' : d < hunt.lastD - 3 ? 'GARAM! (warmer)' : d > hunt.lastD + 3 ? 'THANDA (colder)' : hunt.hint || 'Keep looking'; hunt.lastD = d; }
  if (!hunt.clue2 && hunt.t > 45){ hunt.clue2 = true; say("Gupta ji's nephew", 'Thela ' + relDir(g.x, g.z) + ' hai, bhaiya!', 'The cart is ' + relDir(g.x, g.z) + '.', 3800); }
  if (d < 6 && Math.abs(player.v) < 3){
    hunt.found = true; hunt.soggy = 75; beacon.visible = false;
    say('Gupta ji', 'Aao aao! Ek plate pani puri, extra teekha!', 'Come in! One plate of pani puri, extra spicy!', 3000);
    if (hunt.t < 60) ach('golgappa');
    completeGoal();
  }
}

// =====================================================================
// Dabbawala Rush: names, offices and a lunch clock
// =====================================================================
const DABBA = [['Joshi ji', 'Collectorate'], ['Mehta madam', 'Bank of Rang Nagar'], ['Iyer sir', 'Mill Road Office'], ['Khan saab', 'Kutchery'], ['Desai ji', 'Head Post Office']];
const DABBA_LINES = [['Aaj kya bana hai? Rajma chawal!', "What's for lunch? Rajma rice!"], ['Shukriya! Bhookh se jaan nikal rahi thi.', 'Thanks! I was starving.'], ['Ghar ka khana, wah!', 'Home-cooked food, wonderful!'], ['Thoda late ho, par chalega.', 'A bit late, but fine.'], ['Arre, yeh mera dabba nahi... achha, hai.', 'This is not my dabba... oh wait, it is.']];
function lunchClock(){ const L = LEVELS[curLevel], m = 11 * 60 + 45 + Math.floor((1 - timeLeft / L.time) * 75), h = Math.floor(m / 60), mm = m % 60; return (h > 12 ? h - 12 : h) + ':' + String(mm).padStart(2, '0') + (h >= 12 ? ' PM' : ' AM'); }

// =====================================================================
// Auto Duty: waving passengers, haggling, meter, ratings
// =====================================================================
let duty = { fares:[], ride:null, earn:0, rides:0, ratings:[], haggles:0, spawnT:0, meter:0 };
const ROUND5 = n => Math.max(20, Math.round(n / 5) * 5);
function clearDuty(){ for (const f of duty.fares) scene.remove(f.mesh); duty = { fares:[], ride:null, earn:0, rides:0, ratings:[], haggles:0, spawnT:0, meter:0 }; }
function spawnFare(){
  const sp = placeCurb(Math.random, duty.fares, 55); if (!sp) return;
  let dest = null;
  for (let t = 0; t < 60; t++){ const q = placeCurb(Math.random, [], 0); if (!q) continue; const dd = Math.abs(q.x - sp.x) + Math.abs(q.z - sp.z); dest = q; if (dd > 140 && dd < 330) break; }
  if (!dest) return;
  const m = makePerson(Math.random), [x, z] = lanePt(sp.lg, sp.s, 4.0); addRaisedArm(m); m.position.set(x, .3, z); m.rotation.y = sp.face;
  const tag = textSprite(INDIA ? '₹' : '$', '#3fcf7f', '#06210f', 64); tag.position.y = 2.5; m.add(tag); scene.add(m);
  const [fx1, fz1] = lanePt(sp.lg, sp.s, 1), [dx, dz] = lanePt(dest.lg, dest.s, 1), na = Math.hypot(dest.a[0] * P - dx, dest.a[1] * P - dz), nb = Math.hypot(dest.b[0] * P - dx, dest.b[1] * P - dz);
  duty.fares.push({ mesh:m, tag, x:fx1, z:fz1, name:pick(PAX_NAMES), dest:{ x:dx, z:dz, chowk:junctionName(na < nb ? dest.a : dest.b) }, dist:Math.round(Math.abs(dx - fx1) + Math.abs(dz - fz1)) });
}
function dealShow(name, sub, line, lineSub, buttons){
  $('dealName').textContent = name; $('dealSub').textContent = sub;
  $('dealLine').innerHTML = escHtml(line) + (lineSub && INDIA ? '<i>' + escHtml(lineSub) + '</i>' : '');
  const box = $('dealBtns'); box.innerHTML = '';
  buttons.forEach(([label, fn, primary]) => { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; b.onclick = fn; box.appendChild(b); });
  $('deal').classList.remove('hidden'); const f = box.querySelector('.primary'); if (f) f.focus();
}
function dealClose(){ $('deal').classList.add('hidden'); if (state === 'police') state = 'play'; }
function dropFare(f){ scene.remove(f.mesh); duty.fares.splice(duty.fares.indexOf(f), 1); duty.spawnT = 3; }
function openDeal(f){
  state = 'police'; player.v = 0; Sound.skid(0); hideSay();
  const meterEst = 20 + f.dist * .16, offer = ROUND5(meterEst * (.75 + Math.random() * .2)), ask = ROUND5(offer * 1.4);
  const sub = 'To ' + f.dest.chowk + ' · about ' + f.dist + ' m · meter about ' + money(Math.round(meterEst));
  dealShow(f.name, sub, INDIA ? pick([`Bhaiya, ${f.dest.chowk} chaloge?`, `${f.dest.chowk} jaana hai. Kitna loge?`]) : `Can you take me to ${f.dest.chowk}?`, `Will you go to ${f.dest.chowk}?`, [
    [money(offer) + ' fixed, chalo', () => startRide(f, 'fixed', offer), true],
    [INDIA ? 'Meter se chalenge' : 'Go by the meter', () => startRide(f, 'meter', 0)],
    [money(ask) + ' lagega', () => askMore(f, offer, ask)],
    [INDIA ? 'Nahi jaana' : 'Not going there', () => refuseFare(f)],
  ]);
}
function askMore(f, offer, ask){
  const r = Math.random();
  if (r < .45){ duty.haggles++; if (stat('haggle') >= 5) ach('haggle'); return dealShow(f.name, 'Haggle won', INDIA ? 'Achha theek hai, chalo. Par jaldi!' : 'Fine, but be quick!', 'Fine, let us go. But quickly!', [['Chalo! ' + money(ask), () => startRide(f, 'fixed', ask), true]]); }
  if (r < .75){ const z = ROUND5((offer + ask) / 2); return dealShow(f.name, 'Counter offer', INDIA ? `Itna nahi. ${money(z)} de dungi, bas.` : `Too much. ${money(z)}, final.`, `Not that much. I will pay ${money(z)}, that's it.`, [['Theek hai, ' + money(z), () => { duty.haggles++; if (stat('haggle') >= 5) ach('haggle'); startRide(f, 'fixed', z); }, true], [INDIA ? 'Nahi' : 'No', () => refuseFare(f)]]); }
  dealShow(f.name, 'Walked away', INDIA ? 'Itna? Main bus le lungi!' : "That much? I'll take the bus!", 'That much? I will take the bus!', [['Theek hai', () => { dropFare(f); dealClose(); }, true]]);
}
function refuseFare(f){
  dealShow(f.name, 'Ride refused', INDIA ? pick(['Kya bhaiya! Auto wale kabhi nahi jaate!', 'Haan haan, koi baat nahi. Ola le lungi.']) : 'Seriously? Fine.', 'Auto drivers never say yes!', [['OK', () => { dropFare(f); dealClose(); }, true]]);
}
function startRide(f, mode, fixed){
  dropFare(f); dealClose();
  duty.ride = { name:f.name, dest:f.dest, mode, fixed, driven:0, dist:f.dist, bad:0, hits0:hits, reds0:reds, long:false };
  goals = [{ kind:'cp', x:f.dest.x, z:f.dest.z, ride:true }]; gi = 0; renderSteps(); showGoal(); updateRoute();
  say(f.name, INDIA ? 'Chalo bhaiya, jaldi!' : "Let's go!", "Let's go, quickly!", 1800);
}
function endRide(){
  const R = duty.ride, fare = R.mode === 'meter' ? Math.round(20 + R.driven * .16) : R.fixed;
  let rating = 5 - Math.min(2, Math.floor(R.bad / 2)) - (hits > R.hits0 ? 1 : 0) - (reds > R.reds0 ? 1 : 0) - (R.long ? 1 : 0); rating = clamp(rating, 1, 5);
  const tip = rating === 5 ? 10 : rating === 4 ? 5 : 0;
  paxSay('arrive', true);
  duty.earn += fare + tip; duty.rides++; duty.ratings.push(rating);
  toast('+' + money(fare) + (tip ? ' + ' + money(tip) + ' tip' : '') + ' · ' + '★'.repeat(rating) + '☆'.repeat(5 - rating), 'good', 2400); Sound.chime();
  duty.ride = null; goals = []; gi = 0; renderSteps(); showGoal(); routePath = []; $('parkMeter').classList.add('hidden');
}
function dutyTick(dt){
  for (const f of duty.fares) f.tag.position.y = 2.5 + Math.sin(worldT * 3) * .12;
  if (duty.fares.length < 3){ duty.spawnT -= dt; if (duty.spawnT <= 0){ duty.spawnT = 2; spawnFare(); } }
  const sp = Math.abs(player.v);
  if (!duty.ride){
    for (const f of duty.fares){ const d = Math.hypot(f.x - player.x, f.z - player.z); if (d < 6.5 && sp < .6){ openDeal(f); return; } if (d < 14 && sp > 2 && !f.waved){ f.waved = true; say(f.name, INDIA ? 'Auto! Oye auto!' : 'Taxi! Over here!', 'Auto! Hey, auto!', 1300); } }
    return;
  }
  const R = duty.ride; R.driven += sp * dt; duty.meter = Math.round(20 + R.driven * .16);
  if (!R.long && R.driven > R.dist * 1.6 + 60){ R.long = true; say(R.name, INDIA ? 'Ghuma ke kyun le ja rahe ho? Main local hoon!' : 'Why the long way round? I live here!', 'Why are you taking the long way? I am a local!', 2600); }
  const g = goals[0];
  if (g && Math.hypot(g.x - player.x, g.z - player.z) < 5 && sp < 2.5) endRide();
}

// =====================================================================
// painted liveries for the garage (truck art, Holi, tiranga)
// =====================================================================
const ART_DRAW = {
  truck(c, w, h){
    const bands = ['#d62828', '#f77f00', '#fcbf49', '#2a9d8f', '#1d4ed8', '#e63946'], bh = h / bands.length;
    bands.forEach((b, k) => { c.fillStyle = b; c.fillRect(0, k * bh, w, bh); });
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    for (const y of [bh, bh * 5]){ c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + (x / 16 % 2 ? -6 : 6)); c.stroke(); }
    for (let k = 0; k < 14; k++){ const x = 18 + k * 36, y = k % 2 ? bh * 4.5 : bh * 1.5; c.fillStyle = k % 3 ? '#ffe14d' : '#ff4fa3'; for (let p = 0; p < 6; p++){ c.beginPath(); c.arc(x + Math.cos(p) * 8, y + Math.sin(p) * 8, 6, 0, 7); c.fill(); } c.fillStyle = '#7a1fa2'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 30px ${DEV_FONT}`; c.fillText('बुरी नज़र वाले तेरा मुँह काला', w / 2, bh * 3);
  },
  holi(c, w, h){
    c.fillStyle = '#fbf7ef'; c.fillRect(0, 0, w, h); const r = rng(5);
    for (let k = 0; k < 110; k++){ const x = r() * w, y = r() * h, rad = 10 + r() * 46, col = ['#ff2e93', '#ffd400', '#00b7ff', '#5be35b', '#ff7a00', '#9b4dff'][k % 6], g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, col); g.addColorStop(.6, col + 'cc'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); }
  },
  tiranga(c, w, h){
    c.fillStyle = '#ff9933'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#ffffff'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#138808'; c.fillRect(0, h * 2 / 3, w, h / 3);
    const cx = w / 2, cy = h / 2, r = h / 6 * .85; c.strokeStyle = '#0a2a8a'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.lineWidth = 1.5; for (let k = 0; k < 24; k++){ const a = k / 24 * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke(); }
  },
};
const ART_TEX = {};
const artTex = kind => ART_TEX[kind] || (ART_TEX[kind] = canvasTex(512, 256, ART_DRAW[kind] || ART_DRAW.holi, true));
// car bodies are extruded shapes whose UVs are in metres: map the picture across the side of the car
function desiArt(kind){
  const t = artTex(kind).clone(); t.needsUpdate = true;
  if (kind === 'tiranga'){ t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / 4.6, 1 / .85); t.offset.set(.5, -.3 / .85); }
  else t.repeat.set(.42, .42);
  return t;
}
const desiArtMat = kind => vtex('art_' + kind, 512, 256, ART_DRAW[kind] || ART_DRAW.holi);
const paintCss = p => p.art === 'truck' ? 'linear-gradient(#d62828 0 20%,#f77f00 20% 40%,#fcbf49 40% 60%,#2a9d8f 60% 80%,#1d4ed8 80%)'
  : p.art === 'holi' ? 'conic-gradient(#ff2e93,#ffd400,#00b7ff,#5be35b,#ff7a00,#9b4dff,#ff2e93)'
  : p.art === 'tiranga' ? 'linear-gradient(#ff9933 0 33%,#fff 33% 66%,#138808 66%)'
  : p.roof != null ? `linear-gradient(#${p.roof.toString(16).padStart(6, '0')} 0 42%,#${p.hex.toString(16).padStart(6, '0')} 42%)` : '#' + p.hex.toString(16).padStart(6, '0');

// =====================================================================
// the glue: called from game.js, main.js, missions.js, hud.js, input.js, traffic.js
// =====================================================================
let festNowKey = null, festPaintT = 0, pending = null, placeName = '', levelCowHits = 0, levelChallans = 0, cowPassed = new WeakSet();
const curFest = () => festNowKey;
function cleanupWorld(){
  clearGully(); clearHoli(); clearChai(); clearDuty(); Jaam.clear();
  for (const a of ambs.slice()) removeAmb(a); ambPlan = []; setSiren(0);
  if (hunt.mesh){ scene.remove(hunt.mesh); hunt.mesh = null; } hunt.chowk = '';
  rockets = []; hideSay(); $('rj').classList.remove('show'); $('deal').classList.add('hidden'); pending = null;
}
const Desi = {
  levelStart(L, r){
    Life.levelStart();
    const keepHunt = L.goals.includes('hunt'), hm = hunt.mesh, hs = Object.assign({}, hunt);
    if (keepHunt) hunt.mesh = null;
    cleanupWorld();
    if (keepHunt){ Object.assign(hunt, hs); hunt.mesh = hm; pending = { t:3.4, who:'Gupta ji (on the phone)', line:`Aaj main ${hunt.chowk} ke paas hoon! Jaldi aao.`, sub:`Today I am near ${hunt.chowk}! Come quickly.` }; }
    festNowKey = INDIA ? (L.fest || festPicked()) : null; buildFest(festNowKey);
    pax = { name:pick(PAX_NAMES), smoothT:0, fastT:0, lastV:0, tips:0, tipSum:0, idleT:16 + Math.random() * 10 };
    excuses = 0; honkLog = []; levelCowHits = 0; levelChallans = 0; placeName = ''; $('mPlace').textContent = '';
    baraat = { mood:50, sum:0, n:0, beat:0, step:0, honkCool:0, fw:2, closeT:0 };
    Jaam.levelStart(L);
    if (L.tag || L.race) return;
    if (INDIA) buildChai(r, L);
    if (L.gully) buildGully(r, L.gully);
    if (L.holi) buildHoli(r, 12); else if (festNowKey === 'holi' && (L.tod || 'day') === 'day' && !L.free) buildHoli(r, 4);
    let n = L.amb || 0;
    if (!n && !L.free && !L.follow && Math.random() < (INDIA ? .35 : .25)) n = 1;
    for (let k = 0; k < n; k++) ambPlan.push(k === 0 ? 22 + Math.random() * 25 : 30 + Math.random() * 30);
    ambT = ambPlan[0] || 0;
    if (L.shift){ for (let k = 0; k < 3; k++) spawnFare(); duty.spawnT = 4; }
    if (L.dabba) pending = { t:3.4, who:'Dabbawala sardar', line:'Paanch dabbe, ek baje tak. Ek bhi late nahi!', sub:'Five tiffins by 1 PM. Not one late!' };
    if (L.baraat) pending = { t:3.4, who:'Chacha ji (back seat)', line:'Chalo beta, baraat ke peeche peeche. Horn bajate rehna!', sub:'Follow the baraat, son. Keep honking!' };
  },
  frame(dt){
    sayTick(dt); fxTick(dt); rocketTick(dt);
    festPaintT -= dt; if (festPaintT <= 0){ festPaintT = .12; paintFestLights(worldT); }
    const inGame = state === 'play' || state === 'countdown' || state === 'police' || state === 'result';
    if (inGame || state === 'paused') rjTick(state === 'paused' ? 0 : dt);
    ambTick(state === 'paused' ? 0 : dt);
    if (state === 'paused' || state === 'menu' || state === 'shop') return;
    const L = LEVELS[curLevel];
    gullyTick(state === 'play' ? dt : 0);
    baraatTick(dt); Jaam.frame(dt);
    if (state !== 'play') return;
    if (pending){ pending.t -= dt; if (pending.t <= 0){ say(pending.who, pending.line, pending.sub, 3800); pending = null; } }
    paxTick(dt); chaiTick(dt); holiTick(dt); fireworksTick(dt, festNowKey && FESTS[festNowKey]);
    if (L.shift) dutyTick(dt);
    const g = goals[gi];
    if (g && g.kind === 'hunt') huntTick(dt, g);
    else if (hunt.found && g && L.goals.includes('hunt')){ hunt.soggy -= dt; if (hunt.soggy <= 0) return finish(false, 'The puris went soggy. Next time, drive faster!'); }
    if (INDIA){
      for (const cw of cows) if (!cowPassed.has(cw) && Math.abs(player.v) > 4 && Math.hypot(cw.x - player.x, cw.z - player.z) < 3.6){ cowPassed.add(cw); if (stat('cowPass') >= 25) ach('cows25'); }
      const n = nearestNode(player.x, player.z), nm = junctionName(n), at = Math.abs(player.x - n[0] * P) < HALF + 1 && Math.abs(player.z - n[1] * P) < HALF + 1, txt = (at ? 'At ' : 'Near ') + nm;
      if (txt !== placeName){ placeName = txt; $('mPlace').textContent = txt; }
    }
  },
  onHorn,
  onHit(what){ if (what === 'cow') levelCowHits++; paxSay(what === 'cow' ? 'cow' : 'crash', true); },
  onRed(){ paxSay('red', true); },
  onChallan(){ levelChallans++; if (stat('challans') >= 1) ach('first_challan'); },
  onPothole(sp){ if (sp > 7) paxSay('pothole'); },
  onBreaker(kmh){ if (kmh > 22) paxSay('breaker'); },
  onGoal(g){
    const L = LEVELS[curLevel];
    if (g.kind === 'hunt') return 'Mil gaya! You found the thela';
    if (L.dabba && g.kind === 'cp'){ const [nm] = DABBA[(gi - 1) % DABBA.length], [l, s] = pick(DABBA_LINES); setTimeout(() => say(nm, l, s, 2600), 300); return 'Dabba delivered to ' + nm + '!'; }
    if (paxKind() === 'pax' || paxKind() === 'sleepy') paxSay('arrive', true);
    return null;
  },
  onFinish(ok, L){
    setSiren(0); for (const a of ambs.slice()) removeAmb(a); ambPlan = []; hideSay();
    if (ok && !L.hidden){ if (levelChallans === 0){ if (stat('cleanStreak') >= 10) ach('clean10'); } else save.stat.cleanStreak = 0; persist(); }
    if (ok && L.vehicle === 'bus' && hits === 0 && busTotal > 0) ach('makkhan');
    if (ok && L.fest === 'diwali' && levelCowHits === 0) ach('deepavali');
    if (ok && L.baraat && baraat.mood >= 90) ach('naagin');
    if (L.shift){ if (duty.earn >= 400) ach('autoraja'); save.best.duty = Math.max(save.best.duty || 0, duty.earn); persist(); }
  },
  result(ok, L, stars, coins){
    if (!ok) return null;
    const tip = pax.tipSum ? ' Tips: ' + money(pax.tipSum) + '.' : '';
    if (L.shift){ const e = duty.earn, avg = duty.ratings.length ? (duty.ratings.reduce((a, b) => a + b, 0) / duty.ratings.length).toFixed(1) : '-';
      return { coins:e, stars:e >= 400 ? 3 : e >= 250 ? 2 : 1, reason:`Shift over: ${duty.rides} ride${duty.rides === 1 ? '' : 's'}, ${money(e)} earned, average rating ${avg}★. Best shift: ${money(Math.max(save.best.duty || 0, e))}.` }; }
    if (L.baraat){ const avg = Math.round(baraat.sum / Math.max(1, baraat.n)); return { stars:1 + (avg >= 45 ? 1 : 0) + (avg >= 70 ? 1 : 0), reason:`The baraat reached the venue! The dancers averaged ${avg}% mood.` + tip }; }
    if (L.tag) return { reason:'Round over.' };
    if (L.goals.includes('hunt')) return { reason:'The puris arrived crisp. Gupta ji says shukriya!' + tip };
    if (L.dabba) return { reason:'All five dabbas delivered by ' + lunchClock() + '.' + tip };
    if (L.jaam) return Jaam.result(L, tip);
    return tip ? { reason:null, tip } : null;
  },
  objText(g, L){
    if (L.tag) return MP.tagText();
    if (L.shift){
      if (duty.ride){ const R = duty.ride, d = g ? Math.round(Math.hypot(g.x - player.x, g.z - player.z)) : 0; return `Drop ${R.name} at ${R.dest.chowk} · ${d} m · ` + (R.mode === 'meter' ? 'Meter ' + money(duty.meter) : 'Fixed ' + money(R.fixed)); }
      return `Stop by a waving passenger (green on the map) · ${money(duty.earn)} earned · ${duty.rides} ride${duty.rides === 1 ? '' : 's'}`;
    }
    const jt = Jaam.objText(g, L); if (jt) return jt;
    if (!g) return null;
    const d = Math.round(Math.hypot(g.x - player.x, g.z - player.z));
    if (L.baraat) return `Follow the baraat · ${d} m · Dancers ${Math.round(baraat.mood)}%` + (lostT > 0 ? ' · LOSING THEM!' : '');
    if (g.kind === 'hunt') return `Find Gupta ji's pani puri thela near ${hunt.chowk} · ${hunt.hint || 'no map, follow the clues'}`;
    if (hunt.found && L.goals.includes('hunt')) return `Take the puris home · ${d} m · soggy in ${fmt(Math.max(0, hunt.soggy))}`;
    if (L.dabba && g.kind === 'cp'){ const [nm, off] = DABBA[gi % DABBA.length]; return `Dabba ${gi + 1} of ${goals.length} for ${nm}, ${off} · ${d} m · ${lunchClock()}`; }
    return null;
  },
  drawMap(c){
    Jaam.drawMap(c);
    c.lineWidth = 2;
    for (const ch of chais){ if (ch.used) continue; c.fillStyle = '#c58b4a'; c.strokeStyle = '#fff3d6'; c.beginPath(); c.arc(ch.x, ch.z, 4, 0, 7); c.fill(); c.stroke(); }
    for (const f of duty.fares){ c.fillStyle = '#3fcf7f'; c.strokeStyle = '#06210f'; c.beginPath(); c.arc(f.x, f.z, 5, 0, 7); c.fill(); c.stroke(); }
    for (const g of gullies){ c.fillStyle = '#ffffff'; c.fillRect(g.x - 3, g.z - 3, 6, 6); }
    for (const a of ambs){ c.fillStyle = Math.floor(worldT * 5) % 2 ? '#ff3030' : '#2a6bff'; c.beginPath(); c.arc(a.x, a.z, 4.5, 0, 7); c.fill(); }
  },
  menu(){
    cleanupWorld(); festNowKey = festPicked(); buildFest(festNowKey);
    document.body.classList.toggle('india', INDIA);
    $('bFest').classList.toggle('hidden', !INDIA); $('bFest').textContent = festLabel();
    if (festNowKey) $('brandSub').textContent = FESTS[festNowKey].greet;
    renderAch();
  },
  huntSpot, makeBaraat, desiArt, desiArtMat, paintCss, ach, stat,
  makeCowHat(){ const c = makeCow(Math.random); c.scale.setScalar(.42); return c; },
  tobs:() => tobs,
};
document.body.classList.toggle('india', INDIA);
$('bFest').onclick = () => { const k = FEST_CYCLE.indexOf(save.fest); save.fest = FEST_CYCLE[(k + 1) % FEST_CYCLE.length]; persist(); Desi.menu(); if (!festPicked()) $('brandSub').textContent = 'Rang Nagar, India: autos, bikes, cows and speed breakers. Traffic drives on the left.'; };
$('bAch').onclick = () => { renderAch(); $('achOv').classList.remove('hidden'); };
$('achClose').onclick = () => $('achOv').classList.add('hidden');
renderAch();
