'use strict';
// Metro Drive · Bus radio: two original tunes and songs loaded from the device.
// ---------------- radio: two original tunes + the player's own files ----------------
function shapeCurve(k){ const a = new Float32Array(256); for (let i = 0; i < 256; i++){ const x = i / 127.5 - 1; a[i] = Math.tanh(k * x); } return a; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const SONGS = [
  { name:'Purani Yaadein', note:'Original · harmonium', bpm:88, lead:'harm',
    mel:[[69,1],[71,.5],[69,.5],[67,1],[66,1],[64,1],[66,.5],[67,.5],[69,2],[74,1],[72,.5],[71,.5],[69,1],[67,1],[66,1],[67,.5],[66,.5],[64,2],
         [69,.5],[71,.5],[72,1],[71,.5],[69,.5],[67,1],[66,.5],[67,.5],[69,1],[67,.5],[66,.5],[64,1],[62,1],[64,.5],[66,.5],[67,1],[64,1],[62,3],[0,1]],
    bass:[50,45,43,45,43,45,50,50], chords:[[62,0],[57,0],[55,0],[57,0],[55,0],[57,0],[62,0],[62,0]], drum:['B','t','T','B','t','T','T','t'] },
  { name:'Highway Wala Pyaar', note:'Original · bansuri', bpm:104, lead:'flute',
    mel:[[67,.5],[70,.5],[72,1],[74,1],[72,.5],[70,.5],[72,1],[70,.5],[68,.5],[67,2],[65,.5],[67,.5],[68,1],[70,1],[68,.5],[67,.5],[68,1],[67,.5],[65,.5],[67,2],
         [74,1],[75,.5],[74,.5],[72,1],[70,1],[72,1],[74,.5],[72,.5],[70,1],[68,1],[67,.5],[68,.5],[70,1],[68,.5],[67,.5],[65,1],[67,3],[0,1]],
    bass:[43,39,41,43,46,41,39,43], chords:[[55,1],[51,0],[53,0],[55,1],[58,0],[53,0],[51,0],[55,1]], drum:['B','t','t','T','t','B','T','t'] },
];
let DRUM_NOISE = null;
function playNote(c, dest, inst, m, t, dur, vol){
  const f = mtof(m), g = c.createGain(); g.connect(dest); g.gain.setValueAtTime(0, t);
  if (inst === 'harm' || inst === 'pad'){
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = inst === 'pad' ? 1100 : 2300; lp.connect(g);
    for (const [det, type, mul] of [[-.004, 'sawtooth', 1], [.004, 'sawtooth', 1], [0, 'square', .5]]){ const o = c.createOscillator(); o.type = type; o.frequency.value = f * (1 + det) * mul; o.connect(lp); o.start(t); o.stop(t + dur + .2); }
    g.gain.linearRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + Math.max(.06, dur - .05)); g.gain.linearRampToValueAtTime(0, t + dur + .12);
  } else if (inst === 'flute'){
    const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(); o.type = 'triangle'; o.frequency.value = f; v.frequency.value = 5.4; vg.gain.value = f * .007;
    v.connect(vg); vg.connect(o.frequency); o.connect(g); o.start(t); v.start(t); o.stop(t + dur + .2); v.stop(t + dur + .2);
    g.gain.linearRampToValueAtTime(vol, t + .07); g.gain.setValueAtTime(vol * .9, t + Math.max(.08, dur - .06)); g.gain.linearRampToValueAtTime(0, t + dur + .14);
  } else {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + dur + .1);
    g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  }
}
function drum(c, dest, type, t){
  if (type === 'B'){
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + .18);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(dest); o.start(t); o.stop(t + .32); return;
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = DRUM_NOISE || (DRUM_NOISE = Sound.noise(.2));
  f.type = 'bandpass'; f.frequency.value = type === 'T' ? 1900 : 3300; f.Q.value = 2.5;
  g.gain.setValueAtTime(type === 'T' ? .32 : .14, t); g.gain.exponentialRampToValueAtTime(.001, t + (type === 'T' ? .12 : .06));
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + .15);
  if (type === 'T'){ const o = c.createOscillator(), g2 = c.createGain(); o.frequency.value = 420; g2.gain.setValueAtTime(.18, t); g2.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g2); g2.connect(dest); o.start(t); o.stop(t + .12); }
}
function startSeq(song, dest){
  const c = Sound.ctx, bd = 60 / song.bpm; let mt = c.currentTime + .15, st = mt, mi = 0, step = 0;
  const tick = () => {
    const ahead = c.currentTime + .5;
    while (mt < ahead){ const [m, b] = song.mel[mi % song.mel.length]; if (m) playNote(c, dest, song.lead, m, mt, b * bd * .92, song.lead === 'flute' ? .2 : .12); mt += b * bd; mi++; }
    while (st < ahead){
      const sIdx = step % 8, bar = Math.floor(step / 8) % song.bass.length;
      if (sIdx === 0){ playNote(c, dest, 'bass', song.bass[bar], st, bd * 1.6, .32); const [root, minor] = song.chords[bar]; for (const iv of [0, minor ? 3 : 4, 7]) playNote(c, dest, 'pad', root + iv, st, bd * 3.8, .03); }
      if (sIdx === 4) playNote(c, dest, 'bass', song.bass[bar] + 7, st, bd * 1.4, .26);
      const d = song.drum[sIdx]; if (d && d !== '-') drum(c, dest, d, st);
      st += bd / 2; step++;
    }
  };
  tick(); return setInterval(tick, 120);
}
const escHtml = t => String(t).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const Radio = {
  inp:null, outG:null, crackle:null, cur:-1, timer:null, src:null, ducked:false,
  list:SONGS.map(sg => ({ name:sg.name, sub:sg.note, song:sg })),
  setup(){
    Sound.init(); const c = Sound.ctx; if (!c) return false; if (this.inp) return true;
    this.inp = c.createGain(); const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper();
    hp.type = 'highpass'; hp.frequency.value = 300; lp.type = 'lowpass'; lp.frequency.value = 3600; sh.curve = shapeCurve(1.8);
    this.outG = c.createGain(); this.outG.gain.value = 0;
    this.inp.connect(hp); hp.connect(lp); lp.connect(sh); sh.connect(this.outG); this.outG.connect(c.destination);
    const n = c.createBufferSource(), nf = c.createBiquadFilter(); n.buffer = Sound.noise(2); n.loop = true; nf.type = 'highpass'; nf.frequency.value = 2500;
    this.crackle = c.createGain(); this.crackle.gain.value = 0; n.connect(nf); nf.connect(this.crackle); this.crackle.connect(this.outG); n.start();
    return true;
  },
  level(){ return Sound.on && !this.ducked ? .5 : 0; },
  play(i){
    if (!this.setup()) return; this.stop(true); const it = this.list[i]; if (!it) return; this.cur = i; const c = Sound.ctx;
    if (it.buf){ const sNode = c.createBufferSource(); sNode.buffer = it.buf; sNode.loop = true; sNode.connect(this.inp); sNode.start(); this.src = sNode; }
    else this.timer = startSeq(it.song, this.inp);
    this.outG.gain.setTargetAtTime(this.level(), c.currentTime, .1); this.crackle.gain.value = .004;
    renderRadio(); toast('Radio: ' + it.name, 'info', 1500);
  },
  stop(keep){
    if (this.timer){ clearInterval(this.timer); this.timer = null; }
    if (this.src){ try { this.src.stop(); } catch(e) {} this.src = null; }
    if (this.crackle) this.crackle.gain.value = 0;
    if (!keep){ this.cur = -1; renderRadio(); }
  },
  duck(on){ this.ducked = on; if (this.outG) this.outG.gain.setTargetAtTime(this.level(), Sound.ctx.currentTime, .1); },
  async add(files){
    if (!this.setup()) return;
    for (const f of files){
      try { const buf = await Sound.ctx.decodeAudioData(await f.arrayBuffer()); this.list.push({ name:f.name.replace(/\.[^.]+$/, ''), sub:'From this device', buf }); }
      catch(e){ toast("Couldn't play " + f.name, 'bad', 1600); }
    }
    renderRadio(); if (this.cur < 0 && this.list.length > SONGS.length) this.play(this.list.length - 1);
  },
};
function renderRadio(){
  $('rList').innerHTML = Radio.list.map((it, k) => `<button data-k="${k}" class="${k === Radio.cur ? 'on' : ''}">${escHtml(it.name)} <small>· ${escHtml(it.sub)}</small></button>`).join('');
  $('rNow').textContent = Radio.cur >= 0 ? Radio.list[Radio.cur].name : 'Off';
}
