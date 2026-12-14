import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import styles from './Page.module.css';

/** A screen with a back button, a title and optional header extras. */
export function Page({
  title,
  onBack,
  extra,
  maxWidth,
  children,
}: {
  title: string;
  onBack: () => void;
  extra?: ReactNode;
  maxWidth?: number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.page} style={maxWidth ? { maxWidth } : undefined} data-stagger>
      <div className={styles.head}>
        <Button size="sm" variant="ghost" onClick={onBack} aria-label={t('common.back')} data-sound="ui.back">
          <ArrowLeft size={18} />
        </Button>
        <h1>{title}</h1>
        {extra}
      </div>
      {children}
    </div>
  );
}
