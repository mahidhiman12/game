'use strict';
// Metro Drive · Story (Free Roam, Rang Nagar): "Rang Nagar Ki Kahani", six missions started from the phone (J, then
// Story). Pappu Bhai, a corrupt inspector, a rival with a car showroom and an accountant with plans of her own. Each
// mission is a list of steps built from what Free Roam already has: phone calls, driving somewhere, stealing a marked
// car, being wanted and losing the police. Missions are played in order; progress is saved (save.roam.story).
ACH.push(['story', 'Rang Nagar Ka Raja', 'Finish the story: all six missions in Free Roam.']);
const Story = (() => {
  const S = (who, hi, en) => ({ t:'say', who, hi, en });
  // steps: say (a line), go (drive there and stop: to = a place id, 'spot' = a street picked for the mission, 'metro'
  // = a metro station; time = seconds allowed, clean = no police on you, hand = the car is handed over), steal (a
  // marked car in traffic; heat = stars you get for it), heat (you're wanted), lose (lose the police), wait (stay put)
  const M = [
    { name:'Pehla Kaam', en:'First job', pay:800, steps:[
      S('Pappu Bhai', 'Suna hai tu gaadi achhi chalata hai. Chal, dekhte hain.', "I hear you can drive. Let's see."),
      S('Pappu Bhai', 'Ek safed Ridgeway SUV shehar mein ghoom rahi hai. Utha ke la, bina police ke.', "There's a white Ridgeway SUV going round town. Bring it to me, with no police on you."),
      { t:'steal', spec:{ kind:'car', body:'suv', col:0xe6e9ec, rusty:false, model:'gclass' }, label:'Steal the white Ridgeway SUV (yellow marker)' },
      { t:'go', to:'godown', clean:true, hand:true, label:"Bring the SUV to Pappu Bhai's godown (H)" },
      S('Pappu Bhai', 'Ekdum mast! Tu toh kaam ka aadmi nikla.', 'Brilliant! You turned out to be useful.'),
    ] },
    { name:'Inspector Ka Hafta', en:"The inspector's cut", pay:1000, steps:[
      S('Pappu Bhai', 'Inspector Chautala ka hafta dena hai. Pehle godown aa, lifafa le ja.', "Inspector Chautala's weekly cut is due. Come to the godown for the envelope."),
      { t:'go', to:'godown', label:'Collect the envelope at the godown (H)' },
      S('Pappu Bhai', 'Thane ke bahar uska aadmi khada hoga. Lifafa usko dena.', 'His man will be outside the thana. Give him the envelope.'),
      { t:'go', to:'thana', label:'Drive to Kotwali Thana (P)' },
      S('Reporter', 'Camera chalu karo! Ye lifafa kiska hai, bhai sahab?', 'Roll the camera! Whose envelope is this, sir?'),
      S("Chautala's man", 'Arre, reporter! Bhaag yahan se, main wireless karta hoon!', "A reporter! Get out of here, I'm radioing it in!"),
      { t:'heat', n:2 },
      { t:'lose', label:'Lose the police: the reporter blew it' },
      S('Inspector Chautala', 'Mere farmhouse pe aa jao. Aur koi camera nahi.', 'Come to my farmhouse. And no more cameras.'),
      { t:'go', to:'spot', key:'farm', lo:3, hi:6, label:"Take the envelope to Chautala's farmhouse gate" },
      S('Inspector Chautala', 'Hmm, poora hai. Pappu ko bolo agli baar khud aaye.', "Hmm, it's all there. Tell Pappu to come himself next time."),
    ] },
    { name:'Bunty Ki Gaadi', en:"Bunty's car", pay:1500, steps:[
      S('Pappu Bhai', 'Bunty Motors wale Bunty ne mera maal maara hai. Ab uski laal Vela GT humari.', 'Bunty from Bunty Motors stole my goods. Now his red Vela GT is ours.'),
      S('Pappu Bhai', 'Dhyaan se, uske chamche turant police bulayenge.', 'Careful, his boys will call the police straight away.'),
      { t:'steal', spec:{ kind:'car', body:'coupe', col:0xb3211a, rusty:false, model:'porsche' }, label:"Steal Bunty's red Vela GT (yellow marker)", heat:3 },
      S('Bunty (phone)', 'Meri GT! Tu Rang Nagar mein nahi bachega!', "My GT! You won't get away in Rang Nagar!"),
      { t:'lose', label:"Lose the police in Bunty's GT" },
      { t:'go', to:'godown', clean:true, hand:true, label:'Bring the GT to the godown (H)' },
      S('Pappu Bhai', 'Haha! Bunty ab cycle pe ghoomega.', 'Ha! Bunty can ride a bicycle now.'),
    ] },
    { name:'Rani Ka Raaz', en:"Rani's secret", pay:700, steps:[
      S('Rani (phone)', 'Main Rani, Pappu Bhai ka hisaab dekhti hoon. Mujhe chupke se le chalo. Pappu ko mat batana.', "It's Rani, I keep Pappu Bhai's books. Pick me up quietly. Don't tell Pappu."),
      { t:'go', to:'spot', key:'rani', lo:1.2, hi:3, label:'Pick up Rani' },
      S('Rani', 'Metro station, jaldi! Meri train nikal jayegi.', "The metro station, quick! I'll miss my train."),
      { t:'go', to:'metro', time:100, label:'Get Rani to the metro station on time' },
      S('Rani', 'Shukriya. Ek baat bataun? Chautala aur Pappu, dono ka hisaab mere paas hai...', 'Thank you. Shall I tell you something? I have the books on both Chautala and Pappu...'),
      S('Rani', 'Jab waqt aayega, main phone karungi.', 'When the time comes, I will call.'),
    ] },
    { name:'Godown Pe Raid', en:'Raid on the godown', pay:2000, steps:[
      S('Rani (phone)', 'Jaldi! Chautala ne godown pe raid ka order diya hai. Ledger bacha lo!', 'Quick! Chautala has ordered a raid on the godown. Save the ledgers!'),
      { t:'go', to:'godown', time:80, label:'Race to the godown before the raid' },
      S('Pappu Bhai', 'Ladke ledger load kar rahe hain. Gaadi yahin rakh!', 'The boys are loading the ledgers. Keep the car here!'),
      { t:'wait', secs:10, label:'The boys are loading the ledgers… keep the car here' },
      S('Police wireless', 'Godown pe sandigdh gaadi! Sabhi units!', 'Suspicious vehicle at the godown! All units!'),
      { t:'heat', n:3 },
      { t:'lose', label:'Lose the raid party' },
      { t:'go', to:'spot', key:'mill', lo:3, hi:6, label:'Hide the ledgers at the old mill' },
      S('Pappu Bhai', 'Bach gaye. Par ye Chautala ab hadd paar kar raha hai.', 'We made it. But Chautala has gone too far this time.'),
    ] },
    { name:'Rang Nagar Ka Raja', en:'King of Rang Nagar', pay:5000, steps:[
      S('Rani (phone)', 'Chautala ki jeep mein uski asli diary hai. Wo jeep utha lo, aur Rang Nagar Times pahuncha do.', "Chautala's real diary is in his jeep. Take the jeep to the Rang Nagar Times."),
      S('Pappu Bhai', 'Aaj Rang Nagar ka hisaab barabar karte hain.', "Today we settle the score for Rang Nagar."),
      { t:'steal', spec:{ kind:'car', body:'suv', col:0xb8bec4, rusty:false, model:'gclass' }, label:"Steal Inspector Chautala's silver jeep (yellow marker)", heat:4 },
      S('Inspector Chautala (wireless)', 'Meri jeep! Har naka band karo! Har gaadi roko!', 'My jeep! Close every naka! Stop every car!'),
      { t:'lose', label:'Lose the whole police force' },
      { t:'go', to:'spot', key:'times', lo:3, hi:6, clean:true, hand:true, label:'Deliver the jeep to the Rang Nagar Times office' },
      S('Editor, Rang Nagar Times', 'Ye diary toh bomb hai! Kal ka headline: CHAUTALA BENAQAAB!', "This diary is dynamite! Tomorrow's headline: CHAUTALA EXPOSED!"),
      S('Pappu Bhai', 'Tu sach mein Rang Nagar ka raja hai. Main... shayad ab seedha kaam karunga. Shayad.', "You really are the king of Rang Nagar. Me... maybe I'll go straight now. Maybe."),
    ] },
  ];
  let cur = null, mark = null;
  const done = () => Roam.rs().story || 0;
  const step = () => cur && cur.m.steps[cur.i];
  // the next mission, for its phone call (roam.js rings you with it)
  function nextUp(){ const n = done(); if (cur || n >= M.length) return null; const s = M[n].steps[0]; return { n:n + 1, name:M[n].name, who:s.who, en:s.en }; }
  function menuLine(){ const n = done(); return n >= M.length ? 'Complete. Rang Nagar is yours' : `Mission ${n + 1} of ${M.length}: ${M[n].name} (${M[n].en})`; }
  function start(){
    const n = done(); if (n >= M.length) return toast('The story is over. Rang Nagar is yours!', 'good', 2200);
    cur = { m:M[n], n, i:-1, spots:{}, goal:null, lastGoal:null };
    toast(`Mission ${n + 1}: ${cur.m.name} · ${cur.m.en}`, 'info', 2600); Sound.chime(); next();
  }
  function next(){
    cur.i++; cur.t = 0; cur.still = 0; cur.left = null; cur.warned = false;
    const s = step(); if (!s) return pass();
    if (s.t === 'say'){ cur.dur = Math.max(2.6, (s.hi.length + s.en.length) * .03); say(s.who, s.hi, s.en, cur.dur * 1000); return; }
    if (s.t === 'heat'){ Roam.wanted(s.n); return next(); }
    if (s.t === 'steal'){ cur.target = null; cur.retry = 0; return; }
    if (s.t === 'go'){ cur.goal = cur.lastGoal = where(s); cur.left = s.time || null; Roam.setGoal(cur.goal.x, cur.goal.z); }
  }
  function where(s){
    if (s.to === 'spot') return cur.spots[s.key] || (cur.spots[s.key] = Roam.spot(player.x, player.z, s.lo * P, s.hi * P));
    if (s.to === 'metro'){
      let best = null, bd = Infinity;
      for (const st of METRO_STATIONS){ const d = Math.hypot(st.rent.x - player.x, st.rent.z - player.z); if (d > 150 && d < bd){ bd = d; best = st; } }
      best = best || METRO_STATIONS[0]; return { x:best.rent.x, z:best.rent.z };
    }
    const p = Roam.place(s.to); return { x:p.x, z:p.z };
  }
  function spawnTarget(s){
    const c = addTraffic(s.spec); if (!c) return;
    c.story = true; cur.target = c;
    if (!mark){ mark = new THREE.Mesh(new THREE.ConeGeometry(.45, .9, 4), new THREE.MeshBasicMaterial({ color:0xffd23f, toneMapped:false })); mark.rotation.x = Math.PI; }
    mark.position.set(0, 3.2, 0); c.mesh.add(mark);
  }
  function unmark(){ if (cur && cur.target && mark) cur.target.mesh.remove(mark); if (cur) cur.target = null; }
  function update(dt){
    const s = step(); if (!s) return;
    cur.t += dt;
    if (s.t === 'say'){ if (cur.t >= cur.dur) next(); return; }
    if (s.t === 'lose'){ if (cur.t > 1 && Roam.heat() === 0) next(); return; }
    if (s.t === 'steal'){
      const c = cur.target;
      if (!c){ cur.retry -= dt; if (cur.retry <= 0){ cur.retry = 2; spawnTarget(s); } return; }
      if (traffic.includes(c)){
        mark.position.y = 3.2 + Math.sin(worldT * 4) * .25;
        cur.gT = (cur.gT || 0) - dt; if (cur.gT <= 0){ cur.gT = 1; Roam.setGoal(c.x, c.z); }
        return;
      }
      // gone from the traffic: either you took it, or something else cleared it off the road (then another turns up)
      if (!Foot.on && Math.hypot(player.x - c.x, player.z - c.z) < 6){ cur.target = null; Roam.setGoal(null); if (s.heat) Roam.wanted(s.heat); return next(); }
      cur.target = null; cur.retry = 1; return;
    }
    if (s.t === 'go' || s.t === 'wait'){
      if (cur.left != null){ cur.left -= dt; if (cur.left <= 0) return fail('Too late!'); }
      const g = cur.lastGoal, d = Math.hypot(player.x - g.x, player.z - g.z), still = !Foot.on && Math.abs(player.v) < 1.2;
      if (s.t === 'wait'){
        if (d < 9 && still){ cur.still += dt; cur.warned = false; }
        else if (cur.still > 0 && !cur.warned){ cur.warned = true; toast('Stay here with the car!', 'bad', 1400); }
        if (cur.still >= s.secs) next();
        return;
      }
      if (d < 7 && still){
        if (s.clean && Roam.heat() > 0){ if (!cur.warned){ cur.warned = true; toast('Lose the police first!', 'bad', 2000); } return; }
        cur.still += dt;
        if (cur.still >= .8){ if (s.hand && !Foot.handOver('export')) return; Roam.setGoal(null); Sound.chime(); next(); }
      } else cur.still = 0;
    }
  }
  function pass(){
    const m = cur.m, n = cur.n; cur = null; Roam.setGoal(null);
    Roam.rs().story = n + 1; save.coins += m.pay; Roam.rs().earned += m.pay; persist(); Sound.chime(); cam.shake = .2;
    toast(`MISSION PASSED · ${m.name} · +${money(m.pay)}`, 'good', 3400);
    if (n + 1 >= M.length){ ach('story'); setTimeout(() => showRj(['Breaking news: Inspector Chautala suspended after his diary reached the Rang Nagar Times!', '']), 3800); }
    Roam.breather(60); Roam.storyIn(45);   // the next mission rings in a little while
  }
  function fail(why){
    if (!cur) return; const m = cur.m; unmark(); cur = null; Roam.setGoal(null);
    toast(`Mission failed: ${m.name}. ${why || ''} They'll call again soon`, 'bad', 3000); Roam.storyIn(40);
  }
  function reset(){ unmark(); cur = null; }
  // the places this mission drives you to: their usual panels stay shut until it's over
  function holds(id){ return !!cur && cur.m.steps.some(s => s.to === id); }
  function hud(){
    const s = step(); let t = cur.m.name + ' · ';
    if (!s || s.t === 'say' || s.t === 'heat') t += cur.m.en;
    else if (s.t === 'steal') t += s.label + (cur.target ? ` · ${Math.round(Math.hypot(cur.target.x - player.x, cur.target.z - player.z))} m` : '');
    else if (s.t === 'lose') t += s.label;
    else if (s.t === 'wait') t += `${s.label} · ${Math.max(0, Math.ceil(s.secs - cur.still))}s`;
    else t += (s.clean && Roam.heat() ? 'Lose the police first, then: ' : '') + s.label + ` · ${Math.round(Math.hypot(cur.goal.x - player.x, cur.goal.z - player.z))} m`;
    $('mObj').textContent = t;
    const timed = cur.left != null; $('timer').classList.toggle('hidden', !timed);
    if (timed){ $('timer').textContent = fmt(Math.max(0, cur.left)); $('timer').classList.toggle('low', cur.left < 15); }
  }
  function drawMap(c){
    const o = cur && cur.target; if (!o) return;
    c.save(); c.translate(o.x, o.z); c.rotate(Math.PI / 4); c.fillStyle = Math.floor(worldT * 3) % 2 ? '#ffd23f' : '#fff3b0'; c.fillRect(-5, -5, 10, 10); c.restore();
  }
  return { next:nextUp, active:() => !!cur, start, update, fail, reset, holds, hud, drawMap, menuLine, done, count:M.length, _cur:() => cur };
})();