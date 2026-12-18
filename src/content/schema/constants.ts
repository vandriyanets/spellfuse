/** The vocabulary of the card database: every allowed enum value. */
export const ELEMENTS = ['fire', 'water', 'earth', 'air', 'arcane', 'nature', 'silk', 'harvest'] as const;
/** Elements a mage can have as main element; every pair of them has a Reaction. */
export const CORE_ELEMENTS = ['fire', 'water', 'earth', 'air', 'nature', 'silk', 'harvest'] as const;
/** Elements a deck can take as its secondary. Nature and Harvest belong to their own mages only. */
export const SECONDARY_ELEMENTS = ['fire', 'water', 'earth', 'air', 'silk'] as const;
/**
 * cocoon: when the unit faints, a Spiderling takes its place (Silk).
 * web: freezes any unit it deals damage to (Silk).
 * perennial: when the unit faints, it returns to its owner's hand the next time their Spring begins (Harvest).
 */
export const KEYWORDS = [
  'guardian',
  'swift',
  'ranged',
  'barrier',
  'lifebond',
  'elusive',
  'cocoon',
  'web',
  'perennial',
] as const;
/** The unit a Cocoon turns into. */
export const SPIDERLING = 'token-spiderling';
/** `addToHand` token meaning "the card that set off this glyph". */
export const TRIGGER_CARD = 'trigger-card';
export const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const;
export const CARD_TYPES = ['unit', 'spell', 'glyph', 'weapon'] as const;
/** Keywords a weapon may carry. */
export const WEAPON_KEYWORDS = ['lifebond', 'ranged'] as const;
/** `season`: when the owner's season turns (only mages who keep the Wheel of the Year have one). */
export const TRIGGERS = ['arrive', 'farewell', 'dawn', 'dusk', 'spellsong', 'season'] as const;
/** The Wheel of the Year, in order. */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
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
  'equip',
  'buffWeapon',
  'advanceSeason',
  'setSeason',
  'holdSeason',
  'seasonGift',
] as const;

export type Element = (typeof ELEMENTS)[number];
export type CoreElement = (typeof CORE_ELEMENTS)[number];
export type SecondaryElement = (typeof SECONDARY_ELEMENTS)[number];
export type Keyword = (typeof KEYWORDS)[number];
export type Rarity = (typeof RARITIES)[number];
export type CardType = (typeof CARD_TYPES)[number];
export type Trigger = (typeof TRIGGERS)[number];
export type Season = (typeof SEASONS)[number];
export type GlyphWhen = (typeof GLYPH_WHEN)[number];
export type PickTarget = (typeof PICK_TARGETS)[number];
export type AutoTarget = (typeof AUTO_TARGETS)[number];
export type TargetSpec = PickTarget | AutoTarget;
export type EffectAction = (typeof ACTIONS)[number];

const PICK_TARGET_SET: ReadonlySet<string> = new Set(PICK_TARGETS);
const ELEMENT_SET: ReadonlySet<string> = new Set(ELEMENTS);

export const isPickTarget = (target: TargetSpec | undefined): target is PickTarget =>
  !!target && PICK_TARGET_SET.has(target);

export const isElement = (value: string): value is Element => ELEMENT_SET.has(value);
