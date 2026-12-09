'use strict';
// Metro Drive · Geometry helpers: merging, crease normals, boxes and facade planes.
// =====================================================================
// geometry helpers
// =====================================================================
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  mark: (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })(),
};
// a unit box with rounded edges and smooth normals (same face groups as BoxGeometry, so multi-material boxes still work).
// Vehicles use it on High graphics: nothing in the real world has razor-sharp edges, and the soft highlights sell it.
G.rbox = (() => {
  const k = 2, N = 2 * k + 1, r = .12, g = new THREE.BoxGeometry(1, 1, 1, N, N, N), p = g.attributes.position, n = g.attributes.normal, e = .5 - r;
  const remap = u => { const j = Math.round((u + .5) * N); return j <= k ? -.5 + r * j / k : j >= N - k ? .5 - r * (N - j) / k : u; };
  const v = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.set(remap(p.getX(i)), remap(p.getY(i)), remap(p.getZ(i)));
    c.set(clamp(v.x, -e, e), clamp(v.y, -e, e), clamp(v.z, -e, e)); d.subVectors(v, c);
    if (d.lengthSq() > 1e-9){ d.normalize(); v.copy(c).addScaledVector(d, r); n.setXYZ(i, d.x, d.y, d.z); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
})();
const VBOX = HIGH ? G.rbox : G.box;
function mergeGeos(list){
  let vc = 0, ic = 0;
  for (const g of list){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2), idx = new Uint32Array(ic), colr = new Float32Array(vc * 3).fill(1);
  let vo = 0, io = 0;
  for (const g of list){
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
    if (g.attributes.color) colr.set(g.attributes.color.array, vo * 3);
    if (g.index){ const a = g.index.array; for (let k = 0; k < a.length; k++) idx[io + k] = a[k] + vo; io += a.length; }
    else { for (let k = 0; k < n; k++) idx[io + k] = vo + k; io += n; }
    vo += n;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  m.setIndex(new THREE.BufferAttribute(idx, 1)); m.computeBoundingSphere(); return m;
}
function creaseNormals(geo, deg){
  if (geo.index) geo = geo.toNonIndexed();
  const pos = geo.attributes.position, n = pos.count, cosC = Math.cos(deg * Math.PI / 180);
  const fn = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i + 2 < n; i += 3){
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    b.sub(a); c.sub(a); b.cross(c).normalize();
    for (let k = 0; k < 3; k++){ fn[(i + k) * 3] = b.x; fn[(i + k) * 3 + 1] = b.y; fn[(i + k) * 3 + 2] = b.z; }
  }
  const groups = new Map();
  for (let i = 0; i < n; i++){ const key = Math.round(pos.getX(i) * 1000) + ',' + Math.round(pos.getY(i) * 1000) + ',' + Math.round(pos.getZ(i) * 1000); let g = groups.get(key); if (!g){ g = []; groups.set(key, g); } g.push(i); }
  const out = new Float32Array(n * 3);
  for (const g of groups.values()) for (const i of g){
    let x = 0, y = 0, z = 0; const ix = fn[i * 3], iy = fn[i * 3 + 1], iz = fn[i * 3 + 2];
    for (const j of g){ const jx = fn[j * 3], jy = fn[j * 3 + 1], jz = fn[j * 3 + 2]; if (ix * jx + iy * jy + iz * jz >= cosC){ x += jx; y += jy; z += jz; } }
    const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return geo;
}
const boxAt = (list, sx, sy, sz, x, y, z) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y, z); list.push(g); };
function facadePlanes(list, x, y0, z, w, h, d, tu, tv, uo){
  for (const [len, rot, px, pz] of [[w, 0, x, z + d / 2], [w, Math.PI, x, z - d / 2], [d, Math.PI / 2, x + w / 2, z], [d, -Math.PI / 2, x - w / 2, z]]){
    const g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len / tu + uo, uv.getY(k) * h / tv);
    g.rotateY(rot); g.translate(px, y0 + h / 2, pz); list.push(g);
  }
}
function addMerged(list, mat, cast, receive){ if (!list.length) return null; const m = new THREE.Mesh(mergeGeos(list), mat); m.castShadow = HIGH && cast; m.receiveShadow = HIGH && receive; scene.add(m); return m; }

