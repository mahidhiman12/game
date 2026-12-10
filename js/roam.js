'use strict';
// Metro Drive · Free Roam (Rang Nagar): drive anywhere with no timer. Challans you rack up are not paid on the
// spot; they pile up as dues and make you wanted. Pay them at the thana, earn money with honest jobs, or take
// shady jobs from Pappu Bhai: you're only the getaway driver, so no weapons and nobody gets hurt, but the
// police come after you and you have to lose them. Uses the existing city, traffic, nakas, cop dialog and HUD.
ACH.push(
  ['roamhonest', 'Imaandaar', 'Finish 10 honest jobs in Free Roam.'],
  ['roamclean', 'Saaf Record', 'Clear all your pending challans at the thana.'],
  ['roamchor', 'Getaway Driver', 'Finish your first job for Pappu Bhai.'],
  ['roamdon', 'Rang Nagar Ka Don', 'Finish 5 jobs for Pappu Bhai.'],
  ['roamghost', 'Chhalawa', 'Lose the police 5 times.'],
  ['roamloot', 'Haath Upar!', 'Hold up a shop on foot and get away with the cash.'],
);
const Roam = (() => {
  const rs = () => save.roam || (save.roam = { due:0, rep:0, heists:0, jobs:0, earned:0, busted:0 });
  let carry = 0, on = false, heat = 0, evadeT = 0, lastSeen = null, seenNow = false, bustT = 0, spawnT = 0, job = null, offer = null, offerT = 0, nextOffer = 240, quietT = 0, menuOpen = false, metroRun = null, askCool = 0, sirenLoud = 0, nearPlace = null, placeHold = 0, stillT = 0;
  const chasers = [], obs = [], places = [];
  const L = () => LEVELS[curLevel];
  const active = () => on && !!L() && !!L().roam;
  const warrant = () => rs().due >= 1500 ? 1 : 0;
  const heatStars = () => Math.min(5, Math.floor(heat + 1e-6));
  const stars = () => Math.max(heatStars(), warrant());
  const pick = a => a[Math.random() * a.length | 0];
  // ---------------- the director: one thing at a time ----------------
  // Random interruptions (a naka, an ambulance, a jaam ahead, a cold call) ask first. In Free Roam only one may
  // happen at a time, never while you're on a job, a chase or a call, and each one buys 60 to 90 s of plain driving.
  function mayInterrupt(){
    if (!active()) return true;
    return state === 'play' && quietT <= 0 && !job && !offer && !menuOpen && heatStars() === 0 && !Foot.on && !Metro.riding && !(player.fy > .3);
  }
  function interrupted(){ if (active()) quietT = 60 + Math.random() * 30; }
  const breather = s => { quietT = Math.max(quietT, s); };
  const scatter = () => { for (const c of chasers){ c.leave = true; c.home = { x:clamp(SIZE - player.x, 0, SIZE), z:clamp(SIZE - player.z, 0, SIZE) }; c.age = Math.min(c.age, 5); } };

  // ---------------- fixed places: thana, jugaad garage, Pappu Bhai's godown ----------------
  const PLACE_DEF = [
    { id:'thana', a:[3, 6], b:[4, 6], name:'Kotwali Thana', sub:'थाना · Pay challans', col:'#1d4f9c', map:'#4f8fe8', label:'P' },
    { id:'garage', a:[6, 3], b:[6, 2], name:'Jugaad Garage', sub:'Repaint · Repair', col:'#c85a14', map:'#f08a3a', label:'G' },
    { id:'godown', a:[8, 7], b:[8, 8], name:"Pappu Bhai's Godown", sub:'Hideout', col:'#5a2a7a', map:'#b06ad8', label:'H' },
  ];
  function curbSpot(a, b){ const lg = laneGeom(a, b), mx = lg.sx + lg.dx * lg.len / 2, mz = lg.sz + lg.dz * lg.len / 2; return { x:mx + lg.rx * SIDE * 1.2, z:mz + lg.rz * SIDE * 1.2, h:Math.atan2(lg.dx, lg.dz), lg }; }
  function buildPlaces(){
    for (const d of PLACE_DEF){
      const s = curbSpot(d.a, d.b), p = Object.assign({}, d, s), g = new THREE.Group();
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
      x.fillStyle = d.col; x.fillRect(0, 0, 512, 160); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 144);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 52px "Chakra Petch",sans-serif'; x.fillText(d.name.toUpperCase(), 256, 74);
      x.font = '600 34px "Nirmala UI","Noto Sans Devanagari",sans-serif'; x.fillText(d.sub, 256, 128);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANISO;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.12), new THREE.MeshStandardMaterial({ map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:.3, roughness:.6, side:THREE.DoubleSide }));
      board.position.set(0, 3.1, 0); g.add(board);
      for (const sx of [-1.6, 1.6]){ const pole = new THREE.Mesh(VBOX, vm(0x4a4f55, .5, .6)); pole.scale.set(.09, 3.6, .09); pole.position.set(sx, 1.8, -.03); pole.castShadow = HIGH; g.add(pole); }
      // the board stands on the footpath behind the stopping spot, facing the road
      g.position.set(s.x + s.lg.rx * SIDE * 3.4, .3, s.z + s.lg.rz * SIDE * 3.4); g.rotation.y = Math.atan2(-s.lg.rx * SIDE, -s.lg.rz * SIDE);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.1, 40), new THREE.MeshBasicMaterial({ color:new THREE.Color(d.col), transparent:true, opacity:.5, depthWrite:false, toneMapped:false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, .07, s.z);
      p.mesh = g; p.ring = ring; places.push(p);
    }
  }
  function showPlaces(v){ for (const p of places){ if (v) scene.add(p.mesh, p.ring); else { scene.remove(p.mesh); scene.remove(p.ring); } } }

  // ---------------- HUD ----------------
  let bar = null, card = null, phoneBtn = null;
  function ui(){
    if (bar) return;
    bar = document.createElement('div'); bar.id = 'roamBar'; bar.className = 'glass hidden'; $('hud').appendChild(bar);
    card = document.createElement('div'); card.id = 'roamCard'; card.className = 'glass hidden'; document.body.appendChild(card);
    phoneBtn = document.createElement('button'); phoneBtn.id = 'roamPhone'; phoneBtn.className = 'glass hidden'; phoneBtn.textContent = '📱 Jobs · J'; phoneBtn.onclick = () => phone(); $('hud').appendChild(phoneBtn);
  }
  function renderBar(){
    const s = stars(), due = rs().due;
    let st = '';
    if (heatStars() > 0) st = seenNow ? '<em class="hot">Police on you!</em>' : `<em>Out of sight · ${Math.max(0, Math.ceil(evadeNeed() - evadeT))}s</em>`;
    else if (warrant()) st = '<em>Wanted: unpaid challans</em>';
    bar.innerHTML = `<span class="w">${money(save.coins)}</span><span class="d${due ? ' owe' : ''}">Challans due ${money(due)}</span><span class="stars${s ? ' on' : ''}">${'★'.repeat(s)}<s>${'★'.repeat(5 - s)}</s></span>${carry ? `<span class="loot">Loot ${money(carry)}</span>` : ''}${st}`;
  }

  // ---------------- jobs ----------------
  const SHOPS = ['Sharma Kirana', 'Gupta Sweets', 'Verma Medical', 'Bansal Hardware', 'New Fashion Tailors', 'Om Sai Xerox', 'Rathore Dairy', 'Laxmi Saree Centre', 'Patel Electricals', 'Kapoor Bakery'];
  const PEOPLE = ['Mishra uncle', 'Sunita aunty', 'Rohit', 'Dadi ji', 'Advocate Saxena', 'Pinky', 'Doctor Rao', 'Bablu'];
  const HEISTS = [
    { name:'Ghasitaram Mithai Bhandar', what:'the cash box under the jalebi counter', loot:500, stars:2, wait:9 },
    { name:'Raju Mobile Point', what:'a carton of "imported" phones', loot:1100, stars:3, wait:12 },
    { name:'Lakshmi Jewellers', what:'the tray of gold bangles during the power cut', loot:2200, stars:4, wait:16 },
    { name:'Chandni Bank ATM', what:'the ATM refill box', loot:4000, stars:5, wait:20 },
  ];
  function spotNear(x0, z0, lo, hi){
    let best = null;
    for (let t = 0; t < 300; t++){
      const ln = randomLane(Math.random), lg = ln.lg, mx = lg.sx + lg.dx * lg.len / 2, mz = lg.sz + lg.dz * lg.len / 2, d = Math.abs(mx - x0) + Math.abs(mz - z0);
      const b = blockAt(Math.floor((mx + lg.rx * SIDE * (HALF + 3)) / P), Math.floor((mz + lg.rz * SIDE * (HALF + 3)) / P));
      if (!b || b.type !== 'build') continue;
      const s = { x:mx + lg.rx * SIDE * 1.2, z:mz + lg.rz * SIDE * 1.2 };
      if (places.some(p => Math.hypot(p.x - s.x, p.z - s.z) < 30)) continue;
      best = s; if (d >= lo && d <= hi) return s;
    }
    return best || { x:player.x, z:player.z };
  }
  function makeOffer(kind){
    const shady = kind ? kind === 'heist' : (rs().jobs + rs().heists > 0 && Math.random() < .5);
    if (shady){
      const tier = Math.min(HEISTS.length - 1, Math.floor(rs().heists / 2)), h = HEISTS[Math.max(0, tier - (Math.random() < .35 ? 1 : 0))], pay = Math.round(h.loot * .8);
      return { kind:'heist', h, pay, caller:'Pappu Bhai', line:`Ek chhota sa kaam hai. ${h.name}: my boys need a driver while they grab ${h.what}.`, sub:`Your cut ${money(pay)} · ${'★'.repeat(h.stars)} police heat` };
    }
    return makeHonest(Math.random() < .55 ? 'parcel' : 'sawari');
  }
  function makeHonest(kind){
    const deliv = kind === 'parcel', a = pick(SHOPS), b = deliv ? pick(PEOPLE) : pick(SHOPS.filter(s => s !== a));
    return { kind:deliv ? 'parcel' : 'sawari', caller:deliv ? a : pick(PEOPLE), from:a, to:b,
      line:deliv ? `Bhaiya, a parcel from ${a} has to reach ${b}. Jaldi!` : `Please pick me up near ${a}, I'm late for ${b}!`, sub:'Honest work · paid on arrival, less for bumps' };
  }
  function showOffer(o, abandon){
    offer = abandon ? null : o; offerT = 14; card.dataset.abandon = abandon ? '1' : '';
    card.innerHTML = abandon
      ? `<small>📱 Your phone</small><p>Drop the current job? ${job && job.kind === 'heist' ? 'Pappu Bhai will not be happy.' : "You won't get paid."}</p><div class="row"><button class="btn" data-a="n">Keep going · N</button><button class="btn primary" data-a="y">Drop it · Y</button></div>`
      : `<small>📱 ${escHtml(o.caller)} calling</small><p>${escHtml(o.line)}</p><b class="${o.kind === 'heist' ? 'shady' : ''}">${escHtml(o.sub)}</b><div class="row"><button class="btn" data-a="n">Not now · N</button><button class="btn primary" data-a="y">Accept · Y</button></div>`;
    card.classList.remove('hidden');
    card.querySelectorAll('button').forEach(b => b.onclick = () => answer(b.dataset.a === 'y'));
    if (!abandon) Sound.beep(false);
  }
  function answer(yes){
    const ab = card.dataset.abandon === '1'; if (!offer && !ab) return;
    card.classList.add('hidden'); card.dataset.abandon = '';
    if (ab){ if (yes) failJob(job && job.kind === 'heist' ? 'Job dropped. Pappu Bhai: "Agli baar mat aana."' : 'Job dropped.'); return; }
    const o = offer; offer = null;
    if (yes) startJob(o); else { toast('Call declined', 'info', 1200); if (o.metro){ metroRun = null; setGoal(null); } }
  }
  // the phone (J): you pick the kind of work. Nothing rings on its own except, rarely, when you're idle.
  const MENU = [
    { k:'parcel', icon:'📦', name:'Delivery', sub:'Collect a parcel, deliver it on time · safe, steady pay' },
    { k:'sawari', icon:'🚕', name:'Sawari', sub:'Pick up a passenger and drop them · safe, steady pay' },
    { k:'metro', icon:'🚇', name:'Metro run', sub:'Ride the metro, take a rental car, rush a parcel · pays 60% extra' },
    { k:'heist', icon:'💰', name:"Pappu Bhai's kaam", sub:'Getaway driver for a robbery · big money, the police come after you' },
  ];
  function openMenu(){
    menuOpen = true; offer = null; card.dataset.abandon = ''; card.dataset.menu = '1';
    card.innerHTML = `<small>📱 Your phone · pick some work</small><div class="jobs">${MENU.map((m, i) => `<button class="btn job${m.k === 'heist' ? ' shady' : ''}" data-k="${m.k}"><i>${i + 1}</i><span><b>${m.icon} ${m.name}</b><em>${escHtml(m.sub)}</em></span></button>`).join('')}</div><div class="row"><button class="btn" data-k="">Close · J</button></div>`;
    card.classList.remove('hidden'); Sound.beep(false);
    card.querySelectorAll('button').forEach(b => b.onclick = () => choose(b.dataset.k));
  }
  function closeMenu(){ menuOpen = false; card.dataset.menu = ''; card.classList.add('hidden'); }
  function choose(k){
    closeMenu(); if (!k) return;
    if (k === 'metro') return startMetroRun();
    const o = makeOffer(k); if (k === 'parcel' || k === 'sawari') Object.assign(o, makeHonest(k));
    showOffer(o);
  }
  function startMetroRun(){
    let s = null, bd = Infinity; for (const st of METRO_STATIONS){ const d = Math.hypot(player.x - st.ent.x, player.z - st.ent.z); if (d < bd){ bd = d; s = st; } }
    if (!s) return toast('No metro here', 'info', 1200);
    metroRun = s; goals = [{ kind:'cp', x:s.rent.x, z:s.rent.z, roam:true }]; gi = 0; showGoal(); updateRoute(); routeT = 0;
    toast(`Head to ${s.name} metro. Stop by the kiosk and press G`, 'info', 2600);
  }
  function phone(){
    if (!active() || state !== 'play' || askCool > 0) return; askCool = .4;
    if (menuOpen){ closeMenu(); return; }
    if (offer || card.dataset.abandon === '1'){ answer(false); return; }
    if (job) showOffer(null, true); else openMenu();
  }
  function setGoal(x, z, label){ goals = x == null ? [] : [{ kind:'cp', x, z, roam:true }]; gi = 0; showGoal(); updateRoute(); routeT = 0; if (job) job.label = label; }
  function startJob(o){
    if (o.kind === 'heist'){
      const crew = spotNear(player.x, player.z, 1.5 * P, 3.2 * P), target = spotNear(crew.x, crew.z, 2.5 * P, 4.5 * P);
      job = { kind:'heist', h:o.h, pay:o.pay, step:'crew', crew, target, waitT:0, shook:false, share:1 };
      setGoal(crew.x, crew.z, "Pick up Pappu Bhai's boys");
      say('Pappu Bhai', 'Do ladke chowk pe khade hain. Unko utha, phir seedha dukaan.', 'Two boys are waiting at the chowk. Pick them up, then straight to the shop.', 3800);
    } else {
      const a = o.at || spotNear(player.x, player.z, 1.2 * P, 3 * P), b = spotNear(a.x, a.z, 3 * P, 6 * P), dist = Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
      job = { kind:o.kind, o, a, b, step:'a', pay:Math.round((160 + dist * .9) * (o.metro ? 1.6 : 1)), t:dist / 8.5 + 30, hits0:0 };
      setGoal(a.x, a.z, o.kind === 'parcel' ? `Collect the parcel at ${o.from}` : `Pick up ${o.caller} near ${o.from}`);
    }
    Sound.chime();
  }
  // a job waiting at a metro station: the parcel is already in the rental car parked outside
  function offerMetro(at, station){
    if (menuOpen) closeMenu();
    if (!active() || job || offer) return false;
    metroRun = null; setGoal(null);
    const to = pick(PEOPLE), lines = [`${to} left a suitcase on the train. It came off here at ${station}: take it to them in the rental car.`,
      `Shaadi ka lehenga, just off the train at ${station}! Rush it to ${to} in the rental.`, `Doctor sahab's medicine box came by metro to ${station}. ${to} needs it now.`];
    showOffer({ kind:'parcel', metro:true, at, caller:'Metro rental desk', from:station + ' metro', to, line:pick(lines), sub:'Rental car outside · pays 60% extra' });
    offerT = 25; return true;
  }
  function failJob(msg){ if (msg) toast(msg, 'bad', 2400); job = null; setGoal(null); }
  function jobTick(dt){
    if (!job || Foot.on) return;
    const g = goals[0]; if (!g) return;
    const d = Math.hypot(player.x - g.x, player.z - g.z), still = Math.abs(player.v) < 1.2;
    if (d < 7 && still) stillT += dt; else stillT = 0;
    if (job.kind !== 'heist'){
      if (job.step === 'b'){ job.t -= dt; if (job.t <= 0) return failJob(job.kind === 'parcel' ? 'Too late. The parcel was refused.' : 'Too late. Your passenger got out and took a rickshaw.'); }
      if (stillT < .8) return; stillT = 0;
      if (job.step === 'a'){ job.step = 'b'; job.hits0 = hits; setGoal(job.b.x, job.b.z, job.kind === 'parcel' ? `Deliver to ${job.o.to}` : `Drop ${job.o.caller} at ${job.o.to}`); Sound.chime(); toast(job.kind === 'parcel' ? 'Parcel collected' : 'Passenger on board', 'good', 1400); return; }
      const bumps = hits - job.hits0, pay = Math.max(60, Math.round(job.pay * (1 - Math.min(.5, bumps * .1)) + job.t * 3));
      save.coins += pay; rs().jobs++; rs().rep++; rs().earned += pay; persist(); Sound.chime();
      toast(`Job done · +${money(pay)}`, 'good', 2200);
      say(job.kind === 'parcel' ? job.o.to : job.o.caller, bumps ? 'Pahunch gaya, par thoda hila diya.' : 'Shukriya bhaiya, ekdum time pe!', bumps ? 'It got here, a bit shaken.' : 'Thank you, right on time!', 2600);
      if (rs().jobs >= 10) ach('roamhonest');
      failJob(null); breather(45); return;
    }
    if (job.step === 'crew'){
      if (stillT < .8) return; stillT = 0; job.step = 'target'; setGoal(job.target.x, job.target.z, 'Drive the boys to ' + job.h.name); Sound.chime();
      say('Chhotu', 'Bhaiya, dheere chalana. Hum shareef log hain.', 'Drive slowly, brother. We are respectable people.', 3000); return;
    }
    if (job.step === 'target'){
      if (d < 7 && still){
        job.waitT += dt;
        if (!job.shook && job.waitT > job.h.wait * .45){ job.shook = true; say('Chhotu (phone)', 'Engine chalu rakhna! Ek hawaldar idhar hi aa raha hai...', 'Keep the engine running! A constable is walking this way...', 3200); }
        if (job.waitT >= job.h.wait) loot(1);
      } else if (job.waitT > 1 && d > 14){ loot(.5); toast('You drove off early! The boys jumped in with half the loot', 'bad', 2400); }
      return;
    }
    if (job.step === 'escape' && d < 7 && still){
      if (heatStars() > 0){ if (stillT > .8){ stillT = -2; toast("Lose the police first! Pappu Bhai won't open up with cops on you", 'bad', 2200); } return; }
      if (stillT < .8) return;
      const pay = Math.round(job.pay * job.share); save.coins += pay; rs().heists++; rs().rep -= 2; rs().earned += pay; persist(); Sound.chime();
      toast(`Delivered to the godown · +${money(pay)}`, 'good', 2400);
      say('Pappu Bhai', 'Waah! Tu toh hero hai. Agla kaam jaldi.', 'Wow, you are a hero. Next job soon.', 3000);
      if (rs().heists >= 1) ach('roamchor'); if (rs().heists >= 5) ach('roamdon');
      failJob(null); breather(60);
    }
  }
  function loot(share){
    job.share = share; job.step = 'escape'; Sound.whistle(); cam.shake = .25;
    heat = Math.max(heat, job.h.stars + .35); evadeT = 0; lastSeen = { x:player.x, z:player.z }; spawnT = 1;
    toast('Alarm! Bhaago!', 'bad', 1800);
    say('Chhotu', 'Gaadi bhagao bhaiya! Police!', 'Step on it! Police!', 2400);
    const gd = places.find(p => p.id === 'godown'); setGoal(gd.x, gd.z, 'Lose the police, then get to the godown');
    showRj([`Breaking news: chori at ${job.h.name}! Police are looking for a ${save.car === 'rusty' ? 'rusty old car' : 'suspicious car'}.`, '']);
  }

  // ---------------- police chase ----------------
  function evadeNeed(){ return 7 + heatStars() * 2.6; }
  function corridor(ax, az, bx, bz){
    // the two points are on the same straight street, so they can see each other
    const i = Math.round(ax / P), j = Math.round(az / P);
    if (Math.abs(ax - i * P) < HALF + 1 && Math.abs(bx - i * P) < HALF + 1) return true;
    if (Math.abs(az - j * P) < HALF + 1 && Math.abs(bz - j * P) < HALF + 1) return true;
    return false;
  }
  function makeChaser(type){
    const c = { type, x:0, z:0, h:0, v:0, path:[], pk:0, repath:0, age:0, leave:false, chaser:true };
    if (type === 'bike'){ c.mesh = makeVehicle('bike', { color:0xf2f2f2, cop:true });
      const box = new THREE.Mesh(VBOX, vm(0x1d4f9c, .5, .2)); box.scale.set(.42, .26, .34); box.position.set(0, .95, -.48); c.mesh.add(box);
      const mast = new THREE.Mesh(VBOX, vm(0x333333, .5, .6)); mast.scale.set(.03, .5, .03); mast.position.set(0, 1.33, -.55); c.mesh.add(mast); Object.assign(c, { half:1.1, cr:.45, offs:[-.5, .5], vmax:20.5, turn:2.7, acc:9 }); }
    else { c.mesh = makeCar({ body:'suv', color:0xf2f2f2, kind:'traffic' }); Object.assign(c, { half:2.3, cr:.95, offs:[-1.3, 0, 1.3], vmax:22.5, turn:1.9, acc:7.5 }); }
    const red = new THREE.Mesh(VBOX, new THREE.MeshBasicMaterial({ color:0xff2020, toneMapped:false })), blue = new THREE.Mesh(VBOX, new THREE.MeshBasicMaterial({ color:0x2060ff, toneMapped:false }));
    const bike = type === 'bike', top = bike ? 1.62 : BODY.suv.roofH + .12;
    for (const [m, x] of [[red, -.2], [blue, .2]]){ m.scale.set(bike ? .16 : .5, bike ? .14 : .12, bike ? .14 : .25); m.position.set(bike ? x * .7 : x, top, bike ? -.55 : -.2); c.mesh.add(m); }
    c.lights = [red, blue];
    return c;
  }
  function spawnChaser(){
    const hs = heatStars(), first = !chasers.some(c => !c.leave);
    const type = hs >= 3 && chasers.filter(c => c.type === 'jeep' && !c.leave).length < hs - 2 ? 'jeep' : 'bike';
    // appear at a junction 70-135 m away, preferably behind the player
    let best = null, bs = -1e9; const fx = Math.sin(player.h), fz = Math.cos(player.h);
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      if (!liveNode(i, j)) continue;
      const x = i * P, z = j * P, d = Math.hypot(x - player.x, z - player.z); if (d < 70 || d > 135 || chasers.some(o => Math.hypot(o.x - x, o.z - z) < 20)) continue;
      const sc = -((x - player.x) * fx + (z - player.z) * fz) / d + Math.random() * .6; if (sc > bs){ bs = sc; best = [x, z]; }
    }
    if (!best) return;
    const c = makeChaser(type); c.x = best[0]; c.z = best[1]; c.h = Math.atan2(player.x - c.x, player.z - c.z); c.v = 6;
    c.mesh.position.set(c.x, 0, c.z); scene.add(c.mesh); chasers.push(c); obs.push(c);
    if (first) say('Police wireless', 'Sabhi units dhyaan dein: gaadi number ' + plateNo() + ' ka peecha karo!', 'All units: chase vehicle ' + plateNo() + '!', 3000);
  }
  function removeChaser(c){ scene.remove(c.mesh); chasers.splice(chasers.indexOf(c), 1); const k = obs.indexOf(c); if (k >= 0) obs.splice(k, 1); }
  function clearChasers(){ for (const c of chasers.slice()) removeChaser(c); }
  function keepOnRoad(c){
    const i = Math.round(c.x / P), j = Math.round(c.z / P), dx = c.x - i * P, dz = c.z - j * P, lim = HALF - .9;
    if (Math.abs(dx) > lim && Math.abs(dz) > lim){ if (Math.abs(dx) - lim < Math.abs(dz) - lim) c.x = i * P + Math.sign(dx) * lim; else c.z = j * P + Math.sign(dz) * lim; c.v *= .9; }
    // a merged mohalla covers what used to be a road: push out of it
    const b = solidAt(c.x, c.z);
    if (b){
      const pen = [[c.x - b.x0, -1, 0], [b.x1 - c.x, 1, 0], [c.z - b.z0, 0, -1], [b.z1 - c.z, 0, 1]].sort((u, w) => u[0] - w[0])[0];
      c.x += pen[1] * (pen[0] + .6); c.z += pen[2] * (pen[0] + .6); c.v *= .9;
    }
    c.x = clamp(c.x, -HALF + 1, SIZE + HALF - 1); c.z = clamp(c.z, -HALF + 1, SIZE + HALF - 1);
  }
  function chaserTick(c, dt){
    c.age += dt; c.repath -= dt;
    const tgt = c.leave ? c.home : (seenNow || !lastSeen) ? { x:player.x, z:player.z } : lastSeen;
    const dp = Math.hypot(player.x - c.x, player.z - c.z);
    let tx, tz;
    if (!c.leave && seenNow && ((dp < 30 && corridor(c.x, c.z, player.x, player.z)) || dp < 12)){ tx = player.x; tz = player.z; c.path = []; }
    else {
      if (c.repath <= 0 || !c.path.length){ c.path = bfs(nearestNode(c.x, c.z), nearestNode(tgt.x, tgt.z), true); c.pk = c.path.length > 1 ? 1 : 0; c.repath = 1.3; }
      while (c.pk < c.path.length - 1 && Math.hypot(c.path[c.pk][0] - c.x, c.path[c.pk][1] - c.z) < 6) c.pk++;
      const q = c.path[c.pk] || [tgt.x, tgt.z]; tx = q[0]; tz = q[1];
      if (c.pk >= c.path.length - 1 && Math.hypot(tx - c.x, tz - c.z) < 8){ tx = tgt.x; tz = tgt.z; }
    }
    const want = Math.atan2(tx - c.x, tz - c.z), da = ((want - c.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    c.h += clamp(da, -c.turn * dt, c.turn * dt);
    // a little rubber band so they keep up, but a fast car on a long straight still gets away
    const boost = !c.leave && dp > 90 ? 1.18 : 1, close = c.leave ? 99 : dp < 4.2 ? 0 : dp < 9 ? Math.max(Math.abs(player.v) + 1.5, 3) : 99;
    const vt = Math.min(c.vmax * boost * (Math.abs(da) > .9 ? .45 : Math.abs(da) > .4 ? .75 : 1), close);
    // slow for traffic right ahead rather than driving through it
    const fx = Math.sin(c.h), fz = Math.cos(c.h); let block = 1;
    for (const o of traffic){ const ox = o.x - c.x, oz = o.z - c.z, a = ox * fx + oz * fz; if (a > 0 && a < 7 && Math.abs(ox * fz - oz * fx) < 1.8){ block = .35; break; } }
    c.v = approach(c.v, vt * block, c.acc * dt);
    c.x += fx * c.v * dt; c.z += fz * c.v * dt; keepOnRoad(c);
    c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.h;
    const u = c.mesh.userData; if (u.wheels) for (const w of u.wheels) w.rotation.x += c.v * dt / (u.wr || .3);
    const blink = Math.floor(worldT * 5 + c.age) % 2 === 0; c.lights[0].visible = blink; c.lights[1].visible = !blink;
    if (c.leave && (dp > 95 || c.age > 30)) removeChaser(c);
  }
  function chaseTick(dt){
    const hs = heatStars();
    seenNow = false;
    for (const c of chasers){ if (c.leave) continue; const d = Math.hypot(player.x - c.x, player.z - c.z); if (d < 20 || (d < 60 && corridor(c.x, c.z, player.x, player.z))){ seenNow = true; break; } }
    if (police && hs > 0 && Math.hypot(player.x - police.ox, player.z - police.oz) < 35) seenNow = true;
    if (seenNow) lastSeen = { x:player.x, z:player.z };
    if (hs > 0){
      const b = blockAt(Math.floor(player.x / P), Math.floor(player.z / P)), inLot = b && b.type === 'lot' && player.x > b.x0 && player.x < b.x1 && player.z > b.z0 && player.z < b.z1;
      if (seenNow) evadeT = Math.max(0, evadeT - dt * 2); else evadeT += dt * (inLot && Math.abs(player.v) < .5 ? 2.6 : 1);
      if (evadeT >= evadeNeed()){
        evadeT = 0; heat = hs - 1; lastSeen = null;
        const live = chasers.filter(c => !c.leave);
        if (heat <= 0){
          heat = 0; scatter(); toast('Police ne peecha chhod diya!', 'good', 2200); bank();
          if (job && job.kind === 'heist' && job.step === 'escape') say('Chhotu', 'Nikal gaye! Ab godown chalo.', 'We made it! Now to the godown.', 2600);
          if (stat('escapes') >= 5) ach('roamghost');
        } else { const c = live[live.length - 1]; if (c){ c.leave = true; c.home = { x:clamp(c.x + (c.x - player.x) * 3, 0, SIZE), z:clamp(c.z + (c.z - player.z) * 3, 0, SIZE) }; } toast('Lost one! ' + '★'.repeat(heatStars()), 'good', 1400); }
      }
    } else evadeT = 0;
    // more police the more wanted you are
    spawnT -= dt; if (chasers.filter(c => !c.leave).length < hs && spawnT <= 0){ spawnChaser(); spawnT = 3.5; }
    for (const c of chasers.slice()) chaserTick(c, dt);
    // busted: a police unit right beside you and you're not getting away
    const walking = Foot.on, near = (player.fy || 0) < 2 && chasers.some(c => !c.leave && Math.hypot(player.x - c.x, player.z - c.z) < (walking ? 7 : 5.5));
    if (near && (walking || Math.abs(player.v) < 1.8) && hs > 0) bustT += dt * (walking ? 1.5 : 1); else bustT = Math.max(0, bustT - dt * 1.5);
    if (bustT > 0){ $('parkMeter').classList.remove('hidden'); $('pmText').textContent = 'GETTING BUSTED! DRIVE!'; $('parkFill').style.width = clamp(bustT / 2.2, 0, 1) * 100 + '%'; }
    else if (!nearPlace || placeHold <= 0) $('parkMeter').classList.add('hidden');
    if (bustT >= 2.2){ bustT = 0; bust(); }
    sirenLoud = 0; for (const c of chasers){ const d = Math.hypot(player.x - c.x, player.z - c.z); sirenLoud = Math.max(sirenLoud, clamp(1 - d / 110, 0, 1)); }
  }
  function copPanel(name, dept, line, sub, items, buttons){
    $('copName').textContent = name; $('copDept').textContent = dept; showCop(line, sub, items, buttons);
    $('police').classList.remove('hidden'); $('parkMeter').classList.add('hidden'); $('rj').classList.remove('show'); state = 'police'; player.v = 0; Sound.skid(0);
  }
  function closePanel(){ $('police').classList.add('hidden'); if (state === 'police') state = 'play'; placeHold = -1.5; }
  function bust(){
    const hs = heatStars(), due = rs().due, run = 350 * Math.max(1, hs), fine = due + run, hadLoot = !!(job && job.kind === 'heist' && job.step === 'escape');
    rs().busted++; persist();
    const done = msg => { heat = 0; evadeT = 0; lastSeen = null; scatter(); if (job && job.kind === 'heist') failJob(hadLoot ? 'The police took the loot.' : null); closePanel(); if (police) police.phase = 'done'; if (msg) toast(msg, 'info', 2200); };
    const pay = n => { const paid = Math.min(n, save.coins), rest = n - paid; save.coins -= paid; fines += paid; rs().due = rest > 0 ? Math.min(9999, rest) : 0; persist(); done(rest > 0 ? 'Short by ' + money(rest) + ': added to your challans' : 'Fine paid. Drive carefully now.'); };
    const items = [];
    if (due) items.push(['Unpaid challans', money(due)]);
    items.push([hs ? `Running from the police (${'★'.repeat(hs)})` : 'Wanted for unpaid challans', money(run)]);
    if (hadLoot) items.push(['Stolen goods', 'Confiscated']);
    if (carry) items.push(['Robbed cash ' + money(carry), 'Confiscated']);
    carry = 0;
    items.push(['Total', money(fine)]);
    Sound.whistle();
    copPanel(pick(COP_NAMES), 'Rang Nagar Police', 'Bas! Gaadi side mein lagao. Bahut bhaag liye.', 'Enough! Pull over. You have run far enough.', items, [
      ['Pay ' + money(fine), () => pay(fine), true],
      ['"Chai-paani le lijiye, sir?"', () => {
        if (Math.random() < .45){ const n = Math.round(fine * .35); copPanel(pick(COP_NAMES), 'Rang Nagar Police', 'Hmm... theek hai. Agli baar nahi chhodunga.', 'Hmm... fine. Not next time.', [['Settled for', money(n)]], [['Okay', () => { save.coins -= Math.min(n, save.coins); persist(); done('Settled. Somehow.'); }, true]]); }
        else copPanel(pick(COP_NAMES), 'Rang Nagar Police', 'Rishwat? Mujhe? Ab dugna bharo!', 'A bribe? To me? Now pay double!', [['Double fine', money(fine * 2)]], [['Pay ' + money(fine * 2), () => pay(fine * 2), true]]);
      }],
    ]);
  }
  // naka hooks: stopping at a naka while wanted means you're caught
  function onNaka(){ if (!active() || stars() === 0) return false; if (police) police.phase = 'done'; bust(); return true; }
  function onChallan(fine, offence){
    rs().due = Math.min(9999, rs().due + fine); persist();
    const o = offence || '';
    heat = Math.min(5.9, heat + (/stop for police/i.test(o) ? 1.3 : /ambulance/i.test(o) ? .8 : !o ? .55 : .35));
    if (heatStars() > 0){ lastSeen = { x:player.x, z:player.z }; spawnT = Math.min(spawnT, 2); }
  }

  // ---------------- places ----------------
  function placeTick(dt){
    nearPlace = null;
    for (const p of places){ p.ring.material.opacity = .35 + Math.sin(worldT * 3) * .15; if (Math.hypot(player.x - p.x, player.z - p.z) < 6) nearPlace = p; }
    if (!nearPlace || Math.abs(player.v) > .8){ placeHold = Math.min(placeHold, 0) + (placeHold < 0 ? dt : 0); if (placeHold > 0) placeHold = 0; return; }
    if (job && job.kind === 'heist' && nearPlace.id === 'godown') return; // the heist handles the godown
    placeHold += dt; if (placeHold < .9) return; placeHold = -99;
    const p = nearPlace, due = rs().due, hs = heatStars();
    if (p.id === 'thana'){
      if (hs > 0) return copPanel('Duty Officer', 'Kotwali Thana', 'Khud aa gaye? Achha kiya. Surrender karoge?', 'You came in yourself? Good. Surrender?', [['Your heat', '★'.repeat(hs)], ['Pending challans', money(due)]], [['Surrender', () => { bust(); }, true], ['Leave', closePanel]]);
      if (!due) return copPanel('Duty Officer', 'Kotwali Thana', 'Koi challan pending nahi hai. Shabash!', 'No pending challans. Well done!', [['Record', 'Clean', true]], [['Dhanyavaad', closePanel, true]]);
      const can = Math.min(due, save.coins);
      return copPanel('Duty Officer', 'Kotwali Thana', 'Challan bharne aaye ho? Achhi baat hai.', 'Here to pay your challans? Good.', [['Pending challans', money(due)], ['In your wallet', money(save.coins), true]],
        [[can >= due ? 'Pay all ' + money(due) : can > 0 ? 'Pay ' + money(can) + ' now' : 'No money: do some jobs first', () => { if (can <= 0) return closePanel(); save.coins -= can; rs().due -= can; fines += can; rs().rep++; persist(); Sound.chime(); closePanel(); toast(rs().due ? 'Paid ' + money(can) + '. Still due ' + money(rs().due) : 'All challans cleared!', 'good', 2200); if (!rs().due) ach('roamclean'); }, true], ['Later', closePanel]]);
    }
    if (p.id === 'garage'){
      if (Foot.on) return;
      const close = chasers.some(c => !c.leave && Math.hypot(c.x - player.x, c.z - player.z) < 35), cost = 250 * hs, fix = Math.round(damage * 4), btn = [];
      if (hs > 0 && !close) btn.push(['Repaint + new plates ' + money(cost), () => { if (save.coins < cost) return toast('Not enough money', 'bad', 1400); save.coins -= cost; heat = 0; evadeT = 0; lastSeen = null; scatter(); persist(); closePanel(); Sound.chime(); toast('New colour, new plates. The police lost you!', 'good', 2200); setTimeout(bank, 1200); }, true]);
      if (damage > 5) btn.push(['Repair ' + money(fix), () => { if (save.coins < fix) return toast('Not enough money', 'bad', 1400); save.coins -= fix; damage = 0; persist(); closePanel(); Sound.chime(); toast('Good as new (almost)', 'good', 1600); }, !btn.length]);
      btn.push(['Leave', closePanel, !btn.length]);
      return copPanel('Pappu Mechanic', 'Jugaad Garage', close ? 'Arre, police peeche hai! Pehle unko hatao, phir aana.' : hs > 0 ? 'Rang badal dete hain. Koi nahi pehchanega.' : 'Kya karna hai, boss?', close ? 'The police are right behind you! Lose them first.' : hs > 0 ? 'We change the colour. Nobody will recognise you.' : 'What do you need, boss?', [['Damage', Math.round(damage) + '%', damage < 5], ['Heat', hs ? '★'.repeat(hs) : 'None', !hs]], btn);
    }
    if (p.id === 'godown') return copPanel('Pappu Bhai', "Pappu Bhai's Godown", 'Kaam chahiye? Bol, ek kaam hai mere paas.', 'Want work? Say the word, I have a job.', [['Jobs done for me', String(rs().heists), true], ['Reputation', rs().rep >= 0 ? 'Shareef (+' + rs().rep + ')' : 'Badnaam (' + rs().rep + ')']], [['Give me a job', () => { closePanel(); if (!job) showOffer(makeOffer('heist')); }, true], ['Bye', closePanel]]);
  }

  // ---------------- lifecycle ----------------
  function levelStart(Lv){
    ui(); if (!places.length && INDIA) buildPlaces();
    on = !!Lv.roam; document.body.classList.toggle('roaming', on); carry = 0; Foot.reset(on); heat = 0; evadeT = 0; lastSeen = null; bustT = 0; spawnT = 2; clearChasers(); job = null; offer = null; nextOffer = 240; quietT = 40; menuOpen = false; metroRun = null; placeHold = 0;
    card.classList.add('hidden'); card.dataset.abandon = ''; card.dataset.menu = ''; bar.classList.toggle('hidden', !on); phoneBtn.classList.toggle('hidden', !on);
    showPlaces(on);
    if (on){ goals = []; gi = 0; }
  }
  function update(dt){
    if (!active()) return;
    askCool -= dt; if (state === 'play') quietT -= dt;
    if (menuOpen && state !== 'play') closeMenu();
    if (offer){ offerT -= dt; if (offerT <= 0){ card.classList.add('hidden'); if (offer.metro){ metroRun = null; setGoal(null); } offer = null; } }
    // a rare cold call: only after a long idle stretch, and only if nothing else is going on
    else if (!job && !metroRun && card.dataset.abandon !== '1'){ nextOffer -= dt; if (nextOffer <= 0 && mayInterrupt()){ nextOffer = 240 + Math.random() * 120; interrupted(); showOffer(makeOffer()); } }
    if (job) nextOffer = Math.max(nextOffer, 180);
    jobTick(dt); chaseTick(dt); placeTick(dt);
    renderBar();
  }
  function frame(){ if (active() && (chasers.length || sirenLoud > 0)) setSiren(state === 'paused' || state === 'police' ? 0 : sirenLoud); }
  function hud(){
    if (!active()) return;
    if (job){
      const g = goals[0], d = g ? Math.round(Math.hypot(g.x - player.x, g.z - player.z)) : 0;
      let t = job.label + ` · ${d} m`;
      if (job.kind === 'heist' && job.step === 'target' && job.waitT > 0) t = `The boys are inside… ${Math.max(0, Math.ceil(job.h.wait - job.waitT))}s · keep the car here`;
      $('mObj').textContent = t;
      const timed = job.kind !== 'heist' && job.step === 'b';
      $('timer').classList.toggle('hidden', !timed); if (timed){ $('timer').textContent = fmt(Math.max(0, job.t)); $('timer').classList.toggle('low', job.t < 15); }
    } else if (metroRun && !heatStars()){
      $('mObj').textContent = `Metro run: drive to ${metroRun.name} station, stop by the kiosk and press G · ${Math.round(Math.hypot(metroRun.rent.x - player.x, metroRun.rent.z - player.z))} m`;
      $('timer').classList.add('hidden');
    } else {
      $('mObj').textContent = carry && heatStars() ? `Lose the police to keep the ${money(carry)}: get to your car, get out of sight, or repaint at the Jugaad Garage (G)` : heatStars() ? 'Lose the police: get out of sight, hide in a parking lot, or repaint at the Jugaad Garage (G)' : rs().due ? 'Pay your challans at the thana (P) · press J for jobs' : 'Drive anywhere · press J for jobs · stop and press F to get out (₹ shops can be robbed)';
      $('timer').classList.add('hidden');
    }
  }
  function drawMap(c){
    if (!active()) return;
    for (const p of places){ c.fillStyle = p.map; c.fillRect(p.x - 7, p.z - 7, 14, 14); c.save(); c.translate(p.x, p.z); c.rotate(-(player.h - Math.PI)); c.fillStyle = '#fff'; c.font = '700 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.label, 0, 1); c.restore(); }
    for (const ch of chasers){ c.fillStyle = Math.floor(worldT * 4) % 2 ? '#ff3030' : '#3060ff'; c.beginPath(); c.arc(ch.x, ch.z, 4.2, 0, 7); c.fill(); }
  }
  // hold-ups (onfoot.js): someone calls the police as soon as you pull the gun; the cash is yours once you lose them
  function notice(){ heat = Math.max(heat, 1.05); lastSeen = { x:player.x, z:player.z }; spawnT = Math.max(spawnT, 3.5); }
  function alarm(st, amt, where){
    heat = Math.max(heat, st + .35); carry += amt; evadeT = 0; lastSeen = { x:player.x, z:player.z }; spawnT = Math.min(spawnT, 1.2);
    showRj([`Breaking news: ${where} looted! Police say the thief ran off on foot.`, '']);
  }
  function bank(){
    if (!carry) return; const n = carry; carry = 0;
    save.coins += n; rs().robs = (rs().robs || 0) + 1; rs().rep -= 1; rs().earned += n; persist(); Sound.chime();
    toast(`Clean getaway! The ${money(n)} is yours`, 'good', 2600); ach('roamloot');
  }
  function wreck(){
    if (heatStars() > 0){ damage = 60; return bust(); }
    const fee = Math.min(save.coins, 250); save.coins -= fee; damage = 40; player.v = 0; persist(); cam.shake = .4;
    toast('Car wrecked! A roadside mechanic patched it up · −' + money(fee), 'bad', 2600);
    say('Mistri', 'Jugaad laga diya hai. Garage pe dikha dena.', "It's held together with jugaad. Get it checked at the garage.", 3000);
  }
  function leave(){ on = false; carry = 0; Foot.reset(false); document.body.classList.remove('roaming'); clearChasers(); menuOpen = false; metroRun = null; if (card) card.classList.add('hidden'); if (bar) bar.classList.add('hidden'); if (phoneBtn) phoneBtn.classList.add('hidden'); showPlaces(false); setSiren(0); }
  addEventListener('keydown', e => {
    if (!active() || e.repeat || state !== 'play') return;
    if (e.code === 'KeyJ') phone();
    if (menuOpen){ const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0) choose(MENU[n].k); else if (e.code === 'KeyN' || e.code === 'Escape') closeMenu(); return; }
    if (offer || card.dataset.abandon === '1'){ if (e.code === 'KeyY') answer(true); if (e.code === 'KeyN') answer(false); }
  });
  return { _bank:() => bank(), offerMetro, chased:() => active() && heatStars() > 0, mayInterrupt, interrupted, get busy(){ return menuOpen || !!offer; }, hasJob:() => !!job, notice, alarm, loot:() => carry, wreck, siren:() => active() ? sirenLoud : 0, active, levelStart, update, frame, hud, drawMap, leave, onChallan, onNaka, obs, stars, rs, _debug:() => ({ heat, chasers:chasers.length, job, evadeT, seenNow, places, offer }) , _heat:v => { heat = v; } };
})();
$('bRoam').onclick = () => { Sound.init(); if (ROAM_LEVEL >= 0) startLevel(ROAM_LEVEL); };
