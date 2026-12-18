/**
 * The AI's judgement, in evaluation points. Changing a weight changes how every AI plays:
 * check the effect with `pnpm sim` (docs/BALANCE.md) before keeping it.
 */

/** A unit on the board. */
export const UNIT_WEIGHT = {
  attack: 1.1,
  health: 0.9,
  /** A unit that is both strong and sturdy trades well: bonus per point of min(Attack, Health). */
  sturdiness: 0.25,
  attunement: 1.5,
  /** A Dawn, Dusk or Spellsong trigger keeps paying off. */
  repeatingTrigger: 1.5,
  /** A frozen unit loses this much of its Attack's value for the turn. */
  frozenPerAttack: 0.4,
} as const;

/** Keywords on a unit (per point of Attack where noted). */
export const KEYWORD_WEIGHT = {
  guardian: 1.2,
  barrierPerAttack: 0.5,
  barrierBase: 1,
  lifebondPerAttack: 0.4,
  ranged: 0.7,
  elusive: 0.6,
  /** A Cocoon leaves a 1/1 Web Spiderling behind. */
  cocoon: 2,
  /** Web freezes what the unit hits (worthless without Attack). */
  web: 0.8,
} as const;

/** Health plus Armor is worth most while low: the first points keep you alive. */
export const HERO_HEALTH_WEIGHT = {
  firstTierEnd: 10,
  firstTierPerPoint: 2,
  secondTierEnd: 20,
  secondTierPerPoint: 1.3,
  restPerPoint: 0.8,
  /** A dead hero, before the game-over check catches it. */
  dead: -1000,
} as const;

export const WEAPON_WEIGHT = {
  /** Each swing is worth most of its Attack (units hit back). */
  perSwingPoint: 0.7,
  lifebondPerSwingPoint: 0.3,
  rangedPerSwingPoint: 0.2,
  /** Swings beyond this many are too far away to count. */
  maxCountedSwings: 4,
} as const;

export const GLYPH_WEIGHT = {
  /** A set glyph is worth most of its printed value. */
  ofCardScore: 0.75,
  /** An enemy glyph we can't see gets an average value. */
  hidden: 3.5,
} as const;

export const STATE_WEIGHT = {
  win: 1e5,
  /** A draw is a little worse than an even game. */
  draw: -2e3,
  loss: -1e5,
  /** Cards beyond this many don't add value (the hand is nearly full). */
  maxCountedHand: 9,
  enemyCard: 1.6,
  /** Each mana crystal locked by Overcharge next turn. */
  lockedMana: 1.2,
  /** The enemy can kill us next turn. */
  lethalIncoming: -250,
  incomingPerDamage: 0.15,
  /** We threaten lethal while it's their turn. */
  lethalOutgoing: 60,
  /** Guardians absorb only part of the incoming damage. */
  guardianWallShare: 0.6,
} as const;

/** The default style of play (see Persona). */
export const DEFAULT_CARD_VALUE = 1.9;
export const DEFAULT_AGGRESSION = 1;

export const SEARCH = {
  /** A new action must beat doing nothing by this much (avoids pointless moves). */
  minimumGain: 0.05,
  /** Easy plays a little more recklessly and noisily. */
  easyAggression: 1.2,
  easyNoise: 14,
  hardAggression: 1.05,
  /** Hard AI search budget per decision. */
  hardBudgetMs: 600,
  /** Beam search: states kept per depth, children kept per state, and the deepest action sequence. */
  beamWidth: 8,
  beamExpand: 12,
  beamMaxDepth: 10,
  /** Enemy attacks looked at when estimating their reply. */
  replyAttacks: 8,
  /** Mixes the turn into the noise seed so each turn gets different noise. */
  noiseSeedPrime: 7919,
} as const;

/** Cards thrown back at the mulligan: anything this expensive, or a non-unit this expensive. */
export const MULLIGAN = {
  maxKeptCost: 4,
  maxKeptSpellCost: 3,
} as const;

/** How the deck builder and the draft AI value a card for a deck. */
export const DECK_WEIGHT = {
  /** Rarer cards tend to be stronger than their points show. */
  nonCommonBonus: 0.6,
  mainElement: 0.8,
  secondaryElement: 0.4,
  /** Spells feed fusions. */
  spell: 0.4,
  glyph: -0.6,
  /** The hero swings a weapon every turn. */
  weapon: 0.8,
  /** Cards this expensive often rot in hand. */
  expensiveCost: 7,
  expensive: -0.5,
  /** Per card the deck is short of (or over) its mana-curve target. */
  curveGap: 0.8,
  /** Units and spells wanted in a full deck; the shortfall bonus applies pro rata while building. */
  unitTarget: 15,
  unitShortBonus: 0.8,
  spellTarget: 11,
  spellShortBonus: 0.6,
  /** Glyphs and weapons beyond these counts are rarely useful. */
  maxGlyphs: 2,
  maxWeapons: 5,
  tooMany: -3,
  /** Late in the build, a deck with too few units stops taking non-units. */
  lateDeckSize: 20,
  minUnits: 13,
  fewUnits: -2,
} as const;

/** Random jitter is centred around 0. */
export const JITTER_CENTRE = 0.5;
