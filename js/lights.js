'use strict';
// Metro Drive · Traffic lights, street lamps, glow sprites and nearby lamp lights.
// =====================================================================
// traffic lights, street lamps, glow sprites
// =====================================================================
const _m4 = new THREE.Matrix4(), _v3 = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _s3 = new THREE.Vector3(), _c = new THREE.Color();
const lightHeads = [], lampSpots = [];
const poleGeo = new THREE.CylinderGeometry(.09, .12, 1, 8); poleGeo.translate(0, .5, 0);
{
  const stops = [];
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) for (const [dx, dz] of DIRS){
    if (!hasLight([i, j]) || !edgeOk([i - dx, j - dz], [i, j])) continue;
    const rx = -dz, rz = dx, nx = i * P, nz = j * P;
    lightHeads.push({ node:[i, j], axis:dx !== 0 ? 0 : 1, dx, dz, last:'', x:nx - dx * (HALF + 1.1) + rx * SIDE * (HALF + 1.1), z:nz - dz * (HALF + 1.1) + rz * SIDE * (HALF + 1.1) });
    mark(stops, nx - dx * (HALF + 3.4) + rx * LANE * SIDE, nz - dz * (HALF + 3.4) + rz * LANE * SIDE, dx === 0, .45, 6.4, .035);
  }
  const sm = new THREE.InstancedMesh(G.mark, M.white, stops.length); stops.forEach((m, k) => sm.setMatrixAt(k, m)); sm.receiveShadow = HIGH; scene.add(sm);
  const poles = new THREE.InstancedMesh(poleGeo, M.darkMetal, lightHeads.length), boxes = new THREE.InstancedMesh(G.box, M.darkMetal, lightHeads.length);
  lightHeads.forEach((h, k) => {
    _m4.compose(_v3.set(h.x, .3, h.z), q0, _s3.set(1, 4.3, 1)); poles.setMatrixAt(k, _m4);
    _m4.compose(_v3.set(h.x, 4.9, h.z), q0, _s3.set(.5, 1.45, .5)); boxes.setMatrixAt(k, _m4);
  });
  poles.castShadow = boxes.castShadow = HIGH; scene.add(poles, boxes);
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++){
    const m = i * P + P / 2;
    for (const sd of [-1, 1]){
      const bj = sd < 0 ? j - 1 : j;
      if (blockAt(i, bj) && edgeOk([i, j], [i + 1, j]) && !nearMouth(m, j * P + sd * (HALF + .8), 1)) lampSpots.push([m, j * P + sd * (HALF + .8), 0, -sd]);
      if (blockAt(bj, i) && edgeOk([j, i], [j, i + 1]) && !nearMouth(j * P + sd * (HALF + .8), m, 1)) lampSpots.push([j * P + sd * (HALF + .8), m, -sd, 0]);
    }
  }
  // a lamp on the wall every 20 m or so down each gali
  lampSpots.push(...GALI_LAMPS);
}
const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.19, 10, 8), new THREE.MeshBasicMaterial({ color:0xffffff, toneMapped:false }), lightHeads.length);
for (let k = 0; k < lightHeads.length; k++){ bulbs.setColorAt(k, _c.set(0x333333)); bulbs.setMatrixAt(k, _m4.makeTranslation(0, -10, 0)); }
scene.add(bulbs);
const lampHeadMat = std(0xd9dcdf, .4, .2, { emissive:col(0xffd896), emissiveIntensity:0 });
const glowDiscMat = new THREE.MeshBasicMaterial({ color:col(INDIA ? 0xffa452 : 0xffc773), transparent:true, opacity:.2, blending:THREE.AdditiveBlending, depthWrite:false });
let glowDiscs;
{
  const poles = new THREE.InstancedMesh(poleGeo, M.darkMetal, lampSpots.length), heads = new THREE.InstancedMesh(G.box, lampHeadMat, lampSpots.length);
  const gg = new THREE.CircleGeometry(6, 24); gg.rotateX(-Math.PI / 2);
  glowDiscs = new THREE.InstancedMesh(gg, glowDiscMat, lampSpots.length);
  lampSpots.forEach(([x, z, gx, gz], k) => {
    _m4.compose(_v3.set(x, .3, z), q0, _s3.set(1, 6, 1)); poles.setMatrixAt(k, _m4);
    _m4.compose(_v3.set(x + gx * .5, 6.3, z + gz * .5), q0, _s3.set(.8, .2, .55)); heads.setMatrixAt(k, _m4);
    _m4.compose(_v3.set(x + gx * 2.6, .06, z + gz * 2.6), q0, _one); glowDiscs.setMatrixAt(k, _m4);
  });
  poles.castShadow = HIGH; glowDiscs.visible = false; glowDiscs.renderOrder = 2; scene.add(poles, heads, glowDiscs);
}
function glowPoints(n, size){
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map:glowTex, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true, toneMapped:false }));
  p.frustumCulled = false; p.renderOrder = 5; scene.add(p); return p;
}
const staticGlow = glowPoints(lampSpots.length + lightHeads.length, 2.8);
{
  const pa = staticGlow.geometry.attributes.position;
  lampSpots.forEach(([x, z, gx, gz], k) => pa.setXYZ(k, x + gx * .5, 6.15, z + gz * .5));
  lightHeads.forEach((h, k) => pa.setXYZ(lampSpots.length + k, h.x, -50, h.z));
}
const MAXG = (MAX_TRAFFIC + 5) * 4;
const carGlow = glowPoints(MAXG, 1.35);
const LCOL = { r:new THREE.Color(0xff3b30), y:new THREE.Color(0xffc21a), g:new THREE.Color(0x2ee66b) };
let lampLit = 0, bulbGlow = .35;
function updateLights(){
  let dirty = false;
  const pa = staticGlow.geometry.attributes.position, ca = staticGlow.geometry.attributes.color, base = lampSpots.length;
  lightHeads.forEach((h, k) => {
    const st = lightState(h.node, h.axis); if (st === h.last) return; h.last = st; dirty = true;
    const y = st === 'r' ? 5.35 : st === 'y' ? 4.9 : 4.45, x = h.x - h.dx * .27, z = h.z - h.dz * .27;
    _m4.compose(_v3.set(x, y, z), q0, _one); bulbs.setMatrixAt(k, _m4); bulbs.setColorAt(k, LCOL[st]);
    pa.setXYZ(base + k, x - h.dx * .1, y, z - h.dz * .1); ca.setXYZ(base + k, LCOL[st].r * bulbGlow, LCOL[st].g * bulbGlow, LCOL[st].b * bulbGlow);
  });
  if (dirty){ bulbs.instanceMatrix.needsUpdate = true; bulbs.instanceColor.needsUpdate = true; pa.needsUpdate = true; ca.needsUpdate = true; }
}
// real point lights that follow the lamps nearest the player (High graphics only)
const lampLights = [];
if (HIGH) for (let k = 0; k < 4; k++){ const l = new THREE.PointLight(INDIA ? 0xffae5e : 0xffd59a, 0, 26, 1.6); scene.add(l); lampLights.push(l); }
let lampLightT = 0;
function updateLampLights(dt){
  if (!lampLights.length) return;
  lampLightT -= dt; if (lampLightT > 0) return; lampLightT = .25;
  if (lampLit <= 0){ for (const l of lampLights) l.intensity = 0; return; }
  const fx = camera.position.x, fz = camera.position.z;
  const near = lampSpots.map((s, k) => [k, (s[0] - fx) ** 2 + (s[1] - fz) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, lampLights.length);
  near.forEach(([k], i) => { const s = lampSpots[k]; lampLights[i].position.set(s[0] + s[2] * 1.2, 5.8, s[1] + s[3] * 1.2); lampLights[i].intensity = 1.4 * lampLit; });
}

