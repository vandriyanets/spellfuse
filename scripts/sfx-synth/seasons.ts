import { buffer, glide, note, type Partial, pad, pluck, rng, tone, wind } from './dsp';
import { fadeOut, reverb } from './room';

/**
 * The Wheel of the Year turning (cues season.spring … season.winter). Each one starts with the
 * wooden dial clicking round to its notch, then plays the new season's motif:
 *   spring: a rising kalimba arpeggio and birdsong
 *   summer: a warm swelling chord with sunlit glints
 *   autumn: a gust of wind, falling harp notes and rustling leaves
 *   winter: icy celesta bells, frosty sparkle and a cold breath of air
 */

const KALIMBA: Partial[] = [
  [1, 1, 0.55],
  [2, 0.12, 0.18],
  [4.2, 0.18, 0.04],
];
const BELL: Partial[] = [
  [1, 1, 1.1],
  [2, 0.35, 0.55],
  [2.76, 0.3, 0.35],
  [5.4, 0.15, 0.12],
  [8.93, 0.08, 0.06],
];
const GLINT: Partial[] = [
  [1, 1, 0.9],
  [2, 0.2, 0.4],
  [3, 0.08, 0.2],
];
const KNOCK: Partial[] = [
  [1, 1, 0.014],
  [2.4, 0.5, 0.007],
];

/** The wooden dial turning a quarter: five clicks, slowing down as it settles under the notch. */
function ratchet(out: Float32Array, rand: () => number) {
  let t = 0;
  for (let i = 0; i < 5; i++) {
    tone(out, t, 820 + rand() * 60, 0.22 - i * 0.025, KNOCK, 0.001);
    wind(
      out,
      t,
      0.012,
      () => 2400,
      () => 0.35,
      2,
      rand,
    );
    t += 0.045 + i * 0.02;
  }
}

function spring() {
  const out = buffer(2.6);
  const rand = rng(1);
  ratchet(out, rand);
  ['G5', 'B5', 'D6', 'G6'].forEach((n, i) => {
    tone(out, 0.3 + i * 0.1, note(n), 0.32, KALIMBA);
  });
  glide(out, 0.85, 0.07, 2600, 4200, 0.12);
  glide(out, 0.95, 0.07, 2800, 4400, 0.12);
  glide(out, 1.15, 0.16, 3400, 2700, 0.1, 140);
  glide(out, 1.4, 0.06, 3000, 4300, 0.08);
  return fadeOut(reverb(out, 0.3), 0.8);
}

function summer() {
  const out = buffer(2.6);
  const rand = rng(2);
  ratchet(out, rand);
  for (const n of ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5']) pad(out, 0.22, 1.9, note(n), 0.07, 0.45);
  ['A5', 'D6', 'F#6', 'A6'].forEach((n, i) => {
    tone(out, 0.5 + i * 0.13, note(n), 0.09, GLINT);
  });
  return fadeOut(reverb(out, 0.35), 0.9);
}

function autumn() {
  const out = buffer(2.8);
  const rand = rng(3);
  ratchet(out, rand);
  wind(
    out,
    0.1,
    1.9,
    (k) => 350 + 700 * Math.sin(Math.PI * k),
    (k) => 0.14 * Math.sin(Math.PI * k) ** 1.5,
    2,
    rand,
  );
  ['E5', 'C5', 'A4', 'E4'].forEach((n, i) => {
    pluck(out, 0.32 + i * 0.17, note(n), 0.38, 0.996, rand);
  });
  for (let i = 0; i < 16; i++) {
    const t = 0.3 + rand() * 1.1;
    wind(
      out,
      t,
      0.03 + rand() * 0.03,
      () => 3500 + rand() * 2500,
      () => 0.07,
      3,
      rand,
    );
  }
  return fadeOut(reverb(out, 0.3), 0.8);
}

function winter() {
  const out = buffer(3);
  const rand = rng(4);
  ratchet(out, rand);
  wind(
    out,
    0.1,
    1.9,
    (k) => 2500 + 2000 * k,
    (k) => 0.045 * Math.sin(Math.PI * k),
    2,
    rand,
  );
  ['B5', 'E6', 'G#6', 'B6', 'E7'].forEach((n, i) => {
    tone(out, 0.3 + i * 0.12, note(n), 0.18, BELL);
  });
  for (let i = 0; i < 12; i++) {
    const f = 5000 + rand() * 3000;
    glide(out, 0.6 + rand() * 1.1, 0.04, f, f * 1.15, 0.04);
  }
  return fadeOut(reverb(out, 0.5, 1.3), 1);
}

export const SEASON_SOUNDS = {
  'season.spring': spring,
  'season.summer': summer,
  'season.autumn': autumn,
  'season.winter': winter,
} as const;
