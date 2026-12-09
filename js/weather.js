'use strict';
// Metro Drive · Mission markers, weather, rain and time of day.
// =====================================================================
// mission markers
// =====================================================================
const beacon = new THREE.Group();
{
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 22, 28, 1, true), new THREE.MeshBasicMaterial({ color:0xf6b42c, transparent:true, opacity:.22, side:THREE.DoubleSide, depthWrite:false, toneMapped:false }));
  cyl.position.y = 11; beacon.add(cyl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.1, 4, 36), new THREE.MeshBasicMaterial({ color:0xf6b42c, transparent:true, opacity:.85, side:THREE.DoubleSide, depthWrite:false, toneMapped:false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .07; beacon.add(ring);
  beacon.userData = { cyl, ring }; scene.add(beacon);
}
const bayMat = new THREE.MeshBasicMaterial({ color:0xf6b42c, transparent:true, opacity:.45, depthWrite:false, toneMapped:false });
const bay = new THREE.Mesh(G.mark, bayMat); bay.scale.set(3, 1, 5.5); scene.add(bay);
const bayArrow = (() => { const g = new THREE.CircleGeometry(1, 3); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); g.scale(.8, 1, 1.1); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.85, depthWrite:false, toneMapped:false })); m.visible = false; scene.add(m); return m; })();
const arrow = new THREE.Group();
{
  const cone = new THREE.ConeGeometry(.55, 1.5, 12); cone.rotateX(Math.PI / 2); cone.translate(0, 0, .9);
  // a flat, see-through chevron: shows the way without blocking the view of the road
  const mat = new THREE.MeshBasicMaterial({ color:0xf6b42c, toneMapped:false, transparent:true, opacity:.55, depthWrite:false });
  arrow.add(new THREE.Mesh(cone, mat));
  const stem = new THREE.Mesh(G.box, mat); stem.scale.set(.32, .14, 1.2); stem.position.z = -.3; arrow.add(stem);
  arrow.scale.set(.6, .22, .6); scene.add(arrow);
}

// =====================================================================
// weather & time of day
// =====================================================================
const SKYP = {
  day:   { top:0x3c7ccc, otop:0x8a949f, hor:0xc4dcef, ohor:0xb1b8bf, ground:0x5d625f, sun:0xfff1d8, cloud:0xffffff, ocloud:0x8a9097, elev:.95, sunLight:0xfff0dc, sunI:2.8, hemiSky:0xcfe2ff, hemiGround:0x5b5348, hemiI:.55, exp:1.0 },
  dusk:  { top:0x24345f, otop:0x4a4d57, hor:0xf2a06a, ohor:0x8c807a, ground:0x2e2a2c, sun:0xff9850, cloud:0xe39a7c, ocloud:0x5e5658, elev:.14, sunLight:0xffa564, sunI:2.0, hemiSky:0x8a94c0, hemiGround:0x3b302a, hemiI:.45, exp:1.05 },
  night: { top:0x03060f, otop:0x0a0d13, hor:0x16203a, ohor:0x1a1e26, ground:0x050608, sun:0x8ea6ff, cloud:0x1c2234, ocloud:0x121418, elev:.75, sunLight:0x8ea6ff, sunI:.35, hemiSky:0x3a4a7a, hemiGround:0x0b0b0f, hemiI:.25, exp:1.3 },
};
let envKey = '', curTod = 'day', curWx = 'clear', headOn = false, rainAmt = 0, lightningOn = false, nextBolt = 0, flashT = 0, baseHemi = .5;
const RAIN_N = HIGH ? 6000 : 2200;
const rainPos = new Float32Array(RAIN_N * 6), rainSeed = new Float32Array(RAIN_N * 4);
for (let i = 0; i < RAIN_N; i++){ rainSeed[i * 4] = Math.random() * 70; rainSeed[i * 4 + 1] = Math.random() * 34 - 2; rainSeed[i * 4 + 2] = Math.random() * 70; rainSeed[i * 4 + 3] = 20 + Math.random() * 8; }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color:col(0xbac4d0), transparent:true, opacity:.35, depthWrite:false }));
rain.frustumCulled = false; rain.visible = false; scene.add(rain);
function updateRain(dt){
  if (!rain.visible) return;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, n = Math.floor(RAIN_N * Math.min(1, rainAmt));
  const len = .6 + rainAmt * .3, windX = .08 + rainAmt * .1, fall = .8 + rainAmt * .35;
  for (let i = 0; i < RAIN_N; i++){
    const s = i * 4, o = i * 6;
    if (i >= n){ rainPos[o + 1] = rainPos[o + 4] = -100; continue; }
    let y = rainSeed[s + 1] - rainSeed[s + 3] * fall * dt; if (y < -2) y += 34; rainSeed[s + 1] = y;
    const rx = ((rainSeed[s] - cx) % 70 + 105) % 70 - 35, rz = ((rainSeed[s + 2] - cz) % 70 + 105) % 70 - 35;
    const X = cx + rx, Y = y + cy - 12, Z = cz + rz;
    rainPos[o] = X; rainPos[o + 1] = Y; rainPos[o + 2] = Z;
    rainPos[o + 3] = X - windX * len * 3; rainPos[o + 4] = Y - len; rainPos[o + 5] = Z - windX * len;
  }
  rainGeo.attributes.position.needsUpdate = true;
}
function setEnvironment(tod, wx){
  curTod = tod; curWx = wx; const w = WX[wx], b = SKYP[tod];
  const oc = clamp((w.cloud - .3) / .7, 0, 1);
  const hor = col(mixHex(b.hor, b.ohor, oc));
  if (INDIA) hor.lerp(col(tod === 'night' ? 0x2b2418 : 0xd9c39a), tod === 'day' ? .4 : .25);
  skyU.top.value.copy(col(mixHex(b.top, b.otop, oc))); skyU.horizon.value.copy(hor); skyU.ground.value.copy(col(b.ground));
  skyU.sunCol.value.copy(col(b.sun)).multiplyScalar(1 - oc * .88);
  skyU.cloud.value = w.cloud; skyU.cloudCol.value.copy(col(mixHex(b.cloud, b.ocloud, oc)));
  skyU.stars.value = tod === 'night' ? 1 - oc : 0;
  const az = .65; skyU.sunDir.value.set(Math.cos(b.elev) * Math.cos(az), Math.sin(b.elev), Math.cos(b.elev) * Math.sin(az));
  sunOffset.copy(skyU.sunDir.value).multiplyScalar(140);
  const fogC = hor.clone().multiplyScalar(wx === 'fog' ? 1 : .94);
  scene.fog.color.copy(fogC); scene.fog.density = w.fog * (tod === 'night' ? 1.1 : 1) * (INDIA ? 1.5 : 1); scene.background.copy(fogC);
  sun.color.copy(col(b.sunLight)); sun.intensity = b.sunI * (1 - oc * .8);
  if (INDIA) sun.color.lerp(col(0xffd49a), .35);
  hemi.color.copy(col(b.hemiSky)); hemi.groundColor.copy(col(b.hemiGround)); baseHemi = hemi.intensity = b.hemiI * (1 + oc * .35);
  renderer.toneMappingExposure = b.exp;
  const lit = tod === 'night' ? 1 : tod === 'dusk' ? .55 : 0;
  for (const m of facadeMats) m.emissive.setScalar(lit * .9);
  storeMat.emissive.setScalar(lit);
  if (IND){ IND.facMat.emissive.setScalar(lit * .9); IND.shopMat.emissive.setScalar(lit); IND.signMat.emissive.setScalar(.12 + lit * 1.1); IND.boardMat.emissive.setScalar(lit * .7); }
  lampHeadMat.emissiveIntensity = lit * 3; glowDiscs.visible = lit > 0; glowDiscMat.opacity = .2 * lit; lampLit = lit;
  bulbGlow = .35 + lit * .65; for (const h of lightHeads) h.last = '';
  const ca = staticGlow.geometry.attributes.color, lc = col(INDIA ? 0xffa452 : 0xffcf8a);
  for (let k = 0; k < lampSpots.length; k++) ca.setXYZ(k, lc.r * lit, lc.g * lit, lc.b * lit);
  ca.needsUpdate = true;
  headOn = lit > 0 || w.rain > 0 || wx === 'fog';
  headL.intensity = headOn ? (tod === 'night' ? 3.2 : tod === 'dusk' ? 2.4 : 1.4) : 0;
  M.headlamp.emissiveIntensity = headOn ? 2.4 : .3;
  M.taillamp.emissiveIntensity = headOn ? 1.2 : .3;
  M.taxiSign.emissiveIntensity = .7 + lit;
  const wet = w.wet ? 1 : 0;
  M.road.roughnessMap = wet ? roughWet : roughDry; M.road.color.setScalar(wet ? .62 : 1); M.road.envMapIntensity = wet ? 1.7 : .7;
  M.lot.roughnessMap = wet ? roughWet : roughDry; M.lot.color.copy(col(0xd8d8d8)).multiplyScalar(wet ? .65 : 1);
  M.walk.roughness = wet ? .5 : 1; M.walk.color.setScalar(wet ? .72 : 1);
  M.white.roughness = M.yellow.roughness = wet ? .22 : .6; M.curb.roughness = wet ? .4 : .85;
  if (IND){ IND.potMat.roughness = wet ? .03 : .95; IND.potMat.color.copy(col(wet ? 0x1d2228 : 0x2e2822)); IND.edgeMat.color.setScalar(wet ? .7 : 1); }
  rainAmt = w.rain; rain.visible = rainAmt > 0; rain.material.opacity = .26 + .16 * Math.min(1, rainAmt) - (tod === 'night' ? .08 : 0);
  lightningOn = !!w.lightning; nextBolt = worldT + 3 + Math.random() * 5;
  wxSlow = wx === 'storm' ? .75 : wx === 'rain' ? .85 : wx === 'fog' ? .78 : 1;
  Sound.setRain(rainAmt);
  const key = tod + '|' + wx; if (key !== envKey){ envKey = key; rebuildEnv(); }
}
function updateWeather(dt){
  skyU.time.value = worldT;
  if (lightningOn && worldT > nextBolt){ flashT = .45; nextBolt = worldT + 6 + Math.random() * 9; const d = 300 + Math.random() * 1800; setTimeout(() => Sound.thunder(), d); }
  if (flashT > 0){
    flashT -= dt; const f = Math.max(0, flashT / .45) * (Math.random() < .35 ? .4 : 1);
    skyU.flash.value = f * 1.4; hemi.intensity = baseHemi + f * 3;
  } else if (skyU.flash.value){ skyU.flash.value = 0; hemi.intensity = baseHemi; }
  updateRain(dt);
}

