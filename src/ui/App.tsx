import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { BattleScreen } from './battle/BattleScreen';
import { ArenaScreen } from './screens/arena/ArenaScreen';
import { HowToPlay } from './screens/howto/HowToPlay';
import { LibraryScreen } from './screens/library/LibraryScreen';
import { MainMenu } from './screens/menu/MainMenu';
import { QuickMatch } from './screens/quick/QuickMatch';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { reducedMotion, type Screen, useStore } from './store';

function CurrentScreen({ screen }: { screen: Screen }) {
  const battle = useStore((s) => s.battle);
  switch (screen) {
    case 'battle':
      return battle ? <BattleScreen battle={battle} /> : <MainMenu />;
    case 'quick':
      return <QuickMatch />;
    case 'arena':
      return <ArenaScreen />;
    case 'library':
      return <LibraryScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'howto':
      return <HowToPlay />;
    default:
      return <MainMenu />;
  }
}

/** Applies theme / motion / language to <html> and cross-fades between screens. */
export function App() {
  const screen = useStore((s) => s.screen);
  const settings = useStore((s) => s.settings);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.dataset.motion = reducedMotion(settings) ? 'off' : 'on';
    root.lang = settings.language;
  }, [settings]);
  // Into a battle the table zooms in; everywhere else the page slides up a little.
  const battle = screen === 'battle';
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={screen}
        initial={battle ? { opacity: 0, scale: 1.04 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: battle ? 0.98 : 1, y: battle ? 0 : -10 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <CurrentScreen screen={screen} />
      </motion.div>
    </AnimatePresence>
  );
}
