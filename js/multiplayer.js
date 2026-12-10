'use strict';
// Metro Drive · Play with friends.
// Messages travel through free public MQTT brokers over secure WebSockets (no backend of our own). That works on
// mobile data, office Wi-Fi and other networks where direct WebRTC connections fail. The host listens on every
// broker it can reach; a guest uses the first broker where the host answers.
// The person who creates the room is the host: guests send their position to the host, and the host
// relays everyone's position to everyone else. Everyone plays in the host's city.
const MP = (() => {
  const MAX = 6, ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const COLORS = ['#ff5d5d', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8', '#ff9e5e'];
  const api = { active:false, isHost:false, slot:0, obstacles:[] };
  const conns = new Map(), remotes = new Map();
  let net = null, hostConn = null, code = '', myId = '', mode = 'race', roster = [], standings = [];
  let rewarded = false, sendT = 0, joinTimer = 0, colorIdx = 1, leaving = false, myName = '';
  // Cow Tag: the host decides who carries the cow and keeps everyone's carrying time
  let itId = null, itTimes = {}, lastTag = 0, cowHat = null, itSendT = 0;
  const HAT_Y = { car:1.5, auto:1.9, bike:1.75, bus:3.3 };
  const isTag = () => !!(LEVELS[curLevel] && LEVELS[curLevel].tag);
  try { myName = localStorage.getItem('metrodrive.name') || ''; } catch(e) {}

  const el = id => document.getElementById(id);
  const clean = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Driver';
  const saveName = () => { try { localStorage.setItem('metrodrive.name', myName); } catch(e) {} };
  const link = () => location.origin + location.pathname + '?room=' + code;
  const raceTime = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
  function status(t, bad){ const s = el('mpStatus'); s.textContent = t || ''; s.classList.toggle('bad', !!bad); }
  const NO_NET = "Couldn't reach the multiplayer servers. Check your internet and try again.";
  function haveLib(){ if (typeof mqtt === 'undefined'){ status('Multiplayer could not load. Check your connection and reload the page.', true); return false; } return true; }

  // ---------------- transport ----------------
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const TOPIC = c => 'metrodrive/v2/' + c + '/';
  const rid = n => Array.from({ length:n }, () => ALPH[Math.random() * ALPH.length | 0]).join('');
  const enc = m => JSON.stringify(m);
  const dec = b => { try { const m = JSON.parse(typeof b === 'string' ? b : new TextDecoder().decode(b)); return m && typeof m === 'object' && !Array.isArray(m) ? m : null; } catch(e){ return null; } };
  const qos = m => m.t === 's' || m.t === 'p' || m.t === 'hb' ? 0 : 1;
  const GONE_MS = 8000, SILENT_MS = 45000;
  const mqConnect = (url, will) => mqtt.connect(url, { clientId:'md_' + rid(12), clean:true, keepalive:20, connectTimeout:7000, reconnectPeriod:2500, will });
  // a connection object with the same shape the game used with PeerJS: send, on('open' | 'data' | 'close'), close
  function makeConn(id, sendFn, onClose){
    const h = {}, c = { peer:id, open:false, closed:false, seen:performance.now(), goneT:0,
      on(e, f){ (h[e] = h[e] || []).push(f); return c; },
      emit(e, a){ for (const f of h[e] || []) f(a); },
      send(m){ if (c.open) try { sendFn(m); } catch(e) {} },
      close(){ if (c.closed) return; c.closed = true; const was = c.open; c.open = false; if (onClose) try { onClose(); } catch(e) {} if (was) c.emit('close'); } };
    return c;
  }
  // timed out: nothing heard for a long while, or the broker said the other side dropped and it never came back
  const silent = (c, now) => now - c.seen > SILENT_MS || (c.goneT && c.seen < c.goneT && now - c.goneT > GONE_MS);
  function hostNet(T, onReady, onConn, onFail){
    const clients = [], guests = new Map(); let ready = false, dead = false;
    const failT = setTimeout(() => { if (!ready && !dead) onFail(); }, 16000);
    for (const url of BROKERS){
      let cl; try { cl = mqConnect(url, { topic:T + 'all', payload:enc({ t:'gone' }), qos:1 }); } catch(e){ continue; }
      clients.push(cl);
      cl.on('error', () => {});
      cl.on('connect', () => { if (dead) return; cl.subscribe(T + 'h', { qos:1 }); if (!ready){ ready = true; clearTimeout(failT); onReady(); } });
      cl.on('message', (top, buf) => {
        if (dead) return;
        const m = dec(buf); if (!m || typeof m.f !== 'string' || !/^[A-Z0-9]{6,16}$/.test(m.f)) return;
        if (m.t === 'knock'){ cl.publish(T + 'g/' + m.f, enc({ t:'ack' }), { qos:1 }); return; }
        let g = guests.get(m.f);
        if (m.t === 'bye'){ if (g) g.close(); return; }
        if (!g){
          if (m.t !== 'hi') return;
          // everything the host sends goes on the one 'all' topic (direct messages carry `to`), so guests get it in order
          g = makeConn(m.f, x => cl.publish(T + 'all', enc(Object.assign({ to:m.f }, x)), { qos:qos(x) }), () => { guests.delete(m.f); if (!dead) cl.publish(T + 'all', enc({ t:'bye', to:m.f }), { qos:1 }); });
          g.cl = cl; guests.set(m.f, g); onConn(g); g.open = true; g.emit('open');
          if (!g.open) return;
        }
        g.seen = performance.now();
        if (m.t === 'gone'){ g.goneT = g.seen; g.seen -= 1; return; }
        if (m.t !== 'hb') g.emit('data', m);
      });
    }
    // timers keep running in a background tab (unlike the game loop), so a host who switches apps to share the code stays in the room
    const iv = setInterval(() => {
      if (dead) return; const now = performance.now();
      for (const g of [...guests.values()]) if (silent(g, now)) g.close();
      nt.broadcast({ t:'hb' });
    }, 3000);
    const used = () => new Set([...guests.values()].filter(g => g.open).map(g => g.cl));
    const nt = {
      broadcast(m, except){ const s = enc(except ? Object.assign({ x:except }, m) : m), o = { qos:qos(m) }; for (const cl of used()) cl.publish(T + 'all', s, o); },
      destroy(){
        if (dead) return;
        for (const cl of used()) try { cl.publish(T + 'all', enc({ t:'bye' }), { qos:1 }); } catch(e) {}
        dead = true; clearTimeout(failT); clearInterval(iv);
        for (const g of [...guests.values()]) g.close();
        for (const cl of clients) setTimeout(() => { try { cl.end(true); } catch(e) {} }, 250);
      },
    };
    return nt;
  }
  function guestNet(T, onFail){
    const me = rid(10); let cl = null, i = 0, dead = false, reached = false, iv = 0;
    const conn = makeConn('host', m => cl.publish(T + 'h', enc(Object.assign({}, m, { f:me })), { qos:qos(m) }), () => {
      dead = true; clearInterval(iv);
      for (const c of tried) try { if (c === cl) c.publish(T + 'h', enc({ t:'bye', f:me }), { qos:0 }); setTimeout(() => { try { c.end(true); } catch(e) {} }, 250); } catch(e) {}
    });
    const tried = [];
    function next(){
      if (dead || conn.open) return;
      if (i >= BROKERS.length){ dead = true; for (const c of tried) try { c.end(true); } catch(e) {} onFail(reached ? 'noroom' : 'net'); return; }
      let c; try { c = mqConnect(BROKERS[i++], { topic:T + 'h', payload:enc({ t:'gone', f:me }), qos:1 }); } catch(e){ next(); return; }
      tried.push(c);
      let knocked = false;
      // no answer from the host on this broker within 7 s: try the next one
      const giveUp = setTimeout(() => { if (!conn.open && !dead){ try { c.end(true); } catch(e) {} next(); } }, 7000);
      c.on('error', () => {});
      c.on('connect', () => {
        if (dead) return; reached = true;
        c.subscribe([T + 'g/' + me, T + 'all'], { qos:1 }, () => { if (!knocked || !conn.open){ knocked = true; c.publish(T + 'h', enc({ t:'knock', f:me }), { qos:1 }); } });
      });
      c.on('message', (top, buf) => {
        if (dead) return; const m = dec(buf); if (!m) return;
        if (!conn.open){
          if (m.t !== 'ack' || top !== T + 'g/' + me) return;
          clearTimeout(giveUp); cl = c; conn.open = true; conn.seen = performance.now();
          for (const o of tried) if (o !== c) try { o.end(true); } catch(e) {}
          iv = setInterval(() => { if (!conn.open) return; if (silent(conn, performance.now())) conn.close(); else conn.send({ t:'hb' }); }, 3000);
          conn.emit('open'); return;
        }
        if (c !== cl || (m.x && m.x === me) || (m.to && m.to !== me)) return;
        conn.seen = performance.now();
        if (m.t === 'bye'){ conn.byHost = true; conn.close(); return; }
        if (m.t === 'gone'){ conn.goneT = conn.seen; conn.seen -= 1; return; }
        if (m.t !== 'hb' && m.t !== 'ack') conn.emit('data', m);
      });
    }
    next();
    return conn;
  }

  // ---------------- lobby UI ----------------
  function show(){ el('mp').classList.remove('hidden'); el('mpName').value = myName; render(); }
  function hide(){ el('mp').classList.add('hidden'); }
  function render(){
    el('mpStart').classList.toggle('hidden', api.active); el('mpRoom').classList.toggle('hidden', !api.active);
    if (!api.active) return;
    el('mpCodeShow').textContent = code; el('mpLink').value = link();
    el('mpRoster').innerHTML = roster.map(p => `<li><i style="background:${p.color}"></i><span>${escHtml(p.name)}${p.id === myId ? ' (you)' : ''}</span><small>${p.id === 'host' ? 'HOST · ' : ''}${escHtml(carById(p.car).name)}</small></li>`).join('');
    el('mpHostCtl').classList.toggle('hidden', !api.isHost); el('mpWait').classList.toggle('hidden', api.isHost);
    document.querySelectorAll('#mpHostCtl .mode').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    renderStand();
  }
  function renderStand(){
    const title = isTag() ? 'COW TAG · TIME WITH THE COW' : 'RACE RESULTS';
    const html = standings.length ? `<h3>${title}</h3><ol>${standings.map(s => `<li>${escHtml(s.name)} · ${raceTime(s.time)}</li>`).join('')}</ol>` : '';
    el('mpStand').innerHTML = html;
    el('rStand').innerHTML = api.active && LEVELS[curLevel] && (LEVELS[curLevel].race || LEVELS[curLevel].tag) ? (html || `<h3>${title}</h3><p>Waiting for the results…</p>`) : '';
  }

  // ---------------- host side ----------------
  function create(){
    if (!haveLib()) return;
    myName = clean(el('mpName').value); saveName(); teardown();
    code = rid(5);
    status('Creating room…');
    const mine = net = hostNet(TOPIC(code), () => {
      if (net !== mine) return;
      api.active = true; api.isHost = true; myId = 'host'; colorIdx = 1; standings = [];
      roster = [{ id:'host', name:clean(myName), car:save.car, paint:save.paint, color:COLORS[0] }];
      status('Room ready. Send your friends the code or the link.'); render();
    }, accept, () => { if (net !== mine) return; status(NO_NET, true); teardown(); });
  }
  function accept(c){
    c.on('open', () => { if (conns.size >= MAX - 1){ c.send({ t:'full' }); setTimeout(() => c.close(), 400); return; } conns.set(c.peer, c); });
    c.on('data', d => onHostData(c, d));
    c.on('close', () => {
      if (leaving) return;
      const p = roster.find(q => q.id === c.peer);
      conns.delete(c.peer); roster = roster.filter(q => q.id !== c.peer); drop(c.peer); pushRoster(); render();
      if (p) toast(p.name + ' left the room', 'info', 1600);
    });
  }
  function broadcast(m, except){ if (net) net.broadcast(m, except); }
  function pushRoster(){ if (api.isHost) broadcast({ t:'roster', roster, mode, city:CITY }); }
  function onHostData(c, d){
    if (!d || typeof d !== 'object') return;
    if (d.t === 'hi'){
      if (!conns.has(c.peer)) return;
      const p = { id:c.peer, name:clean(d.name), car:CARS.some(x => x.id === d.car) ? d.car : 'rusty', paint:(d.paint | 0) % PAINTS.length, color:COLORS[colorIdx++ % COLORS.length] };
      roster = roster.filter(q => q.id !== p.id).concat(p);
      c.send({ t:'welcome', id:c.peer, city:CITY, code }); pushRoster(); render();
      toast(p.name + ' joined the room', 'good', 1600);
    } else if (d.t === 's'){ broadcast(Object.assign({}, d, { t:'p', id:c.peer }), c.peer); apply(c.peer, d); }
    else if (d.t === 'horn'){ broadcast({ t:'horn', id:c.peer }, c.peer); horn(c.peer); }
    else if (d.t === 'fin'){ record(c.peer, +d.time || 0); }
    else if (d.t === 'tag'){ if (c.peer === itId) setIt(String(d.target)); }
  }
  function setIt(id){
    if (!api.isHost || !roster.some(p => p.id === id)) return;
    if (itId && itId !== id && performance.now() - lastTag < 2500) return;
    broadcast({ t:'it', id }); onIt(id);
  }
  function onIt(id){
    itId = id; lastTag = performance.now(); placeHat();
    const p = roster.find(q => q.id === id);
    if (state === 'play' || state === 'countdown') toast(id === myId ? 'You have the cow! Bump someone to pass it on' : (p ? p.name : 'Someone') + ' has the cow!', id === myId ? 'bad' : 'info', 1800);
  }
  function placeHat(){
    if (!cowHat) cowHat = Desi.makeCowHat();
    if (cowHat.parent) cowHat.parent.remove(cowHat);
    if (!isTag() || !itId) return;
    const mine = itId === myId, r = remotes.get(itId), mesh = mine ? player.mesh : r && r.mesh; if (!mesh) return;
    mesh.add(cowHat); cowHat.position.set(0, HAT_Y[mine ? player.kind : r.kind] || 1.6, -.2);
  }
  function record(id, time){
    if (standings.some(s => s.id === id)) return;
    const p = roster.find(q => q.id === id);
    standings.push({ id, name:p ? p.name : 'Driver', time }); standings.sort((a, b) => a.time - b.time);
    broadcast({ t:'stand', list:standings }); onStand();
  }
  function go(){
    if (!api.isHost) return;
    standings = []; rewarded = false;
    const level = { race:RACE_LEVEL, free:FREE_LEVEL, tag:TAG_LEVEL, autorace:AUTORACE_LEVEL }[mode] ?? RACE_LEVEL; let slot = 1;
    for (const c of conns.values()) if (c.open) c.send({ t:'start', mode, level, slot:slot++ });
    pushRoster(); begin({ mode, level, slot:0 });
    if (mode === 'tag'){ itId = null; itTimes = {}; setIt(roster[Math.random() * roster.length | 0].id); }
  }

  // ---------------- guest side ----------------
  function join(raw){
    if (!haveLib()) return;
    const want = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (want.length !== 5){ status('Room codes have 5 letters and numbers.', true); return; }
    myName = clean(el('mpName').value || myName); saveName(); teardown(); code = want;
    status('Joining room ' + code + '…');
    const hc = hostConn = guestNet(TOPIC(code), why => {
      if (hostConn !== hc || api.active) return; clearTimeout(joinTimer);
      status(why === 'noroom' ? 'No open room with that code. Check the code, and make sure the host still has the room open.' : NO_NET, true); teardown();
    });
    hc.on('open', () => { status('Found the room. Saying hello…'); hc.send({ t:'hi', name:myName, car:save.car, paint:save.paint }); });
    hc.on('data', onGuestData);
    hc.on('close', () => { if (leaving || hostConn !== hc || hc.full) return; const was = api.active; leave(true); status(hc.byHost ? 'The room was closed by the host.' : was ? 'Lost the connection to the host.' : "Couldn't join that room.", true); if (was) toast(hc.byHost ? 'The host closed the room' : 'Disconnected from the room', 'bad', 2200); });
    clearTimeout(joinTimer);
    joinTimer = setTimeout(() => { if (!api.active && hostConn === hc){ status("Couldn't reach that room. Make sure the host still has it open.", true); teardown(); } }, 32000);
  }
  function onGuestData(d){
    if (!d || typeof d !== 'object') return;
    if (d.t === 'welcome'){
      clearTimeout(joinTimer);
      if (d.city !== CITY){ save.city = d.city; persist(); status('Switching to the host’s city…'); leaving = true; location.href = location.pathname + '?room=' + code + '&auto=1'; return; }
      api.active = true; api.isHost = false; myId = d.id; status('Connected. Waiting for the host to start.'); render();
    } else if (d.t === 'roster'){
      roster = d.roster || []; mode = d.mode || 'race';
      for (const id of [...remotes.keys()]) if (!roster.some(p => p.id === id)) drop(id);
      render();
    } else if (d.t === 'p'){ if (d.id !== myId) apply(d.id, d); }
    else if (d.t === 'horn'){ if (d.id !== myId) horn(d.id); }
    else if (d.t === 'start'){ standings = []; rewarded = false; begin(d); }
    else if (d.t === 'stand'){ standings = d.list || []; onStand(); }
    else if (d.t === 'full'){ if (hostConn) hostConn.full = true; clearTimeout(joinTimer); status('That room is full (6 drivers).', true); }
    else if (d.t === 'it'){ onIt(String(d.id)); }
    else if (d.t === 'itT'){ itTimes = d.times || {}; }
  }

  // ---------------- shared ----------------
  function send(m){
    if (api.isHost) broadcast(Object.assign({}, m, { t:m.t === 's' ? 'p' : m.t, id:'host' }));
    else if (hostConn && hostConn.open) hostConn.send(m);
  }
  function begin(d){
    mode = d.mode; api.slot = d.slot | 0; hide(); itId = null; itTimes = {}; startLevel(d.level);
    toast({ race:'Race! First through all 4 checkpoints wins', autorace:'Auto race! Everyone in an auto, 4 checkpoints', tag:'Cow Tag! Bump a friend to pass the cow', free:'Free drive with your friends' }[d.mode] || 'Go!', 'info', 2400);
  }
  function onStand(){
    render(); renderStand();
    const i = standings.findIndex(s => s.id === myId);
    if (i >= 0 && !rewarded){
      rewarded = true; const bonus = [150, 80, 40][i] || 20; save.coins += bonus; persist();
      if (i === 0 && isTag()) Desi.ach('tag');
      toast((['1st', '2nd', '3rd'][i] || 'Finished') + ' place! +' + money(bonus), 'good', 2600);
    }
  }
  function roundRect(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function nameTag(name, color){
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.font = '700 28px "Chakra Petch", system-ui, sans-serif';
    const w = Math.min(248, g.measureText(name).width + 46), x0 = (256 - w) / 2;
    g.fillStyle = 'rgba(10,14,20,.75)'; roundRect(g, x0, 8, w, 48, 14); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(x0 + 19, 32, 7, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(name, x0 + 33, 33);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, transparent:true, depthWrite:false, toneMapped:false }));
    s.scale.set(3.4, .85, 1); s.renderOrder = 6; return s;
  }
  function buildMesh(d, p){
    const C = carById(d.car), pt = PAINTS[d.paint] || PAINTS[0], kind = d.veh || C.vehicle || 'car';
    let mesh, half, offs, cr;
    const real = kind === 'car' && C.model ? CarModels.make(C.model, { color:pt.hex, metal:pt.metal, roof:pt.roof, rusty:C.rusty }) : null;
    if (C.model && !real) CarModels.load(C.model);
    if (real){ mesh = real; half = real.userData.half; offs = [-half * .6, 0, half * .6]; cr = CR; }
    else if (kind === 'car'){ mesh = makeCar({ body:C.body, color:pt.hex, metal:pt.metal, kind:'traffic', rusty:C.rusty, roof:pt.roof, art:pt.art }); half = BODY[C.body].len / 2; offs = OFFS; cr = CR; }
    else { mesh = makeVehicle(kind, { color:pt.hex, roadways:true, top:pt.roof, art:pt.art }); const u = mesh.userData; half = u.half; offs = u.offs; cr = u.cr; }
    const tag = nameTag(p ? p.name : 'Friend', p ? p.color : '#ffffff'); tag.position.y = kind === 'bus' ? 4.4 : kind === 'bike' ? 2.4 : 2.7; mesh.add(tag);
    return { mesh, half, offs, cr, kind, color:p ? p.color : '#ffffff', v:0 };
  }
  function apply(id, d){
    let r = remotes.get(id);
    if (typeof d.x !== 'number'){ if (r) r.lvl = d.lvl; return; }
    const mdl = carById(d.car).model, key = d.car + '/' + d.paint + '/' + (d.veh || '') + (mdl && CarModels.isReady(mdl) ? '/3d' : '');
    if (!r || r.key !== key){
      if (r) scene.remove(r.mesh);
      r = Object.assign(buildMesh(d, roster.find(q => q.id === id)), { id, key, x:d.x, z:d.z, h:d.h, remoteId:id });
      remotes.set(id, r); scene.add(r.mesh);
    }
    r.tx = d.x; r.tz = d.z; r.th = d.h; r.v = d.v || 0; r.steer = d.st || 0; r.braking = !!d.b; r.lvl = d.lvl; r.seen = performance.now();
  }
  function drop(id){ const r = remotes.get(id); if (r){ scene.remove(r.mesh); remotes.delete(id); } }
  function horn(id){
    const r = remotes.get(id); if (!r || !r.mesh.visible) return;
    Sound.honk(r.kind, clamp(1 - Math.hypot(r.x - player.x, r.z - player.z) / 90, .1, 1));
  }
  function update(dt){
    if (!api.active) return;
    const inGame = state === 'play' || state === 'countdown' || state === 'result' || state === 'police' || state === 'paused';
    sendT -= dt;
    if (sendT <= 0){
      sendT = inGame ? .1 : 1;
      if (inGame){
        const p = player, L = LEVELS[curLevel];
        send({ t:'s', x:+p.x.toFixed(2), z:+p.z.toFixed(2), h:+p.h.toFixed(3), v:+p.v.toFixed(2), st:+(p.steerVis || 0).toFixed(2), b:p.braking ? 1 : 0, car:save.car, paint:save.paint, veh:L.vehicle || '', lvl:curLevel });
      } else send({ t:'s', lvl:-1 });
    }
    const now = performance.now(), obs = [], k = 1 - Math.pow(.0005, dt);
    for (const r of remotes.values()){
      const vis = inGame && r.lvl === curLevel && now - r.seen < 4000;
      r.mesh.visible = vis; if (!vis) continue;
      const lead = r.v * .1, tx = r.tx + Math.sin(r.th) * lead, tz = r.tz + Math.cos(r.th) * lead;
      if (Math.hypot(tx - r.x, tz - r.z) > 25){ r.x = tx; r.z = tz; r.h = r.th; }
      r.x += (tx - r.x) * k; r.z += (tz - r.z) * k;
      r.h += (((r.th - r.h) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * k;
      syncCar(r, dt, r.steer); obs.push(r);
    }
    api.obstacles = obs;
    if (isTag()){
      if (itId && cowHat && !cowHat.parent) placeHat();
      if (api.isHost && state === 'play' && itId){ itTimes[itId] = (itTimes[itId] || 0) + dt; itSendT -= dt; if (itSendT <= 0){ itSendT = 1; broadcast({ t:'itT', times:itTimes }); } }
    } else if (cowHat && cowHat.parent) cowHat.parent.remove(cowHat);
  }
  function drawMap(c){
    if (!api.active) return;
    for (const r of remotes.values()) if (r.mesh.visible){ c.fillStyle = r.color; c.beginPath(); c.arc(r.x, r.z, 4.2, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
  }
  function teardown(){
    leaving = true;
    for (const c of conns.values()) try { c.close(); } catch(e) {}
    conns.clear();
    if (hostConn) try { hostConn.close(); } catch(e) {}
    hostConn = null;
    if (net) try { net.destroy(); } catch(e) {}
    net = null;
    for (const id of [...remotes.keys()]) drop(id);
    api.obstacles = []; leaving = false;
  }
  function leave(fromClose){
    const was = api.active, L = LEVELS[curLevel];
    teardown(); api.active = false; api.isHost = false; roster = []; standings = []; myId = ''; code = ''; itId = null; if (cowHat && cowHat.parent) cowHat.parent.remove(cowHat);
    render();
    if (was && L && (L.race || L.free || L.tag) && state !== 'menu' && state !== 'shop') openMenu();
    if (!fromClose) status('You left the room.');
  }
  function init(){
    el('mpCreate').onclick = create;
    el('mpJoin').onclick = () => join(el('mpCode').value);
    el('mpCode').addEventListener('keydown', e => { if (e.key === 'Enter') join(el('mpCode').value); });
    el('mpClose').onclick = hide;
    el('mpLeave').onclick = () => leave(false);
    el('mpGo').onclick = go;
    el('mpCopy').onclick = async () => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches){ try { await navigator.share({ title:'Metro Drive', text:'Join my Metro Drive room ' + code, url:link() }); return; } catch(e) {} }
      try { await navigator.clipboard.writeText(link()); status('Link copied. Send it to your friends.'); }
      catch(e){ el('mpLink').select(); status('Select the link and copy it.'); }
    };
    document.querySelectorAll('#mpHostCtl .mode').forEach(b => b.onclick = () => { mode = b.dataset.mode; pushRoster(); render(); });
    el('mpName').addEventListener('change', () => { myName = clean(el('mpName').value); saveName(); });
    const q = new URLSearchParams(location.search), room = q.get('room');
    if (room){
      history.replaceState(null, '', location.pathname);
      show(); el('mpCode').value = room.toUpperCase().slice(0, 5);
      if (q.get('auto') === '1' && myName) join(room);
      else status('Enter your name and tap Join to enter room ' + room.toUpperCase().slice(0, 5) + '.');
    }
    addEventListener('beforeunload', teardown);
  }
  return Object.assign(api, {
    init, update, drawMap, open:show, showLobby:show,
    horn(){ if (api.active) send({ t:'horn' }); },
    count(){ return api.active ? Math.max(1, roster.length) : 1; },
    bump(id){
      if (!api.active || !isTag() || itId !== myId || state !== 'play' || performance.now() - lastTag < 2500) return;
      if (api.isHost) setIt(id); else { lastTag = performance.now(); send({ t:'tag', target:id }); }
    },
    tagText(){
      const p = roster.find(q => q.id === itId), mine = (itTimes[myId] || 0).toFixed(1);
      return (itId === myId ? 'YOU HAVE THE COW! Bump a friend to pass it' : (p ? p.name : 'Someone') + ' has the cow · keep away!') + ' · your time with it ' + mine + ' s';
    },
    onResult(ok, L){
      if (!api.active) return;
      if (L.tag){
        if (api.isHost){ standings = roster.map(p => ({ id:p.id, name:p.name, time:itTimes[p.id] || 0 })).sort((a, b) => a.time - b.time); broadcast({ t:'stand', list:standings }); onStand(); }
        renderStand(); return;
      }
      if (!L.race) return;
      if (ok){ const t = L.time - timeLeft; if (api.isHost) record('host', t); else send({ t:'fin', time:t }); }
      renderStand();
    },
  });
})();
