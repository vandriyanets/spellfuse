import { Crown, HeartCrack, Scale } from 'lucide-react';
import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import type { HeroDef } from '../../../content/schema';
import { CardArt } from '../../components/card/CardArt';
import { spread } from '../../components/motes';
import crest from './Crest.module.css';
import motes from './Motes.module.css';

export type Result = 'win' | 'loss' | 'draw';

const EMBLEM = { win: Crown, loss: HeartCrack, draw: Scale };

/** Your mage's portrait, springing in: gold with sunbeams after a win, drained after a loss. */
export function Crest({ hero, result }: { hero: HeroDef; result: Result }) {
  const Emblem = EMBLEM[result];
  return (
    <motion.div
      className={crest.crest}
      data-result={result}
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 13, delay: 0.45 }}
    >
      <span className={crest.rays} aria-hidden />
      <div className={crest.frame}>
        <CardArt
          className={crest.art}
          image={hero.art.image}
          name={hero.name}
          element={hero.element}
          size="hero"
        />
      </div>
      <span className={crest.emblem}>
        <Emblem aria-hidden />
      </span>
    </motion.div>
  );
}

/** Fixed pseudo-random motes (see `spread`), so they look the same on every render. */
const MOTE = {
  count: 22,
  leftPercent: { stride: 41, phase: 7, span: 100 },
  sizePx: { base: 4, stride: 3, span: 5 },
  seconds: { base: 5, stride: 7, span: 6 },
  delaySeconds: { base: 0.5, stride: 1.7, span: 5 },
} as const;

const MOTES = Array.from({ length: MOTE.count }, (_, mote) => ({
  left: `${spread(MOTE.leftPercent, mote)}%`,
  width: `${spread(MOTE.sizePx, mote)}px`,
  animationDuration: `${spread(MOTE.seconds, mote)}s`,
  animationDelay: `${spread(MOTE.delaySeconds, mote)}s`,
})) satisfies CSSProperties[];

/** Gold sparks rising after a win, grey petals drifting down after a loss (none for a draw). */
export function Motes({ result }: { result: Result }) {
  return (
    <div className={motes.motes} data-result={result} aria-hidden>
      {MOTES.map((style, mote) => (
        <span key={mote} style={style} />
      ))}
    </div>
  );
}
