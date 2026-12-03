class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private musicPlaying: boolean = false;
  private musicTimerId: number | null = null;
  private musicStep: number = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private lowFuelBeepCooldown: number = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopEngine();
      this.pauseMusicLoop();
    } else if (this.musicPlaying && this.musicEnabled) {
      this.launchMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.pauseMusicLoop();
    } else if (this.musicPlaying && !this.muted) {
      this.launchMusicLoop();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public startMusic(): void {
    this.musicPlaying = true;
    if (this.muted || !this.musicEnabled) return;
    this.launchMusicLoop();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.pauseMusicLoop();
  }

  private pauseMusicLoop(): void {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private launchMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicTimerId !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // 12/8 traditional Congolese/Katanga groove (~155ms per pulse)
    this.triggerAfricanStep();
    this.musicTimerId = window.setInterval(() => {
      if (!this.musicPlaying || this.muted || !this.musicEnabled) return;
      this.triggerAfricanStep();
    }, 158);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playKalimbaNote(ctx: AudioContext, freq: number, when: number, vol = 0.042, dur = 0.42): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.0, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);

    overGain.gain.setValueAtTime(0.0001, when);
    overGain.gain.linearRampToValueAtTime(vol * 0.28, when + 0.006);
    overGain.gain.exponentialRampToValueAtTime(0.0005, when + dur * 0.4);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(when);
    overtone.start(when);
    osc.stop(when + dur + 0.02);
    overtone.stop(when + dur * 0.45);
  }

  private playBalafonNote(ctx: AudioContext, freq: number, when: number, vol = 0.036, dur = 0.28): void {
    const osc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);

    bodyFilter.type = 'bandpass';
    bodyFilter.frequency.setValueAtTime(freq * 1.15, when);
    bodyFilter.Q.setValueAtTime(2.2, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);

    osc.connect(bodyFilter);
    bodyFilter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private playDjembeDrum(ctx: AudioContext, type: 'bass' | 'tone' | 'slap', when: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    if (type === 'bass') {
      osc.frequency.setValueAtTime(112, when);
      osc.frequency.exponentialRampToValueAtTime(56, when + 0.14);
      gain.gain.setValueAtTime(0.065, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 0.19);
    } else if (type === 'tone') {
      osc.frequency.setValueAtTime(210, when);
      osc.frequency.exponentialRampToValueAtTime(138, when + 0.09);
      gain.gain.setValueAtTime(0.04, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 0.13);
    } else {
      osc.frequency.setValueAtTime(340, when);
      osc.frequency.exponentialRampToValueAtTime(180, when + 0.06);
      gain.gain.setValueAtTime(0.032, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 0.09);
    }
  }

  private playShekere(ctx: AudioContext, when: number, accent: boolean): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3600, when);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.022 : 0.011, when);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + 0.055);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(when);
    src.stop(when + 0.06);
  }

  private triggerAfricanStep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const when = ctx.currentTime + 0.02;
    // 24-step cycle (two 12/8 African measures: I - IV - I - V progression in F major pentatonic)
    const step = this.musicStep % 24;
    this.musicStep = (this.musicStep + 1) % 24;

    // Frequencies in F Major Pentatonic:
    // Bass: F2=87.31, Bb2=116.54, C3=130.81, D3=146.83
    // Likembe / Balafon: F4=349.23, G4=392.00, A4=440.00, Bb4=466.16, C5=523.25, D5=587.33, F5=698.46, G5=783.99
    const likembePattern: (number | null)[] = [
      349.23, null, 440.0, 523.25, null, 587.33, 523.25, null, 440.0, 392.0, null, 349.23,
      466.16, null, 587.33, 698.46, null, 587.33, 523.25, null, 440.0, 392.0, 440.0, null,
    ];

    const balafonCounter: (number | null)[] = [
      null, 698.46, null, null, 783.99, null, null, 698.46, null, 587.33, null, 523.25,
      null, null, 783.99, null, 698.46, null, 587.33, null, 523.25, null, 392.0, null,
    ];

    const bassPattern: (number | null)[] = [
      87.31, null, null, null, null, null, 130.81, null, null, 146.83, null, null,
      116.54, null, null, null, null, null, 130.81, null, null, 87.31, null, null,
    ];

    const likembeFreq = likembePattern[step];
    if (likembeFreq) {
      this.playKalimbaNote(ctx, likembeFreq, when, 0.04, 0.44);
    }

    const balafonFreq = balafonCounter[step];
    if (balafonFreq) {
      this.playBalafonNote(ctx, balafonFreq, when, 0.032, 0.3);
    }

    const bassFreq = bassPattern[step];
    if (bassFreq) {
      this.playBalafonNote(ctx, bassFreq, when, 0.052, 0.48);
    }

    // Traditional 12/8 Ngoma / Djembe rhythm
    const barStep = step % 12;
    if (barStep === 0 || barStep === 6) {
      this.playDjembeDrum(ctx, 'bass', when);
    } else if (barStep === 3 || barStep === 8 || barStep === 10) {
      this.playDjembeDrum(ctx, 'tone', when);
    } else if (barStep === 5 || barStep === 11) {
      this.playDjembeDrum(ctx, 'slap', when);
    }

    // Continuous 12/8 Hosho / Shekere pulse
    if (barStep % 2 === 0 || barStep === 5 || barStep === 11) {
      this.playShekere(ctx, when, barStep % 3 === 0);
    }
  }

  public startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;

    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 58;

      filter.type = 'lowpass';
      filter.frequency.value = 210;

      gain.gain.value = 0.022;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.engineOsc = osc;
      this.engineGain = gain;
    } catch {
      // Ignore audio initialization errors
    }
  }

  public updateEngine(speedKmh: number, active: boolean): void {
    if (this.muted || !active) {
      this.stopEngine();
      return;
    }
    if (!this.engineOsc || !this.engineGain || !this.ctx) {
      this.startEngine();
      return;
    }
    const targetFreq = 48 + Math.min(180, speedKmh) * 0.52;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
    this.engineGain.gain.setTargetAtTime(0.022, this.ctx.currentTime, 0.08);
  }

  public stopEngine(): void {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // Ignore
      }
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch {
        // Ignore
      }
      this.engineGain = null;
    }
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.setValueAtTime(1046.5, now + 0.06);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playFuel(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playCheckpoint(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }

  public playHit(heavy: boolean = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 150 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.26 : 0.16));

    gain.gain.setValueAtTime(heavy ? 0.16 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.28 : 0.18));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.29 : 0.19));
  }

  public playNearMiss(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playLowFuelTick(dt: number): void {
    this.lowFuelBeepCooldown -= dt;
    if (this.lowFuelBeepCooldown > 0) return;
    this.lowFuelBeepCooldown = 1.1;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSiren(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pattern = [
      { freq: 720, offset: 0, dur: 0.14 },
      { freq: 960, offset: 0.15, dur: 0.14 },
      { freq: 720, offset: 0.3, dur: 0.14 },
      { freq: 960, offset: 0.45, dur: 0.18 },
    ];
    pattern.forEach(({ freq, offset, dur }) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    });
  }

  public playMissionComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    });
  }

  public playGameOver(): void {
    this.stopEngine();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [392, 349.23, 293.66, 220];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }
}

export const soundEngine = new SoundEngine();
