import type { ContentDB } from '../../../content/db';
import type { Effect } from '../../../content/schema';
import {
  attackTargets,
  findUnit,
  heroAttackTargets,
  pickCandidates,
  pickSpecOf,
  reactionFor,
  reactionKeyFor,
  type SourceKind,
} from '../../../engine';
import type { GameState, PlayerId, TargetRef } from '../../../engine/types';
import { card, fusionPartners, reactionKeyOfDraft } from './queries';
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
      const effects = d.overcharge && C.def.overcharge ? C.def.overcharge.effects : C.def.effects;
      return targetStep(db, s, pid, effects, 'spell', 'target', t('step.spellTarget'), d.target);
    }
    case 'fuse': {
      if (d.b === undefined)
        return {
          t: 'secondSpell',
          prompt: t('step.secondSpell'),
          candidates: fusionPartners(db, s, pid, d.a),
        };
      const A = card(db, s, pid, d.a);
      const B = card(db, s, pid, d.b);
      if (!A || !B) return null;
      const key = reactionKeyFor(A.def.element, B.def.element);
      if (key === 'prism' && !d.prism) return { t: 'prism', prompt: t('step.prism') };
      if (!d.confirmed) return { t: 'confirm', prompt: t('step.confirmFusion') };
      const effA = d.overA && A.def.overcharge ? A.def.overcharge.effects : A.def.effects;
      const effB = d.overB && B.def.overcharge ? B.def.overcharge.effects : B.def.effects;
      const sa = targetStep(db, s, pid, effA, 'spell', 'ta', `${A.def.name}: ${t('step.spellTarget')}`, d.ta);
      if (sa) return sa;
      const sb = targetStep(db, s, pid, effB, 'spell', 'tb', `${B.def.name}: ${t('step.spellTarget')}`, d.tb);
      if (sb) return sb;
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
