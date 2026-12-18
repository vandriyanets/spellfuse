import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Translate } from '../i18n/core';

/** react-i18next's `t` as a plain `Translate`, for helpers shared with non-React code. */
export function useTranslate(): Translate {
  const { t } = useTranslation();
  return useCallback((key, options) => String(t(key, options ?? {})), [t]);
}
