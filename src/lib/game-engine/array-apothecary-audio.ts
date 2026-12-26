/**
 * Pure Web Audio Crystalline Potion-Organ Synthesizer for Realm 05: Array Apothecary.
 * Zero external audio files — generates pitched glass-organ chimes, subtle brass beat ticks,
 * harmonic victory chords, and dissonant glass-shatter alerts on out-of-bounds crashes.
 */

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

class ArrayApothecaryAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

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

  /** Map an array value (0..100) or index to a crystalline pitch in Hz */
  public pitchForValue(value: number, maxValue = 100): number {
    const ratio = Math.max(0, Math.min(1, value / Math.max(1, maxValue)));
    const idx = Math.min(
      CRYSTAL_SCALE_HZ.length - 1,
      Math.floor(ratio * (CRYSTAL_SCALE_HZ.length - 0.01))
    );
    return CRYSTAL_SCALE_HZ[idx];
  }

  /** Ring a crystalline glass-organ chime for a vial */
  public playVialChime(value: number, maxValue = 100, delaySec = 0, accent = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const freq = this.pitchForValue(value, maxValue);
    const dur = accent ? 0.55 : 0.36;

    // Fundamental crystal sine
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(accent ? 0.14 : 0.1, now + 0.012);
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

  /** Subtle antique brass metronome pulse for the rhythm bar */
  public playBeatTick(isDownbeat: boolean) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDownbeat ? 820 : 560, now);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 320 : 240, now + 0.04);
    gain.gain.setValueAtTime(isDownbeat ? 0.032 : 0.016, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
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

  /** Dissonant sour chord + glass crack on wrong answer or out-of-bounds shatter */
  public playDissonantShatter() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [233.08, 246.94, 164.81]; // clashing tritone/minor-2nd dissonance
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.02);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.34);
      gain.gain.setValueAtTime(0.055, now + i * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.02);
      osc.stop(now + 0.38);
    });
  }

  /** Play an entire array left-to-right as a musical phrase */
  public playArrayPreview(values: number[], stepMs = 150) {
    const maxV = Math.max(10, ...values);
    values.forEach((v, i) => {
      this.playVialChime(v, maxV, (i * stepMs) / 1000, false);
    });
  }
}

export const apothecaryAudio = new ArrayApothecaryAudio();
