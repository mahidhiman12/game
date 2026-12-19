'use strict';
// Metro Drive · Route, minimap, camera, light glows and the HUD.
// =====================================================================
// route & minimap
// =====================================================================
// the nearest node that still has a road (the middle of a big mohalla is not one)
function nearestNode(x, z){
  const i0 = clamp(Math.round(x / P), 0, N), j0 = clamp(Math.round(z / P), 0, N); if (liveNode(i0, j0)) return [i0, j0];
  let best = [i0, j0], bd = Infinity;
  for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++){ if (!liveNode(i, j)) continue; const d = Math.hypot(i * P - x, j * P - z); if (d < bd){ bd = d; best = [i, j]; } }
  return best;
}
// shortest route on the street grid; it goes round jaams you know about unless there's no other way
// shortest route between two junctions. The state is the junction plus the way you arrived (along x or along z),
// because under the flyover you can only carry straight on: up on it you can't turn, and down below you can't get up.
function bfs(s, t, any){
  const K = N + 1, key = (i, j, a) => (i * K + j) * 2 + a, prev = new Int32Array(K * K * 2).fill(-1), seen = new Uint8Array(K * K * 2), q = [];
  for (const a of [0, 1]){ seen[key(s[0], s[1], a)] = 1; q.push([s[0], s[1], a]); }
  let end = -1;
  while (q.length){
    const [i, j, a] = q.shift(); if (i === t[0] && j === t[1]){ end = key(i, j, a); break; }
    for (const [dx, dz] of DIRS){
      const ni = i + dx, nj = j + dz, na = dx !== 0 ? 0 : 1;
      if (underFly([i, j]) && na !== a) continue;
      if (!edgeOk([i, j], [ni, nj]) || seen[key(ni, nj, na)] || (!any && Jaam.blocked([i, j], [ni, nj]))) continue;
      seen[key(ni, nj, na)] = 1; prev[key(ni, nj, na)] = key(i, j, a); q.push([ni, nj, na]);
    }
  }
  if (end < 0) return any ? [[t[0] * P, t[1] * P]] : bfs(s, t, true);
  const path = []; let k = end;
  while (k !== -1){ const n = k >> 1; path.push([Math.floor(n / K) * P, (n % K) * P]); k = prev[k]; }
  return path.reverse();
}
function nodeToward(x, z, tx, tz){
  const fx = Math.sin(player.h), fz = Math.cos(player.h), fi = Math.floor(x / P), fj = Math.floor(z / P);
  let best = nearestNode(x, z), bs = Infinity;
  for (const [i, j] of [[fi, fj],[fi + 1, fj],[fi, fj + 1],[fi + 1, fj + 1]]){
    if (!liveNode(i, j)) continue;
    const nx = i * P, nz = j * P;
    if (!(Math.abs(nx - x) < HALF + 1 || Math.abs(nz - z) < HALF + 1)) continue;
    const behind = ((nx - x) * fx + (nz - z) * fz) < -8 ? 60 : 0;
    const sc = Math.abs(nx - x) + Math.abs(nz - z) + Math.abs(tx - nx) + Math.abs(tz - nz) + behind;
    if (sc < bs){ bs = sc; best = [i, j]; }
  }
  return best;
}
function updateRoute(){
  const g = goals[gi]; if (!g || g.hidden){ routePath = []; return; }
  const tx = g.rx ?? g.x, tz = g.rz ?? g.z;
  routePath = bfs(nodeToward(player.x, player.z, tx, tz), nearestNode(tx, tz));
  routePath.push([g.x, g.z]);
}
const mctx = $('map').getContext('2d');
function drawMap(t){
  if (state === 'menu' || state === 'shop') return;
  const c = mctx, S = 272, sc = 1.15;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S);
  c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#243140'; c.fillRect(0, 0, S, S);
  c.translate(S / 2, S / 2); c.rotate(player.h - Math.PI); c.scale(sc, sc); c.translate(-player.x, -player.z);
  c.fillStyle = '#5c8a4c'; for (const b of blocks) if (b.type === 'park') c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
  c.fillStyle = '#3b4f66'; for (const b of blocks) if (b.type === 'lot') c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
  c.strokeStyle = '#8796a8'; c.lineWidth = W; c.lineCap = 'square'; c.beginPath();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
    if (edgeOk([i, j], [i + 1, j])){ c.moveTo(i * P, j * P); c.lineTo((i + 1) * P, j * P); }
    if (edgeOk([i, j], [i, j + 1])){ c.moveTo(i * P, j * P); c.lineTo(i * P, (j + 1) * P); }
  }
  c.stroke();
  if (FLY){ c.strokeStyle = '#b9c4d0'; c.lineWidth = FLY.half * 2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(FLY.xa, FLY.z); c.lineTo(FLY.xb, FLY.z); c.stroke(); c.strokeStyle = '#4b5a6b'; c.lineWidth = 1.5; for (const s of [-1, 1]){ c.beginPath(); c.moveTo(FLY.xa, FLY.z + s * FLY.half); c.lineTo(FLY.xb, FLY.z + s * FLY.half); c.stroke(); } }
  if (BAZAAR_SEG.size){ c.strokeStyle = '#c9864a'; c.lineWidth = W; c.lineCap = 'butt'; c.beginPath(); c.moveTo(BAZAAR.i0 * P + HALF, BAZAAR.j * P); c.lineTo(BAZAAR.i1 * P - HALF, BAZAAR.j * P); c.stroke(); }
  c.fillStyle = '#5c8a4c'; for (const [i, j] of ROUNDABOUTS){ c.beginPath(); c.arc(i * P, j * P, RB_ISLAND + 1, 0, 7); c.fill(); }
  c.fillStyle = '#6e7c8c'; for (const b of blocks) if (b.galis) for (const q of b.galis.concat(b.flares)) c.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
  if (routePath.length){ c.strokeStyle = '#f6b42c'; c.lineWidth = 4.5; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(player.x, player.z); for (const [x, z] of routePath) c.lineTo(x, z); c.stroke(); }
  c.fillStyle = '#e7ecf2'; for (const o of traffic){ c.beginPath(); c.arc(o.x, o.z, 2.2, 0, 7); c.fill(); }
  c.fillStyle = '#d9b27a'; for (const o of cows){ c.beginPath(); c.arc(o.x, o.z, 2, 0, 7); c.fill(); }
  MP.drawMap(c); Desi.drawMap(c); Roam.drawMap(c); Foot.drawMap(c); Metro.drawMap(c); Cheats.drawMap(c);
  const g = goals[gi];
  if (g && !g.hidden){ c.fillStyle = '#f6b42c'; c.beginPath(); c.arc(g.x, g.z, 6 + Math.sin(t / 180) * 2, 0, 7); c.fill(); c.strokeStyle = '#1d1300'; c.lineWidth = 2; c.stroke(); }
  c.restore();
  c.save(); c.translate(S / 2, S / 2); c.fillStyle = '#e4572e'; c.strokeStyle = '#fff'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
}

// =====================================================================
// camera, glows, HUD
// =====================================================================
let shopOffset = false;
// in a gali (or its funnel) of a mohalla block: the lanes between the houses, off the main road grid
function inGali(x, z){
  const b = blockAt(Math.floor(x / P), Math.floor(z / P)); if (!b || !b.galis) return false;
  const inside = q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1;
  return b.galis.some(inside) || b.flares.some(inside);
}
function updateCamera(dt){
  Cockpit.show(cam.mode === 2 && !Foot.on && (state === 'play' || state === 'countdown' || state === 'result' || state === 'paused' || state === 'police'));
  if (state === 'metro'){ Metro.camera(dt); sky.position.copy(camera.position); return; }
  if (state !== 'shop' && shopOffset){ camera.clearViewOffset(); shopOffset = false; }
  if (state === 'menu'){
    cam.orbit += dt * .05;
    camera.position.set(SIZE / 2 + Math.cos(cam.orbit) * 250, 120, SIZE / 2 + Math.sin(cam.orbit) * 250);
    camera.lookAt(SIZE / 2, 0, SIZE / 2);
    sun.position.set(SIZE / 2, 0, SIZE / 2).add(sunOffset); sun.target.position.set(SIZE / 2, 0, SIZE / 2);
  } else if (state === 'shop'){
    cam.orbit += dt * .22;
    const r = innerWidth < innerHeight ? 9.5 : 7.4;
    camera.position.set(player.x + Math.cos(cam.orbit) * r, 1.9, player.z + Math.sin(cam.orbit) * r);
    camera.lookAt(player.x, innerWidth < innerHeight ? -.4 : innerHeight < 600 ? -1.3 : .2, player.z);
    // the shop panel covers part of the screen: slide the picture so the car sits in the middle of what's left
    const pan = $('shop').querySelector('.shop-panel').getBoundingClientRect(), docked = pan.left > innerWidth * .4;
    const ox = docked ? (innerWidth - pan.left) / 2 : 0, oy = docked ? 0 : clamp((innerHeight - pan.top) / 2 - innerHeight * .12, 0, innerHeight * .3);
    if (ox || oy){ camera.setViewOffset(innerWidth, innerHeight, ox, oy, innerWidth, innerHeight); shopOffset = true; }
    else if (shopOffset){ camera.clearViewOffset(); shopOffset = false; }
    speedFov(0);
    sun.position.set(player.x, 0, player.z).add(sunOffset); sun.target.position.set(player.x, 0, player.z);
  } else {
    const p = player, fx = Math.sin(Foot.on ? Foot.yaw : p.h), fz = Math.cos(Foot.on ? Foot.yaw : p.h);
    const hz = player.half || 2.2, k2 = hz - 2.2;
    // inside a narrow gali: a short, low chase view that stays under the balconies, AC units and rooftop rooms.
    // (An overhead view used to go up among the roofs, where the houses and balconies hid the car completely.)
    const gali = cam.mode !== 2 && inGali(p.x, p.z);
    const cfg = gali ? (Foot.on ? [2.8, 2.1, 4, 1.2] : [4 + k2 * 1.2, 2.5 + k2 * .5, 7, 1.1]) : Foot.on ? (cam.mode === 1 ? [7, 11, 2, 0] : [4.2, 2.5, 4, 1.1]) : [[8.5 + k2 * 1.7, 3.4 + k2 * .7, 5, 1.2], [14 + k2 * 2, 17 + k2, 4, 0], [-(hz - 1.1), player.kind === 'bus' ? 2.7 : player.kind === 'bike' ? 1.75 : 1.5, 20, 1.3]][cam.mode];
    const tx = p.x - fx * cfg[0], tz = p.z - fz * cfg[0], k = cam.mode === 2 ? 1 : 1 - Math.pow(.004, dt);
    cam.x = lerp(cam.x, tx, k); cam.z = lerp(cam.z, tz, k); cam.y = lerp(cam.y, cfg[1] + (p.fy || 0), cam.mode === 2 ? 1 : k);
    // in a narrow gali the chase camera would end up inside a house: pull it in toward the car and lift it a little
    if ((cam.mode === 0 || Foot.on || gali) && MOUTHS.length && solidAt(cam.x, cam.z)){
      const dx = cam.x - p.x, dz = cam.z - p.z, d = Math.hypot(dx, dz); let t = 1;
      while (t > .15 && solidAt(p.x + dx * t, p.z + dz * t)) t -= .08;
      cam.x = p.x + dx * t; cam.z = p.z + dz * t; cam.y = Math.max(cam.y, cfg[1] + (1 - t) * (gali ? 1 : 3));
    }
    // the flyover: its ramps are solid concrete wedges that end a few metres short of the junctions, and the deck and
    // pier caps hang over the cross streets. A chase camera trailing the car ends up inside them and the screen goes grey,
    // so when it would, pull it in along the line to the car (checking the whole line, so nothing solid sits in between).
    if (FLY && !p.fly && cam.mode !== 2){
      const by = 1.2 + (p.fy || 0), dx = cam.x - p.x, dy = cam.y - by, dz = cam.z - p.z;
      let hit = 1;
      for (let t = .1; t <= 1.0001; t += .05) if (flySolidAt(p.x + dx * t, by + dy * t, p.z + dz * t)){ hit = t; break; }
      if (hit < 1){ const t = Math.max(.12, hit - .08); cam.x = p.x + dx * t; cam.z = p.z + dz * t; cam.y = by + dy * t; }
    }
    speedFov(Foot.on || Cockpit.on ? 0 : Math.abs(p.v));
    const sh = cam.shake; cam.shake = Math.max(0, cam.shake - dt * 1.5);
    if (Cockpit.on) Cockpit.place(sh);
    else { camera.position.set(cam.x + (Math.random() - .5) * sh, cam.y + (Math.random() - .5) * sh, cam.z + (Math.random() - .5) * sh);
      camera.lookAt(p.x + fx * cfg[2], cfg[3] + (p.fy || 0), p.z + fz * cfg[2]); }
    player.mesh.visible = !(Foot.on && Foot.car && Foot.car.gone);   // a car handed over to Pappu Bhai is gone
    // centre the shadow map a little ahead of the car (where you look), snapped to whole shadow texels so edges don't crawl
    { const sx = p.x + fx * 18, sz = p.z + fz * 18, q = SHADOW_SPAN * 2 / sun.shadow.mapSize.x, X = Math.round(sx / q) * q, Z = Math.round(sz / q) * q;
      sun.position.set(X, 0, Z).add(sunOffset); sun.target.position.set(X, 0, Z); }
  }
  sky.position.copy(camera.position);
}
function updateCarGlows(){
  const pos = carGlow.geometry.attributes.position.array, ca = carGlow.geometry.attributes.color.array;
  let k = 0;
  const put = (o, lx, ly, lz, r, g, b) => { const ch = Math.cos(o.h), sh = Math.sin(o.h); pos[k * 3] = o.x + lx * ch + lz * sh; pos[k * 3 + 1] = ly + (o.fy || 0); pos[k * 3 + 2] = o.z - lx * sh + lz * ch; ca[k * 3] = r; ca[k * 3 + 1] = g; ca[k * 3 + 2] = b; k++; };
  const list = (state === 'menu' || !player.mesh.visible) ? traffic : traffic.concat([player]);
  const hf = headOn ? (curTod === 'day' ? .55 : 1) : 0;
  for (const o of list){
    const u = o.mesh.userData, br = o.braking ? (curTod === 'day' ? .7 : 1) : headOn ? .4 : 0;
    put(o, u.lf.x, u.lf.y, u.lf.z + .06, hf, hf * .94, hf * .82); put(o, -u.lf.x, u.lf.y, u.lf.z + .06, hf, hf * .94, hf * .82);
    put(o, u.lr.x, u.lr.y, u.lr.z - .06, br, br * .06, br * .04); put(o, -u.lr.x, u.lr.y, u.lr.z - .06, br, br * .06, br * .04);
  }
  for (; k < MAXG; k++) pos[k * 3 + 1] = -60;
  carGlow.geometry.attributes.position.needsUpdate = true; carGlow.geometry.attributes.color.needsUpdate = true;
  M.tailP.emissiveIntensity = player.braking ? 3 : headOn ? 1.2 : .3;
  const pt = player.mesh && player.mesh.userData.tails; if (pt) for (const m of pt) m.emissiveIntensity = player.braking ? 4 : headOn ? 1.6 : .3;
}
function updateHud(){
  if (state === 'menu' || state === 'shop') return;
  const L = LEVELS[curLevel], g = goals[gi];
  const tShow = L.legTime ? Math.min(timeLeft, legLeft) : timeLeft; $('timer').textContent = fmt(Math.max(0, tShow)); $('timer').classList.toggle('low', !L.follow && tShow < (L.legTime ? 10 : 15)); $('timer').classList.toggle('hidden', !!(L.free || L.roam));
  $('spd').textContent = Math.round(Math.abs(player.v) * 3.6);
  $('limit').classList.toggle('hidden', !L.speedLimit); if (L.speedLimit){ $('limitV').textContent = L.speedLimit; $('spd').style.color = Math.abs(player.v) * 3.6 > L.speedLimit + 2 ? 'var(--stop)' : ''; } else $('spd').style.color = '';
  $('gear').textContent = player.gear === 'D' && !drive.ev ? 'D' + player.sub : player.gear; $('gear').classList.toggle('rev', player.gear === 'R');
  if (player.gear !== lastGearShown){ lastGearShown = player.gear; document.querySelectorAll('#gearbox button').forEach(b => b.classList.toggle('on', b.dataset.g === player.gear)); }
  if (fuel !== null) $('fuelBar').style.width = (fuel / L.fuel * 100) + '%';
  $('dmgBar').style.width = damage + '%';
  if (g){
    const d = Math.round(Math.hypot(g.x - player.x, g.z - player.z));
    if (g.kind === 'follow') $('mObj').textContent = (INDIA ? 'Stay near the marked auto' : 'Stay near the taxi') + ` · ${d} m` + (lostT > 0 ? ' · LOSING IT!' : '');
    else if (g.kind === 'stop'){ const n = goals.slice(0, gi + 1).filter(q => q.kind === 'stop' && !q.final).length, tot = goals.filter(q => q.kind === 'stop' && !q.final).length; $('mObj').textContent = (g.final ? 'Bus stand' : `Bus stop ${n} of ${tot}`) + ` · ${d} m · ${busPax} on board`; }
    else if (g.kind === 'cp'){ const n = goals.slice(0, gi + 1).filter(q => q.kind === 'cp').length, tot = goals.filter(q => q.kind === 'cp').length; $('mObj').textContent = `Checkpoint ${n} of ${tot} · ${d} m`; }
    else {
      const nm = g.style === 'parallel' ? 'Curb space' : g.style === 'backin' ? 'Reverse-in bay' : 'Parking bay';
      $('mObj').textContent = d > 18 ? `${nm} · ${d} m` : g.style === 'backin' ? 'Back in with the nose toward the arrow, then P' : g.style === 'parallel' ? 'Slide in along the curb, then P' : 'Stop inside the bay, then P';
    }
  } else $('mObj').textContent = L.free ? 'Free drive · ' + MP.count() + ' in the room' : 'All done!';
  const dtx = Desi.objText(g, L); if (dtx) $('mObj').textContent = dtx;
  Roam.hud();
  if (L.test && state !== 'result') $('mObj').textContent += ' · Score ' + testScore;
}


// =====================================================================
// full map: click the minimap (or press M) for the whole city, north up, with everything labelled. Pauses the game.
// =====================================================================
const BigMap = (() => {
  let ov = null, cv = null, open = false;
  const S = 1000, M0 = -HALF - 14, SPAN = SIZE + 2 * (HALF + 14), k = S / SPAN;
  const X = x => (x - M0) * k, Y = z => (z - M0) * k;
  function build(){
    ov = document.createElement('div'); ov.id = 'bigMap'; ov.className = 'hidden';
    const legend = [['#8796a8', 'Road'], ['#dfe6ee', 'Flyover', 'band'], ['#c9864a', BAZAAR ? BAZAAR.name + ' bazaar' : '', 'band'], ['#b06ad8', 'Metro line', 'dash'], ['#ffffff', 'Metro station', 'stn'],
      ['#5c8a4c', 'Gol chakkar / park'], ['#e33b2e', 'Traffic signal', 'dot'], ['#ffd23f', INDIA ? 'Secret chit (cheat code)' : '', 'dot'], ['#f6b42c', 'Goal and route', 'dot'], ['#e4572e', 'You', 'arrow']].filter(l => l[1]);
    ov.innerHTML = `<div class="bm-panel glass"><div class="bm-head"><b>${INDIA ? 'Rang Nagar' : 'Metro City'}</b><span>Full map · M or click to close</span>${INDIA ? '<button class="btn" id="bmCheats">Cheats ` </button>' : ''}<button class="btn" id="bmClose">Close ✕</button></div>
      <div class="bm-body"><canvas id="bigMapC" width="${S}" height="${S}"></canvas><ul class="bm-legend">${legend.map(([c, t, s]) => `<li><i class="${s || ''}" style="--c:${c}"></i>${escHtml(t)}</li>`).join('')}</ul></div></div>`;
    document.body.appendChild(ov); cv = $('bigMapC');
    if ($('bmCheats')) $('bmCheats').onclick = () => { toggle(false); Cheats.open(); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.id === 'bmClose' || e.target === cv) toggle(false); });
  }
  function label(c, text, x, y, color, size, bg){
    c.font = `700 ${size || 17}px "Chakra Petch",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 10, h = (size || 17) + 8;
    if (bg !== false){ c.fillStyle = 'rgba(12,18,26,.78)'; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h / 2, w, h, 6) : c.rect(x - w / 2, y - h / 2, w, h); c.fill(); }
    c.fillStyle = color || '#fff'; c.fillText(text, x, y + 1);
  }
  function draw(){
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#17212c'; c.fillRect(0, 0, S, S);
    c.setTransform(k, 0, 0, k, -M0 * k, -M0 * k);
    c.fillStyle = '#2c3846'; for (const b of blocks) if (b.type === 'build') for (const q of (b.rects || [b])) c.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
    c.fillStyle = '#4f7a42'; for (const b of blocks) if (b.type === 'park') c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
    c.fillStyle = '#33465c'; for (const b of blocks) if (b.type === 'lot') c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
    c.strokeStyle = '#8796a8'; c.lineWidth = W; c.lineCap = 'square'; c.beginPath();
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      if (edgeOk([i, j], [i + 1, j])){ c.moveTo(i * P, j * P); c.lineTo((i + 1) * P, j * P); }
      if (edgeOk([i, j], [i, j + 1])){ c.moveTo(i * P, j * P); c.lineTo(i * P, (j + 1) * P); }
    }
    c.stroke();
    c.fillStyle = '#6e7c8c'; for (const b of blocks) if (b.galis) for (const q of b.galis.concat(b.flares)) c.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
    if (BAZAAR_SEG.size){ c.strokeStyle = '#c9864a'; c.lineWidth = W; c.lineCap = 'butt'; c.beginPath(); c.moveTo(BAZAAR.i0 * P + HALF, BAZAAR.j * P); c.lineTo(BAZAAR.i1 * P - HALF, BAZAAR.j * P); c.stroke(); }
    if (FLY){ c.strokeStyle = '#dfe6ee'; c.lineWidth = FLY.half * 2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(FLY.xa, FLY.z); c.lineTo(FLY.xb, FLY.z); c.stroke();
      c.strokeStyle = '#34414f'; c.lineWidth = 2; for (const s of [-1, 1]){ c.beginPath(); c.moveTo(FLY.xa, FLY.z + s * FLY.half); c.lineTo(FLY.xb, FLY.z + s * FLY.half); c.stroke(); } }
    c.fillStyle = '#5c8a4c'; for (const [i, j] of ROUNDABOUTS){ c.beginPath(); c.arc(i * P, j * P, RB_ISLAND + 1.5, 0, 7); c.fill(); }
    for (const key of LIGHTS){ const [i, j] = key.split(',').map(Number); c.fillStyle = '#e33b2e'; c.beginPath(); c.arc(i * P, j * P, 3.2, 0, 7); c.fill(); }
    if (METRO_STATIONS.length){
      const mx = METRO_STATIONS[0].x; c.strokeStyle = '#b06ad8'; c.lineWidth = 4; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(mx, -HALF); c.lineTo(mx, SIZE + HALF); c.stroke(); c.setLineDash([]);
      for (const s of METRO_STATIONS){ c.fillStyle = '#b06ad8'; c.fillRect(s.x - 6, s.z - s.half, 12, s.half * 2); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.ent.x, s.ent.z, 4.5, 0, 7); c.fill(); }
    }
    const g = goals[gi];
    if (routePath.length && g && !g.hidden){ c.strokeStyle = '#f6b42c'; c.lineWidth = 4; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(player.x, player.z); for (const [x, z] of routePath) c.lineTo(x, z); c.stroke(); }
    if (g && !g.hidden){ c.fillStyle = '#f6b42c'; c.strokeStyle = '#1d1300'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.z, 8, 0, 7); c.fill(); c.stroke(); }
    for (const ch of Cheats.chits){ if (Cheats.isFound(ch.k)) continue; c.save(); c.translate(ch.x, ch.z); c.rotate(Math.PI / 4); c.fillStyle = '#ffd23f'; c.strokeStyle = '#3a2a00'; c.lineWidth = 1.5; c.fillRect(-5, -5, 10, 10); c.strokeRect(-5, -5, 10, 10); c.restore(); }
    if (Foot.on && Foot.car){ c.save(); c.translate(Foot.car.x, Foot.car.z); c.rotate(-Foot.car.h); c.fillStyle = '#fff'; c.fillRect(-3.5, -6, 7, 12); c.restore(); }
    // labels, in screen pixels
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (FLY) label(c, 'FLYOVER', X((FLY.xa + FLY.xb) / 2), Y(FLY.z) - 26, '#e8eef4');
    if (BAZAAR_SEG.size) label(c, BAZAAR.name.toUpperCase() + ' · BAZAAR', X((BAZAAR.i0 + BAZAAR.i1) / 2 * P), Y(BAZAAR.j * P) + 24, '#f0b27a');
    for (const s of METRO_STATIONS){ label(c, 'Ⓜ ' + s.name, X(s.x) + 74, Y(s.z), '#e2b8f5', 15); label(c, 'Tickets', X(s.ent.x) + 34, Y(s.ent.z), '#ffd23f', 12); }
    for (const ch of Cheats.chits) if (!Cheats.isFound(ch.k)) label(c, '?', X(ch.x), Y(ch.z) - 16, '#ffd23f', 12);
    if (ROUNDABOUTS.length) label(c, 'Ghanta Ghar Chowk', X(ROUNDABOUTS[0][0] * P), Y(ROUNDABOUTS[0][1] * P) + 22, '#bfe3a8', 14);
    if (Roam.active()) for (const p of Roam._debug().places){ c.fillStyle = p.map; c.fillRect(X(p.x) - 9, Y(p.z) - 9, 18, 18); label(c, p.label, X(p.x), Y(p.z), '#fff', 13, false); label(c, p.name, X(p.x), Y(p.z) - 20, '#fff', 13); }
    if (Foot.on && Foot.car) label(c, 'Your car', X(Foot.car.x), Y(Foot.car.z) - 18, '#fff', 13);
    // you
    c.save(); c.translate(X(player.x), Y(player.z)); c.rotate(Math.PI - player.h);
    c.fillStyle = '#e4572e'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function toggle(v){
    if (!ov) build();
    v = v === undefined ? !open : v;
    if (v === open) return;
    if (v){ if (state !== 'play' && state !== 'countdown') return; pause(); $('pauseOv').classList.add('hidden'); open = true; draw(); ov.classList.remove('hidden'); }
    else { open = false; ov.classList.add('hidden'); if (state === 'paused') resume(); }
  }
  $('map').addEventListener('click', () => toggle(true)); $('map').style.cursor = 'pointer'; $('map').title = 'Full map (M)';
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.code === 'KeyM') toggle();
    else if (open && (e.code === 'Escape' || e.code === 'KeyP')){ open = false; ov.classList.add('hidden'); }   // input.js resumes the game
  });
  return { toggle, get open(){ return open; } };
})();
