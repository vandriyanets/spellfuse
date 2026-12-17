import type { CardDef } from '../../content/schema';
import { infusionText } from '../../content/text';
import { canWield, costOf, spellCost, spellFusionCost } from '../../engine';
import type { CardInst, GameState } from '../../engine/types';
import { db, HUMAN } from '../store';
import { type ChipSpec, fusesWithAltar, hasTargets, type T } from './chipSpec';
import { spellChips } from './spellChips';

export { type ChipKind, type ChipSpec, handCost, hasTargets } from './chipSpec';

/** The actions offered for a selected hand card. */
export function chipsFor(s: GameState, inst: CardInst, def: CardDef, t: T): ChipSpec[] {
  const p = s.players[HUMAN];
  const rules = db.rules;
  const notEnough = t('chip.noMana');
  const cost = costOf(db, inst);
  const trait = infusionText(db, def.element);
  const infuse: ChipSpec = {
    kind: 'infuse',
    label: t('rune.infuse'),
    aria: t('chip.infuse', { n: rules.infusionCost }),
    cost: rules.infusionCost,
    note: trait ? t('rune.infuseNote', { trait }) : undefined,
    disabled:
      p.mana < rules.infusionCost
        ? notEnough
        : !p.board.some((u) => u.infusions.length < rules.maxInfusions)
          ? t('step.noUnit')
          : undefined,
    draft: { kind: 'infuse', uid: inst.uid },
  };
  if (def.type === 'unit') {
    const full = p.board.length >= rules.boardSize;
    return [
      {
        kind: 'play',
        label: t('rune.play'),
        aria: t('chip.play', { n: cost }),
        cost,
        primary: true,
        disabled: p.mana < cost ? notEnough : full ? t('chip.boardFull') : undefined,
        draft: { kind: 'playUnit', uid: inst.uid },
      },
    ];
  }
  if (def.type === 'weapon') {
    return [
      {
        kind: 'equip',
        label: t('rune.equip'),
        aria: t('chip.equip', { n: cost }),
        cost,
        primary: true,
        disabled: !canWield(db, p) ? t('chip.cannotWield') : p.mana < cost ? notEnough : undefined,
        draft: { kind: 'equip', uid: inst.uid },
      },
    ];
  }
  if (def.type === 'spell') return [...spellChips(s, inst, def, t), infuse];
  const glyph: ChipSpec = {
    kind: 'glyph',
    label: t('rune.setGlyph'),
    aria: t('chip.setGlyph', { n: cost }),
    cost,
    primary: true,
    disabled:
      p.mana < cost
        ? notEnough
        : p.glyphs.length >= rules.maxGlyphs
          ? t('chip.glyphsFull')
          : p.glyphs.some((g) => g.cardId === def.id)
            ? t('chip.glyphDup')
            : undefined,
  };
  return [glyph, infuse];
}

/** Whether a hand card can be used right now (for the green glow). */
export function isPlayable(s: GameState, inst: CardInst): boolean {
  const p = s.players[HUMAN];
  const def = db.cards.get(inst.cardId);
  if (!def) return false;
  if (def.type === 'unit') return costOf(db, inst) <= p.mana && p.board.length < db.rules.boardSize;
  if (def.type === 'spell') {
    // A spell that only fits the mana as a fusion still counts.
    const cost = fusesWithAltar(p, def) ? spellFusionCost(db, p, inst) : spellCost(db, p, inst);
    return cost <= p.mana && hasTargets(s, def.effects, 'spell');
  }
  if (def.type === 'weapon') return costOf(db, inst) <= p.mana && canWield(db, p);
  return costOf(db, inst) <= p.mana && p.glyphs.length < db.rules.maxGlyphs;
}
