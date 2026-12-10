'use strict';
// Metro Drive · PBR materials, plus the Rang Nagar (India) textures and materials.
// =====================================================================
// materials
// =====================================================================
const std = (c, r, m, extra) => new THREE.MeshStandardMaterial(Object.assign({ color:col(c), roughness:r ?? .8, metalness:m || 0 }, extra || {}));
const M = {
  glass: std(0x0a1015, .05, .85, { envMapIntensity:1.5 }),
  tire: std(0x161616, .92), rim: std(0xffffff, .3, .9, { map:rimMap }),
  trim: std(0x0c0e11, .35, .3), grille: std(0x101215, .55, .5),
  headlamp: std(0xe8e8e8, .15, .2, { emissive:col(0xfff1d2), emissiveIntensity:.3 }),
  taillamp: std(0x4a0808, .3, .1, { emissive:col(0xff1a10), emissiveIntensity:.3 }),
  tailP: std(0x4a0808, .3, .1, { emissive:col(0xff1a10), emissiveIntensity:.3 }),
  taxiSign: std(0xfff2b8, .5, 0, { emissive:col(0xffe9a0), emissiveIntensity:.7 }),
  road: std(0xffffff, 1, 0, { map:asphaltMap, roughnessMap:roughDry }),
  lot: std(0xd8d8d8, 1, 0, { map:lotMap, roughnessMap:roughDry }),
  walk: std(0xffffff, 1, 0, { map:walkMap }),
  curb: std(0xc9c5bd, .85),
  parkG: std(0xffffff, 1, 0, { map:parkGrass }),
  grass: std(0xffffff, 1, 0, { map:grassMap }),
  trimC: std(0xb3aea6, .9), roofGear: std(0x9aa0a6, .55, .55),
  wall: std(0xa9a49c, .9), darkMetal: std(0x22262c, .45, .7),
  trunk: std(0x5a4230, .95), leaf: std(0xffffff, .92),
  white: std(0xe8e6df, .6, 0, { polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }),
  yellow: std(0xe0b53a, .6, 0, { polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }),
};
const FACADE_STYLES = [0, 1, 2].map(facadeTextures);
const FACADE_TINTS = [[0xffffff, 0xe9dcc6, 0xd3dce6], [0xffffff, 0xd6c3bb, 0xe6d6c8], [0xffffff, 0xcfe2ea, 0xd9d4e6]];
const facadeMats = [];
FACADE_STYLES.forEach((tx, s) => FACADE_TINTS[s].forEach(tint => facadeMats.push(std(tint, 1, s === 2 ? .2 : 0, { map:tx.map, roughnessMap:tx.rough, emissiveMap:tx.emis, emissive:new THREE.Color(0), envMapIntensity:s === 2 ? 1.4 : 1 }))));
const STORE = storeTextures();
const storeMat = std(0xffffff, 1, 0, { map:STORE.map, roughnessMap:STORE.rough, emissiveMap:STORE.emis, emissive:new THREE.Color(0) });
// ---------------- Rang Nagar (India) look ----------------
const IND = INDIA ? (() => {
  const R = rng(77), T = canvasTex;
  const tx3 = (w, h, draw) => { const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }; const cd = mk(), cr = mk(), ce = mk(); draw(cd.getContext('2d'), cr.getContext('2d'), ce.getContext('2d')); const t = (c, srgb) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = MAX_ANISO; if (srgb) x.encoding = THREE.sRGBEncoding; return x; }; return { map:t(cd, true), rough:t(cr, false), emis:t(ce, true) }; };
  const asphalt = T(512, 512, (g, w, h) => {
    g.fillStyle = '#5a5a5c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 32000, ['#4f5052','#66676a','#47484a','#6f6c66','#585652'], 1, 2.4, R);
    for (let k = 0; k < 12; k++){ g.fillStyle = 'rgba(150,122,88,.17)'; g.beginPath(); g.ellipse(60 + R() * (w - 120), 60 + R() * (h - 120), 30 + R() * 60, 14 + R() * 40, R() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 9; k++){ g.fillStyle = 'rgba(26,26,28,.38)'; g.fillRect(30 + R() * (w - 130), 30 + R() * (h - 130), 30 + R() * 70, 20 + R() * 50); }
    g.strokeStyle = 'rgba(30,30,32,.65)'; g.lineWidth = 1.3;
    for (let k = 0; k < 14; k++){ let x = 40 + R() * (w - 80), y = 40 + R() * (h - 80); g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 8; q++){ x += (R() - .5) * 30; y += (R() - .5) * 30; g.lineTo(x, y); } g.stroke(); }
  }, true, [ROAD_REP, ROAD_REP]);
  const walk = T(512, 512, (g, w, h) => {
    g.fillStyle = '#9a9286'; g.fillRect(0, 0, w, h); speckle(g, w, h, 12000, ['#8e867a','#a69e92','#857d70','#a08f74'], 1, 2, R);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++){ const v = R(); if (v < .12){ g.fillStyle = '#7a6a52'; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } else if (v < .3){ g.fillStyle = 'rgba(60,50,40,.15)'; g.fillRect(x * 64, y * 64, 64, 64); } }
    g.strokeStyle = 'rgba(70,64,56,.6)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 8; k++){ g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); } g.stroke();
    for (let k = 0; k < 30; k++){ g.fillStyle = 'rgba(40,30,20,.18)'; g.beginPath(); g.ellipse(R() * w, R() * h, 6 + R() * 20, 4 + R() * 12, R() * 3, 0, 7); g.fill(); }
  }, true, [6.25, 6.25]);
  const dirt = (base, grass, rep) => T(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 15000, ['#8a7656','#a48e6a','#7b6849','#b09a74'], 1, 2.5, R);
    if (grass) for (let k = 0; k < 70; k++){ g.fillStyle = ['#6f8a45','#7d9750','#5f7a3a'][R() * 3 | 0]; g.beginPath(); g.ellipse(R() * w, R() * h, 4 + R() * 14, 3 + R() * 10, R() * 3, 0, 7); g.fill(); }
  }, true, rep);
  const edge = T(256, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(140,118,86,.95)'); gr.addColorStop(.55, 'rgba(140,118,86,.55)'); gr.addColorStop(1, 'rgba(140,118,86,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++){ g.fillStyle = `rgba(${R() < .5 ? '95,80,58' : '170,150,115'},${(.3 * R()).toFixed(2)})`; g.fillRect(R() * w, h - h * Math.pow(R(), .6), 2, 2); }
  }, true);
  const bumpTex = T(64, 256, g => { for (let k = 0; k < 8; k++){ g.fillStyle = k % 2 ? '#1c1c1c' : '#efc21a'; g.fillRect(0, k * 32, 64, 32); } }, true);
  const fac = tx3(512, 512, (d, r, e) => {
    const S = 512;
    d.fillStyle = '#ece6da'; d.fillRect(0, 0, S, S); speckle(d, S, S, 16000, ['#e2dbcd','#f2ede4','#d8d0c0'], 1, 2.2, R);
    for (let k = 0; k < 40; k++){ const x = R() * S, w = 4 + R() * 16, gr = d.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(80,70,55,0)'); gr.addColorStop(1, 'rgba(80,70,55,.22)'); d.fillStyle = gr; d.fillRect(x, R() * S * .5, w, S); }
    r.fillStyle = '#efefef'; r.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
    for (let fl = 0; fl < 2; fl++) for (let k = 0; k < 2; k++){
      const x = k * 256 + 70, y = fl * 256 + 64, w = 116, h = 120, frame = ['#2f6b4f','#2a4f7a','#6b3a2a','#3a3a3a','#e8e2d0'][R() * 5 | 0];
      d.fillStyle = 'rgba(0,0,0,.25)'; d.fillRect(x - 10, y - 20, w + 20, 7);
      d.fillStyle = '#d9d2c4'; d.fillRect(x - 14, y - 30, w + 28, 10);
      d.fillStyle = frame; d.fillRect(x - 6, y - 6, w + 12, h + 12);
      const g = d.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#5d6f7c'); g.addColorStop(1, '#1d252c'); d.fillStyle = g; d.fillRect(x, y, w, h);
      if (R() < .4){ d.fillStyle = ['#c94f4f','#e0b040','#4f7fc9','#5aa05a'][R() * 4 | 0]; d.globalAlpha = .75; d.fillRect(x, y, w, h * (.4 + R() * .5)); d.globalAlpha = 1; }
      d.strokeStyle = 'rgba(235,235,230,.85)'; d.lineWidth = 3; d.beginPath(); for (let gx = x + 14; gx < x + w; gx += 16){ d.moveTo(gx, y); d.lineTo(gx, y + h); } d.moveTo(x, y + h / 2); d.lineTo(x + w, y + h / 2); d.stroke();
      r.fillStyle = '#202020'; r.fillRect(x, y, w, h);
      if (R() < .45){ e.fillStyle = R() < .55 ? '#e6f2ff' : '#ffd59a'; e.fillRect(x, y, w, h); e.strokeStyle = '#000'; e.lineWidth = 3; e.beginPath(); for (let gx = x + 14; gx < x + w; gx += 16){ e.moveTo(gx, y); e.lineTo(gx, y + h); } e.stroke(); }
      if (R() < .22){ d.fillStyle = '#dcdcd6'; d.fillRect(x + w + 12, y + h - 50, 44, 34); d.fillStyle = '#9a9a94'; d.fillRect(x + w + 16, y + h - 46, 36, 4); }
    }
    for (let fl = 0; fl < 2; fl++){ d.fillStyle = 'rgba(0,0,0,.08)'; d.fillRect(0, fl * 256 + 248, S, 8); }
  });
  const shop = tx3(512, 256, (d, r, e) => {
    const w = 512, h = 256;
    d.fillStyle = '#d4ccbc'; d.fillRect(0, 0, w, h); speckle(d, w, h, 5000, ['#c8c0b0','#ddd5c6'], 1, 2, R);
    r.fillStyle = '#e0e0e0'; r.fillRect(0, 0, w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
    for (let u = 0; u < 2; u++){
      const x = u * 256 + 14, y = 46, sw = 228, sh = 190;
      if (R() < .62){
        const gr = d.createLinearGradient(0, y, 0, y + sh); gr.addColorStop(0, '#5a4834'); gr.addColorStop(1, '#2a2119'); d.fillStyle = gr; d.fillRect(x, y, sw, sh);
        for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++){ d.fillStyle = ['#d94f3d','#f2c14e','#4f8fd9','#5fb35f','#e8e1d0','#c06fd0','#f28c38'][R() * 7 | 0]; d.fillRect(x + 8 + k * 24, y + 30 + row * 44, 18, 30); }
        d.fillStyle = '#6b5a45'; d.fillRect(x + 20, y + sh - 50, sw - 40, 44);
        d.fillStyle = '#7d8084'; for (let k = 0; k < 4; k++) d.fillRect(x, y + k * 6, sw, 3);
        r.fillStyle = '#5a5a5a'; r.fillRect(x, y, sw, sh);
        const ge = e.createLinearGradient(0, y, 0, y + sh); ge.addColorStop(0, '#fff2d2'); ge.addColorStop(1, '#8a6a3a'); e.fillStyle = ge; e.fillRect(x, y + 24, sw, sh - 24);
      } else {
        for (let k = 0; k < sh; k += 6){ d.fillStyle = (k / 6) % 2 ? '#7e8185' : '#6a6d71'; d.fillRect(x, y + k, sw, 6); }
        d.fillStyle = '#3a3a3a'; d.fillRect(x + sw / 2 - 10, y + sh - 22, 20, 12); r.fillStyle = '#707070'; r.fillRect(x, y, sw, sh);
      }
      d.fillStyle = '#b9b1a1'; d.fillRect(u * 256, y, 14, sh);
    }
    d.fillStyle = '#7d7568'; d.fillRect(0, 236, w, 20);
  });
  const FONT = '"Nirmala UI","Noto Sans Devanagari","Mangal","Segoe UI",sans-serif';
  const SIGNS = [['SHARMA GENERAL STORE','शर्मा जनरल स्टोर','#b5302a'],['GUPTA SWEETS','गुप्ता मिष्ठान भंडार','#d9701a'],['NEW MOBILE POINT','Recharge · Repair','#2c6fbb'],['SHREE GANESH MEDICAL','24 Hours Chemist','#23955a'],
    ['RAJU CHAI CORNER','राजू चाय','#7d3c98'],['PATEL HARDWARE','Paints · Sanitary','#c0560f'],['ANNAPURNA BHOJNALAYA','शुद्ध शाकाहारी','#13806f'],['KRISHNA TAILORS','Gents & Ladies','#2470a8'],
    ['BALAJI KIRANA STORE','बालाजी किराना','#a8322a'],['ROYAL HAIR SALON','A/C · Unisex','#34495e'],['LAXMI JEWELLERS','लक्ष्मी ज्वेलर्स','#9a7d0a'],['SAI ELECTRICALS','Wiring · Fans · Lights','#1f618d'],
    ['OM SWEETS & NAMKEEN','ओम स्वीट्स','#c73a2e'],['BHARAT AUTO PARTS','Tyres · Batteries','#7b241c'],['FRESH FRUIT JUICE','ताज़ा जूस','#1f8a4c'],['STAR PHOTO STUDIO','Passport Photo in 10 Min','#6c3483'],
    // gali shops, Delhi style
    ['CHAUDHARY PARANTHE WALE','पराठे वाले · Since 1965','#b03a2e'],['AGGARWAL SWEETS','अग्रवाल स्वीट्स','#e67e22'],['DILLI CHAAT BHANDAR','गोलगप्पे · टिक्की · पापड़ी','#c0392b'],['BABA BANARASI PAAN','बनारसी पान','#1e8449'],
    ['SARDAR JI DHABA','Dal Makhani · Tandoori Roti','#784212'],['MALHOTRA CLOTH HOUSE','Suits · Sarees · Lehenga','#8e2e6e'],['JAIN STATIONERS','Xerox · Lamination · Print','#2e4053'],['VERMA DRY CLEANERS','Press ₹10 · Dry Clean','#1a6e8e'],
    ['KHANNA BOOK DEPOT','NCERT · Guides · Novels','#5b2c6f'],['GOYAL TENT HOUSE','Shaadi · Party · Jagran','#a04000'],['LUCKY CYBER CAFE','Online Form · Print','#117a65'],['MAA DURGA PHOOL WALE','फूल माला · पूजा सामग्री','#d35400'],
    ['PUNJABI CHHOLE BHATURE','छोले भटूरे','#922b21'],['ARORA OPTICALS','Free Eye Test','#1f3a93'],['SHIV SHAKTI DAIRY','दूध · दही · पनीर','#2471a3'],['TIBBATI MOMO POINT','Steam · Fried · Tandoori','#6e2c00']];
  // what each shop sells (city.js puts matching goods out in front)
  const SIGN_KIND = ['kirana','sweets','mobile','mobile','food','hardware','food','cloth','kirana','none','none','mobile','sweets','hardware','fruit','mobile',
    'food','sweets','food','paan','food','cloth','mobile','cloth','mobile','none','mobile','flowers','food','mobile','kirana','food'];
  const signs = T(1024, 128 * SIGNS.length / 2, g => {
    SIGNS.forEach(([t1, t2, bg], k) => {
      const x = (k % 2) * 512, y = (k >> 1) * 128;
      g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 116, 512, 12);
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.strokeRect(x + 6, y + 6, 500, 110);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      let fs = 50; g.font = `800 ${fs}px ${FONT}`; while (g.measureText(t1).width > 470 && fs > 20){ fs -= 2; g.font = `800 ${fs}px ${FONT}`; }
      g.fillText(t1, x + 256, y + 46);
      g.fillStyle = '#ffe9a6'; g.font = `600 27px ${FONT}`; g.fillText(t2, x + 256, y + 92);
    });
  }, true);
  const ADS = [['RANG CEMENT','Strong like steel. Since 1972','#b03a2e','#f4d03f'], ['CHAI GARAM','Ek cup, poora din · ₹10','#6e2c00','#f5cba7'], ['SUPERFAST 5G','Ab har gali mein','#1a5276','#aed6f1'], ['SHAADI MAHAL','Bookings open · AC Hall','#7d3c98','#f9e79f']];
  const ads = T(1024, 512, g => {
    ADS.forEach(([t1, t2, bg, fg], k) => {
      const x = (k % 2) * 512, y = (k >> 1) * 256, gr = g.createLinearGradient(x, y, x + 512, y + 256); gr.addColorStop(0, bg); gr.addColorStop(1, '#141414');
      g.fillStyle = gr; g.fillRect(x, y, 512, 256); g.globalAlpha = .25; g.fillStyle = fg; g.beginPath(); g.arc(x + 430, y + 70, 120, 0, 7); g.fill(); g.globalAlpha = 1;
      g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `900 62px ${FONT}`; g.fillStyle = fg; g.fillText(t1, x + 30, y + 122);
      g.font = `600 30px ${FONT}`; g.fillStyle = '#fff'; g.fillText(t2, x + 32, y + 176);
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(x + 4, y + 4, 504, 248);
    });
  }, true);
  const poleGeo = new THREE.CylinderGeometry(.11, .16, 8.4, 8); poleGeo.translate(0, 4.2 + .3, 0);
  return {
    asphalt, walk, maidan:dirt('#9b8763', true, [9, 9]), lotDirt:dirt('#8e7c5c', false, [3.2, 3.2]), poleGeo,
    facMat: std(0xffffff, 1, 0, { map:fac.map, roughnessMap:fac.rough, emissiveMap:fac.emis, emissive:new THREE.Color(0), vertexColors:true }),
    shopMat: std(0xffffff, .9, .2, { map:shop.map, roughnessMap:shop.rough, emissiveMap:shop.emis, emissive:new THREE.Color(0) }),
    signMat: std(0xffffff, .5, 0, { map:signs, emissiveMap:signs, emissive:new THREE.Color(0) }),
    signN:SIGNS.length, signKind:SIGN_KIND,
    boardMat: std(0xffffff, .55, 0, { map:ads, emissiveMap:ads, emissive:new THREE.Color(0) }),
    concMat: std(0xbdb6a9, .92), railMat: std(0x3a3d40, .5, .6), tankMat: std(0x141414, .55),
    curbY: std(0xe8c21c, .7), curbK: std(0x1c1c1c, .7), wallMat: std(0xe9e4da, .9),
    edgeMat: std(0xffffff, 1, 0, { map:edge, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 }),
    potMat: std(0x2e2822, .95, 0, { polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 }),
    bumpMat: std(0xffffff, .7, 0, { map:bumpTex }), poleMat: std(0xaaa59c, .9), stallMat: std(0xffffff, .8, 0, { vertexColors:true }),
    templeMat: std(0xf3eee6, .8), shikharaMat: std(0xf2c78f, .75), saffron: std(0xf28c28, .7, 0, { side:THREE.DoubleSide }), gold: std(0xd4a017, .3, .9), pitchMat: std(0xc9b48a, .95),
  };
})() : null;
M.plate = std(0xeeeeea, .5, 0); M.plateY = std(0xf2c21b, .5, 0);
if (IND){ M.road.map = IND.asphalt; M.walk.map = IND.walk; M.parkG.map = IND.maidan; M.lot.map = IND.lotDirt; M.white.color.copy(col(0xd2cdc2)); }

const paintCache = {};
const trafficPaint = hex => paintCache[hex] || (paintCache[hex] = std(hex, .38, .45, { envMapIntensity:1.1 }));
const playerPaint = (hex, metal) => new THREE.MeshPhysicalMaterial({ color:col(hex), metalness:metal ?? .55, roughness:.28, clearcoat:1, clearcoatRoughness:.05, envMapIntensity:1.25 });

