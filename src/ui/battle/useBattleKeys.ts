import { useEffect, useRef } from 'react';
import type { CardInst } from '../../engine/types';
import { useStore } from '../store';
import { stepBoardSize } from './BoardSizeControl';

/** Keyboard: Esc cancels, E ends the turn, 1–9 select hand cards, − / + resize the board. */
export function useBattleKeys(myTurn: boolean, drafting: boolean, hand: CardInst[]) {
  const state = useRef({ myTurn, drafting, hand });
  state.current = { myTurn, drafting, hand };
  useEffect(() => {
    const { cancelDraft, dispatch, selectCard } = useStore.getState();
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = state.current;
      if (e.key === 'Escape') cancelDraft();
      else if (e.key === '-' || e.key === '_') stepBoardSize(-1);
      else if (e.key === '=' || e.key === '+') stepBoardSize(1);
      else if ((e.key === 'e' || e.key === 'E') && k.myTurn && !k.drafting) dispatch({ type: 'endTurn' });
      else if (/^[1-9]$/.test(e.key) && k.myTurn && !k.drafting) {
        const c = k.hand[Number(e.key) - 1];
        if (c) selectCard(c.uid);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
