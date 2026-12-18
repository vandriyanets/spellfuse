import { tUi } from '../../../i18n/core';
import type { EffectKind, HistoryEffect } from '../types';

export type EffectLine = Omit<HistoryEffect, 'id'>;

/** A history effect line, translated from `history.fx.<key>` and capitalised. */
export const fx = (
  kind: EffectKind,
  vars: Record<string, unknown>,
  extra?: Partial<EffectLine>,
  key: string = kind,
): EffectLine => {
  const text = tUi(`history.fx.${key}`, vars);
  return { kind, text: text.charAt(0).toUpperCase() + text.slice(1), ...extra };
};
