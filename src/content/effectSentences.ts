import { tRules } from '../i18n/core';
import type { ContentDB } from './db';
import { type CardDef, type Effect, TRIGGER_CARD } from './schema';
import { countWord, statsText } from './textParts';
import { weaponEffectText } from './weaponText';

/** Area targets: a repeated one reads "them", and Bounce uses its plural sentence. */
export const GROUP_TARGETS = new Set([
  'all-enemy-units',
  'all-units',
  'all-friendly-units',
  'all-other-friendly-units',
]);

export interface Phrase {
  db: ContentDB;
  effect: Effect;
  target: string;
  token: CardDef | undefined;
}

const tokenStats = (token: CardDef | undefined): string =>
  token?.type === 'unit' ? `${token.attack}/${token.health}` : '';

function buffSentence({ effect, target }: Phrase): string {
  const stats = statsText(effect.attack ?? 0, effect.health ?? 0);
  const duration =
    effect.duration && effect.duration !== 'permanent' ? tRules(`duration.${effect.duration}`) : '';
  return effect.target === 'self'
    ? tRules('do.buff_self', { stats, duration })
    : tRules('do.buff', { target, stats, duration });
}

function bounceSentence({ effect, target }: Phrase): string {
  if (effect.target === 'friendly-unit') {
    return tRules('do.bounce_friendly', { target });
  }
  return tRules(GROUP_TARGETS.has(effect.target ?? '') ? 'do.bounce_many' : 'do.bounce', { target });
}

const amountSentence = ({ effect, target }: Phrase): string =>
  tRules(`do.${effect.do}`, { amount: effect.amount ?? 0, target });

export const SENTENCES: Partial<Record<Effect['do'], (phrase: Phrase) => string>> = {
  damage: amountSentence,
  heal: amountSentence,
  armor: amountSentence,
  costModify: amountSentence,
  gainMana: amountSentence,
  draw: ({ effect }) => tRules('do.draw', { count: effect.amount ?? 1 }),
  summon: ({ effect, token }) =>
    tRules('do.summon', {
      count: effect.count ?? 1,
      countWord: countWord(effect.count ?? 1),
      stats: tokenStats(token),
      name: token?.name ?? effect.token,
    }),
  buff: buffSentence,
  giveKeyword: ({ effect, target }) =>
    tRules('do.giveKeyword', { target, keyword: tRules(`kw.${effect.keyword}`) }),
  bounce: bounceSentence,
  transform: ({ effect, target, token }) =>
    tRules('do.transform', { target, stats: tokenStats(token), name: token?.name ?? effect.token }),
  addToHand: ({ effect, token }) =>
    effect.token === TRIGGER_CARD
      ? tRules('do.addToHand_trigger')
      : tRules('do.addToHand', { name: token?.name ?? effect.token }),
  equip: ({ effect, token }) => weaponEffectText(effect, token),
  buffWeapon: ({ effect, token }) => weaponEffectText(effect, token),
  advanceSeason: ({ effect }) => tRules('do.advanceSeason', { count: effect.amount || 1 }),
  holdSeason: ({ effect }) => tRules('do.holdSeason', { count: effect.amount || 1 }),
  setSeason: ({ effect }) => tRules(`setSeason.${effect.season}`),
};
