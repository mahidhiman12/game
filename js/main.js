'use strict';
// Metro Drive · Main loop and start-up.
// =====================================================================
// main loop
// =====================================================================
let last = performance.now(), slowFrame = 0;
buildPlayerCar(save.car, save.paint);
buildJunctionCops();
openMenu();
MP.init();
function frame(now){
  requestAnimationFrame(frame);
  const rawMs = now - last, dt = Math.min(.05, Math.max(0, rawMs / 1000)); last = now;
  adaptResolution(rawMs, dt); slowFrame ^= 1;
  let gas = 0;
  if (state !== 'paused'){
    readInput(dt); worldT += dt; updateLights(); updateMetro(dt);
    if (state === 'countdown' || state === 'play' || state === 'result'){
      for (let s = 0; s < 2; s++){ if (Foot.on){ gas = Foot.step(dt / 2); continue; } gas = updatePlayer(dt / 2); collide(); flyTick(dt / 2); }
      if (state === 'result') player.v *= Math.pow(.2, dt);
      Sound.skid(state === 'play' ? player.skid : 0);
      if (drive.rusty && state === 'play' && lastGas && !gas && player.rpm > 3000 && Math.random() < .6){ Sound.burst(.07, 1500, .35, 5); cam.shake = Math.max(cam.shake, .05); }
      lastGas = gas;
    }
    for (const c of traffic){ updateTraffic(c, dt); syncCar(c, dt); }
    if (INDIA){ updateCows(dt); ambientHonk(dt); }
    if (state === 'shop'){ player.v = 0; player.braking = false; }
    if (!Foot.on) syncCar(player, dt, player.steerVis);
    player.mesh.position.y = (player.fy || 0) + (player.bob || 0);
    player.mesh.rotation.z = player.kind === 'bike' && state !== 'shop' ? clamp(-(player.yaw || 0) * Math.abs(player.v) * .07, -.45, .45) : 0;
    Susp.apply(player, dt);
    if (hitCool > 0) hitCool -= dt;
    if (state === 'countdown'){
      countT -= dt; const n = Math.ceil(countT);
      if (n !== lastCount){ lastCount = n; $('count').textContent = n > 0 ? n : 'GO'; Sound.beep(n <= 0); }
      if (countT <= 0 && LEVELS[curLevel].vehicle === 'bus' && Radio.cur < 0) Radio.play(0);
      if (countT <= 0){ state = 'play'; setTimeout(() => { if (state !== 'countdown') $('count').classList.add('hidden'); }, 600); }
    }
    if (state === 'play'){ updateMission(dt); if (INDIA && state === 'play') roadHazards(dt); if (state === 'play') updatePolice(dt); routeT -= dt; if (routeT <= 0 && state === 'play'){ updateRoute(); routeT = .5; } }
    const g = goals[gi];
    arrow.visible = !!g && !g.hidden && !LEVELS[curLevel].baraat && (state === 'play' || state === 'countdown') && cam.mode !== 2;
    if (arrow.visible){ arrow.position.set(player.x, 3.1 + Math.sin(now / 250) * .12, player.z); arrow.rotation.y = Math.atan2(g.x - player.x, g.z - player.z); }
    beacon.userData.cyl.material.opacity = .16 + Math.sin(now / 300) * .07;
    beacon.userData.ring.rotation.z = now / 900;
    if (g && g.kind === 'follow' && followTarget){ g.x = followTarget.x; g.z = followTarget.z; beacon.position.set(g.x, 0, g.z); }
    for (const jc of jcops){ jc.cop.rotation.y = worldT * .5 + jc.ph; jc.cop.userData.arm.rotation.x = -1.7 + Math.sin(worldT * 3 + jc.ph) * .9; }
  }
  const eKind = state === 'shop' || state === 'menu' ? 'none' : player.kind === 'car' ? (drive.ev ? 'ev' : drive.rusty ? 'rusty' : 'car') : player.kind;
  Sound.engine(player.rpm || 800, gas, state === 'play' || state === 'countdown', eKind);
  MP.update(dt); Cheats.frame(state === 'paused' ? 0 : dt); Desi.frame(state === 'paused' ? 0 : dt); Life.frame(state === 'paused' ? 0 : dt); Bazaar.frame(state === 'paused' ? 0 : dt); Foot.frame(state === 'paused' ? 0 : dt); Metro.frame(state === 'paused' ? 0 : dt);
  updateCamera(dt); if (window.__camHold){ camera.position.copy(__camHold.p); camera.lookAt(__camHold.t); } // test hook: hold a fixed shot
  updateWeather(state === 'paused' ? 0 : dt); updateLampLights(dt); updateCarGlows(); if (slowFrame){ updateHud(); drawMap(now); } // HUD text + minimap at half rate
  Post.render();
}
window.__bootOk = true; // everything loaded: from here on errors don't show the load-error box
requestAnimationFrame(frame);
