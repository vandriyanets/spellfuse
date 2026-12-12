import { afterSpells, handCard, removeFromHand, spellEffects, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { fusionCost, reactionFor, reactionKeyFor } from '../queries/costs';
import { cleanup, fireGlyphs } from '../resolution';
import { type Action, other } from '../types';

export function doFuse(ctx: Ctx, act: Extract<Action, { type: 'fuse' }>) {
  const s = ctx.s;
  const db = ctx.db;
  const pid = s.active;
  const p = s.players[pid];
  if (p.fusionsThisTurn >= db.rules.fusionsPerTurn) fail('You already fused this turn');
  if (act.a.uid === act.b.uid) fail('Choose two different spells');
  const A = handCard(ctx, p, act.a.uid);
  const B = handCard(ctx, p, act.b.uid);
  for (const { def } of [A, B]) {
    if (def.type !== 'spell') fail('Only spells can be fused');
    if (def.noFuse || def.cost === 0) fail(`${def.name} can't be fused`);
  }
  const cost = fusionCost(db, p, A.inst, B.inst);
  if (p.mana < cost) fail('Not enough mana');
  const effA = spellEffects(A.def, act.a.overcharge);
  const effB = spellEffects(B.def, act.b.overcharge);
  const tA = validatePick(ctx, pid, effA, act.a.target, 'spell', true);
  const tB = validatePick(ctx, pid, effB, act.b.target, 'spell', true);
  const key = reactionKeyFor(A.def.element, B.def.element);
  const reaction = reactionFor(db, key, act.prism) ?? fail('Choose a Prism reaction');
  const tR = validatePick(ctx, pid, reaction.effects, act.reactionTarget, 'reaction', false);

  p.mana -= cost;
  p.spellDiscount = 0;
  removeFromHand(p, A.inst.uid);
  removeFromHand(p, B.inst.uid);
  if (act.a.overcharge) p.lockNext += A.def.overcharge!.lock;
  if (act.b.overcharge) p.lockNext += B.def.overcharge!.lock;
  p.fusionsThisTurn++;
  p.stats.fusions++;
  p.stats.played.push(A.def.id, B.def.id);
  p.graveyard.push(A.def.id, B.def.id);
  ctx.ev.push({ t: 'fusion', player: pid, a: A.def.id, b: B.def.id, reaction: reaction.id });

  const counter = { countered: false };
  fireGlyphs(ctx, other(pid), 'enemy-spell', { triggerCard: A.def.id, counter });
  if (counter.countered) {
    ctx.ev.push({ t: 'countered', player: pid, cardId: A.def.id });
    cleanup(ctx);
    return;
  }
  runEffects(ctx, effA, { kind: 'spell', player: pid, cardId: A.def.id }, tA);
  p.spellsThisTurn++;
  cleanup(ctx);
  if (s.phase !== 'main') return;
  runEffects(ctx, effB, { kind: 'spell', player: pid, cardId: B.def.id }, tB);
  p.spellsThisTurn++;
  cleanup(ctx);
  if (s.phase !== 'main') return;
  ctx.ev.push({ t: 'reaction', player: pid, reaction: reaction.id });
  p.stats.reactions.push(reaction.id);
  runEffects(ctx, reaction.effects, { kind: 'reaction', player: pid }, tR);
  cleanup(ctx);
  afterSpells(ctx, pid, [A, B]);
}
