import type { CardDef, Effect } from '../../content/schema';
import { reactionText } from '../../content/text';
import { canFuse, reactionFor, reactionKeyFor, spellCost, spellFusionCost } from '../../engine';
import type { CardInst, GameState } from '../../engine/types';
import { db, HUMAN } from '../store';
import { type ChipSpec, fusesWithAltar, hasTargets, type Translate } from './chipSpec';

/** A spell's actions: Fuse (when the Altar holds a partner), Cast, Overcharge. */
export function spellChips(state: GameState, inst: CardInst, def: CardDef, t: Translate): ChipSpec[] {
  const player = state.players[HUMAN];
  const out: ChipSpec[] = [];
  /** Why the spell can't be cast for `price` right now, if it can't. */
  const block = (price: number, effects: Effect[]): string | undefined => {
    if (player.mana < price) {
      return t('chip.noMana');
    }
    return hasTargets(state, effects, 'spell') ? undefined : t('chip.noTarget');
  };
  const cost = spellCost(db, player, inst);
  const fuses = fusesWithAltar(player, def);
  if (player.altar && fuses) {
    const fusionCost = spellFusionCost(db, player, inst);
    const reactionDef = reactionFor(db, reactionKeyFor(player.altar.element, def.element));
    const reaction = reactionDef?.name ?? t('altar.prism');
    const draft = { kind: 'castSpell', uid: inst.uid, overcharge: false, fuse: true } as const;
    out.push({
      kind: 'fuse',
      label: t('rune.fuse', { reaction }),
      aria: t('chip.fuse', { reaction, value: fusionCost }),
      cost: fusionCost,
      was: cost,
      note: reactionDef ? reactionText(db, reactionDef) : t('altar.prismText'),
      primary: true,
      pair: [player.altar.element, def.element],
      disabled: block(fusionCost, def.effects),
      draft,
      alt: def.overcharge && {
        aria: t('rune.fuseOver', { value: def.overcharge.lock }),
        draft: { ...draft, overcharge: true },
        disabled: block(fusionCost, def.overcharge.effects),
      },
    });
  }
  out.push({
    kind: 'cast',
    label: t('rune.cast'),
    aria: t('chip.cast', { value: cost }),
    cost,
    primary: !out.length,
    note:
      canFuse(def) && player.fusionsThisTurn < db.rules.fusionsPerTurn
        ? t(player.altar ? 'rune.recharges' : 'rune.charges')
        : undefined,
    disabled: block(cost, def.effects),
    draft: { kind: 'castSpell', uid: inst.uid, overcharge: false },
  });
  if (def.overcharge) {
    out.push({
      kind: 'overcharge',
      label: t('rune.overcharge'),
      aria: t('chip.overcharge', { value: cost, lock: def.overcharge.lock }),
      cost,
      note: t('rune.locks', { value: def.overcharge.lock }),
      disabled: block(cost, def.overcharge.effects),
      draft: { kind: 'castSpell', uid: inst.uid, overcharge: true },
    });
  }
  return out;
}
