'use strict';
// Metro Drive · Synthesised audio: engines, horns, crashes, whistles.
// =====================================================================
// audio
// =====================================================================
const Sound = {
  ctx:null, on:true, eng:null, loops:null, rainLevel:0,
  init(){
    if (this.ctx){ if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(ctx.destination); o.start();
      this.eng = { o, f, g, type:'sawtooth' };
      const buf = this.noise(2.5), mk = (type, freq, q) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gn = ctx.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = freq; fl.Q.value = q; gn.gain.value = 0; s.connect(fl); fl.connect(gn); gn.connect(ctx.destination); s.start(); return gn; };
      this.loops = { rain:mk('bandpass', 1300, .5), skid:mk('bandpass', 2400, 5) };
      const lfo = ctx.createOscillator(), body = ctx.createOscillator(), bf = ctx.createBiquadFilter(), am = ctx.createGain(), depth = ctx.createGain(), sh = ctx.createWaveShaper(), pg = ctx.createGain();
      lfo.type = 'square'; lfo.frequency.value = 12; body.type = 'sawtooth'; body.frequency.value = 50; bf.type = 'lowpass'; bf.frequency.value = 700;
      am.gain.value = .5; depth.gain.value = .5; sh.curve = shapeCurve(2.5); pg.gain.value = 0;
      lfo.connect(depth); depth.connect(am.gain); body.connect(bf); bf.connect(am); am.connect(sh); sh.connect(pg); pg.connect(ctx.destination);
      const rn = ctx.createBufferSource(), rf = ctx.createBiquadFilter(), ram = ctx.createGain(), rdepth = ctx.createGain();
      rn.buffer = buf; rn.loop = true; rf.type = 'bandpass'; rf.frequency.value = 2800; rf.Q.value = 2.5; ram.gain.value = 0; rdepth.gain.value = 0;
      lfo.connect(rdepth); rdepth.connect(ram.gain); rn.connect(rf); rf.connect(ram); ram.connect(pg);
      lfo.start(); body.start(); rn.start();
      this.pulse = { lfo, body, bf, pg, ram, rdepth };
      // tyre squeal for skids and drifts: two slightly out-of-tune tones, wobbled fast, through a band filter,
      // over the hiss of the skid loop. Louder and higher the harder the tyres slide.
      { const sq = ctx.createGain(), bp = ctx.createBiquadFilter(), wob = ctx.createOscillator(), wd = ctx.createGain(), t1 = ctx.createOscillator(), t2 = ctx.createOscillator();
        bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 3; sq.gain.value = 0;
        t1.type = 'triangle'; t2.type = 'triangle'; t1.frequency.value = 1000; t2.frequency.value = 1330;
        wob.type = 'sine'; wob.frequency.value = 23; wd.gain.value = 38; wob.connect(wd); wd.connect(t1.frequency); wd.connect(t2.frequency);
        t1.connect(bp); t2.connect(bp); bp.connect(sq); sq.connect(ctx.destination);
        const rb = ctx.createBufferSource(), rlp = ctx.createBiquadFilter(), rg = ctx.createGain();   // low scrub rumble
        rb.buffer = buf; rb.loop = true; rlp.type = 'lowpass'; rlp.frequency.value = 420; rg.gain.value = 0; rb.connect(rlp); rlp.connect(rg); rg.connect(ctx.destination);
        t1.start(); t2.start(); wob.start(); rb.start();
        this.squeal = { sq, bp, t1, t2, wob, rg }; }
      this.setRain(this.rainLevel);
    } catch(e){ this.ctx = null; }
  },
  noise(sec){ const ctx = this.ctx, len = ctx.sampleRate * sec | 0, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1; return b; },
  setRain(a){ this.rainLevel = a; if (this.loops) this.loops.rain.gain.setTargetAtTime(this.on ? .05 * a : 0, this.ctx.currentTime, .4); },
  skid(a){
    if (!this.loops) return;
    const t = this.ctx.currentTime, on = this.on && a > .04, k = on ? a : 0, Q = this.squeal;
    this.loops.skid.gain.setTargetAtTime(on ? .07 * a : 0, t, .05);
    if (!Q) return;
    // a light slide chirps, a full drift screams; the pitch climbs and wanders a little so it never sounds like a beep
    const f = 880 + 420 * k + Math.sin(t * 3.1) * 35;
    Q.sq.gain.setTargetAtTime(.032 * Math.pow(k, 1.3), t, .06);
    Q.t1.frequency.setTargetAtTime(f, t, .08); Q.t2.frequency.setTargetAtTime(f * 1.33, t, .08);
    Q.bp.frequency.setTargetAtTime(f * 1.15, t, .1); Q.wob.frequency.setTargetAtTime(18 + 10 * k, t, .1);
    Q.rg.gain.setTargetAtTime(.05 * k, t, .08);
  },
  engine(rpm, gas, active, kind){
    if (!this.ctx) return; const t = this.ctx.currentTime, e = this.eng, on = this.on && active, ev = kind === 'ev';
    const smooth = kind === 'car' || kind === 'rusty' || ev, type = ev ? 'sine' : 'sawtooth';
    if (e.type !== type){ e.o.type = type; e.type = type; }
    e.g.gain.setTargetAtTime(on && smooth ? (ev ? .018 + gas * .02 : .03 + gas * .03) : 0, t, .1);
    e.o.frequency.setTargetAtTime(ev ? 140 + rpm / 9 : 28 + rpm / 52, t, .06);
    e.f.frequency.setTargetAtTime(ev ? 2400 : 280 + gas * 700, t, .1);
    const P = this.pulse; if (!P) return;
    const cfg = { auto:[8 + rpm / 170, 4.2, 700 + gas * 1100, .055 + gas * .03, .05], bike:[6.5 + rpm / 210, 3, 300 + gas * 500, .08 + gas * .04, .012], bus:[10 + rpm / 160, 2.2, 240 + gas * 260, .07 + gas * .03, .03], rusty:[5 + rpm / 120, 2, 320, .02, .06] }[kind];
    if (!cfg || !on){ P.pg.gain.setTargetAtTime(0, t, .08); return; }
    const [f, mul, cut, vol, rat] = cfg;
    P.lfo.frequency.setTargetAtTime(f, t, .05); P.body.frequency.setTargetAtTime(f * mul, t, .05); P.bf.frequency.setTargetAtTime(cut, t, .08);
    P.pg.gain.setTargetAtTime(vol, t, .08); P.ram.gain.setTargetAtTime(rat, t, .1); P.rdepth.gain.setTargetAtTime(rat, t, .1);
  },
  tone(freq, dur, type, vol, delay){
    if (!this.ctx || !this.on) return; const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + .05);
  },
  burst(sec, freq, vol, curve){
    if (!this.ctx || !this.on) return; const ctx = this.ctx, len = ctx.sampleRate * sec | 0, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, curve);
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.value = vol; s.buffer = buf; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
  },
  crash(p){ this.burst(.35, 900, clamp(p / 10, .15, .6), 2.5); },
  thunder(){ this.burst(2.8, 160, .55, 1.4); },
  chime(){ [660, 880, 1320].forEach((f, k) => this.tone(f, .3, 'triangle', .12, k * .09)); },
  fail(){ [392, 330, 262].forEach((f, k) => this.tone(f, .35, 'square', .06, k * .14)); },
  horn(){ const k = player.kind; if (k && k !== 'car'){ this.honk(k, 1.4); return; } this.tone(415, .4, 'square', .05); this.tone(523, .4, 'square', .04); },
  honk(kind, vol){
    if (!this.ctx || !this.on) return; vol = vol ?? 1;
    if (kind === 'bike'){ this.tone(980, .12, 'square', .03 * vol); this.tone(980, .12, 'square', .03 * vol, .16); }
    else if (kind === 'auto'){ this.tone(760, .1, 'square', .04 * vol); this.tone(820, .1, 'square', .04 * vol, .13); this.tone(760, .16, 'square', .04 * vol, .26); }
    else if (kind === 'bus' || kind === 'truck'){ this.tone(196, .7, 'sawtooth', .05 * vol); this.tone(247, .7, 'sawtooth', .04 * vol); this.tone(294, .7, 'sawtooth', .03 * vol); }
    else { this.tone(415, .35, 'square', .035 * vol); this.tone(523, .35, 'square', .03 * vol); }
  },
  beep(hi){ this.tone(hi ? 880 : 520, .15, 'sine', .12); },
  whistle(){
    if (!this.ctx || !this.on) return; const c = this.ctx;
    [0, .55].forEach(d => {
      const t = c.currentTime + d, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = 2900; lfo.frequency.value = 28; lg.gain.value = 180; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .02); g.gain.setValueAtTime(.08, t + .38); g.gain.linearRampToValueAtTime(0, t + .45);
      o.connect(g); g.connect(c.destination); o.start(t); lfo.start(t); o.stop(t + .5); lfo.stop(t + .5);
    });
  },
};

