import type { RuleErrorInfo } from '../../engine';
import { tUi } from '../../i18n/core';
import { db } from './constants';

/** A refused action, in the player's language (card names are already localized in the db). */
export function ruleErrorText(error: RuleErrorInfo): string {
  const card = error.cardId ? (db.cards.get(error.cardId)?.name ?? error.cardId) : '';
  return tUi(`ruleError.${error.code}`, { card });
}
