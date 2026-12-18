import type { ContentDB } from '../../../content/db';
import type { Effect } from '../../../content/schema';
import { pickCandidates, pickSpecOf, type SourceKind } from '../../../engine';
import type { GameState, PlayerId, TargetRef } from '../../../engine/types';
import type { Translate } from '../../../i18n/core';
import type { Step, TargetField } from './types';

export interface StepContext {
  db: ContentDB;
  state: GameState;
  pid: PlayerId;
  t: Translate;
}

interface TargetRequest {
  effects: Effect[];
  kind: SourceKind;
  field: TargetField;
  prompt: string;
  /** The draft's current value: `undefined` until chosen (`null` = skipped). */
  value: TargetRef | null | undefined;
}

export function targetStep({ db, state, pid }: StepContext, request: TargetRequest): Step | null {
  const spec = pickSpecOf(request.effects);
  if (request.value !== undefined || !spec) {
    return null;
  }
  const candidates = pickCandidates(db, state, spec.target, { pid, kind: request.kind, filter: spec.filter });
  if (!candidates.length) {
    return null;
  }
  return {
    kind: 'target',
    field: request.field,
    prompt: request.prompt,
    candidates,
    optional: request.kind === 'reaction',
  };
}

export const attackStep = (candidates: TargetRef[], t: Translate): Step => ({
  kind: 'target',
  field: 'target',
  prompt: t('step.attackTarget'),
  candidates,
  optional: false,
});
