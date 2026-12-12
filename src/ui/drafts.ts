import type { ContentDB } from '../content/db';
import type { Effect } from '../content/schema';
import {
  attackTargets,
  findUnit,
  fusionCost,
  pickCandidates,
  pickSpecOf,
  reactionFor,
  reactionKeyFor,
  type SourceKind,
} from '../engine/engine';
import type { Action, GameState, PlayerId, TargetRef } from '../engine/types';

/** An action the player is building step by step in the UI. `null` = skipped/none. */
export type Draft =
  | { kind: 'playUnit'; uid: number; slot?: number; target?: TargetRef | null }
  | { kind: 'castSpell'; uid: number; overcharge: boolean; target?: TargetRef | null }
  | {
      kind: 'fuse';
      a: number;
      b?: number;
      overA: boolean;
      overB: boolean;
      ta?: TargetRef | null;
      tb?: TargetRef | null;
      prism?: string;
      tr?: TargetRef | null;
      confirmed?: boolean;
    }
  | { kind: 'infuse'; uid: number; unit?: number; prism?: string; tr?: TargetRef | null }
  | { kind: 'heroPower'; target?: TargetRef | null }
  | { kind: 'attack'; attacker: number; target?: TargetRef | null };

export type Step =
  | { t: 'target'; field: string; prompt: string; candidates: TargetRef[]; optional: boolean }
  | { t: 'secondSpell'; prompt: string; candidates: number[] }
  | { t: 'unit'; prompt: string; candidates: number[] }
  | { t: 'prism'; prompt: string }
  | { t: 'confirm'; prompt: string };

const card = (db: ContentDB, s: GameState, pid: PlayerId, uid: number) => {
  const inst = s.players[pid].hand.find((c) => c.uid === uid);
  return inst ? { inst, def: db.cards.get(inst.cardId)! } : null;
};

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

export function fusionPartners(db: ContentDB, s: GameState, pid: PlayerId, a: number): number[] {
  const p = s.players[pid];
  const A = card(db, s, pid, a);
  if (!A) return [];
  return p.hand
    .filter((c) => {
      if (c.uid === a) return false;
      const d = db.cards.get(c.cardId);
      return !!d && d.type === 'spell' && !d.noFuse && d.cost > 0 && fusionCost(db, p, A.inst, c) <= p.mana;
    })
    .map((c) => c.uid);
}

export function reactionKeyOfDraft(db: ContentDB, s: GameState, pid: PlayerId, d: Draft): string | null {
  if (d.kind === 'fuse' && d.b !== undefined) {
    const A = card(db, s, pid, d.a);
    const B = card(db, s, pid, d.b);
    return A && B ? reactionKeyFor(A.def.element, B.def.element) : null;
  }
  if (d.kind === 'infuse' && d.unit !== undefined) {
    const u = findUnit(s, d.unit)?.unit;
    const C = card(db, s, pid, d.uid);
    if (u && C && !u.ascended && u.infusions.length === 1)
      return reactionKeyFor(u.infusions[0]!, C.def.element);
  }
  return null;
}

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
      return u
        ? {
            t: 'target',
            field: 'target',
            prompt: t('step.attackTarget'),
            candidates: attackTargets(s, u),
            optional: false,
          }
        : null;
    }
  }
}

const opt = (r: TargetRef | null | undefined) => r ?? undefined;

export function toAction(d: Draft): Action {
  switch (d.kind) {
    case 'playUnit':
      return { type: 'playUnit', uid: d.uid, slot: d.slot, target: opt(d.target) };
    case 'castSpell':
      return { type: 'castSpell', uid: d.uid, overcharge: d.overcharge || undefined, target: opt(d.target) };
    case 'fuse':
      return {
        type: 'fuse',
        a: { uid: d.a, target: opt(d.ta), overcharge: d.overA || undefined },
        b: { uid: d.b!, target: opt(d.tb), overcharge: d.overB || undefined },
        reactionTarget: opt(d.tr),
        prism: d.prism,
      };
    case 'infuse':
      return { type: 'infuse', uid: d.uid, unit: d.unit!, reactionTarget: opt(d.tr), prism: d.prism };
    case 'heroPower':
      return { type: 'heroPower', target: opt(d.target) };
    case 'attack':
      return { type: 'attack', attacker: d.attacker, target: d.target! };
  }
}

/** Fill a step's field on a draft (immutably). */
export function assign(d: Draft, field: string, value: unknown): Draft {
  return { ...d, [field]: value } as Draft;
}
