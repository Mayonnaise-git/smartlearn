/**
 * Pure Web Audio Musical Potion-Organ & Continuous Conservatory Groove Engine
 * for Realm 05: Array Apothecary.
 *
 * Plays a lively, audible 16-bit fantasy musical rhythm loop (kick, snare/rimshot,
 * off-beat shaker, warm bassline, and celesta chord shimmer) continuously on the beat
 * so the game ALWAYS feels rhythmic—even while reading the C++ code!
 */

import type { GameDifficultyTier } from '@/lib/game-engine/types';

// Pentatonic + major crystal organ scale (Hz)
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
  110.0, 110.0, 130.81, 110.0,    // Bar 1: A2
  87.31, 87.31, 110.0, 87.31,     // Bar 2: F2
  130.81, 130.81, 146.83, 130.81, // Bar 3: C3
  98.0, 98.0, 123.47, 98.0,       // Bar 4: G2
];

const GROOVE_CHORD_HZ: number[][] = [
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
];

class ArrayApothecaryAudio {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private lastHoverTs = 0;
  public muted = false;
  public grooveMuted = false;

  /** Unlock / resume AudioContext safely on first user gesture (desktop & mobile safe) */
  public unlock(): boolean {
    if (this.muted || typeof window === 'undefined') return false;
    const ctx = this.getContext();
    return Boolean(ctx && ctx.state === 'running');
  }

  public isAudioRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running' && !this.muted);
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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) {
      return this.noiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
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
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** Full resonant crystalline glass-organ strike chime */
  public playVialChime(value: number, maxValue = 100, delaySec = 0, accent = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const freq = this.pitchForValue(value, maxValue);
    const dur = accent ? 0.56 : 0.38;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(accent ? 0.16 : 0.11, now + 0.01);
    g1.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + dur + 0.02);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(accent ? 0.055 : 0.036, now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0008, now + dur * 0.65);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + dur * 0.7);
  }

  /**
   * Continuous, audible 16-bit Fantasy Conservatory Rhythm Groove!
   * Called on every eighth-note (2 steps per beat) so the rhythm pocket is unmistakable
   * even while the player is reading the C++ code.
   */
  public playGrooveEighth(eighthIndex: number, tier: GameDifficultyTier) {
    if (this.grooveMuted) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const isOnBeat = eighthIndex % 2 === 0;
    const beatIndex = Math.floor(eighthIndex / 2);
    const step16 = beatIndex % 16;
    const barIdx = Math.floor(step16 / 4);
    const beatInBar = step16 % 4;
    const pitchShift = tier === 'advanced' ? 1.06 : tier === 'intermediate' ? 1.0 : 0.94;

    if (isOnBeat) {
      // 1. Punchy warm kick on beats 0 & 2, crisp rimshot/snare on beats 1 & 3
      if (beatInBar === 0 || beatInBar === 2) {
        const kickOsc = ctx.createOscillator();
        const kickGain = ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(145, now);
        kickOsc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
        kickGain.gain.setValueAtTime(0.11, now);
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        kickOsc.connect(kickGain);
        kickGain.connect(ctx.destination);
        kickOsc.start(now);
        kickOsc.stop(now + 0.12);
      } else {
        // Crisp brushed snare + woodblock rimshot on beats 2 & 4
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1850, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.055, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.08);

        const rim = ctx.createOscillator();
        const rg = ctx.createGain();
        rim.type = 'triangle';
        rim.frequency.setValueAtTime(760, now);
        rim.frequency.exponentialRampToValueAtTime(280, now + 0.045);
        rg.gain.setValueAtTime(0.045, now);
        rg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        rim.connect(rg);
        rg.connect(ctx.destination);
        rim.start(now);
        rim.stop(now + 0.06);
      }

      // 2. Warm bouncing bassline
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'triangle';
      const bassHz = GROOVE_BASS_HZ[step16] * pitchShift;
      bassOsc.frequency.setValueAtTime(bassHz, now);
      const bassVol = beatInBar === 0 ? 0.085 : beatInBar === 2 ? 0.068 : 0.045;
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(bassVol, now + 0.012);
      bassGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      bassOsc.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + 0.3);

      // 3. Soft music-box chord arpeggio note per beat
      const chord = GROOVE_CHORD_HZ[barIdx];
      const arpHz = chord[beatInBar % chord.length] * pitchShift * 2;
      const arpOsc = ctx.createOscillator();
      const arpGain = ctx.createGain();
      arpOsc.type = 'sine';
      arpOsc.frequency.setValueAtTime(arpHz, now);
      arpGain.gain.setValueAtTime(0.001, now);
      arpGain.gain.linearRampToValueAtTime(beatInBar === 0 ? 0.036 : 0.024, now + 0.01);
      arpGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.28);
      arpOsc.connect(arpGain);
      arpGain.connect(ctx.destination);
      arpOsc.start(now);
      arpOsc.stop(now + 0.3);
    } else {
      // Subtle off-beat hi-hat / crystal shaker tick on the "and" of each beat
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5200, now);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.024, now);
      hg.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
      noise.connect(hp);
      hp.connect(hg);
      hg.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.04);
    }
  }

  /** Radiant harmonic arpeggio chord on sequence completion */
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
      gain.gain.linearRampToValueAtTime(0.095, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    });
  }

  /** Dissonant sour chord + crisp glass shatter burst on wrong note */
  public playDissonantShatter() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [233.08, 246.94, 164.81];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.018);
      osc.frequency.exponentialRampToValueAtTime(f * 0.7, now + 0.3);
      gain.gain.setValueAtTime(0.055, now + i * 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.018);
      osc.stop(now + 0.34);
    });

    [2240, 2980, 3510, 1890].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.025;
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, t0 + 0.11);
      g.gain.setValueAtTime(0.045, t0);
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
      g.gain.linearRampToValueAtTime(0.055, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  /** Crisp conductor's baton tap for the 1-2-3-4 count-in into Measure 1 */
  public playCountInTick(isDownbeat = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDownbeat ? 1046.5 : 783.99, now);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 523.25 : 440, now + 0.06);
    g.gain.setValueAtTime(isDownbeat ? 0.11 : 0.075, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Ascending 5-note crystal arpeggio for the Intro Awakening Overture */
  public playOvertureArpeggio() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.11;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.075, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    });
  }

  /** Radiant triumphant golden symphony swell for the Victory Eden wave */
  public playVictorySymphony() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      const t0 = now + idx * 0.065;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(idx < 2 ? 0.06 : 0.072, t0 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 1.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.5);
    });
  }

  /** Gentle slowing music-box descending phrase for the Broken Cadence defeat scene */
  public playBrokenCadence() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 493.88, 392.0, 329.63, 246.94];
    let t0 = now;
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.94, t0 + 0.55);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.065 - idx * 0.008, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.62);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.68);
      t0 += 0.19 + idx * 0.075; // decelerates like a winding-down music box
    });
  }
}

export const apothecaryAudio = new ArrayApothecaryAudio();
