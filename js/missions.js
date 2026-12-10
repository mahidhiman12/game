'use strict';
// Metro Drive · Traffic police, chase, driving test, challans and the mission tick.
// =====================================================================
// mission tick
// =====================================================================
// ---------------- traffic police, chase target, driving test ----------------
let lineMem = null, police = null, policeCool = 8, policeCount = 0, policeTry = '', lastCheckHits = 0, policeObs = [], jcops = [], fixedObs = [];
let testScore = 100, overT = 0, legLeft = 0, lostT = 0, followTarget = null;
const COP_NAMES = INDIA ? ['Havaldar Ram Singh', 'Constable Meena Yadav', 'SI Rakesh Chauhan', 'Constable Pooja Rawat'] : ['Officer Dana Reyes', 'Officer Sam Okafor', 'Sergeant Lee Park', 'Officer Jo Martin'];
const cargoRuined = L => 'The ' + L.fragile + (L.fragile === 'pizza' ? ' is' : ' are') + ' ruined! Drive smoother next time.';
function testDeduct(n, why){ if (state !== 'play' && state !== 'police') return; testScore = Math.max(0, testScore - n); toast('Examiner: ' + why + ' −' + n, 'bad', 1500); if (testScore < 70) finish(false, 'You failed the driving test with ' + testScore + ' points. You need 70 to pass.'); }
let barricadeM = null;
function barricadeMat(){
  if (barricadeM) return barricadeM;
  const t = canvasTex(256, 64, (c, w, h) => {
    for (let x = -64; x < w + 64; x += 32){ c.fillStyle = Math.abs(x / 32) % 2 ? '#1a1a1a' : '#f2c018'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 32, 0); c.lineTo(x + 8, h); c.lineTo(x - 24, h); c.fill(); }
    c.fillStyle = '#f5f5f5'; c.fillRect(70, 12, 116, 40); c.fillStyle = '#b3261e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = INDIA ? '700 26px "Nirmala UI","Noto Sans Devanagari",sans-serif' : '800 24px sans-serif'; c.fillText(INDIA ? 'पुलिस' : 'POLICE', 128, 33);
  }, true);
  return barricadeM = std(0xffffff, .6, 0, { map:t });
}
function makeCop(){
  if (typeof Human !== 'undefined') return Human.make(Math.random, { cop:true });
  const g = new THREE.Group(), uni = vm(INDIA ? 0xb99b62 : 0x1c2a44, .85), skin = vm(0x8d5a3b, .7);
  const bx = (mat, sx, sy, sz, x, y, z, parent) => { const m = new THREE.Mesh(G.box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = HIGH; (parent || g).add(m); return m; };
  const ball = (mat, sx, sy, sz, x, y, z, parent) => { const m = new THREE.Mesh(SPH, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); (parent || g).add(m); return m; };
  bx(vm(INDIA ? 0x8d7548 : 0x141c2c, .85), .36, .86, .24, 0, .43, 0);
  bx(uni, .46, .66, .3, 0, 1.18, 0); bx(vm(0x4a2f1a, .6), .48, .08, .32, 0, .88, 0);
  if (INDIA) bx(vm(0xe8e8e8, .8), .5, .06, .34, 0, 1.32, 0); else bx(vm(0xc6f01c, .7), .5, .42, .34, 0, 1.24, 0);
  ball(skin, .14, .14, .14, 0, 1.64, 0);
  if (INDIA){ ball(vm(0xf2f2f2, .6), .19, .07, .19, 0, 1.76, .02); bx(vm(0x1a1a1a, .5), .3, .03, .12, 0, 1.73, .15); }
  else { bx(vm(0x141c2c, .5), .32, .1, .32, 0, 1.78, 0); bx(vm(0x141c2c, .5), .32, .03, .16, 0, 1.73, .18); }
  bx(uni, .11, .6, .11, .29, 1.15, 0);
  const arm = new THREE.Group(); arm.position.set(-.29, 1.45, 0); g.add(arm);
  bx(uni, .11, .6, .11, 0, -.3, 0, arm); ball(vm(0xf5f5f5, .6), .07, .07, .07, 0, -.62, 0, arm);
  g.userData.arm = arm; return g;
}
function clearPolice(){ if (police) scene.remove(police.group); police = null; policeObs = []; }
function trySpawnPolice(L){
  const p = player; if (Math.abs(p.v) < 3 || Cheats.on.vip) return;
  const sh = Math.sin(p.h), ch = Math.cos(p.h); let a, b;
  if (Math.abs(sh) > .85){ const dir = Math.sign(sh), j = Math.round(p.z / P); if (Math.abs(p.z - j * P) > HALF) return; const i = dir > 0 ? Math.ceil(p.x / P + .01) : Math.floor(p.x / P - .01); a = [i - dir, j]; b = [i, j]; }
  else if (Math.abs(ch) > .85){ const dir = Math.sign(ch), i = Math.round(p.x / P); if (Math.abs(p.x - i * P) > HALF) return; const j = dir > 0 ? Math.ceil(p.z / P + .01) : Math.floor(p.z / P - .01); a = [i, j - dir]; b = [i, j]; }
  else return;
  if (!edgeOk(a, b) || FLY_SEGS.has(segKey(a, b))) return;
  const key = a + '>' + b; if (key === policeTry) return;
  const lg = laneGeom(a, b), ps = (p.x - lg.sx) * lg.dx + (p.z - lg.sz) * lg.dz, so = lg.len - 6;
  if (ps > so - 30 || ps < -2) return;
  policeTry = key;
  if (Math.random() > (L.police ?? (INDIA ? .22 : .12))) return;
  const cx = lg.sx + lg.dx * so, cz = lg.sz + lg.dz * so;
  if (goals.some(g => g.kind !== 'follow' && Math.hypot(g.x - cx, g.z - cz) < 25)) return;
  spawnPolice(a, b, lg, so); Roam.interrupted();
}
function spawnPolice(a, b, lg, so){
  const grp = new THREE.Group(); scene.add(grp);
  const at = (sv, lat) => [lg.sx + lg.dx * sv + lg.rx * SIDE * lat, lg.sz + lg.dz * sv + lg.rz * SIDE * lat], h = Math.atan2(lg.dx, lg.dz);
  const cop = makeCop(), [ox, oz] = at(so, 2.3); cop.position.set(ox, 0, oz); cop.rotation.y = h + Math.PI; grp.add(cop);
  for (const ds of [-1.2, 1.2]){
    const [x, z] = at(so + ds, 3.5), m = new THREE.Mesh(G.box, barricadeMat()); m.scale.set(.15, .85, 2); m.position.set(x, .6, z); m.rotation.y = h; m.castShadow = HIGH; grp.add(m);
  }
  const coneG = new THREE.ConeGeometry(.2, .6, 12); coneG.translate(0, .3, 0); const coneM = vm(0xf26a1b, .6);
  for (let k = 0; k < 4; k++){ const [x, z] = at(so - 3 - k * 3.2, 1.95), m = new THREE.Mesh(coneG, coneM); m.position.set(x, 0, z); m.castShadow = HIGH; grp.add(m); }
  const zone = new THREE.Mesh(G.mark, new THREE.MeshBasicMaterial({ color:0xf6b42c, transparent:true, opacity:.3, depthWrite:false, toneMapped:false }));
  const [zx, zz] = at(so - 8.5, 0); zone.scale.set(3.4, 1, 12); zone.position.set(zx, .06, zz); zone.rotation.y = h; grp.add(zone);
  const jeep = makeCar({ body:'suv', color:INDIA ? 0xeeeeee : 0x16243c, kind:'traffic' }), [jx, jz] = at(so - 24, 2.7); jeep.position.set(jx, 0, jz); jeep.rotation.y = h; grp.add(jeep);
  const red = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color:0xff2020, toneMapped:false })), blue = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color:0x2060ff, toneMapped:false }));
  for (const [m, x] of [[red, -.35], [blue, .35]]){ m.scale.set(.5, .14, .25); m.position.set(x, BODY.suv.roofH + .12, -.2); jeep.add(m); }
  police = { a, b, lg, so, h, group:grp, cop, ox, oz, phase:'wait', stopT:0, approachMax:0, rusty:Math.random() < .5, lights:[red, blue], name:COP_NAMES[Math.random() * COP_NAMES.length | 0] };
  policeObs = [{ x:ox, z:oz, h, v:0, offs:[0], cr:.4, half:.4, cop:true }, { x:jx, z:jz, h, v:0, half:2.3 }];
  policeCount++;
}
function updatePolice(dt){
  const L = LEVELS[curLevel];
  if (!police){ if (L.police === 0 || L.follow) return; policeCool -= dt; if (policeCool <= 0 && policeCount < (L.policeMax ?? 2) && Roam.mayInterrupt()) trySpawnPolice(L); return; }
  const pc = police, lg = pc.lg, p = player;
  pc.lights[0].visible = Math.floor(worldT * 4) % 2 === 0; pc.lights[1].visible = !pc.lights[0].visible;
  const arm = pc.cop.userData.arm; arm.rotation.x = approach(arm.rotation.x, pc.phase === 'signal' || pc.phase === 'talk' ? -2.7 : 0, 6 * dt);
  const dx = p.x - lg.sx, dz = p.z - lg.sz, ps = dx * lg.dx + dz * lg.dz, lat = dx * lg.rx + dz * lg.rz;
  const onLane = Math.abs(lat) < 4.5 && Math.cos(p.h - pc.h) > .6, dist = Math.hypot(p.x - pc.ox, p.z - pc.oz);
  if (pc.phase === 'done'){ if (dist > 90) clearPolice(); return; }
  if (!onLane || ps < pc.so - 48){ if (dist > 110) clearPolice(); return; }
  if (pc.phase === 'wait' && ps > pc.so - 40){ pc.phase = 'signal'; Sound.whistle(); toast(INDIA ? 'Police naka! Stop in the yellow box' : 'Police checkpoint! Stop in the yellow box', 'info', 2200); }
  if (pc.phase !== 'signal') return;
  if (ps > pc.so - 25 && ps < pc.so - 3) pc.approachMax = Math.max(pc.approachMax, Math.abs(p.v));
  const inZone = ps > pc.so - 14.5 && ps < pc.so - 2.5;
  if (inZone && Math.abs(p.v) < .4) pc.stopT += dt; else pc.stopT = 0;
  if (inZone){ $('parkMeter').classList.remove('hidden'); $('pmText').textContent = 'STOP FOR POLICE'; $('parkFill').style.width = clamp(pc.stopT / .7, 0, 1) * 100 + '%'; }
  if (pc.stopT >= .7){ $('parkMeter').classList.add('hidden'); if (Roam.onNaka()) return; openPoliceDialog(); return; }
  if (ps > pc.so - .5 && Math.abs(p.v) > 1.5) evadePolice();
}
function evadePolice(){
  const L = LEVELS[curLevel]; police.phase = 'done'; policeCool = L.roam ? 100 : 20; $('parkMeter').classList.add('hidden');
  issueChallan(police.b, "Didn't stop for police", 150, true);
  if (L.test) testDeduct(40, "You didn't stop for the police");
  if (L.strict) finish(false, 'You drove straight through a police checkpoint.');
}
function showCop(line, sub, items, buttons){
  $('copLine').innerHTML = escHtml(line) + (sub ? '<i>' + escHtml(sub) + '</i>' : '');
  $('copList').innerHTML = items.map(([t, f, ok]) => `<li class="${ok ? 'ok' : ''}"><span>${escHtml(t)}</span>${f != null ? '<b>' + escHtml(f) + '</b>' : ''}</li>`).join('');
  const box = $('copBtns'); box.innerHTML = '';
  buttons.forEach(([label, fn, primary]) => { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; b.onclick = fn; box.appendChild(b); });
  const first = box.querySelector('.primary'); if (first) first.focus();
}
function openPoliceDialog(){
  state = 'police'; player.v = 0; police.phase = 'talk'; Sound.skid(0);
  const lim = INDIA ? 40 : 50, v = [], am = police.approachMax * 3.6;
  if (am > lim + 3) v.push([`Overspeeding near the checkpoint (${Math.round(am)} km/h in a ${lim} zone)`, 80]);
  if (hits - lastCheckHits >= 3) v.push(['Reckless driving reported by other drivers', 100]);
  if (damage >= 50) v.push([`Vehicle not roadworthy (${Math.round(damage)}% damage)`, 60]);
  if (drive.rusty && police.rusty) v.push(['Pollution certificate expired', 50]);
  police.viol = v; police.total = v.reduce((t, x) => t + x[1], 0);
  $('copName').textContent = police.name; $('copDept').textContent = INDIA ? 'Rang Nagar Traffic Police' : 'Metro City Traffic Department';
  showCop(INDIA ? 'Rukiye! Kaagaz dikhaiye.' : 'License and registration, please.', INDIA ? 'Stop! Show me your papers.' : '', [], [[INDIA ? 'Hand over papers' : 'Hand over documents', copVerdict, true]]);
  $('police').classList.remove('hidden');
}
function copVerdict(){
  const v = police.viol;
  if (!v.length){
    save.coins += 25; persist(); if (LEVELS[curLevel].test) testScore = Math.min(100, testScore + 5); Sound.chime(); excuses = 0;
    showCop(INDIA ? 'Sab theek hai. Dhyaan se chalaiye!' : 'Everything checks out. Drive safe.', INDIA ? 'All in order. Drive carefully!' : '',
      [['Licence', 'Valid', true], ['Registration', 'Valid', true], [INDIA ? 'Pollution certificate' : 'Insurance', 'Valid', true], ['Good driver bonus', '+' + money(25), true]],
      [[INDIA ? 'Dhanyavaad' : 'Thank you, officer', closeCop, true]]);
    return;
  }
  showCop(INDIA ? 'Yeh dekhiye, challan banta hai.' : "I'm going to have to write you a ticket.", INDIA ? 'Look at this, that means a challan.' : '',
    v.map(([t, f]) => [t, money(f)]).concat([['Total', money(police.total)]]),
    [['Pay ' + money(police.total), () => payCop(police.total), true], [INDIA ? 'Argue (risky)' : 'Argue the ticket (risky)', argueCop],
     [INDIA ? '"Ghar pe emergency hai!"' : '"Family emergency!"', copExcuse], [INDIA ? '"Chacha ji ko phone karta hoon"' : '"Let me call my lawyer"', copCall]]);
}
function payCop(n){ issueChallan(police.b, police.viol.length > 1 ? 'Multiple offences at a police check' : police.viol[0][0], n, true); closeCop(); }
function argueCop(){
  if (Math.random() < .45){
    Sound.chime(); if (stat('waived') >= 3) ach('jugaad');
    showCop(INDIA ? 'Achha theek hai, is baar chhod rahe hain.' : "Alright. I'll let you off with a warning.", INDIA ? 'Fine, I will let you off this time.' : '', [['Challan waived', money(0), true]], [[INDIA ? 'Dhanyavaad' : 'Thank you, officer', closeCop, true]]);
    return;
  }
  const d = police.total * 2; Sound.whistle();
  showCop(INDIA ? 'Bahas karoge? Ab double challan!' : 'Arguing with me? That just doubled your fine.', INDIA ? 'Arguing with me? Now it is double.' : '', [['Double challan', money(d)]], [['Pay ' + money(d), () => payCop(d), true]]);
}
function closeCop(){ $('police').classList.add('hidden'); if (police) police.phase = 'done'; lastCheckHits = hits; policeCool = LEVELS[curLevel].roam ? 100 : 25; if (state === 'police') state = 'play'; }
function addTarget(ln, sv){
  const c = { a:ln.a, b:ln.b, lg:ln.lg, s:sv, mode:'lane', v:0, cruise:9.5, wait:0, ghost:0, stun:3.4, traffic:true, braking:false, lat:0, latT:0, latTimer:99, target:true };
  if (LEVELS[curLevel].baraat){ c.mesh = Desi.makeBaraat(); const u = c.mesh.userData; Object.assign(c, { half:u.half, cr:u.cr, offs:u.offs, kind:'baraat', cruise:2.7, stun:4, baraat:true }); }
  else if (INDIA){ c.mesh = makeVehicle('auto', { color:0x1f7a3a }); const u = c.mesh.userData; Object.assign(c, { half:u.half, cr:u.cr, offs:u.offs, kind:'auto' }); }
  else { c.mesh = makeCar({ body:'sedan', color:0xefb40b, taxi:true, kind:'traffic' }); c.half = 2.2; c.kind = 'car'; }
  placeLane(c); chooseNext(c);
  for (const o of traffic.filter(o => Math.hypot(o.x - c.x, o.z - c.z) < 16)){ scene.remove(o.mesh); traffic.splice(traffic.indexOf(o), 1); }
  scene.add(c.mesh); traffic.push(c); return c;
}
function followTick(dt){
  const tg = followTarget, g = goals[0]; if (!tg || !traffic.includes(tg)) return finish(false, 'The target vanished.');
  g.x = tg.x; g.z = tg.z;
  const d = Math.hypot(tg.x - player.x, tg.z - player.z), bar = !!tg.baraat;
  if (d > (bar ? 45 : 60)){
    const before = lostT; lostT += dt;
    if (Math.floor(before) !== Math.floor(lostT)) toast('Losing it! ' + Math.max(1, Math.ceil(6 - lostT)) + ' s', 'bad', 900);
    if (lostT >= 6) return finish(false, bar ? 'The baraat turned a corner and left you behind. Chacha ji is not happy.' : INDIA ? 'The auto got away with the bag.' : 'The taxi got away.');
  } else lostT = Math.max(0, lostT - dt * 2);
}
function buildJunctionCops(){
  if (!INDIA) return;
  for (const [i, j] of [[2, 2], [4, 4], [3, 2], [2, 4], [4, 1], [6, 6], [7, 3], [3, 7], [6, 2], [5, 7]]){
    if (degree([i, j]) < 3 || isRound([i, j])) continue;
    const x = i * P, z = j * P, grp = new THREE.Group(); grp.position.set(x, 0, z); scene.add(grp);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(.85, .9, .45, 20), IND.bumpMat); pod.position.y = .225; pod.castShadow = pod.receiveShadow = HIGH; grp.add(pod);
    const pole = new THREE.Mesh(G.box, vm(0x8d949a, .45, .6)); pole.scale.set(.06, 2.4, .06); pole.position.set(.5, .45 + 1.2, 0); grp.add(pole);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.3, .5, 12), vm(0xc8282a, .7)); umb.position.set(.5, .45 + 2.55, 0); umb.castShadow = HIGH; grp.add(umb);
    const cop = makeCop(); cop.position.y = .45; grp.add(cop);
    jcops.push({ cop, ph:i * 1.7 + j });
    fixedObs.push({ x, z, h:0, v:0, offs:[0], cr:1.0, half:1 });
  }
}
const CHOWKS = ['Gandhi Chowk','Ghanta Ghar Chowk','Sadar Bazaar Crossing','Station Road Chowk','Kotwali Chowk','Subhash Chowk','Mandir Marg Crossing','Purana Bazaar Chowk','Tilak Chowk','Bus Adda Crossing',
  'Collectorate Chowk','Mill Road Chowk','Shastri Chowk','Patel Nagar Crossing','Hanuman Chowk','Kutchery Chowk','Azad Chowk','Rail Phatak Crossing','Nai Sarak Chowk','Chandni Chowk Crossing',
  'Dhobi Ghat Chowk','Sabzi Mandi Chowk','Lal Kuan Crossing','Bhagat Singh Chowk','Ambedkar Chowk'];
const AVES = ['1st Ave','2nd Ave','3rd Ave','4th Ave','5th Ave','6th Ave','7th Ave'], STS = ['Oak St','Pine St','Maple St','Cedar St','Elm St','Birch St','Ash St'];
const junctionName = n => INDIA ? CHOWKS[(n[0] * 7 + n[1] * 3) % CHOWKS.length] : AVES[n[0]] + ' & ' + STS[n[1]];
function plateNo(){
  if (player.kind === 'bus') return 'RN 55 B 1985';
  let h = 7; for (const ch of save.car) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return INDIA ? `RN 0${h % 9 + 1} ${'ABCDEFGH'[h % 8]} ${1000 + h % 9000}` : `MC ${1000 + h % 9000}-${'KLMNPRST'[h % 8]}`;
}
function issueChallan(node, offence, fixed, noFlash){
  if (Cheats.on.vip){ toast('VIP pass dikhaya. No challan!', 'good', 1400); return; }
  const fine = fixed ?? Math.min(400, 50 * 2 ** (reds - 1)), roam = Roam.active(), paid = roam ? 0 : Math.min(fine, save.coins);
  save.coins -= paid; fines += paid; persist(); Desi.onChallan(); if (roam) Roam.onChallan(fine, offence);
  $('chTitle').textContent = INDIA ? 'E-CHALLAN · ई-चालान' : 'TRAFFIC CITATION';
  $('chDept').textContent = INDIA ? 'Rang Nagar Traffic Police' : 'Metro City Traffic Department';
  $('chNo').textContent = 'No. ' + (INDIA ? 'RN' : 'MC') + String(Date.now()).slice(-8);
  $('chLoc').textContent = junctionName(node); $('chVeh').textContent = plateNo(); $('chOff').textContent = offence || 'Jumping a red signal';
  $('chSpd').textContent = Math.round(Math.abs(player.v) * 3.6) + ' km/h';
  $('chTime').textContent = new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
  $('chFine').textContent = money(fine) + (paid < fine ? ' (paid ' + money(paid) + ')' : '');
  const el = $('challan'), fl = $('flash');
  el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show');
  if (!noFlash){ fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
  clearTimeout(chTimer); chTimer = setTimeout(() => { el.classList.remove('show'); setTimeout(() => { if (!el.classList.contains('show')) el.classList.add('hidden'); }, 400); }, 4500);
  Sound.whistle(); cam.shake = .2; toast(offence ? 'Challan issued' : 'Red light! Challan issued', 'bad', 1800);
}
function updateMission(dt){
  const L = LEVELS[curLevel];
  if (L.roam) timeLeft = 99999;
  timeLeft -= dt;
  if (L.follow || L.tag){ if (timeLeft <= 0){ timeLeft = 0; return finish(true); } }
  else if (L.shift){ if (timeLeft <= 0){ timeLeft = 0; return finish(duty.earn > 0, 'Shift over and not a single ride. Ghar pe kya bologe?'); } }
  else if (timeLeft <= 0){ timeLeft = 0; return finish(false, Jaam.lateMsg(L) || "Time's up. Follow the yellow route on the minimap."); }
  if (L.legTime){ legLeft -= dt; if (legLeft <= 0){ legLeft = 0; return finish(false, 'Too slow. The ' + L.fragile + ' went cold.'); } }
  if (L.test && L.speedLimit){ if (Math.abs(player.v) * 3.6 > L.speedLimit + 2){ overT += dt; if (overT > 1.5){ overT = 0; testDeduct(5, 'Too fast'); if (state !== 'play') return; } } else overT = Math.max(0, overT - dt); }
  if (fuel !== null && fuel <= 0 && Math.abs(player.v) < .3) return finish(false, 'Out of fuel. Ease off the gas and avoid top speed.');
  const ni = Math.round(player.x / P), nj = Math.round(player.z / P), lx = player.x - ni * P, lz = player.z - nj * P;
  const inside = Math.abs(lx) < HALF - 1 && Math.abs(lz) < HALF - 1;
  // Red light rule, judged the way a traffic camera does: at the stop line, not at the junction box.
  //  - You only get a challan if the light was already red (for over a second) when your car crossed the stop line,
  //    and you then carried on into the junction.
  //  - Crossed on green or yellow? Then you are allowed through, however long you take to clear the box.
  //  - Stopped a little over the line, or crept up while waiting? Backing off behind the line clears it, and so
  //    does simply waiting there for the green.
  if (hasLight([ni, nj]) && !inside){
    const alongX = Math.abs(lz) < HALF && Math.abs(lx) >= HALF - 1, alongZ = Math.abs(lx) < HALF && Math.abs(lz) >= HALF - 1;
    if (alongX || alongZ){
      const axis = alongX ? 0 : 1, d = alongX ? Math.abs(lx) : Math.abs(lz), key = ni + ',' + nj + ',' + axis, LINE = HALF + 2.2;
      if (lineMem && lineMem.key === key){
        if (lineMem.d >= LINE && d < LINE) lineMem.red = lightState([ni, nj], axis) === 'r' && lightState([ni, nj], axis, 1.2) === 'r';
        else if (d >= LINE || lightState([ni, nj], axis) === 'g') lineMem.red = false;
        lineMem.d = d;
      } else lineMem = { key, axis, d, red:false };
    }
  }
  if (inside && !wasInside && hasLight([ni, nj]) && lineMem && lineMem.red && lineMem.key.startsWith(ni + ',' + nj + ',') && Math.abs(player.v) > .5){
    lineMem = null;
    reds++; issueChallan([ni, nj]); Desi.onRed();
    if (L.test){ testDeduct(30, 'You jumped a red light'); if (state !== 'play') return; }
    if (L.strict) return finish(false, 'You ran a red light. On this job that ends the shift.');
  }
  if (inside) lineMem = null;
  wasInside = inside;
  if (L.roam){ Roam.update(dt); return; }
  if (L.follow){ followTick(dt); return; }
  if (L.shift || L.tag) return;
  const g = goals[gi]; if (!g) return;
  if (g.kind === 'hunt'){ $('parkMeter').classList.add('hidden'); return; }
  if (g.kind === 'cp'){
    if (Math.hypot(player.x - g.x, player.z - g.z) < 5) completeGoal();
    $('parkMeter').classList.add('hidden');
  } else if (g.kind === 'stop'){ busStop(g, dt); } else {
    const fx = Math.sin(g.h), fz = Math.cos(g.h), dx = player.x - g.x, dz = player.z - g.z;
    const lon = Math.abs(dx * fx + dz * fz), lat = Math.abs(dx * fz - dz * fx);
    let ad = Math.abs(((player.h - g.h) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    if (!g.dirReq) ad = Math.min(ad, Math.PI - ad);
    const inBay = lat < g.tolLat && lon < g.tolLon && ad < g.tolAng, near = lat < g.tolLat + 1.3 && lon < g.tolLon + 2.5;
    bayMat.color.setHex(inBay ? 0x3fcf7f : near ? 0x9ee05a : 0xf6b42c);
    const still = Math.abs(player.v) < .3;
    if (inBay && still && player.gear === 'P') parkHold += dt; else parkHold = Math.max(0, parkHold - dt * 2);
    $('parkMeter').classList.toggle('hidden', !inBay);
    $('pmText').textContent = player.gear === 'P' ? 'PARKED · HOLD' : still ? 'SHIFT TO P' : 'STOP HERE';
    $('parkFill').style.width = clamp(parkHold / .6, 0, 1) * 100 + '%';
    if (parkHold >= .6){ $('parkMeter').classList.add('hidden'); completeGoal(); }
  }
}

