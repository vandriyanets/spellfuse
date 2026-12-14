import type { ReactionDef } from '../../content/schema';
import { handCard, removeFromHand, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { reactionFor, reactionKeyFor } from '../queries/costs';
import { alive, findUnit } from '../queries/refs';
import { cleanup } from '../resolution';
import type { Action, TargetRef } from '../types';
import { addKeyword } from '../unitOps';

export function doInfuse(ctx: Ctx, act: Extract<Action, { type: 'infuse' }>) {
  const s = ctx.s;
  const db = ctx.db;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type === 'unit' || def.type === 'weapon') fail('Only spells and glyphs can be infused');
  if (p.mana < db.rules.infusionCost) fail('Not enough mana');
  const f = findUnit(s, act.unit);
  if (!f || f.player !== pid || !alive(f.unit)) fail('Choose one of your units');
  const u = f!.unit;
  if (u.infusions.length >= db.rules.maxInfusions) fail('That unit cannot hold more infusions');
  let reaction: ReactionDef | null = null;
  let tR: TargetRef | undefined;
  const ascends = !u.ascended && u.infusions.length === 1;
  if (ascends) {
    reaction =
      reactionFor(db, reactionKeyFor(u.infusions[0]!, def.element), act.prism) ??
      fail('Choose a Prism reaction');
    tR = validatePick(ctx, pid, reaction.effects, act.reactionTarget, 'reaction', false);
  }
  p.mana -= db.rules.infusionCost;
  removeFromHand(p, inst.uid);
  p.graveyard.push(def.id);
  const trait = db.elements.elements[def.element].infusion;
  u.attack += trait.attack;
  u.maxHealth += trait.health;
  u.health += trait.health;
  for (const k of trait.keywords) addKeyword(u, k);
  u.attunement += trait.attunement;
  u.infusions.push(def.element);
  p.stats.infusions++;
  ctx.ev.push({ t: 'infuse', player: pid, cardId: def.id, unit: u.uid, element: def.element });
  if (ascends && reaction) {
    u.ascended = true;
    p.stats.ascensions++;
    p.stats.reactions.push(reaction.id);
    ctx.ev.push({ t: 'ascend', player: pid, unit: u.uid, reaction: reaction.id });
    runEffects(ctx, reaction.effects, { kind: 'reaction', player: pid, unitUid: u.uid }, tR);
  }
  cleanup(ctx);
}
