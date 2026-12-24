/**
 * Spatial Procedural Web Audio Synthesizer & Capacitor Haptics Bridge.
 * Zero copyrighted samples, zero external files, safe no-op in headless/Node mode.
 * Features independent Master, SFX, and Cleanroom HVAC Ambience volume controls.
 */
export type SfxKind =
  | 'click'
  | 'build'
  | 'upgrade'
  | 'demolish'
  | 'turn'
  | 'clean_batch'
  | 'warning'
  | 'event'
  | 'tech'
  | 'achievement'
  | 'victory'
  | 'defeat'
  | 'launch';

export type HapticStyle = 'light' | 'medium' | 'heavy' | 'warning';

export interface AudioVolumes {
  muted: boolean;
  master: number; // 0..1
  sfx: number; // 0..1
  ambience: number; // 0..1
}

interface CapacitorHapticsLike {
  impact?: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
  notification?: (opts: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void>;
}

/**
 * Safe Capacitor Haptics bridge for Android/iOS; complete no-op on Web/Desktop/Node.
 */
export function triggerHaptic(style: HapticStyle): void {
  if (typeof window === 'undefined') return;
  try {
    const cap = (window as unknown as { Capacitor?: { Plugins?: { Haptics?: CapacitorHapticsLike } } })
      .Capacitor;
    const haptics = cap?.Plugins?.Haptics;
    if (!haptics) return;
    if (style === 'warning') {
      haptics.notification?.({ type: 'WARNING' }).catch(() => {});
    } else {
      const mapped = style === 'heavy' ? 'HEAVY' : style === 'medium' ? 'MEDIUM' : 'LIGHT';
      haptics.impact?.({ style: mapped }).catch(() => {});
    }
  } catch {
    // Safe no-op
  }
}

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceStarted = false;
  private volumes: AudioVolumes = {
    muted: true,
    master: 0.8,
    sfx: 0.85,
    ambience: 0.35,
  };

  public getVolumes(): AudioVolumes {
    return { ...this.volumes };
  }

  public isMuted(): boolean {
    return this.volumes.muted;
  }

  public setMuted(muted: boolean): void {
    this.volumes.muted = muted;
    this.syncAmbienceGain();
  }

  public setVolumes(patch: Partial<AudioVolumes>): void {
    this.volumes = {
      muted: patch.muted ?? this.volumes.muted,
      master: Math.max(0, Math.min(1, patch.master ?? this.volumes.master)),
      sfx: Math.max(0, Math.min(1, patch.sfx ?? this.volumes.sfx)),
      ambience: Math.max(0, Math.min(1, patch.ambience ?? this.volumes.ambience)),
    };
    this.syncAmbienceGain();
  }

  private ensureContext(): AudioContext | null {
    if (this.volumes.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureAmbience(this.ctx);
    return this.ctx;
  }

  /**
   * Subtle cleanroom laminar-flow HVAC drone (low-pass filtered pink noise + soft 60Hz hum).
   */
  private ensureAmbience(ctx: AudioContext): void {
    if (this.ambienceStarted) return;
    try {
      const bufferLen = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.96 * b0 + white * 0.04;
        data[i] = b0 * 2.2;
      }

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.ambienceGain = gain;
      this.ambienceStarted = true;
      this.syncAmbienceGain();
    } catch {
      // Safe fallback in restricted audio environments
    }
  }

  private syncAmbienceGain(): void {
    if (!this.ambienceGain || !this.ctx) return;
    const target = this.volumes.muted
      ? 0.0001
      : Math.max(0.0001, this.volumes.master * this.volumes.ambience * 0.035);
    this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  private tone(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    const scaled = volume * this.volumes.master * this.volumes.sfx;
    if (scaled <= 0.0005) return;
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(scaled, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.02);
  }

  public play(kind: SfxKind): void {
    if (kind === 'build' || kind === 'upgrade') triggerHaptic('medium');
    else if (kind === 'warning' || kind === 'event') triggerHaptic('warning');
    else if (kind === 'turn') triggerHaptic('light');
    else if (kind === 'victory' || kind === 'launch') triggerHaptic('heavy');

    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (kind) {
      case 'click':
        this.tone(ctx, 640, 440, 0.045, 'triangle', 0.045);
        break;
      case 'build':
        this.tone(ctx, 180, 95, 0.09, 'sine', 0.09);
        this.tone(ctx, 360, 540, 0.11, 'triangle', 0.055, 0.03);
        break;
      case 'upgrade':
        this.tone(ctx, 220, 140, 0.09, 'sine', 0.08);
        this.tone(ctx, 440, 660, 0.12, 'triangle', 0.06, 0.04);
        this.tone(ctx, 660, 880, 0.16, 'sine', 0.05, 0.11);
        break;
      case 'demolish':
        this.tone(ctx, 280, 110, 0.14, 'sawtooth', 0.04);
        break;
      case 'turn':
        // Warm wafer-start stepper hum
        this.tone(ctx, 145, 210, 0.16, 'sine', 0.045, 0);
        this.tone(ctx, 340, 480, 0.12, 'triangle', 0.05, 0.03);
        break;
      case 'clean_batch':
        this.tone(ctx, 523.25, 523.25, 0.14, 'sine', 0.055, 0);
        this.tone(ctx, 659.25, 659.25, 0.16, 'sine', 0.055, 0.07);
        this.tone(ctx, 783.99, 783.99, 0.22, 'triangle', 0.05, 0.14);
        break;
      case 'warning':
        this.tone(ctx, 310, 240, 0.11, 'sawtooth', 0.04, 0);
        this.tone(ctx, 240, 210, 0.14, 'sawtooth', 0.038, 0.12);
        break;
      case 'event':
        this.tone(ctx, 293.66, 293.66, 0.22, 'triangle', 0.055, 0);
        this.tone(ctx, 349.23, 349.23, 0.25, 'triangle', 0.05, 0.08);
        this.tone(ctx, 440.0, 415.3, 0.3, 'sine', 0.05, 0.16);
        break;
      case 'tech':
        this.tone(ctx, 440, 554.37, 0.12, 'triangle', 0.055, 0);
        this.tone(ctx, 554.37, 659.25, 0.15, 'triangle', 0.055, 0.08);
        this.tone(ctx, 880, 880, 0.28, 'sine', 0.055, 0.16);
        break;
      case 'launch':
        this.tone(ctx, 90, 220, 0.45, 'sawtooth', 0.05, 0);
        this.tone(ctx, 440, 880, 0.35, 'triangle', 0.055, 0.18);
        break;
      case 'achievement':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.tone(ctx, f, f, 0.28, 'triangle', 0.055, idx * 0.07);
        });
        break;
      case 'victory':
        [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.tone(ctx, f, f, 0.42, 'triangle', 0.06, idx * 0.09);
        });
        break;
      case 'defeat':
        [293.66, 261.63, 220.0, 174.61].forEach((f, idx) => {
          this.tone(ctx, f, f * 0.96, 0.3, 'sawtooth', 0.035, idx * 0.11);
        });
        break;
    }
  }
}

export const soundEngine = new ProceduralSoundEngine();
export const sfx = soundEngine;
