'use strict';
// Metro Drive · Garage (car shop), menus and buttons.
// =====================================================================
// garage
// =====================================================================
let shopIdx = 0;
const SHOW = { x:(lots[0].block.x0 + lots[0].block.x1) / 2, z:(lots[0].block.z0 + lots[0].block.z1) / 2 };
const STAT_DEFS = [
  ['TOP SPEED', c => realTop(c) / 88, c => Math.round(realTop(c) * 3.6) + ' km/h'],
  ['ACCELERATION', c => 3 / zeroTo100(c), c => zeroTo100(c) < 59 ? zeroTo100(c).toFixed(1) + ' s' : 'Slow'],
  ['BRAKES', c => c.brake / 19, c => c.brake >= 18 ? 'Strong' : c.brake >= 16 ? 'Good' : 'Basic'],
  ['HANDLING', c => c.grip * c.steer / 1.25, c => Math.round(c.grip * c.steer * 100) + '%'],
  ['TOUGHNESS', c => (1 / c.armor) / 2, c => c.armor <= .6 ? 'Tank' : c.armor <= .9 ? 'Solid' : 'Fragile'],
  ['ECONOMY', c => (1 / c.fuel) / 2.2, c => c.ev ? 'Electric' : c.fuel <= 1 ? 'Good' : 'Thirsty'],
];
function openShop(){
  state = 'shop'; clearParked(); setEnvironment('dusk', 'clear');
  for (const id of ['menu','result','pauseOv','hud','count']) $(id).classList.add('hidden');
  $('shop').classList.remove('hidden');
  shopIdx = Math.max(0, CARS.findIndex(c => c.id === save.car));
  player.x = SHOW.x; player.z = SHOW.z; player.h = .4; player.v = 0; cam.orbit = 0;
  renderShop(true);
}
function closeShop(){ buildPlayerCar(save.car, save.paint); player.mesh.userData.carId = save.car + '/' + save.paint + '/'; drive = car(); openMenu(); }
function shopStep(d){ shopIdx = (shopIdx + d + CARS.length) % CARS.length; renderShop(true); }
function renderShop(rebuild){
  const c = CARS[shopIdx], owned = save.cars.includes(c.id), using = save.car === c.id;
  $('sName').textContent = c.name; $('sDesc').textContent = c.desc;
  $('sOwned').textContent = using ? 'IN YOUR GARAGE · DRIVING' : owned ? 'IN YOUR GARAGE' : INDIA ? '₹' + c.price : c.price + ' COINS';
  $('sOwned').className = 'owned' + (owned ? '' : ' price');
  $('sStats').innerHTML = STAT_DEFS.map(([n, f, t]) => `<div class="stat-row">${n}<span><i style="width:${Math.round(clamp(f(c), .05, 1) * 100)}%"></i></span><b>${t(c)}</b></div>`).join('');
  const act = $('sAction');
  if (using){ act.textContent = 'Driving this'; act.disabled = true; }
  else if (owned){ act.textContent = 'Drive this'; act.disabled = false; }
  else if (save.coins >= c.price){ act.textContent = 'Buy · ' + c.price; act.disabled = false; }
  else { act.textContent = 'Need ' + (c.price - save.coins) + ' more'; act.disabled = true; }
  $('sCoins').textContent = save.coins;
  $('sPaints').innerHTML = PAINTS.map((p, k) => {
    const ownedP = save.paints.includes(k);
    return `<button class="sw ${k === save.paint ? 'on' : ''}" data-k="${k}" aria-label="${p.name}${ownedP ? '' : ', ' + p.price + ' coins'}"><i style="background:${Desi.paintCss(p)}"></i><small>${ownedP ? '' : p.price}</small></button>`;
  }).join('');
  $('sPaintName').textContent = c.rusty ? 'Old Rusty keeps its rust. Paint applies to your other vehicles.' : PAINTS[save.paint].name;
  if (rebuild){ buildPlayerCar(c.id, save.paint); player.mesh.userData.carId = c.id + '/' + save.paint + '/'; player.mesh.visible = true; }
}
$('sPrev').onclick = () => shopStep(-1); $('sNext').onclick = () => shopStep(1); $('sBack').onclick = closeShop;
$('sAction').onclick = () => {
  const c = CARS[shopIdx];
  if (!save.cars.includes(c.id)){ if (save.coins < c.price) return; save.coins -= c.price; save.cars.push(c.id); toast('Bought the ' + c.name, 'good'); Sound.chime(); }
  save.car = c.id; persist(); renderShop(false);
};
$('sPaints').addEventListener('click', e => {
  const b = e.target.closest('.sw'); if (!b) return; const k = +b.dataset.k, p = PAINTS[k];
  if (!save.paints.includes(k)){
    if (save.coins < p.price){ toast('Need ' + (p.price - save.coins) + ' more coins', 'bad', 1300); return; }
    save.coins -= p.price; save.paints.push(k); toast(p.name + ' unlocked', 'good'); Sound.chime();
  }
  save.paint = k; persist(); renderShop(true);
});
$('bGarage').onclick = () => { Sound.init(); openShop(); };
$('bGfx').onclick = () => { save.gfx = HIGH ? 'low' : 'high'; persist(); location.reload(); };
function switchCity(c){ if (c === CITY) return; save.city = c; persist(); location.reload(); }
$('cMetro').onclick = () => switchCity('metro'); $('cIndia').onclick = () => switchCity('india');

$('levels').addEventListener('click', e => { const b = e.target.closest('.lvl'); if (b && !b.disabled){ Sound.init(); startLevel(+b.dataset.k); } });
const backToMenu = () => { openMenu(); if (MP.active) MP.showLobby(); };
$('rMenu').onclick = backToMenu; $('pMenu').onclick = backToMenu;
$('bFriends').onclick = () => { Sound.init(); MP.open(); };
$('rRetry').onclick = () => startLevel(curLevel); $('pRestart').onclick = () => startLevel(curLevel);
$('rNext').onclick = () => startLevel(curLevel + 1);
$('pResume').onclick = resume;
$('bPause').onclick = pause; $('bCam').onclick = cycleCam;
$('bSound').onclick = () => { Sound.init(); Sound.on = !Sound.on; $('sndWave').style.opacity = Sound.on ? 1 : .15; Sound.setRain(rainAmt); Radio.duck(Radio.ducked); };
$('bRadio').onclick = () => { Radio.setup(); $('radio').classList.toggle('hidden'); renderRadio(); };
$('rList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) Radio.play(+b.dataset.k); });
$('rOff').onclick = () => Radio.stop();
$('rFile').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) Radio.add(f); });
let prevState = 'play';
function pause(){ if (state !== 'play' && state !== 'countdown') return; prevState = state; state = 'paused'; Sound.skid(0); Radio.duck(true); $('pauseOv').classList.remove('hidden'); }
function resume(){ if (state !== 'paused') return; state = prevState; Radio.duck(false); $('pauseOv').classList.add('hidden'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function cycleCam(){ cam.mode = (cam.mode + 1) % 3; }
let toastTimer = 0;
function toast(msg, cls, ms){ const t = $('toast'); t.textContent = msg; t.className = 'show ' + (cls || ''); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', ms || 1400); }
const fmt = t => { t = Math.ceil(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

