import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import type { ArenaRun } from '../../../modes/arena';
import { ElementIcon } from '../../components/card/ElementIcon';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { ArenaStart } from './ArenaStart';
import { DraftView } from './DraftView';
import { HeroPick } from './HeroPick';
import { RunHub } from './RunHub';
import { ArenaStage } from './stage/ArenaStage';

interface StepProps {
  run: ArenaRun | null;
  step: string;
  onAura: (element?: Element) => void;
}

/** The screen for each step of a run: start, choose a mage, draft, then the hub between matches. */
function ArenaStep({ run, step, onAura }: StepProps) {
  if (!run || step === 'start') {
    return <ArenaStart finished={run} />;
  }
  if (step === 'hero') {
    return <HeroPick run={run} onAura={onAura} />;
  }
  return step === 'draft' ? <DraftView run={run} onAura={onAura} /> : <RunHub run={run} />;
}

/** Arena Draft: a full-screen stage showing the right step of the current run. */
export function ArenaScreen() {
  const { t } = useTranslation();
  const run = useStore((state) => state.arena);
  const goTo = useStore((state) => state.goTo);
  const step = !run || run.status === 'done' ? 'start' : run.status;
  // The hovered element tints the stage; it belongs to the step it was set on.
  const [glow, setGlow] = useState<{ step: string; element: Element } | null>(null);
  const setAura = (element?: Element) => setGlow(element ? { step, element } : null);
  const aura = glow?.step === step ? glow.element : undefined;
  const hero = run?.hero && db.heroes.get(run.hero.heroId);

  const body = <ArenaStep run={run} step={step} onAura={setAura} />;

  const sub = hero && run?.hero && (
    <span className={styles.badge}>
      <MiniPortrait hero={hero} size={26} />
      {hero.name}
      <ElementIcon element={hero.element} size={14} />
      <ElementIcon element={run.hero.secondary} size={14} />
    </span>
  );

  return (
    <ArenaStage title={t('arena.title')} sub={sub} onBack={() => goTo('menu')} aura={aura ?? hero?.element}>
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className={styles.step}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.25 }}
        >
          {body}
        </motion.div>
      </AnimatePresence>
    </ArenaStage>
  );
}
