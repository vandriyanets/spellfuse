/** The vocabulary of the card database: every allowed enum value. */
export const ELEMENTS = ['fire', 'water', 'earth', 'air', 'arcane'] as const;
export const CORE_ELEMENTS = ['fire', 'water', 'earth', 'air'] as const;
export const KEYWORDS = ['guardian', 'swift', 'ranged', 'barrier', 'lifebond', 'elusive'] as const;
export const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const;
export const CARD_TYPES = ['unit', 'spell', 'glyph'] as const;
export const TRIGGERS = ['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'] as const;
export const GLYPH_WHEN = [
  'enemy-unit-played',
  'enemy-attacks',
  'enemy-spell',
  'friendly-unit-faints',
] as const;
export const DURATIONS = ['permanent', 'turn', 'until-your-next-turn'] as const;

/** Targets the player chooses. A card has at most one picked target, shared by all its effects. */
export const PICK_TARGETS = [
  'any-character',
  'enemy-character',
  'enemy-unit',
  'friendly-unit',
  'any-unit',
  'friendly-character',
] as const;

/** Targets resolved automatically. */
export const AUTO_TARGETS = [
  'self',
  'enemy-hero',
  'friendly-hero',
  'all-enemy-units',
  'all-friendly-units',
  'all-other-friendly-units',
  'all-units',
  'all-enemy-characters',
  'all-friendly-characters',
  'random-enemy-unit',
  'random-enemy-character',
  'random-other-enemy-unit',
  'neighbours',
  'trigger-unit',
] as const;

export const ACTIONS = [
  'damage',
  'heal',
  'armor',
  'draw',
  'summon',
  'buff',
  'giveKeyword',
  'freeze',
  'hush',
  'bounce',
  'destroy',
  'transform',
  'addToHand',
  'costModify',
  'counter',
  'gainMana',
] as const;

export type Element = (typeof ELEMENTS)[number];
export type CoreElement = (typeof CORE_ELEMENTS)[number];
export type Keyword = (typeof KEYWORDS)[number];
export type Rarity = (typeof RARITIES)[number];
export type CardType = (typeof CARD_TYPES)[number];
export type Trigger = (typeof TRIGGERS)[number];
export type GlyphWhen = (typeof GLYPH_WHEN)[number];
export type PickTarget = (typeof PICK_TARGETS)[number];
export type AutoTarget = (typeof AUTO_TARGETS)[number];
export type TargetSpec = PickTarget | AutoTarget;
export type EffectAction = (typeof ACTIONS)[number];

export const isPickTarget = (t: TargetSpec | undefined): t is PickTarget =>
  !!t && (PICK_TARGETS as readonly string[]).includes(t);
