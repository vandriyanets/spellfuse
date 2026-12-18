import { tRules } from '../i18n/core';
import type { ContentDB } from './db';
import { GROUP_TARGETS, SENTENCES } from './effectSentences';
import { type CardDef, type Effect, isPickTarget, type ReactionDef, TRIGGER_CARD } from './schema';
import { conditionText, type Pronoun, seasonTriggerLines, statsText, targetText } from './textParts';

/** Unit triggers in the order their lines appear on the card. */
const UNIT_TRIGGER_ORDER = ['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'] as const;

export function effectText(db: ContentDB, effect: Effect, pronoun?: Pronoun): string {
  const target = targetText(effect, pronoun);
  const token = effect.token && effect.token !== TRIGGER_CARD ? db.cards.get(effect.token) : undefined;
  const sentence = SENTENCES[effect.do];
  const text = sentence ? sentence({ db, effect, target, token }) : tRules(`do.${effect.do}`, { target });
  return conditionText(effect, text);
}

/** Joins effect sentences; a repeated picked/group target becomes "it"/"them". */
export function effectsText(db: ContentDB, effects: Effect[]): string {
  const seen = new Set<string>();
  return effects
    .map((effect) => {
      const target = effect.target;
      let pronoun: Pronoun | undefined;
      if (target && seen.has(target) && (isPickTarget(target) || GROUP_TARGETS.has(target))) {
        pronoun = isPickTarget(target) ? 'it' : 'them';
      }
      if (target) {
        seen.add(target);
      }
      return effectText(db, effect, pronoun);
    })
    .join(' ');
}

function keywordLine(def: CardDef): string | null {
  const keywords: string[] = (def.keywords ?? []).map((keyword) => tRules(`kw.${keyword}`));
  if (def.attunement) {
    keywords.push(tRules('kw.attunement', { value: def.attunement }));
  }
  if (def.echo) {
    keywords.push(tRules('kw.echo'));
  }
  return keywords.length ? `${keywords.join('. ')}.` : null;
}

function effectLines(db: ContentDB, def: CardDef): string[] {
  const text = (effects: Effect[]) => effectsText(db, effects);
  switch (def.type) {
    case 'unit':
      return [
        ...UNIT_TRIGGER_ORDER.flatMap((trigger) => {
          const triggered = def.effects.filter((effect) => effect.on === trigger);
          return triggered.length ? [`${tRules(`trigger.${trigger}`)}: ${text(triggered)}`] : [];
        }),
        ...seasonTriggerLines(def.effects, text),
      ];
    case 'glyph':
      return [`${tRules(`glyph.${def.glyph?.when}`)} ${text(def.effects)}`];
    case 'weapon':
      return def.effects.length ? [`${tRules('trigger.equip')}: ${text(def.effects)}`] : [];
    default:
      return def.effects.length ? [text(def.effects)] : [];
  }
}

/** Rules text of a card as lines, generated from its data (or `textOverride`). */
export function cardRulesText(db: ContentDB, def: CardDef): string[] {
  if (def.textOverride) {
    return [def.textOverride];
  }
  const keywords = keywordLine(def);
  const lines = [...(keywords ? [keywords] : []), ...effectLines(db, def)];
  if (def.overcharge) {
    const overcharged = effectsText(db, def.overcharge.effects);
    lines.push(tRules('overchargeLine', { value: def.overcharge.lock, text: overcharged }));
  }
  return lines;
}

export function reactionText(db: ContentDB, reaction: ReactionDef): string {
  return effectsText(db, reaction.effects);
}

export function infusionText(db: ContentDB, element: keyof ContentDB['elements']['elements']): string {
  const trait = db.elements.elements[element].infusion;
  const parts: string[] = [];
  if (trait.attack || trait.health) {
    parts.push(statsText(trait.attack, trait.health));
  }
  for (const keyword of trait.keywords) {
    parts.push(tRules(`kw.${keyword}`));
  }
  if (trait.attunement) {
    parts.push(tRules('kw.attunement', { value: trait.attunement }));
  }
  return parts.join(', ');
}
