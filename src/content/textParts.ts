import { tr } from '../i18n/core';
import { type Effect, SEASONS } from './schema';

/** Small building blocks of the rules-text generator (text.ts). */

export const countWord = (n: number) => tr(`num.${n}`, { defaultValue: String(n) });

export function statsText(attack: number, health: number) {
  if (health === 0 && attack !== 0) return tr('stats.attack', { sign: attack > 0 ? '+' : '', n: attack });
  if (attack === 0 && health !== 0) return tr('stats.health', { n: health });
  const s = (n: number) => (n >= 0 ? `+${n}` : String(n));
  return tr('stats.both', { a: s(attack), h: s(health) });
}

/** Effects whose target is a direct object. Languages with cases translate `target.<x>_acc` for them. */
const ACCUSATIVE = new Set(['freeze', 'hush', 'bounce', 'destroy', 'transform']);

export function targetText(e: Effect, pronoun?: 'it' | 'them') {
  const t = e.target;
  if (!t) return '';
  const context = ACCUSATIVE.has(e.do) ? 'acc' : undefined;
  if (pronoun) return tr(`target.${pronoun}`, { context });
  let base =
    t === 'random-enemy-unit'
      ? tr('target.random-enemy-unit', { context, count: e.count ?? 1, countWord: countWord(e.count ?? 1) })
      : e.filter?.frozen
        ? tr(`target.frozen-${t}`, { context })
        : tr(`target.${t}`, { context });
  if (e.filter?.maxCost !== undefined) base = tr('target.maxCost', { base, n: e.filter.maxCost });
  if (e.filter?.maxAttack !== undefined) base = tr('target.maxAttack', { base, n: e.filter.maxAttack });
  return base;
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Wraps an effect sentence in its condition: "If you have a weapon, …", "In Winter, …". */
export function conditionText(e: Effect, text: string) {
  let out = text;
  for (const c of ['spellsThisTurn', 'hasWeapon', 'enemyFrozen'] as const)
    if (e.if?.[c]) out = tr(`cond.${c}`, { text: lower(out) });
  if (e.if?.season) out = tr('cond.season', { when: tr(`seasonIn.${e.if.season}`), text: lower(out) });
  return out;
}

/**
 * Lines for "when the season turns" effects. Those that ask for a season read "When Spring begins: …"
 * (the condition goes into the label instead of the sentence).
 */
export function seasonTriggerLines(effects: Effect[], text: (list: Effect[]) => string): string[] {
  const all = effects.filter((e) => e.on === 'season');
  const lines: string[] = [];
  const any = all.filter((e) => !e.if?.season);
  if (any.length) lines.push(`${tr('trigger.season')}: ${text(any)}`);
  for (const season of SEASONS) {
    const list = all.filter((e) => e.if?.season === season).map(({ if: _, ...e }) => e);
    if (list.length) lines.push(`${tr(`seasonBegins.${season}`)}: ${text(list)}`);
  }
  return lines;
}
