import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ArtEntry } from '../../../content/prompts';
import { Button, Chip, Row } from '../../kit';
import { FEEDBACK_MS } from '../../motion';
import styles from './Library.module.css';

/** Image file path, whether it exists, and the generator prompt with a Copy button. */
export function ArtInfo({ entry, present }: { entry: ArtEntry; present: boolean | undefined }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(entry.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), FEEDBACK_MS.copied);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <>
      <div className={styles.field}>
        <Row className={styles.spread}>
          <b>{t('library.image')}</b>
          <Chip>{present ? t('library.present') : t('library.missing')}</Chip>
        </Row>
        <code className={styles.path}>public/{entry.image}</code>
      </div>
      <div className={styles.field}>
        <Row className={styles.spread}>
          <b>{t('library.prompt')}</b>
          <Button size="sm" onClick={copy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}{' '}
            {copied ? t('library.copied') : t('library.copy')}
          </Button>
        </Row>
        <pre className={styles.prompt}>{entry.prompt}</pre>
      </div>
    </>
  );
}
