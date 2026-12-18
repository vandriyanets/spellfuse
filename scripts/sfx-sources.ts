import type { CueId } from '../src/audio/cues';
import { SEASON_SOUNDS } from './sfx-synth/seasons';

/**
 * Where every sound comes from: files inside the unzipped Kenney packs (all CC0, see public/sfx/CREDITS.md).
 * The order matches the variants: the first file becomes <cue>-1.m4a. `maxSec` trims long files (with a fade).
 * To swap a sound, change the path here and run `pnpm sfx:import <folder with the packs>`.
 * The few sounds no pack has are synthesized instead (SYNTH_SOURCES, `pnpm sfx:synth`).
 */
const INTERFACE = 'kenney_interfaceSounds/Audio/';
const CASINO = 'kenney_casino-audio/Audio/';
const RPG = 'RPGsounds_Kenney/OGG/';
const JINGLES = 'jingleSounds_Kenney/OGG/';

/** Sounds rendered from code by `pnpm sfx:synth` (one variant each). */
export const SYNTH_SOURCES = SEASON_SOUNDS;
export type SynthCueId = keyof typeof SYNTH_SOURCES;

export const SFX_SOURCES: Record<Exclude<CueId, SynthCueId>, { files: string[]; maxSec?: number }> = {
  'ui.click': {
    files: [`${INTERFACE}click_002.ogg`, `${INTERFACE}click_003.ogg`, `${INTERFACE}click_005.ogg`],
  },
  'ui.hover': { files: [`${INTERFACE}tick_001.ogg`, `${INTERFACE}tick_002.ogg`] },
  'ui.back': { files: [`${INTERFACE}back_002.ogg`, `${INTERFACE}back_004.ogg`] },
  'ui.toggle': { files: [`${INTERFACE}toggle_001.ogg`, `${INTERFACE}toggle_002.ogg`] },
  'ui.page': { files: [`${RPG}bookFlip2.ogg`, `${RPG}bookFlip3.ogg`] },
  'ui.pick': { files: [`${INTERFACE}confirmation_001.ogg`] },
  'ui.error': { files: [`${INTERFACE}error_008.ogg`, `${INTERFACE}error_007.ogg`] },
  'card.draw': {
    files: [`${CASINO}card-slide-3.ogg`, `${CASINO}card-slide-7.ogg`, `${CASINO}card-slide-8.ogg`],
  },
  'card.select': { files: [`${CASINO}card-slide-4.ogg`, `${CASINO}card-slide-5.ogg`] },
  'card.play': {
    files: [
      `${CASINO}card-place-1.ogg`,
      `${CASINO}card-place-2.ogg`,
      `${CASINO}card-place-3.ogg`,
      `${CASINO}card-place-4.ogg`,
    ],
  },
  'card.shuffle': { files: [`${CASINO}card-shuffle.ogg`], maxSec: 1.4 },
  'card.burn': { files: [`${CASINO}card-shove-3.ogg`] },
  'glyph.set': { files: [`${RPG}metalClick.ogg`] },
  'glyph.trigger': { files: [`${RPG}metalLatch.ogg`] },
  'spell.cast': { files: [`${INTERFACE}glass_004.ogg`] },
  fusion: { files: [`${JINGLES}jingles_STEEL/jingles_STEEL04.ogg`] },
  reaction: { files: [`${INTERFACE}glass_001.ogg`] },
  infuse: { files: [`${INTERFACE}drop_002.ogg`, `${INTERFACE}drop_003.ogg`] },
  ascend: { files: [`${JINGLES}jingles_STEEL/jingles_STEEL09.ogg`] },
  countered: { files: [`${INTERFACE}minimize_006.ogg`] },
  power: { files: [`${INTERFACE}confirmation_004.ogg`] },
  summon: { files: [`${INTERFACE}pluck_001.ogg`, `${INTERFACE}pluck_002.ogg`] },
  buff: { files: [`${INTERFACE}maximize_006.ogg`] },
  heal: { files: [`${INTERFACE}maximize_008.ogg`] },
  armor: { files: [`${CASINO}chips-collide-1.ogg`, `${CASINO}chips-collide-2.ogg`] },
  barrier: { files: [`${INTERFACE}glass_003.ogg`] },
  freeze: { files: [`${INTERFACE}scratch_005.ogg`] },
  hush: { files: [`${INTERFACE}minimize_008.ogg`] },
  transform: { files: [`${INTERFACE}maximize_009.ogg`] },
  bounce: { files: [`${CASINO}card-shove-4.ogg`] },
  echo: { files: [`${INTERFACE}glass_005.ogg`] },
  mana: { files: [`${CASINO}chips-handle-3.ogg`, `${CASINO}chips-handle-4.ogg`] },
  attack: { files: [`${RPG}cloth1.ogg`, `${RPG}cloth2.ogg`] },
  swing: { files: [`${RPG}knifeSlice.ogg`, `${RPG}knifeSlice2.ogg`] },
  hit: { files: [`${RPG}bookPlace1.ogg`, `${RPG}bookPlace2.ogg`, `${RPG}bookPlace3.ogg`] },
  'hit.hero': { files: [`${RPG}dropLeather.ogg`] },
  faint: { files: [`${RPG}cloth3.ogg`] },
  equip: { files: [`${RPG}drawKnife2.ogg`, `${RPG}drawKnife3.ogg`] },
  'weapon.break': { files: [`${RPG}chop.ogg`] },
  'weapon.buff': { files: [`${RPG}drawKnife1.ogg`] },
  fatigue: { files: [`${INTERFACE}error_005.ogg`] },
  'turn.mine': { files: [`${JINGLES}jingles_PIZZA/jingles_PIZZA16.ogg`] },
  'turn.theirs': { files: [`${JINGLES}jingles_PIZZA/jingles_PIZZA00.ogg`] },
  win: { files: [`${JINGLES}jingles_PIZZA/jingles_PIZZA02.ogg`] },
  lose: { files: [`${JINGLES}jingles_PIZZA/jingles_PIZZA01.ogg`] },
  tie: { files: [`${JINGLES}jingles_PIZZA/jingles_PIZZA03.ogg`] },
};
