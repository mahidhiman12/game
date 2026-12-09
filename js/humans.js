'use strict';
// Metro Drive · People: smooth, jointed figures built in code (no downloaded models). Each person is one skinned
// mesh with a 15-bone skeleton, coloured per vertex, so a whole crowd costs one draw call per person. Clothing
// is Indian street wear: shirt and trousers, kurta-pyjama, lungi, saree, salwar kameez, police khaki.
const Human = (() => {
  const SEG = HIGH ? 10 : 7;
  const SKIN = [0x8a5a3c, 0x6b4430, 0xa06a48, 0x7a4a30, 0xb47c58, 0x5c3a28, 0x9a6444];
  const HAIR = [0x141010, 0x1c1612, 0x221a14, 0x2a2018];
  const SHIRT = [0xece6d6, 0x2f5d8c, 0xa8392e, 0x3f7a52, 0xd8b04a, 0x6a4a8a, 0xf6f6f6, 0x8a8a8a, 0xc96a2a, 0x1f2f4f, 0x7fa6c9, 0xd9c7a8, 0x5a7a3a];
  const PANT = [0x2a2d30, 0x3a372f, 0x4a5a6c, 0x5a4a3a, 0x24304a, 0x6a6458];
  const SAREE = [0xc2185b, 0xe8711c, 0x00897b, 0x7b1fa2, 0xf0b81c, 0xc62828, 0x1e6fbf, 0x2e8b3e, 0xe0407a, 0x8a1c2a];
  const KURTA = [0xf2ece0, 0xe8d8b0, 0xb0c8d8, 0xd8b0b0, 0xf6f2e8, 0xc8d8b0];
  const LUNGI = [0x2e5c8a, 0x3f7a52, 0xece6d6, 0x8a2a2a, 0x5a4a8a];
  const c3 = h => col(h);
  // bones: [name, parent, x, y, z] in the standing pose, metres above the ground
  const BONES = [['hips', -1, 0, .95, 0], ['spine', 0, 0, 1.1, 0], ['chest', 1, 0, 1.28, 0], ['neck', 2, 0, 1.46, 0], ['head', 3, 0, 1.53, 0],
    ['armL', 2, .19, 1.42, 0], ['foreL', 5, .205, 1.15, 0], ['armR', 2, -.19, 1.42, 0], ['foreR', 7, -.205, 1.15, 0],
    ['legL', 0, .095, .92, 0], ['shinL', 9, .095, .5, 0], ['footL', 10, .095, .08, 0], ['legR', 0, -.095, .92, 0], ['shinR', 12, -.095, .5, 0], ['footR', 13, -.095, .08, 0]];
  const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
  // geometry helpers: each returns a non-indexed geometry tagged with a bone and a colour
  function part(geo, bone, hex){ const g = geo.index ? geo.toNonIndexed() : geo; g.userData = { bone:BI[bone], c:c3(hex) }; return g; }
  function capsule(r, len, ax, ay, az, bx, by, bz){
    // a capsule from point a to point b
    const pts = [], n = 4;
    for (let k = 0; k <= n; k++){ const a = -Math.PI / 2 + k / n * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    for (let k = 0; k <= n; k++){ const a = k / n * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, len + Math.sin(a) * r)); }
    const g = new THREE.LatheGeometry(pts, SEG), d = new THREE.Vector3(bx - ax, by - ay, bz - az).normalize();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d))); g.translate(ax, ay, az); return g;
  }
  const limb = (r0, ax, ay, az, bx, by, bz) => capsule(r0, Math.hypot(bx - ax, by - ay, bz - az), ax, ay, az, bx, by, bz);
  // a body section from a radius profile [[y, rx], ...], flattened front to back
  function lathe(prof, depth){
    const g = new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r, y)), SEG + 4);
    g.scale(1, 1, depth); return g;
  }
  function sph(r, x, y, z, sx, sy, sz, phiLen, thetaLen){ const g = new THREE.SphereGeometry(r, SEG + 2, SEG, 0, phiLen || Math.PI * 2, 0, thetaLen || Math.PI); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x, y, z); return g; }
  function bx(sx, sy, sz, x, y, z, rx, ry, rz){ const g = new THREE.BoxGeometry(sx, sy, sz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; }

  const MAT = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.82, metalness:0, skinning:true });
  function build(parts){
    let n = 0; for (const g of parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colr = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    let o = 0;
    for (const g of parts){
      const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      const { bone, c:cc } = g.userData;
      // a little shading variation keeps cloth from looking like plastic
      for (let k = 0; k < c; k++){ const v = .93 + .07 * Math.sin(k * 12.9898 + o); colr[(o + k) * 3] = cc.r * v; colr[(o + k) * 3 + 1] = cc.g * v; colr[(o + k) * 3 + 2] = cc.b * v; si[(o + k) * 4] = bone; sw[(o + k) * 4] = 1; }
      o += c;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.computeBoundingSphere(); geo.boundingSphere.radius = 1.4; geo.boundingSphere.center.set(0, .9, 0);
    return geo;
  }

  function make(r, opts){
    r = r || Math.random; opts = opts || {};
    const P = [], skin = SKIN[r() * SKIN.length | 0], hair = r() < .12 ? 0x9a948c : HAIR[r() * HAIR.length | 0];
    const kind = opts.cop ? 'cop' : opts.kind || (INDIA ? (() => { const v = r(); return v < .22 ? 'saree' : v < .38 ? 'salwar' : v < .52 ? 'kurta' : v < .6 ? 'lungi' : 'shirt'; })() : (r() < .45 ? 'dress' : 'shirt'));
    const woman = kind === 'saree' || kind === 'salwar' || kind === 'dress';
    const top = kind === 'cop' ? 0xb99b62 : kind === 'kurta' ? KURTA[r() * KURTA.length | 0] : kind === 'salwar' ? SAREE[r() * SAREE.length | 0] : kind === 'saree' ? SAREE[r() * SAREE.length | 0] : SHIRT[r() * SHIRT.length | 0];
    const legsC = kind === 'cop' ? 0x8d7548 : kind === 'kurta' ? 0xf2efe6 : kind === 'salwar' ? (r() < .5 ? 0xf2efe6 : KURTA[r() * KURTA.length | 0]) : PANT[r() * PANT.length | 0];
    const blouse = kind === 'saree' ? [0xc62828, 0x1e3f8f, 0x2e7d32, 0xf0b81c, 0x6a1b9a][r() * 5 | 0] : top;
    const shoe = kind === 'cop' ? 0x1a120c : r() < .6 ? 0x3a2a1e : 0x18181a;
    const w = woman ? .92 : 1, sl = kind === 'kurta' || kind === 'salwar' || kind === 'cop' || r() < .3 ? 'long' : 'short';
    // head, hair, neck
    P.push(part(sph(.105, 0, 1.6, .005, .92, 1.12, 1.0), 'head', skin));
    P.push(part(sph(.032, 0, 1.585, .1, .6, .9, .7), 'head', skin)); // nose
    P.push(part(sph(.03, .098, 1.6, -.005, .5, 1, 1), 'head', skin)); P.push(part(sph(.03, -.098, 1.6, -.005, .5, 1, 1), 'head', skin)); // ears
    for (const s of [-1, 1]) P.push(part(sph(.012, s * .036, 1.62, .093), 'head', 0x111111)); // eyes
    if (woman){ P.push(part(sph(.112, 0, 1.625, -.012, .97, 1.0, 1.02, Math.PI * 2, Math.PI * .6), 'head', hair)); P.push(part(sph(.06, 0, 1.6, -.11, 1, .9, .8), 'head', hair)); if (kind !== 'dress') P.push(part(limb(.032, 0, 1.52, -.1, 0, 1.12, -.12), 'chest', hair)); }
    else if (!opts.cop && INDIA && r() < .08){ const tc = [0xe8711c, 0x1e3f8f, 0xc62828, 0xf2efe6][r() * 4 | 0]; P.push(part(sph(.13, 0, 1.68, -.005, 1, .82, 1.05), 'head', tc)); P.push(part(sph(.07, 0, 1.74, .03, 1, .9, 1), 'head', tc)); } // turban
    else { P.push(part(sph(.11, 0, 1.63, -.008, .96, .95, 1.01, Math.PI * 2, Math.PI * .5), 'head', hair)); if (r() < .3) P.push(part(sph(.07, 0, 1.55, .07, 1, .6, .5, Math.PI * 2, Math.PI * .5), 'head', hair)); } // mustache-ish beard shade
    if (opts.cop){ P.push(part(new THREE.CylinderGeometry(.118, .11, .07, SEG + 4).translate(0, 1.7, 0), 'head', 0xf2f2f2)); P.push(part(bx(.2, .015, .1, 0, 1.67, .1), 'head', 0x1a1a1a)); }
    P.push(part(new THREE.CylinderGeometry(.045, .05, .12, SEG).translate(0, 1.47, 0), 'neck', skin));
    // torso: shoulders taper to the waist
    const torso = [[.92, .145 * w + .01], [1.0, .15 * w], [1.12, .14 * w], [1.26, .165], [1.38, .178], [1.44, .16], [1.475, .07]];
    const lower = torso.filter(t => t[0] <= 1.12), upper = torso.filter(t => t[0] >= 1.12);
    const tcol = kind === 'saree' ? blouse : top;
    P.push(part(lathe(lower, .7), 'spine', kind === 'saree' ? skin : tcol)); P.push(part(lathe(upper, .68), 'chest', tcol));
    if (woman && kind !== 'dress') P.push(part(sph(.07, 0, 1.3, .055, 1.5, .8, .7), 'chest', tcol));
    // arms
    for (const s of [1, -1]){
      const A = s > 0 ? 'armL' : 'armR', F = s > 0 ? 'foreL' : 'foreR';
      P.push(part(sph(.062, s * .175, 1.415, 0), A, tcol));
      P.push(part(limb(.046, s * .19, 1.4, 0, s * .205, 1.16, 0), A, sl === 'short' && kind !== 'saree' ? tcol : kind === 'saree' ? (r() < 2 ? blouse : skin) : tcol));
      P.push(part(limb(.04, s * .205, 1.15, 0, s * .215, .92, .02), F, sl === 'long' ? tcol : skin));
      P.push(part(sph(.042, s * .218, .87, .025, .8, 1.1, .6), F, skin));
      if (kind === 'saree' && s < 0) P.push(part(sph(.042, s * .21, 1.0, .02, 1, .25, 1), F, 0xd4a020)); // bangles
    }
    // legs
    for (const s of [1, -1]){
      const L = s > 0 ? 'legL' : 'legR', S = s > 0 ? 'shinL' : 'shinR', Fo = s > 0 ? 'footL' : 'footR';
      const lc = kind === 'lungi' || kind === 'saree' ? skin : legsC;
      P.push(part(limb(.078 * w, s * .095, .9, 0, s * .095, .52, .01), L, kind === 'lungi' ? LUNGI[0] : kind === 'saree' ? SAREE[0] : legsC));
      P.push(part(limb(.058, s * .095, .5, .01, s * .095, .1, -.01), S, kind === 'shirt' && r() < .06 ? skin : lc));
      P.push(part(bx(.085, .06, .24, s * .095, .035, .05), Fo, shoe));
    }
    // clothing over the body
    if (kind === 'saree'){
      const sc = top;
      P.push(part(lathe([[.03, .25], [.3, .22], [.6, .19], [.85, .165], [.98, .15]], .82), 'hips', sc));
      P.push(part(bx(.12, .66, .02, .02, 1.17, .115, 0, 0, -.62), 'chest', sc)); // pallu across the chest, over the left shoulder
      P.push(part(bx(.13, .55, .02, .12, 1.2, -.11, 0, 0, .15), 'chest', sc));
      P.push(part(lathe([[.03, .252], [.08, .25]], .82), 'hips', [0xd4a020, 0xc62828, 0x1e3f8f][r() * 3 | 0])); // border
    } else if (kind === 'salwar' || kind === 'kurta' || kind === 'cop'){
      if (kind !== 'cop') P.push(part(lathe([[.5, .2], [.7, .175], [.88, .155], [1.0, .152]], .72), 'hips', top)); // kurta / kameez to the knees
      if (kind === 'salwar'){ const dc = [0xf2efe6, 0xf0b81c, 0xe0407a, 0x1e6fbf][r() * 4 | 0]; P.push(part(bx(.5, .1, .03, 0, 1.33, .11, .2), 'chest', dc)); P.push(part(bx(.08, .5, .03, .17, 1.14, -.1), 'chest', dc)); P.push(part(bx(.08, .5, .03, -.17, 1.14, -.1), 'chest', dc)); }
      if (kind === 'cop'){ P.push(part(lathe([[.96, .155], [1.02, .155]], .72), 'spine', 0x4a2f1a)); P.push(part(bx(.06, .04, .02, 0, 1.0, .11), 'spine', 0xc9a227)); }
    } else if (kind === 'lungi'){
      P.push(part(lathe([[.32, .21], [.6, .19], [.85, .165], [.98, .15]], .8), 'hips', LUNGI[r() * LUNGI.length | 0]));
    } else if (kind === 'dress'){
      P.push(part(lathe([[.5, .22], [.75, .18], [.95, .15]], .78), 'hips', top));
    }
    if (!opts.cop && r() < (woman ? .45 : .18)){ // a bag: jhola, purse or school bag
      if (woman) P.push(part(bx(.2, .18, .07, .27, 1.0, 0), 'chest', [0x7a4a2a, 0xc62828, 0x2a2a2a][r() * 3 | 0]));
      else P.push(part(bx(.3, .34, .14, 0, 1.22, -.17), 'chest', [0x2a2a2a, 0x7a2a2a, 0x2a4a7a][r() * 3 | 0]));
    }
    // skeleton
    const bones = BONES.map(b => { const o = new THREE.Bone(); o.name = b[0]; return o; });
    BONES.forEach(([n, p, x, y, z], i) => { if (p < 0) bones[i].position.set(x, y, z); else { const q = BONES[p]; bones[i].position.set(x - q[2], y - q[3], z - q[4]); bones[p].add(bones[i]); } });
    const mesh = new THREE.SkinnedMesh(build(P), MAT); mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones));
    mesh.castShadow = HIGH; mesh.frustumCulled = true;
    const g = new THREE.Group(); g.add(mesh);
    const B = Object.fromEntries(bones.map(b => [b.name, b]));
    const h = { B, kind, base:B.hips.position.y, seed:r() * 10, raise:0 };
    // natural rest pose: arms hang a little away from the body, elbows soft
    B.armL.rotation.z = .07; B.armR.rotation.z = -.07; B.foreL.rotation.x = B.foreR.rotation.x = -.15;
    g.userData.human = h; g.userData.arm = B.armR;
    return g;
  }
  // a walk cycle: phase in radians, amt 0..1 (0 = standing)
  function walk(g, ph, amt){
    const h = g.userData.human; if (!h) return; const B = h.B, s = Math.sin(ph), c = Math.cos(ph), a = amt;
    B.legL.rotation.x = -.42 * s * a; B.legR.rotation.x = .42 * s * a;
    B.shinL.rotation.x = (.06 + .8 * Math.pow(Math.max(0, c), 1.6)) * a; B.shinR.rotation.x = (.06 + .8 * Math.pow(Math.max(0, -c), 1.6)) * a;
    B.footL.rotation.x = -.25 * Math.max(0, c) * a; B.footR.rotation.x = -.25 * Math.max(0, -c) * a;
    B.hips.position.y = h.base + .022 * Math.abs(c) * a; B.hips.rotation.y = .09 * s * a; B.chest.rotation.y = -.13 * s * a; B.hips.rotation.z = .03 * c * a;
    if (!h.raise){ B.armL.rotation.x = .38 * s * a; B.armR.rotation.x = -.38 * s * a; B.foreL.rotation.x = -.15 - .25 * Math.max(0, -s) * a; B.foreR.rotation.x = -.15 - .25 * Math.max(0, s) * a; }
    B.spine.rotation.x = .04 * a; B.head.rotation.y = 0;
  }
  // standing about: weight shifts, glances around
  function idle(g, t){
    const h = g.userData.human; if (!h) return; const B = h.B, q = t * .6 + h.seed;
    for (const k of ['legL', 'legR', 'shinL', 'shinR', 'footL', 'footR']) B[k].rotation.x = 0;
    B.hips.position.y = h.base; B.hips.rotation.z = .025 * Math.sin(q * .7); B.hips.rotation.y = 0; B.chest.rotation.y = 0;
    B.head.rotation.y = .55 * Math.sin(q * .37) * Math.sin(q * .11 + 1); B.chest.rotation.x = .015 * Math.sin(t * 1.6 + h.seed);
    if (!h.raise){ B.armL.rotation.x = .04 * Math.sin(q); B.armR.rotation.x = -.04 * Math.sin(q); }
  }
  function raiseArm(g, mat){
    const h = g.userData.human; if (!h) return null; h.raise = 1; const B = h.B;
    B.armL.rotation.set(0, 0, 2.55); B.foreL.rotation.set(-.45, 0, 0);
    if (mat){ const m = new THREE.Mesh(G.box, mat); m.scale.set(.3, .22, .3); m.position.set(.02, -.32, .04); B.foreL.add(m); }
    return B.armL;
  }
  return { make, walk, idle, raiseArm };
})();
// everyone in the game now uses these figures
makePerson = r => Human.make(r);
