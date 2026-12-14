import { tr } from '../i18n/core';
import type { ContentDB } from './db';
import { type CardDef, type Effect, isPickTarget, type Keyword, type ReactionDef } from './schema';
import { weaponEffectText } from './weaponText';

const countWord = (n: number) => tr(`num.${n}`, { defaultValue: String(n) });

function statsText(attack: number, health: number) {
  if (health === 0 && attack !== 0) return tr('stats.attack', { sign: attack > 0 ? '+' : '', n: attack });
  if (attack === 0 && health !== 0) return tr('stats.health', { n: health });
  const s = (n: number) => (n >= 0 ? `+${n}` : String(n));
  return tr('stats.both', { a: s(attack), h: s(health) });
}

/** Effects whose target is a direct object. Languages with cases translate `target.<x>_acc` for them. */
const ACCUSATIVE = new Set(['freeze', 'hush', 'bounce', 'destroy', 'transform']);

function targetText(e: Effect, pronoun?: 'it' | 'them') {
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

const MANY = new Set(['all-enemy-units', 'all-units', 'all-friendly-units', 'all-other-friendly-units']);

export function effectText(db: ContentDB, e: Effect, pronoun?: 'it' | 'them'): string {
  const target = targetText(e, pronoun);
  const tokenDef = e.token && e.token !== 'trigger-card' ? db.cards.get(e.token) : undefined;
  const tokenStats = tokenDef?.type === 'unit' ? `${tokenDef.attack}/${tokenDef.health}` : '';
  let text: string;
  switch (e.do) {
    case 'damage':
    case 'heal':
    case 'armor':
    case 'costModify':
    case 'gainMana':
      text = tr(`do.${e.do}`, { amount: e.amount ?? 0, target });
      break;
    case 'draw':
      text = tr('do.draw', { count: e.amount ?? 1 });
      break;
    case 'summon':
      text = tr('do.summon', {
        count: e.count ?? 1,
        countWord: countWord(e.count ?? 1),
        stats: tokenStats,
        name: tokenDef?.name ?? e.token,
      });
      break;
    case 'buff': {
      const stats = statsText(e.attack ?? 0, e.health ?? 0);
      const duration = e.duration && e.duration !== 'permanent' ? tr(`duration.${e.duration}`) : '';
      text =
        e.target === 'self'
          ? tr('do.buff_self', { stats, duration })
          : tr('do.buff', { target, stats, duration });
      break;
    }
    case 'giveKeyword':
      text = tr('do.giveKeyword', { target, keyword: tr(`kw.${e.keyword}`) });
      break;
    case 'bounce':
      text =
        e.target === 'friendly-unit'
          ? tr('do.bounce_friendly', { target })
          : tr(MANY.has(e.target ?? '') ? 'do.bounce_many' : 'do.bounce', { target });
      break;
    case 'transform':
      text = tr('do.transform', { target, stats: tokenStats, name: tokenDef?.name ?? e.token });
      break;
    case 'addToHand':
      text =
        e.token === 'trigger-card'
          ? tr('do.addToHand_trigger')
          : tr('do.addToHand', { name: tokenDef?.name ?? e.token });
      break;
    case 'equip':
    case 'buffWeapon':
      text = weaponEffectText(e, tokenDef);
      break;
    default:
      text = tr(`do.${e.do}`, { target });
  }
  for (const c of ['spellsThisTurn', 'hasWeapon', 'enemyFrozen'] as const)
    if (e.if?.[c]) text = tr(`cond.${c}`, { text: text.charAt(0).toLowerCase() + text.slice(1) });
  return text;
}

const GROUPS = new Set(['all-enemy-units', 'all-friendly-units', 'all-other-friendly-units', 'all-units']);

/** Joins effect sentences; a repeated picked/group target becomes "it"/"them". */
export function effectsText(db: ContentDB, effects: Effect[]): string {
  const seen = new Set<string>();
  return effects
    .map((e) => {
      const t = e.target;
      let pronoun: 'it' | 'them' | undefined;
      if (t && seen.has(t) && (isPickTarget(t) || GROUPS.has(t))) pronoun = isPickTarget(t) ? 'it' : 'them';
      if (t) seen.add(t);
      return effectText(db, e, pronoun);
    })
    .join(' ');
}

export function keywordLabel(k: Keyword | 'attunement' | 'echo', n = 0) {
  return tr(`kw.${k}`, { n });
}

/** Rules text of a card as lines, generated from its data (or `textOverride`). */
export function cardRulesText(db: ContentDB, def: CardDef): string[] {
  if (def.textOverride) return [def.textOverride];
  const lines: string[] = [];
  const kws: string[] = (def.keywords ?? []).map((k) => tr(`kw.${k}`));
  if (def.attunement) kws.push(tr('kw.attunement', { n: def.attunement }));
  if (def.echo) kws.push(tr('kw.echo'));
  if (kws.length) lines.push(`${kws.join('. ')}.`);
  if (def.type === 'unit') {
    const order = ['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'] as const;
    for (const on of order) {
      const list = def.effects.filter((e) => e.on === on);
      if (list.length) lines.push(`${tr(`trigger.${on}`)}: ${effectsText(db, list)}`);
    }
  } else if (def.type === 'glyph') {
    lines.push(`${tr(`glyph.${def.glyph!.when}`)} ${effectsText(db, def.effects)}`);
  } else if (def.type === 'weapon') {
    if (def.effects.length) lines.push(`${tr('trigger.equip')}: ${effectsText(db, def.effects)}`);
  } else if (def.effects.length) {
    lines.push(effectsText(db, def.effects));
  }
  if (def.overcharge) {
    lines.push(
      tr('overchargeLine', { n: def.overcharge.lock, text: effectsText(db, def.overcharge.effects) }),
    );
  }
  return lines;
}

export function reactionText(db: ContentDB, r: ReactionDef) {
  return effectsText(db, r.effects);
}

export function infusionText(db: ContentDB, element: keyof ContentDB['elements']['elements']) {
  const t = db.elements.elements[element].infusion;
  const parts: string[] = [];
  if (t.attack || t.health) parts.push(statsText(t.attack, t.health));
  for (const k of t.keywords) parts.push(tr(`kw.${k}`));
  if (t.attunement) parts.push(tr('kw.attunement', { n: t.attunement }));
  return parts.join(', ');
}
