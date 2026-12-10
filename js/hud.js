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
function bfs(s, t, any){
  const K = N + 1, key = (i, j) => i * K + j, prev = new Int16Array(K * K).fill(-1), seen = new Uint8Array(K * K), q = [s];
  seen[key(s[0], s[1])] = 1;
  while (q.length){
    const [i, j] = q.shift(); if (i === t[0] && j === t[1]) break;
    for (const [dx, dz] of DIRS){ const ni = i + dx, nj = j + dz; if (!edgeOk([i, j], [ni, nj]) || seen[key(ni, nj)] || (!any && Jaam.blocked([i, j], [ni, nj]))) continue; seen[key(ni, nj)] = 1; prev[key(ni, nj)] = key(i, j); q.push([ni, nj]); }
  }
  if (!any && !seen[key(t[0], t[1])]) return bfs(s, t, true);
  const path = []; let k = key(t[0], t[1]);
  while (k !== -1){ path.push([Math.floor(k / K) * P, (k % K) * P]); k = prev[k]; }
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
  c.fillStyle = '#6e7c8c'; for (const b of blocks) if (b.galis) for (const q of b.galis) c.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
  if (routePath.length){ c.strokeStyle = '#f6b42c'; c.lineWidth = 4.5; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(player.x, player.z); for (const [x, z] of routePath) c.lineTo(x, z); c.stroke(); }
  c.fillStyle = '#e7ecf2'; for (const o of traffic){ c.beginPath(); c.arc(o.x, o.z, 2.2, 0, 7); c.fill(); }
  c.fillStyle = '#d9b27a'; for (const o of cows){ c.beginPath(); c.arc(o.x, o.z, 2, 0, 7); c.fill(); }
  MP.drawMap(c); Desi.drawMap(c); Roam.drawMap(c); Foot.drawMap(c);
  const g = goals[gi];
  if (g && !g.hidden){ c.fillStyle = '#f6b42c'; c.beginPath(); c.arc(g.x, g.z, 6 + Math.sin(t / 180) * 2, 0, 7); c.fill(); c.strokeStyle = '#1d1300'; c.lineWidth = 2; c.stroke(); }
  c.restore();
  c.save(); c.translate(S / 2, S / 2); c.fillStyle = '#e4572e'; c.strokeStyle = '#fff'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
}

// =====================================================================
// camera, glows, HUD
// =====================================================================
function updateCamera(dt){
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
    sun.position.set(player.x, 0, player.z).add(sunOffset); sun.target.position.set(player.x, 0, player.z);
  } else {
    const p = player, fx = Math.sin(p.h), fz = Math.cos(p.h);
    const hz = player.half || 2.2, k2 = hz - 2.2;
    const cfg = [[8.5 + k2 * 1.7, 3.4 + k2 * .7, 5, 1.2], [14 + k2 * 2, 17 + k2, 4, 0], [-(hz - 1.1), player.kind === 'bus' ? 2.7 : player.kind === 'bike' ? 1.75 : 1.5, 20, 1.3]][cam.mode];
    const tx = p.x - fx * cfg[0], tz = p.z - fz * cfg[0], k = cam.mode === 2 ? 1 : 1 - Math.pow(.004, dt);
    cam.x = lerp(cam.x, tx, k); cam.z = lerp(cam.z, tz, k); cam.y = lerp(cam.y, cfg[1], k);
    // in a narrow gali the chase camera would end up inside a house: pull it in toward the car and lift it a little
    if (cam.mode === 0 && MOUTHS.length && solidAt(cam.x, cam.z)){
      const dx = cam.x - p.x, dz = cam.z - p.z, d = Math.hypot(dx, dz); let t = 1;
      while (t > .15 && solidAt(p.x + dx * t, p.z + dz * t)) t -= .08;
      cam.x = p.x + dx * t; cam.z = p.z + dz * t; cam.y = Math.max(cam.y, cfg[1] + (1 - t) * 3);
    }
    const sh = cam.shake; cam.shake = Math.max(0, cam.shake - dt * 1.5);
    camera.position.set(cam.x + (Math.random() - .5) * sh, cam.y + (Math.random() - .5) * sh, cam.z + (Math.random() - .5) * sh);
    camera.lookAt(p.x + fx * cfg[2], cfg[3], p.z + fz * cfg[2]);
    player.mesh.visible = cam.mode !== 2;
    // centre the shadow map a little ahead of the car (where you look), snapped to whole shadow texels so edges don't crawl
    { const sx = p.x + fx * 18, sz = p.z + fz * 18, q = SHADOW_SPAN * 2 / sun.shadow.mapSize.x, X = Math.round(sx / q) * q, Z = Math.round(sz / q) * q;
      sun.position.set(X, 0, Z).add(sunOffset); sun.target.position.set(X, 0, Z); }
  }
  sky.position.copy(camera.position);
}
function updateCarGlows(){
  const pos = carGlow.geometry.attributes.position.array, ca = carGlow.geometry.attributes.color.array;
  let k = 0;
  const put = (o, lx, ly, lz, r, g, b) => { const ch = Math.cos(o.h), sh = Math.sin(o.h); pos[k * 3] = o.x + lx * ch + lz * sh; pos[k * 3 + 1] = ly; pos[k * 3 + 2] = o.z - lx * sh + lz * ch; ca[k * 3] = r; ca[k * 3 + 1] = g; ca[k * 3 + 2] = b; k++; };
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

