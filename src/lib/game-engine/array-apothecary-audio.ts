/**
 * Pure Web Audio Musical Potion-Organ & Conservatory Groove Engine for Realm 05: Array Apothecary.
 * Zero external audio files — synthesizes:
 * - Pitched glass-organ strike chimes & soft glissando hover chimes
 * - Warm 16-bit fantasy conservatory looping groove (bass + celesta chords + brushed beat)
 * - Harmonic victory arpeggios, Mute Damper clamps, dissonant glass shatters & magical rewind restore
 */

import type { GameDifficultyTier } from '@/lib/game-engine/types';

// Pentatonic + major crystal organ scale (Hz) so any array melody sounds musical
const CRYSTAL_SCALE_HZ = [
  392.0,  // G4
  440.0,  // A4
  493.88, // B4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  987.77, // B5
  1046.5, // C6
];

// 4-bar fantasy conservatory chord progression (Am7 -> Fmaj7 -> Cmaj7 -> G6)
const GROOVE_BASS_HZ = [
  110.0, 110.0, 130.81, 110.0, // Bar 1: A2
  87.31, 87.31, 110.0, 87.31,  // Bar 2: F2
  130.81, 130.81, 146.83, 130.81, // Bar 3: C3
  98.0, 98.0, 123.47, 98.0,    // Bar 4: G2
];

const GROOVE_CHORD_HZ: number[][] = [
  [220.0, 261.63, 329.63], // Am
  [174.61, 220.0, 261.63], // F
  [261.63, 329.63, 392.0], // C
  [196.0, 246.94, 293.66], // G
];

class ArrayApothecaryAudio {
  private ctx: AudioContext | null = null;
  private lastHoverTs = 0;
  public muted = false;
  public grooveMuted = false;

  /** Unlock / resume AudioContext safely on first user gesture (mobile Safari/Chrome safe) */
  public unlock() {
    if (this.muted || typeof window === 'undefined') return;
    this.getContext();
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Map an array value (0..100) to a crystalline pitch in Hz */
  public pitchForValue(value: number, maxValue = 100): number {
    const ratio = Math.max(0, Math.min(1, value / Math.max(1, maxValue)));
    const idx = Math.min(
      CRYSTAL_SCALE_HZ.length - 1,
      Math.floor(ratio * (CRYSTAL_SCALE_HZ.length - 0.01))
    );
    return CRYSTAL_SCALE_HZ[idx];
  }

  /** Delicate glass-harp glissando note when gliding cursor/finger across a cylinder */
  public playHoverChime(value: number, maxValue = 100) {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverTs < 42) return;
    this.lastHoverTs = nowMs;

    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const freq = this.pitchForValue(value, maxValue);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Full resonant crystalline glass-organ strike chime */
  public playVialChime(value: number, maxValue = 100, delaySec = 0, accent = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const freq = this.pitchForValue(value, maxValue);
    const dur = accent ? 0.56 : 0.36;

    // Fundamental crystal sine
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(accent ? 0.145 : 0.1, now + 0.01);
    g1.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + dur + 0.02);

    // Glass overtone shimmer (2x frequency, triangle)
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(accent ? 0.05 : 0.032, now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0008, now + dur * 0.65);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + dur * 0.7);
  }

  /** Cozy 16-bit fantasy conservatory looping backing groove (bass + celesta pad + gentle percussion) */
  public playGrooveBeat(beatIndex: number, tier: GameDifficultyTier) {
    if (this.grooveMuted) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const step16 = beatIndex % 16;
    const barIdx = Math.floor(step16 / 4);
    const beatInBar = step16 % 4;
    const pitchShift = tier === 'advanced' ? 1.06 : tier === 'intermediate' ? 1.0 : 0.94;

    // 1. Warm triangle bass pulse on beats 0 & 2 (plus gentle pickup on beat 3)
    if (beatInBar === 0 || beatInBar === 2 || beatInBar === 3) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'triangle';
      const bassHz = GROOVE_BASS_HZ[step16] * pitchShift;
      bassOsc.frequency.setValueAtTime(bassHz, now);
      const peak = beatInBar === 0 ? 0.052 : beatInBar === 2 ? 0.038 : 0.024;
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(peak, now + 0.014);
      bassGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
      bassOsc.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + 0.34);
    }

    // 2. Soft celesta harp chord bloom on beat 0 of each bar
    if (beatInBar === 0) {
      const chord = GROOVE_CHORD_HZ[barIdx];
      chord.forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz * pitchShift, now + idx * 0.028);
        g.gain.setValueAtTime(0.0008, now + idx * 0.028);
        g.gain.linearRampToValueAtTime(0.018, now + idx * 0.028 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0006, now + idx * 0.028 + 0.52);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.028);
        osc.stop(now + idx * 0.028 + 0.55);
      });
    }

    // 3. Soft tactile brass/wood beat accent on beats 1 & 3 (gives clear rhythm pocket!)
    const percOsc = ctx.createOscillator();
    const percGain = ctx.createGain();
    percOsc.type = 'triangle';
    if (beatInBar === 1 || beatInBar === 3) {
      percOsc.frequency.setValueAtTime(680, now);
      percOsc.frequency.exponentialRampToValueAtTime(210, now + 0.045);
      percGain.gain.setValueAtTime(0.028, now);
      percGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    } else {
      percOsc.frequency.setValueAtTime(160, now);
      percOsc.frequency.exponentialRampToValueAtTime(62, now + 0.065);
      percGain.gain.setValueAtTime(0.042, now);
      percGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    }
    percOsc.connect(percGain);
    percGain.connect(ctx.destination);
    percOsc.start(now);
    percOsc.stop(now + 0.08);
  }

  /** Brass damper clunk when muting an out-of-bounds crash safely */
  public playDamperClamp() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Radiant harmonic arpeggio chord on correct answer */
  public playHarmonyChord(perfectBeat = false) {
    const notes = perfectBeat ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((hz, idx) => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    });
  }

  /** Dissonant sour chord + crisp glass shatter burst on wrong answer / OOB */
  public playDissonantShatter() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Clashing sour interval
    const freqs = [233.08, 246.94, 164.81];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.018);
      osc.frequency.exponentialRampToValueAtTime(f * 0.7, now + 0.3);
      gain.gain.setValueAtTime(0.05, now + i * 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.018);
      osc.stop(now + 0.34);
    });

    // High crystalline glass-tinkle shards
    [2240, 2980, 3510, 1890].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.025;
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, t0 + 0.11);
      g.gain.setValueAtTime(0.04, t0);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    });
  }

  /** Sparkling ascending chime as shattered glass magically re-assembles */
  public playGlassRestore() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sparkle = [587.33, 783.99, 987.77, 1174.66];
    sparkle.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.065;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.048, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }
}

export const apothecaryAudio = new ArrayApothecaryAudio();
