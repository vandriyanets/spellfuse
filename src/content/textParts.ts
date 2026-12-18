import { tRules } from '../i18n/core';
import { type Effect, SEASONS } from './schema';

/** Small building blocks of the rules-text generator (text.ts). */

export const countWord = (count: number): string => tRules(`num.${count}`, { defaultValue: String(count) });

/** A stat change with its sign: "+2", "-1", "+0". */
export const signed = (value: number): string => (value >= 0 ? `+${value}` : String(value));

/** "+1 Attack", "+1 Health" or "+1/+1". */
export function statsText(attack: number, health: number): string {
  if (health === 0 && attack !== 0) {
    return tRules('stats.attack', { sign: attack > 0 ? '+' : '', value: attack });
  }
  if (attack === 0 && health !== 0) {
    return tRules('stats.health', { value: health });
  }
  return tRules('stats.both', { attack: signed(attack), health: signed(health) });
}

/** Effects whose target is a direct object. Languages with cases translate `target.<x>_acc` for them. */
const ACCUSATIVE = new Set(['freeze', 'hush', 'bounce', 'destroy', 'transform']);

export type Pronoun = 'it' | 'them';

function baseTargetText(effect: Effect, context: string | undefined): string {
  const target = effect.target;
  if (target === 'random-enemy-unit') {
    const count = effect.count ?? 1;
    return tRules('target.random-enemy-unit', { context, count, countWord: countWord(count) });
  }
  return effect.filter?.frozen
    ? tRules(`target.frozen-${target}`, { context })
    : tRules(`target.${target}`, { context });
}

export function targetText(effect: Effect, pronoun?: Pronoun): string {
  if (!effect.target) {
    return '';
  }
  const context = ACCUSATIVE.has(effect.do) ? 'acc' : undefined;
  if (pronoun) {
    return tRules(`target.${pronoun}`, { context });
  }
  let text = baseTargetText(effect, context);
  if (effect.filter?.maxCost !== undefined) {
    text = tRules('target.maxCost', { base: text, value: effect.filter.maxCost });
  }
  if (effect.filter?.maxAttack !== undefined) {
    text = tRules('target.maxAttack', { base: text, value: effect.filter.maxAttack });
  }
  return text;
}

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** Wraps an effect sentence in its condition: "If you have a weapon, …", "In Winter, …". */
export function conditionText(effect: Effect, text: string): string {
  let wrapped = text;
  for (const condition of ['spellsThisTurn', 'hasWeapon', 'enemyFrozen'] as const) {
    if (effect.if?.[condition]) {
      wrapped = tRules(`cond.${condition}`, { text: lowerFirst(wrapped) });
    }
  }
  if (effect.if?.season) {
    wrapped = tRules('cond.season', {
      when: tRules(`seasonIn.${effect.if.season}`),
      text: lowerFirst(wrapped),
    });
  }
  return wrapped;
}

/**
 * Lines for "when the season turns" effects. Those that ask for a season read "When Spring begins: …"
 * (the condition goes into the label instead of the sentence).
 */
export function seasonTriggerLines(effects: Effect[], text: (list: Effect[]) => string): string[] {
  const seasonal = effects.filter((effect) => effect.on === 'season');
  const lines: string[] = [];
  const everySeason = seasonal.filter((effect) => !effect.if?.season);
  if (everySeason.length) {
    lines.push(`${tRules('trigger.season')}: ${text(everySeason)}`);
  }
  for (const season of SEASONS) {
    const inSeason = seasonal
      .filter((effect) => effect.if?.season === season)
      .map(({ if: _condition, ...unconditional }) => unconditional);
    if (inSeason.length) {
      lines.push(`${tRules(`seasonBegins.${season}`)}: ${text(inSeason)}`);
    }
  }
  return lines;
}
