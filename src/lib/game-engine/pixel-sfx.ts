/**
 * Retro 8-Bit Web Audio SFX Synthesizer for SmartLearn Adventure Realms.
 * Pure Web Audio API (zero external audio files, instant playback, mute-safe).
 */

export type BgmTheme = 'cursed' | 'boss' | 'purified' | 'exam';

class PixelSfxEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private activeBgmTheme: BgmTheme | null = null;
  public muted = false;
  public bgmMuted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'square',
    gainVal = 0.08,
    delaySec = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playSwordSlash() {
    this.tone(720, 160, 0.14, 'sawtooth', 0.09, 0);
    this.tone(420, 110, 0.12, 'square', 0.06, 0.05);
  }

  playCriticalSlash() {
    this.tone(980, 220, 0.16, 'sawtooth', 0.11, 0);
    this.tone(1320, 320, 0.18, 'square', 0.09, 0.07);
    this.tone(523.25, 1046.5, 0.22, 'triangle', 0.08, 0.14);
  }

  playBanditBlitz() {
    this.tone(860, 240, 0.09, 'sawtooth', 0.09, 0);
    this.tone(960, 260, 0.09, 'sawtooth', 0.09, 0.1);
    this.tone(1140, 300, 0.14, 'square', 0.1, 0.2);
  }

  playNpcHelp() {
    this.tone(523.25, 523.25, 0.1, 'square', 0.07, 0);
    this.tone(659.25, 659.25, 0.1, 'square', 0.07, 0.09);
    this.tone(783.99, 783.99, 0.14, 'square', 0.08, 0.18);
    this.tone(1046.5, 1046.5, 0.22, 'triangle', 0.09, 0.28);
  }

  playNpcFail() {
    this.tone(320, 240, 0.14, 'sawtooth', 0.07, 0);
    this.tone(240, 140, 0.24, 'sawtooth', 0.08, 0.14);
  }

  playSlimeHop() {
    this.tone(220, 480, 0.1, 'sine', 0.09, 0);
    this.tone(240, 520, 0.1, 'sine', 0.09, 0.16);
    this.tone(260, 560, 0.12, 'sine', 0.1, 0.32);
    this.tone(150, 70, 0.16, 'square', 0.09, 0.44);
  }

  playTrollRun() {
    this.tone(120, 65, 0.09, 'square', 0.09, 0);
    this.tone(130, 65, 0.09, 'square', 0.09, 0.11);
    this.tone(140, 65, 0.09, 'square', 0.09, 0.22);
    this.tone(180, 55, 0.22, 'sawtooth', 0.11, 0.35);
  }

  playWraithScare() {
    // Ghostly vanish shimmer -> sharp jumpscare sting!
    this.tone(620, 260, 0.18, 'sine', 0.06, 0);
    this.tone(1180, 920, 0.16, 'sawtooth', 0.11, 0.36);
    this.tone(880, 140, 0.32, 'sawtooth', 0.11, 0.44);
  }

  playBossWarning() {
    this.tone(440, 330, 0.18, 'sawtooth', 0.08, 0);
    this.tone(440, 330, 0.18, 'sawtooth', 0.08, 0.24);
    this.tone(520, 220, 0.3, 'sawtooth', 0.09, 0.48);
  }

  playHintScroll() {
    this.tone(660, 880, 0.12, 'triangle', 0.08, 0);
    this.tone(880, 1174, 0.18, 'triangle', 0.08, 0.1);
  }

  playAbominationChomp() {
    this.tone(150, 55, 0.25, 'sawtooth', 0.12, 0);
    this.tone(95, 42, 0.3, 'square', 0.12, 0.12);
  }

  playAbominationGulp() {
    this.tone(240, 95, 0.24, 'sine', 0.1, 0);
    this.tone(180, 75, 0.28, 'sine', 0.1, 0.22);
  }

  playShieldBreak() {
    this.tone(880, 320, 0.14, 'sawtooth', 0.1, 0);
    this.tone(540, 140, 0.22, 'square', 0.1, 0.1);
    this.tone(220, 70, 0.28, 'sawtooth', 0.1, 0.22);
  }

  playPurifyVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, idx === notes.length - 1 ? 0.45 : 0.13, 'triangle', 0.09, idx * 0.12);
    });
  }

  playStampCorrect() {
    // Heavy parchment thud + bright arcane approval chime!
    this.tone(160, 75, 0.09, 'square', 0.1, 0);
    this.tone(659.25, 880, 0.14, 'triangle', 0.09, 0.07);
    this.tone(1046.5, 1046.5, 0.18, 'triangle', 0.08, 0.16);
  }

  playStampWrong() {
    // Heavy wax stamp thud + stern wizard buzzer
    this.tone(150, 65, 0.11, 'square', 0.11, 0);
    this.tone(260, 175, 0.22, 'sawtooth', 0.08, 0.08);
  }

  playQuillScratch() {
    this.tone(920, 640, 0.04, 'triangle', 0.04, 0);
    this.tone(1080, 740, 0.04, 'triangle', 0.035, 0.05);
  }

  playPageTurn() {
    this.tone(340, 620, 0.08, 'sine', 0.045, 0);
    this.tone(520, 290, 0.09, 'triangle', 0.035, 0.06);
  }

  // ── Logic Gate Keep Mechanical SFX ────────────────────────────────────────
  playLeverClunk() {
    // Crisp metallic lever throw + ratchet click
    this.tone(240, 120, 0.07, 'square', 0.09, 0);
    this.tone(520, 380, 0.05, 'triangle', 0.07, 0.05);
  }

  playPortcullisGrind() {
    // Interlocking gear clicks + heavy iron grate hoist
    const clicks = [180, 210, 195, 225, 215, 245];
    clicks.forEach((f, idx) => {
      this.tone(f, f * 0.72, 0.065, 'sawtooth', 0.06, idx * 0.085);
      this.tone(f * 2.1, f * 1.9, 0.035, 'square', 0.035, idx * 0.085 + 0.02);
    });
  }

  playTrapdoorSnap() {
    // Sharp wooden bolt release + hinged double-door swing
    this.tone(310, 95, 0.09, 'square', 0.1, 0);
    this.tone(180, 70, 0.14, 'sawtooth', 0.08, 0.06);
    this.tone(420, 260, 0.05, 'triangle', 0.05, 0.12);
  }

  playMoatSplash() {
    // Retro water plunge + bubbling splash crest
    this.tone(280, 110, 0.12, 'sine', 0.09, 0);
    this.tone(520, 880, 0.09, 'triangle', 0.07, 0.07);
    this.tone(740, 420, 0.14, 'sine', 0.06, 0.13);
    this.tone(980, 620, 0.1, 'triangle', 0.045, 0.2);
  }

  playStaffBarrierCrack() {
    // Phase 1 Boss hit: arcane spark cracking the boss shield!
    this.tone(660, 1320, 0.12, 'triangle', 0.09, 0);
    this.tone(440, 180, 0.16, 'sawtooth', 0.1, 0.09);
    this.tone(1046.5, 1567.98, 0.18, 'square', 0.08, 0.16);
  }

  startBgm(theme: BgmTheme) {
    if (typeof window === 'undefined') return;
    if (this.activeBgmTheme === theme && this.bgmTimer !== null) return;
    this.stopBgm();
    this.activeBgmTheme = theme;
    this.bgmStep = 0;

    // Lightweight 8-bit chiptune arpeggio patterns (quiet background volume so SFX pops cleanly!)
    const melodies: Record<BgmTheme, { notes: number[]; tempoMs: number; wave: OscillatorType }> = {
      cursed: {
        notes: [220, 261.63, 329.63, 293.66, 220, 246.94, 293.66, 196],
        tempoMs: 360,
        wave: 'triangle',
      },
      boss: {
        notes: [146.83, 174.61, 220, 207.65, 146.83, 220, 261.63, 196],
        tempoMs: 210,
        wave: 'square',
      },
      purified: {
        notes: [261.63, 329.63, 392.0, 523.25, 440, 392.0, 329.63, 293.66],
        tempoMs: 320,
        wave: 'triangle',
      },
      exam: {
        // Cozy medieval harp/lute arpeggio for the Entrance Examination hall
        notes: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63],
        tempoMs: 420,
        wave: 'triangle',
      },
    };

    const pattern = melodies[theme];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.bgmMuted) return;
      const freq = pattern.notes[this.bgmStep % pattern.notes.length];
      this.bgmStep += 1;
      this.tone(freq, freq, (pattern.tempoMs / 1000) * 0.78, pattern.wave, 0.025, 0);
    }, pattern.tempoMs);
  }

  stopBgm() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.activeBgmTheme = null;
  }
}

export const pixelSfx = new PixelSfxEngine();
