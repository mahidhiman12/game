'use strict';
// Metro Drive · Suspension: the body of every vehicle rides on springs.
// =====================================================================
// The driving model moves a car as one point with a heading. On top of that, each vehicle's body now has three
// spring-and-damper motions of its own:
//   pitch: the nose dips under braking and squats back under power
//   roll:  the body leans out of a turn
//   heave: it floats over crests and sinks into dips (the uneven roads, see curvy.js), and is kicked by speed bumps
//          and potholes, then settles
// The wheels stay on the road: the whole car is tilted and lifted, then each wheel is put back where it was.
// Buses and trucks are softer and lean more, sports cars are stiffer, bikes don't roll (they lean on their own).
// =====================================================================
const Susp = (() => {
  const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _B = new THREE.Matrix4(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _o = new THREE.Vector3();

  // the wheel nodes to hold on the road, and how they sit inside the car
  function rig(mesh){
    const u = mesh.userData;
    if (u.suspRig) return u.suspRig;
    mesh.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(), seen = new Set(), list = [];
    for (const w of u.wheels || []){
      // a wheel that turns inside a small pivot (steering, or a calliper beside it): move the pivot
      const pv = w.parent, n = pv && pv !== mesh && (/^__piv/.test(pv.name) || (u.fronts || []).includes(pv) || pv.children.length <= 3) ? pv : w;
      if (!n.parent || seen.has(n)) continue; seen.add(n);
      const C = new THREE.Matrix4().multiplyMatrices(inv, n.parent.matrixWorld);
      list.push({ n, C, Ci:C.clone().invert(), p0:n.position.clone(), rest:n.position.clone().applyMatrix4(C) });
    }
    u.suspRig = list;
    return list;
  }
  // how a vehicle rides: w natural frequency (rad/s), z damping ratio, kp pitch and kr roll (rad per m/s^2)
  function tune(o){
    const half = o.half || (o.mesh && o.mesh.userData.half) || 2.2;
    if (o.kind === 'bike') return { w:11, z:.45, kp:.003, kr:0 };
    if (half >= 3) return { w:7, z:.3, kp:.006, kr:.011 };          // buses and trucks
    let t = { w:10, z:.36, kp:.0045, kr:.006 };
    if (o.kind === 'auto' || half < 1.6) t = { w:10, z:.32, kp:.005, kr:.009 };   // autos and small things: tippy
    if (o === player && typeof drive !== 'undefined' && drive){
      if (drive.body === 'suv' || drive.id === 'bus') t = { w:8.5, z:.32, kp:.0055, kr:.0085 };
      else if (drive.body === 'coupe' || drive.id === 'f458' || drive.ev) t = { w:12.5, z:.42, kp:.0033, kr:.004 };
      else if (drive.rusty) t = { w:8.5, z:.22, kp:.005, kr:.008 };   // worn-out dampers: wallows and bounces
    }
    return t;
  }
  const heightAt = (x, z) => typeof Curvy !== 'undefined' && Curvy.on ? Curvy.off(x, z, _o).y : 0;
  const ang = d => Math.atan2(Math.sin(d), Math.cos(d));

  function apply(o, dt){
    const mesh = o.mesh; if (!mesh || !mesh.visible) return;
    let s = o.susp;
    if (!s){ s = o.susp = { p:0, vp:0, r:0, vr:0, yb:o.bob || 0, vy:0, lv:o.v || 0, lh:o.h || 0, lb:o.bob || 0, al:0, at:0, ap:0, ar:0, ay:0, wx:NaN, wz:NaN, wy:NaN }; }
    // the game sets the car's pose each frame; where it didn't, take back what was added last frame
    if (mesh.rotation.x === s.wx) mesh.rotation.x -= s.ap;
    if (mesh.rotation.z === s.wz) mesh.rotation.z -= s.ar;
    if (mesh.position.y === s.wy) mesh.position.y -= s.ay;
    const bob = o.bob || 0;
    if (dt > 0){
      const v = o.v || 0, T = tune(o), k = T.w * T.w, c = 2 * T.z * T.w;
      // accelerations the body feels, smoothed a little (they come from frame-to-frame changes)
      const al = clamp((v - s.lv) / dt, -25, 25), at = clamp(v * ang((o.h || 0) - s.lh) / dt, -14, 14);
      s.al += (al - s.al) * Math.min(1, dt * 14); s.at += (at - s.at) * Math.min(1, dt * 14);
      s.lv = v; s.lh = o.h || 0;
      // the road's rise and fall under the car, felt as up and down acceleration at speed
      let av = 0;
      if (!o.fy || o.fy < .3){ const d = 2.5, fx = Math.sin(o.h || 0) * d, fz = Math.cos(o.h || 0) * d;
        av = clamp(v * v * (heightAt(o.x + fx, o.z + fz) - 2 * heightAt(o.x, o.z) + heightAt(o.x - fx, o.z - fz)) / (d * d), -12, 12); }
      const bv = (bob - s.lb) / dt; s.lb = bob;
      // semi-implicit springs (two steps for stiff ones at low frame rates)
      const n = dt * T.w > .35 ? 2 : 1, h = dt / n;
      for (let i = 0; i < n; i++){
        s.vp += (-k * (s.p + T.kp * s.al) - c * s.vp) * h; s.p += s.vp * h;
        s.vr += (-k * (s.r - T.kr * s.at) - c * s.vr) * h; s.r += s.vr * h;
        s.vy += (k * (bob - s.yb) + c * (bv - s.vy) - av) * h; s.yb += s.vy * h;
      }
      s.p = clamp(s.p, -.09, .09); s.r = clamp(s.r, -.1, .1); s.yb = clamp(s.yb, bob - .15, bob + .15);
      if (o.kind === 'bike') s.r = 0;
    }
    // pose: the car as the game placed it (a), then with the body moved (b)
    mesh.updateMatrix(); _a.copy(mesh.matrix);
    s.ap = s.p; s.ar = s.r; s.ay = s.yb - bob;
    mesh.rotation.x += s.ap; mesh.rotation.z += s.ar; mesh.position.y += s.ay;
    s.wx = mesh.rotation.x; s.wz = mesh.rotation.z; s.wy = mesh.position.y;
    mesh.updateMatrix(); _b.copy(mesh.matrix);
    // B: the body's movement inside the car. Each wheel goes back to where it would be without it.
    _B.copy(_a).invert().multiply(_b).invert();
    for (const w of rig(mesh)){
      _v.copy(w.rest).applyMatrix4(_B).applyMatrix4(w.Ci);
      w.n.position.copy(_v);
    }
  }
  return { apply };
})();
