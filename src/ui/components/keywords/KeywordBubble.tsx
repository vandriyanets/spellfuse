import {
  Crown,
  Egg,
  Eye,
  Flower,
  HeartPulse,
  type LucideIcon,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  VolumeX,
  Wind,
} from 'lucide-react';
import type { Keyword } from '../../../content/schema';
import styles from './KeywordBubble.module.css';
import { WebIcon } from './WebIcon';

/** Keywords plus the states a unit can be in, each with its own bubble look. */
export type Mark = Keyword | 'ascended' | 'attunement' | 'hushed';

export const MARK_ICON: Record<Mark, LucideIcon> = {
  guardian: Shield,
  swift: Wind,
  ranged: Target,
  barrier: ShieldCheck,
  lifebond: HeartPulse,
  elusive: Eye,
  cocoon: Egg,
  web: WebIcon,
  perennial: Flower,
  ascended: Crown,
  attunement: Sparkles,
  hushed: VolumeX,
};

/**
 * A glossy round badge for a keyword: steel for Guardian, sky for Swift, rose for Lifebond…
 * Sized in em, so it follows the unit or card it sits on.
 */
export function KeywordBubble({ mark, title }: { mark: Mark; title: string }) {
  const Icon = MARK_ICON[mark];
  return (
    <span className={styles.bubble} data-kw={mark} title={title}>
      <Icon size="1.15em" strokeWidth={2.4} />
    </span>
  );
}
