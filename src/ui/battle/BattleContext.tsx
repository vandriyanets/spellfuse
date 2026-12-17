import { createContext, type DragEvent, useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { canAttack, canHeroAttack, sameRef } from '../../engine';
import type { PlayerId, TargetRef } from '../../engine/types';
import { AI, type Battle, db, HUMAN, useStore } from '../store';
import { type Draft, nextStep, type Step } from './drafts';

/** Everything the battle components need: state, the current step, and click handlers. */
export function useBattleController(battle: Battle) {
  const { t } = useTranslation();
  const draft = useStore((s) => s.draft);
  const selected = useStore((s) => s.selected);
  const { selectCard, beginDraft, fillDraft, dispatch } = useStore.getState();
  const [hover, setHover] = useState<string | null>(null);
  /** A mana cost the player is pointing at (hand card, hero power), previewed on the mana bar. */
  const [costPreview, setCostPreview] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  /** The Reaction key of the Fusion Altar combination being pointed at (lights its hand spells). */
  const [altarHover, setAltarHover] = useState<string | null>(null);
  const game = battle.game;
  const me = game.players[HUMAN];
  const opp = game.players[AI];
  const myTurn = game.phase === 'main' && game.active === HUMAN && !battle.aiThinking;
  const step: Step | null = draft && myTurn ? nextStep(db, game, HUMAN, draft, t) : null;
  const targets: TargetRef[] = step?.t === 'target' ? step.candidates : [];
  const unitCands = step?.t === 'unit' ? step.candidates : [];
  const isCand = (r: TargetRef) => targets.some((c) => sameRef(c, r));

  const clickUnit = (uid: number, mine: boolean) => {
    const ref: TargetRef = { kind: 'unit', uid };
    if (step?.t === 'target' && isCand(ref)) return fillDraft(step.field, ref);
    if (step?.t === 'unit' && unitCands.includes(uid)) return fillDraft('unit', uid);
    if (!draft && myTurn && mine) {
      const u = me.board.find((x) => x.uid === uid);
      if (u && canAttack(game, u)) beginDraft({ kind: 'attack', attacker: uid });
    }
  };
  const clickHero = (player: PlayerId) => {
    const ref: TargetRef = { kind: 'hero', player };
    if (step?.t === 'target' && isCand(ref)) return fillDraft(step.field, ref);
    if (!draft && myTurn && player === HUMAN && canHeroAttack(game, HUMAN))
      beginDraft({ kind: 'heroAttack' });
  };
  const clickHand = (uid: number) => {
    if (!draft && myTurn) selectCard(selected === uid ? null : uid);
  };
  /** Dropping a hand card on the table plays it like its main action. */
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const uid = Number(e.dataTransfer.getData('text/plain'));
    const inst = me.hand.find((c) => c.uid === uid);
    const def = inst && db.cards.get(inst.cardId);
    if (!inst || !def || !myTurn || draft) return;
    if (def.type === 'unit') beginDraft({ kind: 'playUnit', uid });
    else if (def.type === 'spell') beginDraft({ kind: 'castSpell', uid, overcharge: false });
    else if (def.type === 'weapon') beginDraft({ kind: 'equip', uid });
    else dispatch({ type: 'setGlyph', uid });
  };

  return {
    battle,
    game,
    me,
    opp,
    draft: draft as Draft | null,
    selected,
    myTurn,
    step,
    isCand,
    unitCands,
    hover,
    setHover,
    costPreview,
    setCostPreview,
    dragOver,
    setDragOver,
    altarHover,
    setAltarHover,
    clickUnit,
    clickHero,
    clickHand,
    onDrop,
  };
}

export type BattleController = ReturnType<typeof useBattleController>;

const BattleCtx = createContext<BattleController | null>(null);
export const BattleProvider = BattleCtx.Provider;

export function useBattle(): BattleController {
  const c = useContext(BattleCtx);
  if (!c) throw new Error('useBattle() must be used inside <BattleProvider>');
  return c;
}
