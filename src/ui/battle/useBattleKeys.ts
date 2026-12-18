import { useEffect, useRef } from 'react';
import type { CardInst } from '../../engine/types';
import { useStore } from '../store';
import { stepBoardSize } from './BoardSizeControl';

interface KeyContext {
  myTurn: boolean;
  drafting: boolean;
  hand: CardInst[];
}

/** One keypress: Esc cancels, E ends the turn, 1–9 select hand cards, − / + resize the board. */
function handleKey(key: string, { myTurn, drafting, hand }: KeyContext): void {
  const { cancelDraft, dispatch, selectCard } = useStore.getState();
  const canAct = myTurn && !drafting;
  if (key === 'Escape') {
    cancelDraft();
  } else if (key === '-' || key === '_') {
    stepBoardSize(-1);
  } else if (key === '=' || key === '+') {
    stepBoardSize(1);
  } else if (key.toLowerCase() === 'e' && canAct) {
    dispatch({ type: 'endTurn' });
  } else if (/^[1-9]$/.test(key) && canAct) {
    const card = hand[Number(key) - 1];
    if (card) {
      selectCard(card.uid);
    }
  }
}

/** Keyboard: Esc cancels, E ends the turn, 1–9 select hand cards, − / + resize the board. */
export function useBattleKeys(myTurn: boolean, drafting: boolean, hand: CardInst[]): void {
  const latest = useRef<KeyContext>({ myTurn, drafting, hand });
  useEffect(() => {
    latest.current = { myTurn, drafting, hand };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.target instanceof HTMLInputElement)) {
        handleKey(event.key, latest.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
