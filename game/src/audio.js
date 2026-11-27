// Gobble Run's sounds: all synthesised with WebAudio, no audio files at all.
// Every effect is a short oscillator/noise burst, so the game stays fully offline.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Created on the first user gesture; browsers block audio before one. */
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(frequency, duration, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  /** The turkey's signature gobble: three fast falling clucks. */
  gobble() {
    if (!this.context || this.muted) return;
    [0, 0.09, 0.18].forEach((delay, index) => {
      window.setTimeout(() => this.tone(340 - index * 40, 0.09, 'square', 0.1, 180), delay * 1000);
    });
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.12, 620);
  }

  slide() {
    this.tone(500, 0.12, 'sawtooth', 0.05, 220);
  }

  dash() {
    this.tone(180, 0.22, 'sawtooth', 0.08, 720);
  }

  pickup() {
    this.tone(660, 0.1, 'sine', 0.12, 990);
    window.setTimeout(() => this.tone(990, 0.14, 'sine', 0.1, 1320), 80);
  }

  feather() {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      window.setTimeout(() => this.tone(frequency, 0.14, 'triangle', 0.1), index * 70);
    });
  }

  heal() {
    [392, 523, 659].forEach((frequency, index) => {
      window.setTimeout(() => this.tone(frequency, 0.16, 'triangle', 0.1), index * 90);
    });
  }

  stumble() {
    this.tone(160, 0.25, 'sawtooth', 0.14, 70);
  }

  hide() {
    this.tone(420, 0.2, 'sine', 0.07, 300);
  }

  caught() {
    [392, 330, 262, 196].forEach((frequency, index) => {
      window.setTimeout(() => this.tone(frequency, 0.28, 'sawtooth', 0.12), index * 160);
    });
  }

  escaped() {
    [523, 659, 784, 1046, 1318].forEach((frequency, index) => {
      window.setTimeout(() => this.tone(frequency, 0.22, 'triangle', 0.11), index * 110);
    });
  }

  click() {
    this.tone(700, 0.05, 'square', 0.06, 500);
  }
}
