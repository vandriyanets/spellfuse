import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { BattleScreen } from './battle/BattleScreen';
import { installMotionTokens, SCREEN_ENTER, SCREEN_EXIT, SCREEN_TRANSITION } from './motion';
import { ArenaScreen } from './screens/arena/ArenaScreen';
import { HowToPlay } from './screens/howto/HowToPlay';
import { LibraryScreen } from './screens/library/LibraryScreen';
import { MainMenu } from './screens/menu/MainMenu';
import { QuickMatch } from './screens/quick/QuickMatch';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { reducedMotion, type Screen, useStore } from './store';

function CurrentScreen({ screen }: { screen: Screen }) {
  const battle = useStore((state) => state.battle);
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
  const screen = useStore((state) => state.screen);
  const settings = useStore((state) => state.settings);
  useEffect(() => installMotionTokens(), []);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = settings.theme;
    }
    root.dataset.motion = reducedMotion(settings) ? 'off' : 'on';
    root.lang = settings.language;
  }, [settings]);
  // Into a battle the table zooms in; everywhere else the page slides up a little.
  const battle = screen === 'battle';
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={screen}
        initial={battle ? SCREEN_ENTER.battle : SCREEN_ENTER.page}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={battle ? SCREEN_EXIT.battle : SCREEN_EXIT.page}
        transition={SCREEN_TRANSITION}
      >
        <CurrentScreen screen={screen} />
      </motion.div>
    </AnimatePresence>
  );
}
