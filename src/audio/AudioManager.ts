import type { SfxEvent } from '../fpga/experienceController';

export interface AudioSettings {
  muted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  initialized: boolean;
}

/**
 * Procedural Web Audio synthesizer for the electronics laboratory.
 * Zero external audio file requests: all tones, chimes, ticks, and ambient
 * pads are generated safely in-browser and cleaned up on disposal.
 */
export class LabAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private settings: AudioSettings = {
    muted: false,
    musicVolume: 0.25,
    sfxVolume: 0.55,
    initialized: false,
  };
  private ambientStep = 0;

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  initFromUserGesture(): AudioSettings {
    if (typeof window === 'undefined') return this.getSettings();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return this.getSettings();
    }

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      this.settings.initialized = true;
      this.applyGains();
      this.startAmbientLoop();
    } catch {
      // Gracefully continue silently if audio hardware is restricted
    }

    return this.getSettings();
  }

  setMuted(muted: boolean): AudioSettings {
    this.settings.muted = muted;
    this.applyGains();
    return this.getSettings();
  }

  setMusicVolume(volume: number): AudioSettings {
    this.settings.musicVolume = Math.max(0, Math.min(1, volume));
    this.applyGains();
    return this.getSettings();
  }

  setSfxVolume(volume: number): AudioSettings {
    this.settings.sfxVolume = Math.max(0, Math.min(1, volume));
    this.applyGains();
    return this.getSettings();
  }

  private applyGains() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 1, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.14, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.45, now, 0.04);
  }

  private startAmbientLoop() {
    if (!this.ctx || !this.musicGain || this.ambientTimer !== null) return;
    // Peaceful warm pentatonic ambient arpeggio pattern (C4, E4, G4, B4, D5)
    const chords = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 261.63, 349.23],
      [196.0, 293.66, 392.0],
    ];

    const scheduleBell = () => {
      if (!this.ctx || !this.musicGain || this.settings.muted || this.ctx.state !== 'running') {
        return;
      }
      const chord = chords[Math.floor(this.ambientStep / 3) % chords.length];
      const freq = chord[this.ambientStep % chord.length];
      this.ambientStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 2.45);
    };

    scheduleBell();
    this.ambientTimer = window.setInterval(scheduleBell, 1850);
  }

  playSfx(event: SfxEvent) {
    if (!this.ctx || !this.sfxGain || this.settings.muted || !this.settings.initialized) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const ctx = this.ctx;
    const out = this.sfxGain;
    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      type: OscillatorType,
      peak: number,
      delay = 0,
    ) => {
      const t0 = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + duration + 0.03);
    };

    switch (event) {
      case 'enter_lab':
        tone(392.0, 523.25, 0.25, 'sine', 0.24, 0);
        tone(523.25, 659.25, 0.28, 'triangle', 0.2, 0.09);
        tone(783.99, 783.99, 0.4, 'sine', 0.2, 0.18);
        break;
      case 'open_fpga':
        tone(180, 340, 0.32, 'triangle', 0.22, 0);
        tone(340, 510, 0.26, 'sine', 0.18, 0.14);
        break;
      case 'select_component':
        tone(660, 740, 0.08, 'sine', 0.18, 0);
        break;
      case 'signal_travel':
        tone(440, 587.33, 0.11, 'sine', 0.16, 0);
        tone(587.33, 880, 0.14, 'sine', 0.14, 0.08);
        break;
      case 'logic_gate':
        tone(523.25, 783.99, 0.14, 'triangle', 0.24, 0);
        break;
      case 'lut_config':
        tone(620, 620, 0.06, 'square', 0.09, 0);
        tone(780, 780, 0.07, 'square', 0.09, 0.06);
        tone(940, 940, 0.09, 'sine', 0.16, 0.12);
        break;
      case 'clock_pulse':
        tone(1200, 720, 0.06, 'triangle', 0.26, 0);
        break;
      case 'routing_connect':
        tone(440, 440, 0.09, 'sine', 0.18, 0);
        tone(659.25, 659.25, 0.16, 'triangle', 0.2, 0.07);
        break;
      case 'reconfigure':
        tone(293.66, 440, 0.35, 'triangle', 0.2, 0);
        tone(440, 659.25, 0.35, 'sine', 0.2, 0.15);
        tone(587.33, 880, 0.42, 'sine', 0.2, 0.3);
        break;
      case 'experiment_success':
        tone(523.25, 523.25, 0.12, 'sine', 0.2, 0);
        tone(659.25, 659.25, 0.12, 'sine', 0.2, 0.09);
        tone(783.99, 783.99, 0.14, 'sine', 0.22, 0.18);
        tone(1046.5, 1046.5, 0.34, 'triangle', 0.22, 0.27);
        break;
      case 'chapter_transition':
        tone(349.23, 523.25, 0.22, 'sine', 0.14, 0);
        break;
    }
  }

  dispose() {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    this.ambientOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    this.ambientOscs = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
