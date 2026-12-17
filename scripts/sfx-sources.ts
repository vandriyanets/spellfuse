import type { CueId } from '../src/audio/cues';
import { SEASON_SOUNDS } from './sfx-synth/seasons';

/**
 * Where every sound comes from: files inside the unzipped Kenney packs (all CC0, see public/sfx/CREDITS.md).
 * The order matches the variants: the first file becomes <cue>-1.m4a. `maxSec` trims long files (with a fade).
 * To swap a sound, change the path here and run `pnpm sfx:import <folder with the packs>`.
 * The few sounds no pack has are synthesized instead (SYNTH_SOURCES, `pnpm sfx:synth`).
 */
const I = 'kenney_interfaceSounds/Audio/';
const C = 'kenney_casino-audio/Audio/';
const R = 'RPGsounds_Kenney/OGG/';
const J = 'jingleSounds_Kenney/OGG/';

/** Sounds rendered from code by `pnpm sfx:synth` (one variant each). */
export const SYNTH_SOURCES = SEASON_SOUNDS;
export type SynthCueId = keyof typeof SYNTH_SOURCES;

export const SFX_SOURCES: Record<Exclude<CueId, SynthCueId>, { files: string[]; maxSec?: number }> = {
  'ui.click': { files: [`${I}click_002.ogg`, `${I}click_003.ogg`, `${I}click_005.ogg`] },
  'ui.hover': { files: [`${I}tick_001.ogg`, `${I}tick_002.ogg`] },
  'ui.back': { files: [`${I}back_002.ogg`, `${I}back_004.ogg`] },
  'ui.toggle': { files: [`${I}toggle_001.ogg`, `${I}toggle_002.ogg`] },
  'ui.page': { files: [`${R}bookFlip2.ogg`, `${R}bookFlip3.ogg`] },
  'ui.pick': { files: [`${I}confirmation_001.ogg`] },
  'ui.error': { files: [`${I}error_008.ogg`, `${I}error_007.ogg`] },
  'card.draw': { files: [`${C}card-slide-3.ogg`, `${C}card-slide-7.ogg`, `${C}card-slide-8.ogg`] },
  'card.select': { files: [`${C}card-slide-4.ogg`, `${C}card-slide-5.ogg`] },
  'card.play': {
    files: [`${C}card-place-1.ogg`, `${C}card-place-2.ogg`, `${C}card-place-3.ogg`, `${C}card-place-4.ogg`],
  },
  'card.shuffle': { files: [`${C}card-shuffle.ogg`], maxSec: 1.4 },
  'card.burn': { files: [`${C}card-shove-3.ogg`] },
  'glyph.set': { files: [`${R}metalClick.ogg`] },
  'glyph.trigger': { files: [`${R}metalLatch.ogg`] },
  'spell.cast': { files: [`${I}glass_004.ogg`] },
  fusion: { files: [`${J}jingles_STEEL/jingles_STEEL04.ogg`] },
  reaction: { files: [`${I}glass_001.ogg`] },
  infuse: { files: [`${I}drop_002.ogg`, `${I}drop_003.ogg`] },
  ascend: { files: [`${J}jingles_STEEL/jingles_STEEL09.ogg`] },
  countered: { files: [`${I}minimize_006.ogg`] },
  power: { files: [`${I}confirmation_004.ogg`] },
  summon: { files: [`${I}pluck_001.ogg`, `${I}pluck_002.ogg`] },
  buff: { files: [`${I}maximize_006.ogg`] },
  heal: { files: [`${I}maximize_008.ogg`] },
  armor: { files: [`${C}chips-collide-1.ogg`, `${C}chips-collide-2.ogg`] },
  barrier: { files: [`${I}glass_003.ogg`] },
  freeze: { files: [`${I}scratch_005.ogg`] },
  hush: { files: [`${I}minimize_008.ogg`] },
  transform: { files: [`${I}maximize_009.ogg`] },
  bounce: { files: [`${C}card-shove-4.ogg`] },
  echo: { files: [`${I}glass_005.ogg`] },
  mana: { files: [`${C}chips-handle-3.ogg`, `${C}chips-handle-4.ogg`] },
  attack: { files: [`${R}cloth1.ogg`, `${R}cloth2.ogg`] },
  swing: { files: [`${R}knifeSlice.ogg`, `${R}knifeSlice2.ogg`] },
  hit: { files: [`${R}bookPlace1.ogg`, `${R}bookPlace2.ogg`, `${R}bookPlace3.ogg`] },
  'hit.hero': { files: [`${R}dropLeather.ogg`] },
  faint: { files: [`${R}cloth3.ogg`] },
  equip: { files: [`${R}drawKnife2.ogg`, `${R}drawKnife3.ogg`] },
  'weapon.break': { files: [`${R}chop.ogg`] },
  'weapon.buff': { files: [`${R}drawKnife1.ogg`] },
  fatigue: { files: [`${I}error_005.ogg`] },
  'turn.mine': { files: [`${J}jingles_PIZZA/jingles_PIZZA16.ogg`] },
  'turn.theirs': { files: [`${J}jingles_PIZZA/jingles_PIZZA00.ogg`] },
  win: { files: [`${J}jingles_PIZZA/jingles_PIZZA02.ogg`] },
  lose: { files: [`${J}jingles_PIZZA/jingles_PIZZA01.ogg`] },
  tie: { files: [`${J}jingles_PIZZA/jingles_PIZZA03.ogg`] },
};
