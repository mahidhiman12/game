'use strict';
// Metro Drive · The inside view (camera mode 2): a driver's-eye cockpit instead of a bare road. For cars: dashboard,
// a steering wheel that turns with you, speed and rev dials with live needles, windscreen pillars, roof lining,
// rear-view and wing mirrors, door sills and the bonnet in your paint. Bikes and autos get handlebars, tank or canopy;
// the bus a big wheel and a wide windscreen. India drives on the left, so the driver sits on the right there.
// Built in the car's local space (facing +z) and moved with the car every frame; hud.js puts the camera at `eye`.
const Cockpit = (() => {
  let g = null, key = '', wheel = null, bars = null, needles = [], eye = { x:0, y:1.2, z:0 }, on = false, hidden = null;
  const DRV = INDIA ? -1 : 1;   // the driver's side, in local x (facing +z, -x is the right-hand side)
  const mats = {};
  const mat = (k, c, r, m, extra) => mats[k] || (mats[k] = std(c, r, m || 0, extra));
  function dialTexture(max, step, label){
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#0d0f12'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.strokeStyle = '#59606a'; x.lineWidth = 6; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let v = 0; v <= max; v += step / 2){
      const f = v / max, a = (135 + 270 * f) * Math.PI / 180, major = v % step === 0, r0 = major ? 92 : 102;
      x.strokeStyle = f > .8 && label === 'RPM' ? '#ff4a3d' : '#e8ecf0'; x.lineWidth = major ? 5 : 2.5;
      x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); x.stroke();
      if (major){ x.fillStyle = '#e8ecf0'; x.font = '600 22px sans-serif'; x.fillText(label === 'RPM' ? v / 1000 : v, 128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); }
    }
    x.fillStyle = '#8fd0ff'; x.font = '700 20px sans-serif'; x.fillText(label, 128, 180);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  let speedTex = null, rpmTex = null;
  function build(){
    if (g){ scene.remove(g); g = null; }
    g = new THREE.Group(); g.rotation.order = 'YXZ'; needles = []; wheel = null; bars = null;
    const p = player, kind = p.kind || 'car', paint = mat('paint' + (p.paintHex ?? 0), p.paintHex ?? 0x888888, .35, .35);
    const dark = mat('dark', 0x1c1e21, .8), trim = mat('trim', 0x2e3136, .6), liner = mat('liner', 0xb9b4aa, .9), metal = mat('metal', 0x9aa0a6, .3, .8);
    const glassM = mat('mirror', 0x9fb4c4, .05, .9), screen = mat('screen', 0x10243a, .3, 0, { emissive:col(0x2a6fb0), emissiveIntensity:.6 });
    const bx = (m, sx, sy, sz, x, y, z, rx, parent) => { const o = new THREE.Mesh(G.box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (rx) o.rotation.x = rx; (parent || g).add(o); return o; };
    const rod = (m, a, b, w, h) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), o = new THREE.Mesh(G.box, m); o.scale.set(w, h, len); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.add(o); o.lookAt(b[0], b[1], b[2]); return o; };
    speedTex = speedTex || dialTexture(200, 20, 'km/h'); rpmTex = rpmTex || dialTexture(8000, 1000, 'RPM');
    const dial = (tex, x, y, z, r, fn) => {
      const d = new THREE.Group(); d.position.set(x, y, z); d.rotation.y = Math.PI; g.add(d);
      const face = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map:tex, toneMapped:false })); d.add(face);
      const nd = new THREE.Group(); nd.position.z = .004; d.add(nd);
      const n = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color:0xff5a2a, toneMapped:false })); n.scale.set(r * .07, r * .85, .003); n.position.y = r * .38; nd.add(n);
      needles.push({ nd, fn });
    };
    const speedF = () => Math.min(1, Math.abs(player.v) * 3.6 / 200), rpmF = () => Math.min(1, (player.rpm || 800) / 8000);
    g.updateMatrixWorld(true);
    if (kind === 'car'){
      const t = BODY[p.body] || BODY.sedan, L = t.len / 2;
      const dashTop = t.belt + .05;
      eye = { x:DRV * .37, y:Math.min(t.roofH - .23, dashTop + .27), z:(t.roofF + t.roofR) / 2 + .05 };   // tall SUVs: sit lower so the dials stay in view
      const z0 = eye.z + .48, z1 = t.wsBase;
      bx(dark, 1.56, .3, z1 - z0, 0, dashTop - .15, (z0 + z1) / 2);
      bx(trim, 1.5, .04, .06, 0, dashTop - .02, z0 + .02);                                 // the dash's lip
      bx(dark, .46, .1, .24, eye.x, dashTop + .05, z0 + .1);                               // the hood over the dials
      dial(speedTex, eye.x - DRV * .1, dashTop - .03, z0 - .006, .07, speedF);
      dial(rpmTex, eye.x + DRV * .1, dashTop - .03, z0 - .006, .07, rpmF);
      bx(screen, .26, .15, .02, -DRV * .05, dashTop - .1, z0 - .01);                       // the music screen in the middle
      bx(trim, .3, .5, .35, -DRV * .05, dashTop - .45, z0 - .1);                           // centre console
      // steering wheel: rim, three spokes and a hub, on a column into the dash; the inner group turns with you
      const w = new THREE.Group(); w.position.set(eye.x, eye.y - .37, eye.z + .41); w.rotation.x = .38; g.add(w);
      wheel = new THREE.Group(); w.add(wheel);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.185, .022, 10, 40), dark); wheel.add(rim);
      bx(dark, .34, .04, .025, 0, -.01, 0, 0, wheel); bx(dark, .04, .17, .025, 0, -.09, 0, 0, wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .05, 16), trim); hub.rotation.x = Math.PI / 2; wheel.add(hub);
      bx(dark, .07, .07, .32, 0, -.03, .17, 0, w);
      // windscreen pillars, header and roof lining, rear-view mirror
      for (const s of [-1, 1]) rod(trim, [s * .75, t.belt + .04, t.wsBase - .02], [s * .67, t.roofH - .05, t.roofF], .07, .09);
      bx(trim, 1.46, .07, .14, 0, t.roofH - .07, t.roofF - .04);
      bx(liner, 1.5, .02, t.roofF - t.roofR, 0, t.roofH - .03, (t.roofF + t.roofR) / 2);
      bx(dark, .03, .08, .03, 0, t.roofH - .1, t.roofF - .07); bx(dark, .27, .08, .025, 0, t.roofH - .17, t.roofF - .1); bx(glassM, .25, .065, .005, 0, t.roofH - .17, t.roofF - .114);
      // door sills and panels down both sides, wing mirrors outside
      for (const s of [-1, 1]){
        const za = eye.z - .6, len = z1 - za;
        bx(trim, .08, .06, len, s * .77, t.belt + .02, za + len / 2); bx(dark, .04, t.belt - .45, len, s * .79, (t.belt + .45) / 2, za + len / 2);
        bx(paint, .2, .13, .1, s * .99, t.belt + .1, t.wsBase - .15); bx(glassM, .17, .1, .01, s * .99, t.belt + .1, t.wsBase - .205); bx(dark, .14, .03, .05, s * .86, t.belt + .07, t.wsBase - .12);
      }
      // the bonnet, out to the nose
      bx(paint, 1.62, .06, L - .25 - t.wsBase, 0, t.hood - .03, (t.wsBase + L - .25) / 2);
      bx(paint, 1.5, .03, .05, 0, t.hood + .005, (t.wsBase + L - .25) / 2);   // a crease down the middle catches the light
    } else if (kind === 'bike'){
      eye = { x:0, y:1.55, z:-.28 };
      bars = new THREE.Group(); bars.position.set(0, 1.06, .28); g.add(bars);
      bx(dark, .72, .035, .035, 0, 0, 0, 0, bars); for (const s of [-1, 1]){ bx(trim, .12, .045, .045, s * .36, 0, 0, 0, bars); bx(metal, .02, .26, .02, s * .27, .13, .02, 0, bars); bx(dark, .11, .07, .02, s * .27, .27, .02, 0, bars); bx(glassM, .09, .055, .005, s * .27, .27, .009, 0, bars); }
      bx(paint, .3, .2, .16, 0, -.02, .14, 0, bars);
      dial(speedTex, 0, 1.15, .33, .065, speedF); needles[needles.length - 1].nd.parent.rotation.x = -.5;
      bx(paint, .32, .2, .48, 0, .9, -.05);
    } else if (kind === 'auto'){
      eye = { x:0, y:1.42, z:-.05 };
      bars = new THREE.Group(); bars.position.set(0, 1.08, .55); g.add(bars);
      bx(dark, .62, .035, .035, 0, 0, 0, 0, bars); for (const s of [-1, 1]) bx(trim, .1, .045, .045, s * .32, 0, 0, 0, bars);
      bx(dark, 1.2, .5, .08, 0, .95, .78); dial(speedTex, 0, 1.1, .735, .065, speedF);
      bx(paint, 1.34, .08, .1, 0, 1.8, .78); bx(paint, 1.34, .04, 1.3, 0, 1.84, .15);
      for (const s of [-1, 1]){ bx(dark, .05, 1.0, .05, s * .64, 1.3, .8); bx(dark, .05, 1.1, .05, s * .66, 1.3, -.45); }
      bx(glassM, .2, .07, .02, 0, 1.68, .72);
    } else {   // bus
      const u = p.mesh ? p.mesh.userData : {}, fz = (u.half || 5.5) - 1.0;
      eye = { x:DRV * .8, y:2.6, z:fz - 1.15 };
      bx(dark, 2.4, .45, .7, 0, 2.0, fz - .2); bx(dark, .56, .2, .12, eye.x, 2.3, fz - .5);    // dash, and the binnacle over the dials
      dial(speedTex, eye.x - DRV * .13, 2.33, fz - .565, .085, speedF); dial(rpmTex, eye.x + DRV * .13, 2.33, fz - .565, .085, rpmF);
      const w = new THREE.Group(); w.position.set(eye.x, 2.15, eye.z + .5); w.rotation.x = 1.0; g.add(w); wheel = new THREE.Group(); w.add(wheel);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.25, .025, 10, 40), dark)); bx(dark, .46, .04, .03, 0, 0, 0, 0, wheel); bx(dark, .04, .46, .03, 0, 0, 0, 0, wheel);
      for (const s of [-1, 1]) bx(trim, .12, 1.3, .12, s * 1.2, 2.85, fz + .05);
      bx(trim, 2.5, .12, .14, 0, 3.45, fz); bx(liner, 2.5, .03, 2.5, 0, 3.5, fz - 1.3);
      bx(glassM, .3, .1, .02, 0, 3.3, fz - .1);
    }
    for (const n of needles) n.nd.rotation.z = 2.36;
    g.visible = false; scene.add(g);
  }
  // show or hide: the cockpit in, the car body out (but not its headlights, which are children of the car)
  function show(v){
    let changed = v !== on;
    if (v && player.mesh){ const k = player.mesh.uuid + '|' + player.kind + '|' + (player.body || '') + '|' + player.paintHex; if (k !== key){ key = k; build(); changed = true; } }
    if (!changed) return; on = v;
    if (g) g.visible = v;
    // put back exactly what was hidden (on whichever mesh it was, even one since left parked at a metro station)
    if (hidden){ for (const ch of hidden) ch.visible = true; hidden = null; }
    if (v && player.mesh){ hidden = player.mesh.children.filter(ch => ch !== headL && ch !== headT && ch.visible); for (const ch of hidden) ch.visible = false; }
    const base = innerWidth < innerHeight ? 75 : 62;
    camera.fov = v ? base + 10 : base; camera.near = v ? .08 : .3; camera.updateProjectionMatrix();
  }
  // every frame in the inside view: move the cockpit with the car, turn the wheel, move the needles, place the camera
  function place(shake){
    const want = (innerWidth < innerHeight ? 75 : 62) + 10; if (camera.fov !== want || camera.near !== .08){ camera.fov = want; camera.near = .08; camera.updateProjectionMatrix(); }
    const p = player, fy = (p.fy || 0) + (p.bob || 0), pitch = p.fy ? -Math.atan(flySlope(p.x) * Math.sin(p.h)) : 0;
    // ride with the body on its springs (suspension.js)
    const su = p.susp || { p:0, r:0, ay:0 };
    g.position.set(p.x, fy + su.ay, p.z); g.rotation.order = 'YXZ'; g.rotation.y = p.h; g.rotation.x = pitch + su.p; g.rotation.z = su.r;
    if (wheel) wheel.rotation.z = (p.steerVis || 0) * 4.5;
    if (bars) bars.rotation.y = -(p.steerVis || 0) * .8;
    for (const n of needles) n.nd.rotation.z = 2.36 - 4.72 * n.fn();
    g.updateMatrixWorld(true);
    const e = new THREE.Vector3(eye.x, eye.y, eye.z).applyMatrix4(g.matrixWorld);
    // look ahead, a little into the turn, and a touch down so the dash and bonnet are in the picture
    const look = (p.steerVis || 0) * -.35, t = new THREE.Vector3(eye.x + Math.sin(look) * 20, eye.y - 1.35, eye.z + Math.cos(look) * 20).applyMatrix4(g.matrixWorld);
    const sh = shake * .35;
    camera.position.set(e.x + (Math.random() - .5) * sh, e.y + (Math.random() - .5) * sh, e.z + (Math.random() - .5) * sh);
    camera.lookAt(t);
  }
  return { show, place, get on(){ return on; } };
})();
