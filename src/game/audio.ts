/**
 * Original 100% procedural Web Audio API synthesizer for Avengers Rush.
 * Zero external audio files, zero copyrighted motifs.
 */
export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.55;
  private noiseBuffer: AudioBuffer | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 1.0;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return null;
    }
    return { ctx: this.ctx, out: this.masterGain };
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime + delay;
    const osc = r.ctx.createOscillator();
    const gain = r.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(r.out);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number, q = 1.2): void {
    const r = this.ready();
    if (!r || !this.noiseBuffer) return;
    const t = r.ctx.currentTime;
    const src = r.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = r.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, filterFreq * 0.35), t + duration);
    filter.Q.value = q;
    const gain = r.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(r.out);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  public repulsor(): void {
    this.playTone(980, 240, 0.14, 'sawtooth', 0.16);
    this.playTone(1480, 420, 0.1, 'sine', 0.12);
    this.playNoise(0.08, 2600, 0.08, 2.5);
  }

  public thunderCrack(): void {
    this.playNoise(0.28, 1900, 0.24, 0.7);
    this.playNoise(0.85, 220, 0.28, 0.9);
    this.playTone(95, 28, 0.95, 'sawtooth', 0.26);
    this.playTone(160, 42, 0.55, 'triangle', 0.18, 0.08);
  }

  public shieldThrow(): void {
    this.playTone(720, 1220, 0.14, 'triangle', 0.16);
    this.playTone(1650, 980, 0.18, 'sine', 0.1);
  }

  public shieldImpact(): void {
    this.playTone(540, 180, 0.16, 'triangle', 0.22);
    this.playTone(1420, 880, 0.22, 'sine', 0.14);
    this.playNoise(0.07, 1900, 0.12, 3.0);
  }

  public hammerSwing(): void {
    this.playTone(210, 72, 0.22, 'sawtooth', 0.2);
    this.playNoise(0.18, 420, 0.2, 0.9);
  }

  public thunderStrike(): void {
    this.playNoise(0.42, 950, 0.28, 0.7);
    this.playTone(180, 48, 0.45, 'sawtooth', 0.24);
    this.playTone(760, 220, 0.22, 'square', 0.08);
  }

  public unibeam(): void {
    this.playTone(320, 880, 0.18, 'sawtooth', 0.16);
    this.playTone(640, 190, 0.55, 'sawtooth', 0.2, 0.1);
    this.playNoise(0.5, 1800, 0.14, 1.4);
  }

  public heavyHit(): void {
    this.playTone(150, 42, 0.18, 'triangle', 0.26);
    this.playNoise(0.12, 650, 0.18, 1.1);
  }

  public lightHit(): void {
    this.playTone(290, 110, 0.09, 'triangle', 0.16);
    this.playNoise(0.06, 1200, 0.09, 1.6);
  }

  public shieldDeflect(): void {
    this.playTone(1180, 620, 0.16, 'sine', 0.14);
    this.playTone(310, 210, 0.12, 'triangle', 0.1);
  }

  public dodge(): void {
    this.playNoise(0.14, 1400, 0.13, 1.5);
    this.playTone(340, 620, 0.1, 'sine', 0.07);
  }

  public telegraphWarning(): void {
    this.playTone(320, 460, 0.16, 'sine', 0.12);
    this.playTone(480, 320, 0.16, 'triangle', 0.1, 0.14);
  }

  public portalOpen(): void {
    this.playTone(110, 240, 0.65, 'sawtooth', 0.12);
    this.playTone(220, 440, 0.6, 'sine', 0.1, 0.08);
    this.playNoise(0.55, 520, 0.14, 2.0);
  }

  public companionArrival(): void {
    this.playTone(261.6, 261.6, 0.55, 'triangle', 0.14, 0.0);
    this.playTone(329.6, 329.6, 0.55, 'triangle', 0.14, 0.08);
    this.playTone(392.0, 392.0, 0.65, 'triangle', 0.16, 0.16);
    this.playTone(523.25, 523.25, 0.9, 'sine', 0.18, 0.24);
  }

  public resonanceTrigger(): void {
    this.playTone(440, 660, 0.28, 'sine', 0.18, 0.0);
    this.playTone(659.25, 987.77, 0.35, 'triangle', 0.16, 0.07);
    this.playTone(880, 1320, 0.48, 'sine', 0.14, 0.14);
  }

  public victory(): void {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.005, 0.55, 'triangle', 0.14, i * 0.11);
    });
  }

  public defeat(): void {
    this.playTone(220, 146.8, 0.5, 'sawtooth', 0.14, 0.0);
    this.playTone(174.6, 110.0, 0.75, 'triangle', 0.16, 0.22);
  }
}
