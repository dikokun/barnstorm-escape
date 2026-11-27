// Procedural Web Audio for Barnstorm Escape: a harvest-folk loop
// (triangle plucks over a sine bass, G major / mixolydian) whose tempo
// rises as Farmer Jeb closes in, plus every sound effect synthesised
// from oscillators and filtered noise — no audio files anywhere.

const MELODY = [
  392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 493.88,
  392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0,
];
const BASS = [
  196.0, 0, 293.66, 0, 196.0, 0, 293.66, 0,
  164.81, 0, 246.94, 0, 146.83, 0, 220.0, 0,
];

export class HarvestAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.stepTimer = 0;
    this.stepIndex = 0;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    } catch (e) { /* audio is decoration; never break the game */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  ready() {
    return !this.muted && !!this.ctx;
  }

  pluck(freq, vol, type, dur) {
    try {
      const t = this.now();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch (e) { /* ignore */ }
  }

  // The folk loop: one 16th-note step per tick; danger compresses the
  // step from 0.165 s down toward 0.105 s.
  updateMusic(dt, danger = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const stepDur = Math.max(0.105, 0.165 - danger * 0.048);
    this.stepTimer += dt;
    if (this.stepTimer < stepDur) return;
    this.stepTimer -= stepDur;
    const idx = this.stepIndex % 16;
    this.pluck(MELODY[idx], 0.028, "triangle", 0.095);
    if (BASS[idx] > 0) this.pluck(BASS[idx], 0.045, "sine", 0.13);
    this.stepIndex++;
  }

  noiseBurst(seconds, filterType, freq, vol, q = 1) {
    const t = this.now();
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  sweep(type, from, to, seconds, vol, delay = 0) {
    const t = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds + 0.01);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  playFlap(flapNum = 1) {
    if (!this.ready()) return;
    try {
      this.noiseBurst(0.14, "bandpass", 380 + flapNum * 110, 0.18, 1.8);
      this.sweep("sine", 210 + flapNum * 45, 410 + flapNum * 65, 0.11, 0.08);
    } catch (e) { /* ignore */ }
  }

  playDiveStart() {
    if (!this.ready()) return;
    try { this.sweep("sine", 540, 220, 0.22, 0.08); } catch (e) { /* ignore */ }
  }

  playSmoothDiveBoost() {
    if (!this.ready()) return;
    try {
      [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
        const t = this.now() + i * 0.03;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.23);
      });
    } catch (e) { /* ignore */ }
  }

  playDash() {
    if (!this.ready()) return;
    try { this.sweep("triangle", 280, 840, 0.14, 0.14); } catch (e) { /* ignore */ }
  }

  // The gobble: a sawtooth through a bandpass formant, pitch-wobbled
  // by a 34 Hz LFO — unmistakably a turkey.
  playGobble(pitch = 1.0, vol = 0.15) {
    if (!this.ready()) return;
    try {
      const t = this.now();
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(330 * pitch, t);
      osc.frequency.exponentialRampToValueAtTime(510 * pitch, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(270 * pitch, t + 0.29);
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(34, t);
      lfoGain.gain.setValueAtTime(64 * pitch, t);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(940, t);
      filter.Q.setValueAtTime(2.5, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.34);
      lfo.stop(t + 0.34);
    } catch (e) { /* ignore */ }
  }

  playKnifeParry() {
    if (!this.ready()) return;
    try {
      [1567.98, 2349.32, 3135.96].forEach((f, i) => {
        const t = this.now();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.04, t + 0.28);
        gain.gain.setValueAtTime(0.11 / (i + 1), t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.33);
      });
    } catch (e) { /* ignore */ }
  }

  playOvenRoar() {
    if (!this.ready()) return;
    try { this.noiseBurst(0.32, "lowpass", 360, 0.14); } catch (e) { /* ignore */ }
  }

  playAcorn(combo = 1) {
    if (!this.ready()) return;
    try {
      const t = this.now();
      const pitch = 659.25 * Math.pow(1.055, Math.min(combo, 12));
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.setValueAtTime(pitch * 1.25, t + 0.05);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    } catch (e) { /* ignore */ }
  }

  playChiliTurbo() {
    if (!this.ready()) return;
    try {
      this.playGobble(1.24, 0.14);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.sweep("sawtooth", f, f, 0.2, 0.08, i * 0.045));
    } catch (e) { /* ignore */ }
  }

  playHit() {
    if (!this.ready()) return;
    try { this.sweep("sawtooth", 165, 42, 0.28, 0.24); } catch (e) { /* ignore */ }
  }

  playVictory() {
    if (!this.ready()) return;
    try {
      this.playGobble(1.16, 0.15);
      [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => this.sweep("triangle", f, f, 0.35, 0.15, i * 0.1));
    } catch (e) { /* ignore */ }
  }
}
