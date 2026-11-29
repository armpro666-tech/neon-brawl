// Neon Brawl — all sound is synthesised with WebAudio: no audio files,
// no network. A tiny synth: oscillators plus filtered noise bursts.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Must be called from a user gesture at least once.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  _tone({ freq = 440, freqEnd = null, dur = 0.12, type = "sine", vol = 0.5, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) o.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  _noise({ dur = 0.1, vol = 0.4, freq = 1200, q = 1, delay = 0, type = "bandpass" }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  jab() {
    this._noise({ dur: 0.07, vol: 0.5, freq: 900, q: 0.8 });
    this._tone({ freq: 180, freqEnd: 70, dur: 0.09, type: "sine", vol: 0.55 });
  }

  kick() {
    this._noise({ dur: 0.12, vol: 0.6, freq: 500, q: 0.7 });
    this._tone({ freq: 130, freqEnd: 45, dur: 0.16, type: "sine", vol: 0.7 });
  }

  block() {
    this._tone({ freq: 1250, freqEnd: 900, dur: 0.06, type: "square", vol: 0.18 });
    this._noise({ dur: 0.05, vol: 0.25, freq: 3200, q: 2 });
  }

  bolt() {
    this._tone({ freq: 1400, freqEnd: 220, dur: 0.28, type: "sawtooth", vol: 0.28 });
    this._noise({ dur: 0.2, vol: 0.2, freq: 2600, q: 1.5 });
  }

  jump() {
    this._noise({ dur: 0.14, vol: 0.14, freq: 700, q: 0.6 });
  }

  bell() {
    this._tone({ freq: 880, dur: 0.5, type: "sine", vol: 0.4 });
    this._tone({ freq: 1318, dur: 0.4, type: "sine", vol: 0.22, delay: 0.02 });
  }

  ko() {
    this._tone({ freq: 220, freqEnd: 30, dur: 0.7, type: "sine", vol: 0.85 });
    this._noise({ dur: 0.5, vol: 0.6, freq: 300, q: 0.5 });
    this._tone({ freq: 55, freqEnd: 28, dur: 0.8, type: "triangle", vol: 0.6, delay: 0.05 });
  }

  click() {
    this._tone({ freq: 660, dur: 0.05, type: "square", vol: 0.15 });
  }

  win() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone({ freq: f, dur: 0.22, type: "triangle", vol: 0.3, delay: i * 0.09 }));
  }
}
