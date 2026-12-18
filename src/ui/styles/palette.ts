/**
 * Colors needed in TypeScript: SVG attributes, motion values and sprite defaults, which can't always
 * read CSS variables. Where one mirrors a CSS token, its comment names the token; keep the two in step.
 * Everywhere else in src/ui, colors come from here or from the CSS tokens (src/repo/cssTokens.test.ts).
 */

/** `--gold`: honey gold, the default accent. */
export const GOLD = '#c99a3d';

/** The warm light of a Health pastille bursting or popping in (`--cream`'s light), as "r g b". */
export const HALO_SPARK_RGB = '255 244 220';

/** Guardian's riveted steel shield: gradient stops, rim, bevel and rivets. */
export const STEEL = {
  highlight: '#f2f5f8',
  mid: '#a6afb9',
  midLight: '#c7ced6',
  shadow: '#5b646e',
  rim: '#3e464f',
  bevel: '#eef2f6',
  rivet: '#e8ecf0',
  rivetRim: '#4a525b',
  shine: '#fff',
} as const;

/** Lifebond's heart: gradient from a pale pink core to deep rose, with a light rim. */
export const HEART = { core: '#ffd1dc', mid: '#e2577e', edge: '#a52a52', rim: '#fff0f3' } as const;

/** Each action rune's sigil color (Fuse takes the colors of its pair instead). */
export const RUNE_TONE = {
  play: '#5f9e4a',
  cast: '#8a67b4',
  overcharge: '#d99a2b',
  fuse: GOLD,
  infuse: '#3489a8',
  equip: '#8d8f99',
  glyph: '#6b6f8a',
} as const;

/** The moving highlight on a tilted card. */
export const TILT_SHEEN = { core: 'rgb(255 255 255 / 0.55)', edge: 'rgb(255 255 255 / 0)' } as const;

/** Light of the dust drifting over the main menu. */
export const MENU_DUST_LIGHT = '#fff2c8';

/** Battlefield sprites (defaults; a battlefield can recolor the main shape). */
export const SPRITE_COLORS = {
  leaf: '#c88a3a',
  leafVein: 'rgb(60 40 20 / 0.4)',
  seed: '#fffaf0',
  seedStem: '#d8cdb4',
  petal: '#f6c1d4',
  snow: '#ffffff',
  snowGlow: 'rgb(255 255 255 / 0.6)',
  dot: '#fff7e0',
  smoke: 'rgb(230 220 210 / 0.22)',
  ember: '#ffb35a',
  firefly: '#f4f19a',
  mote: 'rgb(255 246 220 / 0.7)',
  bat: '#3b2b33',
  batEye: '#ffe7a8',
  spider: '#2d2422',
  spiderEye: '#fff6dc',
  butterfly: '#e88a3a',
  butterflySpot: '#fff4d6',
  butterflyBody: '#3a2a1c',
  moth: '#d9c8a6',
  mothBody: '#8a7458',
  dragonfly: '#4fb3c8',
  dragonflyWing: 'rgb(220 245 255 / 0.65)',
  dragonflyWingEdge: 'rgb(160 210 230 / 0.8)',
  dragonflyEye: '#2c5c6a',
  fish: '#f08a3c',
  fishStripe: '#fff3e0',
  fishEye: '#2a1c10',
  mouse: '#8e7a68',
  mouseEar: '#e9b8a8',
  mouseEye: '#2a1c10',
  mouseNose: '#d97a7a',
} as const;
