'use strict';
// Metro Drive · Cheat codes for Rang Nagar. Ten secret chits (gupt chitthi) are hidden in the city, most of them at the
// dead end of a gali, one beside the mandir in the park (on foot only). Each chit you pick up shows a cheat code.
// Press ` (or Cheats on the pause screen) and type a code you have found to use it.
const Cheats = (() => {
  const LIST = [
    { id:'nitro',   code:'NITRO',     name:'Nitro',          desc:'Much quicker off the line and a higher top speed', toggle:true },
    { id:'loha',    code:'LOHA',      name:'Loha Body',      desc:'Crashes do no damage', toggle:true },
    { id:'tanki',   code:'TANKIFULL', name:'Tanki Full',     desc:'The fuel never runs out', toggle:true },
    { id:'gaiya',   code:'GAIYA',     name:'Gaiya Mela',     desc:'A dozen more cows wander into the streets' },
    { id:'paisa',   code:'PAISA',     name:'Paisa Hi Paisa', desc:'+₹1000 in your wallet' },
    { id:'chotu',   code:'CHOTU',     name:'Chotu Gaadi',    desc:'Your car shrinks to half size', toggle:true },
    { id:'vip',     code:'VIPPASS',   name:'VIP Pass',       desc:'No challans, no nakas, and the police lose interest', toggle:true },
    { id:'bhoot',   code:'BHOOT',     name:'Bhoot Mode',     desc:'Drive straight through traffic, cows and parked cars', toggle:true },
    { id:'neon',    code:'NEON',      name:'Disco Neon',     desc:'Rainbow underglow under your car', toggle:true },
    { id:'baarish', code:'BAARISH',   name:'Baarish',        desc:'Switch the rain on or off' },
  ];
  if (!save.cheats || !Array.isArray(save.cheats.found)) save.cheats = { found:[] };
  const found = id => save.cheats.found.includes(id);
  const on = {};
  // no cheating against friends
  const allowed = () => INDIA && !(LEVELS[curLevel] && (LEVELS[curLevel].race || LEVELS[curLevel].tag));

  // ---------------- the chits ----------------
  const chits = [];
  if (INDIA){
    const r = rng(7311), spots = [];
    // just inside the mouth of a gali, about a metre in from the footpath: drive past slowly along the kerb and you pick it up
    const inMouth = (b, q) => {
      const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, e = [[cx - b.x0, 0], [b.x1 - cx, 1], [cz - b.z0, 2], [b.z1 - cz, 3]].sort((u, w) => u[0] - w[0])[0][1];
      return e === 0 ? [b.x0 + 1.2, cz] : e === 1 ? [b.x1 - 1.2, cz] : e === 2 ? [cx, b.z0 + 1.2] : [cx, b.z1 - 1.2];
    };
    for (const b of blocks) if (b.mohalla){
      if (b.mouths && b.mouths.length) spots.push(inMouth(b, b.mouths[r() * b.mouths.length | 0]));
      else { const nk = b.nooks.length ? b.nooks : b.galis.map(q => [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2]); spots.push(nk[r() * nk.length | 0]); }
    }
    { const tb = blockAt(PARKS[0][0], PARKS[0][1]); spots.push([tb.x0 + 1.2, (tb.z0 + tb.z1) / 2]); }   // the park's edge, by the road
    const gold = new THREE.MeshStandardMaterial({ color:col(0xf5c542), emissive:col(0xffb020), emissiveIntensity:1.4, roughness:.35, metalness:.6 });
    const haloM = new THREE.MeshBasicMaterial({ color:0xffd760, transparent:true, opacity:.55, depthWrite:false, toneMapped:false });
    const paper = new THREE.BoxGeometry(.5, .06, .36), halo = new THREE.TorusGeometry(.55, .035, 6, 28), seal = new THREE.CylinderGeometry(.07, .07, .08, 12);
    const sealM = new THREE.MeshStandardMaterial({ color:col(0xb0201a), roughness:.5 });
    // a tall soft beam of golden light over every chit you haven't found, so you can spot it over the rooftops
    const beamG = new THREE.CylinderGeometry(.32, .32, 46, 10, 1, true); beamG.translate(0, 23, 0);
    const beamM = new THREE.MeshBasicMaterial({ color:0xffc83a, transparent:true, opacity:.22, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, toneMapped:false });
    spots.slice(0, LIST.length).forEach(([x, z], k) => {
      const g = new THREE.Group(), m = new THREE.Mesh(paper, gold), h = new THREE.Mesh(halo, haloM), s2 = new THREE.Mesh(seal, sealM), beam = new THREE.Mesh(beamG, beamM);
      s2.position.y = .07; m.add(s2); beam.position.y = -1.1; g.add(m, h, beam); g.position.set(x, 1.1, z); scene.add(g);
      const n = nearestNode(x, z);
      chits.push({ k, x, z, g, m, h, hint:(k === LIST.length - 1 ? 'At the edge of the park, by the road' : 'At the mouth of a gali near ' + junctionName(n)) + '. Drive past slowly along the kerb under the gold beam; it is on the full map (M) too.' });
    });
  }
  function showChits(){ for (const c of chits) c.g.visible = !found(LIST[c.k].id); }
  showChits();
  function collect(c){
    const ch = LIST[c.k]; if (found(ch.id)) return;
    save.cheats.found.push(ch.id); persist(); c.g.visible = false; Sound.chime();
    const el = $('achPop'); el.innerHTML = `<small>GUPT CHITTHI ${save.cheats.found.length}/${LIST.length} · SECRET CHIT</small><b>Cheat code: ${escHtml(ch.code)}</b><span>${escHtml(ch.name)}: ${escHtml(ch.desc)}. Press \` to use it.</span>`;
    el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 5200);
  }

  // ---------------- using a code ----------------
  let neonDisc = null;
  function use(raw){
    const code = String(raw || '').toUpperCase().replace(/[^A-Z]/g, ''), ch = LIST.find(c => c.code === code);
    if (!code) return null;
    if (!ch) return { bad:true, msg:'Galat code! That is not a cheat.' };
    if (!found(ch.id)) return { bad:true, msg:'You have not found that chit yet. Keep exploring the galis.' };
    if (!allowed()) return { bad:true, msg:'No cheats in a race with friends!' };
    if (ch.toggle){
      on[ch.id] = !on[ch.id];
      if (ch.id === 'vip' && on.vip && Roam.active()) Roam._heat(0);
      return { msg:ch.name + (on[ch.id] ? ' ON' : ' OFF') };
    }
    if (ch.id === 'paisa'){ save.coins += 1000; persist(); return { msg:'+' + money(1000) + '. Paisa hi paisa!' }; }
    if (ch.id === 'gaiya'){ spawnCows(cows.length + 12, Math.random); return { msg:'Gaiya mela! The cows are coming.' }; }
    if (ch.id === 'baarish'){ const wet = curWx === 'rain' || curWx === 'storm'; setEnvironment(curTod, wet ? 'clear' : 'rain'); return { msg:wet ? 'The rain stops.' : 'Baarish aa gayi!' }; }
    return null;
  }
  // nitro: a boosted copy of the car's stats
  let boosted = null, boostedFrom = null;
  function nitro(C){ if (boostedFrom !== C){ boostedFrom = C; boosted = Object.assign({}, C, { top:C.top * 1.45, acc:C.acc * 1.8, brake:C.brake * 1.2, grip:C.grip * 1.1 }); } return boosted; }

  function frame(dt){
    if (!INDIA) return;
    const live = state === 'play' || state === 'countdown';
    if (live && !allowed()) for (const k in on) on[k] = false;
    for (const c of chits){
      if (!c.g.visible) continue;
      c.m.rotation.y += dt * 1.6; c.h.rotation.x = Math.PI / 2; c.h.rotation.z += dt * .8; c.g.position.y = 1.1 + Math.sin(worldT * 2.2 + c.k) * .15;
      if (state === 'play' && Math.hypot(player.x - c.x, player.z - c.z) < (Foot.on ? 3.2 : 5.5)) collect(c);
    }
    if (on.loha && live) damage = 0;
    if (on.tanki && live && fuel !== null) fuel = LEVELS[curLevel].fuel ?? fuel;
    if (player.mesh) player.mesh.scale.setScalar(on.chotu && live ? .55 : 1);
    if (on.neon && live){
      if (!neonDisc){ neonDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ transparent:true, opacity:.6, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false })); neonDisc.rotation.x = -Math.PI / 2; scene.add(neonDisc); }
      const s = (player.half || 2.2) * (on.chotu ? .6 : 1.05); neonDisc.visible = !Foot.on; neonDisc.scale.set(s * .55, s, 1); neonDisc.rotation.z = player.h;
      neonDisc.position.set(player.x, .06, player.z); neonDisc.material.color.setHSL((worldT * .35) % 1, 1, .55);
    } else if (neonDisc) neonDisc.visible = false;
  }
  function levelStart(){ showChits(); }
  // unfound chits on the minimap: small gold diamonds
  function drawMap(c){
    if (!INDIA) return;
    c.fillStyle = '#ffd23f'; c.strokeStyle = '#3a2a00'; c.lineWidth = 1.2;
    for (const ch of chits){ if (!ch.g.visible) continue; c.save(); c.translate(ch.x, ch.z); c.rotate(Math.PI / 4); c.fillRect(-3.5, -3.5, 7, 7); c.strokeRect(-3.5, -3.5, 7, 7); c.restore(); }
  }

  // ---------------- the panel ----------------
  const ov = $('cheatOv'), inp = $('cheatIn'), msg = $('cheatMsg');
  let fromPause = false;
  function render(){
    $('cheatCount').textContent = save.cheats.found.length + ' / ' + LIST.length + ' chits found';
    $('cheatList').innerHTML = LIST.map((c, k) => {
      const f = found(c.id), ch = chits.find(q => q.k === k);
      if (!f) return `<li><b>??? · Chit ${k + 1}</b><span>${escHtml(ch ? ch.hint : 'Somewhere in Rang Nagar')}</span></li>`;
      return `<li class="on${on[c.id] ? ' live' : ''}"><b>${escHtml(c.code)}</b><span>${escHtml(c.name)}: ${escHtml(c.desc)}</span><button class="btn" data-code="${c.code}">${c.toggle ? (on[c.id] ? 'Turn off' : 'Turn on') : 'Use'}</button></li>`;
    }).join('');
    for (const b of $('cheatList').querySelectorAll('button[data-code]')) b.onclick = () => submit(b.dataset.code);
  }
  function submit(code){
    const r = use(code); if (!r) return;
    msg.textContent = r.msg; msg.className = 'cheat-msg ' + (r.bad ? 'bad' : 'good'); if (!r.bad){ Sound.chime(); inp.value = ''; } else inp.select(); render();
  }
  function open(){
    if (!INDIA){ toast('Cheats live in Rang Nagar: find the secret chits in its galis', 'info', 2200); return; }
    if (state === 'play' || state === 'countdown'){ pause(); fromPause = false; } else if (state === 'paused') fromPause = true; else return;
    $('pauseOv').classList.add('hidden'); msg.textContent = ''; render(); ov.classList.remove('hidden'); setTimeout(() => inp.focus(), 30);
  }
  function close(){ ov.classList.add('hidden'); inp.blur(); if (fromPause) $('pauseOv').classList.remove('hidden'); else resume(); }
  $('cheatClose').onclick = close;
  $('cheatGo').onclick = () => submit(inp.value);
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') submit(inp.value); if (e.key === 'Escape') close(); });
  $('pCheats').onclick = open;
  $('pCheats').classList.toggle('hidden', !INDIA);
  addEventListener('keydown', e => { if (e.code === 'Backquote' && !e.repeat && !(e.target && e.target.tagName === 'INPUT')){ e.preventDefault(); if (ov.classList.contains('hidden')) open(); else close(); } });

  return { on, nitro, frame, levelStart, drawMap, use, LIST, chits, open, isFound:k => found(LIST[k].id) };
})();
