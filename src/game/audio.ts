/**
 * 100% procedural Web Audio API SoundManager for Sink Patrol.
 * Provides:
 * - Adaptive, cheerful kitchen background music (warm marimba melody, bouncy bass, brushed snare)
 * - Barefoot hardwood footsteps for Auston (with dash & wet-floor variation) + tiny toddler patters
 * - Multi-variant playful toddler giggles
 * - Layered splashing water, droplet bloops, continuous faucet stream, bubbles, scoops & jingles
 */

export type MusicMood = 'calm' | 'sneak' | 'chase';
export type GiggleVariant = 'mischief' | 'caught' | 'splash' | 'carried';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private muted = false;
  private musicEnabled = true;
  private musicPlaying = false;
  private musicMood: MusicMood = 'calm';
  private musicStep = 0;
  private musicTimerId = 0;
  private nextNoteTime = 0;

  // Continuous running faucet loop
  private waterGain: GainNode | null = null;
  private waterSource: AudioBufferSourceNode | null = null;
  private waterFilter: BiquadFilterNode | null = null;
  private waterActive = false;

  // Reusable noise buffer for footsteps, splashes & brushed snare
  private noiseBuffer: AudioBuffer | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.0;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.32 : 0;
      this.musicGain.connect(this.masterGain);

      // Build shared 1.5s white/pink noise buffer once
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // If music was requested before unlock, kick off scheduler now
    if (this.musicPlaying && !this.musicTimerId) {
      this.startMusicScheduler();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.32 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicMood(mood: MusicMood): void {
    this.musicMood = mood;
  }

  public startMusic(): void {
    this.musicPlaying = true;
    if (this.ctx && !this.musicTimerId) {
      this.startMusicScheduler();
    }
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimerId) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = 0;
    }
  }

  private startMusicScheduler(): void {
    if (!this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    if (this.musicTimerId) window.clearInterval(this.musicTimerId);
    this.musicTimerId = window.setInterval(() => this.scheduleMusicSteps(), 45);
  }

  /**
   * Lookahead Web Audio sequencer for cheerful kitchen cartoon music:
   * - Warm woody marimba melody in C major (32-step loop = 4 bars of 8th notes)
   * - Bouncy upright pizzicato bassline
   * - Gentle brushed snare / shaker swing
   * Dynamically shifts tempo and articulation between 'calm', 'sneak', and 'chase'!
   */
  private scheduleMusicSteps(): void {
    if (!this.ctx || !this.musicPlaying) return;
    const lookahead = 0.14;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const bpm =
        this.musicMood === 'chase' ? 142 : this.musicMood === 'sneak' ? 106 : 118;
      const eighthSec = 60 / bpm / 2;
      // Subtle playful swing on offbeats
      const swing = this.musicStep % 2 === 1 ? eighthSec * 0.12 : 0;
      const playAt = this.nextNoteTime + swing;

      this.playMusicStep(this.musicStep, playAt, eighthSec);

      this.nextNoteTime += eighthSec;
      this.musicStep = (this.musicStep + 1) % 32;
    }
  }

  private playMusicStep(step: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicGain || !this.musicEnabled || this.muted) return;

    // Playful sunny 32-step C-major kitchen tune (Hz, 0 = rest)
    const calmMelody = [
      523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
      587.33, 0, 698.46, 880.0, 783.99, 0, 659.25, 0,
      523.25, 659.25, 783.99, 1046.5, 880.0, 0, 783.99, 659.25,
      698.46, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
    ];

    // Sneaky tiptoe pizzicato pattern when Vivian is sneaking!
    const sneakMelody = [
      392.0, 0, 440.0, 0, 466.16, 0, 440.0, 0,
      392.0, 0, 329.63, 0, 349.23, 0, 392.0, 0,
      523.25, 0, 493.88, 0, 466.16, 0, 440.0, 0,
      392.0, 440.0, 392.0, 329.63, 261.63, 0, 0, 0,
    ];

    // Bouncy bassline (C - G - F - G - Am - F - G - C)
    const bassLine = [
      130.81, 0, 0, 196.0, 130.81, 0, 196.0, 0,
      146.83, 0, 0, 196.0, 196.0, 0, 146.83, 0,
      130.81, 0, 0, 164.81, 174.61, 0, 130.81, 0,
      196.0, 0, 146.83, 0, 130.81, 0, 196.0, 0,
    ];

    const melodyArr = this.musicMood === 'sneak' ? sneakMelody : calmMelody;
    const melFreq = melodyArr[step];

    // 1. Marimba / Xylophone Pluck Melody
    if (melFreq > 0) {
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.musicMood === 'sneak' ? 'triangle' : 'sine';
      harm.type = 'triangle';
      const pitchShift = this.musicMood === 'chase' ? 1.0 : 1.0;
      osc.frequency.setValueAtTime(melFreq * pitchShift, time);
      harm.frequency.setValueAtTime(melFreq * 2 * pitchShift, time);

      const harmGain = this.ctx.createGain();
      harmGain.gain.setValueAtTime(0.16, time);
      harmGain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

      const noteLen = this.musicMood === 'sneak' ? 0.11 : Math.min(0.24, dur * 1.15);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.22, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + noteLen);

      osc.connect(gain);
      harm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      harm.start(time);
      osc.stop(time + noteLen + 0.02);
      harm.stop(time + 0.07);
    }

    // 2. Warm Upright Pizzicato Bass
    const bassFreq = bassLine[step];
    if (bassFreq > 0) {
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(bassFreq, time);
      bGain.gain.setValueAtTime(0.0001, time);
      bGain.gain.linearRampToValueAtTime(0.32, time + 0.012);
      bGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
      bOsc.connect(bGain);
      bGain.connect(this.musicGain);
      bOsc.start(time);
      bOsc.stop(time + 0.26);
    }

    // 3. Soft Brushed Shaker / Woodblock Percussion
    if (this.noiseBuffer && (step % 2 === 0 || this.musicMood === 'chase')) {
      const isBackbeat = step % 4 === 2;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = isBackbeat ? 2600 : 4800;

      const pGain = this.ctx.createGain();
      const amp = isBackbeat ? (this.musicMood === 'chase' ? 0.12 : 0.075) : 0.032;
      pGain.gain.setValueAtTime(amp, time);
      pGain.gain.exponentialRampToValueAtTime(0.0001, time + (isBackbeat ? 0.07 : 0.035));

      src.connect(filt);
      filt.connect(pGain);
      pGain.connect(this.musicGain);
      src.start(time, Math.random() * 0.5, 0.08);
    }
  }

  /**
   * Auston's barefoot-on-hardwood footstep sound!
   * Plays a warm low wood thump + subtle heel-pat transient; adds a wet squish if on a puddle.
   */
  public playAustonFootstep(isDashing = false, isWet = false): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Warm wooden floorboard thump
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    const baseFreq = (isDashing ? 128 : 98) + (Math.random() - 0.5) * 18;
    thump.frequency.setValueAtTime(baseFreq, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.065);

    const vol = isDashing ? 0.14 : 0.085;
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(vol, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.08);

    // Subtle barefoot floor-pat / wet puddle squish
    if (this.noiseBuffer) {
      const pat = this.ctx.createBufferSource();
      pat.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isWet ? 1850 : 620, now);
      if (isWet) {
        filter.frequency.exponentialRampToValueAtTime(920, now + 0.07);
      }
      filter.Q.value = isWet ? 2.4 : 1.1;

      const patGain = this.ctx.createGain();
      patGain.gain.setValueAtTime(isWet ? 0.11 : 0.045, now);
      patGain.gain.exponentialRampToValueAtTime(0.0001, now + (isWet ? 0.085 : 0.04));

      pat.connect(filter);
      filter.connect(patGain);
      patGain.connect(this.sfxGain);
      pat.start(now, Math.random() * 0.6, 0.09);
    }
  }

  /**
   * Cute tiny toddler pitter-patter / sneaky tiptoe footstep for Vivian!
   */
  public playVivianFootstep(isSneaking = false): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = isSneaking
      ? 520 + Math.random() * 140 // comic cartoon tiptoe pluck!
      : 290 + Math.random() * 65; // soft tiny barefoot patter
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(isSneaking ? base * 1.18 : 135, now + 0.038);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isSneaking ? 0.045 : 0.036, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /**
   * Continuous running kitchen faucet stream with bubbly bandpass texture.
   */
  public setWaterRunning(running: boolean): void {
    this.waterActive = running;
    if (!this.ctx || !this.sfxGain) return;

    if (running && !this.waterSource) {
      const sampleRate = this.ctx.sampleRate;
      const bufferLen = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferLen, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.08 * white) / 1.08;
        lastOut = data[i];
        data[i] *= 2.5;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.65;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      source.start();

      this.waterSource = source;
      this.waterFilter = filter;
      this.waterGain = gain;
    }

    if (this.waterGain) {
      const target = running ? 0.11 : 0;
      this.waterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (this.waterFilter && running) {
      this.waterFilter.frequency.setTargetAtTime(
        1020 + Math.random() * 340,
        this.ctx.currentTime,
        0.16
      );
    }
  }

  /**
   * Playful multi-variant toddler giggles for Vivian!
   */
  public playGiggle(variant: GiggleVariant = 'mischief'): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const patterns: Record<GiggleVariant, number[]> = {
      mischief: [700, 880, 780, 990],
      caught: [920, 740, 1040],
      splash: [780, 940, 1080, 960, 1180],
      carried: [640, 820, 960, 1140],
    };
    const notes = patterns[variant];
    const spacing = variant === 'splash' ? 0.058 : 0.068;

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const vibrato = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      const t = now + i * spacing;
      const jitter = 0.96 + Math.random() * 0.08;
      osc.frequency.setValueAtTime(freq * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(freq * jitter * 1.24, t + 0.048);

      vibrato.frequency.value = 26;
      vibGain.gain.value = 18;
      vibrato.connect(vibGain);
      vibGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      vibrato.start(t);
      osc.stop(t + 0.072);
      vibrato.stop(t + 0.072);
    });
  }

  /**
   * Rich playful water splash: filtered splash noise + sparkling water-drop bloops!
   */
  public playSplash(intensity = 1.0): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Watery splash whoosh
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(820, now);
      filter.frequency.exponentialRampToValueAtTime(2450, now + 0.14);
      filter.Q.value = 0.9;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14 * intensity, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now, Math.random() * 0.5, 0.22);
    }

    // 2. Two playful water-droplet "bloop!" harmonics
    const bloops = intensity > 0.8 ? 3 : 2;
    for (let i = 0; i < bloops; i++) {
      const t = now + 0.02 + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const startF = 380 + Math.random() * 260;
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(startF * 2.35, t + 0.055);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075 * intensity, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  public playScoop(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(610, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playDropSuccess(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(n, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playFaucetToggle(turningOn: boolean): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(turningOn ? 310 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 620 : 210, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playBubblePop(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 440 + Math.random() * 280;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.055);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playSnackToss(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.11);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playDash(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSlip(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.25);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playWipe(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.linearRampToValueAtTime(680, now + 0.08);
    osc.frequency.linearRampToValueAtTime(480, now + 0.16);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playKeyClack(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 1150 + Math.random() * 520;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.022);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playComputerBonus(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  /**
   * Classic anime Shadow Clone smoke-bomb "POOF!" (bamboo clack + puff burst + taiko thump).
   */
  public playNinjaPoof(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Low taiko pop
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(210, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    thumpGain.gain.setValueAtTime(0.2, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.17);

    // Filtered smoke-cloud burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1400, now);
      filt.frequency.exponentialRampToValueAtTime(380, now + 0.24);
      filt.Q.value = 0.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now, Math.random() * 0.4, 0.28);
    }
  }

  /**
   * Swirling chakra hum & wind whoosh for Naruto's Rasengan puddle-dry!
   */
  public playRasengan(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(320, now);
    oscA.frequency.exponentialRampToValueAtTime(860, now + 0.28);
    oscB.frequency.setValueAtTime(480, now);
    oscB.frequency.exponentialRampToValueAtTime(1290, now + 0.28);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    oscA.connect(gain);
    oscB.connect(gain);
    gain.connect(this.sfxGain);
    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.38);
    oscB.stop(now + 0.38);
  }

  /**
   * Energetic ninja pentatonic shamisen sting when Naruto launches into a Naruto-run!
   */
  public playNarutoDash(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Japanese minor pentatonic pluck (D5 - F5 - G5 - A5 - D6)
    const notes = [587.33, 698.46, 783.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.048;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2400, t);
      filt.frequency.exponentialRampToValueAtTime(650, t + 0.14);

      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playVictory(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5];
    melody.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playGameOver(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const melody = [440, 392, 349.23, 293.66];
    melody.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.14;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public dispose(): void {
    this.stopMusic();
    this.setWaterRunning(false);
    if (this.waterSource) {
      try {
        this.waterSource.stop();
      } catch {
        // already stopped
      }
      this.waterSource = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export { SoundManager as SoundEffects };
