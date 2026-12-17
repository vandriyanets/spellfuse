import type { ContentDB } from '../../../content/db';
import type { Effect } from '../../../content/schema';
import {
  attackTargets,
  findUnit,
  heroAttackTargets,
  pickCandidates,
  pickSpecOf,
  reactionFor,
  type SourceKind,
} from '../../../engine';
import type { GameState, PlayerId, TargetRef } from '../../../engine/types';
import { card, reactionKeyOfDraft } from './queries';
import type { Draft, Step } from './types';

function targetStep(
  db: ContentDB,
  s: GameState,
  pid: PlayerId,
  effects: Effect[],
  kind: SourceKind,
  field: string,
  prompt: string,
  value: TargetRef | null | undefined,
): Step | null {
  if (value !== undefined) return null;
  const spec = pickSpecOf(effects);
  if (!spec) return null;
  const candidates = pickCandidates(db, s, pid, spec.target, { kind, filter: spec.filter });
  if (!candidates.length) return null;
  return { t: 'target', field, prompt, candidates, optional: kind === 'reaction' };
}

const attackStep = (candidates: TargetRef[], t: (k: string) => string): Step => ({
  t: 'target',
  field: 'target',
  prompt: t('step.attackTarget'),
  candidates,
  optional: false,
});

/** The next choice the player must make, or null when the action is complete. */
export function nextStep(
  db: ContentDB,
  s: GameState,
  pid: PlayerId,
  d: Draft,
  t: (k: string) => string,
): Step | null {
  switch (d.kind) {
    case 'playUnit': {
      const C = card(db, s, pid, d.uid);
      if (!C) return null;
      return targetStep(
        db,
        s,
        pid,
        C.def.effects.filter((e) => e.on === 'arrive'),
        'unit',
        'target',
        t('step.arriveTarget'),
        d.target,
      );
    }
    case 'castSpell': {
      const C = card(db, s, pid, d.uid);
      if (!C) return null;
      const key = d.fuse ? reactionKeyOfDraft(db, s, pid, d) : null;
      if (key === 'prism' && !d.prism) return { t: 'prism', prompt: t('step.prism') };
      const effects = d.overcharge && C.def.overcharge ? C.def.overcharge.effects : C.def.effects;
      const spell = targetStep(db, s, pid, effects, 'spell', 'target', t('step.spellTarget'), d.target);
      if (spell || !key) return spell;
      const r = reactionFor(db, key, d.prism);
      return r
        ? targetStep(db, s, pid, r.effects, 'reaction', 'tr', `${r.name}: ${t('step.reactionTarget')}`, d.tr)
        : null;
    }
    case 'infuse': {
      if (d.unit === undefined) {
        const units = s.players[pid].board
          .filter((u) => u.infusions.length < db.rules.maxInfusions)
          .map((u) => u.uid);
        return { t: 'unit', prompt: t('step.infuseUnit'), candidates: units };
      }
      const key = reactionKeyOfDraft(db, s, pid, d);
      if (!key) return null;
      if (key === 'prism' && !d.prism) return { t: 'prism', prompt: t('step.prism') };
      const r = reactionFor(db, key, d.prism);
      return r
        ? targetStep(db, s, pid, r.effects, 'reaction', 'tr', `${r.name}: ${t('step.reactionTarget')}`, d.tr)
        : null;
    }
    case 'heroPower': {
      const hero = db.heroes.get(s.players[pid].heroId);
      return hero
        ? targetStep(db, s, pid, hero.power.effects, 'power', 'target', t('step.powerTarget'), d.target)
        : null;
    }
    case 'attack': {
      if (d.target !== undefined) return null;
      const u = findUnit(s, d.attacker)?.unit;
      return u ? attackStep(attackTargets(s, u), t) : null;
    }
    case 'heroAttack':
      return d.target !== undefined ? null : attackStep(heroAttackTargets(s, pid), t);
    case 'equip': {
      const C = card(db, s, pid, d.uid);
      return C
        ? targetStep(db, s, pid, C.def.effects, 'weapon', 'target', t('step.equipTarget'), d.target)
        : null;
    }
  }
}
