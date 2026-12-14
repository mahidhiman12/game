# Metro Drive

A free 3D driving game that runs in the browser. Two cities (Metro and Rang Nagar, India), weather,
police nakas and challans, bus routes with a radio, a garage of cars, autos and bikes, and
**Play with friends**: race, free-drive, auto race or Cow Tag with up to 6 people.

Rang Nagar also has a desi side: honk and traffic pulls over, talk your way out of challans, passengers who comment
on your driving in Hinglish, chai stalls, ambulances to make way for, gully cricket, Holi balloons, Diwali fireworks,
a baraat to escort, a pani puri hunt with no map, dabbas to deliver, Auto Duty (haggle fares, earn tips), a radio RJ,
festival decorations by date or picked on the menu, Indian paint jobs and achievements.

**Jaam!** Streets in Rang Nagar jam up behind a broken-down truck, cows sitting in the road, a VIP convoy, a baraat,
a dug-up road or a waterlogged dip. Once you know about a jaam (you saw it, or the radio announced it) the street turns
red on the minimap and the route goes round it. Wait it out, turn back, or squeeze past on the wrong side.
Three long reach-on-time missions are built around it: **Office Late Hai!**, **Shaadi Mein Late** and
**Train Pakadni Hai**, each with a clock ticking toward the deadline and new jaams popping up on your route.
The city is 576 m across. Metro is a clean 9 x 9 grid of blocks; Rang Nagar is laid out more like old Delhi, with some
blocks merged into big mohallas so the roads are uneven, with T-junctions and long walls of houses. Narrow galis wind
through the mohallas, with dead ends and cross-lanes, lined with Delhi-style shops (paranthe wale, chaat bhandar,
paan, dairy, cloth house, phool wale and more) with their goods out front, awnings, wires and washing overhead. Bikes, autos and small cars can squeeze through;
traffic sticks to the main roads.

**Cheat codes.** Ten secret chits (gupt chitthi) are hidden in Rang Nagar, nine at gali dead ends and one beside the
mandir (on foot). Each one shows a cheat code; press <kbd>`</kbd> (or Cheats on the pause screen) and type it to
turn it on. Cheats are off in races with friends.

**Curvy roads.** The streets are not ruler-straight: they wind gently and rise and dip like real roads. The game
still runs on a grid underneath (traffic, collisions, routes and the minimap are unchanged); the bend is applied when
the city is drawn, in `js/curvy.js`. Add `?flat` to the address to see the old straight streets.
Every vehicle also rides on springs (`js/suspension.js`): the nose dips under braking, squats under power, the body
leans out of turns and floats over crests and bumps. Buses lean the most, sports cars the least.
**Drifting.** Pull the handbrake (<kbd>Space</kbd>, or HAND BRAKE on touch screens) in a turn, or turn hard at full lock
above about 45 km/h with the throttle on, and the back steps out with a tyre screech. Steer into the slide to hold it,
countersteer or let go to catch it. <kbd>S</kbd> / <kbd>↓</kbd> is the normal brake. Bikes and buses don't drift.

It is a plain static website: no build step, no server code, no accounts.

## Run it on your computer

Any static file server works. From this folder:

```bash
npx serve .
```

or, with Python installed:

```bash
python -m http.server 8080
```

Then open http://localhost:8080. Multiplayer and the photo textures need a real `http://` address, so don't just
double-click `index.html` (it still runs that way, but with drawn textures only and no multiplayer).

## Put it on Vercel for free

### Option A: GitHub and the Vercel website (no command line)

1. Create a free account at github.com and make a new repository, for example `metro-drive`.
2. Upload everything in this folder to the repository (on the repository page: **Add file → Upload files**,
   drag the folder contents in, then **Commit changes**). `index.html` must be at the top level.
3. Create a free account at vercel.com and choose **Continue with GitHub**.
4. Click **Add New… → Project**, pick the `metro-drive` repository and click **Import**.
5. Leave the settings as they are: Framework Preset **Other**, no build command, output directory blank.
   Click **Deploy**.
6. After about a minute you get a link like `https://metro-drive.vercel.app`. Share it.

Every time you push a change to GitHub, Vercel redeploys automatically.

### Option B: Vercel command line

```bash
npm i -g vercel
vercel          # first time: log in and answer the questions (the defaults are fine)
vercel --prod   # publish to your production link
```

## Play with friends

1. Open the game, tap **Play with friends**, type your name and tap **Create a room**.
2. Share the 5-letter code or the link. Friends open the link, or type the code and tap **Join**.
3. The host picks **Race**, **Free drive**, **Auto race** or **Cow Tag** and taps **Start for everyone**.
   In Cow Tag one driver carries a cow on the roof; bump someone to pass it on. Least time with the cow wins.

How it works: game messages go through free public MQTT brokers over secure WebSockets
(EMQX, HiveMQ and Mosquitto test brokers; the list is `BROKERS` in `js/multiplayer.js`). This is ordinary
HTTPS-style traffic, so it works on mobile data and office or school Wi-Fi where direct browser-to-browser
connections are blocked. The host listens on every broker it can reach and a guest uses the first one where
the host answers, so one broker being down doesn't break rooms.
The host's browser relays everyone's position, so the host should have a decent connection.
Everyone plays in the host's city. Traffic, cows and police are separate for each player.

Limits to know about:

- Public brokers are free and shared, and anyone who knows a room code could read that room's messages
  (positions and names only). For a busy public game, run your own broker and put it first in `BROKERS`.
- If the host's tab is closed, guests are told within about 8 seconds.

## Free Roam (Rang Nagar)

Pick **Rang Nagar · India** and tap **Free Roam** on the menu. The whole city is open, with no level timer.

- **Jobs:** press **J** (or tap the phone button) for work, or wait for a call. Answer with **Y** or **N**. Honest jobs are parcel deliveries and sawari pickups, paid on arrival, less for bumps.
- **Challans pile up.** Red lights, nakas you drive through and crashes add to *Challans due* instead of being paid on the spot. Pay them at **Kotwali Thana** (blue **P** on the minimap). Owing ₹1500 or more makes you wanted.
- **Wanted stars and chases.** Breaking rules adds stars. More stars bring more police: bikes first, PCR jeeps from 3 stars. Stay out of their sight to lose them one star at a time; parking still in a parking lot works faster. If a police unit pulls up beside you while you're stopped, you're busted: pay the fine or try "chai-paani".
- **Jugaad Garage** (orange **G**): repaint and change plates to drop all stars (when no cop is close), or repair damage.
- **Pappu Bhai's Godown** (purple **H**): shady jobs. You only drive: pick up his boys, wait outside the shop while they grab the goods, then escape and bring the loot to the godown once the police have lost you. Bigger jobs unlock as you go and bring more stars. Getting busted loses the loot.
- **On foot:** stop and press **F** to get out (or tap the button), walk with the arrow keys or the pedals and wheel, press **F** near your car to get back in. Shops with a yellow **₹** sign (also on the minimap) can be held up: walk up and press **T**. The shopkeeper fills the bag while the alarm rings, and the police are already on the way, so run back to your car and lose them. The cash only becomes yours once they've lost you; get busted and it's confiscated.
- **Steal any ride:** on foot, walk up to any car, auto or bike that isn't going fast (stepping in front of one stops it), a parked car (kerbside or in a parking lot) or a scooter or motorbike parked outside the shops, and press **F** when the prompt says *Steal*. A driver jumps out shouting and runs off; a parked one is hot-wired (and a car's alarm may go off). Hold **Shift** to run (on touch screens, keep the pedal down and you break into a run). If a cop sees you, you're wanted at once; otherwise the owner may phone the police a few seconds later. Every car you leave behind stays parked where you left it (grey squares on the minimap, the last six) and **F** gets you back into it.
- **Export list:** Pappu Bhai has buyers for four vehicles (press **L** or tap *List*, or ask at the godown). One of them has to be a particular colour and pays 40% more. Steal one, and the route points to the godown; lose any police, stop there and hand it over. You're paid less for damage, and the car is gone, so you're left on foot to steal your next ride. Finish the list for a ₹1500 bonus and a new list. Cars on the list keep turning up in traffic, and Free Roam keeps the streets full as you take cars off them.
- **Safehouses:** three places to buy (house icons on the minimap, grey while for sale): Chhat Wala Kamra (₹1500, 1-car garage), Shanti Apartments 3B (₹4000, 2 cars) and Purani Haveli (₹9000, 4 cars). Stop outside one to buy it from Khurana ji. At your own place you can lie low to lose the police (if none of them can see you), park the car you're in inside its garage, or, on foot, take a stored car out, stolen ones included. Garages are saved between sessions, and Free Roam starts at your best safehouse.
- **Story: Rang Nagar Ki Kahani:** the next mission comes to you as a phone call a few seconds into Free Roam and a little while after each one you finish (**Y** to accept; decline and they ring again later, or start it yourself from the phone). Six missions, played in order, about Pappu Bhai, the corrupt Inspector Chautala, his rival Bunty of Bunty Motors and Rani, who keeps everyone's books. Steal marked cars (yellow marker, diamond on the minimap), carry bribes past a reporter, get Rani to her train, save the ledgers from a raid, and in the finale take Chautala's jeep to the Rang Nagar Times. Missions pay ₹700 to ₹5000. Getting busted fails a mission and they call back to retry; **J** during a mission abandons it. Progress is saved.
- Money, dues and your record (honest vs badnaam) are saved between sessions.

## Folder layout

```
index.html          page markup (menus, HUD, overlays) and the script list
css/style.css       all styles
favicon.svg
vercel.json         static hosting settings (clean URLs, short cache for js/css)
js/                 game code, loaded in this order (classic scripts sharing one global scope)
  core.js           constants, cars, paints, weather, levels, save file
  renderer.js       renderer, lights, sky
  post.js           High graphics post-processing: ambient occlusion, bloom, colour grading, FXAA
  textures.js       procedural textures
  materials.js      materials (incl. the Rang Nagar look)
  realism.js        weathered procedural textures: asphalt, footpaths, plaster, brick, shops, worn paint
  geometry.js       geometry helpers
  city.js           city construction for both cities
  lights.js         traffic lights, street lamps, glows
  cars.js           procedural car bodies
  vehicles.js       lanes, player vehicle, parked cars
  india-vehicles.js autos, bikes, buses, trucks, people, bus stops
  radio.js          bus radio (two original tunes and your own files)
  traffic.js        traffic AI, cows, potholes, speed breakers, honking
  weather.js        mission markers, weather, rain, time of day
  audio.js          synthesised sound
  input.js          keyboard and touch controls
  game.js           physics, collisions, level setup, results
  garage.js         garage, menus, buttons
  missions.js       police, chase, driving test, challans, mission tick
  desi.js           honk reactions, cop excuses, Hinglish passengers, festivals, chai stalls, radio RJ,
                    ambulances, gully cricket, Holi, fireworks, baraat, pani puri hunt, dabbas,
                    Auto Duty, paint-job textures, achievements
  jaam.js           traffic jams, rerouting around them, the reach-on-time missions
  roam.js           Free Roam: jobs, challan dues, wanted stars, police chases, thana, garage, Pappu Bhai's jobs,
                    the export list and safehouses
  story.js          Free Roam story missions (Rang Nagar Ki Kahani)
  onfoot.js         Free Roam on foot: getting out of the car, walking, shop hold-ups, stealing cars
  humans.js         jointed, skinned people with Indian clothing and walk/idle animation
  streetlife.js     parked scooters and bikes, handcarts and clutter, people walking on the footpaths
  hud.js            route, minimap, camera, HUD
  multiplayer.js    Play with friends
  main.js           main loop and start-up
```

Order matters: while loading, a file may only run code from files above it. Calling functions from
later files is fine once the game is running.

## Credits

- [three.js](https://threejs.org) r128 (MIT) for 3D rendering, loaded from cdnjs.
- [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.10.1 (MIT) for multiplayer connections, loaded from unpkg (jsDelivr as a fallback).
- Fonts: Chakra Petch and Inter from Google Fonts (OFL).
- Photo textures in `assets/tex` (asphalt, pavers, plaster, brick, concrete, shutter metal, dirt) are CC0 scans from
  [Poly Haven](https://polyhaven.com), resized and re-encoded; they add close-up grain on top of the drawn textures.
- All cars, buildings, people, the other textures, sounds and the two radio tunes are generated in code for this game.
  Songs you add to the radio stay on your own device and are never uploaded.

## Real car models

Every car in the garage, plus traffic and parked cars, is a real 3D model (glTF files in `assets/models`), loaded by
`js/models.js` with three.js's GLTFLoader, DRACOLoader and BufferGeometryUtils (`js/lib`, from three.js r128). Each
model is scaled to the real car's length, its wheels are rigged to spin and steer, and its parts are merged by
material so a street full of them stays cheap to draw. Until a model has downloaded the game shows the drawn car in its
place. They need the game served over http (`npx serve .`); opened straight from disk the drawn cars are used.

| File | Used for | Model and author | Licence |
|---|---|---|---|
| `ferrari.glb`, `ferrari_ao.png` | Ferrari 458 Italia | Ferrari 458 Italia by vicent091036, as packaged in the three.js examples | see https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6 |
| `carconcept.glb` | Lumen EV | CarConcept, Khronos glTF Sample Assets, by Eric Chadwick / Darmstadt Graphics Group (from a public-domain model by Unity Fan) | CC BY 4.0 |
| `porsche.glb` | Vela GT | 1975 Porsche 911 Turbo by Karol Miklas | CC BY 4.0 |
| `gclass.glb` | Ridgeway SUV, traffic | Mercedes G-class by Lexyc16 | CC BY 4.0 |
| `sedan80.glb` | Old Rusty, traffic | 80s midsize sedan by Daniel Zhabotinsky | CC BY 4.0 |
| `jsedan.glb` | Arden Sedan, traffic | Japanese sedan '86 by Daniel Zhabotinsky | CC BY 4.0 |
| `hatch.glb` | Pip Hatch, traffic | City Compact '95 by Daniel Zhabotinsky | CC BY 4.0 |
| `pickup.glb`, `van.glb`, `taxi.glb` | traffic | 90s light pickup, old van, old taxicab by Daniel Zhabotinsky | CC BY 4.0 |
| `ambassador.glb` | Rang Nagar traffic | Hindustan Ambassador by rSquare | CC BY 4.0 |

The CC BY models came from Sketchfab via the Objaverse mirror on Hugging Face; their textures were resized and their
geometry Draco-compressed with gltf-transform.

To add another car: put its `.glb` in `assets/models`, add an entry to `DEFS` in `js/models.js` (its length in metres,
which material is paint, the names of its four wheel nodes or `'auto'`), and a car in `CARS` in `js/core.js` with
`model:` set to that entry's key.
