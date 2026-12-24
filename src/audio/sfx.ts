/**
 * Lightweight zero-asset procedural Web Audio SFX engine.
 * Synthesizes clean UI clicks, build thuds, clean-batch chimes, warnings,
 * event stings, and achievement fanfares with zero external audio files.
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
  | 'defeat';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = true;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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
    return this.ctx;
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
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.02);
  }

  public play(kind: SfxKind): void {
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
        this.tone(ctx, 340, 480, 0.12, 'triangle', 0.05);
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

export const sfx = new SoundEngine();
