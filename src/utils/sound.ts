// Procedural Web Audio API sound effects and background music engine (zero external audio files)

export interface AudioSettings {
  sfxVolume: number; // 0 - 100
  bgmVolume: number; // 0 - 100
  sfxMuted: boolean;
  bgmMuted: boolean;
  haptics: boolean;
  quality: "high" | "eco";
}

export type BgmTrack = "periodic" | "pi" | "detective";
export type DialogueVoice = "clarisyha" | "sarah" | "azzaki" | "default";

// Tuple: [melodyHz (0 = rest), durationUnits (eighth-note grid), bassHz (0 = none), harmonyOrAccent]
type BgmNote = readonly [number, number, number, number];

// "The Periodic Table Song" (AsapSCIENCE / Offenbach Can-Can) in C Major — slowed & relaxed chill instrumental
const PERIODIC_SEQ: readonly BgmNote[] = [
  // A1: "There's Hydrogen and Helium, then Lithium Beryllium, Boron Carbon everywhere, Nitrogen all through the air..."
  [523.25, 4, 130.81, 329.63], // C5 (hold), bass C3 + E4
  [587.33, 1, 196.0, 293.66],  // D5
  [698.46, 1, 0, 0],           // F5
  [659.25, 1, 0, 0],           // E5
  [587.33, 1, 0, 0],           // D5
  [783.99, 2, 196.0, 293.66],  // G5, bass G3
  [783.99, 2, 0, 0],           // G5
  [783.99, 1, 130.81, 329.63], // G5, bass C3
  [880.0, 1, 0, 0],            // A5
  [659.25, 1, 0, 0],           // E5
  [698.46, 1, 0, 0],           // F5
  [587.33, 2, 196.0, 349.23],  // D5, bass G3
  [587.33, 2, 0, 0],           // D5
  [587.33, 1, 146.83, 349.23], // D5, bass D3
  [698.46, 1, 0, 0],           // F5
  [659.25, 1, 0, 0],           // E5
  [587.33, 1, 0, 0],           // D5
  [523.25, 1, 130.81, 329.63], // C5, bass C3
  [1046.5, 1, 0, 0],           // C6
  [987.77, 1, 0, 0],           // B5
  [880.0, 1, 0, 0],            // A5
  [783.99, 1, 196.0, 293.66],  // G5, bass G3
  [698.46, 1, 0, 0],           // F5
  [659.25, 1, 0, 0],           // E5
  [587.33, 1, 0, 0],           // D5

  // A2: "Oxygen so you can breathe and Fluorine for your pretty teeth, Neon to light up the signs, Sodium for salty times..."
  [523.25, 4, 130.81, 329.63], // C5 (hold), bass C3
  [587.33, 1, 174.61, 349.23], // D5, bass F3
  [698.46, 1, 0, 0],           // F5
  [659.25, 1, 0, 0],           // E5
  [587.33, 1, 0, 0],           // D5
  [783.99, 2, 196.0, 293.66],  // G5, bass G3
  [783.99, 2, 0, 0],           // G5
  [783.99, 1, 164.81, 329.63], // G5, bass E3
  [880.0, 1, 0, 0],            // A5
  [659.25, 1, 0, 0],           // E5
  [698.46, 1, 0, 0],           // F5
  [587.33, 2, 146.83, 349.23], // D5, bass D3
  [587.33, 2, 0, 0],           // D5
  [587.33, 1, 196.0, 293.66],  // D5, bass G3
  [698.46, 1, 0, 0],           // F5
  [659.25, 1, 0, 0],           // E5
  [587.33, 1, 0, 0],           // D5
  [523.25, 1, 130.81, 329.63], // C5, bass C3
  [783.99, 1, 0, 0],           // G5
  [659.25, 1, 0, 0],           // E5
  [783.99, 1, 0, 0],           // G5
  [523.25, 4, 130.81, 392.0],  // C5 (resolve), bass C3

  // B: Gentle melodic bridge ("Magnesium, Aluminum, Silicon...")
  [659.25, 3, 220.0, 329.63],  // E5, bass A3
  [587.33, 1, 0, 0],           // D5
  [523.25, 2, 164.81, 329.63], // C5, bass E3
  [493.88, 2, 0, 0],           // B4
  [440.0, 3, 174.61, 349.23],  // A4, bass F3
  [493.88, 1, 0, 0],           // B4
  [523.25, 2, 130.81, 329.63], // C5, bass C3
  [440.0, 2, 0, 0],            // A4
  [587.33, 2, 196.0, 293.66],  // D5, bass G3
  [493.88, 2, 0, 0],           // B4
  [523.25, 2, 220.0, 329.63],  // C5, bass A3
  [440.0, 2, 0, 0],            // A4
  [493.88, 1, 146.83, 349.23], // B4, bass D3
  [523.25, 1, 0, 0],           // C5
  [587.33, 1, 0, 0],           // D5
  [659.25, 1, 0, 0],           // E5
  [587.33, 2, 196.0, 293.66],  // D5, bass G3
  [392.0, 2, 0, 0],            // G4
  [659.25, 3, 130.81, 329.63], // E5, bass C3
  [587.33, 1, 0, 0],           // D5
  [523.25, 2, 164.81, 329.63], // C5, bass E3
  [493.88, 2, 0, 0],           // B4
  [440.0, 3, 174.61, 349.23],  // A4, bass F3
  [493.88, 1, 0, 0],           // B4
  [523.25, 2, 130.81, 329.63], // C5, bass C3
  [587.33, 2, 0, 0],           // D5
  [659.25, 1, 196.0, 349.23],  // E5, bass G3
  [698.46, 1, 0, 0],           // F5
  [783.99, 1, 0, 0],           // G5
  [659.25, 1, 0, 0],           // E5
  [587.33, 2, 196.0, 293.66],  // D5, bass G3
  [493.88, 2, 0, 0],           // B4
  [523.25, 4, 130.81, 392.0],  // C5, bass C3
  [0, 2, 0, 0],                // Gentle breath
  [392.0, 2, 196.0, 293.66],   // G4 pickup
];

// "The Pi Song" (AsapSCIENCE / Grieg "In the Hall of the Mountain King") in B minor — fast tense instrumental
const PI_SEQ: readonly BgmNote[] = [
  // Section A1 ("3.14159 this is Pi, followed by 2-6-5-3-5-8-9...")
  [493.88, 1, 123.47, 1], // B4, bass B2
  [554.37, 1, 0, 0],      // C#5
  [587.33, 1, 185.0, 0],  // D5, bass F#3
  [659.25, 1, 0, 0],      // E5
  [739.99, 1, 123.47, 1], // F#5, bass B2
  [587.33, 1, 0, 0],      // D5
  [739.99, 2, 185.0, 0],  // F#5 (quarter)

  [698.46, 1, 138.59, 1], // E#5/F5, bass C#3
  [554.37, 1, 0, 0],      // C#5
  [698.46, 2, 185.0, 0],  // E#5/F5
  [659.25, 1, 130.81, 1], // E5, bass C3
  [523.25, 1, 0, 0],      // C5
  [659.25, 2, 196.0, 0],  // E5

  [493.88, 1, 123.47, 1], // B4, bass B2
  [554.37, 1, 0, 0],      // C#5
  [587.33, 1, 185.0, 0],  // D5
  [659.25, 1, 0, 0],      // E5
  [739.99, 1, 123.47, 1], // F#5
  [587.33, 1, 0, 0],      // D5
  [739.99, 1, 185.0, 0],  // F#5
  [987.77, 1, 0, 0],      // B5

  [880.0, 1, 146.83, 1],  // A5, bass D3
  [739.99, 1, 0, 0],      // F#5
  [587.33, 1, 185.0, 0],  // D5
  [739.99, 1, 0, 0],      // F#5
  [880.0, 4, 220.0, 1],   // A5 (half)

  // Section A2 (Octave-boosted repeat)
  [493.88, 1, 123.47, 2], // B4
  [554.37, 1, 0, 0],
  [587.33, 1, 185.0, 0],
  [659.25, 1, 0, 0],
  [739.99, 1, 123.47, 2],
  [587.33, 1, 0, 0],
  [739.99, 2, 185.0, 0],

  [698.46, 1, 138.59, 2],
  [554.37, 1, 0, 0],
  [698.46, 2, 185.0, 0],
  [659.25, 1, 130.81, 2],
  [523.25, 1, 0, 0],
  [659.25, 2, 196.0, 0],

  [493.88, 1, 123.47, 2],
  [554.37, 1, 0, 0],
  [587.33, 1, 185.0, 0],
  [659.25, 1, 0, 0],
  [739.99, 1, 123.47, 2],
  [587.33, 1, 0, 0],
  [739.99, 1, 185.0, 0],
  [987.77, 1, 0, 0],

  [880.0, 1, 146.83, 2],
  [739.99, 1, 0, 0],
  [587.33, 1, 185.0, 0],
  [739.99, 1, 0, 0],
  [880.0, 4, 220.0, 2],

  // Section B (F# major creeping climb — "OMG can't you see...")
  [369.99, 1, 185.0, 1],  // F#4, bass F#3
  [415.3, 1, 0, 0],       // G#4
  [466.16, 1, 138.59, 0], // A#4
  [493.88, 1, 0, 0],      // B4
  [554.37, 1, 185.0, 1],  // C#5
  [466.16, 1, 0, 0],      // A#4
  [554.37, 2, 138.59, 0], // C#5

  [587.33, 1, 146.83, 1], // D5, bass D3
  [466.16, 1, 0, 0],      // A#4
  [587.33, 2, 185.0, 0],  // D5
  [554.37, 1, 138.59, 1], // C#5, bass C#3
  [466.16, 1, 0, 0],      // A#4
  [554.37, 2, 185.0, 0],  // C#5

  [739.99, 1, 185.0, 2],  // F#5
  [830.61, 1, 0, 0],      // G#5
  [932.33, 1, 138.59, 0], // A#5
  [987.77, 1, 0, 0],      // B5
  [1108.73, 1, 185.0, 2], // C#6
  [932.33, 1, 0, 0],      // A#5
  [1108.73, 2, 138.59, 0],// C#6

  [1174.66, 1, 146.83, 2],// D6
  [932.33, 1, 0, 0],      // A#5
  [1174.66, 2, 185.0, 0], // D6
  [1108.73, 1, 138.59, 2],// C#6
  [932.33, 1, 0, 0],      // A#5
  [1108.73, 2, 185.0, 0], // C#6

  // Climax drive back to B minor root
  [987.77, 1, 123.47, 2], // B5
  [1108.73, 1, 0, 0],     // C#6
  [1174.66, 1, 185.0, 0], // D6
  [1318.51, 1, 0, 0],     // E6
  [1479.98, 1, 123.47, 2],// F#6
  [1174.66, 1, 0, 0],     // D6
  [987.77, 1, 185.0, 0],  // B5
  [739.99, 1, 0, 0],      // F#5
  [987.77, 2, 123.47, 2], // B5
  [739.99, 2, 185.0, 0],  // F#5
  [493.88, 2, 123.47, 2], // B4
  [0, 2, 0, 0],           // Crisp breath before accelerating loop
];

// Detective Stealth Jazz Theme (Pink Panther–inspired chromatic swing in E minor)
const DETECTIVE_SEQ: readonly BgmNote[] = [
  // Intro pizzicato sneak vamp
  [0, 1, 82.41, 1],
  [0, 1, 0, 2],
  [0, 1, 98.0, 1],
  [0, 1, 0, 2],
  [0, 1, 82.41, 1],
  [0, 1, 0, 2],
  [0, 1, 123.47, 1],
  [0, 1, 0, 2],

  // Phrase A1: D#5->E5, F#5->G5 ... C6->B5, E5->G5, B5->Bb5 (hold)
  [622.25, 1, 82.41, 1],
  [659.25, 2, 0, 2],
  [739.99, 1, 98.0, 1],
  [783.99, 2, 0, 2],
  [0, 2, 110.0, 1],
  [622.25, 1, 82.41, 1],
  [659.25, 2, 0, 2],
  [739.99, 1, 92.5, 1],
  [783.99, 2, 0, 2],
  [1046.5, 1, 130.81, 1],
  [987.77, 2, 0, 2],
  [659.25, 1, 82.41, 1],
  [783.99, 2, 0, 2],
  [987.77, 1, 123.47, 1],
  [932.33, 4, 87.31, 2],

  // Blues descent: A5 - G5 - E5 - D5 - E5
  [880.0, 1, 110.0, 1],
  [783.99, 1, 0, 2],
  [659.25, 1, 98.0, 1],
  [587.33, 1, 0, 2],
  [659.25, 4, 82.41, 2],
  [0, 2, 92.5, 1],
  [0, 2, 123.47, 2],

  // Phrase A2: Second sneak + high E6 climax answer
  [622.25, 1, 82.41, 1],
  [659.25, 2, 0, 2],
  [739.99, 1, 98.0, 1],
  [783.99, 2, 0, 2],
  [0, 2, 110.0, 1],
  [622.25, 1, 82.41, 1],
  [659.25, 2, 0, 2],
  [739.99, 1, 92.5, 1],
  [783.99, 2, 0, 2],
  [1046.5, 1, 130.81, 1],
  [987.77, 2, 0, 2],
  [783.99, 1, 98.0, 1],
  [987.77, 2, 0, 2],
  [1318.51, 4, 164.81, 2],
  [0, 2, 123.47, 1],
  [932.33, 1, 87.31, 1],
  [880.0, 1, 0, 2],
  [783.99, 1, 98.0, 1],
  [659.25, 1, 0, 2],
  [587.33, 1, 146.83, 1],
  [659.25, 4, 82.41, 2],

  // Noir bridge: chromatic bass sneak & smoky sax echoes
  [659.25, 2, 82.41, 1],
  [622.25, 2, 87.31, 2],
  [587.33, 2, 92.5, 1],
  [659.25, 2, 98.0, 2],
  [783.99, 1, 110.0, 1],
  [880.0, 1, 0, 2],
  [932.33, 1, 123.47, 1],
  [880.0, 1, 0, 2],
  [783.99, 2, 98.0, 1],
  [659.25, 2, 82.41, 2],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmPlaying = false;
  private bgmTrack: BgmTrack = "periodic";
  private bgmStep = 0;
  private piCycle = 0;
  private voiceAudio: HTMLAudioElement | null = null;
  private voiceUrl: string | null = null;
  private voiceListeners = new Set<(url: string | null) => void>();
  private blowerActive = false;
  private blowerNodes: {
    noiseSrc: AudioBufferSourceNode;
    humOsc: OscillatorNode;
    masterGain: GainNode;
  } | null = null;
  private bgmBus: DynamicsCompressorNode | null = null;
  private lastBlipAt = 0;
  private settings: AudioSettings = {
    sfxVolume: 75,
    bgmVolume: 80,
    sfxMuted: false,
    bgmMuted: false,
    haptics: true,
    quality: "high",
  };

  private ensureCtx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(next: AudioSettings) {
    this.settings = { ...next };
    if (this.settings.bgmMuted || this.settings.bgmVolume <= 0) {
      this.stopBgm();
    }
    if (this.settings.sfxMuted || this.settings.sfxVolume <= 0) {
      this.stopBlowerHum();
    } else if (this.blowerActive && this.blowerNodes && this.ctx) {
      const targetG = 0.055 * this.getSfxGain();
      this.blowerNodes.masterGain.gain.setTargetAtTime(targetG, this.ctx.currentTime, 0.08);
    }
  }

  public getSettings(): AudioSettings {
    return this.settings;
  }

  public setBgmTrack(track: BgmTrack) {
    if (this.bgmTrack === track) return;
    this.bgmTrack = track;
    this.bgmStep = 0;
    this.piCycle = 0;
    if (this.bgmPlaying) {
      if (this.bgmTimer !== null) {
        window.clearTimeout(this.bgmTimer);
        this.bgmTimer = null;
      }
      this.scheduleNextBgmStep(30);
    }
  }

  public getBgmTrack(): BgmTrack {
    return this.bgmTrack;
  }

  public vibrate(pattern: number | number[] = 18) {
    if (!this.settings.haptics) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore if unsupported
      }
    }
  }

  private getSfxGain(): number {
    if (this.settings.sfxMuted) return 0;
    return Math.max(0, Math.min(1, this.settings.sfxVolume / 100));
  }

  private getBgmGain(): number {
    if (this.settings.bgmMuted) return 0;
    const base = Math.max(0, Math.min(1, this.settings.bgmVolume / 100));
    return this.voiceUrl ? base * 0.25 : base;
  }

  private getBgmDest(ctx: AudioContext): AudioNode {
    if (!this.bgmBus || this.bgmBus.context !== ctx) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-10, ctx.currentTime);
      comp.knee.setValueAtTime(12, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.008, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);
      comp.connect(ctx.destination);
      this.bgmBus = comp;
    }
    return this.bgmBus;
  }

  private notifyVoiceListeners() {
    this.voiceListeners.forEach((fn) => {
      try {
        fn(this.voiceUrl);
      } catch {
        // Ignore listener error
      }
    });
  }

  public getPlayingVoiceUrl(): string | null {
    return this.voiceUrl;
  }

  public subscribeVoiceState(listener: (url: string | null) => void): () => void {
    this.voiceListeners.add(listener);
    return () => {
      this.voiceListeners.delete(listener);
    };
  }

  public stopVoiceClip() {
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
      } catch {
        // Ignore media stop error
      }
      this.voiceAudio = null;
    }
    if (this.voiceUrl !== null) {
      this.voiceUrl = null;
      this.notifyVoiceListeners();
    }
  }

  public playVoiceClip(url: string, options?: { ignoreMute?: boolean }) {
    if (typeof window === "undefined" || !url) return;
    if (!options?.ignoreMute && this.settings.sfxMuted) {
      this.stopVoiceClip();
      return;
    }
    this.stopVoiceClip();
    const audio = new Audio(url);
    const volSetting = Math.max(0, Math.min(1, this.settings.sfxVolume / 100));
    audio.volume = options?.ignoreMute ? Math.max(0.75, volSetting || 0.85) : Math.max(0.35, volSetting);
    this.voiceAudio = audio;
    this.voiceUrl = url;
    this.notifyVoiceListeners();

    const clearIfCurrent = () => {
      if (this.voiceAudio === audio) {
        this.voiceAudio = null;
        this.voiceUrl = null;
        this.notifyVoiceListeners();
      }
    };

    audio.addEventListener("ended", clearIfCurrent);
    audio.addEventListener("error", clearIfCurrent);
    audio.play().catch(() => {
      clearIfCurrent();
    });
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.16,
    delay = 0,
    slideToFreq?: number
  ) {
    const g = this.getSfxGain();
    if (g <= 0.001) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), t0 + duration);
    }

    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * g), t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  public playClick() {
    this.playTone(540, 0.065, "triangle", 0.14, 0, 760);
    this.vibrate(12);
  }

  public playPick() {
    this.playTone(440, 0.08, "sine", 0.15, 0, 660);
    this.vibrate(15);
  }

  public playPour() {
    this.playTone(320, 0.14, "sine", 0.12, 0, 520);
    this.playTone(460, 0.12, "sine", 0.1, 0.09, 680);
    this.playTone(620, 0.1, "triangle", 0.08, 0.18, 860);
    this.vibrate(20);
  }

  public playBubble() {
    this.playTone(390, 0.07, "sine", 0.11, 0, 620);
    this.playTone(510, 0.07, "sine", 0.1, 0.08, 780);
    this.playTone(650, 0.08, "sine", 0.09, 0.16, 940);
  }

  public playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.22, "triangle", 0.15, idx * 0.085);
    });
    this.vibrate([25, 40, 35]);
  }

  public playFail() {
    this.playTone(260, 0.22, "sawtooth", 0.12, 0, 170);
    this.playTone(175, 0.34, "sawtooth", 0.13, 0.18, 95);
    this.vibrate([50, 40, 70]);
  }

  public playWarningAlert() {
    this.playTone(580, 0.11, "triangle", 0.16, 0, 520);
    this.playTone(480, 0.16, "triangle", 0.15, 0.12, 420);
    this.vibrate([35, 30, 55]);
  }

  public playExplosion() {
    const g = this.getSfxGain();
    if (g <= 0.001) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;

    try {
      // Sub-bass shockwave boom
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = "sine";
      boom.frequency.setValueAtTime(145, t0);
      boom.frequency.exponentialRampToValueAtTime(34, t0 + 0.65);
      boomGain.gain.setValueAtTime(0.001, t0);
      boomGain.gain.exponentialRampToValueAtTime(0.45 * g, t0 + 0.025);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
      boom.connect(boomGain);
      boomGain.connect(ctx.destination);
      boom.start(t0);
      boom.stop(t0 + 0.75);

      // Filtered noise burst for blast crackle + debris
      const len = Math.floor(ctx.sampleRate * 0.85);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 1.55);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2800, t0);
      lp.frequency.exponentialRampToValueAtTime(220, t0 + 0.8);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.36 * g, t0);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);

      noise.connect(lp);
      lp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t0);
    } catch {
      // Fallback tones if buffer fails
      this.playTone(130, 0.35, "sawtooth", 0.25, 0, 42);
    }
    this.vibrate([120, 40, 140, 40, 90]);
  }

  public startBlowerHum() {
    this.blowerActive = true;
    const g = this.getSfxGain();
    if (g <= 0.001) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (this.blowerNodes) {
      this.blowerNodes.masterGain.gain.setTargetAtTime(0.055 * g, ctx.currentTime, 0.1);
      return;
    }

    try {
      const sampleRate = ctx.sampleRate;
      const len = Math.floor(sampleRate * 2.0);
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      // Smooth pink-ish noise for natural airflow hum
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.04) * 0.85));
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(270, ctx.currentTime);
      bp.Q.setValueAtTime(0.85, ctx.currentTime);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(620, ctx.currentTime);

      const humOsc = ctx.createOscillator();
      humOsc.type = "sine";
      humOsc.frequency.setValueAtTime(92, ctx.currentTime);

      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0.22, ctx.currentTime);

      const masterGain = ctx.createGain();
      const t0 = ctx.currentTime;
      masterGain.gain.setValueAtTime(0.0001, t0);
      masterGain.gain.linearRampToValueAtTime(0.055 * g, t0 + 0.35);

      noiseSrc.connect(bp);
      bp.connect(lp);
      lp.connect(masterGain);

      humOsc.connect(humGain);
      humGain.connect(masterGain);

      masterGain.connect(ctx.destination);

      noiseSrc.start(t0);
      humOsc.start(t0);
      this.blowerNodes = { noiseSrc, humOsc, masterGain };
    } catch {
      // Ignore audio context restriction errors
    }
  }

  public stopBlowerHum() {
    this.blowerActive = false;
    const nodes = this.blowerNodes;
    if (!nodes) return;
    this.blowerNodes = null;
    const ctx = this.ctx;
    if (ctx) {
      const t0 = ctx.currentTime;
      try {
        nodes.masterGain.gain.cancelScheduledValues(t0);
        nodes.masterGain.gain.setValueAtTime(Math.max(0.0001, nodes.masterGain.gain.value), t0);
        nodes.masterGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      } catch {
        // Ignore ramp error
      }
      window.setTimeout(() => {
        try {
          nodes.noiseSrc.stop();
          nodes.humOsc.stop();
          nodes.noiseSrc.disconnect();
          nodes.humOsc.disconnect();
          nodes.masterGain.disconnect();
        } catch {
          // Ignore stop error
        }
      }, 260);
    }
  }

  public playGlassBreak() {
    const g = this.getSfxGain();
    const ctx = this.ensureCtx();
    if (ctx && g > 0.001) {
      const len = Math.floor(ctx.sampleRate * 0.24);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1400, ctx.currentTime);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.28 * g, ctx.currentTime);
      src.connect(hp);
      hp.connect(amp);
      amp.connect(ctx.destination);
      src.start();
    }
    // Descending crystalline shards
    [2200, 1680, 2640, 1290, 980].forEach((f, idx) => {
      this.playTone(f, 0.09, "triangle", 0.12, idx * 0.032, f * 0.65);
    });
    this.vibrate([60, 30, 90]);
  }

  public playTrophy() {
    [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
      this.playTone(f, 0.26, "sine", 0.15, idx * 0.07);
    });
  }

  public playDialogueBlip(voice: DialogueVoice = "default", charIndex = 0) {
    const g = this.getSfxGain();
    if (g <= 0.001 || !this.ctx || this.ctx.state !== "running") return;
    if (typeof document !== "undefined" && document.hidden) return;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (nowMs - this.lastBlipAt < 75) return;
    this.lastBlipAt = nowMs;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    const palette: Record<DialogueVoice, { freqs: number[]; type: OscillatorType; cutoff: number; peak: number }> = {
      clarisyha: {
        freqs: [659.25, 739.99, 783.99, 698.46, 880, 739.99],
        type: "triangle",
        cutoff: 2200,
        peak: 0.075,
      },
      sarah: {
        freqs: [329.63, 349.23, 311.13, 349.23, 293.66, 329.63],
        type: "triangle",
        cutoff: 1350,
        peak: 0.07,
      },
      azzaki: {
        freqs: [440, 523.25, 493.88, 587.33, 392, 554.37],
        type: "square",
        cutoff: 1450,
        peak: 0.052,
      },
      default: {
        freqs: [523.25, 587.33, 659.25, 587.33, 698.46, 523.25],
        type: "triangle",
        cutoff: 1900,
        peak: 0.068,
      },
    };

    const cfg = palette[voice] || palette.default;
    const baseFreq = cfg.freqs[Math.abs(charIndex) % cfg.freqs.length];
    const jitter = 0.97 + ((charIndex * 17) % 7) * 0.01;
    const freq = baseFreq * jitter;

    try {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const amp = ctx.createGain();

      osc.type = cfg.type;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t0 + 0.038);

      filt.type = "lowpass";
      filt.frequency.setValueAtTime(cfg.cutoff, t0);

      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(cfg.peak * g, t0 + 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.044);

      osc.connect(filt);
      filt.connect(amp);
      amp.connect(ctx.destination);

      osc.start(t0);
      osc.stop(t0 + 0.05);
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  private emitPeriodicNote(ctx: AudioContext, g: number, note: BgmNote, durSec: number) {
    const [freq, , bassFreq, harmFreq] = note;
    const t0 = ctx.currentTime;
    const dest = this.getBgmDest(ctx);

    if (freq > 0) {
      const filt = ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(2100, t0);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const amp = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, t0);
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq, t0);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.2, t0);

      const ring = Math.max(0.32, durSec * 1.18);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(0.21 * g, t0 + 0.024);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + ring);

      osc1.connect(amp);
      osc2.connect(g2);
      g2.connect(amp);
      amp.connect(filt);
      filt.connect(dest);

      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(t0 + ring + 0.03);
      osc2.stop(t0 + ring + 0.03);
    }

    if (bassFreq > 0) {
      const bOsc = ctx.createOscillator();
      const bAmp = ctx.createGain();
      const bRing = Math.max(0.5, durSec * 1.45);
      bOsc.type = "sine";
      bOsc.frequency.setValueAtTime(bassFreq, t0);
      bAmp.gain.setValueAtTime(0.0001, t0);
      bAmp.gain.linearRampToValueAtTime(0.11 * g, t0 + 0.035);
      bAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + bRing);
      bOsc.connect(bAmp);
      bAmp.connect(dest);
      bOsc.start(t0);
      bOsc.stop(t0 + bRing + 0.03);
    }

    if (harmFreq > 0) {
      const hOsc = ctx.createOscillator();
      const hAmp = ctx.createGain();
      const hRing = Math.max(0.45, durSec * 1.3);
      hOsc.type = "sine";
      hOsc.frequency.setValueAtTime(harmFreq, t0);
      hAmp.gain.setValueAtTime(0.0001, t0);
      hAmp.gain.linearRampToValueAtTime(0.065 * g, t0 + 0.04);
      hAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + hRing);
      hOsc.connect(hAmp);
      hAmp.connect(dest);
      hOsc.start(t0);
      hOsc.stop(t0 + hRing + 0.03);
    }
  }

  private emitPiNote(ctx: AudioContext, g: number, note: BgmNote, durSec: number) {
    const [freq, , bassFreq, accent] = note;
    const t0 = ctx.currentTime;
    const dest = this.getBgmDest(ctx);

    if (freq > 0) {
      const filt = ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(accent > 0 ? 3100 : 2400, t0);
      filt.frequency.exponentialRampToValueAtTime(950, t0 + Math.min(0.24, durSec * 0.95));

      const lead = ctx.createOscillator();
      const edge = ctx.createOscillator();
      const edgeG = ctx.createGain();
      const amp = ctx.createGain();

      lead.type = "triangle";
      lead.frequency.setValueAtTime(freq, t0);
      edge.type = "sawtooth";
      edge.frequency.setValueAtTime(freq, t0);
      edgeG.gain.setValueAtTime(accent >= 2 ? 0.28 : 0.18, t0);

      const staccato = Math.min(0.32, Math.max(0.11, durSec * 0.85));
      const peak = (accent >= 2 ? 0.24 : accent === 1 ? 0.2 : 0.175) * g;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(peak, t0 + 0.007);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + staccato);

      lead.connect(amp);
      edge.connect(edgeG);
      edgeG.connect(amp);
      amp.connect(filt);
      filt.connect(dest);

      lead.start(t0);
      edge.start(t0);
      lead.stop(t0 + staccato + 0.025);
      edge.stop(t0 + staccato + 0.025);

      if (accent >= 2) {
        const sub = ctx.createOscillator();
        const subAmp = ctx.createGain();
        sub.type = "triangle";
        sub.frequency.setValueAtTime(freq * 0.5, t0);
        subAmp.gain.setValueAtTime(0.0001, t0);
        subAmp.gain.linearRampToValueAtTime(0.095 * g, t0 + 0.008);
        subAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + staccato);
        sub.connect(subAmp);
        subAmp.connect(dest);
        sub.start(t0);
        sub.stop(t0 + staccato + 0.02);
      }
    }

    if (bassFreq > 0) {
      const bOsc = ctx.createOscillator();
      const bAmp = ctx.createGain();
      bOsc.type = "triangle";
      bOsc.frequency.setValueAtTime(bassFreq, t0);
      bAmp.gain.setValueAtTime(0.0001, t0);
      bAmp.gain.linearRampToValueAtTime(0.15 * g, t0 + 0.008);
      bAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      bOsc.connect(bAmp);
      bAmp.connect(dest);
      bOsc.start(t0);
      bOsc.stop(t0 + 0.18);

      // Subtle percussive tick pulse for tense race pacing
      const tick = ctx.createOscillator();
      const tickAmp = ctx.createGain();
      tick.type = "sine";
      tick.frequency.setValueAtTime(1450, t0);
      tick.frequency.exponentialRampToValueAtTime(520, t0 + 0.028);
      tickAmp.gain.setValueAtTime(0.0001, t0);
      tickAmp.gain.linearRampToValueAtTime(0.065 * g, t0 + 0.003);
      tickAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.032);
      tick.connect(tickAmp);
      tickAmp.connect(dest);
      tick.start(t0);
      tick.stop(t0 + 0.038);
    }
  }

  private emitDetectiveNote(ctx: AudioContext, g: number, note: BgmNote, durSec: number) {
    const [freq, units, bassFreq, accent] = note;
    const t0 = ctx.currentTime;
    const dest = this.getBgmDest(ctx);

    if (freq > 0) {
      // Muted tenor sax / noir jazz brass lead
      const filt = ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(1750, t0);
      filt.frequency.exponentialRampToValueAtTime(760, t0 + Math.min(0.45, durSec * 0.95));

      const oscMain = ctx.createOscillator();
      const oscWarm = ctx.createOscillator();
      const warmGain = ctx.createGain();
      const amp = ctx.createGain();

      oscMain.type = "triangle";
      oscMain.frequency.setValueAtTime(freq, t0);
      oscWarm.type = "sawtooth";
      oscWarm.frequency.setValueAtTime(freq * 1.002, t0);
      warmGain.gain.setValueAtTime(0.24, t0);

      const hold = Math.max(0.16, durSec * (units >= 3 ? 1.12 : 0.96));
      const peak = (units >= 3 ? 0.24 : 0.2) * g;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(peak, t0 + 0.015);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.62), t0 + hold * 0.55);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + hold);

      oscMain.connect(amp);
      oscWarm.connect(warmGain);
      warmGain.connect(amp);
      amp.connect(filt);
      filt.connect(dest);

      oscMain.start(t0);
      oscWarm.start(t0);
      oscMain.stop(t0 + hold + 0.03);
      oscWarm.stop(t0 + hold + 0.03);
    }

    if (bassFreq > 0) {
      // Upright pizzicato walking bass
      const bOsc = ctx.createOscillator();
      const bHarm = ctx.createOscillator();
      const bHarmG = ctx.createGain();
      const bAmp = ctx.createGain();
      bOsc.type = "triangle";
      bOsc.frequency.setValueAtTime(bassFreq, t0);
      bHarm.type = "sine";
      bHarm.frequency.setValueAtTime(bassFreq * 2, t0);
      bHarmG.gain.setValueAtTime(0.16, t0);

      bAmp.gain.setValueAtTime(0.0001, t0);
      bAmp.gain.linearRampToValueAtTime(0.19 * g, t0 + 0.01);
      bAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);

      bOsc.connect(bAmp);
      bHarm.connect(bHarmG);
      bHarmG.connect(bAmp);
      bAmp.connect(dest);
      bOsc.start(t0);
      bHarm.start(t0);
      bOsc.stop(t0 + 0.3);
      bHarm.stop(t0 + 0.3);
    }

    if (accent > 0) {
      // Soft brushed jazz ride / hi-hat swing click
      const len = Math.floor(ctx.sampleRate * 0.036);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(accent >= 2 ? 5200 : 3800, t0);
      bp.Q.setValueAtTime(1.8, t0);
      const hAmp = ctx.createGain();
      hAmp.gain.setValueAtTime((accent >= 2 ? 0.075 : 0.048) * g, t0);
      src.connect(bp);
      bp.connect(hAmp);
      hAmp.connect(dest);
      src.start(t0);
    }
  }

  private scheduleNextBgmStep(delayOverrideMs?: number) {
    if (!this.bgmPlaying) return;
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }

    const waitMs = delayOverrideMs !== undefined ? delayOverrideMs : 0;
    this.bgmTimer = window.setTimeout(() => {
      this.bgmTimer = null;
      if (!this.bgmPlaying) return;

      const g = this.getBgmGain();
      if (g <= 0.001) {
        this.stopBgm();
        return;
      }

      const ctx = this.ctx;
      const isHidden = typeof document !== "undefined" && document.hidden;
      if (!ctx || ctx.state !== "running" || isHidden) {
        this.scheduleNextBgmStep(isHidden ? 600 : 220);
        return;
      }

      const track = this.bgmTrack;
      const seq =
        track === "pi"
          ? PI_SEQ
          : track === "detective"
          ? DETECTIVE_SEQ
          : PERIODIC_SEQ;
      const idx = this.bgmStep % seq.length;
      const note = seq[idx];
      this.bgmStep += 1;
      if (track === "pi" && this.bgmStep % seq.length === 0) {
        this.piCycle = Math.min(2, this.piCycle + 1);
      }

      // Periodic Table Song: slow & relaxed (~355ms/unit)
      // Pi Song: fast & accelerating tense instrumental (152ms -> 138ms -> 124ms)
      // Detective Theme: swung noir jazz (~205ms base with subtle jazz swing feel)
      const swingFactor = track === "detective" && note[1] === 1 ? (idx % 2 === 0 ? 1.14 : 0.86) : 1;
      const unitMs =
        track === "pi"
          ? Math.max(122, 152 - this.piCycle * 14)
          : track === "detective"
          ? 205 * swingFactor
          : 355;
      const stepWaitMs = Math.max(95, note[1] * unitMs);
      const durSec = stepWaitMs / 1000;

      try {
        if (track === "pi") {
          this.emitPiNote(ctx, g, note, durSec);
        } else if (track === "detective") {
          this.emitDetectiveNote(ctx, g, note, durSec);
        } else {
          this.emitPeriodicNote(ctx, g, note, durSec);
        }
      } catch {
        // Ignore transient WebAudio node errors
      }

      this.scheduleNextBgmStep(stepWaitMs);
    }, waitMs);
  }

  public unlockAndStartBgm() {
    this.ensureCtx();
    if (this.bgmPlaying || this.getBgmGain() <= 0.001) return;
    this.bgmPlaying = true;
    this.scheduleNextBgmStep(25);
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
