/**
 * Offline Multi-Track African Music & Sound Effects Engine for Manseba.
 * Generates a unique, warm, full-band African composition for every level (1 to 100)
 * using Web Audio API: Congolese Rumba/Sebene electric guitar, deep bass, wood balafon,
 * likembe/kalimba, warm brass/organ chords, stereo slapback delay, and Ngoma/Djembe/Agogo kit.
 */

export interface LevelTrackInfo {
  level: number;
  title: string;
  style: string;
  bpm: number;
}

type AfricanStyleId =
  | 'rumba'
  | 'sebene'
  | 'likembe'
  | 'balafon'
  | 'soukous'
  | 'highlife'
  | 'ndombolo'
  | 'afrofusion'
  | 'katanga_groove'
  | 'afrojazz';

interface StylePreset {
  id: AfricanStyleId;
  styleName: string;
  baseBpm: number;
  scaleIntervals: number[]; // semitones from root
  chordProgressions: number[][]; // scale degree roots across 4 bars
  swing: number; // 0..0.14 subtle groove swing on off-steps
  guitarLead: boolean;
  balafonLead: boolean;
  brassChords: boolean;
  kickPattern: number[]; // 16-step bar
  snarePattern: number[];
  bellPattern: number[];
  djembeTone: number[];
  djembeSlap: number[];
}

const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'rumba',
    styleName: 'Rumba Katangaise',
    baseBpm: 104,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11], // Major warm Congolese rumba
    chordProgressions: [
      [0, 3, 4, 3], // I - IV - V - IV
      [0, 3, 0, 4], // I - IV - I - V
      [0, 5, 3, 4], // I - vi - IV - V
    ],
    swing: 0.04,
    guitarLead: true,
    balafonLead: false,
    brassChords: true,
    kickPattern: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snarePattern: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    bellPattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], // Classic Rumba clave!
    djembeTone: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1],
    djembeSlap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  },
  {
    id: 'sebene',
    styleName: 'Sebene Lubumbashi',
    baseBpm: 124,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11],
    chordProgressions: [
      [0, 3, 4, 3],
      [0, 4, 3, 4],
      [0, 3, 4, 4],
    ],
    swing: 0.02,
    guitarLead: true,
    balafonLead: false,
    brassChords: true,
    kickPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0],
    bellPattern: [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0],
    djembeTone: [0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1],
    djembeSlap: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'likembe',
    styleName: 'Likembe Traditionnel',
    baseBpm: 108,
    scaleIntervals: [0, 2, 4, 7, 9], // Major Pentatonic
    chordProgressions: [
      [0, 2, 3, 2],
      [0, 3, 4, 3],
      [0, 1, 3, 0],
    ],
    swing: 0.08,
    guitarLead: false,
    balafonLead: true,
    brassChords: false,
    kickPattern: [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    bellPattern: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    djembeTone: [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1],
    djembeSlap: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
  },
  {
    id: 'soukous',
    styleName: 'Soukous Solaire',
    baseBpm: 120,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 10], // Mixolydian festive vibe
    chordProgressions: [
      [0, 3, 4, 0],
      [0, 3, 6, 3],
      [0, 4, 3, 0],
    ],
    swing: 0.03,
    guitarLead: true,
    balafonLead: true,
    brassChords: true,
    kickPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snarePattern: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    bellPattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
    djembeTone: [0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0],
    djembeSlap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
  },
  {
    id: 'balafon',
    styleName: 'Balafon Royal',
    baseBpm: 112,
    scaleIntervals: [0, 2, 4, 7, 9],
    chordProgressions: [
      [0, 3, 2, 4],
      [0, 4, 2, 3],
      [0, 2, 4, 3],
    ],
    swing: 0.06,
    guitarLead: false,
    balafonLead: true,
    brassChords: true,
    kickPattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    bellPattern: [1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0],
    djembeTone: [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1],
    djembeSlap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0],
  },
  {
    id: 'highlife',
    styleName: 'Highlife Cuivré',
    baseBpm: 114,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11],
    chordProgressions: [
      [0, 5, 1, 4], // I - vi - ii - V
      [0, 3, 1, 4], // I - IV - ii - V
      [0, 3, 4, 0],
    ],
    swing: 0.05,
    guitarLead: true,
    balafonLead: false,
    brassChords: true,
    kickPattern: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    bellPattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    djembeTone: [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0],
    djembeSlap: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
  },
  {
    id: 'ndombolo',
    styleName: 'Ndombolo Festif',
    baseBpm: 128,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11],
    chordProgressions: [
      [0, 3, 4, 3],
      [0, 0, 3, 4],
      [0, 3, 0, 4],
    ],
    swing: 0.01,
    guitarLead: true,
    balafonLead: false,
    brassChords: true,
    kickPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snarePattern: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1],
    bellPattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    djembeTone: [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
    djembeSlap: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
  },
  {
    id: 'afrofusion',
    styleName: 'Afro-Fusion Kolwezi',
    baseBpm: 110,
    scaleIntervals: [0, 2, 3, 5, 7, 8, 10], // Natural minor emotional afrobeat
    chordProgressions: [
      [0, 5, 2, 6], // i - VI - III - VII
      [0, 3, 5, 6], // i - iv - VI - VII
      [0, 6, 5, 6], // i - VII - VI - VII
    ],
    swing: 0.04,
    guitarLead: true,
    balafonLead: true,
    brassChords: true,
    kickPattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], // Modern Afrobeat log-drum bounce!
    snarePattern: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    bellPattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    djembeTone: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1],
    djembeSlap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'katanga_groove',
    styleName: 'Karindula du Katanga',
    baseBpm: 118,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 10],
    chordProgressions: [
      [0, 3, 4, 0],
      [0, 3, 0, 4],
      [0, 5, 3, 4],
    ],
    swing: 0.05,
    guitarLead: true,
    balafonLead: true,
    brassChords: false,
    kickPattern: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    bellPattern: [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0],
    djembeTone: [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1],
    djembeSlap: [0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
  },
  {
    id: 'afrojazz',
    styleName: 'Afro-Jazz Nocturne',
    baseBpm: 98,
    scaleIntervals: [0, 2, 3, 5, 7, 9, 10], // Dorian smooth groove
    chordProgressions: [
      [0, 3, 0, 3], // i - IV dorian vamp
      [0, 3, 5, 4],
      [0, 2, 3, 6],
    ],
    swing: 0.07,
    guitarLead: true,
    balafonLead: true,
    brassChords: true,
    kickPattern: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    bellPattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    djembeTone: [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0],
    djembeSlap: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0],
  },
];

const TRACK_TITLES = [
  'Soleil de Lubumbashi',
  'Route de Kolwezi',
  'Vent du Cuivre',
  'Avenue Lumumba',
  'Étoile du Lualaba',
  'Nuit de Kamalondo',
  'Souffle de Ruashi',
  'Matin à Manika',
  'Rythme de Kenya',
  'Horizon Kipushi',
  'Danse du Likembe',
  'Perle du Katanga',
  'Flamme de Golf',
  'Écho de Fungurume',
  'Caravane de Likasi',
  'Sourire de Mwangeji',
  'Tam-Tam de Kasumbalesa',
  'Brise de Bel-Air',
  'Fête à Dilala',
  'Légende de Manseba',
];

// Deterministic PRNG per level so every level 1..100 always has its own signature melody
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface GeneratedSong {
  info: LevelTrackInfo;
  preset: StylePreset;
  rootMidi: number; // e.g. 53 (F3) .. 64 (E4)
  chords: number[]; // 4 scale degrees (one per 16-step bar)
  leadPhraseA: Array<number | null>; // 64 steps (scale degree offsets, can be > scale.length for octave up)
  leadPhraseB: Array<number | null>; // 64 steps (variation section B!)
  counterPhrase: Array<number | null>; // 64 steps (balafon / likembe answer)
  bassPhrase: Array<number | null>; // 64 steps (bass scale degree)
}

function buildSongForLevel(level: number): GeneratedSong {
  const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
  const rng = mulberry32(safeLevel * 2654435761 + 1013904223);

  // Rotate through all 10 styles in sequence so consecutive levels ALWAYS change genre!
  const preset = STYLE_PRESETS[(safeLevel - 1) % STYLE_PRESETS.length];
  // Rotate musical keys across all 12 semitones (circle of fourths: +5 semitones per level!)
  const keyShift = ((safeLevel - 1) * 5) % 12;
  const rootMidi = 50 + keyShift; // D3..C#4 warm musical range
  const bpmJitter = Math.round((rng() - 0.5) * 10) + Math.min(6, Math.floor(safeLevel / 18));
  const bpm = Math.max(92, Math.min(138, preset.baseBpm + bpmJitter));

  const prog = preset.chordProgressions[Math.floor(rng() * preset.chordProgressions.length)];
  const scaleLen = preset.scaleIntervals.length;

  const leadPhraseA: Array<number | null> = new Array(64).fill(null);
  const leadPhraseB: Array<number | null> = new Array(64).fill(null);
  const counterPhrase: Array<number | null> = new Array(64).fill(null);
  const bassPhrase: Array<number | null> = new Array(64).fill(null);

  // Rhythmic density & arpeggio contour specific to this level
  const leadDensity = preset.id === 'sebene' || preset.id === 'ndombolo' ? 0.68 : 0.48 + rng() * 0.16;
  const arpDir = rng() > 0.5 ? 1 : -1;

  for (let bar = 0; bar < 4; bar++) {
    const chordDeg = prog[bar];
    const triad = [chordDeg, chordDeg + 2, chordDeg + 4, chordDeg + scaleLen];

    for (let s = 0; s < 16; s++) {
      const idx = bar * 16 + s;

      // Bassline: locked to chord root, fifth, and passing octave syncopation
      if (s === 0) {
        bassPhrase[idx] = chordDeg;
      } else if (s === 6 || (s === 8 && rng() < 0.65)) {
        bassPhrase[idx] = rng() < 0.7 ? chordDeg + 4 : chordDeg + 2;
      } else if (s === 11 && rng() < 0.55) {
        bassPhrase[idx] = chordDeg + scaleLen;
      } else if (s === 14 && rng() < 0.5) {
        const nextChord = prog[(bar + 1) % 4];
        bassPhrase[idx] = nextChord > chordDeg ? nextChord - 1 : nextChord + 1;
      }

      // Guitar / Lead Phrase A (catchy call-and-response arpeggios typical of Rumba/Sebene)
      const strongBeat = s % 4 === 0 || s === 3 || s === 6 || s === 10 || s === 14;
      if (strongBeat && rng() < leadDensity) {
        const pick = triad[(s + bar * arpDir + 8) % triad.length];
        leadPhraseA[idx] = pick + (rng() < 0.25 ? scaleLen : 0);
      } else if (!strongBeat && rng() < leadDensity * 0.42) {
        leadPhraseA[idx] = chordDeg + Math.floor(rng() * (scaleLen + 2));
      }

      // Phrase B (lifted energetic chorus variation in higher register)
      if (strongBeat && rng() < Math.min(0.85, leadDensity + 0.14)) {
        const pick = triad[(s * 2 + bar + 1) % triad.length];
        leadPhraseB[idx] = pick + scaleLen;
      } else if (!strongBeat && rng() < leadDensity * 0.55) {
        leadPhraseB[idx] = chordDeg + scaleLen + Math.floor(rng() * 5) - 1;
      }

      // Counter-melody (Balafon / Likembe interlocking syncopation on off-beats)
      if ((s === 2 || s === 5 || s === 9 || s === 13) && rng() < 0.66) {
        counterPhrase[idx] = triad[(s + bar) % 3] + scaleLen;
      } else if (s === 0 && bar % 2 === 1 && rng() < 0.5) {
        counterPhrase[idx] = chordDeg + 2;
      }
    }
  }

  const baseTitle = TRACK_TITLES[(safeLevel - 1) % TRACK_TITLES.length];
  const volumeNum = Math.floor((safeLevel - 1) / TRACK_TITLES.length) + 1;
  const title = volumeNum > 1 ? `${baseTitle} II${volumeNum > 2 ? `·${volumeNum}` : ''}` : baseTitle;

  return {
    info: {
      level: safeLevel,
      title,
      style: preset.styleName,
      bpm,
    },
    preset,
    rootMidi,
    chords: prog,
    leadPhraseA,
    leadPhraseB,
    counterPhrase,
    bassPhrase,
  };
}

export function getLevelTrackInfo(level: number): LevelTrackInfo {
  const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
  const preset = STYLE_PRESETS[(safeLevel - 1) % STYLE_PRESETS.length];
  const baseTitle = TRACK_TITLES[(safeLevel - 1) % TRACK_TITLES.length];
  const volumeNum = Math.floor((safeLevel - 1) / TRACK_TITLES.length) + 1;
  const title = volumeNum > 1 ? `${baseTitle} (${volumeNum})` : baseTitle;
  return {
    level: safeLevel,
    title,
    style: preset.styleName,
    bpm: preset.baseBpm,
  };
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private musicPlaying: boolean = false;
  private musicTimerId: number | null = null;
  private currentLevel: number = 1;
  private currentSong: GeneratedSong = buildSongForLevel(1);
  private nextNoteTime: number = 0;
  private stepIndex: number = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private lowFuelBeepCooldown: number = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.setupMusicBus(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setupMusicBus(ctx: AudioContext): void {
    // Warm master compressor + subtle Congolese slapback delay for studio depth
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.18;

    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.value = 7200;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.88;

    // Gentle slapback echo (classic African electric guitar ambiance)
    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.24;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.24;
    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = 2600;
    const delaySend = ctx.createGain();
    delaySend.gain.value = 0.34;

    delaySend.connect(delay);
    delay.connect(delayTone);
    delayTone.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayTone.connect(warmthFilter);

    masterGain.connect(warmthFilter);
    warmthFilter.connect(compressor);
    compressor.connect(ctx.destination);

    this.musicBus = masterGain;
    this.delaySend = delaySend;
  }

  public setLevel(level: number): LevelTrackInfo {
    const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
    if (safeLevel !== this.currentLevel) {
      this.currentLevel = safeLevel;
      this.currentSong = buildSongForLevel(safeLevel);
      this.stepIndex = 0;
      if (this.musicPlaying && !this.muted && this.musicEnabled) {
        this.pauseMusicLoop();
        this.launchMusicLoop();
      }
    }
    return this.currentSong.info;
  }

  public getCurrentTrackInfo(): LevelTrackInfo {
    return this.currentSong.info;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopEngine();
      this.pauseMusicLoop();
    } else if (this.musicPlaying && this.musicEnabled) {
      this.launchMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.pauseMusicLoop();
    } else if (this.musicPlaying && !this.muted) {
      this.launchMusicLoop();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public startMusic(level?: number): void {
    if (typeof level === 'number') {
      const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
      if (safeLevel !== this.currentLevel) {
        this.currentLevel = safeLevel;
        this.currentSong = buildSongForLevel(safeLevel);
        this.stepIndex = 0;
        this.pauseMusicLoop();
      }
    }
    this.musicPlaying = true;
    if (this.muted || !this.musicEnabled) return;
    this.launchMusicLoop();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.pauseMusicLoop();
  }

  private pauseMusicLoop(): void {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private launchMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicTimerId !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.nextNoteTime = ctx.currentTime + 0.04;
    // Tight look-ahead Web Audio scheduler (rock-solid rhythm without JS interval jitter!)
    const schedule = () => {
      if (!this.musicPlaying || this.muted || !this.musicEnabled || !this.ctx) return;
      const ahead = this.ctx.currentTime + 0.14;
      while (this.nextNoteTime < ahead) {
        const song = this.currentSong;
        const stepDur = 60 / song.info.bpm / 4; // 16th-note pulse
        const isOdd = this.stepIndex % 2 === 1;
        const swingOffset = isOdd ? stepDur * song.preset.swing : 0;
        this.scheduleSongStep(this.ctx, song, this.stepIndex, this.nextNoteTime + swingOffset, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 128; // 64 steps A + 64 steps B
      }
    };

    schedule();
    this.musicTimerId = window.setInterval(schedule, 35);
  }

  private degreeToFreq(song: GeneratedSong, degree: number, octaveShift = 0): number {
    const scale = song.preset.scaleIntervals;
    const len = scale.length;
    const oct = Math.floor(degree / len) + octaveShift;
    const idx = ((degree % len) + len) % len;
    return midiToFreq(song.rootMidi + oct * 12 + scale[idx]);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Clean, sparkling Congolese electric guitar (Rumba / Sebene tone) */
  private playAfricanGuitar(ctx: AudioContext, freq: number, when: number, vol: number, dur: number): void {
    const bus = this.musicBus ?? ctx.destination;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.0025, when); // natural chorus detune

    const osc2Mix = ctx.createGain();
    osc2Mix.gain.value = 0.28;

    // Bright pick pluck settling into warm hollow-body sustain
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5400, freq * 7.5), when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 2.1), when + 0.11);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(vol * 0.42, when + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + dur);

    osc1.connect(filter);
    osc2.connect(osc2Mix);
    osc2Mix.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    if (this.delaySend) gain.connect(this.delaySend);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + dur + 0.02);
    osc2.stop(when + dur + 0.02);
  }

  /** Warm rounded electric bass guitar */
  private playElectricBass(ctx: AudioContext, freq: number, when: number, vol: number, dur: number): void {
    const bus = this.musicBus ?? ctx.destination;
    const sub = ctx.createOscillator();
    const body = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, when);
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq * 2, when);

    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.22;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, when);
    filter.frequency.exponentialRampToValueAtTime(190, when + 0.16);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);

    sub.connect(filter);
    body.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    sub.start(when);
    body.start(when);
    sub.stop(when + dur + 0.02);
    body.stop(when + dur + 0.02);
  }

  /** Wooden Balafon / Marimba bar with mallet attack */
  private playBalafon(ctx: AudioContext, freq: number, when: number, vol: number, dur: number): void {
    const bus = this.musicBus ?? ctx.destination;
    const fund = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, when);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 3.98, when); // classic wooden marimba 4th harmonic

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0006, when + dur);

    harmGain.gain.setValueAtTime(0.0001, when);
    harmGain.gain.linearRampToValueAtTime(vol * 0.34, when + 0.002);
    harmGain.gain.exponentialRampToValueAtTime(0.0004, when + 0.045);

    fund.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(bus);
    if (this.delaySend) gain.connect(this.delaySend);

    fund.start(when);
    harm.start(when);
    fund.stop(when + dur + 0.02);
    harm.stop(when + 0.055);
  }

  /** Likembe / Kalimba metallic tine */
  private playLikembe(ctx: AudioContext, freq: number, when: number, vol: number, dur: number): void {
    const bus = this.musicBus ?? ctx.destination;
    const osc = ctx.createOscillator();
    const tine = ctx.createOscillator();
    const gain = ctx.createGain();
    const tineGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * 2.92, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0006, when + dur);

    tineGain.gain.setValueAtTime(0.0001, when);
    tineGain.gain.linearRampToValueAtTime(vol * 0.25, when + 0.003);
    tineGain.gain.exponentialRampToValueAtTime(0.0004, when + dur * 0.32);

    osc.connect(gain);
    tine.connect(tineGain);
    tineGain.connect(gain);
    gain.connect(bus);
    if (this.delaySend) gain.connect(this.delaySend);

    osc.start(when);
    tine.start(when);
    osc.stop(when + dur + 0.02);
    tine.stop(when + dur * 0.36);
  }

  /** Warm Afrobeat / Rumba brass & organ chord stab */
  private playChordStab(ctx: AudioContext, freqs: number[], when: number, vol: number, dur: number): void {
    const bus = this.musicBus ?? ctx.destination;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1650, when);
    filter.frequency.exponentialRampToValueAtTime(880, when + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + dur);

    filter.connect(gain);
    gain.connect(bus);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, when);
      osc.connect(filter);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    }
  }

  /** Punchy Kick / Ngoma Bass */
  private playKick(ctx: AudioContext, when: number, vol = 0.14): void {
    const bus = this.musicBus ?? ctx.destination;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.12);
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.2);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(when);
    osc.stop(when + 0.21);
  }

  /** Crisp Snare / Rimshot */
  private playSnare(ctx: AudioContext, when: number, vol = 0.055): void {
    const bus = this.musicBus ?? ctx.destination;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, when);
    bp.Q.value = 1.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol, when);
    nGain.gain.exponentialRampToValueAtTime(0.0008, when + 0.095);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(bus);
    noise.start(when);
    noise.stop(when + 0.1);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, when);
    body.frequency.exponentialRampToValueAtTime(125, when + 0.05);
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(vol * 0.75, when);
    bGain.gain.exponentialRampToValueAtTime(0.001, when + 0.07);
    body.connect(bGain);
    bGain.connect(bus);
    body.start(when);
    body.stop(when + 0.075);
  }

  /** Djembe / Conga hand drum */
  private playDjembe(ctx: AudioContext, type: 'tone' | 'slap', when: number): void {
    const bus = this.musicBus ?? ctx.destination;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (type === 'tone') {
      osc.frequency.setValueAtTime(235, when);
      osc.frequency.exponentialRampToValueAtTime(148, when + 0.09);
      gain.gain.setValueAtTime(0.052, when);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + 0.13);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(when);
      osc.stop(when + 0.14);
    } else {
      osc.frequency.setValueAtTime(380, when);
      osc.frequency.exponentialRampToValueAtTime(195, when + 0.055);
      gain.gain.setValueAtTime(0.04, when);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + 0.075);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(when);
      osc.stop(when + 0.08);
    }
  }

  /** Iconic African metallic Agogo double-bell */
  private playAgogoBell(ctx: AudioContext, when: number, high: boolean): void {
    const bus = this.musicBus ?? ctx.destination;
    const base = high ? 1080 : 785;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const gain = ctx.createGain();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(base, when);
    o2.type = 'sine';
    o2.frequency.setValueAtTime(base * 2.41, when);

    const o2g = ctx.createGain();
    o2g.gain.value = 0.25;

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.022, when + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + 0.095);

    o1.connect(gain);
    o2.connect(o2g);
    o2g.connect(gain);
    gain.connect(bus);
    o1.start(when);
    o2.start(when);
    o1.stop(when + 0.1);
    o2.stop(when + 0.1);
  }

  /** Expressive Shekere / Cabasa shaker */
  private playShekere(ctx: AudioContext, when: number, accent: boolean): void {
    const bus = this.musicBus ?? ctx.destination;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(accent ? 4400 : 5400, when);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.024 : 0.011, when);
    gain.gain.exponentialRampToValueAtTime(0.0006, when + (accent ? 0.055 : 0.038));
    src.connect(hp);
    hp.connect(gain);
    gain.connect(bus);
    src.start(when);
    src.stop(when + 0.06);
  }

  private scheduleSongStep(
    ctx: AudioContext,
    song: GeneratedSong,
    globalStep: number,
    when: number,
    stepDur: number
  ): void {
    const isSectionB = globalStep >= 64;
    const phraseStep = globalStep % 64;
    const bar = Math.floor(phraseStep / 16);
    const s = phraseStep % 16;
    const p = song.preset;

    // 1. Drums & Percussion
    if (p.kickPattern[s]) this.playKick(ctx, when, s === 0 ? 0.15 : 0.115);
    if (p.snarePattern[s]) this.playSnare(ctx, when, isSectionB ? 0.06 : 0.046);
    if (p.djembeTone[s]) this.playDjembe(ctx, 'tone', when);
    if (p.djembeSlap[s]) this.playDjembe(ctx, 'slap', when);
    if (p.bellPattern[s]) this.playAgogoBell(ctx, when, s % 8 === 0 || s === 10);
    if (s % 2 === 0 || (isSectionB && s % 4 === 3)) {
      this.playShekere(ctx, when, s % 4 === 0);
    }

    // 2. Electric Bass
    const bassDeg = song.bassPhrase[phraseStep];
    if (bassDeg !== null) {
      const f = this.degreeToFreq(song, bassDeg, -2);
      this.playElectricBass(ctx, f, when, 0.135, stepDur * 3.1);
    }

    // 3. Warm Brass / Organ Chord Stabs (on bar start & syncopated accent in section B)
    if (p.brassChords && (s === 0 || (isSectionB && s === 10))) {
      const rootDeg = song.chords[bar];
      const freqs = [
        this.degreeToFreq(song, rootDeg, 0),
        this.degreeToFreq(song, rootDeg + 2, 0),
        this.degreeToFreq(song, rootDeg + 4, 0),
      ];
      this.playChordStab(ctx, freqs, when, s === 0 ? 0.022 : 0.017, stepDur * (s === 0 ? 6.2 : 3.2));
    }

    // 4. Lead Melody (Congolese Electric Guitar or Likembe/Balafon)
    const leadDeg = isSectionB ? song.leadPhraseB[phraseStep] : song.leadPhraseA[phraseStep];
    if (leadDeg !== null) {
      const f = this.degreeToFreq(song, leadDeg, 0);
      if (p.guitarLead) {
        this.playAfricanGuitar(ctx, f, when, isSectionB ? 0.056 : 0.048, stepDur * 2.5);
      } else {
        this.playLikembe(ctx, f, when, 0.056, stepDur * 2.8);
      }
    }

    // 5. Interlocking Counter-Melody (Balafon / Likembe)
    const counterDeg = song.counterPhrase[phraseStep];
    if (counterDeg !== null) {
      const f = this.degreeToFreq(song, counterDeg, 0);
      if (p.balafonLead) {
        this.playBalafon(ctx, f, when, 0.044, stepDur * 2.2);
      } else {
        this.playLikembe(ctx, f, when, 0.032, stepDur * 2.1);
      }
    }
  }

  public startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;

    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 58;

      filter.type = 'lowpass';
      filter.frequency.value = 200;

      gain.gain.value = 0.018;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.engineOsc = osc;
      this.engineGain = gain;
    } catch {
      // Ignore audio initialization errors
    }
  }

  public updateEngine(speedKmh: number, active: boolean): void {
    if (this.muted || !active) {
      this.stopEngine();
      return;
    }
    if (!this.engineOsc || !this.engineGain || !this.ctx) {
      this.startEngine();
      return;
    }
    const targetFreq = 48 + Math.min(180, speedKmh) * 0.52;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
    this.engineGain.gain.setTargetAtTime(0.018, this.ctx.currentTime, 0.08);
  }

  public stopEngine(): void {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // Ignore
      }
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch {
        // Ignore
      }
      this.engineGain = null;
    }
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.setValueAtTime(1046.5, now + 0.06);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playFuel(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playCheckpoint(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }

  public playHit(heavy: boolean = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 150 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.26 : 0.16));

    gain.gain.setValueAtTime(heavy ? 0.16 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.28 : 0.18));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.29 : 0.19));
  }

  public playNearMiss(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playLowFuelTick(dt: number): void {
    this.lowFuelBeepCooldown -= dt;
    if (this.lowFuelBeepCooldown > 0) return;
    this.lowFuelBeepCooldown = 1.1;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSiren(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pattern = [
      { freq: 720, offset: 0, dur: 0.14 },
      { freq: 960, offset: 0.15, dur: 0.14 },
      { freq: 720, offset: 0.3, dur: 0.14 },
      { freq: 960, offset: 0.45, dur: 0.18 },
    ];
    pattern.forEach(({ freq, offset, dur }) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    });
  }

  public playMissionComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    });
  }

  public playGameOver(): void {
    this.stopEngine();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [392, 349.23, 293.66, 220];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }
}

export const soundEngine = new SoundEngine();
