// Audio — semua suara disintesis WebAudio, tanpa file luar.
// Dipanggil dari main.js; aman dipanggil sebelum user gesture (akan diam
// sampai AudioContext di-resume pada interaksi pertama).

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._master = this.ctx.createGain();
      this._master.gain.value = 0.35;
      this._master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this._master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, vol, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 1200;
    src.connect(f); f.connect(g); g.connect(this._master);
    src.start(t0);
  }

  click() { this._tone(660, 0.07, 'triangle', 0.25); }
  cast() { this._tone(500, 0.35, 'sine', 0.3, 140); this._noise(0.25, 0.12); }
  splash() { this._noise(0.3, 0.25); this._tone(300, 0.2, 'sine', 0.15, 90); }
  bite() { this._tone(880, 0.12, 'square', 0.2); this._tone(1174, 0.16, 'square', 0.2, null, 0.1); }
  reel() { this._tone(220, 0.08, 'sawtooth', 0.08, 320); }
  catch(rarityRank = 0) {
    // arpeggio naik; makin langka makin panjang & meriah
    const notes = [523, 659, 784, 1046, 1318];
    const n = 3 + rarityRank * 1;
    for (let i = 0; i < n; i++) this._tone(notes[i % notes.length], 0.22, 'triangle', 0.28, null, i * 0.09);
    if (rarityRank >= 2) this._tone(1568, 0.5, 'sine', 0.2, null, 0.4);
  }
  coin() { this._tone(1046, 0.09, 'sine', 0.22); this._tone(1568, 0.14, 'sine', 0.2, null, 0.07); }
  escape() { this._tone(400, 0.4, 'sawtooth', 0.18, 90); }
  dawn() {
    const notes = [392, 494, 587, 784];
    notes.forEach((f, i) => this._tone(f, 0.5, 'sine', 0.22, null, i * 0.18));
  }
}
