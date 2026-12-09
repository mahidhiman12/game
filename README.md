# Metro Drive

A free 3D driving game that runs in the browser. Two cities (Metro and Rang Nagar, India), weather,
police nakas and challans, bus routes with a radio, a garage of cars, autos and bikes, and
**Play with friends**: race, free-drive, auto race or Cow Tag with up to 6 people.

Rang Nagar also has a desi side: honk and traffic pulls over, talk your way out of challans, passengers who comment
on your driving in Hinglish, chai stalls, ambulances to make way for, gully cricket, Holi balloons, Diwali fireworks,
a baraat to escort, a pani puri hunt with no map, dabbas to deliver, Auto Duty (haggle fares, earn tips), a radio RJ,
festival decorations by date or picked on the menu, Indian paint jobs and achievements.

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

Then open http://localhost:8080. Multiplayer needs a real `http://` address, so don't just
double-click `index.html`.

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

## Folder layout

```
index.html          page markup (menus, HUD, overlays) and the script list
css/style.css       all styles
favicon.svg
vercel.json         static hosting settings (clean URLs, short cache for js/css)
js/                 game code, loaded in this order (classic scripts sharing one global scope)
  core.js           constants, cars, paints, weather, levels, save file
  renderer.js       renderer, lights, sky
  textures.js       procedural textures
  materials.js      materials (incl. the Rang Nagar look)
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
- All cars, buildings, textures, sounds and the two radio tunes are generated in code for this game.
  Songs you add to the radio stay on your own device and are never uploaded.
