import type { ContentDB } from '../../content/db';
import type { CardDef } from '../../content/schema';
import { canWield, costOf, reactionFor, reactionKeyFor, spellCost } from '../../engine';
import type { Action, CardInst, GameState } from '../../engine/types';
import type { CandidateOptions } from '.';
import { targetsFor } from './targets';

/** Ways to use one hand card: play / cast (and Overcharge) / set, then infusions into each unit. */
export function cardActions(
  db: ContentDB,
  s: GameState,
  inst: CardInst,
  def: CardDef,
  opts: CandidateOptions,
): Action[] {
  const out: Action[] = [];
  const pid = s.active;
  const p = s.players[pid];
  const rules = db.rules;
  if (def.type === 'unit') {
    if (p.board.length >= rules.boardSize || costOf(db, inst) > p.mana) return out;
    const arrive = def.effects.filter((e) => e.on === 'arrive');
    for (const target of targetsFor(db, s, pid, arrive, 'unit', opts.targetLimit) ?? []) {
      out.push({ type: 'playUnit', uid: inst.uid, target });
    }
    return out;
  }
  if (def.type === 'weapon') {
    if (!canWield(db, p) || costOf(db, inst) > p.mana) return out;
    for (const target of targetsFor(db, s, pid, def.effects, 'weapon', opts.targetLimit) ?? []) {
      out.push({ type: 'equip', uid: inst.uid, target });
    }
    return out;
  }
  if (def.type === 'glyph') {
    if (p.glyphs.length < rules.maxGlyphs && costOf(db, inst) <= p.mana) {
      out.push({ type: 'setGlyph', uid: inst.uid });
    }
  } else {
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
  return out;
}
