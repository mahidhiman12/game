'use strict';
// Metro Drive · Curvy, uneven roads.
// =====================================================================
// The city is laid out on a straight grid, and all the game logic (driving, traffic, collisions, routes, the minimap)
// keeps working on that grid. What you SEE is bent: every vertex of every object is pushed sideways along smooth
// waves and lifted over gentle rises and dips before it is drawn. Because the same bend is applied to the roads, the
// buildings, the cars, the people, the lights and the camera, everything still lines up: a car driving straight down
// a grid road is drawn following the curve of the road. East-west roads wiggle north-south (dz depends on x),
// north-south roads wiggle east-west (dx depends on z), so junctions stay junctions.
//
// The bend fades out beyond the city edge, so the far scenery and the sky are left alone.
// Large flat pieces (the road plane, the ground, footpaths, long walls) are cut into small triangles here so they can
// follow the curve; small things (cars, people, poles) bend fine as they are.
// Add ?flat to the address to turn it off and compare.
// =====================================================================
const Curvy = (() => {
  const on = !/[?&]flat\b/.test(location.search);
  const S = SIZE, FINE0 = -130, FINE1 = S + 130, SPLIT = 6, SPLIT_MID = 9, SPLIT_UP = 12, LOW = .1, GROUND = .8, PAD = 18;

  // ---------------- the bend (keep in step with CW_GLSL below) ----------------
  const ss = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fade = t => ss(-120, -40, t) * (1 - ss(S + 40, S + 120, t));
  function off(x, z, out){
    const f = fade(x) * fade(z);
    if (!f) return out.set(0, 0, 0);
    const dx = 5.5 * Math.sin(0.025 * z + 0.9 * Math.sin(0.009 * x) + 1.3) + 1.3 * Math.sin(0.052 * z + 0.6 * Math.sin(0.013 * x + 2.0) + 4.1);
    const dz = 5.5 * Math.sin(0.023 * x + 0.9 * Math.sin(0.010 * z + 0.5) + 2.1) + 1.3 * Math.sin(0.049 * x + 0.6 * Math.sin(0.014 * z + 1.0) + 0.4);
    const h = 0.55 * Math.sin(0.04 * x + 0.7) * Math.sin(0.033 * z + 1.9) + 0.4 * Math.sin(0.026 * x - 0.03 * z + 2.3);
    return out.set(dx * f, h * f, dz * f);
  }
  const CW_GLSL = `
#define CW_S ${S.toFixed(1)}
float cwFade(float t){ return smoothstep(-120.0, -40.0, t) * (1.0 - smoothstep(CW_S + 40.0, CW_S + 120.0, t)); }
vec3 cwOff(vec3 p){
  float f = cwFade(p.x) * cwFade(p.z);
  float dx = 5.5 * sin(0.025 * p.z + 0.9 * sin(0.009 * p.x) + 1.3) + 1.3 * sin(0.052 * p.z + 0.6 * sin(0.013 * p.x + 2.0) + 4.1);
  float dz = 5.5 * sin(0.023 * p.x + 0.9 * sin(0.010 * p.z + 0.5) + 2.1) + 1.3 * sin(0.049 * p.x + 0.6 * sin(0.014 * p.z + 1.0) + 0.4);
  float h = 0.55 * sin(0.04 * p.x + 0.7) * sin(0.033 * p.z + 1.9) + 0.4 * sin(0.026 * p.x - 0.03 * p.z + 2.3);
  return vec3(dx, h, dz) * f;
}
vec4 cwWarp(vec4 w){ w.xyz += cwOff(w.xyz); return w; }
// a normal through the bend: the cofactor of the bend's Jacobian (exact for a linear map, up to length)
vec3 cwWarpN(vec3 n, vec3 p){
  vec3 o = cwOff(p);
  vec3 c0 = vec3(1.0, 0.0, 0.0) + (cwOff(p + vec3(0.5, 0.0, 0.0)) - o) * 2.0;
  vec3 c1 = vec3(0.0, 1.0, 0.0);
  vec3 c2 = vec3(0.0, 0.0, 1.0) + (cwOff(p + vec3(0.0, 0.0, 0.5)) - o) * 2.0;
  return normalize(n.x * cross(c1, c2) + n.y * cross(c2, c0) + n.z * cross(c0, c1));
}
`;
  if (!on) return { on, off };

  // ---------------- shaders: bend every built-in material, including the shadow and depth passes ----------------
  // three.js only uploads viewMatrix for some materials (not the shadow depth pass, basic or lambert ones), so the
  // camera's rotation is worked out from modelViewMatrix and modelMatrix, which every material gets.
  const SC = THREE.ShaderChunk, fail = [];
  const patch = (name, from, to) => { if (!SC[name].includes(from)){ fail.push(name); return; } SC[name] = SC[name].replace(from, to); };
  SC.common += CW_GLSL;
  // vertex-only helpers (this chunk is in every built-in vertex shader, before main)
  SC.clipping_planes_pars_vertex = `
mat3 cwInv3(mat3 m){
  vec3 a = m[0], b = m[1], c = m[2], r0 = cross(b, c), r1 = cross(c, a), r2 = cross(a, b);
  float d = dot(a, r0);
  if (abs(d) < 1e-12) return mat3(1.0);
  return mat3(vec3(r0.x, r1.x, r2.x), vec3(r0.y, r1.y, r2.y), vec3(r0.z, r1.z, r2.z)) / d;
}
// world directions to view space
mat3 cwVR(){ return mat3(modelViewMatrix) * cwInv3(mat3(modelMatrix)); }
` + SC.clipping_planes_pars_vertex;
  patch('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', 'vec4 cwW = modelMatrix * mvPosition; mvPosition = modelViewMatrix * mvPosition; mvPosition.xyz += cwVR() * cwOff( cwW.xyz );');
  patch('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = cwWarp( modelMatrix * worldPosition );');
  SC.defaultnormal_vertex += `
{ vec4 cwP = vec4( position, 1.0 );
#ifdef USE_INSTANCING
  cwP = instanceMatrix * cwP;
#endif
  cwP = modelMatrix * cwP;
  mat3 cwR = cwVR();
  transformedNormal = cwR * cwWarpN( normalize( transformedNormal * cwR ), cwP.xyz ); }
`;
  { const sp = THREE.ShaderLib.sprite, from = 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );';
    if (sp.vertexShader.includes(from)) sp.vertexShader = sp.vertexShader.replace(from, from + ' mvPosition.xyz += cwVR() * cwOff( modelMatrix[3].xyz );'); else fail.push('sprite'); }
  if (fail.length) console.warn('Curvy roads: could not patch', fail.join(', '));

  // objects are culled against their unbent bounds: widen every bounding sphere by the most the bend can move a point
  { const orig = THREE.Frustum.prototype.intersectsSphere;
    THREE.Frustum.prototype.intersectsSphere = function(s){ s.radius += PAD; const r = orig.call(this, s); s.radius -= PAD; return r; }; }

  // ---------------- cutting big pieces into small triangles ----------------
  const _a = new THREE.Vector3(), _m = new THREE.Vector3();
  const READ = ['getX', 'getY', 'getZ', 'getW'];
  // halve the longest too-long edge of each triangle, round after round, until no edge is too long. needSplit(edge) gives
  // its length squared if it must be cut, else 0. It depends only on the edge, so a neighbour that shares the edge cuts
  // it too (at the same midpoint) before it is done, and no cracks are left. skip(tri): leave this triangle whole.
  function tessellate(geo, needSplit, skip){
    const names = Object.keys(geo.attributes), cnt = geo.attributes.position.count;
    const at = names.map(n => { const a = geo.attributes[n], s = a.itemSize, d = []; for (let i = 0; i < cnt; i++) for (let k = 0; k < s; k++) d.push(a[READ[k]](i));
      return { n, s, d, norm:a.normalized, Arr:(a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor }; });
    const P = at[names.indexOf('position')].d, nrm = names.indexOf('normal');
    let nv = cnt;
    const mids = new Map();
    const mid = (i, j) => {
      const key = i < j ? i * 4194304 + j : j * 4194304 + i; let m = mids.get(key); if (m !== undefined) return m;
      for (const a of at) for (let k = 0; k < a.s; k++) a.d.push((a.d[i * a.s + k] + a.d[j * a.s + k]) / 2);
      if (nrm >= 0){ const d = at[nrm].d, o = nv * 3, l = Math.hypot(d[o], d[o + 1], d[o + 2]) || 1; d[o] /= l; d[o + 1] /= l; d[o + 2] /= l; }
      m = nv++; mids.set(key, m); return m;
    };
    const long = (i, j) => needSplit(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], P[j * 3], P[j * 3 + 1], P[j * 3 + 2]);
    let q = [];
    if (geo.index){ const ix = geo.index; for (let k = 0; k < ix.count; k++) q.push(ix.getX(k)); } else for (let k = 0; k < cnt; k++) q.push(k);
    const out = []; let rounds = 0;
    while (q.length){
      const nx = [];
      for (let t = 0; t + 2 < q.length; t += 3){
        let v0 = q[t], v1 = q[t + 1], v2 = q[t + 2];
        const e0 = long(v0, v1), e1 = long(v1, v2), e2 = long(v2, v0);
        if (!(e0 || e1 || e2) || (skip && skip(v0, v1, v2))){ out.push(v0, v1, v2); continue; }
        // turn the triangle (keeping its winding) so its longest edge is v0-v1, then halve it
        if (e1 >= e0 && e1 >= e2) [v0, v1, v2] = [v1, v2, v0]; else if (e2 >= e0 && e2 >= e1) [v0, v1, v2] = [v2, v0, v1];
        const m = mid(v0, v1); nx.push(v0, m, v2, m, v1, v2);
      }
      q = nx;
      if (out.length + q.length > 3e6 || ++rounds > 80) return null;   // something odd: leave this one as it is
    }
    const g = new THREE.BufferGeometry();
    for (const a of at) g.setAttribute(a.n, new THREE.BufferAttribute(new a.Arr(a.d), a.s, a.norm));
    g.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  // the scale/rotation parts a mesh draws its geometry with: one, or for an instanced mesh usually a handful
  const _im = new THREE.Matrix4(), _lm = new THREE.Matrix4();
  const mkey = e => Array.from(e, v => Math.round(v * 100)).join(',');
  function linears(mesh){
    const base = mesh.matrixWorld.clone().setPosition(0, 0, 0);
    if (!mesh.isInstancedMesh) return [base];
    const seen = new Map();
    for (let k = 0; k < mesh.count; k++){
      mesh.getMatrixAt(k, _im); _im.setPosition(0, 0, 0); _lm.multiplyMatrices(base, _im);
      const key = mkey(_lm.elements);
      if (!seen.has(key)) seen.set(key, _lm.clone());
      if (seen.size > 64) break;
    }
    return [...seen.values()];
  }
  // does the segment a-b pass through the part of the ground that bends? (clip it against the square, Liang-Barsky)
  function crossesFine(ax, az, bx, bz){
    let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
    for (const [p, q] of [[-dx, ax - FINE0], [dx, FINE1 - ax], [-dz, az - FINE0], [dz, FINE1 - az]]){
      if (p === 0){ if (q < 0) return false; continue; }
      const r = q / p; if (p < 0){ if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return true;
  }
  const cache = new WeakMap(), done = new WeakSet();   // cache: geometry -> (how it is drawn -> its cut-up copy)
  function processMesh(o){
    done.add(o);
    const geo = o.geometry;
    if (!geo || !geo.isBufferGeometry || !geo.attributes.position || o.isSkinnedMesh || geo.groups.length > 1) return;
    if (Object.keys(geo.morphAttributes || {}).length || (o.material && o.material.isShaderMaterial)) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const Ls = linears(o), bb = geo.boundingBox, T = o.userData.cwT || SPLIT, Tm = Math.max(T, SPLIT_MID), Tu = Math.max(T, SPLIT_UP);
    if (!Ls.length) return;
    // quick test: can any edge of this geometry reach further than T across the ground?
    let big = 0;
    _a.subVectors(bb.max, bb.min);
    for (const L of Ls){ const e = L.elements;
      const ex = Math.abs(e[0] * _a.x) + Math.abs(e[4] * _a.y) + Math.abs(e[8] * _a.z), ez = Math.abs(e[2] * _a.x) + Math.abs(e[6] * _a.y) + Math.abs(e[10] * _a.z);
      big = Math.max(big, Math.hypot(ex, ez)); }
    if (big <= T) return;
    const M = o.matrixWorld.clone(), inst = o.isInstancedMesh;
    const key = T + '|' + (inst || big > 40 ? mkey(M.elements) + '|' + Ls.length : mkey(Ls[0].elements) + '|' + Math.round(M.elements[13] * 10));
    let byGeo = cache.get(geo); if (!byGeo){ byGeo = new Map(); cache.set(geo, byGeo); }
    let g = byGeo.get(key);
    if (g === undefined){
      const Le = Ls.map(L => L.elements), nrmA = geo.attributes.normal;
      g = tessellate(geo, (ax, ay, az, bx, by, bz) => {
        const dx = bx - ax, dy = by - ay, dz = bz - az;
        let len = 0;
        for (const e of Le){ const wx = e[0] * dx + e[4] * dy + e[8] * dz, wz = e[2] * dx + e[6] * dy + e[10] * dz; len = Math.max(len, wx * wx + wz * wz); }
        if (len <= T * T) return 0;
        if (inst) return len;
        _m.set(ax, ay, az).applyMatrix4(M); const ya = _m.y; _m.set(bx, by, bz).applyMatrix4(M);
        // only the road-level layers (road, markings, lots, galis) sit centimetres apart and need cutting fine; footpaths
        // and curbs can be coarser, and on walls and roofs only the sideways bend matters
        const top = Math.max(ya, _m.y);
        if (top > LOW && len <= (top > GROUND ? Tu : Tm) * (top > GROUND ? Tu : Tm)) return 0;
        _m.set(ax, ay, az).applyMatrix4(M); const xa = _m.x, za = _m.z; _m.set(bx, by, bz).applyMatrix4(M);
        return crossesFine(xa, za, _m.x, _m.z) ? len : 0;   // out past the bend nothing needs cutting
      }, nrmA && !inst ? (i, j, k) => {
        // undersides (slab bottoms lying on the road) are never seen: leave them whole
        const e = Le[0], ny = (a => e[1] * nrmA.getX(a) + e[5] * nrmA.getY(a) + e[9] * nrmA.getZ(a));
        return ny(i) + ny(j) + ny(k) < -2.4;
      } : null);
      byGeo.set(key, g);
    }
    if (g){ o.userData.cwFrom = (geo.index ? geo.index.count : geo.attributes.position.count) / 3; o.geometry = g; }
  }

  // ---------------- each frame: bend the camera and the lights to match ----------------
  let lights = [], tick = 0;
  function maintain(){
    if (tick++ % 30) return;
    scene.updateMatrixWorld();
    const ls = [];
    scene.traverse(o => { if (o.isLight) ls.push(o); else if (o.isMesh && !done.has(o)) processMesh(o); });
    lights = ls;
  }
  const J0 = new THREE.Vector3(), Jx = new THREE.Vector3(), Jz = new THREE.Vector3(), o0 = new THREE.Vector3();
  // the bend's Jacobian at p, applied to v
  function jac(p, v){
    off(p.x, p.z, J0); off(p.x + .5, p.z, Jx).sub(J0).multiplyScalar(2); off(p.x, p.z + .5, Jz).sub(J0).multiplyScalar(2);
    return v.set(v.x + Jx.x * v.x + Jz.x * v.z, v.y + Jx.y * v.x + Jz.y * v.z, v.z + Jx.z * v.x + Jz.z * v.z);
  }
  const camP = new THREE.Vector3(), camQ = new THREE.Quaternion(), vr = new THREE.Vector3(), vu = new THREE.Vector3(), vb = new THREE.Vector3(), mb = new THREE.Matrix4();
  const lp = new THREE.Vector3(), tp = new THREE.Vector3(), saved = [];
  const _render = renderer.render.bind(renderer);
  renderer.render = function(sc, cam){
    if (sc !== scene || !cam) return _render(sc, cam);
    maintain();
    scene.updateMatrixWorld();
    const free = !cam.parent;
    camP.copy(cam.position); camQ.copy(cam.quaternion);
    if (free){
      vu.set(0, 1, 0).applyQuaternion(camQ); vb.set(0, 0, 1).applyQuaternion(camQ);
      jac(camP, vu); jac(camP, vb).normalize();
      vr.crossVectors(vu, vb).normalize(); vu.crossVectors(vb, vr);
      cam.quaternion.setFromRotationMatrix(mb.makeBasis(vr, vu, vb));
      cam.position.add(off(camP.x, camP.z, o0));
      cam.updateMatrixWorld();
    }
    // lights: move each to where the bend puts it (a sun keeps its direction: it moves with its target)
    saved.length = 0;
    const moved = new Set();
    const shift = (obj, at) => { if (moved.has(obj)) return; moved.add(obj); const e = obj.matrixWorld.elements; saved.push(obj, e[12], e[13], e[14]); off(at.x, at.z, o0); e[12] += o0.x; e[13] += o0.y; e[14] += o0.z; };
    for (const l of lights){
      if (l.isHemisphereLight || l.isAmbientLight) continue;
      if (l.isDirectionalLight && l.target){ tp.setFromMatrixPosition(l.target.matrixWorld); shift(l, tp); shift(l.target, tp); continue; }
      lp.setFromMatrixPosition(l.matrixWorld); shift(l, lp);
      if (l.target){ tp.setFromMatrixPosition(l.target.matrixWorld); shift(l.target, tp); }
    }
    const au = scene.autoUpdate; scene.autoUpdate = false;
    try { return _render(sc, cam); }
    finally {
      scene.autoUpdate = au;
      for (let k = 0; k < saved.length; k += 4){ const e = saved[k].matrixWorld.elements; e[12] = saved[k + 1]; e[13] = saved[k + 2]; e[14] = saved[k + 3]; }
      if (free){ cam.position.copy(camP); cam.quaternion.copy(camQ); cam.updateMatrixWorld(); }
    }
  };
  return { on, off };
})();
