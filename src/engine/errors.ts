/**
 * Why the engine refused an action. The engine only reports a code (plus the card it is about, if any);
 * the UI translates it from `ruleError.<code>` in `src/i18n/locales/<lang>/ui.json`.
 */
export const RULE_ERROR_CODES = [
  'alreadyFused',
  'alreadyMulliganed',
  'altarEmpty',
  'boardFull',
  'cannotAttackYet',
  'cannotFuse',
  'cannotWield',
  'chooseAttacker',
  'chooseOwnUnit',
  'choosePrism',
  'chooseTarget',
  'differentSpells',
  'gameOver',
  'glyphAlreadySet',
  'glyphsAreSet',
  'glyphsFull',
  'guardianFirst',
  'heroAttacked',
  'infusionsFull',
  'invalidTarget',
  'mulliganFirst',
  'mulliganOver',
  'needWeapon',
  'noOvercharge',
  'notEnoughMana',
  'notGlyph',
  'notInHand',
  'notSpell',
  'notUnit',
  'notWeapon',
  'noValidTarget',
  'onlySpellsFuse',
  'onlySpellsInfuse',
  'powerUsed',
  'unitFrozen',
  'unknownCard',
  'unknownHero',
] as const;

export type RuleErrorCode = (typeof RULE_ERROR_CODES)[number];

/** A refused action: what went wrong and, for messages that name a card, which card. */
export interface RuleErrorInfo {
  code: RuleErrorCode;
  cardId?: string;
}

export class RuleError extends Error {
  readonly info: RuleErrorInfo;

  constructor(info: RuleErrorInfo) {
    super(info.cardId ? `${info.code} (${info.cardId})` : info.code);
    this.info = info;
  }
}

/** Refuse the action. A function declaration (not an arrow) so TypeScript narrows after the call. */
export function fail(code: RuleErrorCode, cardId?: string): never {
  throw new RuleError(cardId ? { code, cardId } : { code });
}
