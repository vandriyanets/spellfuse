import type { CardDef } from '../../content/schema';
import { infusionText } from '../../content/text';
import { canWield, costOf, spellCost, spellFusionCost } from '../../engine';
import type { CardInst, GameState, PlayerState } from '../../engine/types';
import { db, HUMAN } from '../store';
import { type ChipSpec, fusesWithAltar, hasTargets, type Translate } from './chipSpec';
import { spellChips } from './spellChips';

export { type ChipKind, type ChipSpec, handCost, hasTargets } from './chipSpec';

/** The message of the first check that fails, or undefined when every check passes. */
const firstProblem = (...checks: [failed: boolean, message: string][]): string | undefined =>
  checks.find(([failed]) => failed)?.[1];

interface ChipContext {
  player: PlayerState;
  inst: CardInst;
  def: CardDef;
  cost: number;
  t: Translate;
}

function infuseChip({ player, inst, def, t }: ChipContext): ChipSpec {
  const { infusionCost, maxInfusions } = db.rules;
  const trait = infusionText(db, def.element);
  const roomForInfusion = player.board.some((unit) => unit.infusions.length < maxInfusions);
  return {
    kind: 'infuse',
    label: t('rune.infuse'),
    aria: t('chip.infuse', { value: infusionCost }),
    cost: infusionCost,
    note: trait ? t('rune.infuseNote', { trait }) : undefined,
    disabled: firstProblem(
      [player.mana < infusionCost, t('chip.noMana')],
      [!roomForInfusion, t('step.noUnit')],
    ),
    draft: { kind: 'infuse', uid: inst.uid },
  };
}

function playChip({ player, inst, cost, t }: ChipContext): ChipSpec {
  return {
    kind: 'play',
    label: t('rune.play'),
    aria: t('chip.play', { value: cost }),
    cost,
    primary: true,
    disabled: firstProblem(
      [player.mana < cost, t('chip.noMana')],
      [player.board.length >= db.rules.boardSize, t('chip.boardFull')],
    ),
    draft: { kind: 'playUnit', uid: inst.uid },
  };
}

function equipChip({ player, inst, cost, t }: ChipContext): ChipSpec {
  return {
    kind: 'equip',
    label: t('rune.equip'),
    aria: t('chip.equip', { value: cost }),
    cost,
    primary: true,
    disabled: firstProblem(
      [!canWield(db, player), t('chip.cannotWield')],
      [player.mana < cost, t('chip.noMana')],
    ),
    draft: { kind: 'equip', uid: inst.uid },
  };
}

function glyphChip({ player, def, cost, t }: ChipContext): ChipSpec {
  return {
    kind: 'glyph',
    label: t('rune.setGlyph'),
    aria: t('chip.setGlyph', { value: cost }),
    cost,
    primary: true,
    disabled: firstProblem(
      [player.mana < cost, t('chip.noMana')],
      [player.glyphs.length >= db.rules.maxGlyphs, t('chip.glyphsFull')],
      [player.glyphs.some((glyph) => glyph.cardId === def.id), t('chip.glyphDup')],
    ),
  };
}

/** The actions offered for a selected hand card. */
export function chipsFor(state: GameState, inst: CardInst, def: CardDef, t: Translate): ChipSpec[] {
  const context: ChipContext = { player: state.players[HUMAN], inst, def, cost: costOf(db, inst), t };
  switch (def.type) {
    case 'unit':
      return [playChip(context)];
    case 'weapon':
      return [equipChip(context)];
    case 'spell':
      return [...spellChips(state, inst, def, t), infuseChip(context)];
    case 'glyph':
      return [glyphChip(context), infuseChip(context)];
  }
}

/** Whether a hand card can be used right now (for the green glow). */
export function isPlayable(state: GameState, inst: CardInst): boolean {
  const player = state.players[HUMAN];
  const def = db.cards.get(inst.cardId);
  if (!def) {
    return false;
  }
  if (def.type === 'unit') {
    return costOf(db, inst) <= player.mana && player.board.length < db.rules.boardSize;
  }
  if (def.type === 'spell') {
    // A spell that only fits the mana as a fusion still counts.
    const cost = fusesWithAltar(player, def)
      ? spellFusionCost(db, player, inst)
      : spellCost(db, player, inst);
    return cost <= player.mana && hasTargets(state, def.effects, 'spell');
  }
  if (def.type === 'weapon') {
    return costOf(db, inst) <= player.mana && canWield(db, player);
  }
  return costOf(db, inst) <= player.mana && player.glyphs.length < db.rules.maxGlyphs;
}
