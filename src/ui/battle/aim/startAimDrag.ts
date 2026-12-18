import type { PointerEvent as ReactPointerEvent } from 'react';
import { playCue } from '../../../audio/engine';
import { sameRef } from '../../../engine';
import type { TargetRef } from '../../../engine/types';
import { tUi } from '../../../i18n/core';
import { db, HUMAN, useStore } from '../../store';
import { type Draft, nextStep } from '../drafts';
import { targetKey, useAim } from './aimStore';

/** How far (px) the pointer must travel before a press becomes a drag; less is a plain click. */
const THRESHOLD = 8;

/** The current draft's target step, read fresh from the store (never a stale render). */
function targetStep() {
  const { battle, draft } = useStore.getState();
  const step = battle && draft ? nextStep({ db, state: battle.game, pid: HUMAN, t: tUi }, draft) : null;
  return step?.kind === 'target' ? step : null;
}

/** The unit or hero under a point (they carry `data-target`, see `targetKey`). */
function targetAt(x: number, y: number): TargetRef | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-target]');
  const [kind, id] = element?.dataset.target?.split(':') ?? [];
  if (kind === 'unit') {
    return { kind: 'unit', uid: Number(id) };
  }
  if (kind === 'hero') {
    return { kind: 'hero', player: id === '1' ? 1 : 0 };
  }
  return null;
}

/** The browser fires a click right after the drag's pointerup; don't let it re-select the source. */
function swallowNextClick() {
  const stop = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
}

interface DragSession {
  draft: Draft;
  mode: 'attack' | 'cast';
  pointerId: number;
  /** Centre of the pressed attacker or power, where the arrow starts. */
  from: { x: number; y: number };
  start: { x: number; y: number };
  dragging: boolean;
  cancelled: boolean;
  aim: TargetRef | null;
}

const clearAim = (): void => useAim.setState({ from: null, to: null, aim: null });

/** Has the pointer moved far enough for the press to become a drag? (Starts the draft once it has.) */
function startsDragging(session: DragSession, moved: PointerEvent): boolean {
  const distance = Math.hypot(moved.clientX - session.start.x, moved.clientY - session.start.y);
  if (!session.dragging && distance >= THRESHOLD) {
    session.dragging = true;
    useStore.getState().beginDraft(session.draft);
  }
  return session.dragging;
}

function onMove(session: DragSession, moved: PointerEvent): void {
  if (moved.pointerId !== session.pointerId || session.cancelled || !startsDragging(session, moved)) {
    return;
  }
  // Esc or a right-click dropped the draft mid-drag: stop aiming, but still eat the click.
  if (!useStore.getState().draft) {
    session.cancelled = true;
    clearAim();
    return;
  }
  const over = targetAt(moved.clientX, moved.clientY);
  const valid = over && targetStep()?.candidates.some((candidate) => sameRef(candidate, over));
  const next = valid ? over : null;
  if (next && !(session.aim && sameRef(session.aim, next))) {
    playCue('ui.hover');
  }
  session.aim = next;
  const to = { x: moved.clientX, y: moved.clientY };
  useAim.setState({ from: session.from, to, aim: next && targetKey(next), mode: session.mode });
}

/** The drag is over: fill the draft with the aimed target, or cancel it. */
function onFinish(session: DragSession, dropped: boolean): void {
  clearAim();
  if (!session.dragging) {
    return;
  }
  swallowNextClick();
  if (session.cancelled) {
    return;
  }
  const { fillDraft, cancelDraft } = useStore.getState();
  const step = targetStep();
  if (dropped && step && session.aim) {
    fillDraft(step.field, session.aim);
  } else {
    cancelDraft();
  }
}

/**
 * Press a ready attacker (or a targeted hero power) and drag onto a target to act in one
 * gesture. Releasing anywhere else cancels. A press that doesn't move is left to the normal
 * click (pick, then pick a target). `draft` must ask for a target next.
 */
export function startAimDrag(event: ReactPointerEvent<HTMLElement>, draft: Draft): void {
  if (event.button !== 0 || !event.isPrimary) {
    return;
  }
  // Mouse: no text selection or focus jump while dragging (the click still fires).
  if (event.pointerType === 'mouse') {
    event.preventDefault();
  }
  const box = event.currentTarget.getBoundingClientRect();
  const session: DragSession = {
    draft,
    mode: draft.kind === 'attack' || draft.kind === 'heroAttack' ? 'attack' : 'cast',
    pointerId: event.pointerId,
    from: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    start: { x: event.clientX, y: event.clientY },
    dragging: false,
    cancelled: false,
    aim: null,
  };
  const move = (moved: PointerEvent) => onMove(session, moved);
  const finish = (ended: PointerEvent, dropped: boolean) => {
    if (ended.pointerId !== session.pointerId) {
      return;
    }
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', cancel);
    onFinish(session, dropped);
  };
  const release = (released: PointerEvent) => finish(released, true);
  const cancel = (cancelledEvent: PointerEvent) => finish(cancelledEvent, false);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', cancel);
}
