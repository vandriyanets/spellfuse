import { attackTargets, findUnit, heroAttackTargets, reactionFor } from '../../../engine';
import { PRISM_KEY } from '../../../engine/queries/costs';
import { findHandCard, reactionKeyOfDraft } from './queries';
import { attackStep, type StepContext, targetStep } from './targetStep';
import type { Draft, Step } from './types';

export type { StepContext } from './targetStep';

/** The Prism choice, then the Reaction's target (when it picks one). */
function reactionStep(
  context: StepContext,
  key: string,
  draft: Extract<Draft, { kind: 'castSpell' | 'infuse' }>,
) {
  const { db, t } = context;
  if (key === PRISM_KEY && !draft.prism) {
    return { kind: 'prism', prompt: t('step.prism') } satisfies Step;
  }
  const reaction = reactionFor(db, key, draft.prism);
  if (!reaction) {
    return null;
  }
  return targetStep(context, {
    effects: reaction.effects,
    kind: 'reaction',
    field: 'reactionTarget',
    prompt: `${reaction.name}: ${t('step.reactionTarget')}`,
    value: draft.reactionTarget,
  });
}

function castStep(context: StepContext, draft: Extract<Draft, { kind: 'castSpell' }>): Step | null {
  const { db, state, pid, t } = context;
  const card = findHandCard(db, state, pid, draft.uid);
  if (!card) {
    return null;
  }
  const key = draft.fuse ? reactionKeyOfDraft(db, state, pid, draft) : null;
  if (key === PRISM_KEY && !draft.prism) {
    return { kind: 'prism', prompt: t('step.prism') };
  }
  const effects = draft.overcharge && card.def.overcharge ? card.def.overcharge.effects : card.def.effects;
  const prompt = t('step.spellTarget');
  const spell = targetStep(context, { effects, kind: 'spell', field: 'target', prompt, value: draft.target });
  if (spell || !key) {
    return spell;
  }
  return reactionStep(context, key, draft);
}

function infuseStep(context: StepContext, draft: Extract<Draft, { kind: 'infuse' }>): Step | null {
  const { db, state, pid, t } = context;
  if (draft.unit === undefined) {
    const units = state.players[pid].board
      .filter((unit) => unit.infusions.length < db.rules.maxInfusions)
      .map((unit) => unit.uid);
    return { kind: 'unit', prompt: t('step.infuseUnit'), candidates: units };
  }
  const key = reactionKeyOfDraft(db, state, pid, draft);
  return key ? reactionStep(context, key, draft) : null;
}

/** Playing a unit, using the hero power, or equipping: one optional or required target. */
function simpleTargetStep(
  context: StepContext,
  draft: Extract<Draft, { kind: 'playUnit' | 'heroPower' | 'equip' }>,
) {
  const { db, state, pid, t } = context;
  if (draft.kind === 'heroPower') {
    const hero = db.heroes.get(state.players[pid].heroId);
    const prompt = t('step.powerTarget');
    return hero
      ? targetStep(context, {
          effects: hero.power.effects,
          kind: 'power',
          field: 'target',
          prompt,
          value: draft.target,
        })
      : null;
  }
  const card = findHandCard(db, state, pid, draft.uid);
  if (!card) {
    return null;
  }
  const playing = draft.kind === 'playUnit';
  return targetStep(context, {
    effects: playing ? card.def.effects.filter((effect) => effect.on === 'arrive') : card.def.effects,
    kind: playing ? 'unit' : 'weapon',
    field: 'target',
    prompt: t(playing ? 'step.arriveTarget' : 'step.equipTarget'),
    value: draft.target,
  });
}

/** The next choice the player must make, or null when the action is complete. */
export function nextStep(context: StepContext, draft: Draft): Step | null {
  const { state, pid, t } = context;
  switch (draft.kind) {
    case 'playUnit':
    case 'heroPower':
    case 'equip':
      return simpleTargetStep(context, draft);
    case 'castSpell':
      return castStep(context, draft);
    case 'infuse':
      return infuseStep(context, draft);
    case 'attack': {
      const attacker = draft.target === undefined ? findUnit(state, draft.attacker)?.unit : undefined;
      return attacker ? attackStep(attackTargets(state, attacker), t) : null;
    }
    case 'heroAttack':
      return draft.target === undefined ? attackStep(heroAttackTargets(state, pid), t) : null;
  }
}
