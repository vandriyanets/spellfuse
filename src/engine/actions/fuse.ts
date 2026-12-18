import type { Effect } from '../../content/schema';
import {
  afterSpells,
  type HandCard,
  handCard,
  removeFromHand,
  spellEffects,
  validatePick,
} from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { canFuse, fusionCost, reactionFor, reactionKeyFor } from '../queries/costs';
import { cleanup } from '../resolution';
import type { Action, PlayerId, PlayerState, SpellPlay, TargetRef } from '../types';
import { resolveReaction } from './reaction';
import { lockOvercharge, recordFusion, wasCountered } from './spellCommon';

type FuseAction = Extract<Action, { type: 'fuse' }>;

/** One half of a fusion, checked and ready to resolve. */
interface FusedSpell extends HandCard {
  play: SpellPlay;
  effects: Effect[];
  target: TargetRef | undefined;
}

function checkedHalf(ctx: Ctx, player: PlayerState, play: SpellPlay): HandCard {
  const card = handCard(ctx, player, play.uid);
  if (card.def.type !== 'spell') {
    fail('onlySpellsFuse');
  }
  if (!canFuse(card.def)) {
    fail('cannotFuse', card.def.id);
  }
  return card;
}

/** Validates a half's target up front, before anything is spent. */
function targetedHalf(ctx: Ctx, card: HandCard, play: SpellPlay): FusedSpell {
  const effects = spellEffects(card.def, play.overcharge);
  const pid = ctx.state.active;
  const target = validatePick(ctx, { pid, effects, target: play.target, kind: 'spell', required: true });
  return { ...card, play, effects, target };
}

function resolveHalf(ctx: Ctx, pid: PlayerId, spell: FusedSpell): void {
  runEffects(ctx, spell.effects, { kind: 'spell', player: pid, cardId: spell.def.id }, spell.target);
  ctx.state.players[pid].spellsThisTurn++;
  cleanup(ctx);
}

/** Fuses two spells from hand at once: both resolve, then their Reaction fires. */
export function doFuse(ctx: Ctx, action: FuseAction): void {
  const { state, db } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  if (player.fusionsThisTurn >= db.rules.fusionsPerTurn) {
    fail('alreadyFused');
  }
  if (action.first.uid === action.second.uid) {
    fail('differentSpells');
  }
  const firstCard = checkedHalf(ctx, player, action.first);
  const secondCard = checkedHalf(ctx, player, action.second);
  const cost = fusionCost(db, player, firstCard.inst, secondCard.inst);
  if (player.mana < cost) {
    fail('notEnoughMana');
  }
  const first = targetedHalf(ctx, firstCard, action.first);
  const second = targetedHalf(ctx, secondCard, action.second);
  const key = reactionKeyFor(first.def.element, second.def.element);
  const reaction = reactionFor(db, key, action.prism) ?? fail('choosePrism');
  const reactionTarget = validatePick(ctx, {
    pid,
    effects: reaction.effects,
    target: action.reactionTarget,
    kind: 'reaction',
    required: false,
  });

  player.mana -= cost;
  player.spellDiscount = 0;
  for (const spell of [first, second]) {
    removeFromHand(player, spell.inst.uid);
    lockOvercharge(player, spell.def, spell.play.overcharge);
    player.stats.played.push(spell.def.id);
    player.graveyard.push(spell.def.id);
  }
  recordFusion(ctx, { pid, firstCardId: first.def.id, secondCardId: second.def.id, reaction });

  if (wasCountered(ctx, pid, first.def.id)) {
    return;
  }
  for (const spell of [first, second]) {
    resolveHalf(ctx, pid, spell);
    if (state.phase !== 'main') {
      return;
    }
  }
  resolveReaction(ctx, pid, reaction, reactionTarget);
  afterSpells(ctx, pid, [first, second]);
}
