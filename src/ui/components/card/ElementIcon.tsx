import { Droplet, Flame, type LucideProps, Sparkles, Sprout, Wind } from 'lucide-react';
import type { Element } from '../../../content/schema';

const ICONS = { fire: Flame, water: Droplet, earth: Sprout, air: Wind, arcane: Sparkles } as const;

export function ElementIcon({ element, ...props }: { element: Element } & LucideProps) {
  const Icon = ICONS[element];
  return <Icon aria-hidden {...props} />;
}
