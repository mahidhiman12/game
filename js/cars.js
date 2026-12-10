'use strict';
// Metro Drive · Procedural car bodies.
// =====================================================================
// cars (procedural bodies)
// =====================================================================
const BODY = {
  hatch: { len:3.95, belt:.95, roofH:1.47, wsBase:.5, roofF:-.1, roofR:-1.3, rearBase:-1.78, steep:true, clear:.3, wr:.33, hood:.86, deck:.95 },
  sedan: { len:4.45, belt:.92, roofH:1.43, wsBase:.78, roofF:.08, roofR:-.88, rearBase:-1.58, clear:.28, wr:.35, hood:.84, deck:.92 },
  suv:   { len:4.55, belt:1.12, roofH:1.8, wsBase:.95, roofF:.3, roofR:-1.75, rearBase:-2.1, steep:true, clear:.42, wr:.42, hood:1.06, deck:1.12 },
  coupe: { len:4.45, belt:.8, roofH:1.24, wsBase:.5, roofF:-.28, roofR:-.95, rearBase:-1.9, clear:.22, wr:.35, hood:.73, deck:.82 },
  ev:    { len:4.6, belt:.9, roofH:1.43, wsBase:1.05, roofF:.15, roofR:-1.05, rearBase:-2.0, clear:.26, wr:.36, hood:.8, deck:.9 },
};
function bodyShape(t){
  const L = t.len / 2, c = t.clear, wr = t.wr, ax = L - .85, r = wr + .09;
  const th = Math.asin(clamp((c - wr) / r, -.9, .9));
  const s = new THREE.Shape();
  s.moveTo(-L + .14, c);
  for (const cx of [-ax, ax]){ s.lineTo(cx - r * Math.cos(th), c); s.absarc(cx, wr, r, Math.PI - th, th, true); }
  s.lineTo(L - .14, c);
  s.quadraticCurveTo(L + .02, c + .01, L + .03, c + .2);
  s.lineTo(L + .01, t.hood - .18);
  s.quadraticCurveTo(L - .02, t.hood - .01, L - .38, t.hood);
  s.quadraticCurveTo((L + t.wsBase) / 2, t.hood + (t.belt - t.hood) * .4, t.wsBase, t.belt);
  s.lineTo(t.rearBase, t.belt);
  if (t.steep) s.lineTo(-L + .08, t.belt - .03); else s.quadraticCurveTo(t.rearBase - .2, t.deck + .02, -L + .42, t.deck);
  s.quadraticCurveTo(-L - .02, t.deck - .02, -L - .03, t.deck - .3);
  s.lineTo(-L - .03, c + .2);
  s.quadraticCurveTo(-L - .02, c + .01, -L + .14, c);
  return s;
}
function glassShape(t){
  const s = new THREE.Shape();
  s.moveTo(t.wsBase + .04, t.belt - .03);
  s.quadraticCurveTo(t.roofF + (t.wsBase - t.roofF) * .3, t.roofH - .01, t.roofF, t.roofH);
  s.lineTo(t.roofR, t.roofH);
  s.quadraticCurveTo(t.rearBase + (t.roofR - t.rearBase) * (t.steep ? .1 : .3), t.roofH - .04, t.rearBase - .02, t.belt - .03);
  s.lineTo(t.wsBase + .04, t.belt - .03);
  return s;
}
const geoCache = {};
function carGeos(type){
  if (geoCache[type]) return geoCache[type];
  const t = BODY[type];
  // extrude the side profile, then shape it in the other two directions: the sides lean in toward the roof
  // (tumblehome) and the corners round off in plan view, so the car stops looking like a cut-out slab
  const L = t.len / 2;
  const shapeIt = (g, lean) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i);
    const up = clamp((y - t.clear - .3) / Math.max(.2, t.roofH - t.clear - .3), 0, 1), ends = Math.pow(clamp((Math.abs(x) - (L - .75)) / .8, 0, 1), 2), low = 1 - clamp((y - t.clear) / .18, 0, 1);
    p.setZ(i, p.getZ(i) * (1 - lean * up * up) * (1 - .13 * ends) * (1 - .05 * low)); } return g; };
  const ext = (shape, depth, bev, lean) => { let g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled:true, bevelThickness:bev, bevelSize:bev * .9, bevelSegments:3, curveSegments:12, steps:HIGH ? 4 : 1 }); g.translate(0, 0, -depth / 2); g = g.toNonIndexed(); shapeIt(g, lean); return creaseNormals(g, 38); };
  const wheel = new THREE.CylinderGeometry(t.wr, t.wr, .26, 22); wheel.rotateX(Math.PI / 2);
  const axle = new THREE.CylinderGeometry(t.wr, t.wr, 1.66, 18); axle.rotateX(Math.PI / 2);
  return geoCache[type] = { t, body:ext(bodyShape(t), 1.64, .09, .1), glass:ext(glassShape(t), 1.46, .06, .24), wheel, axle };
}
function makeCar(o){
  // a real 3D model in its place, once one has loaded (models.js)
  if (typeof CarModels !== 'undefined'){ const real = CarModels.standIn(o); if (real) return real; }
  const C = carGeos(o.body), t = C.t, L = t.len / 2, ax = L - .85;
  const outer = new THREE.Group(), g = new THREE.Group(); g.rotation.y = -Math.PI / 2; outer.add(g);
  let paintM = o.rusty ? rustMat() : o.kind === 'player' ? playerPaint(o.color, o.metal) : trafficPaint(o.color);
  if (o.art && !o.rusty){ paintM = o.kind === 'player' ? playerPaint(0xffffff, o.metal) : std(0xffffff, .4, .3); paintM.map = Desi.desiArt(o.art); paintM.needsUpdate = true; }
  const roofM = o.roof != null && !o.rusty ? (o.kind === 'player' ? playerPaint(o.roof, o.metal) : trafficPaint(o.roof)) : paintM;
  const add = (geo, mat, shadow) => { const m = new THREE.Mesh(geo, mat); m.castShadow = HIGH && !!shadow; g.add(m); return m; };
  const body = add(C.body, paintM, true); body.receiveShadow = HIGH;
  add(C.glass, M.glass, o.kind !== 'parked');
  const box = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(VBOX, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
  box(roofM, Math.abs(t.roofF - t.roofR) * .94, .05, 1.1, (t.roofF + t.roofR) / 2, t.roofH + .02, 0);
  if (o.kind !== 'parked'){
    box(M.trim, .09, t.roofH - t.belt, 1.3, (t.roofF + t.roofR) / 2 - .05, (t.roofH + t.belt) / 2, 0);
    // door mirrors, number plates (white for private cars in India, yellow for taxis), a bumper line
    for (const s of [-1, 1]){ box(M.trim, .1, .05, .12, t.wsBase - .05, t.belt + .02, s * .8); box(roofM, .16, .12, .1, t.wsBase - .08, t.belt + .1, s * .88); }
    const pm = o.taxi || o.yellowPlate ? M.plateY : M.plate;
    box(pm, .02, .12, .5, L + .045, t.clear + .1, 0); box(pm, .02, .12, .5, -L - .045, t.deck - .38, 0);
    box(M.trim, .06, .1, 1.5, L + .02, t.clear + .1, 0); box(M.trim, .06, .1, 1.5, -L - .02, t.clear + .1, 0);
    box(M.grille, .05, .16, .9, L + .03, t.clear + .27, 0);
  }
  box(M.headlamp, .07, .11, .4, L - .02, t.hood - .14, .6); box(M.headlamp, .07, .11, .4, L - .02, t.hood - .14, -.6);
  const tail = o.kind === 'player' ? M.tailP : M.taillamp;
  box(tail, .06, .12, .42, -L, t.deck - .14, .6); box(tail, .06, .12, .42, -L, t.deck - .14, -.6);
  if (o.taxi) box(M.taxiSign, .35, .2, .7, (t.roofF + t.roofR) / 2, t.roofH + .14, 0);
  const wheels = [], fronts = [];
  if (o.kind === 'player'){
    for (const [x, z] of [[ax, .8], [ax, -.8], [-ax, .8], [-ax, -.8]]){
      const piv = new THREE.Group(); piv.position.set(x, t.wr, z);
      const w = new THREE.Mesh(C.wheel, [M.tire, M.rim, M.rim]); w.castShadow = HIGH; piv.add(w); g.add(piv); wheels.push(w); if (x > 0) fronts.push(piv);
    }
  } else for (const x of [ax, -ax]){ const w = new THREE.Mesh(C.axle, [M.tire, M.rim, M.rim]); w.position.set(x, t.wr, 0); g.add(w); wheels.push(w); }
  outer.userData = { wheels, fronts, wr:t.wr, lf:{ x:.6, y:t.hood - .14, z:L }, lr:{ x:.6, y:t.deck - .14, z:-L } };
  return outer;
}

