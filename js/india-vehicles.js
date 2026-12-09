'use strict';
// Metro Drive · Autos, bikes, buses, trucks, people, rust, bus stops and boarding.
// ---------------- India vehicles & cows ----------------
const VT = {}, wheelGeoC = {}, vmatC = {}, SPH = new THREE.SphereGeometry(1, 14, 10);
const hexs = n => '#' + n.toString(16).padStart(6, '0');
const vtex = (key, w, h, draw) => VT[key] || (VT[key] = std(0xffffff, .55, .15, { map:canvasTex(w, h, draw, true) }));
function wheelGeo(r, w){ const k = r + '|' + w; if (!wheelGeoC[k]){ const g = new THREE.CylinderGeometry(r, r, w, 16); g.rotateZ(Math.PI / 2); wheelGeoC[k] = g; } return wheelGeoC[k]; }
const vm = (hex, r, m) => { const k = hex + '|' + r + '|' + (m || 0); return vmatC[k] || (vmatC[k] = std(hex, r, m || 0)); };
let canopyGeo = null;
function autoCanopy(){
  if (canopyGeo) return canopyGeo;
  const o = new THREE.Shape();
  o.moveTo(-.68, .42); o.lineTo(-.68, .5); o.quadraticCurveTo(-.68, .82, -.36, .82); o.lineTo(.36, .82); o.quadraticCurveTo(.68, .82, .68, .5); o.lineTo(.68, .42);
  o.lineTo(.62, .42); o.lineTo(.62, .5); o.quadraticCurveTo(.62, .76, .34, .76); o.lineTo(-.34, .76); o.quadraticCurveTo(-.62, .76, -.62, .5); o.lineTo(-.62, .42); o.lineTo(-.68, .42);
  const g = new THREE.ExtrudeGeometry(o, { depth:2.1, bevelEnabled:false, curveSegments:8 }); g.translate(0, 0, -1.05);
  return canopyGeo = creaseNormals(g, 40);
}
const AUTO_COLORS = [[0x1f7a3a, 0xf2c20f], [0x1d1d1d, 0xf2c20f], [0x2f8f2f, 0xe8d020]];
const SHIRTS = [0x2b5fa8, 0xc23a2a, 0xf2f2f2, 0x2f7a3a, 0xe0a020, 0x6a2a8a, 0x1f1f1f, 0xf08080];
function makeVehicle(kind, opts){
  opts = opts || {};
  const g = new THREE.Group(), wheels = [], R = Math.random;
  const bx = (mat, sx, sy, sz, x, y, z, shadow) => { const m = new THREE.Mesh(VBOX, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = HIGH && !!shadow; g.add(m); return m; };
  const wh = (r, w, x, y, z) => { const m = new THREE.Mesh(wheelGeo(r, w), [M.tire, M.rim, M.rim]); m.position.set(x, y, z); g.add(m); wheels.push(m); };
  const ball = (mat, r, x, y, z) => { const m = new THREE.Mesh(SPH, mat); m.scale.setScalar(r); m.position.set(x, y, z); m.castShadow = HIGH; g.add(m); return m; };
  let ud;
  if (kind === 'auto'){
    const [bc0, tc] = AUTO_COLORS[R() * AUTO_COLORS.length | 0], bc = opts.color ?? bc0, bm = opts.art ? Desi.desiArtMat(opts.art) : vm(bc, .45, .2), tm = vm(opts.top ?? tc, .6), seat = vm(0x2a1d16, .8);
    bx(bm, 1.3, .5, 1.75, 0, .55, -.35, true); bx(bm, .8, .9, .45, 0, .78, .9, true);
    bx(seat, 1.1, .3, .55, 0, .95, -.6); bx(seat, 1.1, .5, .12, 0, 1.25, -.88); bx(bm, 1.32, .55, .08, 0, 1.12, -1.18);
    const can = new THREE.Mesh(autoCanopy(), tm); can.position.set(0, 1.05, -.12); can.castShadow = HIGH; g.add(can);
    bx(tm, 1.32, .45, .06, 0, 1.64, -1.15); bx(tm, 1.3, .08, .3, 0, 1.84, .9);
    bx(M.glass, .9, .55, .04, 0, 1.5, .98).rotation.x = -.25;
    bx(M.headlamp, .2, .14, .06, 0, 1.22, 1.14); bx(M.taillamp, .14, .1, .04, .45, .72, -1.24); bx(M.taillamp, .14, .1, .04, -.45, .72, -1.24);
    bx(vm(0x111111, .5), .7, .04, .04, 0, 1.3, .8);
    ball(vm(SHIRTS[R() * SHIRTS.length | 0], .85), .22, 0, 1.35, .45); ball(vm(0x3a2a20, .7), .13, 0, 1.68, .45);
    wh(.27, .14, 0, .27, 1.0); wh(.27, .14, .63, .27, -.75); wh(.27, .14, -.63, .27, -.75);
    ud = { half:1.35, cr:.72, offs:[-.6, .6], lf:{ x:.05, y:1.22, z:1.16 }, lr:{ x:.45, y:.72, z:-1.26 }, wr:.27 };
  } else if (kind === 'bike'){
    const bm = opts.art ? Desi.desiArtMat(opts.art) : vm(opts.color ?? [0x1a1a1a, 0xb8202a, 0x1f4fa0, 0xd8d8d8, 0x2a2a2a][R() * 5 | 0], .35, .4), sm = vm(opts.cop ? 0xb99b62 : SHIRTS[R() * SHIRTS.length | 0], .85), pants = vm(opts.cop ? 0x8d7548 : 0x2b2b3a, .9), skin = vm(0x8d5a3b, .7);
    wh(.3, .1, 0, .3, .62); wh(.3, .1, 0, .3, -.62);
    bx(bm, .32, .32, 1.05, 0, .58, 0, true); bx(vm(0x1a1a1a, .6), .3, .12, .6, 0, .82, -.2);
    bx(vm(0x333333, .4, .6), .07, .62, .07, 0, .78, .56).rotation.x = .3; bx(vm(0x1a1a1a, .5), .66, .05, .05, 0, 1.08, .48);
    bx(M.headlamp, .14, .12, .06, 0, .98, .66); bx(M.taillamp, .12, .07, .04, 0, .78, -.52);
    bx(pants, .34, .2, .55, 0, .98, .02); bx(pants, .3, .5, .14, 0, .7, .3); bx(sm, .4, .55, .26, 0, 1.33, -.12, true);
    bx(sm, .1, .45, .1, .2, 1.3, .2).rotation.x = -1; bx(sm, .1, .45, .1, -.2, 1.3, .2).rotation.x = -1;
    ball(skin, .15, 0, 1.74, -.08); if (opts.cop) ball(vm(0xf4f4f4, .3, .2), .18, 0, 1.78, -.08); else if (R() < .7) ball(vm([0x1a1a1a, 0xd8d8d8, 0xc0302a, 0x1f4fa0][R() * 4 | 0], .3, .2), .18, 0, 1.78, -.08);
    if (!opts.cop && R() < .25){ const sm2 = vm(SHIRTS[R() * SHIRTS.length | 0], .85); bx(sm2, .38, .5, .24, 0, 1.3, -.5, true); ball(skin, .14, 0, 1.68, -.5); }
    ud = { half:.95, cr:.45, offs:[-.45, .45], lf:{ x:0, y:.98, z:.7 }, lr:{ x:0, y:.78, z:-.56 }, wr:.3 };
  } else if (kind === 'bus'){
    const roadways = opts.roadways || (INDIA && R() < .55), DEV = '"Nirmala UI","Noto Sans Devanagari","Mangal",sans-serif';
    let side, front, back, roofM;
    if (roadways){
      side = vtex('rw-side', 1024, 256, (c, w, h) => {
        c.fillStyle = '#e8e0cc'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1d4f9c'; c.fillRect(0, 150, w, 106); c.fillStyle = '#f4f1e8'; c.fillRect(0, 146, w, 5); c.fillStyle = '#b8282a'; c.fillRect(0, 156, w, 4);
        for (let x = 130; x < w - 20; x += 82){
          c.fillStyle = '#1e2a33'; c.fillRect(x, 38, 70, 84); const open = (x / 82 | 0) % 3 === 0;
          c.fillStyle = open ? '#3b4a55' : 'rgba(255,255,255,.08)'; c.fillRect(x, 38, 70, open ? 40 : 18);
          c.fillStyle = '#c9ccd0'; for (let y = 52; y < 122; y += 14) c.fillRect(x, y, 70, 2);
          c.fillStyle = 'rgba(110,60,25,.3)'; c.fillRect(x + 10, 122, 6, 26 + (x % 5) * 4);
        }
        c.fillStyle = '#2b2f33'; c.fillRect(28, 34, 80, 196); c.fillStyle = '#4a5157'; c.fillRect(36, 42, 64, 70); c.fillStyle = '#c9ccd0'; c.fillRect(34, 120, 68, 3); c.fillRect(34, 170, 68, 3);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 52px ${DEV}`; c.fillText('रंग नगर रोडवेज', 560, 210); c.font = '700 20px sans-serif'; c.fillText('RANG NAGAR ROADWAYS', 560, 240);
        const gm = c.createLinearGradient(0, 200, 0, 256); gm.addColorStop(0, 'rgba(110,85,55,0)'); gm.addColorStop(1, 'rgba(110,85,55,.65)'); c.fillStyle = gm; c.fillRect(0, 200, w, 56);
        c.fillStyle = '#111'; [184, 850].forEach(x => { c.beginPath(); c.arc(x, h, 56, Math.PI, 0); c.fill(); });
      });
      front = vtex('rw-front', 512, 512, (c, w, h) => {
        c.fillStyle = '#e8e0cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.fillRect(30, 16, w - 60, 66);
        c.fillStyle = '#ff9a2a'; c.textAlign = 'center'; c.font = `700 40px ${DEV}`; c.fillText('रंग नगर ⇄ बस अड्डा', w / 2, 64);
        c.fillStyle = '#1e2a33'; c.fillRect(24, 96, w / 2 - 30, 190); c.fillRect(w / 2 + 6, 96, w / 2 - 30, 190); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(24, 96, w - 48, 40);
        c.fillStyle = '#1d4f9c'; c.fillRect(0, 300, w, 212); c.fillStyle = '#f4f1e8'; c.fillRect(0, 296, w, 6); c.fillStyle = '#b8282a'; c.fillRect(0, 306, w, 5);
        c.fillStyle = '#222'; c.fillRect(150, 350, w - 300, 80); c.fillStyle = '#9aa0a6'; for (let y = 358; y < 428; y += 12) c.fillRect(156, y, w - 312, 4);
        c.fillStyle = '#f6f1d0'; [[70, 390], [w - 70, 390]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); });
        c.fillStyle = '#ddd'; c.fillRect(w / 2 - 80, 446, 160, 34); c.fillStyle = '#111'; c.font = 'bold 22px monospace'; c.fillText('RN 55 B 1985', w / 2, 471); c.fillStyle = '#1a1a1a'; c.fillRect(0, 488, w, 24);
      });
      back = vtex('rw-back', 512, 512, (c, w, h) => {
        c.fillStyle = '#e8e0cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e2a33'; c.fillRect(60, 60, w - 160, 150);
        c.fillStyle = '#1d4f9c'; c.fillRect(0, 300, w, 212); c.fillStyle = '#b8282a'; c.fillRect(0, 306, w, 5);
        c.fillStyle = '#b8bcc0'; c.fillRect(w - 80, 20, 8, 280); c.fillRect(w - 40, 20, 8, 280); for (let y = 40; y < 300; y += 30) c.fillRect(w - 80, y, 48, 6);
        c.fillStyle = '#c22'; c.fillRect(30, 380, 50, 40); c.fillRect(w - 80, 380, 50, 40);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 30px ${DEV}`; c.fillText('सुरक्षित यात्रा', w / 2, 368);
        c.fillStyle = '#ddd'; c.fillRect(w / 2 - 80, 430, 160, 34); c.fillStyle = '#111'; c.font = 'bold 22px monospace'; c.fillText('RN 55 B 1985', w / 2, 455);
      });
      roofM = vm(0xd9d2bf, .8);
    } else {
      const sc = [[0xb8302a, 0xe9e4da], [0x1f5fa8, 0xf0ece2], [0x2a7a4a, 0xf2d64b], [0xd8d2c4, 0x2f5fa0]][R() * 4 | 0], key = sc.join('-');
      side = vtex('bs' + key, 512, 128, (c, w, h) => {
        c.fillStyle = hexs(sc[1]); c.fillRect(0, 0, w, h); c.fillStyle = hexs(sc[0]); c.fillRect(0, 70, w, 58);
        c.fillStyle = '#1b232b'; c.fillRect(6, 16, w - 12, 46); c.fillStyle = hexs(sc[1]); for (let x = 6; x < w; x += 50) c.fillRect(x, 16, 5, 46);
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(6, 16, w - 12, 8); c.fillStyle = '#2a2a2a'; c.fillRect(w - 76, 22, 34, 100);
        c.fillStyle = '#111'; [92, 425].forEach(x => { c.beginPath(); c.arc(x, h, 30, Math.PI, 0); c.fill(); });
      });
      front = vtex('bf' + key, 256, 256, (c, w, h) => {
        c.fillStyle = hexs(sc[0]); c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.fillRect(14, 8, w - 28, 30);
        c.fillStyle = '#ff9a2a'; c.font = 'bold 22px monospace'; c.textAlign = 'center'; c.fillText('CITY  42', w / 2, 31);
        c.fillStyle = '#1b232b'; c.fillRect(10, 46, w - 20, 104); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(10, 46, w - 20, 20);
        c.fillStyle = '#ddd'; c.fillRect(20, 200, 40, 24); c.fillRect(w - 60, 200, 40, 24); c.fillStyle = '#222'; c.fillRect(80, 196, w - 160, 36);
      });
      back = vtex('bb' + key, 256, 256, (c, w, h) => {
        c.fillStyle = hexs(sc[0]); c.fillRect(0, 0, w, h); c.fillStyle = '#1b232b'; c.fillRect(30, 30, w - 60, 80);
        c.fillStyle = '#c22'; c.fillRect(16, 190, 30, 30); c.fillRect(w - 46, 190, 30, 30); c.fillStyle = '#eee'; c.fillRect(w / 2 - 50, 198, 100, 24);
        c.fillStyle = '#111'; c.font = 'bold 15px monospace'; c.textAlign = 'center'; c.fillText('RN 01 B 4242', w / 2, 215);
      });
      roofM = vm(sc[1], .7);
    }
    const body = new THREE.Mesh(VBOX, [side, side, roofM, M.tire, front, back]); body.scale.set(2.5, 2.9, 10); body.position.set(0, .45 + 1.45, 0); body.castShadow = HIGH; g.add(body);
    if (roadways){
      const rack = vm(0x8d949a, .45, .6);
      for (const z of [-4.3, -1.5, 1.4, 4.2]) bx(rack, 2.3, .06, .06, 0, 3.62, z);
      for (const x of [-1.12, 1.12]) bx(rack, .06, .06, 8.6, x, 3.62, 0);
      for (const [x, z] of [[-1.12, -4.3], [1.12, -4.3], [-1.12, 4.2], [1.12, 4.2], [-1.12, 0], [1.12, 0]]) bx(rack, .06, .28, .06, x, 3.48, z);
      bx(vm(0x2f6fd0, .9), 1.4, .5, 1.8, .2, 3.62, 1.6, true); bx(vm(0x8a5a33, .9), 1.0, .4, 1.2, -.4, 3.57, -2, true); bx(vm(0xc8282a, .9), .9, .35, 1, .3, 3.55, -3.3, true);
      bx(vm(0x111111, .9), .5, .45, .04, 1.0, .45, 2.5); bx(vm(0x111111, .9), .5, .45, .04, -1.0, .45, 2.5);
    }
    wh(.5, 2.3, 0, .5, 3.2); wh(.5, 2.3, 0, .5, -3.3);
    ud = { half:5, cr:1.25, offs:[-3.75, -1.25, 1.25, 3.75], lf:{ x:.9, y:.85, z:5.04 }, lr:{ x:1.0, y:.85, z:-5.04 }, wr:.5 };
  } else {
    const tc = [0xe8641a, 0xf2b818, 0x2a62b8, 0xc0302a, 0x2f8a4a][R() * 5 | 0];
    const deco = vtex('ts' + tc, 512, 256, (c, w, h) => {
      c.fillStyle = hexs(tc); c.fillRect(0, 0, w, h); const cs = ['#d62828','#1d4ed8','#16a34a','#facc15','#ffffff','#7c3aed'];
      for (let x = 0; x < w; x += 24){ c.fillStyle = cs[(x / 24) % cs.length]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 12, 18); c.lineTo(x + 24, 0); c.fill(); c.beginPath(); c.moveTo(x, h); c.lineTo(x + 12, h - 18); c.lineTo(x + 24, h); c.fill(); }
      for (let k = 0; k < 6; k++){ const x = 60 + k * 80; c.fillStyle = cs[k % cs.length]; c.beginPath(); c.arc(x, 140, 26, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 140, 10, 0, 7); c.fill(); }
      c.fillStyle = '#111'; c.textAlign = 'center'; c.font = 'bold 32px sans-serif'; c.fillText('SHREE RAM ROADWAYS', w / 2, 76); c.font = 'bold 18px sans-serif'; c.fillText('ALL INDIA PERMIT', w / 2, 214);
    });
    const backT = vtex('tb' + tc, 256, 256, (c, w, h) => {
      c.fillStyle = hexs(tc); c.fillRect(0, 0, w, h); c.strokeStyle = '#d62828'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
      c.textAlign = 'center'; c.font = 'bold 44px sans-serif'; c.fillStyle = '#1d4ed8'; c.fillText('HORN', w / 2, 80); c.fillStyle = '#d62828'; c.fillText('OK', w / 2, 130);
      c.fillStyle = '#16a34a'; c.fillText('PLEASE', w / 2, 180); c.fillStyle = '#111'; c.font = 'bold 16px sans-serif'; c.fillText('USE DIPPER AT NIGHT', w / 2, 222);
    });
    bx(vm(tc, .45, .25), 2.35, 2.0, 1.9, 0, .55 + 1.0, 2.75, true); bx(M.glass, 2.0, .8, .05, 0, 2.05, 3.71); bx(vm(0x222222, .6), 2.4, .3, .2, 0, .6, 3.75);
    const cargo = new THREE.Mesh(VBOX, [deco, deco, vm(0x3a5a3a, .9), M.tire, vm(tc, .6), backT]); cargo.scale.set(2.5, 2.6, 5.2); cargo.position.set(0, .6 + 1.3, -.65); cargo.castShadow = HIGH; g.add(cargo);
    bx(vm(0x1a1a1a, .7), 2.3, .35, 7.4, 0, .55, -.1);
    wh(.5, 2.25, 0, .5, 2.6); wh(.5, 2.25, 0, .5, -1.4); wh(.5, 2.25, 0, .5, -2.6);
    bx(M.headlamp, .35, .2, .05, .85, 1.0, 3.71); bx(M.headlamp, .35, .2, .05, -.85, 1.0, 3.71); bx(M.taillamp, .25, .15, .05, 1.0, .9, -3.27); bx(M.taillamp, .25, .15, .05, -1.0, .9, -3.27);
    ud = { half:3.85, cr:1.25, offs:[-2.7, -.9, .9, 2.7], lf:{ x:.85, y:1.0, z:3.74 }, lr:{ x:1.0, y:.9, z:-3.3 }, wr:.5 };
  }
  g.userData = Object.assign({ wheels, fronts:[], axis:'x' }, ud);
  return g;
}

let _rust = null;
function rustMat(){
  if (_rust) return _rust;
  const t = canvasTex(512, 512, (g, w, h) => {
    const r = rng(91); g.fillStyle = '#5d7c80'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#56747a','#6a888c','#4f6a6e'], 1, 3, r);
    for (let k = 0; k < 26; k++){ const x = r() * w, y = r() * h, rad = 20 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(120,52,18,.95)'); gr.addColorStop(.6, 'rgba(150,72,26,.7)'); gr.addColorStop(1, 'rgba(150,72,26,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad, rad * (.5 + r() * .6), r() * 3, 0, 7); g.fill(); }
    speckle(g, w, h, 5000, ['#7a3410','#a0521c','#5a2a0e'], 1, 2.5, r);
    g.fillStyle = 'rgba(150,150,145,.6)'; for (let k = 0; k < 4; k++) g.fillRect(r() * w, r() * h, 40 + r() * 80, 30 + r() * 50);
    g.strokeStyle = 'rgba(220,220,210,.35)'; g.lineWidth = 1; for (let k = 0; k < 60; k++){ g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 10); g.stroke(); }
    const gd = g.createLinearGradient(0, h * .6, 0, h); gd.addColorStop(0, 'rgba(80,60,40,0)'); gd.addColorStop(1, 'rgba(80,60,40,.6)'); g.fillStyle = gd; g.fillRect(0, 0, w, h);
  }, true, [.3, .3]);
  return _rust = std(0xffffff, .82, .25, { map:t });
}
const CLOTHES = [0xc0392b,0xe67e22,0xf1c40f,0x27ae60,0x2980b9,0x8e44ad,0xe84393,0xf5f5f5,0x2d3436,0x16a085];
function makePerson(r){
  const g = new THREE.Group(), cloth = vm(CLOTHES[r() * CLOTHES.length | 0], .85), skin = vm([0x8d5a3b, 0x6e4430, 0xa0694a][r() * 3 | 0], .7);
  const bx = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(VBOX, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = HIGH; g.add(m); return m; };
  const ball = (mat, rr, x, y, z) => { const m = new THREE.Mesh(SPH, mat); m.scale.setScalar(rr); m.position.set(x, y, z); g.add(m); return m; };
  if (r() < .45){ bx(cloth, .46, 1.25, .32, 0, .63, 0); bx(cloth, .5, .08, .34, 0, 1.2, 0); }
  else { bx(vm(0x2d3436, .9), .34, .8, .22, 0, .4, 0); bx(cloth, .42, .62, .26, 0, 1.1, 0); }
  if (r() < .3) bx(vm(0x7a5230, .8), .3, .25, .2, .3, .9, 0);
  ball(skin, .13, 0, 1.56, 0); ball(vm(0x1a1a1a, .6), .135, 0, 1.6, -.03);
  return g;
}
let stopProps = [];
function buildStops(r){
  for (const o of stopProps){ scene.remove(o); if (o.parent) o.parent.remove(o); } stopProps = [];
  const DEV = '"Nirmala UI","Noto Sans Devanagari","Mangal",sans-serif';
  const sign = vtex('stopsign', 256, 128, (c, w, h) => { c.fillStyle = '#1d4f9c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 40px ${DEV}`; c.fillText('बस स्टॉप', w / 2, 56); c.font = '700 30px sans-serif'; c.fillText('BUS STOP', w / 2, 104); });
  const stand = vtex('standsign', 256, 128, (c, w, h) => { c.fillStyle = '#b8282a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 40px ${DEV}`; c.fillText('बस अड्डा', w / 2, 56); c.font = '700 28px sans-serif'; c.fillText('BUS STAND', w / 2, 104); });
  for (const g of goals) if (g.kind === 'stop'){
    const grp = new THREE.Group(), lg = g.lg, cs = -SIDE;
    grp.position.set(g.mx + lg.rx * SIDE * 4.3, .3, g.mz + lg.rz * SIDE * 4.3); grp.rotation.y = g.h; scene.add(grp); stopProps.push(grp);
    const bx = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(VBOX, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = HIGH; grp.add(m); return m; };
    const steel = vm(0x8d949a, .45, .6);
    bx(vm(g.final ? 0xb8282a : 0x1d4f9c, .6), 1.5, .1, 4.6, cs * .05, 2.6, 0); bx(vm(0x9fb3c0, .2, .1), .05, 1.6, 4.4, cs * .7, 1.5, 0);
    for (const zz of [-2.1, 2.1]) for (const xx of [-.6, .7]) bx(steel, .08, 2.6, .08, cs * xx, 1.3, zz);
    bx(vm(0x6b4a2f, .8), .45, .08, 3.4, cs * .4, .5, 0); bx(steel, .4, .45, .06, cs * .4, .27, 1.6); bx(steel, .4, .45, .06, cs * .4, .27, -1.6);
    bx(steel, .06, 2.8, .06, cs * -.5, 1.4, 3.2); bx(g.final ? stand : sign, .06, .55, 1.0, cs * -.5, 2.6, 3.2);
    g.people = [];
    for (let k = 0; k < g.pax; k++){
      const pm = makePerson(r); pm.position.set(cs * (-.1 + r() * .45), 0, -1.8 + k * (3.6 / Math.max(1, g.pax - 1)) + (r() - .5) * .2);
      pm.rotation.y = -cs * Math.PI / 2; grp.add(pm); g.people.push({ mesh:pm, done:false });
    }
  }
}
const curbDir = h => [-Math.cos(h) * SIDE, Math.sin(h) * SIDE];
function busStop(g, dt){
  const fx = Math.sin(g.h), fz = Math.cos(g.h), dx = player.x - g.x, dz = player.z - g.z;
  const lon = Math.abs(dx * fx + dz * fz), lat = Math.abs(dx * fz - dz * fx), sp = Math.abs(player.v), inZone = lat < g.tolLat && lon < g.tolLon;
  bayMat.color.setHex(inZone ? 0x3fcf7f : 0x5aa0ff);
  if (!g.boarding){
    if (inZone && sp < .4) g.hold += dt; else g.hold = 0;
    $('parkMeter').classList.toggle('hidden', !inZone);
    $('pmText').textContent = sp < .4 ? 'DOORS OPENING' : 'STOP AT THE BUS STOP';
    $('parkFill').style.width = clamp(g.hold / .8, 0, 1) * 100 + '%';
    if (g.hold >= .8){ g.boarding = true; g.bt = 0; Sound.burst(.5, 900, .22, 1.2); if (g.final) toast('Everyone off at the bus stand', 'good', 1400); }
    return;
  }
  if (sp > 1.2){ if (!g.warned){ toast('Wait! Passengers are boarding', 'bad', 1000); g.warned = true; } return; }
  g.warned = false; g.bt += dt;
  const total = g.final ? 2.2 : g.people.length * .45 + 1.2;
  $('parkMeter').classList.remove('hidden');
  $('pmText').textContent = g.final ? 'PASSENGERS GETTING OFF' : 'BOARDING · ' + busPax + ' ON BOARD';
  $('parkFill').style.width = clamp(g.bt / total, 0, 1) * 100 + '%';
  if (!g.final){
    const cd = curbDir(player.h), door = [player.x + Math.sin(player.h) * (player.half - 1.6) + cd[0] * 1.3, player.z + Math.cos(player.h) * (player.half - 1.6) + cd[1] * 1.3];
    g.people.forEach((pp, k) => {
      if (pp.done || g.bt < k * .45) return;
      if (!pp.walking){ pp.walking = true; scene.attach(pp.mesh); stopProps.push(pp.mesh); }
      const m = pp.mesh.position, ddx = door[0] - m.x, ddz = door[1] - m.z, dd = Math.hypot(ddx, ddz);
      if (dd < .5){ pp.done = true; scene.remove(pp.mesh); busPax++; busTotal++; Sound.tone(1300, .05, 'sine', .05); return; }
      const st = Math.min(dd, 2.4 * dt); m.x += ddx / dd * st; m.z += ddz / dd * st; m.y = Math.abs(Math.sin(worldT * 10 + k)) * .05;
      pp.mesh.rotation.y = Math.atan2(ddx, ddz);
    });
  }
  if (g.bt >= total && (g.final || g.people.every(pp => pp.done))){ if (g.final) busPax = 0; $('parkMeter').classList.add('hidden'); Sound.burst(.4, 900, .18, 1.2); completeGoal(); }
}

