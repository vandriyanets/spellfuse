import type { ContentDB } from '../../content/db';
import { canWield, costOf, reactionFor, reactionKeyFor, spellCost } from '../../engine';
import { PRISM_KEY } from '../../engine/queries/costs';
import type { Action, GameState, Unit } from '../../engine/types';
import { targetsFor } from './targets';
import { type CandidateOptions, INFUSION_PRISMS, type KnownCard } from './types';

interface Context {
  db: ContentDB;
  state: GameState;
  options: CandidateOptions;
}

function unitPlays({ db, state, options }: Context, { inst, def }: KnownCard): Action[] {
  const player = state.players[state.active];
  if (player.board.length >= db.rules.boardSize || costOf(db, inst) > player.mana) {
    return [];
  }
  const effects = def.effects.filter((effect) => effect.on === 'arrive');
  const targets = targetsFor(db, state, {
    pid: state.active,
    effects,
    kind: 'unit',
    limit: options.targetLimit,
  });
  return (targets ?? []).map((target) => ({ type: 'playUnit', uid: inst.uid, target }));
}

function weaponEquips({ db, state, options }: Context, { inst, def }: KnownCard): Action[] {
  const player = state.players[state.active];
  if (!canWield(db, player) || costOf(db, inst) > player.mana) {
    return [];
  }
  const request = {
    pid: state.active,
    effects: def.effects,
    kind: 'weapon',
    limit: options.targetLimit,
  } as const;
  return (targetsFor(db, state, request) ?? []).map((target) => ({ type: 'equip', uid: inst.uid, target }));
}

function glyphSets({ db, state }: Context, { inst }: KnownCard): Action[] {
  const player = state.players[state.active];
  const fits = player.glyphs.length < db.rules.maxGlyphs && costOf(db, inst) <= player.mana;
  return fits ? [{ type: 'setGlyph', uid: inst.uid }] : [];
}

function spellCasts({ db, state, options }: Context, { inst, def }: KnownCard): Action[] {
  const player = state.players[state.active];
  if (spellCost(db, player, inst) > player.mana) {
    return [];
  }
  const modes = def.overcharge ? [false, true] : [false];
  return modes.flatMap((overcharge) => {
    const effects = overcharge && def.overcharge ? def.overcharge.effects : def.effects;
    const request = { pid: state.active, effects, kind: 'spell', limit: options.targetLimit } as const;
    return (targetsFor(db, state, request) ?? []).map(
      (target): Action => ({
        type: 'castSpell',
        uid: inst.uid,
        target,
        ...(overcharge ? { overcharge } : {}),
      }),
    );
  });
}

/** Infusing the unit's second element makes it Ascend: try a few Reaction targets (and Prism choices). */
function ascendingInfusions({ db, state, options }: Context, { inst, def }: KnownCard, unit: Unit): Action[] {
  const firstInfusion = unit.infusions[0];
  if (!firstInfusion) {
    return [];
  }
  const key = reactionKeyFor(firstInfusion, def.element);
  const prisms = key === PRISM_KEY ? INFUSION_PRISMS : [undefined];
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
    return (targetsFor(db, state, request) ?? [undefined]).map(
      (reactionTarget): Action => ({ type: 'infuse', uid: inst.uid, unit: unit.uid, reactionTarget, prism }),
    );
  });
}

function infusions(context: Context, card: KnownCard): Action[] {
  const { db, state } = context;
  const player = state.players[state.active];
  if (player.mana < db.rules.infusionCost) {
    return [];
  }
  return player.board
    .filter((unit) => unit.infusions.length < db.rules.maxInfusions)
    .flatMap((unit): Action[] =>
      !unit.ascended && unit.infusions.length === 1
        ? ascendingInfusions(context, card, unit)
        : [{ type: 'infuse', uid: card.inst.uid, unit: unit.uid }],
    );
}

/** Ways to use one hand card: play / cast (and Overcharge) / set, then infusions into each unit. */
export function cardActions(
  db: ContentDB,
  state: GameState,
  card: KnownCard,
  options: CandidateOptions,
): Action[] {
  const context: Context = { db, state, options };
  switch (card.def.type) {
    case 'unit':
      return unitPlays(context, card);
    case 'weapon':
      return weaponEquips(context, card);
    case 'glyph':
      return [...glyphSets(context, card), ...infusions(context, card)];
    case 'spell':
      return [...spellCasts(context, card), ...infusions(context, card)];
  }
}
