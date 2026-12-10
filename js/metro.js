'use strict';
// Metro Drive · Metro rides (Free Roam, Rang Nagar). On foot, walk up to a station's kiosk (METRO_STATIONS, city.js)
// and press G: pick a station, pay the token fare, and watch your train pull in and carry you along the elevated line.
// You get off on foot at the other station. Your own car stays parked where you left it; a rental car waits at the
// kerb outside, and the station's rental desk calls with a delivery job that pays extra (roam.js offerMetro).
const Metro = (() => {
  const FARE = 20, RENTALS = ['sedan', 'suv', 'ev', 'coupe', 'hatch'], DY = 11.6;
  let ride = null, card = null, btn = null, banner = null, near = null, picking = false, marks = null, tipT = -1;
  const pick = a => a[Math.random() * a.length | 0];
  const allowed = () => Roam.active() && state === 'play' && !player.fly;
  // on foot: at the kiosk door. In a car: anywhere close to the station's kiosk or kerb spot (you park and walk in)
  function nearest(){
    let best = null, bd = Infinity;
    for (const s of METRO_STATIONS){
      const d = Foot.on ? Math.hypot(player.x - s.ent.x, player.z - s.ent.z) : Math.min(Math.hypot(player.x - s.ent.x, player.z - s.ent.z), Math.hypot(player.x - s.rent.x, player.z - s.rent.z));
      if (d < (Foot.on ? 3.4 : 18) && d < bd){ bd = d; best = s; }
    }
    return best;
  }
  const stopped = () => Foot.on || Math.abs(player.v) < 1.5;
  // the prompt shown at the bottom of the screen (onfoot.js asks every frame, in the car or on foot)
  function hint(){
    if (!near) return '';
    return stopped() ? `<b>G</b> Buy a metro ticket at ${escHtml(near.name)} · ${money(FARE)}${Foot.on ? '' : ' (you park here and walk in)'}` : `🚇 ${escHtml(near.name)} metro station · stop and press <b>G</b> for tickets`;
  }

  // ---------------- UI ----------------
  function ui(){
    if (card) return;
    card = document.createElement('div'); card.id = 'metroCard'; card.className = 'glass hidden'; document.body.appendChild(card);
    btn = document.createElement('button'); btn.id = 'bMetro'; btn.className = 'glass hidden roam-act'; btn.textContent = '🚇 Metro · G'; btn.onclick = () => openCard(); $('hud').appendChild(btn);
    banner = document.createElement('div'); banner.id = 'metroBanner'; banner.className = 'glass hidden'; document.body.appendChild(banner);
  }
  function openCard(){
    if (!near || ride) return;
    if (!stopped()) return toast('Stop the car first', 'info', 1200);
    if (Roam.chased()) return toast('Police are chasing you. Lose them first, then take the metro!', 'bad', 1800);
    const others = METRO_STATIONS.filter(s => s !== near);
    card.innerHTML = `<small>🚇 ${escHtml(near.name)} · ${escHtml(near.hi)}</small><p>Where to? A token costs ${money(FARE)}.</p><div class="col">${others.map((s, k) =>
      `<button class="btn primary" data-k="${k}">${k + 1} · ${escHtml(s.name)} <span>${escHtml(s.hi)}</span></button>`).join('')}<button class="btn" data-k="x">Not now · N</button></div>`;
    card.querySelectorAll('button').forEach(b => b.onclick = () => b.dataset.k === 'x' ? closeCard() : go(near, others[+b.dataset.k]));
    card.classList.remove('hidden'); picking = true; Sound.beep(false);
  }
  function closeCard(){ picking = false; if (card) card.classList.add('hidden'); }
  function showBanner(html, skip){ banner.innerHTML = html + (skip ? '<button class="btn" id="metroSkip">Skip ▸ G</button>' : ''); banner.classList.remove('hidden'); const s = $('metroSkip'); if (s) s.onclick = () => arrive(); }

  // ---------------- the ride ----------------
  function go(from, to){
    closeCard();
    if (save.coins < FARE) return toast('Not enough money for a token', 'bad', 1600);
    if (!Foot.on){ Foot.exit(); if (!Foot.on) return; }   // park right here and walk in
    save.coins -= FARE; persist(); Sound.chime();
    const dir = Math.sign(to.z - from.z), track = from.x + (dir > 0 ? -1.9 : 1.9), side = dir > 0 ? -1 : 1;
    // borrow the track: the scheduled train on it waits out of sight until we're done
    for (const t of metroTrains) if (t.dir === dir){ t.hold = true; t.g.visible = false; }
    const g = makeMetroTrain(); g.position.set(track, DY + 1.8, from.z - dir * 80); scene.add(g);
    ride = { from, to, dir, g, track, side, t:0, phase:'arrive', T:Math.max(7, Math.abs(to.z - from.z) / 15), cam:null };
    state = 'metro'; Foot.hide(true);
    showBanner(`<b>${escHtml(from.name)}</b> · Platform ${dir > 0 ? 1 : 2}<br><small>Train to ${escHtml(to.name)} arriving</small>`, true);
  }
  const ease = u => u * u * (3 - 2 * u);
  function tick(dt){
    const r = ride; r.t += dt;
    if (r.phase === 'arrive'){
      const u = Math.min(1, r.t / 4.5); r.g.position.z = r.from.z - r.dir * 80 * (1 - u) * (1 - u);
      if (u >= 1){ r.phase = 'board'; r.t = 0; say('Metro', `Darwaze band ho rahe hain. Agla station: ${r.to.name}.`, `Doors are closing. Next station: ${r.to.name}.`, 3000); Sound.tone(660, .18, 'sine', .08); setTimeout(() => Sound.tone(520, .25, 'sine', .08), 220); }
    } else if (r.phase === 'board'){
      if (r.t > 1.6){ r.phase = 'ride'; r.t = 0; showBanner(`Next station: <b>${escHtml(r.to.name)}</b> · ${escHtml(r.to.hi)}`, true); }
    } else if (r.phase === 'ride'){
      const u = Math.min(1, r.t / r.T); r.g.position.z = r.from.z + (r.to.z - r.from.z) * ease(u);
      if (u >= 1){ r.phase = 'stop'; r.t = 0; say('Metro', `${r.to.name}. Darwaze baayi taraf khulenge.`, `${r.to.name}. Doors will open on the left.`, 2600); }
    } else if (r.phase === 'stop' && r.t > 1.8) arrive();
  }
  // off the train: on foot at the destination's kiosk, with a rental car at the kerb and (maybe) a job for it
  function arrive(){
    const r = ride; if (!r) return;
    scene.remove(r.g); for (const t of metroTrains) if (t.hold){ t.hold = false; t.g.visible = true; }
    ride = null; banner.classList.add('hidden'); state = 'play';
    const to = r.to; Foot.teleport(to.ent.x, to.ent.z, -Math.PI / 2); Foot.hide(false);
    const id = pick(RENTALS); Foot.swapCar(to.rent.x, to.rent.z, to.rent.h, id, Math.random() * 6 | 0);
    toast(`${to.name} · ${to.hi}. Your car stays parked at ${r.from.name}. Rental: ${carById(id).name}, at the kerb`, 'info', 3600);
    setTimeout(() => { if (Roam.active() && state === 'play') Roam.offerMetro({ x:to.rent.x, z:to.rent.z }, to.name); }, 1800);
  }
  // the camera: on the platform watching the train pull in, then riding alongside it above the street
  function camera_(dt){
    const r = ride; if (!r) return;
    let px, py, pz, tx, ty, tz;
    if (r.phase === 'arrive' || r.phase === 'board'){
      px = r.from.x + r.side * 5.2; py = DY + 3 + 1.7; pz = r.from.z + r.dir * 16; tx = r.track; ty = DY + 3.2; tz = r.g.position.z - r.dir * 6;
    } else {
      const z = r.g.position.z; px = r.track + r.side * 10; py = DY + 6.5; pz = z - r.dir * 16; tx = r.track; ty = DY + 2.6; tz = z + r.dir * 16;
    }
    const k = r.cam ? 1 - Math.pow(.02, dt) : 1;
    r.cam = r.cam || { x:px, y:py, z:pz };
    r.cam.x = lerp(r.cam.x, px, k); r.cam.y = lerp(r.cam.y, py, k); r.cam.z = lerp(r.cam.z, pz, k);
    camera.position.set(r.cam.x, r.cam.y, r.cam.z); camera.lookAt(tx, ty, tz);
    sun.position.set(tx, 0, tz).add(sunOffset); sun.target.position.set(tx, 0, tz);
  }

  // ---------------- every frame ----------------
  // the signs: a floating METRO TICKETS board high over each kiosk, and a glowing ring on the ground at the door
  function buildMarks(){
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = 'rgba(40,20,70,.88)'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 500, 148, 22) : x.rect(6, 6, 500, 148); x.fill();
    x.strokeStyle = '#d7a8f0'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 62px sans-serif'; x.fillText('Ⓜ METRO', 256, 62); x.font = '700 38px sans-serif'; x.fillStyle = '#ffd23f'; x.fillText('TICKETS · टिकट', 256, 120);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const sm = new THREE.SpriteMaterial({ map:t, transparent:true, depthWrite:false, toneMapped:false });
    const rm = new THREE.MeshBasicMaterial({ color:0xb06ad8, transparent:true, opacity:.55, depthWrite:false, toneMapped:false });
    marks = METRO_STATIONS.map(s => {
      const sp = new THREE.Sprite(sm); sp.scale.set(5.2, 1.62, 1); sp.position.set(s.ent.x - .6, 6.4, s.ent.z); scene.add(sp);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 36), rm); ring.rotation.x = -Math.PI / 2; ring.position.set(s.ent.x, .33, s.ent.z); scene.add(ring);
      return { sp, ring };
    });
  }
  // stations on the minimap: a purple disc with an M
  function drawMap(c){
    if (!Roam.active()) return;
    for (const s of METRO_STATIONS){
      c.fillStyle = '#8e44ad'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(s.ent.x, s.ent.z, 7, 0, 7); c.fill(); c.stroke();
      c.save(); c.translate(s.ent.x, s.ent.z); c.rotate(-(player.h - Math.PI)); c.fillStyle = '#fff'; c.font = '700 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', 0, .5); c.restore();
    }
  }
  function frame(dt){
    if (!METRO_STATIONS.length) return;
    ui(); if (!marks) buildMarks();
    // once per Free Roam: how to find things
    if (Roam.active() && state === 'play'){ if (tipT < 0) tipT = 3; else if (tipT > 0 && (tipT -= dt) <= 0){ tipT = 0; toast('Tip: press M for the full map · Ⓜ metro stations sell tickets (stop near one, press G) · gold beams of light are secret cheat chits', 'info', 7000); } }
    for (const m of marks){ m.ring.visible = Roam.active(); m.ring.material.opacity = .4 + Math.sin(worldT * 3) * .2; m.sp.position.y = 6.4 + Math.sin(worldT * 1.8) * .12; }
    if (ride){ if (dt) tick(dt); return; }
    near = allowed() && !(Foot.on && Foot.robbing) ? nearest() : null; if (!near && picking) closeCard();
    btn.classList.toggle('hidden', !near || state !== 'play' || !stopped());
    if (picking && state !== 'play') closeCard();
  }
  function reset(){
    tipT = -1;
    if (ride){ scene.remove(ride.g); for (const t of metroTrains) if (t.hold){ t.hold = false; t.g.visible = true; } ride = null; }
    closeCard(); if (banner) banner.classList.add('hidden'); if (btn) btn.classList.add('hidden');
  }
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (ride && (e.code === 'KeyG' || e.code === 'Space' || e.code === 'Enter')){ e.preventDefault(); return arrive(); }
    if (state !== 'play') return;
    if (e.code === 'KeyG'){ if (picking) closeCard(); else openCard(); }
    if (picking){
      const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code), others = METRO_STATIONS.filter(s => s !== near);
      if (k >= 0 && others[k]) go(near, others[k]);
      if (e.code === 'KeyN') closeCard();
    }
  });
  return { hint, frame, drawMap, camera:camera_, reset, get riding(){ return !!ride; } };
})();
