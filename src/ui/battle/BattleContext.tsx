import { createContext, type DragEvent, useContext, useState } from 'react';
import { canAttack, canHeroAttack, findUnit, handCardOf, sameRef } from '../../engine';
import type { GameState, PlayerId, PlayerState, TargetRef } from '../../engine/types';
import { AI, type Battle, db, HUMAN, useStore } from '../store';
import { useTranslate } from '../useTranslate';
import { type Draft, nextStep, type Step } from './drafts';

interface ClickContext {
  game: GameState;
  me: PlayerState;
  draft: Draft | null;
  myTurn: boolean;
  step: Step | null;
  isCandidate: (ref: TargetRef) => boolean;
}

/** Clicks on units, heroes and the table: fill the step being asked, or start a new action. */
function boardHandlers({ game, me, draft, myTurn, step, isCandidate }: ClickContext) {
  const { beginDraft, fillDraft, dispatch } = useStore.getState();
  const unitCandidates = step?.kind === 'unit' ? step.candidates : [];
  const clickUnit = (uid: number, mine: boolean) => {
    const ref: TargetRef = { kind: 'unit', uid };
    if (step?.kind === 'target' && isCandidate(ref)) {
      return fillDraft(step.field, ref);
    }
    if (step?.kind === 'unit' && unitCandidates.includes(uid)) {
      return fillDraft('unit', uid);
    }
    const unit = findUnit(game, uid)?.unit;
    if (!draft && myTurn && mine && unit && canAttack(game, unit)) {
      beginDraft({ kind: 'attack', attacker: uid });
    }
  };
  const clickHero = (player: PlayerId) => {
    const ref: TargetRef = { kind: 'hero', player };
    if (step?.kind === 'target' && isCandidate(ref)) {
      return fillDraft(step.field, ref);
    }
    if (!draft && myTurn && player === HUMAN && canHeroAttack(game, HUMAN)) {
      beginDraft({ kind: 'heroAttack' });
    }
  };
  /** Dropping a hand card on the table plays it like its main action. */
  const playDropped = (uid: number) => {
    const def = db.cards.get(handCardOf(me, uid)?.cardId ?? '');
    if (!def || !myTurn || draft) {
      return;
    }
    if (def.type === 'unit') {
      beginDraft({ kind: 'playUnit', uid });
    } else if (def.type === 'spell') {
      beginDraft({ kind: 'castSpell', uid, overcharge: false });
    } else if (def.type === 'weapon') {
      beginDraft({ kind: 'equip', uid });
    } else {
      dispatch({ type: 'setGlyph', uid });
    }
  };
  return { unitCandidates, clickUnit, clickHero, playDropped };
}

/** Pointer feedback that lives only in the battle screen: hovers, cost preview, drag-over. */
function useBattleHovers() {
  const [hover, setHover] = useState<string | null>(null);
  /** A mana cost the player is pointing at (hand card, hero power), previewed on the mana bar. */
  const [costPreview, setCostPreview] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  /** The Reaction key of the Fusion Altar combination being pointed at (lights its hand spells). */
  const [altarHover, setAltarHover] = useState<string | null>(null);
  return { hover, setHover, costPreview, setCostPreview, dragOver, setDragOver, altarHover, setAltarHover };
}

/** Everything the battle components need: state, the current step, and click handlers. */
export function useBattleController(battle: Battle) {
  const translate = useTranslate();
  const draft = useStore((state) => state.draft);
  const selected = useStore((state) => state.selected);
  const hovers = useBattleHovers();
  const game = battle.game;
  const me = game.players[HUMAN];
  const opp = game.players[AI];
  const myTurn = game.phase === 'main' && game.active === HUMAN && !battle.aiThinking;
  const step = draft && myTurn ? nextStep({ db, state: game, pid: HUMAN, t: translate }, draft) : null;
  const targets: TargetRef[] = step?.kind === 'target' ? step.candidates : [];
  const isCandidate = (ref: TargetRef) => targets.some((target) => sameRef(target, ref));
  const handlers = boardHandlers({ game, me, draft, myTurn, step, isCandidate });
  const clickHand = (uid: number) => {
    if (!draft && myTurn) {
      useStore.getState().selectCard(selected === uid ? null : uid);
    }
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    hovers.setDragOver(false);
    handlers.playDropped(Number(event.dataTransfer.getData('text/plain')));
  };
  const { clickUnit, clickHero, unitCandidates } = handlers;
  return {
    battle,
    game,
    me,
    opp,
    draft,
    selected,
    myTurn,
    step,
    isCandidate,
    unitCandidates,
    ...hovers,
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
  const controller = useContext(BattleCtx);
  if (!controller) {
    throw new Error('useBattle() must be used inside <BattleProvider>');
  }
  return controller;
}
