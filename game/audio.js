// audio.js — every sound is synthesized with WebAudio oscillators and
// filtered noise. No audio files, no network, nothing to download.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* sound is decoration, never fatal */ }
  }

  noise(dur, vol = 0.15, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch { /* sound is decoration, never fatal */ }
  }

  click() { this.tone(660, 0.06, 'triangle', 0.08); }
  place() { this.tone(420, 0.09, 'triangle', 0.1, 560); }
  snap() { this.noise(0.16, 0.22, 900); this.tone(180, 0.14, 'square', 0.08, 70); }
  thud(strength = 1) { this.noise(0.12, 0.1 * strength, 500); this.tone(90, 0.12, 'sine', 0.14 * strength, 45); }
  pop() { this.tone(520, 0.12, 'sine', 0.1, 980); }
  splash() { this.noise(0.25, 0.14, 1600); }
  complete() {
    this.tone(523, 0.14, 'triangle', 0.12);
    setTimeout(() => this.tone(659, 0.14, 'triangle', 0.12), 130);
    setTimeout(() => this.tone(784, 0.26, 'triangle', 0.14), 260);
  }
  gust() { this.noise(0.6, 0.1, 700); }
}
