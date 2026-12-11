'use strict';
// Metro Drive · Keyboard, steering wheel, pedals and gear buttons.
// =====================================================================
// input
// =====================================================================
const keys = {};
const touch = { gas:false, brake:false, hb:false, wheelHeld:false, wheelAngle:0, wid:null, lastA:0 };
const input = { gas:0, brake:0, steer:0 };
const WMAX = 140;
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('touchstart', () => document.body.classList.add('touch'), { passive:true });
addEventListener('pointerdown', () => Sound.init());
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  Sound.init();
  if (state === 'play' || state === 'countdown'){
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyE') shiftBy(1);
    if (e.code === 'KeyQ') shiftBy(-1);
    if (e.code === 'KeyH'){ Sound.horn(); MP.horn(); Desi.onHorn(); }
    if (e.code === 'KeyR') startLevel(curLevel);
    if (e.code === 'KeyP' || e.code === 'Escape') pause();
  } else if (state === 'paused' && (e.code === 'KeyP' || e.code === 'Escape')) resume();
  else if (state === 'shop'){ if (e.code === 'ArrowLeft') shopStep(-1); if (e.code === 'ArrowRight') shopStep(1); if (e.code === 'Escape') closeShop(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const wheelEl = $('wheel'), wheelSvg = $('wheelSvg');
function wheelAngleOf(e){ const r = wheelEl.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
wheelEl.addEventListener('pointerdown', e => { e.preventDefault(); wheelEl.setPointerCapture(e.pointerId); touch.wheelHeld = true; touch.wid = e.pointerId; touch.lastA = wheelAngleOf(e); });
wheelEl.addEventListener('pointermove', e => {
  if (!touch.wheelHeld || e.pointerId !== touch.wid) return;
  const a = wheelAngleOf(e); let d = a - touch.lastA; if (d > 180) d -= 360; if (d < -180) d += 360;
  touch.wheelAngle = clamp(touch.wheelAngle + d, -WMAX, WMAX); touch.lastA = a;
});
const wheelUp = e => { if (e.pointerId === touch.wid){ touch.wheelHeld = false; touch.wid = null; } };
wheelEl.addEventListener('pointerup', wheelUp); wheelEl.addEventListener('pointercancel', wheelUp);
function pedal(el, key){
  const on = e => { e.preventDefault(); el.setPointerCapture(e.pointerId); touch[key] = true; el.classList.add('on'); };
  const off = () => { touch[key] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
}
pedal($('gasP'), 'gas'); pedal($('brakeP'), 'brake'); pedal($('hbP'), 'hb');
$('hornB').addEventListener('pointerdown', e => { e.preventDefault(); Sound.horn(); MP.horn(); Desi.onHorn(); });
$('gearbox').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b){ e.preventDefault(); shiftTo(b.dataset.g); } });
function readInput(dt){
  input.gas = (keys.ArrowUp || keys.KeyW || touch.gas) ? 1 : 0;
  input.brake = (keys.ArrowDown || keys.KeyS || touch.brake) ? 1 : 0;
  input.hb = (keys.Space || touch.hb) ? 1 : 0;   // handbrake: locks the rear, for drifts
  const ks = ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
  if (touch.wheelHeld) input.steer = touch.wheelAngle / WMAX;
  else { input.steer = approach(input.steer, ks, (ks ? 3 : 4.5) * dt); touch.wheelAngle = input.steer * WMAX; }
  wheelSvg.style.transform = `rotate(${touch.wheelAngle}deg)`;
}

