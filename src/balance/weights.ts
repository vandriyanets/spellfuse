/**
 * Every weight of the point-budget estimate, in points (1 mana ≈ 2 points). See docs/BALANCE.md.
 * They are first guesses refined by simulation: change them here, then run `pnpm cards:check` and `pnpm sim`.
 */

/** Expected number of units hit by an area effect on each side of the table. */
export const BOARD_ESTIMATE = {
  enemy: 3,
  friendly: 2.5,
  /** "All other friendly units" leaves the caster out: about half a unit fewer. */
  othersLess: 0.5,
} as const;

/** Points per point of damage, by what the damage can hit. */
export const DAMAGE_WEIGHT = {
  /** A chosen unit or character. */
  chosen: 1.5,
  enemyHero: 0.8,
  randomUnit: 1.2,
  randomCharacter: 1,
  /** Damage to all units also hits your own board. */
  allUnitsShare: 0.9,
  /** Neighbours: about 1.2 units hit. */
  neighbourCount: 1.2,
  fallback: 1,
} as const;

export const SUPPORT_WEIGHT = {
  healPerPoint: 0.5,
  /** Healing every friendly character is worth about twice a single heal. */
  healEveryoneFactor: 2,
  armorPerPoint: 0.7,
  cardDrawn: 3,
  /** A summoned token the database doesn't know. */
  unknownToken: 2,
  /** Spell discount per mana. */
  discountPerMana: 1.5,
  manaGained: 2,
} as const;

export const BUFF_WEIGHT = {
  /** Buffing a chosen friendly unit is a little worse than buffing the unit itself. */
  chosenReach: 0.9,
  /** Attack taken from enemies. */
  debuffPerAttack: 0.6,
  /** Temporary Attack. */
  temporaryPerAttack: 0.4,
  /** Keywords are valued as if given to a 3-Attack unit. */
  keywordAttack: 3,
} as const;

export const CONTROL_WEIGHT = {
  freezeTriggerUnit: 3.5,
  freezeChosen: 1.5,
  freezeRandom: 1.2,
  hushOne: 2,
  /** A mass hush often hits units that have nothing to lose. */
  hushBoardShare: 0.8,
  bouncePerEnemy: 3,
  bounceTriggerUnit: 4.5,
  bounceOwnUnit: 1,
  bounceFilteredUnit: 1.5,
  bounceUnit: 2.5,
  destroy: 8,
  /** A destroy with a filter (e.g. "with 2 or less Attack") hits less often. */
  filteredDestroyFactor: 0.6,
  transform: 7.5,
  counter: 8,
} as const;

export const CARD_WEIGHT = {
  /** Copying the card that set off a glyph (usually an enemy's good card). */
  copyTriggerCard: 5,
  addTokenCard: 2,
  /** A weapon token the database doesn't know. */
  unknownWeapon: 3,
  weaponBuffPerPoint: 1.2,
} as const;

/** Season effects: first guesses, to be checked by simulation. */
export const SEASON_WEIGHT = {
  advancePerStep: 1.5,
  setSeason: 1.5,
  holdPerTurn: 1,
  gift: 1.5,
} as const;

/** An effect with an `if` condition fires only some of the time. */
export const CONDITIONAL_FACTOR = 0.6;

/** How often a trigger fires over a unit's life, relative to Arrive. */
export const TRIGGER_WEIGHT: Record<string, number> = {
  arrive: 1,
  farewell: 0.8,
  dawn: 1.5,
  dusk: 1.5,
  spellsong: 1.5,
  // About every other turn on its own, more with Turn the Page.
  season: 1,
};

export const SPELL_WEIGHT = {
  /** Each crystal an Overcharge locks next turn. */
  overchargeLockPerMana: 1.6,
  /** Having the choice of two modes. */
  overchargeChoice: 0.5,
  /** The Echo copy. */
  echo: 1.5,
} as const;

export const KEYWORD_WEIGHT = {
  guardian: 1,
  swiftPerAttack: 0.35,
  swiftBase: 0.25,
  ranged: 1,
  barrierPerAttack: 0.5,
  barrierBase: 1,
  lifebondPerAttack: 0.5,
  elusive: 1,
  /**
   * A Cocoon is a Farewell that summons a 1/1 Web Spiderling. On paper that is 0.8 × its score;
   * simulation (docs/BALANCE.md) put it at about half that: the Spiderling rarely trades up.
   */
  cocoon: 1.2,
  /** Web only matters on a unit that deals damage. */
  web: 0.4,
  /** First guess, to be checked by simulation once Harvest cards exist. */
  perennial: 1.5,
  /** Points per point of Attunement. */
  attunement: 2,
} as const;

export const WEAPON_WEIGHT = {
  /** Every swing is worth ~0.6 of its Attack, because units hit back. */
  perSwingPoint: 0.6,
  /** Lifebond heals for each swing. */
  lifebondPerSwingPoint: 0.25,
  /** Ranged gets past Guardians. */
  ranged: 1,
} as const;

/** Budget: 2 points per mana, plus 1 for cards up to 6 mana; a 0-cost card gets 1 point. */
export const BUDGET = {
  pointsPerMana: 2,
  smallCardBonus: 1,
  smallCardMaxCost: 6,
  freeCard: 1,
  /** How far a score may stray from its budget before cards:check complains. */
  tolerance: 1.5,
} as const;

/** Scores and deltas are reported to two decimals. */
export const SCORE_PRECISION = 100;
