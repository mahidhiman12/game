'use strict';
// Metro Drive · Real 3D car models (glTF / GLB files in assets/models).
// =====================================================================
// Each model is loaded once, turned to face +z, scaled to the real car's length, stood on its wheels, its wheels
// rigged to spin (and the front ones to steer) like the drawn cars' wheels, and its other parts merged by material
// so a street full of them stays cheap to draw. make() clones it with the paint swapped in. makeCar() (cars.js)
// hands traffic, parked cars and the like over to these once they've loaded; until then the drawn cars are used.
// =====================================================================
const CarModels = (() => {
  // len: the real car's length in metres. paint / paint2: materials that take the paint and the second (roof) colour
  // (null: keep the model's own paint). wheels: front-left, front-right, rear-left, rear-right node names, or 'auto'
  // to find them by shape (then face: which way the nose points before turning, 1 = +z / -1 = -z along the long side,
  // or 'x' / '-x'). still: wheel parts that steer but don't spin (brake callipers). tail: brake-light materials.
  // ao: a soft shadow picture made for the model (else a drawn one).
  const Z = ['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'];
  const DEFS = {
    f458:       { url:'ferrari.glb', len:4.53, paint:/^Body_Color$/, wheels:['wheel_fl','wheel_fr','wheel_rl','wheel_rr'], still:/^brake$/i, tail:/Taillight/i, ao:{ url:'ferrari_ao.png', w:.655 * 4, l:1.3 * 4 } },
    concept:    { url:'carconcept.glb', len:4.35, paint:/^Paint 1/, paint2:/^Paint 2/, wheels:['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR'], still:/BrakePad/i, tail:/Brakelight/i },
    porsche:    { url:'porsche.glb', len:4.29, paint:/^paint$/, wheels:'auto', face:1, drop:/^Object_76$/ },
    gclass:     { url:'gclass.glb', len:4.66, paint:null, wheels:'auto', face:1, paintBiggest:true },
    sedan80:    { url:'sedan80.glb', len:4.75, paint:/^Bodycolor$/, wheels:Z },
    jsedan:     { url:'jsedan.glb', len:4.6, paint:/^Bodycolor$/, wheels:Z },
    hatch:      { url:'hatch.glb', len:3.95, paint:/^body$/, wheels:Z },
    pickup:     { url:'pickup.glb', len:4.9, paint:/^body$/, wheels:Z },
    van:        { url:'van.glb', len:4.9, paint:/^Body$/, wheels:Z },
    taxi:       { url:'taxi.glb', len:4.8, paint:/bodycolou?r/i, wheels:Z },
    ambassador: { url:'ambassador.glb', len:4.33, paint:null, wheels:['FrontWheelL','FrontWheelR','RearWheelL','RearWheelR'] },
  };
  const BASE = 'assets/models/';
  // which models stand in for the drawn bodies in traffic, parked cars and so on (makeCar)
  const STAND_IN = INDIA
    ? { hatch:['hatch'], sedan:['ambassador', 'ambassador', 'jsedan', 'sedan80'], suv:['gclass', 'pickup'], ev:['jsedan', 'van'], coupe:['hatch'], rusty:['sedan80'], taxi:['ambassador'] }
    : { hatch:['hatch'], sedan:['sedan80', 'jsedan'], suv:['gclass', 'pickup'], ev:['jsedan', 'van'], coupe:['jsedan'], rusty:['sedan80'], taxi:['taxi'] };
  const ok = typeof THREE.GLTFLoader === 'function';
  let loader = null;
  if (ok){
    loader = new THREE.GLTFLoader();
    if (THREE.DRACOLoader){ const d = new THREE.DRACOLoader(); d.setDecoderPath('js/lib/draco/'); loader.setDRACOLoader(d); }
  }
  const ready = {}, failed = {}, waiting = {};

  function load(id){
    if (!ok || !DEFS[id] || ready[id] || failed[id] || waiting[id]) return;
    waiting[id] = [];
    loader.load(BASE + DEFS[id].url, g => {
      try { ready[id] = prep(id, g.scene); } catch (e) { console.warn('Car model ' + id + ' could not be set up: ' + (e && e.stack || e)); failed[id] = true; }
      const cbs = waiting[id]; delete waiting[id]; if (ready[id]) for (const f of cbs) f();
    }, undefined, e => { console.warn('Car model ' + id + ' did not load (the game needs to be served over http).', e); failed[id] = true; delete waiting[id]; });
  }
  // call f once the model is ready (now, if it already is)
  function whenReady(id, f){ if (ready[id]) f(); else if (!failed[id] && DEFS[id]){ load(id); if (waiting[id]) waiting[id].push(f); } }

  const box = new THREE.Box3(), v = new THREE.Vector3();
  const ctr = o => box.setFromObject(o).getCenter(new THREE.Vector3());
  // wheels found by shape: low, round seen from the side, thin seen from the front, out at the four corners
  function findWheels(root){
    box.setFromObject(root); const all = box.clone(), size = all.getSize(new THREE.Vector3()), mid = all.getCenter(new THREE.Vector3());
    const quads = [[], [], [], []];
    root.traverse(o => {
      if (!o.isMesh) return;
      box.setFromObject(o); const s = box.getSize(v.clone()), c = box.getCenter(new THREE.Vector3());
      if (s.y < size.y * .12 || s.y > size.y * .55 || Math.abs(s.z - s.y) > s.y * .3 || s.x > s.y * .8) return;
      if (c.y > all.min.y + size.y * .38 || Math.abs(c.x - mid.x) < size.x * .2 || Math.abs(c.z - mid.z) < size.z * .2) return;
      quads[(c.z > mid.z ? 0 : 2) + (c.x > mid.x ? 0 : 1)].push(o);
    });
    if (quads.some(q => !q.length)) return null;
    return quads.map((q, k) => { const g = new THREE.Group(); g.name = '__wheel' + k; root.add(g); root.updateMatrixWorld(true); for (const o of q) g.attach(o); return g; });
  }
  function prep(id, root){
    const D = DEFS[id], holder = new THREE.Group(), base = new THREE.Group();
    holder.add(root); base.add(holder);
    base.updateMatrixWorld(true);
    // leave out what isn't car: ground planes baked into the file (a big flat quad) and named stray parts
    const junk = [];
    root.traverse(o => {
      if (!o.isMesh) return;
      const sz = box.setFromObject(o).getSize(v), lo = Math.min(sz.x, sz.y, sz.z), hi = Math.max(sz.x, sz.y, sz.z);
      if ((D.drop && D.drop.test(o.name)) || (o.geometry.attributes.position.count <= 8 && hi > 2 && lo < hi * .01)) junk.push(o);
    });
    for (const o of junk) o.parent.remove(o);
    base.updateMatrixWorld(true);
    let wn = null;
    if (D.wheels === 'auto'){
      // lay the long side along z, nose to +z, then look for the wheels
      box.setFromObject(root); const s0 = box.getSize(v.clone());
      holder.rotation.y = D.face === 'x' ? -Math.PI / 2 : D.face === '-x' ? Math.PI / 2 : (s0.x > s0.z ? -Math.PI / 2 : 0) + (D.face === -1 ? Math.PI : 0);
      base.updateMatrixWorld(true);
      wn = findWheels(root);
      if (!wn) console.info('Car model ' + id + ': wheels not found, they will not turn');
    } else {
      wn = D.wheels.map(n => { const o = root.getObjectByName(n); if (!o) throw new Error('no wheel ' + n); return o; });
      // which way the car faces: from between the rear wheels to between the front ones
      const c = wn.map(ctr);
      holder.rotation.y = -Math.atan2((c[0].x + c[1].x - c[2].x - c[3].x) / 2, (c[0].z + c[1].z - c[2].z - c[3].z) / 2);
    }
    base.updateMatrixWorld(true);
    box.setFromObject(root); const sz = box.getSize(new THREE.Vector3());
    const s = D.len / sz.z; holder.scale.setScalar(s);
    base.updateMatrixWorld(true);
    // centre it, and put the bottom of the tyres on the ground
    box.setFromObject(root); const mid = box.getCenter(new THREE.Vector3());
    let low = box.min.y; if (wn){ low = Infinity; for (const o of wn) low = Math.min(low, box.setFromObject(o).min.y); }
    holder.position.set(-mid.x, -low, -mid.z);
    base.updateMatrixWorld(true);
    box.setFromObject(root); const size = box.getSize(new THREE.Vector3());
    // wheels: a pivot at each wheel's centre (steers), a spinner inside it (rolls); callipers stay on the pivot
    let wr = .33;
    if (wn){
      const c = wn.map(ctr); wr = 0;
      wn.forEach((o, k) => {
        const piv = new THREE.Group(), spin = new THREE.Group();
        piv.name = '__piv' + k; spin.name = '__spin' + k;
        piv.position.copy(c[k]); base.add(piv); piv.add(spin); base.updateMatrixWorld(true);
        wr = Math.max(wr, box.setFromObject(o).getSize(v).y / 2);
        spin.attach(o);
        if (D.still){ const st = []; o.traverse(ch => { if (ch !== o && D.still.test(ch.name)) st.push(ch); }); for (const ch of st) piv.attach(ch); }
      });
    }
    // everything that isn't a wheel: merged into one mesh per material
    mergeStatic(base, holder);
    // soft contact shadow under the car
    const shadow = D.ao ? aoPlane(D.ao, s) : blobPlane(size.x, size.z);
    shadow.name = '__shadow'; base.add(shadow);
    const paint = new Set(), paint2 = new Set(), tail = new Set(), area = new Map();
    base.traverse(o => {
      if (!o.isMesh || o === shadow) return;
      o.castShadow = HIGH; o.receiveShadow = false;
      for (const m of [].concat(o.material)){
        const n = m.name || '';
        if (D.paint && D.paint.test(n)) paint.add(m);
        if (D.paint2 && D.paint2.test(n)) paint2.add(m);
        if (D.tail && D.tail.test(n)) tail.add(m);
        if (m.isMeshStandardMaterial) m.envMapIntensity = 1.15;
        if (D.paintBiggest && !m.transparent && o.parent === base) area.set(m, (area.get(m) || 0) + o.geometry.attributes.position.count);
      }
    });
    // no named paint: the material covering most of the body
    if (D.paintBiggest && area.size) paint.add([...area].sort((a, b) => b[1] - a[1])[0][0]);
    const L = size.z / 2, Wd = size.x / 2;
    base.userData = { model:id, wr, half:L, width:size.x, height:size.y,
      lf:{ x:Wd * .7, y:size.y * .48, z:L - .15 }, lr:{ x:Wd * .7, y:size.y * .6, z:-L + .12 } };
    return { base, paint, paint2, tail };
  }
  // Merge the meshes under `holder` into base, one mesh per material (and attribute layout). Cuts a 60-part car to ~8 draws.
  function mergeStatic(base, holder){
    const U = THREE.BufferGeometryUtils; if (!U || !U.mergeBufferGeometries){ return; }
    base.updateMatrixWorld(true);
    const groups = new Map(), keep = [];
    holder.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry;
      if (Array.isArray(o.material) || o.isSkinnedMesh || Object.keys(g.morphAttributes || {}).length){ keep.push(o); return; }
      const names = Object.keys(g.attributes).filter(a => ['position', 'normal', 'uv', 'uv2', 'tangent', 'color'].includes(a)).sort();
      const key = o.material.uuid + '|' + names.join(',') + '|' + (g.index ? 1 : 0);
      let geo = g.clone(); for (const a of Object.keys(geo.attributes)) if (!names.includes(a)) geo.deleteAttribute(a);
      for (const a of names){ const at = geo.attributes[a]; if (at.isInterleavedBufferAttribute || at.normalized || !(at.array instanceof Float32Array)){ const f = new Float32Array(at.count * at.itemSize); const get = [at.getX, at.getY, at.getZ, at.getW]; for (let i = 0; i < at.count; i++) for (let k = 0; k < at.itemSize; k++) f[i * at.itemSize + k] = get[k].call(at, i); geo.setAttribute(a, new THREE.BufferAttribute(f, at.itemSize)); } }
      geo.applyMatrix4(o.matrixWorld);
      // a mirrored part (negative scale) would come out inside-out: flip its triangles
      if (o.matrixWorld.determinant() < 0){
        if (geo.index){ const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3){ const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
        else for (const a of Object.values(geo.attributes)){ const n = a.itemSize, arr = a.array; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++){ const t = arr[(i + 1) * n + k]; arr[(i + 1) * n + k] = arr[(i + 2) * n + k]; arr[(i + 2) * n + k] = t; } }
      }
      if (!groups.has(key)) groups.set(key, { mat:o.material, geos:[], order:o.renderOrder });
      groups.get(key).geos.push(geo);
    });
    const merged = [];
    for (const { mat, geos, order } of groups.values()){
      const g = geos.length === 1 ? geos[0] : U.mergeBufferGeometries(geos, false);
      if (!g){ console.info('could not merge a part'); continue; }
      const m = new THREE.Mesh(g, mat); m.renderOrder = order; merged.push(m);
    }
    for (const o of keep) base.attach(o);
    base.remove(holder);
    for (const m of merged) base.add(m);
  }
  function aoPlane(ao, s){
    const t = new THREE.TextureLoader().load(BASE + ao.url); t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ao.w * s, ao.l * s), new THREE.MeshBasicMaterial({ map:t, blending:THREE.MultiplyBlending, toneMapped:false, transparent:true, depthWrite:false, premultipliedAlpha:true }));
    m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 2; return m;
  }
  let blobTex = null;
  function blobPlane(w, l){
    if (!blobTex){
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256);
      g.filter = 'blur(14px)'; g.fillStyle = '#3a3a3a'; g.fillRect(26, 30, 76, 196); g.filter = 'none';
      blobTex = new THREE.CanvasTexture(cv); blobTex.encoding = THREE.sRGBEncoding;
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3, l * 1.18), new THREE.MeshBasicMaterial({ map:blobTex, blending:THREE.MultiplyBlending, toneMapped:false, transparent:true, depthWrite:false, premultipliedAlpha:true }));
    m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 2; return m;
  }
  // the player's paint: clear-coated. Traffic: a plain glossy paint, shared between cars of the same model and colour.
  const cheapCache = {};
  function paintFrom(orig, hex, metal, cheap){
    if (cheap){ const k = orig.uuid + hex; if (cheapCache[k]) return cheapCache[k]; }
    const m = cheap ? new THREE.MeshStandardMaterial({ color:col(hex), metalness:.45, roughness:.32, envMapIntensity:1.2 })
      : new THREE.MeshPhysicalMaterial({ color:col(hex), metalness:metal ?? .5, roughness:.24, clearcoat:1, clearcoatRoughness:.03, envMapIntensity:1.35 });
    if (orig.normalMap){ m.normalMap = orig.normalMap; m.normalScale.copy(orig.normalScale); }
    if (orig.aoMap){ m.aoMap = orig.aoMap; m.aoMapIntensity = orig.aoMapIntensity; }
    if (cheap) cheapCache[orig.uuid + hex] = m;
    return m;
  }
  // a car ready to put in the scene, or null if the model isn't loaded.
  // o: { color (null keeps the model's own paint), metal, roof, rusty, cheap (traffic: shared paint, fewer shadows) }
  function make(id, o){
    const R = ready[id]; if (!R) return null;
    o = o || {};
    const inner = R.base.clone(true), swap = new Map(), tails = [];
    if (o.rusty) for (const m of R.paint) swap.set(m, rustMat());
    else if (o.color != null) for (const m of R.paint) swap.set(m, paintFrom(m, o.color, o.metal, o.cheap));
    if (o.color != null) for (const m of R.paint2) swap.set(m, paintFrom(m, o.roof ?? 0x16181b, o.roof != null ? o.metal : .3, o.cheap));
    if (!o.cheap) for (const m of R.tail){ const t = m.clone(); t.emissive = col(0xff1a10); t.emissiveIntensity = .3; swap.set(m, t); tails.push(t); }
    inner.traverse(x => {
      if (!x.isMesh) return;
      if (Array.isArray(x.material)) x.material = x.material.map(m => swap.get(m) || m); else if (swap.has(x.material)) x.material = swap.get(x.material);
      // traffic: only the body casts a shadow
      if (o.cheap) x.castShadow = HIGH && x.parent === inner && (R.paint.size ? R.paint.has(x.material) || swap.has(x.material) && !tails.includes(x.material) : true);
    });
    const outer = new THREE.Group(); outer.add(inner);
    const wheels = [], fronts = [];
    for (let k = 0; k < 4; k++){ const sp = inner.getObjectByName('__spin' + k), pv = inner.getObjectByName('__piv' + k); if (sp) wheels.push(sp); if (pv && k < 2) fronts.push(pv); }
    const u = R.base.userData;
    outer.userData = { wheels, fronts, wr:u.wr, axis:'x', lf:u.lf, lr:u.lr, tails, model:id, half:u.half };
    return outer;
  }
  // a stand-in for one of the drawn bodies (makeCar), or null. o as makeCar's.
  function standIn(o){
    if (o.kind === 'player' || o.art || o.drawn) return null;
    // o.model asks for one model in particular (Free Roam's export list and story targets); until it has loaded,
    // the drawn car of the right shape is used rather than some other model
    if (o.model && !ready[o.model]) return null;
    const pool = o.model ? [o.model] : STAND_IN[o.rusty ? 'rusty' : o.taxi ? 'taxi' : o.body];
    if (!pool) return null;
    const live = pool.filter(id => ready[id]); if (!live.length) return null;
    const id = live[Math.floor(Math.random() * live.length)];
    // taxis and Ambassadors keep their own paint; white Ambassadors are what Delhi drives
    const own = o.taxi || id === 'ambassador';
    const m = make(id, { color:own ? null : o.color, roof:o.roof, rusty:o.rusty, cheap:true });
    if (m) m.userData.standIn = id;   // which model it is, so a stolen car (onfoot.js) can be the same one
    return m;
  }
  // start downloading every model once the page is up, so the garage and the streets don't wait for them
  addEventListener('load', () => setTimeout(() => { for (const id in DEFS) load(id); }, 300));
  return { DEFS, load, whenReady, make, standIn, isReady:id => !!ready[id], has:id => !!DEFS[id] && ok };
})();
