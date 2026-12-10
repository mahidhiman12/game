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
const LG = 8, LY = 2.5, LA = 1.5, LCYC = 2 * (LG + LY + LA);
let worldT = 0;
const hasLight = n => n[0] > 0 && n[1] > 0 && n[0] < N && n[1] < N && (!CUT.size || degree(n) >= 3);
function lightState(n, axis){
  let t = (worldT + ((n[0] * 5 + n[1] * 9) % LCYC)) % LCYC;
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
  { id:'rusty', name:'Old Rusty', price:0, body:'sedan', rusty:true, acc:4.6, top:18.5, brake:11, grip:.85, steer:.9, armor:1.2, fuel:1.4, desc:'A tired old sedan with rust on every panel. Slow, rattly, and it brakes late. Earn coins and replace it.' },
  { id:'bike', name:'Thunder 150 Bike', price:250, vehicle:'bike', acc:7.4, top:24, brake:13, grip:.9, steer:1.3, armor:1.6, fuel:.4, desc:'Thumping single-cylinder bike. Zips through gaps and sips fuel, but every bump hurts.' },
  { id:'auto', name:'Tuk Raja Auto', price:400, vehicle:'auto', acc:4.4, top:15, brake:10.5, grip:.86, steer:1.25, armor:1.25, fuel:.55, desc:'The classic three-wheeler. Turns on a coin, rattles like one, and tops out at 54 km/h.' },
  { id:'hatch', name:'Pip Hatch', price:500, body:'hatch', acc:6.4, top:23.5, brake:15, grip:1, steer:1, armor:1, fuel:1, desc:'Small, honest and easy to park.' },
  { id:'sedan', name:'Arden Sedan', price:900, body:'sedan', acc:7, top:26, brake:16.5, grip:1.06, steer:.96, armor:.9, fuel:.95, desc:'Quicker and steadier, with stronger brakes.' },
  { id:'suv', name:'Ridgeway SUV', price:1300, body:'suv', acc:6.1, top:24, brake:14.5, grip:.96, steer:.9, armor:.5, fuel:1.25, desc:'Heavy and tough. Bumps do half the damage, but it drinks fuel.' },
  { id:'coupe', name:'Vela GT', price:2000, body:'coupe', acc:9, top:31, brake:19, grip:1.18, steer:1.06, armor:1.1, fuel:1.4, desc:'Fast and sharp in the corners. Thirsty, and fragile in a crash.' },
  { id:'ev', name:'Lumen EV', price:2600, body:'ev', acc:9.8, top:28, brake:18, grip:1.12, steer:1, armor:.85, fuel:.45, ev:true, desc:'Instant torque, near-silent, and very easy on energy.' },
];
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
if (INDIA) LEVELS.push({ name:'Free Roam', desc:'The whole city is yours. Take jobs, pay your challans, or work for Pappu Bhai and outrun the police.', goals:[], time:99999, traffic:30, cows:9, police:.35, policeMax:99, jaam:{ n:2, every:75, max:3 }, roam:true, hidden:true, unlockAt:-1 });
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

