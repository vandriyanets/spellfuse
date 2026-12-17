import type { Effect } from '../content/schema';
import { type Ctx, cardDef, type Source } from './context';
import { addCardToHand, dealDamage, drawCards, freezeUnit, heal, summon } from './primitives';
import { attunementOf, enemyHasFrozen, findUnit, isOver } from './queries/refs';
import { advanceSeason, blessing, holdSeason, runGift, seasonOf, setSeason } from './seasons';
import { resolveTargets } from './targeting';
import { HIDDEN, type PlayerId, type TargetRef, type Unit } from './types';
import { addKeyword, bounceUnit, hushUnit, transformUnit } from './unitOps';
import { buffWeapon, equipWeapon } from './weapons';

export function applyEffect(ctx: Ctx, e: Effect, src: Source, targets: TargetRef[]) {
  const s = ctx.s;
  const me = s.players[src.player];
  const amount = e.amount ?? 0;
  const isSpell = src.kind === 'spell' || src.kind === 'glyph';
  const bonus = isSpell ? attunementOf(s, src.player) : 0;
  const sun = isSpell ? (blessing(ctx, src.player)?.spellDamage ?? 0) : 0;
  const units = () =>
    targets
      .map((t) => (t.kind === 'unit' ? findUnit(s, t.uid)?.unit : undefined))
      .filter((u): u is Unit => !!u);
  const sourceUnit = src.kind === 'unit' ? findUnit(s, src.unitUid)?.unit : undefined;
  switch (e.do) {
    case 'damage':
      for (const t of targets) dealDamage(ctx, t, amount + bonus + sun, sourceUnit);
      break;
    case 'heal':
      for (const t of targets) heal(ctx, t, amount + bonus);
      break;
    case 'armor': {
      const pid = targets[0]?.kind === 'hero' ? targets[0].player : src.player;
      s.players[pid].armor += amount;
      ctx.ev.push({ t: 'armor', player: pid, amount });
      break;
    }
    case 'draw':
      drawCards(ctx, src.player, amount || 1);
      break;
    case 'summon':
      for (let i = 0; i < (e.count ?? 1); i++) summon(ctx, src.player, e.token!, src);
      break;
    case 'buff':
      for (const u of units()) {
        const a = e.attack ?? 0;
        const h = e.health ?? 0;
        const dur = e.duration ?? 'permanent';
        if (dur === 'permanent') {
          u.attack += a;
          u.maxHealth += h;
          u.health += h;
        } else if (a) {
          u.mods.push({
            attack: a,
            expires: dur === 'turn' ? 'end-of-turn' : 'start-of',
            player: src.player,
          });
        }
        ctx.ev.push({ t: 'buff', unit: u.uid, attack: a, health: dur === 'permanent' ? h : 0 });
      }
      break;
    case 'giveKeyword':
      for (const u of units()) {
        addKeyword(u, e.keyword!);
        ctx.ev.push({ t: 'buff', unit: u.uid, attack: 0, health: 0 });
      }
      break;
    case 'freeze':
      for (const u of units()) freezeUnit(ctx, u);
      break;
    case 'hush':
      for (const u of units()) hushUnit(ctx, u);
      break;
    case 'bounce':
      for (const u of units()) bounceUnit(ctx, u);
      break;
    case 'destroy':
      for (const u of units()) u.health = 0;
      break;
    case 'transform':
      for (const u of units()) transformUnit(ctx, u, e.token!);
      break;
    case 'addToHand': {
      const id = e.token === 'trigger-card' ? src.triggerCard : e.token;
      if (id && id !== HIDDEN) for (let i = 0; i < (e.count ?? 1); i++) addCardToHand(ctx, src.player, id);
      break;
    }
    case 'costModify':
      me.spellDiscount += amount;
      break;
    case 'counter':
      if (src.counter) src.counter.countered = true;
      break;
    case 'gainMana':
      me.mana += amount;
      ctx.ev.push({ t: 'mana', player: src.player, amount });
      break;
    case 'equip': {
      const def = cardDef(ctx, e.token ?? '');
      if (def) equipWeapon(ctx, src.player, def);
      break;
    }
    case 'buffWeapon':
      buffWeapon(ctx, src.player, e.attack ?? 0, e.durability ?? 0);
      break;
    case 'advanceSeason':
      advanceSeason(ctx, src.player, amount || 1);
      break;
    case 'setSeason':
      if (e.season) setSeason(ctx, src.player, e.season);
      break;
    case 'holdSeason':
      holdSeason(ctx, src.player, amount || 1);
      break;
    case 'seasonGift':
      runGift(ctx, src.player);
      break;
  }
}

export function runEffects(ctx: Ctx, effects: Effect[], src: Source, picked?: TargetRef) {
  if (ctx.s.phase === 'over' || !effects.length) return;
  if (ctx.depth >= 64) return;
  ctx.depth++;
  let pickedPos: { player: PlayerId; index: number } | undefined;
  if (picked?.kind === 'unit') {
    const f = findUnit(ctx.s, picked.uid);
    if (f) pickedPos = { player: f.player, index: f.index };
  }
  for (const e of effects) {
    if (isOver(ctx.s)) break;
    if (e.if?.spellsThisTurn && ctx.s.players[src.player].spellsThisTurn < e.if.spellsThisTurn) continue;
    if (e.if?.hasWeapon && !ctx.s.players[src.player].weapon) continue;
    if (e.if?.enemyFrozen && !enemyHasFrozen(ctx.s, src.player)) continue;
    if (e.if?.season && seasonOf(ctx.s, src.player) !== e.if.season) continue;
    applyEffect(ctx, e, src, resolveTargets(ctx, e, src, picked, pickedPos));
  }
  ctx.depth--;
}

export const unitSource = (u: Unit, index?: number): Source => ({
  kind: 'unit',
  player: u.owner,
  cardId: u.cardId,
  unitUid: u.uid,
  unitIndex: index,
});
