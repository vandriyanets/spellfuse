import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import { ElementIcon } from '../../components/card/ElementIcon';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { ArenaStart } from './ArenaStart';
import { DraftView } from './DraftView';
import { HeroPick } from './HeroPick';
import { RunHub } from './RunHub';
import { ArenaStage } from './stage/ArenaStage';

/** Arena Draft: a full-screen stage showing the right step of the current run. */
export function ArenaScreen() {
  const { t } = useTranslation();
  const run = useStore((s) => s.arena);
  const go = useStore((s) => s.go);
  const step = !run || run.status === 'done' ? 'start' : run.status;
  // The hovered element tints the stage; it belongs to the step it was set on.
  const [glow, setGlow] = useState<{ step: string; el: Element } | null>(null);
  const setAura = (el?: Element) => setGlow(el ? { step, el } : null);
  const aura = glow?.step === step ? glow.el : undefined;
  const hero = run?.hero && db.heroes.get(run.hero.heroId);

  const body =
    !run || step === 'start' ? (
      <ArenaStart finished={run} />
    ) : step === 'hero' ? (
      <HeroPick run={run} onAura={setAura} />
    ) : step === 'draft' ? (
      <DraftView run={run} onAura={setAura} />
    ) : (
      <RunHub run={run} />
    );

  const sub = hero && run?.hero && (
    <span className={styles.badge}>
      <MiniPortrait hero={hero} size={26} />
      {hero.name}
      <ElementIcon element={hero.element} size={14} />
      <ElementIcon element={run.hero.secondary} size={14} />
    </span>
  );

  return (
    <ArenaStage title={t('arena.title')} sub={sub} onBack={() => go('menu')} aura={aura ?? hero?.element}>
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
