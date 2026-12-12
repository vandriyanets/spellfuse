import type { ContentDB } from '../content/db';
import type { CardDef, Effect } from '../content/schema';
import {
  attackTargets,
  canAttack,
  costOf,
  fusionCost,
  pickCandidates,
  pickSpecOf,
  reactionFor,
  reactionKeyFor,
  type SourceKind,
  spellCost,
} from '../engine/engine';
import { type Action, type GameState, HIDDEN, type PlayerId, type TargetRef } from '../engine/types';

const HOSTILE = new Set(['damage', 'destroy', 'freeze', 'hush', 'transform']);

/** Rough desirability of a target, used to prune large target lists. */
function rankTargets(
  s: GameState,
  pid: PlayerId,
  effects: Effect[],
  cands: TargetRef[],
  limit: number,
): TargetRef[] {
  if (cands.length <= limit) return cands;
  const hostile = effects.some(
    (e) => HOSTILE.has(e.do) || (e.do === 'bounce' && e.target !== 'friendly-unit'),
  );
  const score = (t: TargetRef) => {
    if (t.kind === 'hero') return (t.player === pid) === hostile ? -100 : 5;
    const u =
      s.players[0].board.find((x) => x.uid === t.uid) ?? s.players[1].board.find((x) => x.uid === t.uid);
    if (!u) return -100;
    const mine = u.owner === pid;
    const value = u.attack + u.health + u.keywords.length + u.attunement * 2;
    return mine === hostile ? -100 + value : value;
  };
  return cands
    .map((t) => [t, score(t)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([t]) => t);
}

function targetsFor(
  db: ContentDB,
  s: GameState,
  pid: PlayerId,
  effects: Effect[],
  kind: SourceKind,
  limit: number,
): (TargetRef | undefined)[] | null {
  const spec = pickSpecOf(effects);
  if (!spec) return [undefined];
  const cands = pickCandidates(db, s, pid, spec.target, { kind, filter: spec.filter });
  if (!cands.length) return kind === 'spell' || kind === 'power' ? null : [undefined];
  return rankTargets(s, pid, effects, cands, limit);
}

export interface CandidateOptions {
  targetLimit: number;
  fusionTargetLimit: number;
}

const DEFAULTS: CandidateOptions = { targetLimit: 6, fusionTargetLimit: 2 };

/** Plausible actions for the active player (excluding endTurn). Some may still be illegal. */
export function candidateActions(db: ContentDB, s: GameState, opts: CandidateOptions = DEFAULTS): Action[] {
  const out: Action[] = [];
  if (s.phase !== 'main') return out;
  const pid = s.active;
  const p = s.players[pid];
  const rules = db.rules;
  const spells: { uid: number; def: CardDef }[] = [];

  for (const inst of p.hand) {
    if (inst.cardId === HIDDEN) continue;
    const def = db.cards.get(inst.cardId);
    if (!def) continue;
    if (def.type === 'unit') {
      if (p.board.length >= rules.boardSize || costOf(db, inst) > p.mana) continue;
      const arrive = def.effects.filter((e) => e.on === 'arrive');
      for (const target of targetsFor(db, s, pid, arrive, 'unit', opts.targetLimit) ?? []) {
        out.push({ type: 'playUnit', uid: inst.uid, target });
      }
      continue;
    }
    if (def.type === 'glyph') {
      if (p.glyphs.length < rules.maxGlyphs && costOf(db, inst) <= p.mana) {
        out.push({ type: 'setGlyph', uid: inst.uid });
      }
    } else {
      if (!def.noFuse && def.cost > 0) spells.push({ uid: inst.uid, def });
      if (spellCost(db, p, inst) <= p.mana) {
        for (const overcharge of def.overcharge ? [false, true] : [false]) {
          const effects = overcharge ? def.overcharge!.effects : def.effects;
          for (const target of targetsFor(db, s, pid, effects, 'spell', opts.targetLimit) ?? []) {
            out.push({ type: 'castSpell', uid: inst.uid, target, ...(overcharge ? { overcharge } : {}) });
          }
        }
      }
    }
    // Infusion
    if (p.mana >= rules.infusionCost) {
      for (const u of p.board) {
        if (u.infusions.length >= rules.maxInfusions) continue;
        if (!u.ascended && u.infusions.length === 1) {
          const key = reactionKeyFor(u.infusions[0]!, def.element);
          const prisms =
            key === 'prism' ? ['fire+fire', 'water+water', 'fire+earth', 'water+air'] : [undefined];
          for (const prism of prisms) {
            const r = reactionFor(db, key, prism);
            if (!r) continue;
            for (const reactionTarget of targetsFor(db, s, pid, r.effects, 'reaction', 2) ?? [undefined]) {
              out.push({ type: 'infuse', uid: inst.uid, unit: u.uid, reactionTarget, prism });
            }
          }
        } else {
          out.push({ type: 'infuse', uid: inst.uid, unit: u.uid });
        }
      }
    }
  }

  // Fusion
  if (p.fusionsThisTurn < rules.fusionsPerTurn) {
    for (let i = 0; i < spells.length; i++) {
      for (let j = i + 1; j < spells.length; j++) {
        const A = spells[i]!;
        const B = spells[j]!;
        const ia = p.hand.find((c) => c.uid === A.uid)!;
        const ib = p.hand.find((c) => c.uid === B.uid)!;
        if (fusionCost(db, p, ia, ib) > p.mana) continue;
        const tA = targetsFor(db, s, pid, A.def.effects, 'spell', opts.fusionTargetLimit);
        const tB = targetsFor(db, s, pid, B.def.effects, 'spell', opts.fusionTargetLimit);
        if (!tA || !tB) continue;
        const key = reactionKeyFor(A.def.element, B.def.element);
        const prisms =
          key === 'prism' ? ['fire+fire', 'water+water', 'earth+earth', 'fire+earth'] : [undefined];
        for (const prism of prisms) {
          const r = reactionFor(db, key, prism);
          if (!r) continue;
          const tR = targetsFor(db, s, pid, r.effects, 'reaction', 2) ?? [undefined];
          for (const a of tA) {
            for (const b of tB) {
              for (const reactionTarget of tR) {
                out.push({
                  type: 'fuse',
                  a: { uid: A.uid, target: a },
                  b: { uid: B.uid, target: b },
                  reactionTarget,
                  prism,
                });
              }
            }
          }
        }
      }
    }
  }

  // Hero power
  const hero = db.heroes.get(p.heroId);
  if (hero && !p.heroPowerUsed && p.mana >= rules.heroPowerCost) {
    for (const target of targetsFor(db, s, pid, hero.power.effects, 'power', opts.targetLimit) ?? []) {
      out.push({ type: 'heroPower', target });
    }
  }

  // Attacks
  for (const u of p.board) {
    if (!canAttack(s, u)) continue;
    for (const target of attackTargets(s, u)) out.push({ type: 'attack', attacker: u.uid, target });
  }
  return out;
}
