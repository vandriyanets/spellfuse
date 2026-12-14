import type { PointerEvent as ReactPointerEvent } from 'react';
import { playCue } from '../../../audio/engine';
import { sameRef } from '../../../engine';
import type { PlayerId, TargetRef } from '../../../engine/types';
import { tu } from '../../../i18n/core';
import { db, HUMAN, useStore } from '../../store';
import { type Draft, nextStep } from '../drafts';
import { targetKey, useAim } from './aimStore';

/** How far (px) the pointer must travel before a press becomes a drag; less is a plain click. */
const THRESHOLD = 8;

/** The current draft's target step, read fresh from the store (never a stale render). */
function targetStep() {
  const { battle, draft } = useStore.getState();
  const step = battle && draft ? nextStep(db, battle.game, HUMAN, draft, tu) : null;
  return step?.t === 'target' ? step : null;
}

/** The unit or hero under a point (they carry `data-target`, see `targetKey`). */
function targetAt(x: number, y: number): TargetRef | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-target]');
  const [kind, id] = el?.dataset.target?.split(':') ?? [];
  if (kind === 'unit') return { kind: 'unit', uid: Number(id) };
  if (kind === 'hero') return { kind: 'hero', player: Number(id) as PlayerId };
  return null;
}

/** The browser fires a click right after the drag's pointerup; don't let it re-select the source. */
function swallowNextClick() {
  const stop = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
}

/**
 * Press a ready attacker (or a targeted hero power) and drag onto a target to act in one
 * gesture. Releasing anywhere else cancels. A press that doesn't move is left to the normal
 * click (pick, then pick a target). `draft` must ask for a target next.
 */
export function startAimDrag(e: ReactPointerEvent<HTMLElement>, draft: Draft) {
  if (e.button !== 0 || !e.isPrimary) return;
  // Mouse: no text selection or focus jump while dragging (the click still fires).
  if (e.pointerType === 'mouse') e.preventDefault();
  const mode = draft.kind === 'attack' || draft.kind === 'heroAttack' ? 'attack' : 'cast';
  const box = e.currentTarget.getBoundingClientRect();
  const from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const start = { x: e.clientX, y: e.clientY };
  const id = e.pointerId;
  let dragging = false;
  let cancelled = false;
  let aim: TargetRef | null = null;

  const clear = () => useAim.setState({ from: null, to: null, aim: null });
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== id || cancelled) return;
    if (!dragging) {
      if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < THRESHOLD) return;
      dragging = true;
      useStore.getState().beginDraft(draft);
    }
    // Esc or a right-click dropped the draft mid-drag: stop aiming, but still eat the click.
    if (!useStore.getState().draft) {
      cancelled = true;
      return clear();
    }
    const over = targetAt(ev.clientX, ev.clientY);
    const next = over && targetStep()?.candidates.some((c) => sameRef(c, over)) ? over : null;
    if (next && !(aim && sameRef(aim, next))) playCue('ui.hover');
    aim = next;
    useAim.setState({ from, to: { x: ev.clientX, y: ev.clientY }, aim: aim && targetKey(aim), mode });
  };
  const finish = (release: boolean) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    clear();
    if (!dragging) return;
    swallowNextClick();
    if (cancelled) return;
    const { fillDraft, cancelDraft } = useStore.getState();
    const step = targetStep();
    if (release && step && aim) fillDraft(step.field, aim);
    else cancelDraft();
  };
  const up = (ev: PointerEvent) => ev.pointerId === id && finish(true);
  const cancel = (ev: PointerEvent) => ev.pointerId === id && finish(false);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
}
