import type { TFunction } from 'i18next';
import { db, type HistoryEntry } from '../../store';

/** The row's headline: the card name(s), the hero power, or what kind of moment it was. */
export function entryTitle(e: HistoryEntry, t: TFunction): string {
  if (e.kind === 'power') return db.heroes.get(e.heroId ?? '')?.power.name ?? '';
  if (e.kind === 'glyphSet' && !e.cards.length) return t('history.hiddenGlyph');
  if (e.kind === 'dusk' || e.kind === 'turn') return t(`history.verb.${e.kind}`);
  return e.cards.map((id) => db.cards.get(id)?.name ?? id).join(' + ');
}

/**
 * The small line above the title: "played", "attacked Ember Fox", "fused"… `short` drops the
 * target (timeline rows show it as a badge instead).
 */
export function entryVerb(e: HistoryEntry, t: TFunction, short = false): string {
  if (e.kind === 'dusk' || e.kind === 'turn') return '';
  if (e.kind === 'cast' && e.overcharge) return t('history.verb.castOver');
  if (short && (e.kind === 'attack' || e.kind === 'infuse')) return t(`history.verbShort.${e.kind}`);
  return t(`history.verb.${e.kind}`, { target: e.target?.label ?? '' });
}

/** Element used to color the row: the first card's, or the hero's. */
export function entryElement(e: HistoryEntry) {
  const id = e.cards[0];
  if (id) return db.cards.get(id)?.element;
  return db.heroes.get(e.heroId ?? '')?.element;
}
