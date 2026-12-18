import type { Element, ReactionDef } from '../../content/schema';
import { handCard, removeFromHand, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { reactionFor, reactionKeyFor } from '../queries/costs';
import { alive, findUnit } from '../queries/refs';
import { cleanup } from '../resolution';
import type { Action, PlayerId, TargetRef, Unit } from '../types';
import { addKeyword } from '../unitOps';

type InfuseAction = Extract<Action, { type: 'infuse' }>;

interface Ascension {
  reaction: ReactionDef;
  target: TargetRef | undefined;
}

function ownUnit(ctx: Ctx, pid: PlayerId, uid: number): Unit {
  const found = findUnit(ctx.state, uid);
  if (!found || found.player !== pid || !alive(found.unit)) {
    return fail('chooseOwnUnit');
  }
  return found.unit;
}

/** A unit's second, different infusion makes it Ascend: the two elements' Reaction fires. */
function ascensionFor(ctx: Ctx, unit: Unit, action: InfuseAction, element: Element): Ascension | null {
  const firstInfusion = unit.infusions[0];
  if (unit.ascended || unit.infusions.length !== 1 || !firstInfusion) {
    return null;
  }
  const key = reactionKeyFor(firstInfusion, element);
  const reaction = reactionFor(ctx.db, key, action.prism) ?? fail('choosePrism');
  const target = validatePick(ctx, {
    pid: unit.owner,
    effects: reaction.effects,
    target: action.reactionTarget,
    kind: 'reaction',
    required: false,
  });
  return { reaction, target };
}

export function doInfuse(ctx: Ctx, action: InfuseAction): void {
  const { state, db } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const { inst, def } = handCard(ctx, player, action.uid);
  if (def.type === 'unit' || def.type === 'weapon') {
    fail('onlySpellsInfuse');
  }
  if (player.mana < db.rules.infusionCost) {
    fail('notEnoughMana');
  }
  const unit = ownUnit(ctx, pid, action.unit);
  if (unit.infusions.length >= db.rules.maxInfusions) {
    fail('infusionsFull');
  }
  const ascension = ascensionFor(ctx, unit, action, def.element);
  player.mana -= db.rules.infusionCost;
  removeFromHand(player, inst.uid);
  player.graveyard.push(def.id);
  const trait = db.elements.elements[def.element].infusion;
  unit.attack += trait.attack;
  unit.maxHealth += trait.health;
  unit.health += trait.health;
  for (const keyword of trait.keywords) {
    addKeyword(unit, keyword);
  }
  unit.attunement += trait.attunement;
  unit.infusions.push(def.element);
  player.stats.infusions++;
  ctx.events.push({ type: 'infuse', player: pid, cardId: def.id, unit: unit.uid, element: def.element });
  if (ascension) {
    unit.ascended = true;
    player.stats.ascensions++;
    player.stats.reactions.push(ascension.reaction.id);
    ctx.events.push({ type: 'ascend', player: pid, unit: unit.uid, reaction: ascension.reaction.id });
    const source = { kind: 'reaction', player: pid, unitUid: unit.uid } as const;
    runEffects(ctx, ascension.reaction.effects, source, ascension.target);
  }
  cleanup(ctx);
}
