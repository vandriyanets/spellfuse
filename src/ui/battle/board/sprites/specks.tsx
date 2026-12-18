import { SPRITE_COLORS } from '../../../styles/palette';

/** Small things for the particle effect: specks, embers, leaves, seeds, smoke. */
type SpriteProps = { color?: string };

export const Leaf = ({ color = SPRITE_COLORS.leaf }: SpriteProps) => (
  <svg viewBox="-8 -5 16 10" width="16" height="10" aria-hidden>
    <path d="M-7 0 Q0 -7 7 0 Q0 7 -7 0 Z" fill={color} />
    <path d="M-7 0 L7 0" stroke={SPRITE_COLORS.leafVein} strokeWidth="0.6" />
  </svg>
);

export const Seed = ({ color = SPRITE_COLORS.seed }: SpriteProps) => (
  <svg viewBox="-7 -9 14 18" width="14" height="18" aria-hidden>
    <path d="M0 8 L0 -2" stroke={SPRITE_COLORS.seedStem} strokeWidth="0.8" />
    <g stroke={color} strokeWidth="0.7" strokeLinecap="round" opacity="0.9">
      <path d="M0 -2 L-6 -6 M0 -2 L-3 -8 M0 -2 L0 -9 M0 -2 L3 -8 M0 -2 L6 -6" />
    </g>
  </svg>
);

/** A blossom petal: a soft rounded teardrop. */
export const Petal = ({ color = SPRITE_COLORS.petal }: SpriteProps) => (
  <svg viewBox="-6 -5 12 10" width="12" height="10" aria-hidden>
    <path d="M-5 0 Q-2 -5 5 -1 Q2 1 5 1 Q-2 5 -5 0 Z" fill={color} opacity="0.9" />
  </svg>
);

/** A snowflake: a small white dot with a soft halo. */
export const Snow = ({ color = SPRITE_COLORS.snow }: SpriteProps) => (
  <span
    style={{
      display: 'block',
      width: 5,
      height: 5,
      borderRadius: '50%',
      background: color,
      boxShadow: `0 0 4px 1px ${SPRITE_COLORS.snowGlow}`,
    }}
  />
);

/** A soft round dot; `glow` gives it a halo (embers, fireflies). */
export const Dot = ({
  color = SPRITE_COLORS.dot,
  size = 4,
  glow = 0,
}: SpriteProps & { size?: number; glow?: number }) => (
  <span
    style={{
      display: 'block',
      width: size,
      height: size,
      borderRadius: '50%',
      background: color,
      boxShadow: glow ? `0 0 ${glow}px ${glow / 2}px ${color}` : undefined,
    }}
  />
);

export const Smoke = ({ color = SPRITE_COLORS.smoke }: SpriteProps) => (
  <span
    style={{
      display: 'block',
      width: 46,
      height: 46,
      borderRadius: '50%',
      background: `radial-gradient(circle, ${color}, transparent 70%)`,
      filter: 'blur(2px)',
    }}
  />
);
