import { note, tone } from './dsp';
import { arpeggio, BELL, GLINT, KALIMBA, seasonSound, spreadValue } from './seasonKit';
import { glide, pad, pluck, wind } from './voices';

/**
 * The Wheel of the Year turning (cues season.spring … season.winter). Each one starts with the
 * wooden dial clicking round to its notch, then plays the new season's motif:
 *   spring: a rising kalimba arpeggio and birdsong
 *   summer: a warm swelling chord with sunlit glints
 *   autumn: a gust of wind, falling harp notes and rustling leaves
 *   winter: icy celesta bells, frosty sparkle and a cold breath of air
 * Every number is sound design: seconds, hertz, or a 0..1 level, as its field name says.
 */

const SPRING = {
  frame: { seconds: 2.6, seed: 1, wet: 0.3, fadeSeconds: 0.8 },
  kalimba: { notes: ['G5', 'B5', 'D6', 'G6'], start: 0.3, step: 0.1, amp: 0.32 },
  /** Birdsong: two quick chirps up, a trill down, one more chirp. */
  chirps: [
    { start: 0.85, duration: 0.07, from: 2600, to: 4200, amp: 0.12 },
    { start: 0.95, duration: 0.07, from: 2800, to: 4400, amp: 0.12 },
    { start: 1.15, duration: 0.16, from: 3400, to: 2700, amp: 0.1, vibrato: 140 },
    { start: 1.4, duration: 0.06, from: 3000, to: 4300, amp: 0.08 },
  ],
};

const SUMMER = {
  frame: { seconds: 2.6, seed: 2, wet: 0.35, fadeSeconds: 0.9 },
  chord: { notes: ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], start: 0.22, duration: 1.9, amp: 0.07, swell: 0.45 },
  glints: { notes: ['A5', 'D6', 'F#6', 'A6'], start: 0.5, step: 0.13, amp: 0.09 },
};

const AUTUMN = {
  frame: { seconds: 2.8, seed: 3, wet: 0.3, fadeSeconds: 0.8 },
  /** A gust that rises and falls over the whole sound. */
  gust: { start: 0.1, duration: 1.9, baseHz: 350, swingHz: 700, level: 0.14, levelCurve: 1.5, resonance: 2 },
  harp: { notes: ['E5', 'C5', 'A4', 'E4'], start: 0.32, step: 0.17, amp: 0.38, decay: 0.996 },
  /** Leaves rustling at random moments. */
  leaves: {
    count: 16,
    start: { from: 0.3, spread: 1.1 },
    duration: { from: 0.03, spread: 0.03 },
    centerHz: { from: 3500, spread: 2500 },
    level: 0.07,
    resonance: 3,
  },
};

const WINTER = {
  frame: { seconds: 3, seed: 4, wet: 0.5, roomSize: 1.3, fadeSeconds: 1 },
  /** A cold breath that brightens as it goes. */
  breath: { start: 0.1, duration: 1.9, baseHz: 2500, riseHz: 2000, level: 0.045, resonance: 2 },
  bells: { notes: ['B5', 'E6', 'G#6', 'B6', 'E7'], start: 0.3, step: 0.12, amp: 0.18 },
  /** Frosty sparkles, each a short upward glint. */
  sparkles: {
    count: 12,
    fromHz: { from: 5000, spread: 3000 },
    start: { from: 0.6, spread: 1.1 },
    duration: 0.04,
    rise: 1.15,
    amp: 0.04,
  },
};

const spring = (): Float32Array =>
  seasonSound(SPRING.frame, (sound) => {
    arpeggio(SPRING.kalimba, (start, freq) =>
      tone(sound, { start, freq, amp: SPRING.kalimba.amp, partials: KALIMBA }),
    );
    for (const chirp of SPRING.chirps) {
      glide(sound, chirp);
    }
  });

const summer = (): Float32Array =>
  seasonSound(SUMMER.frame, (sound) => {
    const { chord, glints } = SUMMER;
    for (const name of chord.notes) {
      pad(sound, {
        start: chord.start,
        duration: chord.duration,
        freq: note(name),
        amp: chord.amp,
        swell: chord.swell,
      });
    }
    arpeggio(glints, (start, freq) => tone(sound, { start, freq, amp: glints.amp, partials: GLINT }));
  });

const autumn = (): Float32Array =>
  seasonSound(AUTUMN.frame, (sound, rand) => {
    const { gust, harp, leaves } = AUTUMN;
    wind(sound, {
      start: gust.start,
      duration: gust.duration,
      center: (progress) => gust.baseHz + gust.swingHz * Math.sin(Math.PI * progress),
      level: (progress) => gust.level * Math.sin(Math.PI * progress) ** gust.levelCurve,
      resonance: gust.resonance,
      rand,
    });
    arpeggio(harp, (start, freq) => pluck(sound, { start, freq, amp: harp.amp, decay: harp.decay, rand }));
    for (let leaf = 0; leaf < leaves.count; leaf++) {
      const start = spreadValue(leaves.start, rand);
      wind(sound, {
        start,
        duration: spreadValue(leaves.duration, rand),
        center: () => spreadValue(leaves.centerHz, rand),
        level: () => leaves.level,
        resonance: leaves.resonance,
        rand,
      });
    }
  });

const winter = (): Float32Array =>
  seasonSound(WINTER.frame, (sound, rand) => {
    const { breath, bells, sparkles } = WINTER;
    wind(sound, {
      start: breath.start,
      duration: breath.duration,
      center: (progress) => breath.baseHz + breath.riseHz * progress,
      level: (progress) => breath.level * Math.sin(Math.PI * progress),
      resonance: breath.resonance,
      rand,
    });
    arpeggio(bells, (start, freq) => tone(sound, { start, freq, amp: bells.amp, partials: BELL }));
    for (let sparkle = 0; sparkle < sparkles.count; sparkle++) {
      const from = spreadValue(sparkles.fromHz, rand);
      const start = spreadValue(sparkles.start, rand);
      glide(sound, { start, duration: sparkles.duration, from, to: from * sparkles.rise, amp: sparkles.amp });
    }
  });

export const SEASON_SOUNDS = {
  'season.spring': spring,
  'season.summer': summer,
  'season.autumn': autumn,
  'season.winter': winter,
} as const;
