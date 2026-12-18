import type { TFunction } from 'i18next';
import { db, type HistoryEntry } from '../../store';

/** The row's headline: the card name(s), the hero power, or what kind of moment it was. */
export function entryTitle(entry: HistoryEntry, t: TFunction): string {
  if (entry.kind === 'power') {
    return db.heroes.get(entry.heroId ?? '')?.power.name ?? '';
  }
  if (entry.kind === 'glyphSet' && !entry.cards.length) {
    return t('history.hiddenGlyph');
  }
  if (entry.kind === 'dusk' || entry.kind === 'turn') {
    return t(`history.verb.${entry.kind}`);
  }
  return entry.cards.map((id) => db.cards.get(id)?.name ?? id).join(' + ');
}

/**
 * The small line above the title: "played", "attacked Ember Fox", "fused"… `short` drops the
 * target (timeline rows show it as a badge instead).
 */
export function entryVerb(entry: HistoryEntry, t: TFunction, short = false): string {
  if (entry.kind === 'dusk' || entry.kind === 'turn') {
    return '';
  }
  if (entry.kind === 'cast' && entry.overcharge) {
    return t('history.verb.castOver');
  }
  if (short && (entry.kind === 'attack' || entry.kind === 'infuse')) {
    return t(`history.verbShort.${entry.kind}`);
  }
  return t(`history.verb.${entry.kind}`, { target: entry.target?.label ?? '' });
}

/** Element used to color the row: the first card's, or the hero's. */
export function entryElement(entry: HistoryEntry) {
  const id = entry.cards[0];
  if (id) {
    return db.cards.get(id)?.element;
  }
  return db.heroes.get(entry.heroId ?? '')?.element;
}
