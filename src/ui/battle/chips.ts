import type { CardDef, Effect } from '../../content/schema';
import { canWield, costOf, pickCandidates, pickSpecOf, type SourceKind, spellCost } from '../../engine';
import type { CardInst, GameState } from '../../engine/types';
import { db, HUMAN } from '../store';
import { type Draft, fusionPartners } from './drafts';

/** What a hand card costs right now (spells use the spell-cost rules). */
export const handCost = (s: GameState, inst: CardInst) => {
  const def = db.cards.get(inst.cardId);
  return def?.type === 'spell' ? spellCost(db, s.players[HUMAN], inst) : costOf(db, inst);
};

/** Whether an effect list with a picked target has at least one valid target. */
export const hasTargets = (s: GameState, effects: Effect[], kind: SourceKind) => {
  const spec = pickSpecOf(effects);
  return !spec || pickCandidates(db, s, HUMAN, spec.target, { kind, filter: spec.filter }).length > 0;
};

export interface ChipSpec {
  label: string;
  disabled?: string;
  draft?: Draft;
  primary?: boolean;
}

/** The actions offered for a selected hand card. */
export function chipsFor(
  s: GameState,
  inst: CardInst,
  def: CardDef,
  t: (k: string, o?: Record<string, unknown>) => string,
): ChipSpec[] {
  const p = s.players[HUMAN];
  const rules = db.rules;
  const chips: ChipSpec[] = [];
  const notEnough = t('chip.noMana');
  const infuse = (): ChipSpec => ({
    label: t('chip.infuse', { n: rules.infusionCost }),
    disabled:
      p.mana < rules.infusionCost
        ? notEnough
        : !p.board.some((u) => u.infusions.length < rules.maxInfusions)
          ? t('step.noUnit')
          : undefined,
    draft: { kind: 'infuse', uid: inst.uid },
  });
  if (def.type === 'unit') {
    const cost = costOf(db, inst);
    chips.push({
      label: t('chip.play', { n: cost }),
      primary: true,
      disabled:
        p.mana < cost ? notEnough : p.board.length >= rules.boardSize ? t('chip.boardFull') : undefined,
      draft: { kind: 'playUnit', uid: inst.uid },
    });
  } else if (def.type === 'weapon') {
    const cost = costOf(db, inst);
    chips.push({
      label: t('chip.equip', { n: cost }),
      primary: true,
      disabled: !canWield(db, p) ? t('chip.cannotWield') : p.mana < cost ? notEnough : undefined,
      draft: { kind: 'equip', uid: inst.uid },
    });
  } else if (def.type === 'spell') {
    const cost = spellCost(db, p, inst);
    chips.push({
      label: t('chip.cast', { n: cost }),
      primary: true,
      disabled:
        p.mana < cost ? notEnough : !hasTargets(s, def.effects, 'spell') ? t('chip.noTarget') : undefined,
      draft: { kind: 'castSpell', uid: inst.uid, overcharge: false },
    });
    if (def.overcharge) {
      chips.push({
        label: t('chip.overcharge', { n: cost, lock: def.overcharge.lock }),
        disabled:
          p.mana < cost
            ? notEnough
            : !hasTargets(s, def.overcharge.effects, 'spell')
              ? t('chip.noTarget')
              : undefined,
        draft: { kind: 'castSpell', uid: inst.uid, overcharge: true },
      });
    }
    if (!def.noFuse && def.cost > 0) {
      chips.push({
        label: t('chip.fuse'),
        disabled:
          p.fusionsThisTurn >= rules.fusionsPerTurn
            ? t('chip.fusedAlready')
            : !fusionPartners(db, s, HUMAN, inst.uid).length
              ? t('step.noPartner')
              : undefined,
        draft: { kind: 'fuse', a: inst.uid, overA: false, overB: false },
      });
    }
    chips.push(infuse());
  } else {
    const cost = costOf(db, inst);
    chips.push({
      label: t('chip.setGlyph', { n: cost }),
      primary: true,
      disabled:
        p.mana < cost
          ? notEnough
          : p.glyphs.length >= rules.maxGlyphs
            ? t('chip.glyphsFull')
            : p.glyphs.some((g) => g.cardId === def.id)
              ? t('chip.glyphDup')
              : undefined,
    });
    chips.push(infuse());
  }
  return chips;
}

/** Whether a hand card can be used right now (for the green glow). */
export function isPlayable(s: GameState, inst: CardInst): boolean {
  const p = s.players[HUMAN];
  const def = db.cards.get(inst.cardId);
  if (!def) return false;
  if (def.type === 'unit') return costOf(db, inst) <= p.mana && p.board.length < db.rules.boardSize;
  if (def.type === 'spell') return spellCost(db, p, inst) <= p.mana && hasTargets(s, def.effects, 'spell');
  if (def.type === 'weapon') return costOf(db, inst) <= p.mana && canWield(db, p);
  return costOf(db, inst) <= p.mana && p.glyphs.length < db.rules.maxGlyphs;
}
