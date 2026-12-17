import { type GlyphWhen, SPIDERLING } from '../content/schema';
import { type Ctx, cardDef } from './context';
import { runEffects, unitSource } from './effects';
import { summon } from './primitives';
import { alive, findUnit, has, isOver } from './queries/refs';
import { blessing, buryPerennial } from './seasons';
import { other, type PlayerId, type Unit } from './types';

export function checkHeroes(ctx: Ctx) {
  const s = ctx.s;
  if (s.phase === 'over') return;
  const dead0 = s.players[0].health <= 0;
  const dead1 = s.players[1].health <= 0;
  if (!dead0 && !dead1) return;
  s.phase = 'over';
  s.winner = dead0 && dead1 ? 'draw' : dead0 ? 1 : 0;
  ctx.ev.push({ t: 'gameOver', winner: s.winner });
}

/** Remove dead units (simultaneously), then resolve Farewell triggers: active player first, left to right. */
export function cleanup(ctx: Ctx) {
  const s = ctx.s;
  for (let guard = 0; guard < 64 && s.phase !== 'over'; guard++) {
    const order: PlayerId[] = [s.active, other(s.active)];
    const dead: { u: Unit; index: number }[] = [];
    for (const pid of order) {
      s.players[pid].board.forEach((u, index) => {
        if (!alive(u)) dead.push({ u, index });
      });
    }
    if (!dead.length) break;
    for (const pid of order) s.players[pid].board = s.players[pid].board.filter(alive);
    for (const { u } of dead) {
      s.players[u.owner].graveyard.push(u.cardId);
      ctx.ev.push({ t: 'death', player: u.owner, unit: u.uid, cardId: u.cardId });
    }
    checkHeroes(ctx);
    for (const { u, index } of dead) {
      if (isOver(s)) break;
      if (has(u, 'cocoon')) summon(ctx, u.owner, SPIDERLING, unitSource(u, index));
      buryPerennial(ctx, u);
      const fw = u.effects.filter((e) => e.on === 'farewell');
      const times = 1 + (blessing(ctx, u.owner)?.farewellRepeats ?? 0);
      for (let i = 0; i < times && fw.length && !isOver(s); i++) runEffects(ctx, fw, unitSource(u, index));
      fireGlyphs(ctx, u.owner, 'friendly-unit-faints', { triggerCard: u.cardId });
    }
  }
  checkHeroes(ctx);
}

export function fireGlyphs(
  ctx: Ctx,
  owner: PlayerId,
  when: GlyphWhen,
  info: { triggerUnit?: number; triggerCard?: string; counter?: { countered: boolean } },
) {
  const s = ctx.s;
  if (s.phase !== 'main' || owner === s.active) return;
  const p = s.players[owner];
  for (const g of p.glyphs.slice()) {
    if (s.phase !== 'main') return;
    const def = cardDef(ctx, g.cardId);
    if (!def || def.glyph?.when !== when) continue;
    if (when === 'enemy-attacks' || when === 'enemy-unit-played') {
      const f = findUnit(s, info.triggerUnit);
      if (!f || !alive(f.unit) || (when === 'enemy-attacks' && f.unit.frozen)) return;
    }
    p.glyphs = p.glyphs.filter((x) => x.uid !== g.uid);
    p.graveyard.push(g.cardId);
    p.stats.glyphsFired++;
    ctx.ev.push({ t: 'glyph', player: owner, cardId: g.cardId });
    runEffects(ctx, def.effects, { kind: 'glyph', player: owner, cardId: g.cardId, ...info });
    if (info.counter?.countered) return;
  }
}

export function runTriggers(ctx: Ctx, pid: PlayerId, on: 'dawn' | 'dusk' | 'spellsong' | 'season') {
  const p = ctx.s.players[pid];
  for (const u of p.board.slice()) {
    if (ctx.s.phase !== 'main') return;
    if (!alive(u) || !p.board.includes(u)) continue;
    const list = u.effects.filter((e) => e.on === on);
    if (list.length) runEffects(ctx, list, unitSource(u));
  }
}
