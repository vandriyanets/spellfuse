import type { ContentDB } from '../../content/db';
import type { CardDef } from '../../content/schema';
import { fusionCost, reactionFor, reactionKeyFor, spellFusionCost } from '../../engine';
import type { Action, GameState } from '../../engine/types';
import type { CandidateOptions } from '.';
import { targetsFor } from './targets';

/** A few strong Reactions to try for Arcane + Arcane (Prism). */
const PRISMS = ['fire+fire', 'water+water', 'earth+earth', 'fire+earth'];

/** Every affordable pair of fusable spells, with a few ranked targets for each part and the Reaction. */
export function fusionActions(
  db: ContentDB,
  s: GameState,
  spells: { uid: number; def: CardDef }[],
  opts: CandidateOptions,
): Action[] {
  const out: Action[] = [];
  const pid = s.active;
  const p = s.players[pid];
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
      for (const prism of key === 'prism' ? PRISMS : [undefined]) {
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
  return out;
}

/** Spells that can fuse with the one waiting on the Altar (the second half of a two-step fusion). */
export function altarActions(
  db: ContentDB,
  s: GameState,
  spells: { uid: number; def: CardDef }[],
  opts: CandidateOptions,
): Action[] {
  const out: Action[] = [];
  const pid = s.active;
  const p = s.players[pid];
  if (!p.altar) return out;
  for (const B of spells) {
    const inst = p.hand.find((c) => c.uid === B.uid)!;
    if (spellFusionCost(db, p, inst) > p.mana) continue;
    const tB = targetsFor(db, s, pid, B.def.effects, 'spell', opts.fusionTargetLimit);
    if (!tB) continue;
    const key = reactionKeyFor(p.altar.element, B.def.element);
    for (const prism of key === 'prism' ? PRISMS : [undefined]) {
      const r = reactionFor(db, key, prism);
      if (!r) continue;
      const tR = targetsFor(db, s, pid, r.effects, 'reaction', 2) ?? [undefined];
      for (const target of tB) {
        for (const reactionTarget of tR) {
          out.push({ type: 'castSpell', uid: B.uid, target, fuse: true, reactionTarget, prism });
        }
      }
    }
  }
  return out;
}
