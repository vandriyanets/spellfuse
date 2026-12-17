import type { ComponentType } from 'react';
import type { Sprite } from '../../../../content/schema';
import { Bat, Butterfly, Dragonfly, Fish, Moth, Mouse, Spider } from './creatures';
import { Dot, Leaf, Petal, Seed, Smoke, Snow } from './specks';

/** Every sprite a battlefield can name (content/boards.json → "sprite"). */
export const SPRITE: Record<Sprite, ComponentType<{ color?: string }>> = {
  bat: Bat,
  spider: Spider,
  butterfly: Butterfly,
  moth: Moth,
  dragonfly: Dragonfly,
  fish: Fish,
  mouse: Mouse,
  leaf: Leaf,
  seed: Seed,
  smoke: Smoke,
  petal: Petal,
  snow: Snow,
  ember: ({ color = '#ffb35a' }) => <Dot color={color} size={3} glow={8} />,
  firefly: ({ color = '#f4f19a' }) => <Dot color={color} size={4} glow={12} />,
  mote: ({ color = 'rgb(255 246 220 / 0.7)' }) => <Dot color={color} size={2} glow={3} />,
};
