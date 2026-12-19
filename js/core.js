'use strict';
// Metro Drive · Constants, helpers, game content (cars, paints, weather, levels) and the save file.
// =====================================================================
// constants & helpers
// =====================================================================
const N = 9, P = 64, W = 14, HALF = W / 2, LANE = 3.5, SIZE = N * P;
const WB = 2.6, OFFS = [-1.35, 0, 1.35], CR = 0.95, MAXREV = 6, MAX_TRAFFIC = 52;
// the city is 9 x 9 blocks; level traffic and cow counts were tuned for 6 x 6, so scale them up
const CROWD = 1.6, crowd = n => Math.round(n * CROWD);
const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
let save0 = null; try { save0 = JSON.parse(localStorage.getItem('metrodrive.v1')); } catch(e) {}
const CITY = save0 && save0.city === 'india' ? 'india' : 'metro', INDIA = CITY === 'india', SIDE = INDIA ? -1 : 1;
const money = n => INDIA ? '₹' + n : n + ' coins';
const BUMPS = [], POTHOLES = [], BUMP_SEG = new Map();
const segKey = (a, b) => a[1] === b[1] ? 'h' + Math.min(a[0], b[0]) + ',' + a[1] : 'v' + a[0] + ',' + Math.min(a[1], b[1]);
// Rang Nagar is not a clean grid, it is laid out like old Delhi: some blocks are merged into big uneven mohallas,
// so the road segments between them do not exist. MERGES are [i, j, wide, deep] in blocks. Every node that is still
// a junction keeps at least two roads; the centre of a 2 x 2 mohalla is no longer a node at all.
const MERGES = INDIA ? [[0,0,1,2],[6,0,2,1],[1,2,2,2],[5,3,2,2],[3,4,1,2],[4,5,1,2],[0,6,2,1],[8,6,1,2],[4,8,2,1]] : [];
const CUT = new Set();
for (const [i, j, w, d] of MERGES){
  for (let x = i + 1; x < i + w; x++) for (let r = j; r < j + d; r++) CUT.add(segKey([x, r], [x, r + 1]));
  for (let z = j + 1; z < j + d; z++) for (let c = i; c < i + w; c++) CUT.add(segKey([c, z], [c + 1, z]));
}
const inGrid = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;
// is there a road between two neighbouring nodes?
const edgeOk = (a, b) => inGrid(a[0], a[1]) && inGrid(b[0], b[1]) && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1 && !CUT.has(segKey(a, b));
const degree = n => DIRS.reduce((k, d) => k + (edgeOk(n, [n[0] + d[0], n[1] + d[1]]) ? 1 : 0), 0);
const liveNode = (i, j) => inGrid(i, j) && degree([i, j]) > 0;
// Rang Nagar has a road hierarchy like Delhi: a few wide main roads (medians, signals, the metro line over one of them)
// and quiet colony roads between them. Main roads run along z = MAIN_Z[k] * P (east-west) and x = MAIN_X[k] * P.
const MAIN_Z = INDIA ? [2, 6] : [], MAIN_X = INDIA ? [4] : [], METRO_X = INDIA ? 4 : -1;
const onMainSeg = (a, b) => edgeOk(a, b) && (a[1] === b[1] ? MAIN_Z.includes(a[1]) : MAIN_X.includes(a[0]));
const LG = INDIA ? 11 : 8, LY = 3, LA = 1.5, LCYC = 2 * (LG + LY + LA);
let worldT = 0;
// signals only where they matter: where main roads cross, and at every other full crossroads along a main road.
// Colony crossings are left to honking and eye contact, like the real thing.
// gol chakkars (roundabouts): a raised island in the middle of the junction, traffic goes round it
// (clockwise seen from above, keeping left, as in Delhi). The first one, on a main road, gets a clock tower.
const ROUNDABOUTS = INDIA ? [[6, 6], [2, 1], [1, 4], [7, 8]] : [];
const RB_ISLAND = 3.1, RB_RC = 5.3;
const isRound = n => ROUNDABOUTS.some(r => r[0] === n[0] && r[1] === n[1]);
// the bazaar: an old-city market street (shops, bunting, crowds, cycle-rickshaws, a gate at each end) along the
// east-west road at z = BAZAAR.j * P, from x = i0 * P to i1 * P. Traffic crawls through it.
const BAZAAR = INDIA ? { j:3, i0:3, i1:6, name:'Chandni Chowk', hi:'चाँदनी चौक' } : null;
const BAZAAR_SEG = new Set();
if (BAZAAR) for (let i = BAZAAR.i0; i < BAZAAR.i1; i++) if (edgeOk([i, BAZAAR.j], [i + 1, BAZAAR.j])) BAZAAR_SEG.add(segKey([i, BAZAAR.j], [i + 1, BAZAAR.j]));
const inBazaar = (x, z) => !!BAZAAR && Math.abs(z - BAZAAR.j * P) < HALF + 3 && x > BAZAAR.i0 * P && x < BAZAAR.i1 * P;
// the flyover: the main road at z = FLY.j * P is lifted over the junctions between nodes i0 and i1. A ramp climbs out of
// the segment after node i0 and comes down in the one before node i1; the cross roads pass underneath. The game is flat,
// so whatever is on the flyover carries a height (fy) and only meets other things at about the same height.
const FLY = INDIA ? (() => { const j = 2, i0 = 2, i1 = 7, H = 6.4, RL = 40, xa = i0 * P + HALF + 3, xb = i1 * P - HALF - 3; return { j, i0, i1, H, RL, xa, xb, z:j * P, half:6.5 }; })() : null;
const FLY_SEGS = new Set();
// piers under the deck, in the middle of the road: not inside a junction, where the cross traffic passes
if (FLY){ FLY.piers = []; for (let x = FLY.xa + FLY.RL + 4; x < FLY.xb - FLY.RL - 3; x += 16){ if (Math.abs(x - Math.round(x / P) * P) < HALF + 2.5) continue; FLY.piers.push(x); } }
if (FLY) for (let i = FLY.i0; i < FLY.i1; i++) FLY_SEGS.add(segKey([i, FLY.j], [i + 1, FLY.j]));
// height of the flyover road surface at x (0 off the ends), and its slope
const flyH = x => !FLY || x <= FLY.xa || x >= FLY.xb ? 0 : Math.min(FLY.H, (x - FLY.xa) / FLY.RL * FLY.H, (FLY.xb - x) / FLY.RL * FLY.H);
const flySlope = x => !FLY || x <= FLY.xa || x >= FLY.xb ? 0 : x < FLY.xa + FLY.RL ? FLY.H / FLY.RL : x > FLY.xb - FLY.RL ? -FLY.H / FLY.RL : 0;
// a junction that the flyover passes over (traffic on it goes straight; cross traffic can't turn up onto it)
// is this point inside the flyover's concrete (ramp wedges with their barriers, deck slab and pier caps)?
function flySolidAt(x, y, z){
  if (!FLY || Math.abs(z - FLY.z) > FLY.half + .4 || x < FLY.xa - .4 || x > FLY.xb + .4) return false;
  if (x < FLY.xa + FLY.RL + .4 || x > FLY.xb - FLY.RL - .4) return y < flyH(x) + 1.2;   // a ramp: solid up to its barrier tops
  return y > FLY.H - 2.1 && y < FLY.H + 1.2;                                               // the deck and pier caps
}
const underFly = n => !!FLY && n[1] === FLY.j && n[0] > FLY.i0 && n[0] < FLY.i1;
const LIGHTS = new Set();
if (INDIA){
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++){
    const n = [i, j], onH = onMainSeg(n, [i + 1, j]) || onMainSeg(n, [i - 1, j]), onV = onMainSeg(n, [i, j + 1]) || onMainSeg(n, [i, j - 1]);
    if (isRound(n) || underFly(n)) continue;
    if ((onH && onV) || ((onH || onV) && degree(n) === 4 && (i + j) % 2 === 0)) LIGHTS.add(i + ',' + j);
  }
}
const hasLight = n => n[0] > 0 && n[1] > 0 && n[0] < N && n[1] < N && (INDIA ? LIGHTS.has(n[0] + ',' + n[1]) : (!CUT.size || degree(n) >= 3));
// ago: the state `ago` seconds in the past (used to give the player a moment's grace when a light has just gone red)
function lightState(n, axis, ago){
  let t = (((worldT - (ago || 0)) + ((n[0] * 5 + n[1] * 9) % LCYC)) % LCYC + LCYC) % LCYC;
  if (axis === 1) t = (t + LCYC / 2) % LCYC;
  return t < LG ? 'g' : t < LG + LY ? 'y' : 'r';
}
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b - a) * t;
const approach = (v,t,s) => v < t ? Math.min(t, v + s) : Math.max(t, v - s);
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const $ = id => document.getElementById(id);
const col = h => new THREE.Color(h).convertSRGBToLinear();
const mixHex = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// =====================================================================
// content: cars, paints, weather, levels
// =====================================================================
const CARS = [
  { id:'rusty', name:'Old Rusty', price:0, body:'sedan', model:'sedan80', rusty:true, acc:4.6, top:43.3, drag:.00046, brake:11, grip:.85, steer:.9, armor:1.2, fuel:1.4, desc:'A tired old sedan with rust on every panel. Slow, rattly, and it brakes late. Earn coins and replace it.' },
  { id:'bike', name:'Thunder 150 Bike', price:250, vehicle:'bike', acc:7.4, top:24, brake:13, grip:.9, steer:1.3, armor:1.6, fuel:.4, desc:'Thumping single-cylinder bike. Zips through gaps and sips fuel, but every bump hurts.' },
  { id:'auto', name:'Tuk Raja Auto', price:400, vehicle:'auto', acc:4.4, top:15, brake:10.5, grip:.86, steer:1.25, armor:1.25, fuel:.55, desc:'The classic three-wheeler. Turns on a coin, rattles like one, and tops out at 54 km/h.' },
  { id:'hatch', name:'Pip Hatch', price:500, body:'hatch', model:'hatch', acc:6.4, top:56, drag:.0005, brake:15, grip:1, steer:1, armor:1, fuel:1, desc:'Small, honest and easy to park.' },
  { id:'sedan', name:'Arden Sedan', price:900, body:'sedan', model:'jsedan', acc:7, top:65, drag:.00043, brake:16.5, grip:1.06, steer:.96, armor:.9, fuel:.95, desc:'Quicker and steadier, with stronger brakes.' },
  { id:'suv', name:'Ridgeway SUV', price:1300, body:'suv', model:'gclass', acc:6.1, top:59.6, drag:.00041, brake:14.5, grip:.96, steer:.9, armor:.5, fuel:1.25, desc:'Heavy and tough. Bumps do half the damage, but it drinks fuel.' },
  { id:'coupe', name:'Vela GT', price:2000, body:'coupe', model:'porsche', acc:9, top:90.3, drag:.00032, brake:19, grip:1.18, steer:1.06, armor:1.1, fuel:1.4, desc:'A classic rear-engined turbo coupe. Fast and sharp in the corners, about 250 km/h flat out. Thirsty, and fragile in a crash.' },
  { id:'ev', name:'Lumen EV', price:2600, body:'ev', model:'concept', acc:9.8, top:83.1, drag:.00042, brake:18, grip:1.12, steer:1, armor:.85, fuel:.45, ev:true, desc:'Instant torque, near-silent, and very easy on energy.' },
  // real 3D models (models.js). drag: air resistance per (m/s)^2; the city cars use DRAG
  { id:'f458', name:'Ferrari 458 Italia', price:6000, body:'coupe', model:'f458', acc:10.5, top:110, drag:.0002, brake:22, grip:1.3, steer:1.08, armor:1.15, fuel:1.8, desc:'Mid-engined V8 supercar. 0 to 100 in 3.3 seconds and over 300 km/h flat out. Very thirsty, and fragile in a crash.' },
];
// the speed a car really settles at: where its push equals rolling resistance plus drag (see updatePlayer)
const DRAG = .0045;
// seconds from 0 to 100 km/h, by the same sums
function zeroTo100(c){ const d = c.drag ?? DRAG; let v = 0, t = 0; while (v < 100 / 3.6 && t < 60){ v += c.acc * (1 - v / c.top) / 60; v = Math.max(0, v - (.55 + d * v * v) / 60); t += 1 / 60; } return t; }
function realTop(c){ const d = c.drag ?? DRAG; let lo = 0, hi = c.top; for (let k = 0; k < 40; k++){ const m = (lo + hi) / 2; if (c.acc * (1 - m / c.top) > .55 + d * m * m) lo = m; else hi = m; } return lo; }
const BUS_STATS = { id:'bus', name:'Roadways Bus', acc:3.4, top:17, brake:10, grip:.9, steer:1.15, armor:.4, fuel:1 };
const PAINTS = [
  { name:'Signal Red', hex:0xb3211a, price:0 }, { name:'Arctic White', hex:0xe6e9ec, price:0, metal:.15 }, { name:'Graphite', hex:0x2a2e33, price:0 },
  { name:'Midnight Blue', hex:0x13285a, price:150 }, { name:'Racing Green', hex:0x0e4a2d, price:150 }, { name:'Sunburst Orange', hex:0xe0601a, price:150 },
  { name:'Taxi Yellow', hex:0xefb40b, price:150 }, { name:'Plum', hex:0x56204d, price:200 }, { name:'Liquid Silver', hex:0xb4bcc4, price:200, metal:.95 }, { name:'Deep Teal', hex:0x0c6f73, price:200 },
  // desi paint jobs: roof = two-tone roof or auto canopy, art = painted pattern (desiArt in desi.js)
  { name:'Kaali-Peeli Taxi', hex:0x141414, roof:0xf2b705, price:250, metal:.2 },
  { name:'Roadways Green', hex:0x1f6b3a, roof:0xf0c419, price:250, metal:.25 },
  { name:'Truck Art', hex:0xffffff, art:'truck', price:400, metal:.1 },
  { name:'Auto Lime', hex:0x2f8f2f, roof:0xe8d020, price:200, metal:.2 },
  { name:'Holi Rangeela', hex:0xffffff, art:'holi', price:350, metal:.1 },
  { name:'Kesariya', hex:0xf07a12, price:200 },
  { name:'Tiranga', hex:0xffffff, art:'tiranga', price:300, metal:.1 },
];
const WX = {
  clear:  { label:'Clear', short:'', cloud:.28, fog:.0021, grip:1, rain:0, wet:false },
  cloudy: { label:'Overcast', short:'Overcast', cloud:.8, fog:.003, grip:1, rain:0, wet:false },
  rain:   { label:'Rain · wet roads', short:'Rain', cloud:.95, fog:.0056, grip:.72, rain:1, wet:true },
  storm:  { label:'Thunderstorm · very slippery', short:'Storm', cloud:1, fog:.0082, grip:.6, rain:1.8, wet:true, lightning:true },
  fog:    { label:'Thick fog', short:'Fog', cloud:.92, fog:.026, grip:.92, rain:0, wet:true },
};
const TOD_LABEL = { day:'Day', dusk:'Dusk', night:'Night' };
const LEVELS_METRO = [
  { name:'First Drive', desc:'Shift to D, then reach the checkpoint.', goals:['cp'], time:85, traffic:10 },
  { name:'Park It', desc:'Stop inside the yellow bay and shift to P.', goals:['park'], time:115, traffic:10, fill:.35 },
  { name:'Errand Run', desc:'Hit three checkpoints in order. Jump a red light and you get a challan.', goals:['cp','cp','cp'], time:160, traffic:16, wx:'cloudy' },
  { name:'Careful Courier', desc:'Two drop-offs in the rain. A single bump fails the job.', goals:['cp','cp'], time:165, traffic:22, noCrash:true, wx:'rain' },
  { name:'Fuel Saver', desc:'Two drop-offs on a small tank. Easy on the gas.', goals:['cp','cp'], time:185, traffic:16, fuel:55 },
  { name:'Tight Spot', desc:'Park between two cars as the sun goes down.', goals:['park'], time:100, traffic:18, fill:1, tight:true, tod:'dusk' },
  { name:'Rush Hour', desc:'Four checkpoints, heavy evening traffic, short clock.', goals:['cp','cp','cp','cp'], time:175, traffic:34, tod:'dusk', wx:'cloudy' },
  { name:'Full Shift', desc:'Three deliveries, then park in a busy lot.', goals:['cp','cp','cp','park'], time:220, traffic:30, fill:.75, tight:true },
  { name:'Night Patrol', desc:'Three checkpoints after dark. Watch the lights.', goals:['cp','cp','cp'], time:170, traffic:24, tod:'night' },
  { name:'Parallel Pro', desc:'Parallel park at the curb between two cars, then shift to P.', goals:['parallel'], time:130, traffic:14, gap:7.4 },
  { name:'Red Light Rules', desc:'Four checkpoints on wet roads. Running one red light fails the job.', goals:['cp','cp','cp','cp'], time:220, traffic:28, strict:true, wx:'rain' },
  { name:'Back It In', desc:'Reverse into the bay between two cars. Nose-in does not count.', goals:['backin'], time:120, traffic:16, fill:.9, tight:true, tod:'dusk' },
  { name:'Curb Squeeze', desc:'A short gap at the curb, at night, in the rain.', goals:['parallel'], time:130, traffic:22, gap:6.5, tod:'night', wx:'rain' },
  { name:'Storm Run', desc:'Three checkpoints in a thunderstorm. Brake early: the roads are slick.', goals:['cp','cp','cp'], time:205, traffic:22, wx:'storm' },
  { name:'Fog Bank', desc:'Find two drop-offs in thick fog, then reverse into a bay.', goals:['cp','cp','backin'], time:235, traffic:18, wx:'fog', fill:.8, tight:true },
  { name:'Graveyard Shift', desc:'Rainy night: three drops, then parallel park. Strict lights, no bumps.', goals:['cp','cp','cp','parallel'], time:285, traffic:28, gap:6.9, tod:'night', wx:'rain', strict:true, noCrash:true },
  { name:'Checkpoint Night', desc:'Police checkpoints across the city tonight. Three drops. Pull over when signalled and stay under 50 km/h near them.', goals:['cp','cp','cp'], time:230, traffic:24, tod:'night', police:.85, policeMax:4, speedLimit:50, unlockAt:4 },
  { name:'Pizza Rush', desc:'Four pizzas, 50 seconds each. One bump and the pizza is ruined.', goals:['cp','cp','cp','cp'], time:300, traffic:24, legTime:50, fragile:'pizza', unlockAt:5 },
  { name:'Tail the Taxi', desc:'Follow the yellow taxi for 80 seconds. Stay within 60 m. Lose it for 6 seconds and the job is over.', goals:[], time:80, follow:80, traffic:28, police:0, unlockAt:6 },
  { name:'Driving Exam', desc:'Pass your licence exam: under 50 km/h, no bumps, no red lights, then parallel park. Keep 70 points.', goals:['cp','cp','parallel'], time:290, traffic:18, gap:7.4, test:true, speedLimit:50, police:.5, policeMax:2, unlockAt:8 },
];
const LEVELS_IN = [
  { name:'Chai Run', desc:'Shift to D and reach the chai stall. Traffic drives on the left here.', goals:['cp'], time:90, traffic:18, cows:6 },
  { name:'Bazaar Parking', desc:'Find the market lot and park in the bay. Shift to P to finish.', goals:['park'], time:125, traffic:18, fill:.6, cows:6 },
  { name:'Auto Rush', desc:'Three drop-offs through autos and weaving bikes.', goals:['cp','cp','cp'], time:175, traffic:30, cows:8 },
  { name:'Gentle Ride', desc:'Two stops with a sleeping passenger. Cross a speed breaker above 20 km/h and the job fails.', goals:['cp','cp'], time:175, traffic:22, bumpStrict:true, cows:6 },
  { name:'Monsoon Evening', desc:'Three checkpoints in the monsoon. Potholes are full of water.', goals:['cp','cp','cp'], time:195, traffic:24, tod:'dusk', wx:'rain', cows:5 },
  { name:'Gali Parallel', desc:'Parallel park at the curb between two cars, then shift to P.', goals:['parallel'], time:135, traffic:20, gap:7.2, cows:4 },
  { name:'Night Bazaar', desc:'Two pickups after dark, then reverse into a bay.', goals:['cp','cp','backin'], time:225, traffic:26, tod:'night', fill:.8, tight:true, cows:6 },
  { name:'Festival Traffic', desc:'Four stops in the evening rush. One bump, even a cow, and the job fails.', goals:['cp','cp','cp','cp'], time:240, traffic:38, tod:'dusk', noCrash:true, cows:10 },
  { name:'Roadways Route 1', desc:'Drive the Roadways bus. Pick up passengers at two stops and bring them to the bus stand. The radio is on.', goals:['stop','stop','stand'], time:270, traffic:14, cows:4, vehicle:'bus', unlockAt:1 },
  { name:'Evening Express', desc:'Three pickups in the evening rush. Rough driving makes passengers complain.', goals:['stop','stop','stop','stand'], time:340, traffic:22, cows:5, vehicle:'bus', tod:'dusk', comfort:true, unlockAt:3 },
  { name:'Monsoon Roadways', desc:'Rain, potholes and three stops with a full bus. Brake early.', goals:['stop','stop','stop','stand'], time:360, traffic:18, cows:4, vehicle:'bus', wx:'rain', comfort:true, unlockAt:5 },
  { name:'Naka Bandi', desc:'Police crackdown this evening. Three drops, and any junction may have a naka. Stop in the yellow box when signalled and stay under 40 km/h near them.', goals:['cp','cp','cp'], time:250, traffic:24, cows:5, tod:'dusk', police:.85, policeMax:4, speedLimit:40, unlockAt:2 },
  { name:'Hot Samosa Express', desc:'Four deliveries, 50 seconds each. Any bump, a pothole above 15 km/h or a speed breaker above 20 km/h ruins the samosas.', goals:['cp','cp','cp','cp'], time:320, traffic:22, cows:6, legTime:50, fragile:'samosas', police:.1, unlockAt:3 },
  { name:'Follow That Auto', desc:'A passenger left her bag in an auto. Stay within 60 m of the marked auto for 80 seconds. Lose it for 6 seconds and it is gone.', goals:[], time:80, follow:80, traffic:26, cows:6, police:0, unlockAt:4 },
  { name:'RTO Driving Test', desc:'The examiner is in the passenger seat. Stay under 40 km/h, no bumps, no red lights, stop for police, then park. Keep 70 points to pass.', goals:['cp','cp','park'], time:270, traffic:16, cows:4, fill:.5, test:true, speedLimit:40, police:.6, policeMax:2, unlockAt:5 },
  { name:'Last Bus Home', desc:'Midnight, a thunderstorm, police nakas and a full bus. Three stops, then the bus stand.', goals:['stop','stop','stop','stand'], time:420, traffic:18, cows:4, vehicle:'bus', tod:'night', wx:'storm', comfort:true, police:.6, policeMax:2, unlockAt:7 },
  // ---- desi missions (most of their logic lives in desi.js) ----
  { name:'Auto Duty', desc:'Your own auto for a six-minute shift. Stop next to people waving on the roadside, haggle the fare and drop them off. Smooth rides earn tips.', goals:[], time:360, shift:true, vehicle:'auto', traffic:22, cows:6, police:.12, unlockAt:1 },
  { name:'Baraat Escort', desc:'Drive behind the wedding procession to the venue. Stay 6 to 45 m behind it, never bump it, and honk to get the dancers going.', goals:[], time:75, follow:75, baraat:true, traffic:16, cows:4, police:0, tod:'dusk', noCrash:true, unlockAt:2 },
  { name:'Holi Hai!', desc:'Four drops on Holi. Kids on the roadside throw colour balloons at you. Bura na mano, Holi hai!', goals:['cp','cp','cp','cp'], time:250, traffic:20, cows:5, fest:'holi', holi:true, unlockAt:2 },
  { name:'Dabbawala Rush', desc:'Five tiffins to five offices before lunch at 1 PM. Three bumps and the dabbas spill.', goals:['cp','cp','cp','cp','cp'], time:330, traffic:24, cows:6, dabba:true, maxHits:3, hitMsg:'The dabbas spilled. Lunch is ruined for five offices.', unlockAt:3 },
  { name:'Gully Cricket', desc:'Three drops, and kids are playing cricket in the street. Wait for the over to finish, honk to hurry them, or go round on the other side.', goals:['cp','cp','cp'], time:240, traffic:18, cows:5, gully:5, unlockAt:3 },
  { name:'Ambulance Corridor', desc:'Three drops. When you hear a siren behind you, pull over to the left so the ambulance can pass.', goals:['cp','cp','cp'], time:250, traffic:24, cows:5, amb:3, unlockAt:4 },
  { name:'Diwali Night', desc:'Deliver mithai boxes on Diwali night. Firecrackers scare the cows into the road. Two bumps and the mithai breaks.', goals:['cp','cp','cp'], time:250, traffic:22, cows:10, tod:'night', fest:'diwali', maxHits:2, hitMsg:'The mithai box broke. Happy Diwali anyway!', unlockAt:4 },
  { name:'Pani Puri Hunt', desc:"Gupta ji's pani puri thela moves every day. Follow the clues and find it without a map, then take the puris home before they go soggy.", goals:['hunt','cp'], time:260, traffic:18, cows:6, unlockAt:5 },
  { name:'Office Late Hai!', desc:"Monday, 9:30 sharp, and your office is on the far side of Rang Nagar. Drop Sharma ji's files on the way. The city is one big jaam: red streets on the map are jammed, and some jaams you only find when you see them.", goals:['far','far'], stops:["Drop the files at Sharma ji's", 'Reach the office'], time:170, traffic:26, cows:6, jaam:{ n:3, every:40, max:4 }, deadline:[9, 30, 'meeting'], lateMsg:"9:30 came and went. The meeting started without you, and the boss noticed.", unlockAt:5 },
  { name:'Shaadi Mein Late', desc:'Pick up Mummy and Bua ji from opposite ends of the city, then reach the shaadi hall before the pheras. Every road seems to have a baraat on it tonight.', goals:['far','far','far'], stops:['Pick up Mummy', 'Pick up Bua ji', 'Shaadi hall'], time:270, traffic:24, cows:6, tod:'dusk', jaam:{ n:4, every:34, max:5, causes:['baraat', 'baraat', 'truck', 'cows', 'vip', 'dig'] }, deadline:[20, 15, 'pheras'], lateMsg:'The pheras finished without you. Bua ji will talk about this for years.', unlockAt:6 },
  { name:'Train Pakadni Hai', desc:'The Rajdhani leaves at 10:15. Monsoon rain, waterlogged roads and jaam everywhere. Collect Chintu, the tiffin and the tickets, then race to the station. Drive slowly through water or the engine floods.', goals:['far','far','far','far'], stops:['Pick up Chintu from tuition', "Collect the tiffin from Nani's", 'Get the tickets printed', 'Railway station, platform 3'], time:330, traffic:24, cows:5, wx:'rain', jaam:{ n:5, every:30, max:5, causes:['water', 'water', 'truck', 'cows', 'dig'] }, deadline:[10, 15, 'train'], lateMsg:'The Rajdhani left without you. Next one is tomorrow.', unlockAt:7 },
];
const LEVELS = INDIA ? LEVELS_IN : LEVELS_METRO;
const BASE_LEVELS = LEVELS.filter(l => l.unlockAt == null).length;
const isUnlocked = k => { const L = LEVELS[k]; return L.unlockAt != null ? prog().unlocked > L.unlockAt : k < prog().unlocked; };
// hidden levels used by "Play with friends"
LEVELS.push(
  { name:'Friends Race', desc:'Race your friends through four checkpoints. First to finish wins.', goals:['cp','cp','cp','cp'], time:300, traffic:16, cows:4, police:0, race:true, hidden:true, unlockAt:-1 },
  { name:'Free Drive', desc:'Drive around the city with your friends.', goals:[], time:99999, traffic:22, cows:6, police:INDIA ? .15 : .08, policeMax:3, free:true, hidden:true, unlockAt:-1 },
  { name:'Cow Tag', desc:'One driver carries the cow. Bump another driver to pass it on. Whoever carries it the least wins.', goals:[], time:180, traffic:12, cows:4, police:0, tag:true, hidden:true, unlockAt:-1 },
  { name:'Auto Race', desc:'Everyone in an auto. Four checkpoints, first one home wins.', goals:['cp','cp','cp','cp'], time:300, traffic:16, cows:4, police:0, race:true, vehicle:'auto', hidden:true, unlockAt:-1 });
const RACE_LEVEL = LEVELS.length - 4, FREE_LEVEL = LEVELS.length - 3, TAG_LEVEL = LEVELS.length - 2, AUTORACE_LEVEL = LEVELS.length - 1;
// Free Roam (Rang Nagar only): the open city with jobs, dues, wanted stars and police chases (roam.js)
if (INDIA) LEVELS.push({ name:'Free Roam', desc:'The whole city is yours. Take jobs, pay your challans, or work for Pappu Bhai and outrun the police.', goals:[], time:99999, traffic:30, cows:9, police:.12, policeMax:99, jaam:{ n:2, every:75, max:3 }, roam:true, hidden:true, unlockAt:-1 });
const ROAM_LEVEL = LEVELS.findIndex(l => l.roam);

// =====================================================================
// save
// =====================================================================
let save = { unlocked:1, stars:[], coins:0, cars:['rusty'], car:'rusty', paints:[0,1,2], paint:0, gfx:null, city:'metro', india:{ unlocked:1, stars:[] }, ach:{}, stat:{}, fest:'auto', best:{} };
try { const s = JSON.parse(localStorage.getItem('metrodrive.v1')); if (s && typeof s.unlocked === 'number') save = Object.assign(save, s); } catch(e) {}
if (save.gfx !== 'high' && save.gfx !== 'low') save.gfx = (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'low' : 'high';
for (const k of ['ach', 'stat', 'best']) if (!save[k] || typeof save[k] !== 'object') save[k] = {};
if (typeof save.fest !== 'string') save.fest = 'auto';
if (!Array.isArray(save.cars)) save.cars = ['rusty']; if (!save.cars.includes('rusty')) save.cars.unshift('rusty');
function persist(){ try { localStorage.setItem('metrodrive.v1', JSON.stringify(save)); } catch(e) {} }
const HIGH = save.gfx === 'high';
const prog = () => INDIA ? save.india : save;
const carById = id => CARS.find(c => c.id === id) || CARS[0];
const car = () => carById(save.car);

