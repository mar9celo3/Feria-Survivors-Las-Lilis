import type { AudioSettings } from '../types';
import { SaveManager } from './SaveManager';

type SfxType =
  | 'shoot'
  | 'hit'
  | 'explosion'
  | 'xp'
  | 'coin'
  | 'hurt'
  | 'levelup'
  | 'chest'
  | 'boss'
  | 'special'
  | 'cumbia'
  | 'seagull'
  | 'click'
  | 'buy'
  | 'gameover';

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private musicPlaying = false;
  private cumbiaBoostUntil = 0;
  private settings: AudioSettings;
  private lastSfxTime: Partial<Record<SfxType, number>> = {};

  // Authentic cheerful Chilean cumbia groove in C minor / Eb major (16th-note grid)
  private readonly bassNotes = [
    130.81, 0, 164.81, 0, 196.0, 0, 164.81, 0, // C3 - E3 - G3 - E3
    130.81, 0, 164.81, 0, 196.0, 0, 146.83, 0, // C3 - E3 - G3 - D3
    116.54, 0, 146.83, 0, 174.61, 0, 146.83, 0, // Bb2 - D3 - F3 - D3
    146.83, 0, 174.61, 0, 196.0, 0, 146.83, 0, // D3 - F3 - G3 - D3
  ];

  private readonly melodyNotes = [
    523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 0,
    523.25, 659.25, 783.99, 0, 659.25, 0, 587.33, 0,
    466.16, 0, 587.33, 523.25, 466.16, 0, 349.23, 0,
    587.33, 659.25, 783.99, 659.25, 587.33, 0, 392.0, 0,
  ];

  constructor() {
    this.settings = SaveManager.getData().settings;
    SaveManager.subscribe((s) => {
      this.settings = s.settings;
      if (this.settings.muted || this.settings.musicVolume <= 0.001) {
        this.stopMusicLoop();
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  startMusic(): void {
    if (this.settings.muted || this.settings.musicVolume <= 0.001) return;
    if (this.musicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.musicPlaying = true;
    const stepMs = 135; // ~111 BPM cumbia feel
    this.musicTimer = window.setInterval(() => {
      if (!this.musicPlaying || this.settings.muted || this.settings.musicVolume <= 0.001) return;
      this.playCumbiaStep();
    }, stepMs);
  }

  stopMusicLoop(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  triggerCumbiaBoost(durationMs = 5500): void {
    this.cumbiaBoostUntil = performance.now() + durationMs;
    this.playSfx('cumbia');
  }

  private playCumbiaStep(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const boost = performance.now() < this.cumbiaBoostUntil ? 1.45 : 1.0;
    const vol = Math.min(0.32, this.settings.musicVolume * 0.22 * boost);
    const idx = this.step % 32;

    // 1. Cumbia Bass (warm triangle)
    const bassFreq = this.bassNotes[idx];
    if (bassFreq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, now);
      gain.gain.setValueAtTime(vol * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    // 2. Classic Cumbia Güiro rhythmic scrape (ch-ch-cha!)
    const guiroPattern = idx % 4;
    if (guiroPattern === 0 || guiroPattern === 2 || guiroPattern === 3) {
      this.playNoiseBurst(
        now,
        guiroPattern === 0 ? 0.065 : 0.035,
        vol * (guiroPattern === 0 ? 0.36 : 0.22),
        3800,
      );
    }

    // 3. Accordion / Brass Lead (retro square/saw blend)
    const melFreq = this.melodyNotes[idx];
    if (melFreq > 0) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = performance.now() < this.cumbiaBoostUntil ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(melFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      gain.gain.setValueAtTime(vol * 0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    // 4. Cowbell / Conga offbeat accent
    if (idx % 4 === 2) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
      gain.gain.setValueAtTime(vol * 0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    this.step = (this.step + 1) % 64;
  }

  private playNoiseBurst(time: number, duration: number, volume: number, highpassFreq: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassFreq;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(time);
    noise.stop(time + duration + 0.01);
  }

  playSfx(type: SfxType): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.001) return;
    const nowMs = performance.now();
    const minInterval: Partial<Record<SfxType, number>> = {
      hit: 45,
      shoot: 65,
      xp: 40,
      coin: 50,
      explosion: 85,
      seagull: 450,
    };
    const last = this.lastSfxTime[type] || 0;
    if (nowMs - last < (minInterval[type] || 30)) return;
    this.lastSfxTime[type] = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    const v = this.settings.sfxVolume * 0.26;
    const jitter = 0.92 + Math.random() * 0.16;

    switch (type) {
      case 'shoot':
        this.tone(ctx, t, 'triangle', 480 * jitter, 220 * jitter, 0.06, v * 0.5);
        break;
      case 'hit':
        this.tone(ctx, t, 'square', 210 * jitter, 95 * jitter, 0.055, v * 0.45);
        break;
      case 'explosion':
        this.tone(ctx, t, 'sawtooth', 140 * jitter, 42, 0.2, v * 0.9);
        this.playNoiseBurst(t, 0.18, v * 0.7, 300);
        break;
      case 'xp':
        this.tone(ctx, t, 'sine', 680 * jitter, 980 * jitter, 0.07, v * 0.45);
        break;
      case 'coin':
        this.tone(ctx, t, 'square', 987.77, 987.77, 0.055, v * 0.55);
        this.tone(ctx, t + 0.055, 'square', 1318.5, 1318.5, 0.12, v * 0.55);
        break;
      case 'hurt':
        this.tone(ctx, t, 'sawtooth', 240, 80, 0.18, v * 0.85);
        break;
      case 'levelup':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this.tone(ctx, t + i * 0.075, 'square', freq, freq, 0.13, v * 0.65);
        });
        break;
      case 'chest':
        [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
          this.tone(ctx, t + i * 0.08, 'triangle', freq, freq * 1.02, 0.18, v * 0.75);
        });
        break;
      case 'boss':
        this.tone(ctx, t, 'sawtooth', 146.83, 110, 0.45, v * 0.95);
        this.tone(ctx, t + 0.18, 'sawtooth', 110, 73.42, 0.5, v * 0.95);
        break;
      case 'special':
        [392, 523.25, 783.99].forEach((f, i) => {
          this.tone(ctx, t + i * 0.05, 'sawtooth', f, f * 1.35, 0.18, v * 0.8);
        });
        break;
      case 'cumbia':
        [523.25, 659.25, 783.99, 659.25, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(ctx, t + i * 0.07, 'sawtooth', f, f, 0.15, v * 0.9);
        });
        break;
      case 'seagull':
        this.tone(ctx, t, 'sine', 1200 * jitter, 1650 * jitter, 0.11, v * 0.32);
        this.tone(ctx, t + 0.11, 'sine', 1500 * jitter, 980 * jitter, 0.12, v * 0.28);
        break;
      case 'click':
        this.tone(ctx, t, 'square', 620, 460, 0.035, v * 0.4);
        break;
      case 'buy':
        this.tone(ctx, t, 'triangle', 587.33, 880, 0.09, v * 0.65);
        this.tone(ctx, t + 0.08, 'triangle', 880, 1174.66, 0.14, v * 0.65);
        break;
      case 'gameover':
        [392, 349.23, 311.13, 261.63].forEach((f, i) => {
          this.tone(ctx, t + i * 0.15, 'sawtooth', f, f * 0.94, 0.22, v * 0.75);
        });
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    startTime: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    volume: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(Math.max(0.001, volume), startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const AudioManager = new AudioManagerImpl();
