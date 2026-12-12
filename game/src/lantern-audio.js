// All sound is synthesised with WebAudio oscillators: no audio files.
// A soft watery hum under the hall, chimes for brass, a splash for floods,
// and a small dawn arpeggio when the gate is reached.

export class LanternAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.ambientNodes = null;
  }

  ensureStarted() {
    if (this.context) {
      if (this.context.state === "suspended") this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.startAmbientHum();
  }

  toggleMuted() {
    this.muted = !this.muted;
    if (this.context) {
      if (this.muted) this.context.suspend();
      else this.context.resume();
    }
    return this.muted;
  }

  startAmbientHum() {
    const ctx = this.context;
    const gain = ctx.createGain();
    gain.gain.value = 0.018;
    const low = ctx.createOscillator();
    low.type = "sine";
    low.frequency.value = 73;
    const shimmer = ctx.createOscillator();
    shimmer.type = "triangle";
    shimmer.frequency.value = 146.5;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.35;
    const slowSwell = ctx.createOscillator();
    slowSwell.frequency.value = 0.07;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.008;
    slowSwell.connect(swellDepth);
    swellDepth.connect(gain.gain);
    low.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(ctx.destination);
    low.start();
    shimmer.start();
    slowSwell.start();
    this.ambientNodes = { gain, low, shimmer };
  }

  tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), startAt + seconds);
    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + seconds + 0.02);
  }

  footstep(sprinting) {
    this.tone(sprinting ? 190 : 150, 90, 0.07, "triangle", 0.025);
  }

  wallBump() {
    this.tone(82, 55, 0.12, "sine", 0.07);
  }

  brassKey() {
    this.tone(1318, 1318, 0.16, "sine", 0.09);
    this.tone(1975, 1975, 0.22, "sine", 0.07, 0.09);
  }

  tideDoorOpens() {
    this.tone(220, 110, 0.45, "sawtooth", 0.035);
    this.tone(440, 660, 0.3, "triangle", 0.05, 0.18);
  }

  lockedDoor() {
    this.tone(140, 120, 0.14, "square", 0.03);
    this.tone(140, 110, 0.14, "square", 0.03, 0.16);
  }

  floodSplash() {
    this.tone(520, 130, 0.32, "triangle", 0.09);
    this.tone(900, 300, 0.2, "sine", 0.05, 0.04);
  }

  oilFlask() {
    this.tone(660, 990, 0.25, "sine", 0.07);
  }

  chalkMark() {
    this.tone(1800, 1200, 0.06, "triangle", 0.03);
  }

  wardenTouch() {
    this.tone(392, 196, 0.5, "sawtooth", 0.06);
    this.tone(587, 293, 0.5, "triangle", 0.05, 0.08);
  }

  dawnGateReached() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => this.tone(freq, freq, 0.55, "sine", 0.09, i * 0.13));
    this.tone(261.6, 261.6, 1.1, "triangle", 0.05, 0.1);
  }
}
