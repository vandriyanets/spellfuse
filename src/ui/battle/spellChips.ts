import type { CardDef, Effect } from '../../content/schema';
import { reactionText } from '../../content/text';
import { canFuse, reactionFor, reactionKeyFor, spellCost, spellFusionCost } from '../../engine';
import type { CardInst, GameState } from '../../engine/types';
import { db, HUMAN } from '../store';
import { type ChipSpec, fusesWithAltar, hasTargets, type T } from './chipSpec';

/** A spell's actions: Fuse (when the Altar holds a partner), Cast, Overcharge. */
export function spellChips(s: GameState, inst: CardInst, def: CardDef, t: T): ChipSpec[] {
  const p = s.players[HUMAN];
  const out: ChipSpec[] = [];
  const block = (cost: number, effects: Effect[]) =>
    p.mana < cost ? t('chip.noMana') : !hasTargets(s, effects, 'spell') ? t('chip.noTarget') : undefined;
  const cost = spellCost(db, p, inst);
  const fuses = fusesWithAltar(p, def);
  if (p.altar && fuses) {
    const fcost = spellFusionCost(db, p, inst);
    const r = reactionFor(db, reactionKeyFor(p.altar.element, def.element));
    const reaction = r?.name ?? t('altar.prism');
    const draft = { kind: 'castSpell', uid: inst.uid, overcharge: false, fuse: true } as const;
    out.push({
      kind: 'fuse',
      label: t('rune.fuse', { reaction }),
      aria: t('chip.fuse', { reaction, n: fcost }),
      cost: fcost,
      was: cost,
      note: r ? reactionText(db, r) : t('altar.prismText'),
      primary: true,
      pair: [p.altar.element, def.element],
      disabled: block(fcost, def.effects),
      draft,
      alt: def.overcharge && {
        aria: t('rune.fuseOver', { n: def.overcharge.lock }),
        draft: { ...draft, overcharge: true },
        disabled: block(fcost, def.overcharge.effects),
      },
    });
  }
  out.push({
    kind: 'cast',
    label: t('rune.cast'),
    aria: t('chip.cast', { n: cost }),
    cost,
    primary: !out.length,
    note:
      canFuse(def) && p.fusionsThisTurn < db.rules.fusionsPerTurn
        ? t(p.altar ? 'rune.recharges' : 'rune.charges')
        : undefined,
    disabled: block(cost, def.effects),
    draft: { kind: 'castSpell', uid: inst.uid, overcharge: false },
  });
  if (def.overcharge) {
    out.push({
      kind: 'overcharge',
      label: t('rune.overcharge'),
      aria: t('chip.overcharge', { n: cost, lock: def.overcharge.lock }),
      cost,
      note: t('rune.locks', { n: def.overcharge.lock }),
      disabled: block(cost, def.overcharge.effects),
      draft: { kind: 'castSpell', uid: inst.uid, overcharge: true },
    });
  }
  return out;
}
