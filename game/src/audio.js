// audio.js — all sound is synthesised with WebAudio, no audio files.
// A gobble, a knife whoosh, a pickup chirp, a caught sting and a
// little escape fanfare, each built from oscillators and noise.
// Nothing loads over the network and nothing is stored.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only let audio start after a user gesture, so the
  // first click or keypress unlocks it; until then calls are safe
  // no-ops.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  // The turkey's gobble: two quick low blips.
  gobble() {
    this._tone(180, 0.09, 'square', 0.25, 120);
    setTimeout(() => this._tone(150, 0.12, 'square', 0.25, 90), 110);
  }

  // A knife slicing past: filtered noise sweeping down.
  whoosh() {
    this._noise(0.22, 0.3, 2400);
  }

  // Corn or a feather: a bright two-note chirp.
  pickup() {
    this._tone(660, 0.08, 'sine', 0.3, 880);
    setTimeout(() => this._tone(880, 0.12, 'sine', 0.3, 1320), 80);
  }

  // Getting hit: a low thud plus a descending wail.
  hurt() {
    this._noise(0.15, 0.4, 300);
    this._tone(320, 0.35, 'sawtooth', 0.3, 90);
  }

  // Caught by the farmer: a short sad trombone.
  caught() {
    const notes = [392, 370, 349, 311];
    notes.forEach((f, i) => setTimeout(() => this._tone(f, 0.28, 'sawtooth', 0.28), i * 260));
  }

  // Escaped: a rising little fanfare.
  escape() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => this._tone(f, 0.22, 'triangle', 0.32), i * 140));
  }

  // The oven's warning sizzle, played while the turkey stands in the glow.
  sizzle() {
    this._noise(0.4, 0.12, 5000);
  }

  click() {
    this._tone(520, 0.06, 'sine', 0.2, 700);
  }
}
