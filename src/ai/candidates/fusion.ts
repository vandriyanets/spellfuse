import type { ContentDB } from '../../content/db';
import type { Element } from '../../content/schema';
import { fusionCost, reactionFor, reactionKeyFor, spellFusionCost } from '../../engine';
import { PRISM_KEY } from '../../engine/queries/costs';
import type { Action, GameState, TargetRef } from '../../engine/types';
import { targetsFor } from './targets';
import { type CandidateOptions, FUSION_PRISMS, type KnownCard } from './types';

type Targets = (TargetRef | undefined)[];

interface ReactionChoice {
  prism: string | undefined;
  reactionTargets: Targets;
}

/** Each Reaction two elements can make (several for a Prism), with a few targets for it. */
function reactionChoices(
  db: ContentDB,
  state: GameState,
  elements: [Element, Element],
  options: CandidateOptions,
): ReactionChoice[] {
  const key = reactionKeyFor(...elements);
  const prisms = key === PRISM_KEY ? FUSION_PRISMS : [undefined];
  return prisms.flatMap((prism) => {
    const reaction = reactionFor(db, key, prism);
    if (!reaction) {
      return [];
    }
    const request = {
      pid: state.active,
      effects: reaction.effects,
      kind: 'reaction',
      limit: options.reactionTargetLimit,
    } as const;
    return [{ prism, reactionTargets: targetsFor(db, state, request) ?? [undefined] }];
  });
}

const spellTargets = (db: ContentDB, state: GameState, spell: KnownCard, options: CandidateOptions) =>
  targetsFor(db, state, {
    pid: state.active,
    effects: spell.def.effects,
    kind: 'spell',
    limit: options.fusionTargetLimit,
  });

/** Every pair of two lists, in order (the first list varies slowest). */
const pairs = <First, Second>(firsts: First[], seconds: Second[]): [First, Second][] =>
  firsts.flatMap((first) => seconds.map((second): [First, Second] => [first, second]));

/** Fuse two spells from hand: each target of the first × each of the second × each Reaction choice. */
function pairFusions(
  db: ContentDB,
  state: GameState,
  [first, second]: [KnownCard, KnownCard],
  options: CandidateOptions,
): Action[] {
  const player = state.players[state.active];
  if (fusionCost(db, player, first.inst, second.inst) > player.mana) {
    return [];
  }
  const firstTargets = spellTargets(db, state, first, options);
  const secondTargets = spellTargets(db, state, second, options);
  if (!firstTargets || !secondTargets) {
    return [];
  }
  const choices = reactionChoices(db, state, [first.def.element, second.def.element], options);
  return choices.flatMap(({ prism, reactionTargets }) =>
    pairs(pairs(firstTargets, secondTargets), reactionTargets).map(
      ([[firstTarget, secondTarget], reactionTarget]): Action => ({
        type: 'fuse',
        first: { uid: first.inst.uid, target: firstTarget },
        second: { uid: second.inst.uid, target: secondTarget },
        reactionTarget,
        prism,
      }),
    ),
  );
}

/** Every affordable pair of fusable spells, with a few ranked targets for each part and the Reaction. */
export function fusionActions(
  db: ContentDB,
  state: GameState,
  spells: KnownCard[],
  options: CandidateOptions,
): Action[] {
  return spells.flatMap((first, index) =>
    spells.slice(index + 1).flatMap((second) => pairFusions(db, state, [first, second], options)),
  );
}

/** Spells that can fuse with the one waiting on the Altar (the second half of a two-step fusion). */
export function altarActions(
  db: ContentDB,
  state: GameState,
  spells: KnownCard[],
  options: CandidateOptions,
): Action[] {
  const player = state.players[state.active];
  const altar = player.altar;
  if (!altar) {
    return [];
  }
  return spells.flatMap((spell) => {
    if (spellFusionCost(db, player, spell.inst) > player.mana) {
      return [];
    }
    const targets = spellTargets(db, state, spell, options);
    if (!targets) {
      return [];
    }
    const choices = reactionChoices(db, state, [altar.element, spell.def.element], options);
    return choices.flatMap(({ prism, reactionTargets }) =>
      pairs(targets, reactionTargets).map(
        ([target, reactionTarget]): Action => ({
          type: 'castSpell',
          uid: spell.inst.uid,
          target,
          fuse: true,
          reactionTarget,
          prism,
        }),
      ),
    );
  });
}
