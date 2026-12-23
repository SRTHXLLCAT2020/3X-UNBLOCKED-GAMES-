// Web Audio API synthesized arcade sound effects engine — zero external assets required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public tone(
    freq: number,
    duration = 0.08,
    type: OscillatorType = 'triangle',
    volume = 0.12,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  public click() {
    this.tone(540, 0.045, 'sine', 0.08, 720);
  }

  public jump() {
    this.tone(240, 0.12, 'triangle', 0.1, 580);
  }

  public flip() {
    this.tone(360, 0.09, 'sawtooth', 0.07, 620);
  }

  public score() {
    this.tone(520, 0.08, 'triangle', 0.1, 780);
    setTimeout(() => this.tone(780, 0.11, 'sine', 0.1, 1040), 55);
  }

  public coin() {
    this.tone(880, 0.06, 'sine', 0.09, 1320);
  }

  public laser() {
    this.tone(760, 0.09, 'sawtooth', 0.07, 160);
  }

  public hit() {
    this.tone(180, 0.1, 'square', 0.09, 75);
  }

  public crash() {
    this.tone(150, 0.25, 'sawtooth', 0.14, 38);
    setTimeout(() => this.tone(95, 0.18, 'square', 0.1, 30), 60);
  }

  public powerup() {
    this.tone(440, 0.08, 'triangle', 0.1);
    setTimeout(() => this.tone(554, 0.08, 'triangle', 0.1), 65);
    setTimeout(() => this.tone(659, 0.08, 'triangle', 0.1), 130);
    setTimeout(() => this.tone(880, 0.16, 'sine', 0.11), 195);
  }

  public win() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, 0.16, 'triangle', 0.11), idx * 80);
    });
  }

  public bounce() {
    this.tone(300, 0.055, 'sine', 0.09, 440);
  }
}

export const sound = new SoundEngine();
