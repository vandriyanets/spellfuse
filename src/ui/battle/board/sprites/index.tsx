import type { ComponentType } from 'react';
import type { Sprite } from '../../../../content/schema';
import { SPRITE_COLORS } from '../../../styles/palette';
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
  ember: ({ color = SPRITE_COLORS.ember }) => <Dot color={color} size={3} glow={8} />,
  firefly: ({ color = SPRITE_COLORS.firefly }) => <Dot color={color} size={4} glow={12} />,
  mote: ({ color = SPRITE_COLORS.mote }) => <Dot color={color} size={2} glow={3} />,
};
