/* ═══════════════════════════════════════════════════════════
   STRAY: NEON EXODUS — procedural audio
   Ambience, music and every sound effect are synthesized live
   with the Web Audio API. No audio files are loaded.
   ═══════════════════════════════════════════════════════════ */

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.muted = false;
    this.masterVol = 0.78;
    this.musicTimer = null;
    this.nextStepTime = 0;
    this.stepIndex = 0;
    this.intensity = 0;
    this._noiseBuffer = null;
    this._meowCount = 0;
  }

  init() {
    if (this.started) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) { return; }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.masterVol;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.008; comp.release.value = 0.25;
    this.master.connect(comp); comp.connect(ctx.destination);

    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.5; this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.72; this.sfxBus.connect(this.master);
    this.ambBus = ctx.createGain(); this.ambBus.gain.value = 0.62; this.ambBus.connect(this.master);

    // reverb-ish feedback delay for music & bells
    this.delay = ctx.createDelay(1.2); this.delay.delayTime.value = 0.42;
    this.delayFb = ctx.createGain(); this.delayFb.gain.value = 0.34;
    this.delayFilter = ctx.createBiquadFilter(); this.delayFilter.type = 'lowpass'; this.delayFilter.frequency.value = 2200;
    this.delay.wet = ctx.createGain(); this.delay.wet.gain.value = 0.3;
    this.delay.connect(this.delayFilter); this.delayFilter.connect(this.delayFb); this.delayFb.connect(this.delay);
    this.delayFilter.connect(this.delay.wet); this.delay.wet.connect(this.master);

    // noise buffer
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuffer = buf;
    // brown noise buffer
    const bbuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const bd = bbuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; bd[i] = last * 3.5; }
    this._brownBuffer = bbuf;

    this._startAmbience();
    this.started = true;
    this.nextStepTime = ctx.currentTime + 0.4;
    this.musicTimer = setInterval(() => this._scheduleMusic(), 100);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
    });
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(m ? 0 : this.masterVol, t, 0.06);
  }

  _startAmbience() {
    const ctx = this.ctx;
    const loop = (buffer, filterType, freq, q, gainVal) => {
      const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = gainVal;
      src.connect(f); f.connect(g); g.connect(this.ambBus); src.start();
      return { src, f, g };
    };
    // rain hiss with slow modulation
    const rain = loop(this._noiseBuffer, 'bandpass', 2600, 0.55, 0.055);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 0.016; lfo.connect(lg); lg.connect(rain.g.gain); lfo.start();
    const rainHi = loop(this._noiseBuffer, 'highpass', 6200, 0.3, 0.012);
    // low city rumble
    const rumble = loop(this._brownBuffer, 'lowpass', 130, 0.7, 0.17);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.045;
    const lg2 = ctx.createGain(); lg2.gain.value = 0.05; lfo2.connect(lg2); lg2.connect(rumble.g.gain); lfo2.start();
    // faint electrical hum
    const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 55;
    const hg = ctx.createGain(); hg.gain.value = 0.022; hum.connect(hg); hg.connect(this.ambBus); hum.start();
    const hum2 = ctx.createOscillator(); hum2.type = 'triangle'; hum2.frequency.value = 110.4;
    const hg2 = ctx.createGain(); hg2.gain.value = 0.005; hum2.connect(hg2); hg2.connect(this.ambBus); hum2.start();
    // pad drones
    const padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 340; padFilter.Q.value = 0.6;
    const padGain = ctx.createGain(); padGain.gain.value = 0.03; padFilter.connect(padGain); padGain.connect(this.ambBus);
    [NOTE(38) * 0.5, NOTE(38), NOTE(45), NOTE(50) * 0.5].forEach((fq, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'triangle'; o.frequency.value = fq; o.detune.value = i * 5 - 6;
      const g = ctx.createGain(); g.gain.value = i === 0 ? 0.3 : 0.15; o.connect(g); g.connect(padFilter); o.start();
    });
    const plfo = ctx.createOscillator(); plfo.frequency.value = 0.06; const plg = ctx.createGain(); plg.gain.value = 120; plfo.connect(plg); plg.connect(padFilter.frequency); plfo.start();
  }

  /* ───────── music sequencer ───────── */
  _scheduleMusic() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const stepDur = 0.26; // eighth-ish at ~72bpm shuffled
    while (this.nextStepTime < this.ctx.currentTime + 0.28) {
      this._scheduleStep(this.stepIndex, this.nextStepTime, stepDur);
      this.stepIndex++;
      this.nextStepTime += stepDur;
    }
  }

  _scheduleStep(step, t, stepDur) {
    const ctx = this.ctx;
    // 32-step loop = 4 bars of 8 steps
    const bar = Math.floor(step / 8) % 4;
    const s = step % 8;
    const chords = [
      [50, 53, 57, 64, 60],   // Dm(add9)
      [46, 50, 53, 57, 62],   // Bbmaj7
      [43, 46, 50, 53, 57],   // Gm9
      [45, 52, 55, 60, 57],   // A7sus / Asus
    ];
    const roots = [38, 34, 31, 33];
    const chord = chords[bar];
    const beat = stepDur;

    // pad on bar start
    if (s === 0) {
      chord.forEach((n, i) => {
        this._pad(NOTE(n), t, beat * 8.6, 0.032 + (i === 0 ? 0.018 : 0), i % 2 ? 'sawtooth' : 'triangle', 780 + i * 130);
      });
      // bass
      this._bass(NOTE(roots[bar]), t, beat * 3.6, 0.2);
      this._bass(NOTE(roots[bar]), t + beat * 4, beat * 2.0, 0.14);
      if (this.intensity > 0) this._bass(NOTE(roots[bar] + 12), t + beat * 6.5, beat * 1.2, 0.09);
    }
    if (s === 4) this._bass(NOTE(roots[bar] + 7), t, beat * 1.8, 0.1);

    // arpeggio pluck pattern
    const arpPattern = [0, 2, 3, 1, 4, 2, 3, 1];
    if (s !== 3 || bar % 2 === 0) {
      const n = chord[arpPattern[s] % chord.length] + 12;
      this._pluck(NOTE(n), t, 0.075, 0.5, s % 2 === 0 ? 'triangle' : 'sine');
      if (this.intensity > 0 && s % 2 === 1 && bar % 2 === 1) this._pluck(NOTE(chord[(arpPattern[s] + 2) % chord.length] + 24), t + beat * 0.5, 0.03, 0.35, 'sine');
    }

    // sparse melody every other bar
    const melodies = [
      { 0: 74, 2: 77, 5: 72 }, { 0: 69, 3: 74, 6: 72 }, { 1: 70, 4: 74, 6: 77 }, { 0: 69, 2: 72, 5: 76 },
    ];
    if (bar % 2 === 0 && melodies[Math.floor(bar / 2) % 2][s]) {
      this._pluck(NOTE(melodies[Math.floor(bar / 2) % 2][s]), t, 0.085, 1.1, 'sine', 0.55);
    }
    // soft shaker / hat texture
    if (this.intensity > 0 && s % 2 === 0) this._hat(t, s % 4 === 0 ? 0.027 : 0.015);
  }

  _pad(freq, t, dur, gainVal, type = 'sawtooth', cutoff = 850) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = (Math.random() - 0.5) * 9;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 1.003;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.9);
    g.gain.setValueAtTime(gainVal, t + dur - 1.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.musicBus); g.connect(this.delay);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  _bass(freq, t, dur, gainVal) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(360, t); f.frequency.exponentialRampToValueAtTime(130, t + dur); f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gainVal, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(f); o.connect(f); f.connect(g); g.connect(this.musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  _pluck(freq, t, gainVal, dur, type = 'triangle', delaySend = 0.3) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.001;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gainVal, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.16; o2.connect(g2); g2.connect(g);
    o.connect(g); g.connect(this.musicBus);
    if (delaySend > 0) { const dg = ctx.createGain(); dg.gain.value = delaySend; g.connect(dg); dg.connect(this.delay); }
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  _hat(t, gainVal) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
    const g = ctx.createGain(); g.gain.setValueAtTime(gainVal, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    src.connect(f); f.connect(g); g.connect(this.musicBus);
    src.start(t, Math.random() * 1.5, 0.06);
  }

  setIntensity(v) { this.intensity = v; }

  /* ───────── sfx helpers ───────── */
  _tone({ freq, freqEnd = null, type = 'sine', dur = 0.2, gain = 0.15, attack = 0.008, when = 0, bus = null, filter = null, detune = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.value = detune;
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter(); f.type = filter.type || 'lowpass'; f.frequency.setValueAtTime(filter.freq || 1000, t); f.Q.value = filter.q ?? 0.8;
      if (filter.freqEnd) f.frequency.exponentialRampToValueAtTime(filter.freqEnd, t + dur);
      o.connect(f); node = f;
    }
    node.connect(g); g.connect(bus || this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _noise({ dur = 0.2, gain = 0.1, type = 'bandpass', freq = 1000, freqEnd = null, q = 1, when = 0, attack = 0.01, bus = null }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur); f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus || this.sfxBus);
    src.start(t, Math.random() * 1.2, dur + 0.08);
  }

  meow() {
    if (!this.ctx) return;
    this._meowCount++;
    const ctx = this.ctx, t = ctx.currentTime + 0.01;
    const base = 590 + (Math.random() - 0.5) * 110;
    const dur = 0.54 + Math.random() * 0.08;
    const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(this.sfxBus);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.3, t + 0.05);
    out.gain.linearRampToValueAtTime(0.24, t + 0.18);
    out.gain.linearRampToValueAtTime(0.0001, t + dur);
    const form1 = ctx.createBiquadFilter(); form1.type = 'bandpass'; form1.frequency.setValueAtTime(820, t); form1.frequency.linearRampToValueAtTime(1700, t + 0.18); form1.frequency.linearRampToValueAtTime(900, t + dur); form1.Q.value = 2.2;
    const form2 = ctx.createBiquadFilter(); form2.type = 'bandpass'; form2.frequency.setValueAtTime(2100, t); form2.frequency.linearRampToValueAtTime(2900, t + 0.2); form2.frequency.linearRampToValueAtTime(1600, t + dur); form2.Q.value = 3;
    form1.connect(out); form2.connect(out);
    const mk = (type, mult, gainVal, detune = 0) => {
      const o = ctx.createOscillator(); o.type = type; o.detune.value = detune;
      o.frequency.setValueAtTime(base * 0.82 * mult, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.32 * mult, t + 0.12);
      o.frequency.exponentialRampToValueAtTime(base * 1.12 * mult, t + 0.24);
      o.frequency.exponentialRampToValueAtTime(base * 0.7 * mult, t + dur);
      const vib = ctx.createOscillator(); vib.frequency.value = 19 + Math.random() * 5;
      const vg = ctx.createGain(); vg.gain.value = 7 * mult; vib.connect(vg); vg.connect(o.frequency); vib.start(t); vib.stop(t + dur + 0.05);
      const g = ctx.createGain(); g.gain.value = gainVal; o.connect(g); g.connect(form1); g.connect(form2);
      o.start(t); o.stop(t + dur + 0.05);
    };
    mk('sawtooth', 1, 0.26, -4); mk('triangle', 1, 0.35, 3); mk('sine', 0.5, 0.3, 0);
    this._noise({ dur: 0.2, gain: 0.018, freq: 1500, freqEnd: 700, q: 1.4 });
  }

  jump() {
    this._tone({ freq: 250, freqEnd: 620, type: 'sine', dur: 0.17, gain: 0.08 });
    this._noise({ dur: 0.12, gain: 0.025, type: 'highpass', freq: 1500 });
  }
  land(soft = false) {
    this._tone({ freq: soft ? 95 : 135, freqEnd: 52, type: 'sine', dur: 0.13, gain: soft ? 0.12 : 0.2 });
    this._noise({ dur: 0.07, gain: 0.05, type: 'lowpass', freq: 700 });
  }
  step(i = 0) {
    if (!this.ctx) return;
    const pitch = 360 + (i % 4) * 55 + Math.random() * 60;
    this._noise({ dur: 0.045, gain: 0.022, type: 'bandpass', freq: pitch, q: 2.2, attack: 0.003 });
  }
  interact() {
    this._tone({ freq: 660, type: 'triangle', dur: 0.1, gain: 0.09 });
    this._tone({ freq: 990, type: 'sine', dur: 0.14, gain: 0.08, when: 0.07 });
  }
  deny() {
    this._tone({ freq: 190, type: 'square', dur: 0.12, gain: 0.045, filter: { type: 'lowpass', freq: 700 } });
    this._tone({ freq: 150, type: 'square', dur: 0.16, gain: 0.04, when: 0.11, filter: { type: 'lowpass', freq: 600 } });
  }
  blip(pitch = 1) {
    if (!this.ctx) return;
    this._tone({ freq: 540 * pitch + Math.random() * 160, type: 'triangle', dur: 0.045, gain: 0.022, attack: 0.004 });
  }
  collectCore() {
    if (!this.ctx) return;
    [84, 88, 91, 96, 100].forEach((n, i) => {
      this._tone({ freq: NOTE(n), type: 'triangle', dur: 0.5, gain: 0.11, when: i * 0.075 });
      this._tone({ freq: NOTE(n) * 2, type: 'sine', dur: 0.3, gain: 0.04, when: i * 0.075 });
    });
    this._noise({ dur: 0.6, gain: 0.04, type: 'highpass', freq: 4200, attack: 0.04 });
  }
  memory() {
    [78, 85, 81, 90].forEach((n, i) => this._tone({ freq: NOTE(n), type: 'sine', dur: 0.8, gain: 0.085, when: i * 0.11, attack: 0.015 }));
    this._noise({ dur: 0.7, gain: 0.025, type: 'bandpass', freq: 3200, freqEnd: 6000, q: 2, attack: 0.08 });
  }
  terminalBoot() {
    if (!this.ctx) return;
    this._tone({ freq: 70, freqEnd: 280, type: 'sawtooth', dur: 0.7, gain: 0.07, filter: { type: 'lowpass', freq: 300, freqEnd: 1400 } });
    [62, 69, 74, 81].forEach((n, i) => this._tone({ freq: NOTE(n), type: 'triangle', dur: 0.5, gain: 0.075, when: 0.25 + i * 0.09 }));
    this._noise({ dur: 0.5, gain: 0.04, type: 'highpass', freq: 3000, attack: 0.12 });
  }
  liftOpen() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    // deep mechanical rumble
    const src = ctx.createBufferSource(); src.buffer = this._brownBuffer; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(90, ctx.currentTime); f.frequency.linearRampToValueAtTime(360, ctx.currentTime + 2.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.linearRampToValueAtTime(0.26, ctx.currentTime + 0.4); g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 3.0);
    src.connect(f); f.connect(g); g.connect(this.sfxBus); src.start(); src.stop(ctx.currentTime + 3.1);
    this._noise({ dur: 1.2, gain: 0.075, type: 'bandpass', freq: 2200, freqEnd: 700, q: 0.7, attack: 0.2 });
    [62, 66, 69, 74, 78].forEach((n, i) => {
      this._tone({ freq: NOTE(n), type: 'triangle', dur: 2.6, gain: 0.07, when: 0.9 + i * 0.13, attack: 0.3 });
      this._tone({ freq: NOTE(n) * 2, type: 'sine', dur: 1.8, gain: 0.03, when: 0.9 + i * 0.13, attack: 0.25 });
    });
    this._tone({ freq: 58, freqEnd: 48, type: 'sine', dur: 2.2, gain: 0.22, attack: 0.2, when: 0.5 });
  }
  endingSwell() {
    if (!this.ctx) return;
    [50, 57, 62, 66, 69, 74].forEach((n, i) => {
      this._tone({ freq: NOTE(n), type: 'triangle', dur: 5.5, gain: 0.07, when: i * 0.12, attack: 0.7 });
      this._tone({ freq: NOTE(n) * 1.004, type: 'sine', dur: 5.0, gain: 0.04, when: i * 0.12 + 0.1, attack: 0.6 });
    });
    this._noise({ dur: 5.0, gain: 0.025, type: 'bandpass', freq: 1800, freqEnd: 6500, q: 0.7, attack: 1.2 });
  }
  droneBeep() {
    this._tone({ freq: 880, type: 'sine', dur: 0.08, gain: 0.06 });
    this._tone({ freq: 1320, type: 'sine', dur: 0.12, gain: 0.06, when: 0.09 });
  }
  whoosh() { this._noise({ dur: 0.55, gain: 0.08, type: 'bandpass', freq: 280, freqEnd: 1900, q: 0.8, attack: 0.16 }); }
  splash(delay = 0) { this._noise({ dur: 0.09, gain: 0.03, type: 'bandpass', freq: 1900 + Math.random() * 600, q: 1.5, when: delay, attack: 0.005 }); }
}

export { NOTE };
