import {
  Droplet,
  Flame,
  Flower2,
  type LucideProps,
  Sparkles,
  Spool,
  Sprout,
  Wheat,
  Wind,
} from 'lucide-react';
import type { Element } from '../../../content/schema';

const ICONS = {
  fire: Flame,
  water: Droplet,
  earth: Sprout,
  air: Wind,
  arcane: Sparkles,
  nature: Flower2,
  silk: Spool,
  harvest: Wheat,
} as const;

export function ElementIcon({ element, ...props }: { element: Element } & LucideProps) {
  const Icon = ICONS[element];
  return <Icon aria-hidden {...props} />;
}
